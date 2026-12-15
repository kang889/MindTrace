import { useEffect, useRef, useState } from 'react'
import type { KeyboardEvent, Ref } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { trialPath } from '../app/trialPaths'
import { isTopic, worlds } from '../content/worlds'
import { defaultTrial, getTrial, trials } from '../engine/concepts/registry'
import type { Topic } from '../engine/types'
import { conceptFeedback } from '../learning/feedback'
import { assessmentStatus, challengeProgress, conceptStatusLabels, summarizeLearningReport } from '../learning/learningReport'
import type { ConceptSummary } from '../learning/learningReport'
import { latestTrialReport, linkedPracticeCycles } from '../learning/mastery'
import type { LearningReport } from '../learning/mastery'
import { ConceptNote } from '../components/ConceptNote'
import { progressKey, readProgress } from '../storage/progress'
import { stageStatus } from '../quests/metadata'

const chapters = Object.values(worlds)
const statusOrder = ['needs_practice', 'understanding_demonstrated', 'not_assessed'] as const

function TrialNotes({ trial, report, records, reportLink }: {
  trial: (typeof trials)[number]
  report?: LearningReport
  records: readonly LearningReport[]
  reportLink: Ref<HTMLAnchorElement>
}) {
  const previous = report ? linkedPracticeCycles(report, records) : []
  const summary = report && summarizeLearningReport(report, previous)
  const notes: ConceptSummary[] = summary?.concepts ?? trial.skills.map((skill) =>
    ({ skill, status: 'not_assessed', current: [], details: [] }))
  const earlierMissing = (previous[0] ?? report)?.previousRunId
  const familiar = report?.rooms.some(({ repeated }) => repeated) || summary?.review.some(({ fresh }) => !fresh)
  const action = report ? 'Revisit trial' : 'Explore trial'
  return <article className="journal-notes" id="journal-notes" aria-labelledby="journal-trial-title">
    <header>
      <h2 id="journal-trial-title">{trial.title}</h2>
      <p>{trial.description}</p>
      {report && <ul className="journal-session-status" aria-label="Latest session status" role="list">
        <li>{challengeProgress(report)}</li><li>{assessmentStatus(report)}</li>
      </ul>}
      {earlierMissing && <p className="journal-note">Some earlier practice from this session is unavailable.</p>}
    </header>
    <div className="button-row journal-actions">
      <Link className="button button-primary" to={trialPath('play', trial.world, trial.id)} aria-label={`${action} ${trial.title}`}>{action}</Link>
      {report && <Link className="button button-quiet" ref={reportLink} to={`${trialPath('results', trial.world, trial.id)}?from=journal`}
        aria-label={`View session report for ${trial.title}`}>View session report</Link>}
    </div>
    <section className="journal-field-notes" aria-labelledby="journal-field-heading">
      <h3 id="journal-field-heading">Field notes</h3>
      {familiar && <p>Challenges and questions you’ve seen before count as practice.</p>}
      {statusOrder.map((status) => {
        const concepts = notes.filter((note) => note.status === status)
        if (!concepts.length) return null
        return <section key={status} className="journal-concept-group" aria-labelledby={`journal-${status}`}>
          <h4 id={`journal-${status}`} className="journal-status" data-status={status}><i aria-hidden="true" />{`${conceptStatusLabels[status]} (${concepts.length})`}</h4>
          {status === 'not_assessed' && <p>We need more evidence to assess understanding.</p>}
          <ul role="list">
            {concepts.map((concept) => <li key={concept.skill}>
              <ConceptNote compact concept={concept} heading={<h5>{conceptFeedback(concept.skill).name}</h5>} />
            </li>)}
          </ul>
        </section>
      })}
    </section>
  </article>
}

export default function Journal() {
  const [selection, select] = useSearchParams()
  const { state } = useLocation()
  const [{ data, status }, setProgress] = useState(readProgress)
  const orphanedCustomReports = data.reports.flatMap((report, index) => {
    const id = report.customDiscoveryId
    const trial = getTrial(report.trialId)
    if (!id || !trial || data.customQuests.some((entry) => entry.id === id)
      || data.reports.slice(0, index).some((record) => record.customDiscoveryId === id)) return []
    return [{ id, trial }]
  })
  const [compact, setCompact] = useState(() => window.matchMedia('(max-width: 700px)').matches)
  const heading = useRef<HTMLHeadingElement>(null)
  const reportLink = useRef<HTMLAnchorElement>(null)
  const restoreReportFocus = useRef(state?.focusReport === true)
  useEffect(() => {
    const target = restoreReportFocus.current ? reportLink.current ?? heading.current : heading.current
    target?.focus()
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
  const detail = <TrialNotes key={trial.id} trial={trial} report={report} records={data.reports} reportLink={reportLink} />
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
      <p>See what you did in your latest saved session for each trial, including any extra practice. This browser may not have older reports.</p>
    </header>
    <section className="report-section"><h2>Personal Quests</h2>
      {orphanedCustomReports.length > 0 && <ul aria-label="Custom Quest practice reports">
        {orphanedCustomReports.map(({ id, trial }) => <li key={id}>
          <Link to={trialPath('results', trial.world, trial.id, undefined, id)}>Practice report · {trial.title}</Link>
        </li>)}
      </ul>}
      {data.customQuests.length > 0 && <ul aria-label="Custom Quest discoveries">
        {data.customQuests.map((entry, i) => <li key={entry.id}>
          <Link to={'/quests?custom=' + entry.id}>Custom Quest discovery {data.customQuests.length - i}</Link> · Exact-source discovery
        </li>)}
      </ul>}
      <ul>{data.quests.map((quest) => <li key={quest.id}><Link to={`/quests?quest=${quest.id}`}>{quest.title}</Link> · {quest.stages.filter((stage) => stageStatus(stage, data.reports) === 'Complete').length} of {quest.stages.length} trials complete</li>)}</ul>
      <Link className="button button-quiet" to="/quests">Open quest book / Create a quest</Link></section>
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
                  <strong>{entry.title}</strong><span>{saved ? saved.assessment ? assessmentStatus(saved)
                    : saved.rooms.length ? challengeProgress(saved) : 'Session incomplete'
                    : status === 'ok' ? 'No saved progress' : 'Saved progress unavailable'}</span>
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
