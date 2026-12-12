import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { useJourney } from '../app/Journey'
import { CodePanel } from '../components/CodePanel'
import { Dialog } from '../components/Dialog'
import { LearningProgress } from '../components/LearningProgress'
import { worlds } from '../content/worlds'
import { assessmentReview } from '../learning/assessment'
import { skillNames } from '../learning/misconceptions'
import { conceptStatusLabels, summarizeLearningReport } from '../learning/learningReport'
import type { LearningReport } from '../learning/mastery'
import { makeReport } from '../session/controller'
import { clearProgress, readProgress } from '../storage/progress'

function exportReport(report: LearningReport, records: readonly LearningReport[]) {
  const transfer = report.assessment && report.completed ? assessmentReview(report.topic, report.assessment) : []
  const earlier = new Map(records.filter((entry) => entry.topic === report.topic).map((entry) => [entry.runId, entry]))
  const previousPracticeCycles: LearningReport[] = []
  earlier.delete(report.runId)
  for (let id = report.previousRunId; id;) {
    const cycle = earlier.get(id)
    if (!cycle) break
    previousPracticeCycles.unshift(cycle)
    earlier.delete(id)
    id = cycle.previousRunId
  }
  const download = document.createElement('a')
  const url = URL.createObjectURL(new Blob([JSON.stringify({ ...report, transfer, previousPracticeCycles }, null, 2)], { type: 'application/json' }))
  download.href = url
  download.download = `mindtrace-${report.topic}-${report.seed.toString(16)}.json`
  download.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export default function Results() {
  const { session, restart, storageFailed } = useJourney()
  const topic = session.program.config.topic
  const navigate = useNavigate()
  const [confirmClear, setConfirmClear] = useState(false)
  const [clearFailed, setClearFailed] = useState(false)
  const saved = useMemo(() => readProgress(), [])
  const heading = useRef<HTMLHeadingElement>(null)
  const report = session.phase === 'results' ? makeReport(session) : saved.data.reports.find((attempt) => attempt.topic === topic)
  useEffect(() => { heading.current?.focus() }, [])
  if (session.phase === 'transfer') return <Navigate to={`/transfer/${topic}`} replace />
  if (!report) return <Navigate to="/topics" replace state={{ noReport: true }} />

  const { review, concepts, overview } = summarizeLearningReport(report)
  const totalCorrect = review.filter(({ correct }) => correct).length

  return <main className={`study study-results content-width theme-${topic}`}>
    <header className="study-header">
      <Link className="back-link" to="/topics"><span aria-hidden="true">←</span> Worlds</Link>
      <LearningProgress stage={report.assessment ? 'Assessment' : report.rooms.length === 2 ? 'Practise' : 'Discover'} />
      <h1 ref={heading} tabIndex={-1}>Learning report</h1>
      <p>{worlds[topic].name} · {report.completed ? 'Session complete' : !report.assessment && report.practice === 'completed' ? 'Practice cycle complete' : 'Incomplete session'}</p>
    </header>
    {storageFailed && <p className="topic-notice" role="status">This browser could not save the report. You can export it now.</p>}
    <section className="report-overview" aria-labelledby="assessment-heading">
      <div><h2 id="assessment-heading">{report.assessment?.repeatedPool ? 'Practice assessment results' : 'Independent assessment results'}</h2>
        <p>{report.assessment?.repeatedPool ? 'Practice score from a previously seen question pool.'
          : report.completed ? 'Three C++ questions answered without gameplay help.' : 'The score is available after all three questions are submitted.'}</p>
      </div>
      <p className="result-score">{report.completed ? `${totalCorrect} / ${review.length} correct` : `${report.assessment?.answers.length ?? 0} / 3 submitted`}</p>
    </section>
    <section className="report-section report-summary" aria-labelledby="summary-heading">
      <h2 id="summary-heading">Session summary</h2>
      <p>{overview}</p>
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
          <CodePanel code={item.code} />
          <dl><dt>Your answer</dt><dd>{item.selected}</dd><dt>Expected answer</dt><dd>{item.answer}</dd></dl>
          <p>{item.explanation}</p>
        </div>
      </details>)}
    </section>}
    <div className="button-row report-actions">
      <Link className="button button-primary" to={`/play/${topic}`} onClick={restart}>Play again</Link>
      <Link className="button" to="/topics">Choose another world</Link>
      <button type="button" onClick={() => exportReport(report, [...saved.data.reports, ...session.archivedCycles])}>Export my progress</button>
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
