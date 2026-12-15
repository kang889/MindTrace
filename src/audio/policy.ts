import { worlds } from '../content/worlds'
import type { Topic } from '../engine/types'
import type { Session } from '../session/controller'

export type AudioPreferences = {
  music: boolean
  effects: boolean
  musicVolume: number
  effectsVolume: number
}
export type Track = 'menu' | (typeof worlds)[Topic]['music']
export type Cue = 'interact' | 'correct' | 'corrective' | 'trial' | 'quest'
export type AudioScene = { kind: 'play'; world: Topic } | { kind: 'menu' | 'feedback' | 'quiet' | 'assessment' | 'results' }

export function parseAudioPreferences(value: unknown, legacySound?: unknown): AudioPreferences {
  const stored = value && typeof value === 'object' ? value as Partial<AudioPreferences> : {}
  const volume = (value: unknown) => typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 1 ? value : 1
  return {
    music: typeof stored.music === 'boolean' ? stored.music : true,
    effects: typeof stored.effects === 'boolean' ? stored.effects : typeof legacySound === 'boolean' ? legacySound : true,
    musicVolume: volume(stored.musicVolume),
    effectsVolume: volume(stored.effectsVolume),
  }
}

export function routeScene(path: string): AudioScene {
  if (path.startsWith('/transfer/')) return { kind: 'assessment' }
  if (path.startsWith('/results/')) return { kind: 'results' }
  if (['/', '/topics', '/journal', '/quests'].includes(path) || path.startsWith('/trials/')) return { kind: 'menu' }
  return { kind: 'quiet' }
}

export function roomScene(world: Topic, phase: Session['phase'], paused: boolean): AudioScene {
  if (phase === 'transfer') return { kind: 'assessment' }
  if (phase === 'results') return { kind: 'results' }
  if (paused) return { kind: 'quiet' }
  if (phase === 'confirm' || phase === 'repair') return { kind: 'feedback' }
  if (phase === 'orient' || phase === 'play' || phase === 'retry') return { kind: 'play', world }
  return { kind: 'quiet' }
}

export function musicTarget(scene: AudioScene, preferences: AudioPreferences) {
  if (!preferences.music || !preferences.musicVolume) return
  if (scene.kind === 'menu') return { track: 'menu' as const, gain: 0.30 * preferences.musicVolume }
  if (scene.kind === 'play') return { track: worlds[scene.world].music, gain: 0.15 * preferences.musicVolume }
}

export function allowsCue(scene: AudioScene, cue: Cue) {
  if (cue === 'trial' || cue === 'quest') return scene.kind === 'results'
  if (cue === 'corrective') return scene.kind === 'feedback'
  return scene.kind === 'play'
}

export function completionCue(session: Session, questComplete: boolean): Cue | undefined {
  if (session.phase !== 'results' || session.assessment?.items.length !== 3
    || session.assessment.answers.length !== 3 || !session.events.some(({ kind }) => kind === 'run_completed')) return
  return questComplete ? 'quest' : 'trial'
}
