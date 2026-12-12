import { Link, useLocation } from 'react-router-dom'
import { worlds } from '../content/worlds'
import { readProgress } from '../storage/progress'
import { trialPath, trialPicker } from '../app/trialPaths'

export default function Topics() {
  const location = useLocation()
  const { data, status } = readProgress()
  return (
    <main className="topics content-width">
      <header className="topics-heading">
        <div className="topics-title">
          <div className="title-lockup">
            <img src={`${import.meta.env.BASE_URL}assets/common/mark.png`} alt="" width={48} height={48} />
            <h1>MindTrace</h1>
          </div>
          <Link className="button button-quiet" to="/journal">My Learning</Link>
        </div>
        <p>Play the logic. Understand the code.</p>
      </header>
      {location.state?.unavailable && <p className="topic-notice" role="status">That world is unavailable. Choose one of the worlds below.</p>}
      {location.state?.noReport && <p className="topic-notice" role="status">There is no saved report for that world.</p>}
      {status === 'damaged' && <p className="topic-notice" role="status">Some saved MindTrace data could not be read.</p>}
      <section aria-labelledby="world-heading">
        <div className="section-rule"><h2 id="world-heading">Choose a world</h2><span aria-hidden="true" /></div>
        <div className="world-grid">
          {Object.values(worlds).map((world) => (
            <Link to={trialPicker(world.topic)} className={`world-link theme-${world.topic}`} key={world.topic} aria-label={`Enter ${world.name}`}>
              <img className="world-art" src={`${import.meta.env.BASE_URL}assets/${world.folder}/preview.png`} width="320" height="192" alt="" />
              <div className="world-details">
                <div><h3>{world.name}</h3><p>{world.description}</p></div>
                <span className="world-cta">Choose a trial <span aria-hidden="true">→</span></span>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <footer className="topics-footer"><span>Introductory C++</span>
        {data.reports[0] && <Link to={trialPath('results', data.reports[0].topic, data.reports[0].trialId)}>Latest learning report</Link>}
        <a href="https://pixel-boy.itch.io/ninja-adventure-asset-pack">Art by Pixel-Boy &amp; AAA</a>
      </footer>
    </main>
  )
}
