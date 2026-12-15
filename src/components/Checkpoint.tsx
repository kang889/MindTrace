import { useEffect, useRef } from 'react'
import { Link } from 'react-router-dom'
import { worlds } from '../content/worlds'
import { trialPicker } from '../app/trialPaths'
import { trialForConfig } from '../engine/concepts/registry'
import { describeDiscovery, describePractice } from '../learning/checkpoints'
import { conceptFeedback } from '../learning/feedback'
import type { Session } from '../session/controller'
import { StateInspector } from './CodePanel'
import { LearningProgress } from './LearningProgress'

type Props = {
  session: Session
  startPractice: () => void
  startAssessment: () => void
  practiseAgain: () => void
  storageFailed: boolean
}
const list = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })

export function Checkpoint({ session, startPractice, startAssessment, practiseAgain, storageFailed }: Props) {
  const { topic } = session.program.config
  const world = worlds[topic]
  const trial = trialForConfig(session.program.config)
  const practiced = session.practice === 'completed'
  const finalState = session.program.steps.at(-1)?.next
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [])

  return <main className={`study checkpoint content-width theme-${topic}`}>
    <header className="study-header">
      <Link className="back-link" to={trialPicker(topic)}><span aria-hidden="true">←</span> Trials</Link>
      <LearningProgress stage={practiced ? 'Practise' : 'Discover'} />
      <h1 ref={heading} tabIndex={-1}>{practiced ? 'Practice checkpoint' : 'Discovery checkpoint'}</h1>
      <p>{world.name} · {trial.title} · Challenge {practiced ? '2' : '1'} of 2 complete</p>
    </header>
    {storageFailed && <p className="topic-notice" role="status">This browser could not save progress. Keep this tab open to export your evidence from the report.</p>}
    <div className="checkpoint-layout">
      {practiced
        ? <PracticeSummary session={session} startAssessment={startAssessment} practiseAgain={practiseAgain} />
        : <DiscoverySummary session={session} startPractice={startPractice} startAssessment={startAssessment} />}
      {finalState && (finalState.topic === 'arrays' || finalState.topic === 'memory' || finalState.topic === 'loops' && finalState.detail)
        ? <StateInspector state={finalState} />
        : <figure className="checkpoint-scene">
          <img src={`${import.meta.env.BASE_URL}assets/${world.folder}/preview.png`} width={320} height={192} alt="" />
          <figcaption><span>{world.result}</span> <strong>{session.program.result}</strong></figcaption>
        </figure>}
    </div>
  </main>
}

function DiscoverySummary({ session, startPractice, startAssessment }: Pick<Props, 'session' | 'startPractice' | 'startAssessment'>) {
  const { strengths, notes, unchecked, next } = describeDiscovery(session)
  return <div className="checkpoint-notes">
    <div className="checkpoint-handoff panel">
      <section aria-labelledby="observation-heading">
        <h2 id="observation-heading">What you struggled with</h2>
        <p className="checkpoint-outcome">{next.observation}</p>
      </section>
      <section aria-labelledby="next-challenge-heading">
        <h2 id="next-challenge-heading">Your next challenge</h2>
        <p className="checkpoint-outcome">{next.action}</p>
        {next.reason && <p>{next.reason}</p>}
      </section>
      <div className="button-row checkpoint-actions">
        {session.next ? <button type="button" className="button-primary" onClick={startPractice}>
          {next.personalised ? 'Start personalised practice' : 'Start Challenge 2'}</button>
          : <button type="button" className="button-primary" onClick={startAssessment}>Start final assessment</button>}
      </div>
    </div>
    <section aria-labelledby="strengths-heading">
      <h2 id="strengths-heading">What you did well</h2>
      <p>{strengths.length ? `You answered steps on ${list.format(strengths.map((skill) => conceptFeedback(skill).name.toLowerCase()))} correctly without help.`
        : 'There’s too little evidence to say what you can do without help yet.'}</p>
    </section>
    {(notes.length > 0 || unchecked.length > 0) && <section aria-labelledby="difficulties-heading">
      <h2 id="difficulties-heading">Mistakes, help and gaps</h2>
      {notes.length > 0 && <ul className="checkpoint-observations" role="list">{notes.map(({ skill, status, hypotheses, example, solved }) => {
        const { name, definition } = conceptFeedback(skill)
        return <li key={skill}>
          <h3>{name}</h3>
          <p><strong>{status}</strong> · {definition}</p>
          {solved > 0 && <p>{solved} {solved === 1 ? 'step' : 'steps'} correct on the first try without help.</p>}
          {hypotheses.length > 0 && <p>{hypotheses.join(' ')}</p>}
          {example && <details><summary>See your choice</summary><p>{example}</p></details>}
        </li>
      })}</ul>}
      {unchecked.length > 0 && <p className="checkpoint-note">
        <strong>Not yet checked without help</strong> · {list.format(unchecked.map((skill) => conceptFeedback(skill).name.toLowerCase()))}
      </p>}
    </section>}
  </div>
}

function PracticeSummary({ session, startAssessment, practiseAgain }: Pick<Props, 'session' | 'startAssessment' | 'practiseAgain'>) {
  const { title, focus, outcome, repeated, verified, remaining, untested } = describePractice(session)
  return <div className="checkpoint-notes">
    <section aria-labelledby="practice-focus-heading">
      <h2 id="practice-focus-heading">{title}</h2>
      {focus && !verified.includes(focus) && <p>{focus}.</p>}
      <p className="checkpoint-outcome">{outcome}</p>
      {repeated && <p>This example was familiar. A fresh example is needed to check this independently.</p>}
      {verified.length > 0 && <p><strong>Verified without help</strong> · {list.format(verified.map((name) => name.toLowerCase()))}</p>}
      {remaining.length > 0 && <p><strong>Still needs a check</strong> · {list.format(remaining.map((name) => name.toLowerCase()))}</p>}
      {untested.length > 0 && <p><strong>This challenge didn’t test</strong> · {list.format(untested.map((name) => name.toLowerCase()))}</p>}
    </section>
    <section aria-labelledby="compare-heading">
      <h2 id="compare-heading">{session.custom ? 'How you did in practice' : 'How you did in both challenges'}</h2>
      <dl className="checkpoint-comparison">
        {session.rooms.map((room, index) => <div key={room.signature}>
          <dt>Challenge {session.custom ? 2 : index + 1}</dt>
          <dd>{room.independentAttempts ? <><strong>{room.independentCorrect} / {room.independentAttempts}</strong> correct on the first try without help</>
            : 'No first tries without help'}</dd>
          <dd>{room.assistedSteps} {room.assistedSteps === 1 ? 'step' : 'steps'} completed with help</dd>
        </div>)}
      </dl>
    </section>
    <div className="button-row checkpoint-actions">
      <button type="button" className="button-primary" onClick={startAssessment}>Start final assessment</button>
      {session.replay && <button type="button" onClick={practiseAgain}>Practise again</button>}
    </div>
    <p className="checkpoint-note">{session.replay ? session.custom ? 'Practise again opens a fresh authored challenge.' : 'Practise again starts a fresh Challenge 1 in this world.'
      : 'There are no fresh traces available for another cycle. The assessment is ready.'}</p>
  </div>
}
