import { Howl, Howler } from 'howler'
import { allowsCue, musicTarget, parseAudioPreferences, routeScene } from './policy'
import type { AudioPreferences, AudioScene, Cue, Track } from './policy'

const fadeMs = 400
const cueGains: Record<Cue, number> = { interact: 0.14, correct: 0.18, corrective: 0.15, trial: 0.22, quest: 0.22 }
const asset = (name: Track | Cue) => `${import.meta.env.BASE_URL}assets/audio/${name}.mp3`

type Music = { track: Track; sound: Howl; id?: number; gain?: number; started: boolean }
type Effect = { cue: Cue; sound: Howl; expires: number; id?: number; started?: boolean }

export class AudioManager {
  private preferences = parseAudioPreferences(undefined)
  private path = ''
  private room?: { path: string; scene: AudioScene }
  private active = false
  private foreground = true
  private blockedPlayback = false
  private failed = new Set<Track | Cue>()
  private music?: Music
  private fade?: ReturnType<typeof setTimeout>
  private effects = new Map<Cue, Howl>()
  private effect?: Effect
  private heard = new Set<string>()
  private context?: AudioContext

  private get scene() {
    return this.path.startsWith('/play/') && this.room && this.room.path === this.path
      ? this.room.scene : routeScene(this.path)
  }

  setRoute(path: string) {
    if (this.path !== path) this.stopEffect()
    this.path = path
    this.update()
  }

  setRoom(path: string, scene: AudioScene) {
    this.room = { path, scene }
    this.update()
  }

  clearRoom(path: string) {
    if (this.room?.path === path) this.room = undefined
  }

  setPreferences(preferences: AudioPreferences) {
    this.preferences = preferences
    if (this.effect) this.effect.sound.volume(cueGains[this.effect.cue] * preferences.effectsVolume)
    this.update()
  }

  activate() {
    if (!this.active || this.blockedPlayback) {
      this.active = true
      this.blockedPlayback = false
      this.update()
    }
    this.running()
  }

  // Input: none | Action: resumes Howler's AudioContext if the browser suspended or interrupted it, watching for it to run | Output: whether audio can be heard now
  // Howler only tracks its own Howler.state, which stays 'running' when iOS suspends the context (howler.js #1355, #1702).
  private running() {
    const ctx = Howler.ctx
    if (!ctx || ctx.state === 'running') return true
    if (this.context !== ctx) {
      this.context?.removeEventListener('statechange', this.resumed)
      this.context = ctx
      ctx.addEventListener('statechange', this.resumed)
    }
    void ctx.resume().catch(() => {})
    return false
  }

  // Input: statechange event | Action: re-applies the current scene once the context runs | Output: none
  private resumed = () => { if (Howler.ctx?.state === 'running') this.update() }

  setForeground(foreground: boolean) {
    this.foreground = foreground
    this.update()
  }

  cue(identity: string, cue: Cue) {
    if (this.heard.has(identity)) return
    this.heard.add(identity)
    if (!this.active || !this.foreground || !this.preferences.effects || !this.preferences.effectsVolume
      || this.failed.has(cue) || !allowsCue(this.scene, cue)) return

    this.stopEffect()
    if (cue === 'trial' || cue === 'quest') this.dropMusic()
    const existing = this.effects.get(cue)
    const sound = existing ?? new Howl({
      src: [asset(cue)], preload: false,
      onload: () => this.playEffect(sound),
      onloaderror: () => { this.failed.add(cue); if (this.effect?.sound === sound) this.stopEffect() },
      onplay: (id) => { if (this.effect?.sound === sound && this.effect.id === id) this.effect.started = true },
      onplayerror: (id) => { if (this.effect?.sound === sound && this.effect.id === id) this.stopEffect() },
      onend: (id) => { if (this.effect?.sound === sound && this.effect.id === id) this.effect = undefined },
    })
    this.effects.set(cue, sound)
    this.effect = { cue, sound, expires: performance.now() + (cue === 'trial' || cue === 'quest' ? 1500 : 600) }
    if (sound.state() === 'unloaded') sound.load()
    else if (sound.state() === 'loaded') this.playEffect(sound)
  }

