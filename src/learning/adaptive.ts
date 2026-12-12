import { deriveSeed } from '../engine/rng'
import { signature } from '../engine/signature'
import { generateVariant } from '../engine/variants'
import type { VariantReason } from '../engine/variants'
import type { Program } from '../engine/types'
import { rankGaps } from './diagnose'
import type { Evidence, Gap } from './diagnose'

export type VariantPlan = {
  program: Program
  reason: VariantReason
  target?: Gap
  repeated?: boolean
}

export type RoomSummary = {
  config: Program['config']
  signature: string
  reason: VariantReason
  target?: Gap
  repeated?: boolean
  independentCorrect: number
  independentAttempts: number
  assistedSteps: number
  opportunities?: { decisionId: string; independentlyCorrect: boolean }[]
}

export type PracticePlan =
  | { kind: 'ready'; variant: VariantPlan }
  | { kind: 'unavailable'; target?: Gap; seed: number }

export function planPractice({
  seed, rooms, evidence, exposed = [], seen = [], fresh = false,
}: {
  seed: number
  rooms: readonly RoomSummary[]
  evidence: readonly Evidence[]
  exposed?: readonly string[]
  seen?: readonly string[]
  fresh?: boolean
}): PracticePlan | undefined {
  const entry = rooms[0]
  if (rooms.length !== 1 || entry.reason !== 'initial') return
  const previous = entry.config
  const target = rankGaps(previous.topic, evidence)[0]
  const reason = target?.mistakeTag ? 'repair' : target ? 'skill_practice' : 'parallel'
  const practiceSeed = deriveSeed(seed, 2)
  const program = generateVariant({
    previous, seed: practiceSeed, ordinal: 2, reason, target,
    seen: [entry.signature, ...seen], exposed, fresh,
  })
  return program
    ? { kind: 'ready', variant: { program, reason, target, repeated: exposed.includes(signature(program.config)) } }
    : { kind: 'unavailable', target, seed: practiceSeed }
}
