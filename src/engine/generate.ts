import type { LevelConfig } from './types'
import { validateConfig } from './validate'
import { trialForConfig } from './concepts/registry'

export function buildProgram(config: LevelConfig) {
  validateConfig(config)
  return trialForConfig(config).build(config)
}
