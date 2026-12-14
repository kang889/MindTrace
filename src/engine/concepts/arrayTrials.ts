import { buildArray } from '../arrays'
import { shuffled } from '../rng'
import type { ArrayConfig, Skill } from '../types'
import { questionFamilies } from './questionFamilies'
import { arrayTransfer, transferBank } from './transferFamilies'
import { traceAssessment } from './traceAssessment'

export const arrayLessons = [
  { family: 'index', title: 'Array Indexing', description: 'Read an indexed chest and check its bounds.', skills: ['A_INDEX', 'A_BOUNDS'] },
  { family: 'traverse', title: 'Array Traversal', description: 'Visit each element and add its value to a running sum.', skills: ['A_TRAVERSE', 'A_VALUE', 'A_ACCUM'] },
  { family: 'modify', title: 'Array Modification', description: 'Change one cell and swap two values using a temporary.', skills: ['A_WRITE', 'A_SWAP'] },
] as const satisfies readonly { family: ArrayConfig['family']; title: string; description: string; skills: readonly Skill[] }[]

export function arrayTrial(lesson: (typeof arrayLessons)[number], seed: number, reserved = false): ArrayConfig {
  const { family, skills } = lesson
  const variant = reserved ? seed : seed % 32
  const size = 3 + variant % 3
  const index = variant % size
  const start = reserved ? 45 + variant * 4 : 4 + variant
  const templateId = `A-${family.toUpperCase()}`
  return { topic: 'arrays', family, trialId: `arrays.${family}`, schemaVersion: 1, templateId, variantId: templateId, seed, difficulty: 1, targets: skills,
    values: shuffled(Array.from({ length: size }, (_, i) => start + i), variant), index, other: (index + 1) % size,
    value: (reserved ? 85 : 36) + variant, probe: [-1, size, size - 1][variant % 3] }
}

const shapes = {
  index: ['computed-read', 'check-then-read'],
  traverse: ['reverse', 'interior-slice'],
  modify: ['dependent-write', 'swap-only'],
} as const

export const arrayDefinitions = arrayLessons.map((lesson) => {
  const { family, title, description, skills } = lesson
  return {
    id: `arrays.${family}`, world: 'arrays' as const, title, description, skills, templates: [`A-${family.toUpperCase()}`],
    ...questionFamilies(`arrays.${family}`, skills, (seed) => arrayTrial(lesson, seed), shapes[family], { 'dependent-write': ['A_WRITE'] }), build: buildArray,
    accepts: (config: import('../types').LevelConfig): config is ArrayConfig => config.topic === 'arrays' && config.family === family,
    items: transferBank(`arrays.${family}`, 'arrays', skills, (skill, variant, alternate) => arrayTransfer(family, skill, variant, alternate)),
    retiredItems: traceAssessment(skills, (i) => arrayTrial(lesson, i, true), (config) => buildArray(config, true)),
  }
})
