import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useBlocker, useNavigate } from 'react-router-dom'
import { useJourney } from '../app/Journey'
import { CodePanel, StateInspector } from '../components/CodePanel'
import { Dialog } from '../components/Dialog'
import { FeedbackPanel } from '../components/FeedbackPanel'
import { roomFor } from '../content/maps'
import type { RoomObject } from '../content/maps'
import { worlds } from '../content/worlds'
import GameHost from '../game/GameHost'
import type { GameControls, WorldInteraction } from '../game/bridge'
import type { Direction } from '../game/world/grid'
import { skillNames } from '../learning/misconceptions'
import { getStep } from '../session/controller'
import { readSound, saveSound } from '../storage/preferences'

const movement: { direction: Direction; symbol: string }[] = [
  { direction: 'up', symbol: '↑' }, { direction: 'left', symbol: '←' },
  { direction: 'down', symbol: '↓' }, { direction: 'right', symbol: '→' },
]
const phaseLabels = {
  CHECK: 'Check the loop condition', BODY: 'Run the loop body', UPDATE: 'Update the counter',
  ENTER: 'Check the base case', CALL: 'Create a child frame', BASE: 'Read the base return',
  RECEIVER: 'Resume the caller', COMBINE: 'Evaluate the return expression', DONE: 'Execution complete',
}
export default function Play() {
  const { session, dispatch, restart: newRun, abandon } = useJourney()
  const navigate = useNavigate()
  const topic = session.program.config.topic
  const [dialog, setDialog] = useState<'pause' | 'help' | 'restart'>()
  const [sound, setSound] = useState(readSound)
  const [nearby, setNearby] = useState<RoomObject>()
  const [message, setMessage] = useState('')
  const controls = useRef<GameControls>(null)
  const completeHeading = useRef<HTMLHeadingElement>(null)
  const actionGroup = useRef<HTMLDivElement>(null)
  const pendingFocus = useRef<'map' | 'actions' | undefined>(undefined)
  const world = worlds[topic]
  const step = getStep(session)
  const orienting = session.phase === 'orient'
  const completed = session.phase === 'complete'
  const feedback = session.phase === 'confirm' || session.phase === 'repair'
  const choices = orienting || completed ? undefined : step.decision.options
  const orientRoom = useMemo(() => roomFor(topic), [topic])
  const emptyRoom = useMemo(() => ({ ...roomFor(topic), objects: [] }), [topic])
  const activeRoom = useMemo(() => choices ? roomFor(topic, choices) : orientRoom, [choices, orientRoom, topic])
  const state = completed ? step.next : step.state
  const leavingForTransfer = session.phase === 'transfer' || session.phase === 'results'
  const blocker = useBlocker(({ currentLocation, nextLocation }) =>
    !orienting && !leavingForTransfer && currentLocation.pathname !== nextLocation.pathname)
  const paused = !!dialog || blocker.state === 'blocked'
  const audio = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (session.phase === 'transfer' || session.phase === 'results') {
      void navigate(`/${session.phase}/${topic}`, { replace: true })
    }
  }, [session.phase, navigate, topic])

  useEffect(() => {
    document.title = `${world.name} · MindTrace`
    return () => { document.title = 'MindTrace' }
  }, [world.name])

  useEffect(() => {
    if (completed) completeHeading.current?.focus()
  }, [completed])

  useEffect(() => {
    if (pendingFocus.current === 'map') controls.current?.focus()
    if (pendingFocus.current === 'actions') actionGroup.current?.querySelector('button')?.focus()
    pendingFocus.current = undefined
  }, [session.revision])

  useEffect(() => {
    if (!sound || !session.lastAction) return
    const clip = session.lastAction.correct ? 'step' : 'retry'
    const player = new Audio(`${import.meta.env.BASE_URL}assets/audio/${clip}.wav`)
    player.volume = 0.24
    audio.current?.pause()
    audio.current = player
    void player.play().catch(() => { /* browsers may require a direct gesture */ })
    return () => { player.pause() }
  }, [session.lastAction, sound])

  function commit(id: string, source: 'world' | 'accessible-control', revision = session.revision, runId = session.runId) {
    if (paused || completed) return
    setMessage('')
    if (orienting) {
      if (id === 'orient') {
        pendingFocus.current = source === 'world' ? 'map' : 'actions'
        dispatch({ type: 'orient', runId })
      }
      return
    }
    if (source === 'accessible-control' && id === step.decision.expectedChoiceId) pendingFocus.current = 'actions'
    dispatch({ type: 'commit', intent: {
      runId, revision, choiceId: id, source, decisionId: step.decision.id,
      variantId: session.program.config.variantId,
    } })
  }

  function clickWorld(interaction: WorldInteraction) {
    commit(interaction.id, 'world', interaction.revision, interaction.runId)
  }

  function retry(guide = false) {
    pendingFocus.current = 'map'
    dispatch({ type: guide ? 'guide' : 'retry' })
  }

  function restart() {
    newRun()
    setMessage('')
    setDialog(undefined)
    requestAnimationFrame(() => controls.current?.focus())
  }

  function toggleSound() {
    saveSound(!sound)
    setSound(!sound)
  }

  const objective = orienting ? 'Read the sign to begin.' : completed ? 'Trace complete' : step.decision.prompt
  const completionLabel = state.topic === 'loops' ? 'Final sum' : 'Final return'
  const nextSkill = session.next?.target?.skill
  const practiceMessage = session.next
    ? (nextSkill ? `Challenge 2 gives you another way to practise ${skillNames[nextSkill].toLowerCase()}.`
      : 'Challenge 2 uses the same rules with a fresh trace.')
    : 'A fresh practice challenge is unavailable. You can still take the transfer check.'
  if (leavingForTransfer) return <main className="content-width unavailable" role="status">Opening transfer check…</main>

  return (
    <main className={`play content-width theme-${topic}${orienting ? ' play-orient' : ''}${feedback ? ' play-feedback' : ''}`} onKeyDown={(event) => {
      if (event.key === 'Enter' && event.repeat) event.preventDefault()
      if (event.key === 'Escape' && !event.defaultPrevented && !paused && !completed) setDialog('pause')
    }}>
      <header className="play-header">
        <div><Link className="back-link" to="/topics"><span aria-hidden="true">←</span> Worlds</Link><h1>{world.name}</h1></div>
        <div className="toolbar" aria-label="Game options">
          <button type="button" onClick={() => setDialog('help')}>Help</button>
          <button type="button" onClick={toggleSound} aria-pressed={sound}>Sound {sound ? 'on' : 'off'}</button>
          <button type="button" onClick={() => setDialog('pause')}>Pause</button>
        </div>
      </header>
      <section className="objective" aria-labelledby="objective-title">
        <img src={`${import.meta.env.BASE_URL}assets/common/mark.png`} width={32} height={32} alt="" />
        <div><h2 id="objective-title">{objective}</h2>{orienting && <p>{world.objective}</p>}</div>
        <p className="objective-progress">
          <span>{orienting ? 'Orientation' : completed ? 'Challenge 1 of 2' : `Step ${session.index + 1} of ${session.program.steps.length}`}</span>
          {!orienting && !completed && <span className="challenge-count">Challenge {session.rooms.length + 1} of 2</span>}
        </p>
      </section>
      <div className="play-grid">
        <section className="map-panel" aria-label="Room map">
          <div className="map-top"><span>{topic === 'loops' ? 'Forest circuit' : 'Temple chamber'}</span>
            <span>{state.topic === 'loops' && state.phase === 'BODY' ? `Carrying i = ${state.i}`
              : state.topic === 'recursion' && state.frames.at(-1) ? `Frame f(${state.frames.at(-1)?.n})` : world.concept}</span>
          </div>
          <div inert={feedback} className="map-content">
            <GameHost ref={controls} folder={world.folder} view={{
              runId: session.runId, variantId: session.program.config.variantId, revision: session.revision,
              room: completed ? emptyRoom : activeRoom, blocked: paused || feedback || completed,
              previewChoiceId: session.phase === 'repair' ? step.decision.expectedChoiceId : undefined,
              action: session.lastAction, frameId: state.topic === 'recursion' ? state.frames.at(-1)?.frameId : undefined,
            }} bridge={{ commit: clickWorld, message: setMessage }} onPause={() => setDialog('pause')} onNearby={setNearby} />
          </div>
          <div className="map-controls">
            <p id="map-instructions" className="map-instructions">
              <span><kbd>WASD</kbd> or arrows to move</span><span><kbd>E</kbd> or <kbd>Space</kbd> to interact</span>
            </p>
            {!feedback && !completed && <div className="movement" aria-label="On-screen movement">
              {movement.map(({ direction, symbol }) => (
                <button type="button" key={direction} aria-label={`Move ${direction}`}
                  onClick={() => controls.current?.move(direction)}>{symbol}</button>
              ))}
            </div>}
          </div>
        </section>
        <aside className="trace">
          <CodePanel code={session.program.code} activeLine={orienting || completed ? undefined : step.decision.line}
            phase={orienting ? 'Inspect the sign to start the trace' : phaseLabels[state.phase]} />
          <StateInspector state={state} />
        </aside>
        <div className="interaction">
          {feedback ? <FeedbackPanel key={step.decision.id} session={session} step={step} onConfirm={(answer) => dispatch({ type: 'confirm', answer })}
            onRetry={() => retry()} onGuide={() => retry(true)} /> : completed ? (
            <section className="completion panel" aria-labelledby="complete-heading">
              <div>
                <h2 id="complete-heading" ref={completeHeading} tabIndex={-1}>Entry challenge complete</h2>
                <p>{completionLabel} <strong>{session.program.result}</strong></p>
                <p>{session.next?.repeated ? 'Challenge 2 revisits a trace you saw in a previous run.' : practiceMessage}</p>
              </div>
              <div className="button-row">
                {session.next ? <button type="button" className="button-primary" onClick={() => {
                  pendingFocus.current = 'map'
                  setMessage('')
                  dispatch({ type: 'next-room' })
                }}>Start practice</button> : <button type="button" className="button-primary" onClick={() => dispatch({ type: 'start-transfer' })}>Transfer check</button>}
              </div>
            </section>
          ) : (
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
      {blocker.state === 'blocked' && <Dialog title="Leave this world?" close={() => blocker.reset()}>
        <p>Your current challenge will start from the beginning next time.</p>
        <div className="button-row"><button type="button" className="button-primary" onClick={() => blocker.reset()}>Keep playing</button>
          <button type="button" onClick={() => { abandon('left'); blocker.proceed() }}>Leave world</button></div>
      </Dialog>}
      {dialog && blocker.state !== 'blocked' && <Dialog title={dialog === 'pause' ? 'Game paused' : dialog === 'help' ? 'How to play' : 'Restart this challenge?'} close={() => setDialog(undefined)}>
        {dialog === 'pause' && <div className="button-row">
          <button type="button" className="button-primary" onClick={() => setDialog(undefined)}>Resume</button>
          <button type="button" onClick={() => setDialog('restart')}>Restart</button>
          <Link className="button" to="/topics">Back to worlds</Link>
        </div>}
        {dialog === 'help' && <>
          <p>Focus the map and use the arrows or WASD to move. Press E or Space beside a marked object. You can also use the direction and action buttons below the map.</p>
          <p>The highlighted C++ line and live state show which operation you’re tracing.</p>
          <div className="button-row"><button type="button" className="button-primary" onClick={() => setDialog(undefined)}>Back to room</button>
            {!orienting && !feedback && !completed && <button type="button" onClick={() => { setDialog(undefined); dispatch({ type: 'hint' }) }}>Show the current step with help</button>}</div>
        </>}
        {dialog === 'restart' && <>
          <p>Start again from the entry sign and clear this run’s decisions.</p>
          <div className="button-row"><button type="button" className="button-primary" onClick={restart}>Restart challenge</button>
            <button type="button" onClick={() => setDialog(undefined)}>Cancel</button></div>
        </>}
      </Dialog>}
    </main>
  )
}
