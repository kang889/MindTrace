import { assessmentSignatures } from '../content/assessmentForms'
import { loops } from '../content/loops'
import { roomFor } from '../content/maps'
import { recursion } from '../content/recursion'
import { canWalk, distance, key, reachable } from '../game/world/grid'
import { gapKey, gapOpportunities, testsGap } from '../learning/diagnose'
import type { Gap } from '../learning/diagnose'
import { misconceptionRules } from '../learning/misconceptions'
import { buildProgram } from './generate'
import { shuffled } from './rng'
import { signature } from './signature'
import type { LevelConfig, LoopConfig, Program, RecursionConfig } from './types'
import { validTraceChoices } from './validate'

export type VariantReason = 'initial' | 'repair' | 'parallel' | 'skill_practice'
export type VariantRequest = {
  previous: LevelConfig
  seed: number
  ordinal: number
  reason: VariantReason
  target?: Gap
  seen: readonly string[]
  exposed?: readonly string[]
  fresh?: boolean
  otherGaps?: readonly Gap[]
  reject?: (identity: string, reason: string) => void
}

function loopCandidates(previous: LoopConfig, { target, seed }: VariantRequest): LoopConfig[] {
  const accumulation = target?.skill === 'L_ACCUM'
  const starts = Array.from({ length: 11 }, (_, index) => index)
  const focus = target?.skill === 'L_BOUND' ? [2, 3, 4] : accumulation ? [6, 7, 8]
    : target?.skill === 'L_STOP' ? [4, 5, 6] : target?.skill === 'L_UPDATE' ? [1, 3, 5] : starts
  const ordered = [...shuffled(focus, seed), ...shuffled(starts.filter((start) => !focus.includes(start)), seed)]
  const family = target?.mistakeTag ? misconceptionRules.get(target.mistakeTag)?.targetFamily : undefined
  const templateId = family ?? (target?.skill === 'L_BOUND' ? 'L-BOUND-REPAIR' : accumulation ? 'L-ACCUM' : previous.templateId)
  const checks = previous.compare === '<' || previous.compare === '>' ? 3 : 2
  return ordered.map((start) => ({ ...previous, templateId, start, bound: start + checks * previous.step }))
}

function recursionCandidates(previous: RecursionConfig, { reason, target, seed, fresh }: VariantRequest): RecursionConfig[] {
  // Base practice uses a shorter trace with both branches. Return practice has several
  // waiting frames and nonzero child contributions, with the same base and operator.
  const depths = reason === 'initial' ? shuffled([4, 3], seed) : target?.skill === 'R_BASE' ? [3, 2]
    : target?.skill === 'R_RETURN' ? [5] : target?.skill === 'R_LIFO' ? [5, 3] : shuffled([3, 5, 2], seed)
  const family = target?.mistakeTag ? misconceptionRules.get(target.mistakeTag)?.targetFamily : undefined
  const templateId = family ?? 'R-SIMILAR'
  const candidates = depths.map((depth) => ({ ...previous, n: previous.base + depth - 1, templateId }))
  if (!fresh) return candidates
  // Replay retains the same base condition and operator. Vary the base return
  // token and depth to provide fresh traces within the existing family.
  const values = shuffled([0, 1, 2, 3], seed)
  const replayDepths = reason === 'initial' ? depths
    : target?.skill === 'R_BASE' ? [4, 3, 2]
      : target?.skill === 'R_RETURN' || target?.skill === 'R_LIFO' ? [5, 4, 3] : [4, 3, 2, 5]
  return [
    ...candidates,
    ...replayDepths.flatMap((depth) => values.map((baseValue) => ({
      ...previous, n: previous.base + depth - 1, baseValue, templateId,
    }))),
  ]
}

export function validateRoomBindings(program: Program) {
  return validTraceChoices(program) && program.steps.every(({ decision }) => {
    const { objects, spawn, blocked } = roomFor(program.config.topic, decision.options)
    if (!canWalk(spawn, blocked, objects) || new Set(objects.map(key)).size !== objects.length) return false
    const floor = reachable(spawn, blocked, objects)
    return objects.every((object) => canWalk(object, blocked, []) && floor.some((tile) => distance(tile, object) === 1))
  })
}

export function generateVariant(request: VariantRequest): Program | undefined {
  const { previous, seen, seed, ordinal, target } = request
  const sampled = previous.topic === 'loops' ? loopCandidates(previous, request) : recursionCandidates(previous, request)
  const fallback = previous.topic === 'loops' && previous.compare === '<=' && previous.step === 1 && previous.initialSum === 0
    ? [loops.boundary] : previous.topic === 'recursion' && previous.base === 0 && previous.baseValue === 0
      && previous.combine === 'add' && target?.skill !== 'R_BASE' ? [recursion.similar] : []
  const excluded = new Set([...seen, ...assessmentSignatures, ...(request.fresh ? request.exposed ?? [] : [])])
  const exposed = new Set(request.exposed)
  const incidental = request.otherGaps?.filter((gap) => !target || gapKey(gap) !== gapKey(target)) ?? []
  let best: { program: Program; rank: number[] } | undefined
  for (const candidate of [...sampled.slice(0, 32), ...fallback]) {
    const identity = signature(candidate)
    if (excluded.has(identity)) {
      request.reject?.(identity, 'reserved_or_seen')
      continue
    }
    excluded.add(identity)
    const config: LevelConfig = {
      ...candidate,
      variantId: `${candidate.templateId}-${ordinal}-${seed.toString(16).toUpperCase()}`,
      seed,
      difficulty: previous.difficulty,
      targets: target ? [target.skill] : previous.targets,
    }
    try {
      const program = buildProgram(config)
      // Discovery needs an observable return mistake even when two wrong values coincide.
      const primary = target ? gapOpportunities(program, target).length : 0
      if (target && !primary || request.reason === 'initial' && config.topic === 'recursion'
        && !program.steps.some((step) => testsGap(step, { skill: 'R_RETURN', mistakeTag: 'R_RETURN.IGNORE_CHILD' }))) {
        request.reject?.(identity, 'no_discriminating_opportunity')
        continue
      }
      if (!validateRoomBindings(program)) {
        request.reject?.(identity, 'unreachable_or_invalid_choices')
        continue
      }
      const rank = [Number(!exposed.has(identity)), primary,
        incidental.reduce((count, gap) => count + gapOpportunities(program, gap).length, 0)]
      const firstChange = rank.findIndex((value, index) => value !== best?.rank[index])
      if (!best || firstChange >= 0 && rank[firstChange] > best.rank[firstChange]) {
        if (best) request.reject?.(signature(best.program.config), 'lower_coverage')
        best = { program, rank }
      } else request.reject?.(identity, firstChange < 0 ? 'seeded_tie_break' : 'lower_coverage')
    } catch {
      request.reject?.(identity, 'invalid_trace')
    }
  }
  return best?.program
}
