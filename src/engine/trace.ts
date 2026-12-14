import { orderChoices } from './types'
import type { LevelConfig, Prop, SemanticState, Skill, Step } from './types'

export function trace<S extends SemanticState>(config: LevelConfig, initial: S) {
  let state = initial
  const steps: Step[] = []
  function add(next: S, line: number, skill: Skill, prompt: string, answers: readonly (string | number)[],
    explanation: string, tag?: string, prop: Prop = 'chest') {
    const labels = answers.map(String)
    const options = [...new Set(labels)].map((label) => ({
      id: label, label, payload: label, prop,
      mistakeTag: label === labels[1] && label !== labels[0] ? tag : undefined,
    }))
    steps.push({ state, next, decision: {
      id: `${config.variantId}/${steps.length}`, line, skill, prompt, expectedChoiceId: labels[0],
      options: orderChoices(options, config.seed, steps.length),
      check: { prompt, options: options.map(({ label }) => label), correct: 0 },
      explanation, preview: explanation, effect: explanation,
    } })
    state = next
  }
  return { steps, add, get state() { return state } }
}
