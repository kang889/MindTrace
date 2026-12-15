import { useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Link, useBlocker, useLocation } from 'react-router-dom'
import { trialPath } from '../app/trialPaths'
import { useAudio } from '../audio/AudioProvider'
import { roomScene } from '../audio/policy'
import { AdventurerGuide } from '../components/AdventurerGuide'
import { AudioSettings } from '../components/AudioSettings'
import { CodePanel } from '../components/CodePanel'
import { Dialog } from '../components/Dialog'
import { LearningProgress } from '../components/LearningProgress'
import { customQuestRoom } from '../content/maps'
import GameHost from '../game/GameHost'
import type { GameControls } from '../game/bridge'
import type { Direction } from '../game/world/grid'
import { trialForConfig } from '../engine/concepts/registry'
import { conceptFeedback } from '../learning/feedback'
import { explainFinding } from '../quests/history'
import { questExamples } from '../quests/examples'
import { chooseCustomPractice, customSummary, prepareCustomPractice } from '../quests/customLearning'
import type { CustomInput } from '../quests/customSession'
import { createCustomSession, customChoices, customConfirmation, pendingCustomQuest, prepareCustomQuest, reduceCustomSession } from '../quests/customSession'
import { stationNames } from '../quests/customTrace'
import type { Snapshot, ValueView } from '../quests/customTrace'
import { guideSeen, readProgress, rememberGuideDismissed, saveCustomSummary } from '../storage/progress'

const movement: [Direction, string][] = [['up', '↑'], ['left', '←'], ['down', '↓'], ['right', '→']]

function shownValue(value: ValueView) {
  if (Array.isArray(value)) return '[' + value.map((entry) => entry ?? 'uninitialised').join(', ') + ']'
  if (value === null) return 'Uninitialised'
  if (typeof value === 'number') return String(value)
  return '→ ' + value.name + ' · cell ' + value.address + (value.alive ? '' : ' · out of scope')
}

function LiveState({ state }: { state: Snapshot }) {
  return <section className="panel inspector" aria-labelledby="custom-live">
    <header className="panel-heading"><h2 id="custom-live">Live state</h2></header>
    {state.length ? <ol className="frames" aria-label="Frames, oldest to active">
      {state.map(({ id, name, slots }, index) => <li key={id} className={index === state.length - 1 ? 'frame-active' : undefined}>
        <code>{name} · frame {id}</code><span>{index === state.length - 1 ? 'Active' : 'Waiting'}</span>
        <dl className="variables custom-variables">
          {slots.map((cell) => <div key={cell.id}><dt>{cell.name} <small>· cell {cell.id}</small></dt><dd>{shownValue(cell.value)}</dd></div>)}
        </dl>
      </li>)}
    </ol> : <p>No active frames.</p>}
  </section>
}

export default function CustomQuest() {
  const [input] = useState(pendingCustomQuest)
  useEffect(() => { prepareCustomQuest() }, [])
  if (!input) return <main className="study content-width">
    <h1>Re-import your C++ code</h1>
    <p>Your source and live trace were kept in this page. Re-import your code to start a new custom run.</p>
    <Link className="button button-primary" to="/quests">Return to Personal Quests</Link>
  </main>
  return <Adventure input={input} />
}

