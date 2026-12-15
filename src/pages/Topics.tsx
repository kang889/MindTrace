import { useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { worlds } from '../content/worlds'
import { readProgress } from '../storage/progress'
import { trialPicker } from '../app/trialPaths'
import { AudioSettings } from '../components/AudioSettings'
import { learningStages } from '../components/LearningProgress'
import { trials } from '../engine/concepts/registry'
import evaluationUrl from '../../docs/EVALUATION.md?url'
import referencesUrl from '../../docs/LEARNING_REFERENCES.md?url'
import creditsUrl from '../../docs/ASSET_MANIFEST.md?url'

const repository = 'https://github.com/kang889/MindTrace'
const stagePurpose = {
  Discover: 'Trace code and see which steps give you trouble.',
  Practise: 'Try another challenge based on how you did.',
  Assessment: 'Apply the same ideas to unseen C++ code.',
}

export default function Topics() {
  const location = useLocation()
  const { status } = readProgress()
  const conceptHeading = useRef<HTMLHeadingElement>(null)
  return (
    <main className="topics content-width">
      <header className="topics-heading">
        <div className="topics-title">
          <div>
            <div className="title-lockup">
              <img src={`${import.meta.env.BASE_URL}assets/common/mark.png`} alt="" width={48} height={48} />
              <h1>MindTrace</h1>
            </div>
            <p className="topics-descriptor">Adaptive C++ learning adventure</p>
            <p className="topics-tagline">Play the logic. Understand the code.</p>
          </div>
          <div className="topics-tools">
            <Link className="button button-quiet menu-journal" to="/journal">
              <strong>My Learning</strong><span>Adventurer’s Journal</span>
            </Link>
            <details className="menu-audio"><summary>Audio settings</summary><AudioSettings /></details>
          </div>
        </div>
        <p className="topics-purpose">Knowing C++ syntax is one thing. Predicting what the code will do takes practice.
          Trace it step by step in the game, get practice based on your choices, then try new code on your own.</p>
        <button type="button" className="button-primary" onClick={() => conceptHeading.current?.focus()}>Start learning</button>
      </header>
      <section className="topics-cycle" aria-labelledby="cycle-heading">
        <div className="section-rule"><h2 id="cycle-heading">How MindTrace works</h2><span aria-hidden="true" /></div>
        <ol role="list">
          {learningStages.map((stage) => <li key={stage}><strong>{stage}</strong><p>{stagePurpose[stage]}</p></li>)}
        </ol>
        <p>When a specific difficulty comes up, practice checks it again. Otherwise you get a similar challenge.</p>
      </section>
      <section className="topics-quest" aria-labelledby="personal-quest-heading">
        <div><h2 id="personal-quest-heading">Personal Quests</h2>
          <p>Paste or upload a C++ snippet to find supported concepts and practise them in built-in trials.</p></div>
        <Link className="button button-quiet" to="/quests">Create a quest</Link>
      </section>
      {location.state?.unavailable && <p className="topic-notice" role="status">That world is unavailable. Choose one of the worlds below.</p>}
      {location.state?.noReport && <p className="topic-notice" role="status">There is no saved report for that world.</p>}
      {status === 'damaged' && <p className="topic-notice" role="status">Some saved MindTrace data could not be read.</p>}
      <section aria-labelledby="world-heading">
        <div className="section-rule"><h2 id="world-heading" ref={conceptHeading} tabIndex={-1}>Choose a concept to practise</h2>
          <span aria-hidden="true" /><p className="trial-count">{trials.length} trials</p></div>
        <div className="world-grid">
          {Object.values(worlds).map((world) => {
            const count = trials.filter((trial) => trial.world === world.topic).length
            return <Link to={trialPicker(world.topic)} className={`world-link theme-${world.topic}`} key={world.topic}
              aria-label={`${world.concept} · Enter ${world.name}`} aria-describedby={`${world.topic}-goal`}>
              <div className="world-details">
                <div><h3>{world.concept}</h3><p className="world-meta">{world.name} · {count} {count === 1 ? 'trial' : 'trials'}</p>
                  <p id={`${world.topic}-goal`}>{world.description}</p></div>
                <span className="world-cta">Choose a trial <span aria-hidden="true">→</span></span>
              </div>
              <img className="world-art" src={`${import.meta.env.BASE_URL}assets/${world.folder}/preview.png`} width="320" height="192" alt="" />
            </Link>
          })}
        </div>
      </section>
      <footer className="topics-footer">
        <details className="topics-about">
          <summary>About MindTrace</summary>
          <p>MindTrace helps beginning C++ learners practise predicting what a program does. You follow values and control flow through
            short RPG puzzles on {Object.values(worlds).map(({ concept }) => concept.toLowerCase().replace(' & ', ' and ')).join(', ')}.</p>
          <p>Discover records your choices and use of hints. Reviewed rules guide the next practice challenge when there is evidence of a difficulty.
            The independent assessment then checks how you apply the ideas to new code.</p>
          <p>Personal Quests match supported patterns in your snippet to built-in trials. Your browser analyses the snippet without running it.</p>
          <p>Automated browser tests and native C++ checks verify parts of the implementation. Learner evaluation is pending.</p>
          <ul role="list">
            <li><a href={repository}>Source repository</a></li>
            <li><a href={evaluationUrl}>Technical evaluation</a></li>
            <li><a href={referencesUrl}>Learning references</a></li>
            <li><a href={creditsUrl}>Asset credits</a></li>
          </ul>
        </details>
        <a href="https://pixel-boy.itch.io/ninja-adventure-asset-pack">Art by Pixel-Boy &amp; AAA</a>
      </footer>
    </main>
  )
}
