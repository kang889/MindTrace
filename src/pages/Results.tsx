import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useJourney } from '../app/Journey'
import { useAudio } from '../audio/AudioProvider'
import { completionCue } from '../audio/policy'
import { trialPath, trialPicker } from '../app/trialPaths'
import { CodePanel } from '../components/CodePanel'
import { ConceptNote } from '../components/ConceptNote'
import { Dialog } from '../components/Dialog'
import { LearningProgress } from '../components/LearningProgress'
import { worlds } from '../content/worlds'
import { defaultTrial, getTrial, trialForConfig } from '../engine/concepts/registry'
import { assessmentReview } from '../learning/assessment'
import { cumulativeEvidence, learnerSnapshot } from '../learning/diagnose'
import { conceptFeedback } from '../learning/feedback'
import { assessmentStatus, challengeProgress, conceptStatusLabels, summarizeLearningReport } from '../learning/learningReport'
import type { LearningReport } from '../learning/mastery'
import { latestTrialReport, linkedPracticeCycles } from '../learning/mastery'
import { makeReport } from '../session/controller'
import { stageStatus } from '../quests/metadata'
import { exactProgress } from '../quests/history'
import { QuestEvidence, QuestStages } from '../components/QuestHistory'
import { clearProgress, readProgress } from '../storage/progress'

