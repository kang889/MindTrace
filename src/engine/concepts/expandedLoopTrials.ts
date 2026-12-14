import { buildExpandedLoop } from '../expandedLoops'
import { shuffled } from '../rng'
import type { ExpandedLoopConfig, LevelConfig, Skill } from '../types'
import { traceAssessment } from './traceAssessment'

export const expandedLoopLessons = [
  { kind: 'nested', title: 'Nested Loops', description: 'Reset the inner counter and trace each grid position.', skills: ['L_NESTED_RESET', 'L_NESTED_ORDER', 'L_NESTED_COUNT'] },
  { kind: 'control', title: 'Break & Continue', description: 'Decide when to skip a body and when to leave the loop.', skills: ['L_CONTROL_FLOW', 'L_CONTROL_UPDATE'] },
] as const satisfies readonly { kind: ExpandedLoopConfig['kind']; title: string; description: string; skills: readonly Skill[] }[]

export function expandedLoopTrial(lesson: (typeof expandedLoopLessons)[number], seed: number, reserved = false): ExpandedLoopConfig {
  const { kind, skills } = lesson
  const variant = reserved ? seed : seed % 32
  const start = reserved ? 33 + variant : Math.floor(variant / 2)
  const templateId = `L-${kind.toUpperCase()}`
  const base = { topic: 'loops', trialId: `loops.${kind}`, schemaVersion: 1, templateId, variantId: templateId, seed, difficulty: 1, targets: skills } as const
  if (kind === 'nested') return { ...base, kind, outerStart: start, outerCount: 2 + variant % 2,
    innerCount: !reserved && variant % 8 === 7 ? 0 : 1 + variant % 3 }
  const count = 3 + variant % 3
  return { ...base, kind, start, count, trigger: start + (reserved ? 1 : variant % (count + 1)),
    action: variant % 2 ? 'break' : 'continue' }
}

export const expandedLoopDefinitions = expandedLoopLessons.map((lesson) => {
  const { kind, title, description, skills } = lesson
  return {
    id: `loops.${kind}`, world: 'loops' as const, title, description, skills, templates: [`L-${kind.toUpperCase()}`],
    entry: (seed: number) => expandedLoopTrial(lesson, seed), build: buildExpandedLoop,
    accepts: (config: LevelConfig): config is ExpandedLoopConfig => config.topic === 'loops' && config.kind === kind,
    candidates: ({ seed }: { seed: number }) => shuffled(Array.from({ length: 32 }, (_, i) => expandedLoopTrial(lesson, i)), seed),
    items: traceAssessment(skills, (i) => expandedLoopTrial(lesson, i, true), buildExpandedLoop),
  }
})
