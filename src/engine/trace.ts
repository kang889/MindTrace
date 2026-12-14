import { reasoningProbe } from '../learning/reasoning'
import { orderChoices } from './types'
import type { LevelConfig, Prop, SemanticState, Skill, Step } from './types'

export type WrongAnswer = readonly [answer: string | number, rule?: string]

export function traceChoices(correct: string | number, wrong: readonly WrongAnswer[], prop: Prop = 'chest') {
  const expected = String(correct)
  const choices = new Map<string, string | undefined>([[expected, undefined]])
  for (const [value, rule] of wrong) {
    const label = String(value)
    if (!choices.has(label)) choices.set(label, rule)
    else if (choices.get(label) !== rule) choices.set(label, undefined)
  }
  return [...choices].slice(0, 3).map(([label, mistakeTag]) => ({ id: label, label, payload: label, prop, mistakeTag }))
}

export function trace<S extends SemanticState>(config: LevelConfig, initial: S, refined = false) {
  let state = initial
  const steps: Step[] = []
  function add(next: S, line: number, skill: Skill, prompt: string, answers: readonly (string | number)[],
    explanation: string, tag?: string | readonly (string | undefined)[], prop: Prop = 'chest') {
    const [correct, ...wrong] = answers
    const labels = answers.map(String)
    const options = refined ? traceChoices(correct, wrong.map((label, i) => [label, typeof tag === 'string' ? i === 0 ? tag : undefined : tag?.[i]]), prop)
      : [...new Set(labels)].map((label) => ({
        id: label, label, payload: label, prop,
        mistakeTag: label === labels[1] && label !== labels[0] ? typeof tag === 'string' ? tag : tag?.[0] : undefined,
      }))
    const probes = refined ? Object.fromEntries(options.flatMap(({ mistakeTag }) => {
      if (!mistakeTag) return []
      const probe = reasoningProbe(mistakeTag, config.seed, steps.length, labels[0] === 'Exit the loop')
      return probe ? [[mistakeTag, probe]] : []
    })) : undefined
    steps.push({ state, next, decision: {
      id: `${config.variantId}/${steps.length}`, line, skill, prompt, expectedChoiceId: labels[0],
      options: orderChoices(options, config.seed, steps.length),
      check: refined ? undefined : { prompt, options: options.map(({ label }) => label), correct: 0 }, probes,
      explanation, preview: explanation, effect: explanation,
    } })
    state = next
  }
  return { steps, add, get state() { return state } }
}