function exportReport(report: LearningReport, records: readonly LearningReport[]) {
  const transfer = report.assessment && report.completed ? assessmentReview(report.topic, report.assessment) : []
  const previousPracticeCycles = linkedPracticeCycles(report, records)
  const trial = getTrial(report.trialId) ?? defaultTrial(report.topic)
  const cycles = [...previousPracticeCycles, report]
  const evidenceSummary = {
    chainId: report.chainId ?? cycles[0].runId,
    includedRunIds: cycles.map(({ runId }) => runId),
    exposedGameplaySignatures: [...new Set(cycles.flatMap(({ rooms, events }) => [
      ...rooms.map(({ signature }) => signature),
      ...events.flatMap(({ kind, payload }) => kind === 'variant_started' && typeof payload.signature === 'string' ? [payload.signature] : []),
    ]))],
    exposedAssessmentSignatures: [...new Set(cycles.flatMap(({ events }) => events.flatMap(({ kind, payload }) =>
      kind === 'assessment_item_displayed' && typeof payload.signature === 'string' ? [payload.signature] : [])))],
    concepts: learnerSnapshot(report.topic, cumulativeEvidence(report.topic, previousPracticeCycles, report.runId, report.evidence), trial.skills),
  }
  const download = document.createElement('a')
  const url = URL.createObjectURL(new Blob([JSON.stringify({ ...report, transfer, previousPracticeCycles, evidenceSummary }, null, 2)], { type: 'application/json' }))
  download.href = url
  download.download = `mindtrace-${trial.id}-${report.seed.toString(16)}.json`
  download.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Results() {
  const { quest, session, restart, storageFailed } = useJourney()
  const { manager, reset: resetAudio } = useAudio()
  const topic = session.program.config.topic
  const trial = trialForConfig(session.program.config)
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const fromJournal = search.get('from') === 'journal'
  const customId = search.get('custom')
  const journalPath = `/journal?world=${topic}&trial=${trial.id}`
  const journalState = fromJournal ? { focusReport: true } : undefined
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearFailed, setClearFailed] = useState(false)
  const saved = useMemo(() => readProgress(), [])
  const heading = useRef<HTMLHeadingElement>(null)
  const report = session.phase === 'results' ? makeReport(session) : quest
    ? saved.data.reports.find((entry) => quest.stage.runIds.includes(entry.runId) && entry.trialId === trial.id && (!search.get('run') || entry.runId === search.get('run')))
    : customId ? saved.data.reports.find((entry) => entry.customDiscoveryId === customId && entry.trialId === trial.id
      && (!search.has('run') || entry.runId === search.get('run')))
      : latestTrialReport(saved.data.reports, topic, trial.id)
  useEffect(() => { heading.current?.focus() }, [])
  useEffect(() => {
    if (!completionCue(session, false)) return
    let questComplete = false
    if (quest) {
      const { data } = readProgress()
      const entry = data.quests.find(({ id }) => id === quest.entry.id)
      const previous = data.reports.filter(({ runId }) => runId !== session.runId)
      questComplete = !!entry && entry.stages.every((stage) => stage.id === quest.stage.id
        ? stageStatus(stage, data.reports) === 'Complete' && stageStatus(stage, previous) !== 'Complete'
        : stageStatus(stage, previous) === 'Complete')
    }
    manager.cue(`completed:${session.runId}`, questComplete ? 'quest' : 'trial')
  }, [manager, quest, session])
  if (session.phase === 'transfer') return <Navigate to={trialPath('transfer', topic, trial.id, quest)} replace />
  if (!report) return <Navigate to={customId ? '/quests?custom=' + customId : trialPicker(topic)} replace state={{ noReport: true }} />

  const records = [...session.archivedCycles, ...saved.data.reports]
  const previous = linkedPracticeCycles(report, records)
  const { review, concepts, overview } = summarizeLearningReport(report, previous)
  const totalCorrect = review.filter(({ correct }) => correct).length
  const newQuestions = review.filter(({ fresh }) => fresh).length
  const assessment = assessmentStatus(report)
  const answersSubmitted = report.assessment?.answers.length ?? 0
  const unavailable = assessment === 'Assessment unavailable'
  const allRepeated = review.length > 0 && !newQuestions
  const discovery = saved.data.customQuests.find(({ id }) => id === report.customDiscoveryId)
  const nextQuestStage = quest?.entry.stages[quest.entry.stages.findIndex((stage) => stage.id === quest.stage.id) + 1]

  return <main className={`study study-results content-width theme-${topic}`}>
    {quest && <nav className="button-row"><Link className="button button-quiet" to={`/quests?quest=${quest.entry.id}`}>Return to quest</Link>
      {report.completed && nextQuestStage && <Link className="button button-primary"
        to={trialPath('play', getTrial(nextQuestStage.trialId)!.world, nextQuestStage.trialId,
          { entry: quest.entry, stage: nextQuestStage })}>Next trial</Link>}</nav>}
    <header className="study-header">
      <Link className="back-link" to={fromJournal ? journalPath : '/topics'} state={journalState}>
        <span aria-hidden="true">←</span> {fromJournal ? 'Back to My Learning' : 'Worlds'}
      </Link>
      <LearningProgress stage={report.assessment ? 'Assessment' : report.customDiscoveryId || report.rooms.length === 2 ? 'Practise' : 'Discover'} />
      <h1 ref={heading} tabIndex={-1}>Learning report</h1>
      <p>{worlds[topic].name} · {trial.title}</p>
      {report.customDiscoveryId && <p>Authored practice after <Link to={'/quests?custom=' + report.customDiscoveryId}>Custom Quest discovery</Link>. Discovery choices are recorded separately.</p>}
    </header>
    {storageFailed && <p className="topic-notice" role="status">This browser could not save the report. You can export it now.</p>}
    {report.customDiscoveryId && <section className="report-section" aria-labelledby="quest-evidence-heading">
      <h2 id="quest-evidence-heading">Personal Quest progress</h2>
      <QuestStages progress={exactProgress(discovery, report)} />
      <details><summary>Discovery and practice evidence</summary><QuestEvidence summary={discovery} report={report} /></details>
      <Link to="/journal?view=quests">Personal Quests in the Journal →</Link>
    </section>}
    <section className="report-section report-leading" aria-labelledby="skills-heading">
      <h2 id="skills-heading">Concept results</h2>
      {Object.entries(conceptStatusLabels).map(([status, label]) => {
        const group = concepts.filter((concept) => concept.status === status)
        if (!group.length) return null
        const id = `report-${status}`
        return <section className="report-concept-group" key={status} aria-labelledby={id}>
          <h3 id={id} data-status={status}>{label} ({group.length})</h3>
          <ul className="report-concepts" role="list">
            {group.map((concept) => <li key={concept.skill}>
              <ConceptNote concept={concept} heading={<h4>{conceptFeedback(concept.skill).name}</h4>} />
            </li>)}
          </ul>
        </section>
      })}
    </section>
    <section className="report-section report-summary" aria-labelledby="summary-heading">
      <h2 id="summary-heading">Session summary</h2>
      <p><strong>{challengeProgress(report)}.</strong> {overview}</p>
      {previous.length > 0 && <p>Concept results include earlier practice in this session.</p>}
    </section>
    <section className="report-overview" aria-labelledby="assessment-heading">
      <div><h2 id="assessment-heading">{report.completed
        ? allRepeated ? 'Practice assessment results' : 'Independent assessment results'
        : assessment}</h2>
        {report.assessment && <p>{unavailable ? 'There were fewer than three distinct questions available.'
          : allRepeated ? 'All three questions were previously seen.'
            : report.completed && newQuestions < review.length ? `${newQuestions} of 3 questions were new. Questions you’ve seen before count as practice.`
              : report.completed ? 'Three C++ questions answered without gameplay help.'
                : answersSubmitted ? 'Results are shown after all three answers are submitted.' : 'No answers submitted yet.'}</p>}
      </div>
      {report.completed && <p className="result-score">{totalCorrect} / {review.length} correct</p>}
      {!report.completed && answersSubmitted > 0 && <p className="result-score">{answersSubmitted} of 3 submitted</p>}
    </section>
    <nav className="button-row report-actions" aria-label="Session actions">
      <Link className="button button-primary" to={journalPath} state={journalState}>My Learning</Link>
      <Link className="button" to={trialPath('play', topic, trial.id, quest)} onClick={restart}>Play again</Link>
    </nav>
    <details className="report-section report-disclosure">
      <summary><h2>Gameplay details</h2></summary>
      {report.practice === 'unavailable' && <p>No new practice challenge was available.</p>}
      {report.rooms.length === 0 && <p>No completed challenges to show yet.</p>}
      {report.rooms.length > 0 && <ul className="report-rooms">
        {report.rooms.map((room, index) => <li key={room.signature}>
          <strong>{report.customDiscoveryId ? 'Authored practice' : `Challenge ${index + 1}`}</strong>
          <p>{room.independentAttempts ? `${room.independentCorrect} / ${room.independentAttempts} correct on the first try without help` : 'No first attempts without help'}</p>
          {room.assistedSteps > 0 && <p>{room.assistedSteps} {room.assistedSteps === 1 ? 'step' : 'steps'} completed with help</p>}
          {room.repeated && <p>You’ve played this challenge before.</p>}
        </li>)}
      </ul>}
    </details>
    {review.length > 0 && <details className="report-section report-disclosure">
      <summary><h2>Detailed answer review</h2></summary>
      <div className="report-review">
        {review.map((item, index) => <details key={item.id}>
          <summary><span>{index + 1}. {item.prompt}</span><strong data-status={item.correct ? 'transfer_demonstrated' : 'needs_practice'}>{item.correct ? 'Correct' : 'Incorrect'}</strong></summary>
          <div className="review-body">
            {!item.fresh && <p>Previously seen question</p>}
            <CodePanel code={item.code} />
            <dl><dt>Your answer</dt><dd>{item.selected}</dd><dt>Expected answer</dt><dd>{item.answer}</dd></dl>
            <p><strong>How the code runs</strong></p>
            <p>{item.explanation}</p>
          </div>
        </details>)}
      </div>
    </details>}
    <nav className="report-shortcuts" aria-label="Explore">
      <Link to={trialPicker(topic)}>Choose another trial</Link>
      <Link to="/topics">Choose another world</Link>
    </nav>
    <details className="report-tools">
      <summary>Progress tools</summary>
      <div className="button-row">
        <button type="button" className="button-quiet" onClick={() => exportReport(report, records)}>Export my progress</button>
        <button type="button" className="button-quiet" onClick={() => setConfirmClear(true)}>Clear local progress</button>
      </div>
    </details>
    {confirmClear && <Dialog title="Clear local progress?" close={() => setConfirmClear(false)}>
      <p>This removes saved MindTrace reports, quests, question history and preferences from this browser.</p>
      {clearFailed && <p role="alert">This browser could not clear the saved data.</p>}
      <div className="button-row"><button type="button" onClick={() => {
        if (clearProgress()) { resetAudio(); void navigate('/topics', { replace: true }) }
        else setClearFailed(true)
      }}>Clear saved data</button>
      <button type="button" className="button-primary" onClick={() => setConfirmClear(false)}>Cancel</button></div>
    </Dialog>}
  </main>
}
