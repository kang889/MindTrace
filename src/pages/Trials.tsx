import { useEffect, useRef } from 'react'
import { Link, Navigate, useLocation, useParams } from 'react-router-dom'
import { trialPath } from '../app/trialPaths'
import { isTopic, worlds } from '../content/worlds'
import { trials } from '../engine/concepts/registry'

export default function Trials() {
  const { topic } = useParams()
  const location = useLocation()
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { heading.current?.focus() }, [topic])
  if (!isTopic(topic)) return <Navigate to="/topics" replace state={{ unavailable: true }} />
  const world = worlds[topic]
  return <main className={`study trial-picker content-width theme-${topic}`}>
    <header className="study-header">
      <Link className="back-link" to="/topics"><span aria-hidden="true">←</span> Worlds</Link>
      <h1 ref={heading} tabIndex={-1}>{world.concept}</h1>
      <p>{world.name}</p>
      <p className="trial-objective">{world.description}</p>
    </header>
    {location.state?.unavailable && <p className="topic-notice" role="status">That trial is unavailable. Choose a trial below.</p>}
    {location.state?.noReport && <p className="topic-notice" role="status">This trial has no saved report yet.</p>}
    <div className="checkpoint-layout">
      <section aria-labelledby="trial-heading">
        <h2 id="trial-heading">Choose a trial</h2>
        <ul className="trial-list" role="list">
          {trials.filter(({ world }) => world === topic).map((trial) => <li key={trial.id}>
            <Link className="trial-link" to={trialPath('play', topic, trial.id)} aria-label={`Start ${trial.title}`}>
              <span><strong>{trial.title}</strong><small>{trial.description}</small></span>
              <span aria-hidden="true">→</span>
            </Link>
          </li>)}
        </ul>
      </section>
      <figure className="checkpoint-scene">
        <img src={`${import.meta.env.BASE_URL}assets/${world.folder}/preview.png`} width={320} height={192} alt="" />
      </figure>
    </div>
  </main>
}
