import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useBlocker, useNavigate } from 'react-router-dom'
import { useJourney } from '../app/Journey'
import { trialPath } from '../app/trialPaths'
import { CodePanel } from '../components/CodePanel'
import { Dialog } from '../components/Dialog'
import { LearningProgress } from '../components/LearningProgress'
import { worlds } from '../content/worlds'
import { trialForConfig } from '../engine/concepts/registry'
import { activeQuestion } from '../learning/assessment'

export default function Transfer() {
  const { quest, session, dispatch, abandon, recordAssessmentExposure } = useJourney()
  const navigate = useNavigate()
  const topic = session.program.config.topic
  const trial = trialForConfig(session.program.config)
  const assessment = session.assessment
  const index = assessment?.answers.length ?? 0
  const question = assessment && activeQuestion(assessment)
  const displayedSignature = session.phase === 'transfer' ? question?.signature : undefined
  const displayedItem = question?.id
  const [selection, select] = useState<{ item: string; choice: number }>()
  const heading = useRef<HTMLHeadingElement>(null)
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    session.phase === 'transfer' && currentLocation.pathname !== nextLocation.pathname)
  useEffect(() => {
    if (session.phase === 'results') void navigate(trialPath('results', topic, trial.id, quest, session.custom?.discoveryId), { replace: true })
  }, [session.phase, session.custom?.discoveryId, navigate, topic, trial.id, quest])
  useEffect(() => { heading.current?.focus({ preventScroll: index === 0 }) }, [index])
  useEffect(() => {
    if (displayedSignature && displayedItem) recordAssessmentExposure(displayedSignature, displayedItem)
  }, [displayedSignature, displayedItem, recordAssessmentExposure])

  if (session.phase === 'results') return <main className="content-width unavailable" role="status">Opening learning report…</main>
  if (session.phase !== 'transfer' || !assessment) return <Navigate to={trialPath('play', topic, trial.id, quest, session.custom?.discoveryId)} replace />
  if (!question) return <main className={`study study-transfer content-width theme-${topic}`}>
    <header className="study-header">
      <LearningProgress stage="Assessment" />
      <h1 ref={heading} tabIndex={-1}>Final assessment unavailable</h1>
      <p>There aren’t three distinct questions available for this assessment. Your gameplay results are ready.</p>
    </header>
    <button type="button" className="button-primary" onClick={() => dispatch({ type: 'finish-unavailable-assessment' })}>View learning report</button>
  </main>
  const choice = selection?.item === question.id ? selection.choice : undefined

  return <main className={`study study-transfer content-width theme-${topic}`}>
    <header className="study-header">
      <Link className="back-link" to="/topics"><span aria-hidden="true">←</span> Worlds</Link>
      <LearningProgress stage="Assessment" />
      <h1 ref={heading} tabIndex={-1}>Final assessment <span className="study-counter">{index + 1} of 3</span></h1>
      <p>{worlds[topic].name} · {trial.title} · {assessment.items.every(({ fresh }) => fresh) ? 'Three new C++ questions' : 'Includes previously seen questions'}</p>
      {!question.fresh && <p>This question is familiar and counts as practice.</p>}
    </header>
    <div className="question-layout">
      <CodePanel code={question.code} />
      <form className="question-form" onSubmit={(event) => {
        event.preventDefault()
        if (choice !== undefined) dispatch({ type: 'submit-transfer', itemId: question.id, choice })
      }}>
        <fieldset key={question.id}>
          <legend>{question.prompt}</legend>
          {question.choices.map((answer) => <label className="answer-choice" key={answer.id}>
            <input type="radio" name={question.id} required checked={choice === answer.id}
              onChange={() => select({ item: question.id, choice: answer.id })} />
            <span>{answer.label}</span>
          </label>)}
        </fieldset>
        <button type="submit" className="button-primary" disabled={choice === undefined}>
          {index === 2 ? 'Submit and view report' : 'Submit and continue'}
        </button>
      </form>
    </div>
    {blocker.state === 'blocked' && <Dialog title="Leave the assessment?" close={() => blocker.reset()}>
      <p>This attempt will be saved as incomplete. Answer review is available after all three questions.</p>
      <div className="button-row"><button type="button" className="button-primary" onClick={() => blocker.reset()}>Keep going</button>
        <button type="button" onClick={() => { abandon('left'); blocker.proceed() }}>Leave assessment</button></div>
    </Dialog>}
  </main>
}
