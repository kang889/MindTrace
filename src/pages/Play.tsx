import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useLocation, useNavigate } from 'react-router-dom'
import { useJourney } from '../app/Journey'
import { useAudio } from '../audio/AudioProvider'
import { roomScene } from '../audio/policy'
import { trialPath, trialPicker } from '../app/trialPaths'
import { AudioSettings } from '../components/AudioSettings'
import { AdventurerGuide } from '../components/AdventurerGuide'
import { Checkpoint } from '../components/Checkpoint'
import { CodePanel, StateInspector } from '../components/CodePanel'
import { Dialog } from '../components/Dialog'
import { FeedbackPanel } from '../components/FeedbackPanel'
import { LearningProgress } from '../components/LearningProgress'
import { roomFor } from '../content/maps'
import type { RoomObject } from '../content/maps'
import { worlds } from '../content/worlds'
import { trialForConfig } from '../engine/concepts/registry'
import GameHost from '../game/GameHost'
import type { GameControls, WorldInteraction } from '../game/bridge'
import type { Direction } from '../game/world/grid'
import { getStep } from '../session/controller'
import { guideSeen, rememberGuideDismissed } from '../storage/progress'

const movement: { direction: Direction; symbol: string }[] = [
  { direction: 'up', symbol: '↑' }, { direction: 'left', symbol: '←' },
  { direction: 'down', symbol: '↓' }, { direction: 'right', symbol: '→' },
]
const phaseLabels = {
  FIRST_BODY: 'Enter the first do-while body',
  ACCESS: 'Read the indexed cell', BOUNDARY: 'Check the valid range', VISIT: 'Visit an element',
  BIND: 'Follow the address', DEREFERENCE: 'Read the target cell', MEMORY_WRITE: 'Change the bound cell',
  PARAMETER: 'Enter the call', PARAMETER_RETURN: 'Trace the parameter and caller',
  VALUE: 'Read the current value', ACCUMULATE: 'Update the running total', WRITE: 'Write to a cell', SWAP: 'Move the saved values',
  CHECK: 'Check the loop condition', BODY: 'Run the loop body', UPDATE: 'Update the counter',
  ENTER: 'Check the base case', CALL: 'Create a child frame', BASE: 'Read the base return',
  NEW_INVOCATION: 'Track a new invocation',
  RECEIVER: 'Resume the caller', COMBINE: 'Evaluate the return expression', DONE: 'Execution complete',
}
export default function Play() {
  const { quest, session, dispatch, restart: newRun, abandon, practiseAgain, storageFailed } = useJourney()
  const { manager } = useAudio()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const topic = session.program.config.topic
  const trial = trialForConfig(session.program.config)
  // The first-run guide is part of the paused state from the first render, so the room never accepts input behind it.
  const [dialog, setDialog] = useState<'guide' | 'pause' | 'help' | 'restart' | 'audio' | undefined>(() =>
    session.phase === 'orient' && !guideSeen() ? 'guide' : undefined)
  const [nearby, setNearby] = useState<RoomObject>()
  const [message, setMessage] = useState('')
  const controls = useRef<GameControls>(null)
  const actionGroup = useRef<HTMLDivElement>(null)
  const focusActions = useRef(false)
  const world = worlds[topic]
  const step = getStep(session)
  const orienting = session.phase === 'orient'
  const completed = session.phase === 'complete'
  const feedback = session.phase === 'confirm' || session.phase === 'repair'
  const choices = orienting || completed ? undefined : step.decision.options
  const orientRoom = useMemo(() => roomFor(topic), [topic])
  const activeRoom = useMemo(() => choices ? roomFor(topic, choices) : orientRoom, [choices, orientRoom, topic])
  const state = step.state
  const leavingForTransfer = session.phase === 'transfer' || session.phase === 'results'
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    !orienting && !leavingForTransfer && currentLocation.pathname !== nextLocation.pathname)
  const paused = !!dialog || blocker.state === 'blocked'
  const decision = session.lastAction && [...session.events].reverse().find(({ kind }) => kind === 'decision_committed')
  const oriented = session.phase === 'play' && session.revision === 1

  useLayoutEffect(() => {
    manager.setRoom(pathname, roomScene(topic, session.phase, paused))
  }, [manager, pathname, topic, session.phase, paused])

  useLayoutEffect(() => () => manager.clearRoom(pathname), [manager, pathname])

  useEffect(() => {
    if (oriented) manager.cue(`sign:${session.runId}`, 'interact')
    if (decision) manager.cue(`decision:${decision.runId}:${decision.seq}`, decision.payload.correct ? 'correct' : 'corrective')
  }, [manager, oriented, session.runId, decision])

  useEffect(() => {
    if (session.phase === 'transfer' || session.phase === 'results') {
      void navigate(trialPath(session.phase, topic, trial.id, quest, session.custom?.discoveryId), { replace: true })
    }
  }, [session.phase, session.custom?.discoveryId, navigate, topic, trial.id, quest])

  useEffect(() => {
    document.title = `${world.name} · MindTrace`
    return () => { document.title = 'MindTrace' }
  }, [world.name])

  useEffect(() => {
    if (focusActions.current) actionGroup.current?.querySelector('button')?.focus()
    focusActions.current = false
  }, [session.revision])

  function commit(id: string, source: 'world' | 'accessible-control', revision = session.revision, runId = session.runId) {
    if (paused || completed) return
    setMessage('')
    if (orienting) {
      if (id === 'orient') {
        focusActions.current = source === 'accessible-control'
        dispatch({ type: 'orient', runId })
      }
      return
    }
    if (source === 'accessible-control' && id === step.decision.expectedChoiceId) focusActions.current = true
    dispatch({ type: 'commit', intent: {
      runId, revision, choiceId: id, source, decisionId: step.decision.id,
      variantId: session.program.config.variantId,
    } })
  }

  function clickWorld(interaction: WorldInteraction) {
    commit(interaction.id, 'world', interaction.revision, interaction.runId)
  }

  function retry(guide = false) {
    dispatch({ type: guide ? 'guide' : 'retry' })
  }

  function restart() {
    newRun()
    setMessage('')
    setDialog(undefined)
  }

  const leaveDialog = blocker.state === 'blocked' && <Dialog title="Leave this world?" close={() => blocker.reset()}>
    <p>You’ll start a new cycle next time.</p>
    <div className="button-row"><button type="button" className="button-primary" onClick={() => blocker.reset()}>Keep playing</button>
      <button type="button" onClick={() => { abandon('left'); blocker.proceed() }}>Leave world</button></div>
  </Dialog>
  if (leavingForTransfer) return <main className="content-width unavailable" role="status">Opening transfer check…</main>
  if (completed) return <>
    <Checkpoint session={session} storageFailed={storageFailed}
      startPractice={() => {
        setMessage('')
        setNearby(undefined)
        dispatch({ type: 'next-room' })
      }}
      startAssessment={() => dispatch({ type: 'start-transfer' })}
      practiseAgain={() => {
        setMessage('')
        setNearby(undefined)
        practiseAgain()
      }} />
    {leaveDialog}
  </>
  const objective = orienting ? 'Read the sign to begin.' : step.decision.prompt
  const phase = state.topic === 'recursion' && state.phase === 'COMBINE' && state.family === 'tail'
    ? 'Return the child’s value' : phaseLabels[state.phase]

  return (
    <main className={`play content-width theme-${topic}${state.topic === 'recursion' && state.family ? ' play-invocations' : ''}${orienting ? ' play-orient' : ''}${feedback ? ' play-feedback' : ''}`} onKeyDown={(event) => {
      if (event.key === 'Enter' && event.repeat) event.preventDefault()
    }}>
      <header className="play-header">
        <div><Link className="back-link" to={trialPicker(topic)}><span aria-hidden="true">←</span> Trials</Link><h1>{world.name}</h1></div>
        <div className="toolbar" aria-label="Game options">
          <button type="button" onClick={() => setDialog('help')}>Help</button>
          <button type="button" onClick={() => setDialog('audio')}>Audio</button>
          <button type="button" onClick={() => setDialog('pause')}>Pause</button>
        </div>
      </header>
      <LearningProgress stage={session.custom || session.rooms.length ? 'Practise' : 'Discover'} />
      <section className="objective" aria-labelledby="objective-title">
        <img src={`${import.meta.env.BASE_URL}assets/common/mark.png`} width={32} height={32} alt="" />
        <div><h2 id="objective-title">{objective}</h2>{orienting && <p>{trial.description}</p>}</div>
        <p className="objective-progress">
          <span>{orienting ? 'Orientation' : `Step ${session.index + 1} of ${session.program.steps.length}`}</span>
          {!orienting && <span className="challenge-count">Challenge {session.custom ? 2 : session.rooms.length + 1} of 2</span>}
        </p>
      </section>
      <div className="play-grid">
        <section className="map-panel" aria-label="Room map">
          <div className="map-top"><span>{world.chamber}</span>
            <span>{state.topic === 'loops' && state.phase === 'BODY' ? `Carrying i = ${state.i}`
              : state.topic === 'recursion' && state.frames.at(-1) ? `Frame ${state.frames.at(-1)?.label}` : trial.title}</span>
          </div>
          <div inert={feedback} className="map-content">
            <GameHost ref={controls} folder={world.folder} view={{
              runId: session.runId, variantId: session.program.config.variantId, revision: session.revision,
              room: activeRoom, blocked: paused || feedback,
              previewChoiceId: session.phase === 'repair' ? step.decision.expectedChoiceId : undefined,
              action: session.lastAction, frameId: state.topic === 'recursion' ? state.frames.at(-1)?.invocationId : undefined,
            }} bridge={{ commit: clickWorld, message: setMessage }} onPause={() => setDialog('pause')} onNearby={setNearby} />
          </div>
          <div className="map-controls">
            <p id="map-instructions" className="map-instructions">
              <span><kbd>WASD</kbd> or arrows to move</span><span><kbd>E</kbd> or <kbd>Space</kbd> to interact</span>
            </p>
            {!feedback && <div className="movement" aria-label="On-screen movement">
              {movement.map(({ direction, symbol }) => (
                <button type="button" key={direction} aria-label={`Move ${direction}`}
                  onClick={() => controls.current?.move(direction)}>{symbol}</button>
              ))}
            </div>}
          </div>
        </section>
        <aside className="trace">
          <CodePanel code={session.program.code} activeLine={orienting ? undefined : step.decision.line}
            phase={orienting ? 'Inspect the sign to start the trace' : phase} />
          <StateInspector state={state} />
        </aside>
        <div className="interaction">
          {feedback ? <FeedbackPanel key={step.decision.id} session={session} step={step} onConfirm={(answer) => dispatch({ type: 'confirm', answer })}
            onRetry={() => retry()} onGuide={() => retry(true)} /> : (
            <section className="panel action-panel" aria-label="Room controls">
              <div className="room-actions">
                <div className="action-heading">
                  <h2>{orienting ? 'Interact' : 'Choose an action'}</h2>
                  <p>{nearby ? <><kbd>E</kbd> {nearby.label}</> : 'Approach a marked object or choose below.'}</p>
                </div>
                <div className="button-row" aria-label="Available actions" ref={actionGroup}>
                  {orienting ? <button type="button" className="button-primary" onClick={() => commit('orient', 'accessible-control')}>Read the sign</button>
                    : choices?.map((choice) => <button type="button" key={choice.id} onClick={() => commit(choice.id, 'accessible-control')}>{choice.label}</button>)}
                </div>
                <p className={`action-status${message ? ' action-note' : ''}`} role="status">{message || (session.phase === 'retry' ? 'Ready to retry this step.' : session.lastAction?.message)}</p>
              </div>
            </section>
          )}
        </div>
      </div>
      {leaveDialog}
      {(dialog === 'guide' || dialog === 'help') && blocker.state !== 'blocked' && <AdventurerGuide
        mode={dialog === 'guide' ? 'welcome' : 'help'} orienting={orienting}
        close={() => {
          if (dialog === 'guide') rememberGuideDismissed()
          setDialog(undefined)
        }}
        hint={dialog === 'help' && !orienting && !feedback && !completed ? () => { setDialog(undefined); dispatch({ type: 'hint' }) } : undefined} />}
      {dialog && dialog !== 'guide' && dialog !== 'help' && blocker.state !== 'blocked' && <Dialog title={dialog === 'pause' ? 'Game paused' : dialog === 'audio' ? 'Audio settings' : 'Restart this challenge?'} close={() => setDialog(undefined)}>
        {dialog === 'audio' && <><AudioSettings /><button type="button" className="button-primary" onClick={() => setDialog(undefined)}>Back to room</button></>}
        {dialog === 'pause' && <div className="button-row">
          <button type="button" className="button-primary" onClick={() => setDialog(undefined)}>Resume</button>
          <button type="button" onClick={() => setDialog('restart')}>Restart</button>
          <Link className="button" to="/topics">Back to worlds</Link>
        </div>}
        {dialog === 'restart' && <>
          <p>Start again from the entry sign and clear this run’s decisions.</p>
          <div className="button-row"><button type="button" className="button-primary" onClick={restart}>Restart challenge</button>
            <button type="button" onClick={() => setDialog(undefined)}>Cancel</button></div>
        </>}
      </Dialog>}
    </main>
  )
}
