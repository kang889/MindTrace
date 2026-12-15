import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { trialPath } from '../app/trialPaths'
import { getTrial } from '../engine/concepts/registry'
import { deleteCustomSummary, deleteQuest, readProgress, saveQuest } from '../storage/progress'
import { analyseSource } from '../quests/parser'
import type { QuestAnalysis } from '../quests/parser'
import { prepareCustomQuest } from '../quests/customSession'
import { stationNames } from '../quests/customTrace'
import { conceptFeedback } from '../learning/feedback'
import { stageReport, stageStatus } from '../quests/metadata'
import type { Quest } from '../quests/metadata'
import { worlds } from '../content/worlds'

export default function Quests() {
  const [search, setSearch] = useSearchParams()
  const navigate = useNavigate()
  const [source, setSource] = useState('')
  const [message, setMessage] = useState('')
  const [analysis, setAnalysis] = useState<QuestAnalysis>()
  const [selected, setSelected] = useState<string[]>([])
  const [saved, setSaved] = useState(readProgress)
  const [busy, setBusy] = useState(false)
  const active = useRef<AbortController | null>(null)
  const fileRead = useRef(0)
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    const refresh = () => setSaved(readProgress())
    window.addEventListener('storage', refresh)
    heading.current?.focus()
    return () => { active.current?.abort(); window.removeEventListener('storage', refresh) }
  }, [])
  const quest = saved.data.quests.find((quest) => quest.id === search.get('quest'))
  const custom = saved.data.customQuests.find(({ id }) => id === search.get('custom'))
  const linked = custom && saved.data.reports.find((report) => report.customDiscoveryId === custom.id && report.trialId === custom.practice?.trialId)
  const linkedTrial = linked && getTrial(linked.trialId)
  const exact = analysis && 'trace' in analysis.exact ? analysis.exact.trace : undefined
  useEffect(() => {
    if (!quest) return
    active.current?.abort()
    setSource('')
    setAnalysis(undefined)
  }, [quest])
  function changedSource(value: string) {
    fileRead.current++
    active.current?.abort()
    setBusy(false)
    setSource(value)
    setAnalysis(undefined)
    setMessage('')
  }
  async function fileSelected(file?: File) {
    if (!file) return
    changedSource('')
    const reading = fileRead.current
    try {
      if (!file.name.toLowerCase().endsWith('.cpp') || file.size > 2048) throw new Error()
      const text = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(await file.arrayBuffer())
      if (reading === fileRead.current) changedSource(text)
    } catch { if (reading === fileRead.current) setMessage('Choose a UTF-8 .cpp text file of at most 2 KiB.') }
  }
  async function analyse() {
    active.current?.abort()
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    setAnalysis(undefined)
    setMessage('Reading your code…')
    try {
      const result = await analyseSource(source, controller.signal)
      if (controller.signal.aborted) return
      setAnalysis(result)
      setSelected(result.allocations.map((entry) => entry.trialId))
      setMessage('trace' in result.exact ? 'Your code is ready to play.' : result.allocations.length ? 'Choose the trials for your quest.' : 'No supported trials found. Choose a world to explore the existing trials.')
    } catch (error) { if (!controller.signal.aborted) setMessage((error as Error).message) }
    finally { if (!controller.signal.aborted) setBusy(false) }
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
    <Link className="back-link" to="/journal">← My Learning</Link>
    <div className="journal-title"><img src={import.meta.env.BASE_URL + 'assets/common/mark.png'} alt="" width={48} height={48} />
      <h1 ref={heading} tabIndex={-1}>{quest ? quest.title : custom ? 'Custom Quest discovery' : 'Personal Quests'}</h1></div>
    <p>{quest ? 'Practise the concepts in your code. The game uses a different example.' : custom ? 'Exact-source discovery summary' : 'Play supported C++ code or practise its concepts in separate authored trials.'}</p>
    {saved.status !== 'ok' && <p role="alert">Some saved progress is unavailable. You can still choose a world.</p>}
    {custom ? <>
      <section className="report-section"><h2>Discovery results</h2>
        <p>{custom.firstTry} of {custom.prompted} decisions correct on the first try · {custom.assisted} with help.</p>
        <p>{custom.observed.length ? 'Observed: ' + custom.observed.map((skill) => conceptFeedback(skill).name).join(', ') + '.' : 'No reviewed learning skills were observed.'}</p>
        <p>Discovery tracks your predictions. Independent results are recorded in the authored practice report when available.</p>
        {custom.practice?.target && <p>Practice focus: {conceptFeedback(custom.practice.target).name}.</p>}
        {linkedTrial && <Link className="button button-quiet" to={trialPath('results', linkedTrial.world, linkedTrial.id, undefined, custom.id)}>View practice and assessment report</Link>}
        {!linkedTrial && <p>{custom.practice ? 'The linked practice report is unavailable.' : 'No compatible fresh practice was available.'}</p>}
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
      {search.has('custom') && <p role="status">The live run is unavailable. Re-import your C++ code to start again.</p>}
      {saved.data.customQuests.length > 0 && <section className="report-section"><h2>Custom discoveries</h2><ul>
        {saved.data.customQuests.map((entry, i) => <li key={entry.id}><Link to={'/quests?custom=' + entry.id}>Custom Quest discovery {saved.data.customQuests.length - i}</Link> · {entry.firstTry} of {entry.prompted} correct on the first try</li>)}
      </ul></section>}
      {saved.data.quests.length > 0 && <section className="report-section"><h2>Your quests</h2><ul>{saved.data.quests.map((quest) =>
        <li key={quest.id}><Link to={'/quests?quest=' + quest.id}>{quest.title}</Link> · {quest.stages.filter((stage) => stageStatus(stage, saved.data.reports) === 'Complete').length} of {quest.stages.length} trials complete</li>)}</ul></section>}
      <section className="report-section"><h2>Create a quest</h2><p>Your code stays in this browser tab and is never saved or sent. Only learning summaries, trial choices and progress are saved.</p>
        <details><summary>Examples and limits</summary>
          <p>Try bounded loops, direct recursion, fixed int arrays or pointers and references to local ints. Each stage teaches one concept with a new example.</p>
          <pre>{`void grid() { int n = 0; for (int i = 0; i < 2; ++i) for (int j = 0; j < 3; ++j) ++n; }
int fib(int n) { if (n <= 1) return n; return fib(n - 1) + fib(n - 2); }
void chests() { int a[3] = {4, 7, 2}; a[1] = 5; }
void vault() { int a = 3, b = 7; int* p = &a; int* q = p; p = &b; *q = 6; }`}</pre>
          <p>Range-for, dynamic allocation, pointer arithmetic, overloaded calls and more complex syntax need manual review.</p>
        </details>
        <label htmlFor="quest-source">C++ code · up to 2 KiB</label>
        <textarea id="quest-source" value={source} onChange={(event) => changedSource(event.target.value)} rows={8} spellCheck={false} />
        <label className="quest-file">Or choose a .cpp file <input type="file" accept=".cpp" onChange={(event) => { void fileSelected(event.target.files?.[0]); event.target.value = '' }} /></label>
        <div className="button-row"><button className="button button-primary" disabled={busy || !source.trim()} onClick={analyse}>Analyse code</button>
          {busy && <button className="button button-quiet" onClick={() => { active.current?.abort(); setBusy(false); setMessage('Analysis cancelled.') }}>Cancel analysis</button>}
          <button className="button button-quiet" onClick={() => changedSource('')}>Clear code</button></div>
      </section>
      {analysis && <section className="report-section" aria-labelledby="quest-exact">
        <h2 id="quest-exact">Play your code</h2>
        {exact ? <>
          <p>{exact.entry === 'main' ? 'Starts at your int main() without external input.' : 'Runs this statement fragment from top to bottom with no external input.'}</p>
          <p>{exact.steps.length} trace steps · {Array.from(new Set(exact.steps.map(({ station }) => stationNames[station]))).join(', ')}.</p>
          <p>Exact play supports a bounded subset of integer C++. Re-import your code after a reload to play it again.</p>
          <button className="button button-primary" onClick={() => {
            prepareCustomQuest({ source, trace: exact })
            void navigate('/play/custom-quest')
          }}>Play your code</button>
        </> : <p>{'reason' in analysis.exact && analysis.exact.reason}</p>}
      </section>}
      {analysis && <section className="report-section" aria-label="Practise concepts"><h2>Choose your trials</h2>
        <p><strong>Practise concepts</strong> traces separate authored examples matched to your code.</p>
        {analysis.warnings.map((warning) => <p key={warning}>{warning}</p>)}
        {analysis.allocations.map((entry) => <div className={`report-section theme-${getTrial(entry.trialId)!.world}`} key={entry.trialId}>
          <label><input type="checkbox" checked={selected.includes(entry.trialId)} onChange={(event) => setSelected(event.target.checked ? [...selected, entry.trialId] : selected.filter((id) => id !== entry.trialId))} /> {getTrial(entry.trialId)?.title}</label>
          <p>{worlds[getTrial(entry.trialId)!.world].name}</p><p>{entry.reason}</p>{entry.spans.map((span, index) => <details key={index}><summary>Source lines {span.startLine}–{span.endLine}</summary>
            <pre>{source.split('\n').slice(span.startLine - 1, span.endLine).join('\n')}</pre></details>)}
        </div>)}
        {analysis.allocations.length > 0 && <button className="button button-primary" disabled={!selected.length} onClick={confirm}>Accept quest</button>}
      </section>}
    </>}
    <p role="status">{message}</p><Link to="/topics">Choose a world</Link>
  </main>
}
