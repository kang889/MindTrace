import { loops } from '../../content/loops'
import { recursion } from '../../content/recursion'
import { misconceptionRules } from '../../learning/misconceptions'
import { shuffled } from '../rng'
import type { LevelConfig, LoopConfig, RecursionConfig } from '../types'
import type { VariantRequest } from '../variants'

export type CandidateRequest<C extends LevelConfig> = Omit<VariantRequest, 'previous'> & { previous: C }

export function forCandidates({ previous, target, seed }: CandidateRequest<LoopConfig>): LoopConfig[] {
  const starts = Array.from({ length: 11 }, (_, index) => index)
  const focus = target?.skill === 'L_BOUND' ? [2, 3, 4] : target?.skill === 'L_ACCUM' ? [6, 7, 8]
    : target?.skill === 'L_STOP' ? [4, 5, 6] : target?.skill === 'L_UPDATE' ? [1, 3, 5] : starts
  const ordered = [...shuffled(focus, seed), ...shuffled(starts.filter((start) => !focus.includes(start)), seed)]
  const family = target?.mistakeTag ? misconceptionRules.get(target.mistakeTag)?.targetFamily : undefined
  const templateId = family ?? (target?.skill === 'L_BOUND' ? 'L-BOUND-REPAIR' : target?.skill === 'L_ACCUM' ? 'L-ACCUM' : previous.templateId)
  const checks = previous.compare === '<' || previous.compare === '>' ? 3 : 2
  return [
    ...ordered.map((start) => ({ ...previous, templateId, start, bound: start + checks * previous.step })),
    ...(previous.compare === '<=' && previous.step === 1 && previous.initialSum === 0 ? [{ ...loops.boundary, trialId: previous.trialId }] : []),
  ]
}

export function advancedCandidates({ previous, seed }: CandidateRequest<LoopConfig>): LoopConfig[] {
  const starts = shuffled(Array.from({ length: 13 }, (_, start) => start), seed)
  return [3, 2, 4].flatMap((span) => starts.flatMap((start) => {
    const bound = start + span * previous.step
    return bound >= -5 && bound <= 12 ? [{ ...previous, start, bound }] : []
  }))
}

export function checkedLoopCandidates({ previous, target, seed }: CandidateRequest<LoopConfig>): LoopConfig[] {
  const starts = shuffled(Array.from({ length: 10 }, (_, start) => start), seed)
  const factory = previous.kind === 'while' ? loops.while : loops.doWhile
  const regular = starts.map((start) => ({ ...factory, start, bound: start + 2, trialId: previous.trialId }))
  const exclusive = starts.map((start): LoopConfig => ({ ...factory, start, bound: start + 3, compare: '<', trialId: previous.trialId }))
  const initiallyFalse = starts.map((start): LoopConfig => ({ ...factory, start, bound: start, compare: '<', trialId: previous.trialId }))
  const firstBody = target?.skill === 'L_WHILE_CHECK' || target?.mistakeTag === 'L_DO.SKIP_FIRST_BODY'
  return firstBody ? [...initiallyFalse, ...regular, ...exclusive] : [...regular, ...exclusive, ...initiallyFalse]
}

export function recursionCandidates({ previous, reason, target, seed, fresh }: CandidateRequest<RecursionConfig>): RecursionConfig[] {
  const depths = reason === 'initial' ? shuffled([4, 3], seed) : target?.skill === 'R_BASE' ? [3, 2]
    : target?.skill === 'R_RETURN' ? [5] : target?.skill === 'R_LIFO' ? [5, 3] : shuffled([3, 5, 2], seed)
  const family = target?.mistakeTag ? misconceptionRules.get(target.mistakeTag)?.targetFamily : undefined
  const templateId = family ?? 'R-SIMILAR'
  const candidates = depths.map((depth) => ({ ...previous, n: previous.base + depth - 1, templateId }))
  const values = shuffled([0, 1, 2, 3], seed)
  const replayDepths = reason === 'initial' ? depths : target?.skill === 'R_BASE' ? [4, 3, 2]
    : target?.skill === 'R_RETURN' || target?.skill === 'R_LIFO' ? [5, 4, 3] : [4, 3, 2, 5]
  return [
    ...candidates,
    ...(fresh ? replayDepths.flatMap((depth) => values.map((baseValue) => ({
      ...previous, n: previous.base + depth - 1, baseValue, templateId,
    }))) : []),
    ...(previous.base === 0 && previous.baseValue === 0 && previous.combine === 'add' && target?.skill !== 'R_BASE'
      ? [{ ...recursion.similar, trialId: previous.trialId }] : []),
  ]
}
