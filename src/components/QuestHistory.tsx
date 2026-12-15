import { Link } from 'react-router-dom'
import { trialPath } from '../app/trialPaths'
import { conceptFeedback } from '../learning/feedback'
import { assessmentStatus, conceptStatusLabels } from '../learning/learningReport'
import type { LearningReport } from '../learning/mastery'
import { exactReportPath, explainFinding, questEvidence, questHistory } from '../quests/history'
import type { CustomSummary } from '../quests/customLearning'

export function QuestEvidence({ summary, report }: { summary?: CustomSummary; report?: LearningReport }) {
  const { rows, review } = questEvidence(summary, report)
  const next = rows.find(({ status }) => status === 'needs_practice')
  return <>
    {review.length > 0 && <p>{review.filter(({ correct }) => correct).length} of {review.length} assessment answers correct.</p>}
    {rows.length ? <ul className="quest-evidence">
      {rows.map(({ skill, observed, practised, status, finding, assessment }) => <li key={skill}>
        <strong>{conceptFeedback(skill).name}</strong>
        <p>{conceptStatusLabels[status]}{observed ? ' · Observed in Discover' : ''}{practised ? ' · Practised' : ''}</p>
        {finding && <p>{explainFinding(finding)}</p>}
        {status === 'needs_practice' && assessment === 'not_assessed' && <p>Independent assessment still needed.</p>}
      </li>)}
    </ul> : <p>No skill-level evidence is available.</p>}
    {next && <p><strong>Next step</strong> · {conceptFeedback(next.skill).practice}</p>}
  </>
}

export function QuestStages({ progress }: { progress: ReturnType<typeof questHistory>['exact'][number]['progress'] }) {
  return <dl className="quest-progress">
    <div><dt>Discover</dt><dd>{progress.discovery}</dd></div>
    <div><dt>Practise</dt><dd>{progress.practice}</dd></div>
    <div><dt>Assessment</dt><dd><span>{progress.assessment}</span>{progress.score && <small> · {progress.score.correct}/{progress.score.total} correct</small>}</dd></div>
  </dl>
}

export default function QuestHistory({ history }: { history: ReturnType<typeof questHistory> }) {
  const { exact, concepts, orphaned } = history
  return <section className="journal-quests" aria-labelledby="journal-quests-heading">
    <header className="quest-history-header"><h2 id="journal-quests-heading">Personal Quests</h2>
      <Link className="button button-primary" to="/quests">Create a quest →</Link>
    </header>
    {!exact.length && !concepts.length && !orphaned.length && <p>No saved quests yet. Start with your C++ or play an example.</p>}
    {exact.length > 0 && <ul className="quest-history" aria-label="Custom Quest discoveries">
      {exact.map(({ summary, title, href, report, progress }) => <li key={summary.id}>
        <h3><Link to={href}>{title}</Link></h3>
        <p className="quest-meta">Exact-source discovery · {summary.firstTry} of {summary.prompted} first try · {summary.assisted} with help</p>
        <QuestStages progress={progress} />
        {summary.practice?.target && <p>Practice focus · {conceptFeedback(summary.practice.target).name}</p>}
        {report && <Link to={exactReportPath(report)!}>View practice and assessment report →</Link>}
        <details><summary>Learning evidence</summary><QuestEvidence summary={summary} report={report} />
          {!report && <p>{summary.practice ? 'Open the discovery summary or re-import the code to start a new run.'
            : 'Try concept practice when a compatible new challenge is unavailable.'}</p>}
        </details>
      </li>)}
    </ul>}
    {concepts.length > 0 && <ul className="quest-history" aria-label="Concept-practice quests">{concepts.map(({ quest, stages, completed, href }) =>
      <li key={quest.id}>
        <h3><Link to={href}>{quest.title}</Link></h3>
        <p className="quest-meta">Concept practice · {completed} of {stages.length} trials complete</p>
        <details><summary>Trial progress and learning evidence</summary>
          <ul className="quest-evidence">{stages.map(({ trial, status, report, id }) => <li key={id}>
            <strong>{trial.title}</strong><p>{status}{report ? ' · ' + assessmentStatus(report) : ''}</p>
            {report && <>
              <Link to={trialPath('results', trial.world, trial.id, { entry: quest, stage: { id } }) + '&run=' + report.runId}>View session report</Link>
              <QuestEvidence report={report} />
            </>}
          </li>)}</ul>
        </details>
      </li>)}</ul>}
    {orphaned.length > 0 && <ul className="quest-history" aria-label="Custom Quest practice reports">
      {orphaned.map(({ id, trial, href, report, progress }) => <li key={id}>
        <h3><Link to={href}>Practice report · {trial.title}</Link></h3>
        <QuestStages progress={progress} />
        <details><summary>Learning evidence</summary><QuestEvidence report={report} /></details>
      </li>)}
    </ul>}
  </section>
}
