import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { trialPath } from '../app/trialPaths'
import { isTopic, worlds } from '../content/worlds'
import { defaultTrial, getTrial, trials } from '../engine/concepts/registry'
import type { Topic } from '../engine/types'
import { conceptFeedback } from '../learning/feedback'
import { conceptStatusLabels, summarizeLearningReport } from '../learning/learningReport'
import { latestTrialReport, linkedPracticeCycles } from '../learning/mastery'
import type { LearningReport } from '../learning/mastery'
import { progressKey, readProgress } from '../storage/progress'

const chapters = Object.values(worlds)
const statusOrder = { needs_practice: 0, understanding_demonstrated: 1, not_assessed: 2 } as const

function savedStage(report: LearningReport) {
  if (report.completed) return 'Assessment complete'
  if (report.assessment) return 'items' in report.assessment && !report.assessment.items.length
    ? 'Assessment unavailable' : 'Assessment incomplete'
  if (report.practice === 'completed') return 'Practice saved'
  return report.rooms.length ? 'Discovery saved' : 'Session incomplete'
}

function TrialNotes({ trial, report, records }: {
  trial: (typeof trials)[number]
  report?: LearningReport
  records: readonly LearningReport[]
}) {
  const previous = report ? linkedPracticeCycles(report, records) : []
  const summary = report && summarizeLearningReport(report, previous)
  const notes = summary?.concepts ?? trial.skills.map((skill) =>
    ({ skill, status: 'not_assessed' as const, current: undefined, history: undefined }))
  const ordered = [...notes].sort((left, right) => statusOrder[left.status] - statusOrder[right.status])
  const earlierMissing = (previous[0] ?? report)?.previousRunId
  const familiar = report?.rooms.some(({ repeated }) => repeated) || summary?.review.some(({ fresh }) => !fresh)
  const action = report ? 'Revisit trial' : 'Explore trial'
  return <article className="journal-notes" id="journal-notes" aria-labelledby="journal-trial-title">
    <header>
      <h2 id="journal-trial-title">{trial.title}</h2>
      <p>{trial.description}</p>
      {earlierMissing && <p className="journal-note">Some earlier practice from this session is unavailable.</p>}
    </header>
    <div className="button-row journal-actions">
      <Link className="button button-primary" to={trialPath('play', trial.world, trial.id)} aria-label={`${action} ${trial.title}`}>{action}</Link>
      {report && <Link className="button button-quiet" to={trialPath('results', trial.world, trial.id)}
        aria-label={`View latest report for ${trial.title}`}>View latest report</Link>}
    </div>
    <section className="journal-field-notes" aria-labelledby="journal-field-heading">
      <h3 id="journal-field-heading">Field notes</h3>
      {familiar && <p>Familiar challenges and questions count as practice.</p>}
      <ul role="list">
        {ordered.map(({ skill, status, current, history }) => {
          const concept = conceptFeedback(skill)
          return <li key={skill}>
            <div className="journal-concept-heading">
              <h4>{concept.name}</h4>
              <span className="journal-status" data-status={status}><i aria-hidden="true" />{conceptStatusLabels[status]}</span>
            </div>
            <p>{concept.definition}</p>
            {current && status === 'needs_practice' && <p className="journal-observation">{current}</p>}
            {(history || current && status === 'understanding_demonstrated') && <details>
              <summary>Evidence for {concept.name.toLowerCase()}</summary>
              {current && status === 'understanding_demonstrated' && <p>{current}</p>}
              {history && <p>{history}</p>}
            </details>}
          </li>
        })}
      </ul>
    </section>
  </article>
}

