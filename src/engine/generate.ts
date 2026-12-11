import { buildLoop } from './loops'
import { buildRecursion } from './recursion'
import type { LevelConfig } from './types'
import { validateConfig } from './validate'

export function buildProgram(config: LevelConfig) {
  validateConfig(config)
  return config.topic === 'loops' ? buildLoop(config) : buildRecursion(config)
}
