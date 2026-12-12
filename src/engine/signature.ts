import type { LevelConfig } from './types'

export function loopSignature(start: number, compare: string, bound: number, step: number, initialSum: number, kind = 'for') {
  return ['loops', ...(kind === 'for' ? [] : [kind]), start, compare, bound, step, initialSum].join('/')
}

export function recursionSignature(n: number, base: number, baseValue: number, combine: string) {
  return ['recursion', n, base, baseValue, combine].join('/')
}

export function signature(config: LevelConfig) {
  return config.topic === 'loops'
    ? loopSignature(config.start, config.compare, config.bound, config.step, config.initialSum, config.kind)
    : recursionSignature(config.n, config.base, config.baseValue, config.combine)
}
