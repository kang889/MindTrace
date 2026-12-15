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
  Discover: 'Identify learning gaps',
  Practise: 'Challenges based on your mistakes',
  Assessment: 'Solve unseen code',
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
        <p className="topics-purpose">Discover your mistakes, tackle personalised challenges, and test your understanding.</p>
        <button type="button" className="button-primary" onClick={() => conceptHeading.current?.focus()}>Start learning</button>
      </header>
      <section className="topics-cycle" aria-labelledby="cycle-heading">
        <div className="section-rule"><h2 id="cycle-heading">How MindTrace works</h2><span aria-hidden="true" /></div>
        <ol role="list">
          {learningStages.map((stage, index) => <li key={stage} data-stage={stage}>
            <span className="topics-stage-icon" aria-hidden="true" />
            <div><strong>{stage}</strong><p>{stagePurpose[stage]}</p></div>
            {index < learningStages.length - 1 && <span className="topics-stage-arrow" aria-hidden="true">→</span>}
          </li>)}
        </ol>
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
              aria-label={`${world.concept} · Enter ${world.name}`} aria-describedby={`${world.topic}-trial-count`}>
              <div className="world-details">
                <div><h3>{world.concept}</h3><p className="world-meta">{world.name} · <span id={`${world.topic}-trial-count`}>
                  {count} {count === 1 ? 'trial' : 'trials'}</span></p></div>
                <span className="world-cta" aria-hidden="true">→</span>
              </div>
              <img className="world-art" src={`${import.meta.env.BASE_URL}assets/${world.folder}/preview.png`} width="320" height="192" alt="" />
            </Link>
          })}
        </div>
      </section>
      <section className="panel topics-quest" aria-labelledby="personal-quest-heading">
        <span className="topics-quest-icon" aria-hidden="true" />
        <div>
          <h2 id="personal-quest-heading">Personal Quests</h2>
          <p className="topics-quest-subtitle">Turn your code into a learning adventure.</p>
          <p>Paste or upload your C++ code to find relevant trials.</p>
        </div>
        <Link className="button button-quiet" to="/quests">Create a quest <span aria-hidden="true">→</span></Link>
      </section>
      <footer className="topics-footer">
        <details className="topics-about">
          <summary>About MindTrace</summary>
          <p>MindTrace helps beginning C++ learners practise predicting what a program does. You follow values and control flow through
            short RPG puzzles on {Object.values(worlds).map(({ concept }) => concept.toLowerCase().replace(' & ', ' and ')).join(', ')}.</p>
          <p>Discover records your choices and use of hints. Reviewed rules use that evidence to choose practice for a specific difficulty or offer
            a similar challenge. When fresh practice is unavailable, you can still take the independent assessment and apply the ideas to new code.</p>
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
