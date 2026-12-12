import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useJourney } from '../app/Journey'
import { trialPath, trialPicker } from '../app/trialPaths'
import { CodePanel } from '../components/CodePanel'
import { Dialog } from '../components/Dialog'
import { LearningProgress } from '../components/LearningProgress'
import { worlds } from '../content/worlds'
import { defaultTrial, getTrial, trialForConfig } from '../engine/concepts/registry'
import { assessmentReview } from '../learning/assessment'
import { cumulativeEvidence, learnerSnapshot } from '../learning/diagnose'
import { skillNames } from '../learning/misconceptions'
import { conceptStatusLabels, summarizeLearningReport } from '../learning/learningReport'
import type { LearningReport } from '../learning/mastery'
import { linkedPracticeCycles } from '../learning/mastery'
import { makeReport } from '../session/controller'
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
  const { session, restart, storageFailed } = useJourney()
  const topic = session.program.config.topic
  const trial = trialForConfig(session.program.config)
  const navigate = useNavigate()
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearFailed, setClearFailed] = useState(false)
  const saved = useMemo(() => readProgress(), [])
  const heading = useRef<HTMLHeadingElement>(null)
  const report = session.phase === 'results' ? makeReport(session) : saved.data.reports.find((attempt) => attempt.trialId === trial.id)
  useEffect(() => { heading.current?.focus() }, [])
  if (session.phase === 'transfer') return <Navigate to={trialPath('transfer', topic, trial.id)} replace />
  if (!report) return <Navigate to={trialPicker(topic)} replace state={{ noReport: true }} />

  const records = [...saved.data.reports, ...session.archivedCycles]
  const previous = linkedPracticeCycles(report, records)
  const { review, concepts, overview } = summarizeLearningReport(report, previous)
  const totalCorrect = review.filter(({ correct }) => correct).length
  const freshSuccesses = new Set(review.filter(({ fresh, correct }) => fresh && correct).map(({ primary }) => primary))
  const newQuestions = review.filter(({ fresh }) => fresh).length
  const unavailable = report.assessment && 'items' in report.assessment && report.assessment.items.length === 0
  const allRepeated = review.length > 0 && !newQuestions

  return <main className={`study study-results content-width theme-${topic}`}>
    <header className="study-header">
      <Link className="back-link" to="/topics"><span aria-hidden="true">←</span> Worlds</Link>
      <LearningProgress stage={report.assessment ? 'Assessment' : report.rooms.length === 2 ? 'Practise' : 'Discover'} />
      <h1 ref={heading} tabIndex={-1}>Learning report</h1>
      <p>{worlds[topic].name} · {trial.title} · {report.completed ? 'Session complete' : !report.assessment && report.practice === 'completed' ? 'Practice cycle complete' : 'Incomplete session'}</p>
    </header>
    {storageFailed && <p className="topic-notice" role="status">This browser could not save the report. You can export it now.</p>}
    <section className="report-overview" aria-labelledby="assessment-heading">
      <div><h2 id="assessment-heading">{unavailable ? 'Assessment unavailable' : allRepeated ? 'Practice assessment results' : 'Independent assessment results'}</h2>
        <p>{unavailable ? 'There were fewer than three distinct questions available.'
          : allRepeated ? 'All three questions were previously seen.'
            : report.completed && newQuestions < review.length ? `${newQuestions} of 3 questions were new. Only new questions contribute independent assessment evidence.`
              : report.completed ? 'Three C++ questions answered without gameplay help.' : 'The score is available after all three questions are submitted.'}</p>
      </div>
      {!unavailable && <p className="result-score">{report.completed ? `${totalCorrect} / ${review.length} correct` : `${report.assessment?.answers.length ?? 0} / 3 submitted`}</p>}
    </section>
    <section className="report-section report-summary" aria-labelledby="summary-heading">
      <h2 id="summary-heading">Session summary</h2>
      <p>{overview}</p>
      {previous.length > 0 && <p>Concept results include earlier practice cycles in this session.</p>}
    </section>
    <section className="report-section" aria-labelledby="skills-heading">
      <h2 id="skills-heading">Concept results</h2>
      <ul className="report-concepts" role="list">
        {concepts.map(({ skill, status, current, history }) => <li key={skill}>
          <div className="concept-heading">
            <strong>{skillNames[skill]}</strong>
            <span data-status={status}>{conceptStatusLabels[status]}</span>
          </div>
          {current && <p>{current}</p>}
          {history && <p>{history}</p>}
          {status === 'understanding_demonstrated' && !current && !history
            && <p>{freshSuccesses.has(skill) ? 'Correct on a new assessment question.' : 'Demonstrated without help in gameplay.'}</p>}
        </li>)}
      </ul>
    </section>
    <section className="report-section" aria-labelledby="practice-heading">
      <h2 id="practice-heading">Gameplay performance</h2>
      <p className="room-count">{report.rooms.length} / 2 challenges complete</p>
      {report.practice === 'unavailable' && <p>Fresh practice was unavailable for this run.</p>}
      {report.rooms.length > 0 && <ul className="report-rooms">
        {report.rooms.map((room) => <li key={room.signature}>
          <strong>{room.reason === 'initial' ? 'Entry challenge' : 'Practice challenge'}</strong>
          <p>{room.independentAttempts ? `${room.independentCorrect} / ${room.independentAttempts} correct on the first try without help` : 'No first attempts without help'}</p>
          {room.assistedSteps > 0 && <p>{room.assistedSteps} {room.assistedSteps === 1 ? 'step' : 'steps'} completed with assistance</p>}
          {room.repeated && <p>Previously seen trace</p>}
        </li>)}
      </ul>}
    </section>
    {review.length > 0 && <section className="report-review" aria-labelledby="review-heading">
      <h2 id="review-heading">Detailed answer review</h2>
      {review.map((item, index) => <details key={item.id}>
        <summary><span>{index + 1}. {item.prompt}</span><strong data-status={item.correct ? 'transfer_demonstrated' : 'needs_practice'}>{item.correct ? 'Correct' : 'Incorrect'}</strong></summary>
        <div className="review-body">
          {!item.fresh && <p>Previously seen question</p>}
          <CodePanel code={item.code} />
          <dl><dt>Your answer</dt><dd>{item.selected}</dd><dt>Expected answer</dt><dd>{item.answer}</dd></dl>
          <p>{item.explanation}</p>
        </div>
      </details>)}
    </section>}
    <div className="button-row report-actions">
      <Link className="button button-primary" to={trialPath('play', topic, trial.id)} onClick={restart}>Play again</Link>
      <Link className="button" to={trialPicker(topic)}>Choose another trial</Link>
      <Link className="button" to="/topics">Choose another world</Link>
      <button type="button" onClick={() => exportReport(report, records)}>Export my progress</button>
      <button type="button" className="button-quiet" onClick={() => setConfirmClear(true)}>Clear local progress</button>
    </div>
    {confirmClear && <Dialog title="Clear local progress?" close={() => setConfirmClear(false)}>
      <p>This removes saved MindTrace reports, question history and preferences from this browser.</p>
      {clearFailed && <p role="alert">This browser could not clear the saved data.</p>}
      <div className="button-row"><button type="button" onClick={() => {
        if (clearProgress()) void navigate('/topics', { replace: true })
        else setClearFailed(true)
      }}>Clear saved data</button>
      <button type="button" className="button-primary" onClick={() => setConfirmClear(false)}>Cancel</button></div>
    </Dialog>}
  </main>
}
