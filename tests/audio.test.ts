import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import type { HowlOptions } from 'howler'
import { Howler } from 'howler'
import { AudioManager } from '../src/audio/manager'
import { completionCue, musicTarget, parseAudioPreferences, roomScene, routeScene } from '../src/audio/policy'
import { createSession } from '../src/session/controller'
import type { Session } from '../src/session/controller'
import { selectAssessment } from '../src/learning/assessment'

const { clips } = vi.hoisted(() => ({ clips: [] as MockClip[] }))
type MockClip = {
  options: HowlOptions
  start: ReturnType<typeof vi.fn>
  stop: ReturnType<typeof vi.fn>
  fade: ReturnType<typeof vi.fn>
  pause: ReturnType<typeof vi.fn>
  unload: ReturnType<typeof vi.fn>
  finishLoad: () => void
}
vi.mock('howler', () => ({
  Howler: {},
  Howl: class {
    private status = 'unloaded'
    private playingNow = false
    private gain: number
    constructor(readonly options: HowlOptions) {
      this.gain = options.volume ?? 1
      clips.push(this)
    }
    state() { return this.status }
    load() { this.status = 'loading' }
    finishLoad() { this.status = 'loaded'; this.options.onload?.(1) }
    start = vi.fn(() => {
      this.playingNow = true
      setTimeout(() => this.options.onplay?.(1), 0)
      return 1
    })
    play = this.start
    playing() { return this.playingNow }
    volume(gain?: number) { if (gain !== undefined) this.gain = gain; return this.gain }
    fade = vi.fn((_from: number, to: number) => { this.gain = to })
    pause = vi.fn(() => { this.playingNow = false })
    stop = vi.fn(() => { this.playingNow = false })
    unload = vi.fn(() => { this.playingNow = false; this.status = 'unloaded' })
  },
}))

const enabled = parseAudioPreferences({ music: true, effects: true })
let audio: AudioManager
beforeEach(() => { clips.length = 0; audio = new AudioManager(); vi.useFakeTimers() })
afterEach(() => { audio.dispose(); vi.useRealTimers(); Reflect.deleteProperty(Howler, 'ctx') })

test('E82 music and effects default on, modern preferences take precedence, and valid legacy sound survives', () => {
  expect(parseAudioPreferences(undefined)).toEqual(enabled)
  expect(parseAudioPreferences(undefined, false).effects).toBe(false)
  expect(parseAudioPreferences({ effects: 'yes' }, true).effects).toBe(true)
  expect(parseAudioPreferences({ effects: 'yes' }, false).effects).toBe(false)
  expect(parseAudioPreferences({ effects: true }, false).effects).toBe(true)
  expect(parseAudioPreferences({ music: false, effects: false, effectsVolume: 0, musicVolume: 0 }, true)).toEqual({
    music: false, effects: false, musicVolume: 0, effectsVolume: 0,
  })
  expect(parseAudioPreferences({ music: 'yes', effectsVolume: -42, musicVolume: 0 }, 'false')).toEqual({
    music: true, effects: true, musicVolume: 0, effectsVolume: 1,
  })
  expect(musicTarget(routeScene('/journal'), enabled)).toEqual({ track: 'menu', gain: 0.30 })
  for (const world of ['loops', 'recursion'] as const) {
    for (const phase of ['orient', 'play', 'retry'] as const) {
      expect(musicTarget(roomScene(world, phase, false), enabled)).toEqual({ track: world, gain: 0.15 })
    }
    expect(musicTarget(roomScene(world, 'play', false), { ...enabled, musicVolume: 0.5 })?.gain).toBeCloseTo(0.075)
  }
  expect(musicTarget(roomScene('loops', 'play', true), enabled)).toBeUndefined()
  expect(musicTarget(roomScene('loops', 'complete', false), enabled)).toBeUndefined()
  expect(musicTarget(roomScene('loops', 'confirm', false), enabled)).toBeUndefined()
})

test('keeps one track through ordinary play, fades during feedback, and stops immediately on assessment', () => {
  const path = '/play/loops'
  audio.setRoute(path)
  audio.setPreferences(enabled)
  audio.setRoom(path, roomScene('loops', 'orient', false))
  expect(clips).toHaveLength(0)
  audio.activate()
  const track = clips[0]
  track.finishLoad()
  vi.advanceTimersByTime(0)
  expect(track.fade).toHaveBeenLastCalledWith(0, 0.15, 400)
  audio.setRoom(path, roomScene('loops', 'play', false))
  expect(track.fade).toHaveBeenCalledTimes(1)
  expect(track.start).toHaveBeenCalledTimes(1)
  audio.setRoom(path, roomScene('loops', 'confirm', false))
  expect(track.fade).toHaveBeenLastCalledWith(0.15, 0, 400)
  audio.cue('wrong-1', 'corrective')
  clips[1].finishLoad()
  audio.setRoom(path, roomScene('loops', 'repair', false))
  audio.cue('wrong-1', 'corrective')
  expect(clips[1].start).toHaveBeenCalledTimes(1)
  vi.advanceTimersByTime(400)
  expect(track.pause).toHaveBeenCalledOnce()
  audio.setRoom(path, roomScene('loops', 'retry', false))
  vi.advanceTimersByTime(0)
  expect(track.start).toHaveBeenCalledTimes(2)
  expect(track.fade).toHaveBeenLastCalledWith(0, 0.15, 400)
  audio.setRoom(path, roomScene('loops', 'complete', false))
  audio.setRoute('/transfer/loops')
  expect(track.unload).toHaveBeenCalledOnce()
  audio.cue('answer-1', 'correct')
  audio.setForeground(false)
  audio.setForeground(true)
  vi.runAllTimers()
  expect(clips).toHaveLength(2)
  expect(track.start).toHaveBeenCalledTimes(2)
})

