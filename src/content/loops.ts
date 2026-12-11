import type { Comparator, LoopConfig } from '../engine/types'

function fixture(templateId: string, start: number, compare: Comparator, bound: number, step: number, initialSum: number, difficulty: 1 | 2 | 3 = 1): LoopConfig {
  return {
    schemaVersion: 1, templateId, variantId: templateId, seed: 1143, difficulty, topic: 'loops',
    targets: ['L_BOUND', 'L_STOP', 'L_ACCUM', 'L_UPDATE'], start, compare, bound, step, initialSum,
  }
}

export const loops = {
  entry: fixture('L-ENTRY', 1, '<=', 3, 1, 0),
  boundary: fixture('L-BOUND-REPAIR', 2, '<=', 4, 1, 0),
  exclusive: fixture('L-EXCLUSIVE', 1, '<', 4, 1, 0),
  step: fixture('L-STEP2', 2, '<=', 8, 2, 0, 2),
  down: fixture('L-DOWN', 5, '>=', 1, -2, 0, 3),
  accumulation: fixture('L-ACCUM', 1, '<=', 3, 1, 4, 2),
  zero: fixture('L-ZERO', 4, '<', 4, 1, 0),
}
