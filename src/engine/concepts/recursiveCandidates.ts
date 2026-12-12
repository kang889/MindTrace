import { branchTrial, tailTrial } from '../../content/recursiveTrials'
import { shuffled } from '../rng'
import type { BranchConfig, RecursionConfig, TailConfig } from '../types'
import type { CandidateRequest } from './candidates'

export function linearCandidates({ previous, target, reason, seed }: CandidateRequest<RecursionConfig>) {
  const depths = previous.n <= 1 ? [previous.n, 0, 1, ...(target ? [2] : [])] : [previous.n, 4, 3, 5, 2]
  const inputs = target?.mistakeTag === 'R_BASE.AS_EQUAL_ONE' ? [0]
    : reason === 'initial' ? shuffled([0, 2, 3, 4, 5], seed) : [...new Set(depths)]
  const values = shuffled([1, 2, 3, 4, 5, 6], seed)
  return inputs.filter((n) => n <= (previous.predicate === 'at-most-one' ? 5 : 4))
    .flatMap((n) => values.map((baseValue) => ({ ...previous, n, baseValue })))
}

export function tailCandidates({ previous, seed }: CandidateRequest<TailConfig>) {
  const accumulators = shuffled(Array.from({ length: 25 }, (_, index) => index), seed)
  const depths = [...new Set([previous.n, 3, 2, 4])]
  return [...accumulators.map((acc) => tailTrial(previous.n, acc)),
    ...depths.slice(1).flatMap((n) => accumulators.slice(0, 2).map((acc) => tailTrial(n, acc)))]
}

export function branchCandidates({ previous, seed }: CandidateRequest<BranchConfig>) {
  const offsets = shuffled(Array.from({ length: 10 }, (_, index) => index), seed)
  return [...new Set([previous.n, 3, 4])].flatMap((n) => offsets.map((offset) => branchTrial(n, offset)))
}