function Adventure({ input }: { input: CustomInput }) {
  const { trace, source } = input
  const { pathname } = useLocation()
  const { manager } = useAudio()
  const [session, dispatch] = useReducer(
    (current: ReturnType<typeof createCustomSession>, command: Parameters<typeof reduceCustomSession>[2] | { kind: 'restart' }) =>
      command.kind === 'restart' ? createCustomSession(crypto.randomUUID(), current.seed) : reduceCustomSession(trace, current, command),
    undefined, () => createCustomSession(crypto.randomUUID(), crypto.getRandomValues(new Uint32Array(1))[0]),
  )
  const [dialog, setDialog] = useState<'guide' | 'help' | 'pause' | 'restart' | 'audio' | undefined>(() => guideSeen() ? undefined : 'guide')
  const [message, setMessage] = useState('')
  const [nearby, setNearby] = useState('')
  const [storageFailed, setStorageFailed] = useState(false)
  const controls = useRef<GameControls>(null)
  const actions = useRef<HTMLDivElement>(null)
  const focusActions = useRef(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const repairHeading = useRef<HTMLHeadingElement>(null)
  const [exposure] = useState(() => readProgress().data.exposed)
  const step = trace.steps[session.index]
  const orienting = session.phase === 'orient'
  const repairing = session.phase === 'repair'
  const done = session.phase === 'complete'
  const choices = useMemo(() => orienting ? [] : customChoices(step, session.seed, session.index), [orienting, step, session.seed, session.index])
  const room = useMemo(() => customQuestRoom(orienting ? undefined : step?.station, choices), [orienting, step, choices])
  const plan = useMemo(() => done ? chooseCustomPractice(input, session, exposure) : undefined, [done, input, session, exposure])
  const summary = useMemo(() => done ? customSummary(session, input, plan) : undefined, [done, session, input, plan])
  const probe = repairing ? customConfirmation(step, session) : undefined
  const blocker = useBlocker(({ currentLocation, nextLocation }) => !done && currentLocation.pathname !== nextLocation.pathname)
  const paused = Boolean(dialog) || blocker.state === 'blocked'
  const phase = repairing ? 'repair' : done ? 'complete' : orienting ? 'orient' : 'play'
  useLayoutEffect(() => manager.setRoom(pathname, roomScene('memory', phase, paused)), [manager, pathname, phase, paused])
  useLayoutEffect(() => () => manager.clearRoom(pathname), [manager, pathname])
  useEffect(() => {
    if (session.action) manager.cue('custom:' + session.id + ':' + session.revision, session.action.correct ? 'correct' : 'corrective')
  }, [manager, session.id, session.revision, session.action])
  useEffect(() => {
    if (done) heading.current?.focus()
    else if (repairing) repairHeading.current?.focus()
    else if (focusActions.current) actions.current?.querySelector('button')?.focus()
    focusActions.current = false
  }, [session.revision, done, repairing])
  useEffect(() => {
    if (summary && !saveCustomSummary(summary)) setStorageFailed(true)
  }, [summary])
  function act(choice: string, focus: boolean) {
    focusActions.current = focus
    setMessage('')
    dispatch({ kind: 'commit', intent: { id: choice, runId: session.id, revision: session.revision } })
  }
  function closeGuide() {
    if (dialog === 'guide') rememberGuideDismissed()
    setDialog(undefined)
  }
  if (summary) {
    const trial = plan && trialForConfig(plan.variant.program.config)
    const target = plan?.variant.target?.skill
    const finding = target ? summary.findings.find(({ skill }) => skill === target) : summary.findings[0]
    return <main className="study content-width custom-quest theme-memory">
      <header className="study-header">
        <Link className="back-link" to="/quests">← Personal Quests</Link>
        <LearningProgress stage="Discover" />
        <h1 ref={heading} tabIndex={-1}>Custom Quest complete</h1>
        <p>{summary.firstTry} of {summary.prompted} decisions correct on the first try · {summary.assisted} with help.</p>
      </header>
      {storageFailed && <p role="status">Your browser could not save this discovery summary.</p>}
      <div className="checkpoint-layout">
        <div className="panel quest-handoff">
          <section><h2>What to practise</h2>
            <p>{target ? conceptFeedback(target).name : trial ? trial.title : finding ? conceptFeedback(finding.skill).name : 'No specific difficulty identified'}</p>
          </section>
          <section><h2>Why this challenge</h2>
            {finding && <p>{explainFinding(finding)}</p>}
            {target ? <p>This fresh challenge targets {conceptFeedback(target).name.toLowerCase()}. {conceptFeedback(target).practice}</p>
              : trial ? <p>{finding ? 'A fresh challenge for that difficulty was unavailable. This one practises a related concept.'
                : 'Your decisions showed no specific gap to target. This challenge practises a related concept.'}</p>
                : <p>No fresh compatible practice was available from these decisions.</p>}
          </section>
          <section><h2>Your next challenge</h2>
            {trial && plan ? <>
              <p><strong>{trial.title}</strong> · {trial.description}</p>
              <Link className="button button-primary" to={trialPath('play', trial.world, trial.id, undefined, session.id)}
                onClick={() => prepareCustomPractice(plan)}>Start practice · {trial.title}</Link>
            </> : <Link className="button button-primary" to="/quests">Practise concepts</Link>}
          </section>
        </div>
        <div>
          {summary.observed.length > 0 && <p>Observed in Discover · {summary.observed.map((skill) => conceptFeedback(skill).name).join(', ')}.</p>}
          <p>Independent assessment has not started.</p>
          {trace.result !== undefined && <p>Main returned <strong>{trace.result}</strong>.</p>}
          <details className="quest-final-state"><summary>View source and final state</summary>
            <CodePanel code={source.split(/\r?\n/)} /><LiveState state={trace.final} />
          </details>
        </div>
      </div>
    </main>
  }
  return <main className={'play content-width custom-quest theme-memory' + (repairing ? ' play-feedback' : orienting ? ' play-orient' : '')}
    onKeyDown={(event) => { if (event.key === 'Enter' && event.repeat) event.preventDefault() }}>
    <header className="play-header">
      <div><Link className="back-link" to="/quests">← Personal Quests</Link><h1>{input.exampleId ? questExamples[input.exampleId].title : 'Custom Quest'}</h1></div>
      <div className="toolbar" aria-label="Game options">
        <button onClick={() => setDialog('help')}>Help</button>
        <button onClick={() => setDialog('audio')}>Audio</button>
        <button onClick={() => setDialog('pause')}>Pause</button>
      </div>
    </header>
    <LearningProgress stage="Discover" />
    <section className="objective" aria-labelledby="custom-objective">
      <img src={import.meta.env.BASE_URL + 'assets/common/mark.png'} width={32} height={32} alt="" />
      <div><h2 id="custom-objective">{orienting ? 'Read the sign to begin' : step.label}</h2>
        {!orienting && <code className="custom-source-range">{source.slice(step.span.start, step.span.end).split('\n')[0]}</code>}</div>
      <p className="objective-progress">{orienting ? 'Orientation' : 'Step ' + (session.index + 1) + ' of ' + trace.steps.length}</p>
    </section>
    <div className="play-grid">
      <section className="map-panel" aria-label="Room map">
        <div className="map-top"><span>Trace chamber</span><span>{orienting ? 'Start' : stationNames[step.station]}</span></div>
        <div className="map-content" inert={repairing}>
          <GameHost ref={controls} folder="memory" view={{
            runId: session.id, variantId: 'exact-discovery', revision: session.revision, room, blocked: paused || repairing,
            action: session.action,
          }} bridge={{ commit: (intent) => { if (!paused) dispatch({ kind: 'commit', intent }) }, message: setMessage }}
          onNearby={(object) => setNearby(object?.label ?? '')} onPause={() => setDialog('pause')} />
        </div>
        <div className="map-controls">
          <p id="map-instructions" className="map-instructions"><span><kbd>WASD</kbd> or arrows to move</span><span><kbd>E</kbd> or <kbd>Space</kbd> to interact</span></p>
          {!repairing && <div className="movement" aria-label="On-screen movement">{movement.map(([direction, label]) =>
            <button type="button" key={direction} aria-label={'Move ' + direction} onClick={() => controls.current?.move(direction)}>{label}</button>)}</div>}
        </div>
      </section>
      <aside className="trace"><CodePanel code={source.split(/\r?\n/)} activeLine={orienting ? undefined : step.span.line}
        phase={orienting ? 'Inspect the sign to start the trace' : stationNames[step.station]} />
        <LiveState state={orienting ? [] : step.before} /></aside>
      <div className="interaction">
        <section className="panel action-panel" aria-label="Room controls">
          <div className="action-heading"><h2 ref={repairHeading} tabIndex={repairing ? -1 : undefined}>{repairing ? 'Check your reasoning' : 'Choose an action'}</h2>
            {!repairing && <p>{nearby ? <><kbd>E</kbd> {nearby}</> : choices.length ? 'Approach a marked object or choose below.' : 'Continue to see the next state.'}</p>}</div>
          {repairing ? probe ? <>
            <p>{probe.prompt}</p>
            <div className="button-row">{probe.options.map((option, answer) => <button key={option}
              onClick={() => dispatch({ kind: 'confirm', revision: session.revision, answer })}>{option}</button>)}
              <button onClick={() => dispatch({ kind: 'confirm', revision: session.revision, answer: null })}>Skip reasoning check</button></div>
          </> : <>
            <p role="status">{session.verdict} {step.label} The next answer is <strong>{step.observed === 'reference-write' ? 'Cell ' + step.answer : String(step.answer)}</strong>. Check the current line and live state before retrying.</p>
            <button onClick={() => { focusActions.current = true; dispatch({ kind: 'retry', revision: session.revision }) }}>Retry step</button>
          </> : <div className="button-row" aria-label="Available actions" ref={actions}>
            {orienting ? <button className="button-primary" onClick={() => act('orient', true)}>Read the sign</button>
              : choices.length ? choices.map(({ id, label }) => <button key={id} onClick={() => act(id, true)}>{label}</button>)
                : <button className="button-primary" onClick={() => act('continue', true)}>Continue</button>}
          </div>}
          {message && <p className="action-status" role="status">{message}</p>}
        </section>
      </div>
    </div>
    {blocker.state === 'blocked' && <Dialog title="Leave this custom run?" close={() => blocker.reset()}>
      <p>Re-import your code to start a new run.</p><div className="button-row">
        <button className="button-primary" onClick={() => blocker.reset()}>Keep playing</button>
        <button onClick={() => blocker.proceed()}>Leave quest</button></div>
    </Dialog>}
    {(dialog === 'guide' || dialog === 'help') && blocker.state !== 'blocked' && <AdventurerGuide mode={dialog === 'guide' ? 'welcome' : 'help'}
      orienting={orienting} close={closeGuide} hint={!orienting && !repairing && step.assessable ? () => {
        setDialog(undefined); dispatch({ kind: 'hint', revision: session.revision })
      } : undefined} />}
    {dialog === 'audio' && <Dialog title="Audio settings" close={() => setDialog(undefined)}><AudioSettings /></Dialog>}
    {dialog === 'pause' && <Dialog title="Game paused" close={() => setDialog(undefined)}><div className="button-row">
      <button className="button-primary" onClick={() => setDialog(undefined)}>Resume</button>
      <button onClick={() => setDialog('restart')}>Restart</button></div></Dialog>}
    {dialog === 'restart' && <Dialog title="Restart this custom run?" close={() => setDialog('pause')}><div className="button-row">
      <button className="button-primary" onClick={() => { dispatch({ kind: 'restart' }); setMessage(''); setDialog(undefined) }}>Restart quest</button>
      <button onClick={() => setDialog('pause')}>Cancel</button></div></Dialog>}
  </main>
}
