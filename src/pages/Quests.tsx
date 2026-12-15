import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { trialPath } from '../app/trialPaths'
import { getTrial } from '../engine/concepts/registry'
import { deleteCustomSummary, deleteQuest, readProgress, saveQuest } from '../storage/progress'
import { analyseSource } from '../quests/parser'
import type { QuestAnalysis } from '../quests/parser'
import { exampleIds, questExamples } from '../quests/examples'
import type { QuestExampleId } from '../quests/examples'
import { prepareCustomQuest } from '../quests/customSession'
import { stationNames } from '../quests/customTrace'
import { problemGuidance, QuestError } from '../quests/questProblem'
import type { QuestProblem } from '../quests/questProblem'
import { exactReportPath, questHistory } from '../quests/history'
import { QuestEvidence, QuestStages } from '../components/QuestHistory'
import { conceptFeedback } from '../learning/feedback'
import { stageReport, stageStatus } from '../quests/metadata'
import type { Quest } from '../quests/metadata'
import { worlds } from '../content/worlds'

// Drafts survive route changes in this tab without going into browser storage.
let draft = ''

export default function Quests() {
  const [search, setSearch] = useSearchParams()
  const navigate = useNavigate()
  const [source, setSource] = useState(() => draft)
  const [message, setMessage] = useState('')
  const [problem, setProblem] = useState<QuestProblem>()
  const results = useRef<HTMLHeadingElement>(null)
  const [analysis, setAnalysis] = useState<QuestAnalysis>()
  const [selected, setSelected] = useState<string[]>([])
  const [saved, setSaved] = useState(readProgress)
  const [busy, setBusy] = useState<'editor' | QuestExampleId>()
  const editor = useRef<HTMLTextAreaElement>(null)
  const active = useRef<AbortController | null>(null)
  const fileRead = useRef({ revision: 0 })
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const refresh = () => setSaved(readProgress())
    window.addEventListener('storage', refresh)
    heading.current?.focus()
    const uploads = fileRead.current
    return () => { uploads.revision++; active.current?.abort(); window.removeEventListener('storage', refresh) }
  }, [])
  const quest = saved.data.quests.find((quest) => quest.id === search.get('quest'))
  const history = questHistory(saved.data)
  const adventure = history.exact.find(({ summary }) => summary.id === search.get('custom'))
  const custom = adventure?.summary
  const linked = adventure?.report
  const exact = analysis && 'trace' in analysis.exact ? analysis.exact.trace : undefined
  const exactProblem = analysis && 'problem' in analysis.exact ? analysis.exact.problem : undefined
  useEffect(() => { if (analysis) results.current?.focus() }, [analysis])
  useEffect(() => {
    if (!quest) return
    active.current?.abort()
    setBusy(undefined)
    setAnalysis(undefined)
  }, [quest])
  function changedSource(value: string) {
    fileRead.current.revision++
    active.current?.abort()
    setBusy(undefined)
    draft = value
    setSource(value)
    setAnalysis(undefined)
    setMessage('')
    setProblem(undefined)
  }
  async function fileSelected(file?: File) {
    if (!file) return
    const uploads = fileRead.current
    const reading = ++uploads.revision
    try {
      if (!file.name.toLowerCase().endsWith('.cpp') || file.size > 2048) throw new Error()
      const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer())
      if (reading === uploads.revision) changedSource(text)
    } catch { if (reading === uploads.revision) setMessage('Choose a UTF-8 .cpp text file of at most 2 KiB.') }
  }
  async function analyse(exampleId?: QuestExampleId) {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setBusy(exampleId ?? 'editor')
    setAnalysis(undefined)
    setProblem(undefined)
    setMessage(exampleId ? `Preparing ${questExamples[exampleId].title}…` : 'Reading your code…')
    try {
      const code = exampleId ? questExamples[exampleId].source : source
      const result = await analyseSource(code, controller.signal)
      if (controller.signal.aborted) return
      if (exampleId) {
        if ('trace' in result.exact) {
          prepareCustomQuest({ source: code, trace: result.exact.trace, exampleId })
          void navigate('/play/custom-quest')
        } else { setProblem(result.exact.problem); setMessage(result.exact.reason) }
        return
      }
      setAnalysis(result)
      setSelected(result.allocations.map((entry) => entry.trialId))
      setMessage('trace' in result.exact ? 'Your code is ready to play.' : result.allocations.length ? 'Choose the trials for your quest.' : 'No supported trials found. Choose a world to explore the existing trials.')
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof QuestError) setProblem(error.problem)
      setMessage(error instanceof Error ? error.message : 'The local analyser is unavailable.')
    }
    finally { if (!controller.signal.aborted) setBusy(undefined) }
  }
  function cancel() {
    active.current?.abort()
    setBusy(undefined)
    setMessage('Analysis cancelled.')
  }
  function confirm() {
    if (!analysis || !selected.length || busy) return
    const quest: Quest = {
      version: 1, id: crypto.randomUUID(), title: `${getTrial(selected[0])!.title}${selected.length > 1 ? ` and ${selected.length - 1} more` : ' quest'}`, language: 'cpp', fidelity: 'concept-practice',
      partial: analysis.warnings.length > 0, limitations: analysis.warnings,
      stages: analysis.allocations.filter((entry) => selected.includes(entry.trialId)).map((entry) =>
        ({ id: crypto.randomUUID(), trialId: entry.trialId, spans: entry.spans, runIds: [] })),
    }
    if (!saveQuest(quest)) { setMessage('Your browser could not save this quest. Free some storage or choose a world.'); return }
    changedSource('')
    setSaved(readProgress())
    setSearch({ quest: quest.id })
  }
  return <main className="content-width study quest-book">
    <Link className="back-link" to="/journal?view=quests">← My Learning</Link>
    <div className="journal-title"><img src={import.meta.env.BASE_URL + 'assets/common/mark.png'} alt="" width={48} height={48} />
      <h1 ref={heading} tabIndex={-1}>{quest ? quest.title : adventure ? adventure.title : 'Personal Quests'}</h1></div>
    <p>{quest ? 'Practise the concepts in your code. The game uses a different example.' : custom ? 'Exact-source discovery summary' : 'Turn your C++ code into a playable adventure.'}</p>
    {saved.status !== 'ok' && <p role="alert">Some saved progress is unavailable. You can still choose a world.</p>}
    {custom ? <>
      <section className="report-section"><h2>Discovery results</h2>
        {adventure && <QuestStages progress={adventure.progress} />}
        <p>{custom.firstTry} of {custom.prompted} decisions correct on the first try · {custom.assisted} with help.</p>
        <p>{custom.observed.length ? 'Observed: ' + custom.observed.map((skill) => conceptFeedback(skill).name).join(', ') + '.' : 'No reviewed learning skills were observed.'}</p>
        <p>Discovery tracks your predictions. Independent results are recorded in the authored practice report when available.</p>
        {custom.practice?.target && <p>Practice focus: {conceptFeedback(custom.practice.target).name}.</p>}
        {linked && <Link className="button button-quiet" to={exactReportPath(linked)!}>View practice and assessment report</Link>}
        {!linked && <p>{adventure?.progress.practice === 'History unavailable' ? 'The linked practice report is unavailable.'
          : custom.practice ? 'Practice was planned. Re-import the code to start a new run.' : 'No compatible fresh practice was available.'}</p>}
        <details><summary>Learning evidence</summary><QuestEvidence summary={custom} report={linked} /></details>
      </section>
      <p>Only this summary was saved. To replay the source, re-import your code.</p>
      <div className="button-row"><Link className="button button-primary" to="/quests">Re-import code</Link>
        <button className="button button-quiet" onClick={() => {
          if (!window.confirm('Delete this discovery summary? Your authored practice reports will remain saved.')) return
          if (deleteCustomSummary(custom.id)) { setSaved(readProgress()); setSearch({}) }
          else setMessage('Your browser could not delete the discovery summary.')
        }}>Delete discovery summary</button></div>
    </> : quest ? <>
      <p>{quest.stages.filter((stage) => stageStatus(stage, saved.data.reports) === 'Complete').length} of {quest.stages.length} trials complete.</p>
      {quest.partial && !quest.limitations?.length && <p>This quest covers part of your code. Some operations need manual review.</p>}
      {quest.limitations?.map((limitation) => <p key={limitation}>{limitation}</p>)}
      <ol className="quest-stages">{quest.stages.map((stage) => {
        const trial = getTrial(stage.trialId)!
        const report = stageReport(stage, saved.data.reports)
        const params = 'quest=' + quest.id + '&stage=' + stage.id
        return <li key={stage.id} className={'report-section theme-' + trial.world}>
          <img className="quest-world-art" src={`${import.meta.env.BASE_URL}assets/${worlds[trial.world].folder}/preview.png`} alt="" width={128} height={77} />
          <h2>{trial.title}</h2><p>{worlds[trial.world].name} · {stageStatus(stage, saved.data.reports)}</p><p>{trial.description}</p>
          <div className="button-row"><Link className="button button-primary" to={trialPath('play', trial.world, trial.id) + '?' + params}>{stage.runIds.length ? 'Restart trial' : 'Begin trial'}</Link>
            {report && <Link className="button button-quiet" to={trialPath('results', trial.world, trial.id) + '?' + params + '&run=' + report.runId}>View session report</Link>}</div>
        </li>
      })}</ol>
      <p>Leaving a trial lets you restart it later. This browser keeps up to 20 reports and 20 quests. Older history may become unavailable.</p>
      <button className="button button-quiet" onClick={() => {
        if (window.confirm('Delete this quest? Your learning reports will remain saved.')) {
          if (deleteQuest(quest.id)) { setSaved(readProgress()); setSearch({}) }
          else setMessage('Your browser could not delete this quest. Try again.')
        }
      }}>Delete quest</button> <Link to="/quests">All quests</Link>
    </> : <>
      {search.has('custom') && <p>The live run is unavailable. Re-import your C++ code to start again.</p>}
      <section className="panel quest-creator" aria-labelledby="quest-create">
        <header><span className="quest-sprite" aria-hidden="true" /><h2 id="quest-create">Create your adventure</h2></header>
        <label htmlFor="quest-source">C++ code <span className="quest-meta">· up to 2 KiB</span></label>
        <textarea ref={editor} id="quest-source" aria-describedby={problem ? 'quest-editor-message' : undefined}
          aria-invalid={problem?.code === 'syntax' || problem?.code === 'invalid' || undefined} value={source} onChange={(event) => changedSource(event.target.value)} rows={6} spellCheck={false} />
        <div className="quest-editor-actions">
          <label className="quest-file">Or choose a .cpp file <input type="file" accept=".cpp" onChange={(event) => { void fileSelected(event.target.files?.[0]); event.target.value = '' }} /></label>
          <div className="button-row"><button className="button button-primary" disabled={!!busy || !source.trim()} onClick={() => void analyse()}>Analyse code</button>
            {busy === 'editor' && <button className="button button-quiet" onClick={cancel}>Cancel analysis</button>}
            {source && <button className="button button-quiet" onClick={() => { changedSource(''); editor.current?.focus() }}>Clear code</button>}</div>
        </div>
        <p className="quest-meta">Code stays in this tab. Only learning progress is saved.</p>
        <details><summary>Supported code and limits</summary>
          <p>Exact play supports short integer programs with loops, conditions, fixed arrays, direct calls, and simple pointers and references. Use a statement fragment or a program with <code>int main()</code>.</p>
          <p>The examples below show supported forms. Includes, input/output, and dynamic memory require a different environment.</p>
        </details>
        <p className="quest-message" role="status" id="quest-editor-message">{message}{problem && ' ' + problemGuidance(problem).next}</p>
      </section>
      {analysis && <div className="quest-modes">
        <section className="report-section" aria-labelledby="quest-exact">
          <h2 id="quest-exact" ref={results} tabIndex={-1}>Play your code</h2>
          {exact ? <>
            <p>{exact.entry === 'main' ? 'Starts at int main() with no external input.' : 'Runs your statement fragment from the first line.'}</p>
            <p className="quest-meta">{exact.steps.length} trace steps · {Array.from(new Set(exact.steps.map(({ station }) => stationNames[station]))).join(', ')}.</p>
            <button className="button button-primary" onClick={() => {
              prepareCustomQuest({ source, trace: exact })
              void navigate('/play/custom-quest')
            }}>Play your code</button>
          </> : exactProblem && <>
            <p><strong>{problemGuidance(exactProblem).title}</strong></p>
            <p>{'reason' in analysis.exact && analysis.exact.reason}</p>
            <p>{problemGuidance(exactProblem).next}</p>
          </>}
        </section>
        <section className="report-section" aria-label="Practise concepts">
          <h2>Practise concepts</h2>
          <p>Trace separate authored examples matched to your code.</p>
          {analysis.warnings.map((warning) => <p key={warning}>{warning}</p>)}
          {analysis.allocations.length > 0 ? <>
            <h3>Choose your trials</h3>
            <ul className="quest-options">{analysis.allocations.map((entry) => {
              const trial = getTrial(entry.trialId)!
              return <li key={entry.trialId}>
                <label><input type="checkbox" checked={selected.includes(entry.trialId)} onChange={(event) => setSelected(event.target.checked ? [...selected, entry.trialId] : selected.filter((id) => id !== entry.trialId))} /> {trial.title}</label>
                <p className="quest-meta">{worlds[trial.world].name} · {entry.reason}</p>
                {entry.spans.map((span, index) => <details key={index}><summary>Source lines {span.startLine}–{span.endLine}</summary>
                  <pre>{source.split('\n').slice(span.startLine - 1, span.endLine).join('\n')}</pre></details>)}
              </li>
            })}</ul>
            <button className={exact ? 'button button-quiet' : 'button button-primary'} disabled={!selected.length} onClick={confirm}>Accept quest</button>
          </> : <p>No concepts matched. Try an example below or choose an existing world.</p>}
        </section>
      </div>}
      <section className="quest-examples" aria-labelledby="quest-examples">
        <div className="section-rule"><h2 id="quest-examples">Try an example adventure</h2><span /></div>
        <ul>{exampleIds.map((id) => {
          const example = questExamples[id]
          return <li key={id}>
            <span className="quest-sprite" style={{ '--quest-sprite-frame': example.sprite } as CSSProperties} aria-hidden="true" />
            <div className="quest-example-title"><h3>{example.title}</h3><p className="quest-meta">{example.description}</p></div>
            <button className="button button-quiet" aria-label={'Play ' + example.title} disabled={!!busy} onClick={() => void analyse(id)}>
              {busy === id ? 'Preparing…' : 'Play →'}
            </button>
            <details className="quest-example-code"><summary aria-label={'View code for ' + example.title}>View code</summary>
              <pre><code>{example.source}</code></pre>
              <button className="button button-quiet" onClick={() => {
                if (source.trim() && source !== example.source && !window.confirm('Replace the current editor draft with this example?')) return
                changedSource(example.source)
                editor.current?.focus()
              }}>Edit in creator</button>
            </details>
            {busy === id && <button className="button button-quiet quest-example-code" onClick={cancel}>Cancel analysis</button>}
          </li>
        })}</ul>
      </section>
      <section className="report-section quest-recent"><h2>Quest history</h2>
        {history.exact.length || history.concepts.length ? <ul className="quest-recent-list">
          {history.exact.slice(0, 2).map(({ title, href, summary, progress }) => <li key={summary.id}><Link to={href}>{title}</Link> · Discover {progress.discovery.toLowerCase()}</li>)}
          {history.concepts.slice(0, history.exact.length ? 1 : 2).map(({ quest, href, completed, stages }) =>
            <li key={quest.id}><Link to={href}>{quest.title}</Link> · {completed} of {stages.length} trials complete</li>)}
        </ul> : <p>No saved quests yet.</p>}
        <Link to="/journal?view=quests">View Personal Quests in the Journal →</Link>
      </section>
    </>}
    {(quest || custom) && message && <p role="status">{message}</p>}
    <Link to="/topics">Choose a world</Link>
  </main>
}
