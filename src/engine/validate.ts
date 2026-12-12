import type { LevelConfig, Program } from './types'

export function integer(value: number, min: number, max: number) {
  return Number.isSafeInteger(value) && value >= min && value <= max
}

const templates = {
  loops: ['L-ENTRY', 'L-BOUND-REPAIR', 'L-EXCLUSIVE', 'L-STEP2', 'L-DOWN', 'L-ACCUM', 'L-ZERO'],
  recursion: ['R-ENTRY', 'R-SIMILAR', 'R-BASE1', 'R-PRODUCT', 'R-RETURN2', 'R-BASEONLY'],
}
const skills = {
  loops: ['L_BOUND', 'L_STOP', 'L_ACCUM', 'L_UPDATE'],
  recursion: ['R_BASE', 'R_CALL', 'R_RETURN', 'R_LIFO'],
}

export function validateConfig(input: unknown): asserts input is LevelConfig {
  if (!input || typeof input !== 'object') throw new Error('Invalid challenge configuration')
  const config = input as Partial<LevelConfig> as LevelConfig
  if (!config || (config.topic !== 'loops' && config.topic !== 'recursion')
    || config.schemaVersion !== 1 || !integer(config.seed, 0, 0xffffffff)
    || !integer(config.difficulty, 1, 3) || !templates[config.topic].includes(config.templateId)
    || typeof config.variantId !== 'string' || !/^[A-Z0-9-]{1,48}$/.test(config.variantId)
    || !Array.isArray(config.targets) || !config.targets.length
    || config.targets.some((skill) => !skills[config.topic].includes(skill))) {
    throw new Error('Invalid challenge configuration')
  }
  if (config.topic === 'loops') {
    if (!integer(config.start, -5, 12) || !integer(config.bound, -5, 12)
      || !integer(config.step, -3, 3) || config.step === 0 || !integer(config.initialSum, 0, 9)
      || !['<', '<=', '>', '>='].includes(config.compare)) throw new Error('Invalid loop parameters')
  } else if (!integer(config.base, 0, 1) || !integer(config.n, config.base, 5)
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