export default function Journal() {
  const [selection, select] = useSearchParams()
  const [{ data, status }, setProgress] = useState(readProgress)
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 700px)').matches)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    heading.current?.focus()
    const media = window.matchMedia('(max-width: 700px)')
    const resize = () => setCompact(media.matches)
    function refresh(event: StorageEvent) {
      if (event.key === progressKey || event.key === null) setProgress(readProgress())
    }
    media.addEventListener('change', resize)
    window.addEventListener('storage', refresh)
    return () => {
      media.removeEventListener('change', resize)
      window.removeEventListener('storage', refresh)
    }
  }, [])

  const requestedWorld = selection.get('world') ?? undefined
  const topic = isTopic(requestedWorld) ? requestedWorld : data.reports[0]?.topic ?? 'loops'
  const world = worlds[topic]
  const entries = trials.filter((trial) => trial.world === topic)
  const requestedTrial = getTrial(selection.get('trial') ?? undefined)
  const latest = getTrial(data.reports.find((report) => report.topic === topic)?.trialId)
  const trial = requestedTrial?.world === topic ? requestedTrial : latest ?? defaultTrial(topic)
  const report = latestTrialReport(data.reports, topic, trial.id)
  const detail = <TrialNotes key={trial.id} trial={trial} report={report} records={data.reports} />
  const switchWorld = (world: Topic) => {
    if (world !== topic) select({ world }, { replace: true })
  }

  function moveTab(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const direction = event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowRight' ? 1 : 0
    if (!direction && event.key !== 'Home' && event.key !== 'End') return
    event.preventDefault()
    const last = chapters.length - 1
    const next = direction ? (index + direction + chapters.length) % chapters.length : event.key === 'Home' ? 0 : last
    const destination = chapters[next].topic
    document.getElementById(`journal-tab-${destination}`)?.focus()
    switchWorld(destination)
  }

  return <main className="journal content-width">
    <header className="journal-header">
      <Link className="back-link" to="/topics"><span aria-hidden="true">←</span> Worlds</Link>
      <div className="journal-title">
        <img src={`${import.meta.env.BASE_URL}assets/common/mark.png`} alt="" width={48} height={48} />
        <h1 ref={heading} tabIndex={-1}>Adventurer’s Journal</h1>
      </div>
      <p>Read the latest saved session for each trial, including its replays. Progress is saved in this browser, and older reports may be unavailable.</p>
    </header>
    {status !== 'ok' && <p className="topic-notice" role="status">{status === 'unavailable'
      ? 'Saved progress is unavailable in this browser.' : 'Some saved progress could not be read.'}</p>}
    <div className="journal-tabs" role="tablist" aria-label="Worlds">
      {chapters.map(({ topic: chapter, name }, index) => <button type="button" role="tab" key={chapter}
        className={`theme-${chapter}`} id={`journal-tab-${chapter}`} aria-controls={`journal-world-${chapter}`}
        aria-selected={topic === chapter} tabIndex={topic === chapter ? 0 : -1}
        onClick={() => switchWorld(chapter)} onKeyDown={(event) => moveTab(event, index)}>{name}</button>)}
    </div>
    {chapters.map(({ topic: chapter }) => <section key={chapter} className={`journal-spread theme-${chapter}`}
      id={`journal-world-${chapter}`} role="tabpanel" tabIndex={0} aria-labelledby={`journal-tab-${chapter}`} hidden={chapter !== topic}>
      {chapter === topic && <>
        <div className="journal-index">
          <img className="journal-art" src={`${import.meta.env.BASE_URL}assets/${world.folder}/preview.png`} width={320} height={192} alt="" />
          <h2 id="journal-index-heading">Trial index</h2>
          <ul aria-labelledby="journal-index-heading" role="list">
            {entries.map((entry) => {
              const active = trial.id === entry.id
              const saved = latestTrialReport(data.reports, topic, entry.id)
              return <li key={entry.id}>
                <button className="journal-trial" type="button" aria-pressed={active} aria-controls={active ? 'journal-notes' : undefined}
                  onClick={() => select({ world: topic, trial: entry.id }, { replace: true })}>
                  <strong>{entry.title}</strong><span>{saved ? savedStage(saved) : status === 'ok' ? 'No saved progress' : 'No readable progress'}</span>
                </button>
                {compact && active && detail}
              </li>
            })}
          </ul>
        </div>
        {!compact && detail}
      </>}
    </section>)}
  </main>
}
