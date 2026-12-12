import { useEffect, useImperativeHandle, useRef, useState } from 'react'
import type { KeyboardEvent, Ref } from 'react'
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
  const current = useRef({ view, bridge, onNearby })
  const pressed = useRef(new Map<string, Direction>())
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [reload, setReload] = useState(0)
  const [target, setTarget] = useState<RoomObject>()
  const [scale, setScale] = useState(1)

  useImperativeHandle(ref, () => ({
    move: (direction) => scene.current?.move(direction),
    interact: () => scene.current?.interact(),
    focus: () => container.current?.focus(),
  }), [])

  useEffect(() => {
    current.current = { view, bridge, onNearby }
    if (view.blocked) pressed.current.clear()
    scene.current?.sync(view)
  }, [view, bridge, onNearby])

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

  function clearKeys() {
    pressed.current.clear()
    scene.current?.clearInput()
  }

  function keyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== container.current || event.altKey || event.ctrlKey || event.metaKey) return
    const key = event.key.toLowerCase()
    const direction = keys[key]
    if (!direction && !['e', ' ', 'escape'].includes(key)) return
    event.preventDefault()
    if (event.repeat || view.blocked) return
    if (direction) {
      pressed.current.set(key, direction)
      scene.current?.move(direction)
      scene.current?.hold(direction)
    } else if (key === 'escape') {
      clearKeys()
      onPause()
    } else {
      scene.current?.interact()
    }
  }

  return (
    <div className="game-slot" ref={slot}>
      <div
        aria-label="Game room. Move with arrows or WASD. Interact with E or Space."
        aria-describedby="map-instructions"
        className="game-frame"
        style={{ width: width * scale, height: height * scale }}
        tabIndex={0}
        ref={container}
        onBlur={clearKeys}
        onKeyDown={keyDown}
        onKeyUp={(event) => {
          if (pressed.current.delete(event.key.toLowerCase())) {
            event.preventDefault()
            scene.current?.hold(Array.from(pressed.current.values()).at(-1))
          }
        }}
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
