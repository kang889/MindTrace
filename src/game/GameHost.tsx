import { useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react'
import type { Ref } from 'react'
import type { RoomObject } from '../content/maps'
import { startGame } from './config'
import { RoomScene } from './scenes/Room'
import type { GameControls, RoomBridge, WorldView } from './bridge'
import type { Direction } from './world/grid'
import { center, height, width } from './world/grid'

const keys: Record<string, Direction> = {
  arrowup: 'up', w: 'up', arrowleft: 'left', a: 'left',
  arrowdown: 'down', s: 'down', arrowright: 'right', d: 'right',
}

type Props = {
  ref: Ref<GameControls>
  folder: string
  view: WorldView
  bridge: Pick<RoomBridge, 'commit' | 'message'>
  onPause: () => void
  onNearby: (target?: RoomObject) => void
}

export default function GameHost({ ref, folder, view, bridge, onPause, onNearby }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const slot = useRef<HTMLDivElement>(null)
  const scene = useRef<RoomScene | null>(null)
  const current = useRef({ view, bridge, onNearby, onPause })
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [reload, setReload] = useState(0)
  const [target, setTarget] = useState<RoomObject>()
  const [scale, setScale] = useState(1)

  useImperativeHandle(ref, () => ({
    move: (direction) => scene.current?.move(direction),
  }), [])

  useLayoutEffect(() => {
    current.current = { view, bridge, onNearby, onPause }
    scene.current?.sync(view)
  }, [view, bridge, onNearby, onPause])

  useLayoutEffect(() => {
    const room = scene.current
    if (status !== 'ready' || view.blocked || !room) return
    const pressed = new Map<string, Direction>()

    function clearKeys() {
      pressed.clear()
      room?.clearInput()
    }

    function keyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey
        || document.hidden || current.current.view.blocked) return
      const target = event.target
      if (target instanceof Element && (target.closest('input, textarea, select, [role="textbox"], dialog')
        || target instanceof HTMLElement && target.isContentEditable)) return
      const key = event.key.toLowerCase()
      const direction = keys[key]
      if (key === ' ' && target instanceof Element && target.closest('button, summary, a[href], [role="button"]')) return
      if (!direction && key !== 'e' && key !== ' ' && key !== 'escape') return

      event.preventDefault()
      const identity = event.code || key
      if (event.repeat || pressed.has(identity)) return
      if (direction) {
        pressed.set(identity, direction)
        room?.steer(direction)
      } else if (key === 'escape') {
        clearKeys()
        current.current.onPause()
      } else {
        room?.interact()
      }
    }

    function keyUp(event: KeyboardEvent) {
      if (pressed.delete(event.code || event.key.toLowerCase())) room?.hold(Array.from(pressed.values()).at(-1))
    }

    document.addEventListener('keydown', keyDown)
    document.addEventListener('keyup', keyUp)
    document.addEventListener('focusout', clearKeys)
    document.addEventListener('visibilitychange', clearKeys)
    window.addEventListener('blur', clearKeys)
    window.addEventListener('pagehide', clearKeys)
    return () => {
      document.removeEventListener('keydown', keyDown)
      document.removeEventListener('keyup', keyUp)
      document.removeEventListener('focusout', clearKeys)
      document.removeEventListener('visibilitychange', clearKeys)
      window.removeEventListener('blur', clearKeys)
      window.removeEventListener('pagehide', clearKeys)
      clearKeys()
    }
  }, [status, view.blocked, view.runId, view.variantId, view.frameId])

  useEffect(() => {
    if (status === 'ready' && !view.blocked) container.current?.focus({ preventScroll: true })
  }, [status, view.blocked, view.runId, view.variantId])

  useEffect(() => {
    const element = slot.current
    if (!element) return
    const observer = new ResizeObserver(([entry]) => {
      setScale(Math.max(1, Math.min(3, Math.floor(entry.contentRect.width / width))))
    })
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => { scene.current?.refreshScale() }, [scale, status])

  useEffect(() => {
    const element = container.current
    if (!element) return
    const mount = document.createElement('div')
    mount.className = 'phaser-mount'
    mount.setAttribute('aria-hidden', 'true')
    element.append(mount)
    let active = true
    const room = new RoomScene(folder, {
      initial: () => current.current.view,
      commit: (interaction) => current.current.bridge.commit(interaction),
      message: (message) => current.current.bridge.message(message),
      nearby: (object) => {
        if (!active) return
        setTarget(object)
        current.current.onNearby(object)
      },
      ready: () => { if (active) setStatus('ready') },
      error: () => { if (active) setStatus('error') },
    })
    scene.current = room
    const game = startGame(mount, room)
    return () => {
      active = false
      scene.current = null
      game.destroy(true)
      mount.remove()
    }
  }, [folder, reload])

  return (
    <div className="game-slot" ref={slot}>
      <div
        aria-label="Game room. Move with arrows or WASD. Interact with E or Space."
        aria-describedby="map-instructions"
        className="game-frame"
        style={{ width: width * scale, height: height * scale }}
        tabIndex={0}
        ref={container}
      >
        {status === 'ready' && view.room.objects.map((object) => {
          const below = object.y >= 7
          const labelY = object.y * 16 + (below ? 18 : -4)
          return <span key={object.id}
            className={`prop-label${below ? ' prop-label-below' : ''}${view.previewChoiceId === object.id ? ' prop-label-preview' : target?.id === object.id ? ' prop-label-near' : ''}`}
            style={{ left: `${center(object.x) / width * 100}%`, top: `${labelY / height * 100}%` }}>
            {object.label}
          </span>
        })}
        {status === 'loading' && <p className="game-message" role="status">Loading room…</p>}
        {status === 'error' && (
          <div className="game-message"><p role="alert">The room art could not load. You can still use the action buttons.</p>
            <button type="button" onClick={() => { setStatus('loading'); setReload(reload + 1) }}>Reload room</button>
          </div>
        )}
      </div>
    </div>
  )
}
