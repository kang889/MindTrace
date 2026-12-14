import { isTopic } from '../content/worlds'
import type { LevelConfig, Program } from './types'

export function integer(value: number, min: number, max: number) {
  return Number.isSafeInteger(value) && value >= min && value <= max
}

const identifier = /^[A-Z0-9-]{1,48}$/

export function validateConfig(input: unknown): asserts input is LevelConfig {
  if (!input || typeof input !== 'object') throw new Error('Invalid challenge configuration')
  const config = input as Partial<LevelConfig> as LevelConfig
  if (!config || !isTopic(config.topic)
    || config.schemaVersion !== 1 || !integer(config.seed, 0, 0xffffffff)
    || !integer(config.difficulty, 1, 3) || typeof config.templateId !== 'string' || !identifier.test(config.templateId)
    || typeof config.variantId !== 'string' || !identifier.test(config.variantId)
    || config.trialId !== undefined && typeof config.trialId !== 'string'
    || !Array.isArray(config.targets) || !config.targets.length
    || config.targets.some((skill) => typeof skill !== 'string' || !/^[ALPR]_[A-Z_]{1,32}$/.test(skill))) {
    throw new Error('Invalid challenge configuration')
  }
  if (config.topic === 'loops') {
    if (config.kind === 'nested') {
      if (!integer(config.outerStart, 0, 49) || !integer(config.outerCount, 2, 3) || !integer(config.innerCount, 0, 3)) {
        throw new Error('Invalid nested loop parameters')
      }
      return
    }
    if (config.kind === 'control') {
      if (!integer(config.start, 0, 49) || !integer(config.count, 3, 5) || !integer(config.trigger, config.start, config.start + config.count)
        || !['break', 'continue'].includes(config.action)) throw new Error('Invalid loop control parameters')
      return
    }
    if (!integer(config.start, -5, 12) || !integer(config.bound, -5, 12)
      || !integer(config.step, -3, 3) || config.step === 0 || !integer(config.initialSum, 0, 9)
      || !['<', '<=', '>', '>='].includes(config.compare)
      || config.kind !== undefined && !['for', 'while', 'do-while'].includes(config.kind)) throw new Error('Invalid loop parameters')
  } else if (config.topic === 'arrays') {
    if (!['index', 'traverse', 'modify'].includes(config.family)
      || !Array.isArray(config.values) || !integer(config.values.length, 3, 5)
      || config.values.some((value) => !integer(value, 1, 99))
      || new Set(config.values).size !== config.values.length
      || !integer(config.index, 0, config.values.length - 1)
      || !integer(config.other, 0, config.values.length - 1) || config.other === config.index
      || !integer(config.probe, -1, config.values.length)
      || !integer(config.value, config.family === 'traverse' ? 0 : 1, 99) || config.values.includes(config.value)) throw new Error('Invalid array parameters')
  } else if (config.topic === 'memory') {
    const { cells, target, write, delta } = config
    if (!['address', 'alias', 'reference'].includes(config.family) || !cells || typeof cells !== 'object'
      || !integer(cells.a, 1, 89) || !integer(cells.b, 1, 89) || cells.a === cells.b
      || target !== 'a' && target !== 'b' || !integer(write, 1, 94) || write === cells.a || write === cells.b
      || !integer(delta, 1, 5) || cells[target] + delta === cells[target === 'a' ? 'b' : 'a']) throw new Error('Invalid memory parameters')
  } else if (config.family === 'tail') {
    if (!integer(config.n, 0, 4) || !integer(config.acc, 0, 29)) throw new Error('Invalid tail recursion parameters')
  } else if (config.family === 'branching') {
    if (!integer(config.n, 0, 4) || !integer(config.offset, 0, 9)) throw new Error('Invalid branching recursion parameters')
  } else if (config.family === 'linear') {
    const atMostOne = config.predicate === 'at-most-one'
    if (config.predicate !== undefined && !atMostOne || config.base !== (atMostOne ? 1 : 0)
      || !integer(config.n, 0, atMostOne ? 5 : 4) || !integer(config.baseValue, 1, 6)
      || !['add', 'multiply'].includes(config.combine)) throw new Error('Invalid advanced linear recursion parameters')
  } else if (config.family !== undefined || config.predicate !== undefined
    || !integer(config.base, 0, 1) || !integer(config.n, config.base, 5)
    || config.n - config.base >= 5 || !integer(config.baseValue, 0, 3)
    || !['add', 'multiply'].includes(config.combine)
    || (config.combine === 'multiply' && (config.base !== 1 || config.baseValue === 0))) {
    throw new Error('Invalid recursion parameters or frame limit')
  }
}

export function validTraceChoices(program: Program) {
  return program.steps.length > 0 && program.steps.every(({ state, next, decision }, index) =>
    state.topic === program.config.topic && next.topic === state.topic
    && (index === 0 || state === program.steps[index - 1].next)
    && integer(decision.line, 1, program.code.length)
    && decision.options.some(({ id, mistakeTag }) => id === decision.expectedChoiceId && !mistakeTag)
    && new Set(decision.options.map(({ id }) => id)).size === decision.options.length
    && new Set(decision.options.map(({ label }) => label)).size === decision.options.length
    && new Set(decision.options.map(({ payload }) => payload)).size === decision.options.length)
}
