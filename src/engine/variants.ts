import { roomFor } from '../content/maps'
import { canWalk, distance, key, reachable } from '../game/world/grid'
import { gapKey } from '../learning/diagnose'
import type { Gap } from '../learning/diagnose'
import { reservedTrialSignatures, trialForConfig } from './concepts/registry'
import type { LevelConfig, Program } from './types'
import { exposureFamily } from './concepts/questionFamilies'
import { validTraceChoices } from './validate'

export type VariantReason = 'initial' | 'repair' | 'parallel' | 'skill_practice'
export type VariantRequest = {
  allow?: (program: Program) => boolean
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
  inspect?: (candidate: { signature: string; family?: string; primary: number; newFamily: boolean; lastUsed: number }) => void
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
  const trial = trialForConfig(previous)
  const sampled = trial.candidates(request)
  const excluded = new Set([...seen, ...reservedTrialSignatures, ...(request.fresh ? request.exposed ?? [] : [])])
  const exposed = new Set(request.exposed)
  const history = (request.exposed ?? []).map(exposureFamily)
  const priorFamily = trial.structuralFamily(previous)
  const incidental = request.otherGaps?.filter((gap) => !target || gapKey(gap) !== gapKey(target)) ?? []
  let best: { program: Program; rank: number[] } | undefined
  for (const candidate of sampled.slice(0, 32)) {
    let identity: string
    try { identity = trial.signature(candidate) } catch {
      request.reject?.(candidate.templateId, 'invalid_configuration')
      continue
    }
    if (excluded.has(identity)) {
      request.reject?.(identity, 'reserved_or_seen')
      continue
    }
    excluded.add(identity)
    const family = trial.structuralFamily(candidate)
    if (request.reason === 'initial' && trial.questionFamilies.length
      && candidate.difficulty > previous.difficulty) {
      request.reject?.(identity, 'entry_difficulty')
      continue
    }
    const config: LevelConfig = {
      ...candidate,
      variantId: `${candidate.templateId}-${ordinal}-${seed.toString(16).toUpperCase()}`,
      seed,
      difficulty: previous.difficulty,
      targets: target ? [target.skill] : previous.targets,
    }
    try {
      const program = trial.build(config)
      if (request.allow && !request.allow(program)) continue
      const primary = target ? trial.opportunities(program, target).length : 0
      if (target && !primary || request.reason === 'initial' && trial.usableDiscovery && !trial.usableDiscovery(program)) {
        request.reject?.(identity, 'no_discriminating_opportunity')
        continue
      }
      if (!validateRoomBindings(program)) {
        request.reject?.(identity, 'unreachable_or_invalid_choices')
        continue
      }
      const lastUsed = family ? history.lastIndexOf(family) : -1
      const newFamily = Boolean(family && lastUsed < 0)
      request.inspect?.({ signature: identity, family, primary, newFamily, lastUsed })
      const novelty = request.reason === 'initial'
        ? [Number(newFamily), -lastUsed, Number(family !== priorFamily)]
        : [Number(family !== priorFamily), -lastUsed]
      const rank = [Number(!exposed.has(identity)), primary,
        incidental.reduce((count, gap) => count + trial.opportunities(program, gap).length, 0), ...novelty]
      const firstChange = rank.findIndex((value, index) => value !== best?.rank[index])
      if (!best || firstChange >= 0 && rank[firstChange] > best.rank[firstChange]) {
        if (best) request.reject?.(trial.signature(best.program.config), 'lower_coverage')
        best = { program, rank }
      } else request.reject?.(identity, firstChange < 0 ? 'seeded_tie_break' : 'lower_coverage')
    } catch {
      request.reject?.(identity, 'invalid_trace')
    }
  }
  return best?.program
}
