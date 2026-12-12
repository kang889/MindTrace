import { assessmentSignatures } from '../content/assessmentForms'
import { loops } from '../content/loops'
import { roomFor } from '../content/maps'
import { recursion } from '../content/recursion'
import { canWalk, distance, key, reachable } from '../game/world/grid'
import { testsGap } from '../learning/diagnose'
import type { Gap } from '../learning/diagnose'
import { misconceptionRules } from '../learning/misconceptions'
import { buildProgram } from './generate'
import { shuffled } from './rng'
import { signature } from './signature'
import type { LevelConfig, LoopConfig, Program, RecursionConfig } from './types'

export type VariantReason = 'initial' | 'repair' | 'parallel' | 'skill_practice'
export type VariantRequest = {
  previous: LevelConfig
  seed: number
  ordinal: number
  reason: Exclude<VariantReason, 'initial'>
  target?: Gap
  seen: readonly string[]
  exposed?: readonly string[]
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

function recursionCandidates(previous: RecursionConfig, { target, seed }: VariantRequest): RecursionConfig[] {
  // Base practice uses a shorter trace with both branches. Return practice has several
  // waiting frames and nonzero child contributions, with the same base and operator.
  const depths = target?.skill === 'R_BASE' ? [3, 2]
    : target?.skill === 'R_RETURN' ? [5] : target?.skill === 'R_LIFO' ? [5, 3] : shuffled([3, 5, 2], seed)
  const family = target?.mistakeTag ? misconceptionRules.get(target.mistakeTag)?.targetFamily : undefined
  return depths.map((depth) => ({
    ...previous, n: previous.base + depth - 1, templateId: family ?? 'R-SIMILAR',
  }))
}

export function validateRoomBindings(program: Program) {
  return program.steps.every(({ decision }) => {
    const { objects, spawn, blocked } = roomFor(program.config.topic, decision.options)
    if (!canWalk(spawn, blocked, objects) || new Set(objects.map(key)).size !== objects.length) return false
    const floor = reachable(spawn, blocked, objects)
    return objects.every((object) => canWalk(object, blocked, []) && floor.some((tile) => distance(tile, object) === 1))
      && new Set(decision.options.map(({ id }) => id)).size === decision.options.length
      && decision.options.some(({ id }) => id === decision.expectedChoiceId)
      && decision.line >= 1 && decision.line <= program.code.length
  })
}

export function generateVariant(request: VariantRequest): Program | undefined {
  const { previous, seen, seed, ordinal, target } = request
  const sampled = previous.topic === 'loops' ? loopCandidates(previous, request) : recursionCandidates(previous, request)
  const fallback = previous.topic === 'loops' && previous.compare === '<=' && previous.step === 1 && previous.initialSum === 0
    ? [loops.boundary] : previous.topic === 'recursion' && previous.base === 0 && previous.baseValue === 0
      && previous.combine === 'add' && target?.skill !== 'R_BASE' ? [recursion.similar] : []
  const excluded = new Set([...seen, ...assessmentSignatures])
  const exposed = new Set(request.exposed)
  let repeat: Program | undefined
  for (const candidate of [...sampled.slice(0, 32), ...fallback]) {
    const identity = signature(candidate)
    if (excluded.has(identity)) continue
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
      if ((!target || program.steps.some((step) => testsGap(step, target))) && validateRoomBindings(program)) {
        if (!exposed.has(identity)) return program
        repeat ??= program
      }
    } catch {
      // Invalid samples never reach the session.
    }
  }
  return repeat
}
