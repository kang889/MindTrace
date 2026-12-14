import { buildMemory } from '../memory'
import { shuffled } from '../rng'
import type { LevelConfig, MemoryConfig, Skill } from '../types'
import { traceAssessment } from './traceAssessment'

export const memoryLessons = [
  { family: 'address', title: 'Addresses & Dereferencing', description: 'Follow an address to read or change a live variable.', skills: ['P_ADDRESS', 'P_DEREF'] },
  { family: 'alias', title: 'Pointer Reassignment & Aliasing', description: 'Copy an address, rebind one pointer and follow the remaining alias.', skills: ['P_ADDRESS', 'P_ALIAS', 'P_REASSIGN', 'P_DEREF'] },
  { family: 'reference', title: 'References & Parameter Passing', description: 'Compare fixed aliases, copies and reference parameters.', skills: ['P_REFERENCE', 'P_VALUE_PARAM', 'P_REF_PARAM'] },
] as const satisfies readonly { family: MemoryConfig['family']; title: string; description: string; skills: readonly Skill[] }[]

export function memoryTrial(lesson: (typeof memoryLessons)[number], seed: number, reserved = false): MemoryConfig {
  const { family, skills } = lesson
  const offset = reserved ? seed + 40 : seed % 32
  const templateId = `P-${family.toUpperCase()}`
  return { topic: 'memory', family, trialId: `memory.${family}`, schemaVersion: 1, templateId, variantId: templateId, seed,
    difficulty: 1, targets: skills, cells: { a: offset + 3, b: offset + 9 }, target: offset % 2 ? 'b' : 'a',
    write: offset + 14, delta: 1 + offset % 3 }
}

export const memoryDefinitions = memoryLessons.map((lesson) => {
  const { family, title, description, skills } = lesson
  return {
    id: `memory.${family}`, world: 'memory' as const, title, description, skills, templates: [`P-${family.toUpperCase()}`],
    entry: (seed: number) => memoryTrial(lesson, seed), build: buildMemory,
    accepts: (config: LevelConfig): config is MemoryConfig => config.topic === 'memory' && config.family === family,
    candidates: ({ seed }: { seed: number }) => shuffled(Array.from({ length: 32 }, (_, i) => memoryTrial(lesson, i)), seed),
    items: traceAssessment(skills, (i) => memoryTrial(lesson, i, true), buildMemory),
  }
})
