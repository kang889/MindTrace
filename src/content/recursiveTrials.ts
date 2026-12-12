import type { BranchConfig, RecursionConfig, TailConfig } from '../engine/types'

const shared = { schemaVersion: 1, seed: 3951, difficulty: 1 } as const

export const linearSkills = ['R_BASE', 'R_CALL', 'R_RETURN', 'R_LIFO'] as const
export function linearTrial(n: number, baseValue: number): RecursionConfig {
  return {
    ...shared, topic: 'recursion', family: 'linear', trialId: 'recursion.linear.advanced',
    templateId: 'R-LINEAR', variantId: 'R-LINEAR', targets: linearSkills,
    n, base: 1, predicate: 'at-most-one', baseValue, combine: 'multiply',
  }
}

export const tailSkills = ['R_BASE', 'R_TAIL_ARGS', 'R_TAIL_RETURN'] as const
export function tailTrial(n: number, acc: number): TailConfig {
  return {
    ...shared, topic: 'recursion', family: 'tail', trialId: 'recursion.tail',
    templateId: 'R-TAIL', variantId: 'R-TAIL', targets: tailSkills, n, acc,
  }
}

export const branchSkills = ['R_BASE', 'R_BRANCH_ORDER', 'R_BRANCH_RESULT', 'R_BRANCH_FRAME'] as const
export function branchTrial(n: number, offset: number): BranchConfig {
  return {
    ...shared, topic: 'recursion', family: 'branching', trialId: 'recursion.branching',
    templateId: 'R-BRANCH', variantId: 'R-BRANCH', targets: branchSkills, n, offset,
  }
}
