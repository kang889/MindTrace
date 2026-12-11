import type { RecursionConfig } from '../engine/types'

function fixture(templateId: string, n: number, base: 0 | 1, baseValue: number, combine: 'add' | 'multiply' = 'add', difficulty: 1 | 2 | 3 = 1): RecursionConfig {
  return {
    schemaVersion: 1, templateId, variantId: templateId, seed: 3951, difficulty, topic: 'recursion',
    targets: ['R_BASE', 'R_CALL', 'R_RETURN', 'R_LIFO'], n, base, baseValue, combine,
  }
}

export const recursion = {
  entry: fixture('R-ENTRY', 3, 0, 0),
  similar: fixture('R-SIMILAR', 4, 0, 0),
  baseOne: fixture('R-BASE1', 3, 1, 1, 'add', 2),
  product: fixture('R-PRODUCT', 4, 1, 1, 'multiply', 3),
  returnTwo: fixture('R-RETURN2', 3, 0, 2, 'add', 2),
  baseOnly: fixture('R-BASEONLY', 0, 0, 0),
}
