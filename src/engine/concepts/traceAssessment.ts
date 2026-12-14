import type { ProductItem } from '../../content/assessmentForms'
import { signature } from '../signature'
import type { LevelConfig, Program, Skill } from '../types'

export function traceAssessment<C extends LevelConfig>(skills: readonly Skill[], scenario: (index: number) => C, build: (config: C) => Program): ProductItem[] {
  return skills.flatMap((primary, group) => [0, 1, 2].map((offset) => {
    const config = scenario(group * 3 + offset)
    const { code, steps } = build(config)
    const eligible = steps.map(({ decision }) => decision).filter((decision) => decision.skill === primary && decision.options.length >= 3)
    const decision = eligible.find(({ options }) => options.some(({ mistakeTag }) => mistakeTag)) ?? eligible[0]
    if (!decision) throw new Error(`Missing assessment: ${config.templateId} / ${primary}`)
    const mistakes = Object.fromEntries(decision.options.flatMap(({ mistakeTag }, i) => mistakeTag ? [[i, mistakeTag]] : []))
    return {
      id: `MT-${config.templateId}-${primary}-${offset}`, topic: config.topic, primary,
      tags: [...new Set(Object.values(mistakes))], mistakes, signature: signature(config), templateId: config.templateId,
      contentVersion: 2, difficulty: 1, code, prompt: decision.prompt, answers: decision.options.map(({ label }) => label),
      correct: decision.options.findIndex(({ id }) => id === decision.expectedChoiceId), explanation: decision.explanation,
    }
  }))
}