test('cancels pending loads on mute or navigation and serializes soundtrack changes', () => {
  audio.setPreferences(enabled)
  audio.setRoute('/topics')
  audio.activate()
  const firstMenu = clips[0]
  audio.setPreferences({ ...enabled, music: false })
  firstMenu.finishLoad()
  expect(firstMenu.start).not.toHaveBeenCalled()
  audio.setPreferences(enabled)
  const menu = clips[1]
  menu.finishLoad()
  vi.advanceTimersByTime(0)
  audio.setRoom('/play/recursion', roomScene('recursion', 'play', false))
  audio.setRoute('/play/recursion')
  expect(clips).toHaveLength(2)
  vi.advanceTimersByTime(400)
  expect(menu.unload).toHaveBeenCalledOnce()
  const world = clips[2]
  audio.setForeground(false)
  world.finishLoad()
  expect(world.start).not.toHaveBeenCalled()
  audio.setRoute('/transfer/recursion')
  audio.setForeground(true)
  expect(clips).toHaveLength(3)
})

test('keeps a soundtrack across focus changes during loading and playback startup', () => {
  const path = '/play/loops'
  audio.setRoute(path)
  audio.setRoom(path, roomScene('loops', 'orient', false))
  audio.activate()
  const track = clips[0]
  audio.setForeground(false)
  track.finishLoad()
  expect(track.start).not.toHaveBeenCalled()
  audio.setForeground(true)
  expect(clips).toHaveLength(1)
  expect(track.start).toHaveBeenCalledOnce()
  audio.setForeground(false)
  vi.advanceTimersByTime(0)
  expect(track.pause).toHaveBeenCalledOnce()
  expect(track.fade).not.toHaveBeenCalled()
  audio.setForeground(true)
  vi.advanceTimersByTime(0)
  expect(clips).toHaveLength(1)
  expect(track.fade).toHaveBeenCalledExactlyOnceWith(0, 0.15, 400)
})

test('only actual completed independent runs can cue a single celebration', () => {
  const run = createSession('loops', 'one')
  const assessment = selectAssessment('loops', 0, [], undefined)
  const resultsRun: Session = {
    ...run, phase: 'results', assessment: { ...assessment, answers: [0, 0, 0] },
    events: [...run.events, { ...run.events[0], kind: 'run_completed' }],
  }
  expect(completionCue(run, false)).toBeUndefined()
  expect(completionCue({ ...resultsRun, phase: 'abandoned' }, false)).toBeUndefined()
  expect(completionCue({ ...resultsRun, assessment }, false)).toBeUndefined()
  expect(completionCue({ ...resultsRun, events: run.events }, true)).toBeUndefined()
  expect(completionCue(resultsRun, false)).toBe('trial')
  expect(completionCue(resultsRun, true)).toBe('quest')
  audio.setPreferences(enabled)
  audio.activate()
  audio.setRoute('/results/loops')
  audio.cue('completed:one', 'quest')
  clips[0].finishLoad()
  audio.cue('completed:one', 'trial')
  expect(clips).toHaveLength(1)
  expect(clips[0].options.src).toEqual([expect.stringMatching(/\/assets\/audio\/quest\.mp3$/)])
  expect(clips[0].start).toHaveBeenCalledOnce()
})

test('waits for a running AudioContext and recovers when the browser suspends it', () => {
  const ctx = new EventTarget() as EventTarget & { state: AudioContextState; resume: ReturnType<typeof vi.fn> }
  ctx.state = 'suspended'
  ctx.resume = vi.fn(() => Promise.reject(new DOMException('No gesture', 'NotAllowedError')))
  Object.assign(Howler, { ctx })
  const run = (state: AudioContextState) => { ctx.state = state; ctx.dispatchEvent(new Event('statechange')) }
  audio.setRoute('/topics')
  audio.activate()
  const menu = clips[0]
  menu.finishLoad()
  expect(menu.start).not.toHaveBeenCalled()
  expect(ctx.resume).toHaveBeenCalled()
  run('running')
  vi.advanceTimersByTime(0)
  expect(menu.start).toHaveBeenCalledOnce()
  expect(menu.fade).toHaveBeenLastCalledWith(0, 0.30, 400)
  // iOS interrupts the context while the page is hidden; Howler.state never notices.
  audio.setForeground(false)
  run('interrupted')
  ctx.resume.mockClear()
  audio.setForeground(true)
  expect(ctx.resume).toHaveBeenCalledOnce()
  expect(menu.start).toHaveBeenCalledOnce()
  audio.activate()
  expect(ctx.resume).toHaveBeenCalledTimes(2)
  run('running')
  vi.advanceTimersByTime(0)
  expect(menu.start).toHaveBeenCalledTimes(2)
  expect(clips).toHaveLength(1)
})
