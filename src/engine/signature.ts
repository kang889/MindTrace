import type { LevelConfig } from './types'

export function loopSignature(start: number, compare: string, bound: number, step: number, initialSum: number, kind = 'for') {
  return ['loops', ...(kind === 'for' ? [] : [kind]), start, compare, bound, step, initialSum].join('/')
}

export function recursionSignature(n: number, base: number, baseValue: number, combine: string) {
  return ['recursion', n, base, baseValue, combine].join('/')
}

export function signature(config: LevelConfig) {
  if (config.topic === 'loops') {
    if (config.kind === 'nested') return ['loops', 'nested', config.outerStart, config.outerCount, config.innerCount].join('/')
    if (config.kind === 'control') return ['loops', 'control', config.start, config.count, config.trigger, config.action].join('/')
    return loopSignature(config.start, config.compare, config.bound, config.step, config.initialSum, config.kind)
  }
  if (config.topic === 'arrays' && config.shape) {
    const { topic, family, shape, values, index, other, probe, value } = config
    const operands = family === 'index' ? [index, probe] : family === 'traverse' ? [value]
      : shape === 'swap-only' ? [index, other] : [index, other, value]
    return [topic, family, shape, ...values, ...operands].join('/')
  }
  if (config.topic === 'memory' && config.shape) {
    const { topic, family, shape, cells, target, delta } = config
    return [topic, family, shape, cells.a, cells.b, ...(shape === 'parameter-swap' ? [] : [target]),
      ...(family === 'alias' || shape === 'reference-only' ? [delta] : [])].join('/')
  }
  if (config.topic === 'arrays') return [config.topic, config.family, ...config.values, ...(config.family === 'index'
    ? [config.index, config.probe] : config.family === 'modify' ? [config.index, config.other, config.value] : [config.value])].join('/')
  if (config.topic === 'memory') return [config.topic, config.family, config.cells.a, config.cells.b, config.target,
    config.family === 'alias' ? config.delta : config.write].join('/')
  if (config.family === 'tail') return ['recursion', 'tail', 'n==0', 'acc', 'n-1,acc+n', config.n, config.acc].join('/')
  if (config.family === 'branching') return ['recursion', 'branching', 'n<=1', 'n+offset', 'a:n-1,b:n-2', 'a+b', config.n, config.offset].join('/')
  if (config.predicate === 'at-most-one') {
    return ['recursion', 'linear', 'n<=1', config.baseValue, 'n-1', config.combine, config.n].join('/')
  }
  return recursionSignature(config.n, config.base, config.baseValue, config.combine)
}