  private playEffect(sound: Howl) {
    const effect = this.effect
    if (!effect || effect.sound !== sound || effect.id !== undefined) return
    if (performance.now() >= effect.expires || !allowsCue(this.scene, effect.cue)) { this.stopEffect(); return }
    sound.volume(cueGains[effect.cue] * this.preferences.effectsVolume)
    effect.id = sound.play()
  }

  private stopEffect() {
    const effect = this.effect
    this.effect = undefined
    if (effect?.id === undefined) return
    if (effect.started) effect.sound.stop(effect.id)
    else {
      this.effects.delete(effect.cue)
      effect.sound.unload()
    }
  }

  private update() {
    const scene = this.scene
    const target = musicTarget(scene, this.preferences)
    if (this.effect && (!this.active || !this.foreground || !this.preferences.effects || !this.preferences.effectsVolume
      || !allowsCue(scene, this.effect.cue))) this.stopEffect()

    if (scene.kind === 'assessment' || !this.preferences.music || !this.preferences.musicVolume) {
      this.dropMusic()
      return
    }
    if (!this.active || this.blockedPlayback) return
    if (!this.foreground) {
      if (this.music?.started) this.pauseMusic(this.music)
      return
    }

    const music = this.music
    if (music && target?.track !== music.track) {
      if (music.started && music.sound.playing(music.id)) {
        this.ramp(music, 0)
        return
      }
      if (!target && music.started) return
      this.dropMusic()
    }
    if (!target || this.failed.has(target.track)) return
    if (!this.music) {
      this.loadMusic(target.track)
      return
    }
    // Starting on a non-running context parks the Howl on a 'resume' event Howler may never emit.
    if (this.music.sound.state() !== 'loaded' || !this.running()) return
    if (this.music.id === undefined || this.music.started && !this.music.sound.playing(this.music.id)) {
      this.music.started = false
      this.music.id = this.music.sound.play(this.music.id)
    }
    if (this.music.started) this.ramp(this.music, target.gain)
  }

  private loadMusic(track: Track) {
    const sound = new Howl({
      src: [asset(track)], volume: 0, loop: true, preload: false,
      onload: () => { if (this.music?.sound === sound) this.update() },
      onplay: (id) => {
        if (this.music?.sound !== sound || this.music.id !== id) return
        this.music.started = true
        this.update()
      },
      onloaderror: () => {
        if (this.music?.sound !== sound) return
        this.failed.add(track)
        this.dropMusic()
      },
      onplayerror: () => {
        if (this.music?.sound !== sound) return
        this.blockedPlayback = true
        this.music.id = undefined
        this.music.gain = undefined
        sound.volume(0)
      },
    })
    this.music = { track, sound, started: false }
    sound.load()
  }

  private ramp(music: Music, gain: number) {
    if (music.gain === gain) return
    clearTimeout(this.fade)
    music.gain = gain
    music.sound.fade(music.sound.volume(), gain, fadeMs)
    if (!gain) this.fade = setTimeout(() => {
      if (this.music !== music) return
      this.pauseMusic(music)
      this.update()
    }, fadeMs)
  }

  private pauseMusic(music: Music) {
    clearTimeout(this.fade)
    music.sound.volume(0)
    music.sound.pause(music.id)
    music.gain = 0
  }

  private dropMusic() {
    clearTimeout(this.fade)
    const music = this.music
    this.music = undefined
    music?.sound.unload()
  }

  dispose() {
    this.active = false
    this.context?.removeEventListener('statechange', this.resumed)
    this.context = undefined
    this.dropMusic()
    this.stopEffect()
    for (const sound of this.effects.values()) sound.unload()
    this.effects.clear()
  }
}
