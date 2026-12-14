import { deriveSeed } from '../engine/rng'
import { trialForConfig } from '../engine/concepts/registry'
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
  | { kind: 'ready'; variant: VariantPlan; audit: PracticeAudit }
  | { kind: 'unavailable'; target?: Gap; seed: number; audit: PracticeAudit }

type PracticeAudit = { ranked: readonly Gap[]; rejected: readonly { target?: string; signature?: string; reason: string }[]
  candidates: readonly { target?: string; signature: string; family?: string; primary: number; newFamily: boolean; lastUsed: number }[] }

export function planPractice({
  seed, rooms, evidence, exposed = [], seen = [],
}: {
  seed: number
  rooms: readonly RoomSummary[]
  evidence: readonly Evidence[]
  exposed?: readonly string[]
  seen?: readonly string[]
}): PracticePlan | undefined {
  const entry = rooms[0]
  if (rooms.length !== 1 || entry.reason !== 'initial') return
  const previous = entry.config
  const trial = trialForConfig(previous)
  const ranked = rankGaps(previous.topic, evidence, trial.skills).filter(({ skill, mistakeTag }) => trial.skills.includes(skill)
    && (!previous.trialId || !mistakeTag || trial.misconceptionTags.includes(mistakeTag)))
  const rejected: PracticeAudit['rejected'][number][] = []
  const candidates: PracticeAudit['candidates'][number][] = []
  const practiceSeed = deriveSeed(seed, 2)
  for (const target of [...ranked, undefined]) {
    const reason = target?.mistakeTag ? 'repair' : target ? 'skill_practice' : 'parallel'
    const key = target?.mistakeTag ?? target?.skill
    const program = generateVariant({
      previous, seed: practiceSeed, ordinal: 2, reason, target, otherGaps: ranked,
      seen: [entry.signature, ...seen], exposed, fresh: true,
      inspect: trial.questionFamilies.length ? (candidate) => candidates.push({ target: key, ...candidate }) : undefined,
      reject: (signature, reason) => rejected.push({ target: key, signature, reason }),
    })
    if (program) return { kind: 'ready', variant: { program, reason, target, repeated: false }, audit: { ranked, rejected, candidates } }
    rejected.push({ target: key, reason: 'no_fresh_valid_variant' })
  }
  return { kind: 'unavailable', target: ranked[0], seed: practiceSeed, audit: { ranked, rejected, candidates } }
}
