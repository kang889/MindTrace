import type { RoomObject, RoomSpec } from '../content/maps'
import type { Direction } from './world/grid'

export type WorldView = {
  runId: string
  variantId: string
  revision: number
  room: RoomSpec
  blocked: boolean
  frameId?: string
  previewChoiceId?: string
  action?: { correct: boolean; choiceId: string }
}

export type WorldInteraction = { id: string; runId: string; revision: number }

export type RoomBridge = {
  initial: () => WorldView
  commit: (interaction: WorldInteraction) => void
  nearby: (target?: RoomObject) => void
  message: (message: string) => void
  ready: () => void
  error: () => void
}

export type GameControls = {
  move: (direction: Direction) => void
  interact: () => void
  focus: () => void
}
