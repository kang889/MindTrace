import type { LevelConfig, Program } from './types'

export function integer(value: number, min: number, max: number) {
  return Number.isSafeInteger(value) && value >= min && value <= max
}

const identifier = /^[A-Z0-9-]{1,48}$/

export function validateConfig(input: unknown): asserts input is LevelConfig {
  if (!input || typeof input !== 'object') throw new Error('Invalid challenge configuration')
  const config = input as Partial<LevelConfig> as LevelConfig
  if (!config || (config.topic !== 'loops' && config.topic !== 'recursion')
    || config.schemaVersion !== 1 || !integer(config.seed, 0, 0xffffffff)
    || !integer(config.difficulty, 1, 3) || typeof config.templateId !== 'string' || !identifier.test(config.templateId)
    || typeof config.variantId !== 'string' || !identifier.test(config.variantId)
    || config.trialId !== undefined && typeof config.trialId !== 'string'
    || !Array.isArray(config.targets) || !config.targets.length
    || config.targets.some((skill) => typeof skill !== 'string' || !/^[LR]_[A-Z_]{1,32}$/.test(skill))) {
    throw new Error('Invalid challenge configuration')
  }
  if (config.topic === 'loops') {
    if (!integer(config.start, -5, 12) || !integer(config.bound, -5, 12)
      || !integer(config.step, -3, 3) || config.step === 0 || !integer(config.initialSum, 0, 9)
      || !['<', '<=', '>', '>='].includes(config.compare)
      || config.kind !== undefined && !['for', 'while', 'do-while'].includes(config.kind)) throw new Error('Invalid loop parameters')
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
