import type { Choice, Decision, Skill, Step, Topic } from '../engine/types'
import { misconceptionRules, topicSkills } from './misconceptions'

export type Evidence = {
  evidenceId: string
  contextKey: string
  skill: Skill
  variantId: string
  decisionId: string
  source: 'gameplay' | 'confirmation' | 'transfer'
  kind: 'suspected' | 'supported' | 'refuted' | 'generic_error' | 'independent_pass' | 'assisted_pass' | 'repair_pass' | 'transfer_pass' | 'transfer_fail'
  mistakeTag?: string
  unassisted: boolean
  relatedEvidenceIds?: readonly string[]
  assistanceReason?: 'hint' | 'repair' | 'guided_step'
}

export type Gap = Pick<Evidence, 'skill' | 'mistakeTag'> & {
  sourceIds?: readonly string[]
  confidence?: 'supported' | 'suspected' | 'generic_error'
}

export function baseEvidence(variantId: string, step: Step, line: string) {
  const { state, decision } = step
  const operands = state.topic === 'loops' ? [state.i, state.sum]
    : [state.frames.map(({ n }) => n), state.token]
  return {
    evidenceId: decision.id, variantId, decisionId: decision.id, skill: decision.skill,
    contextKey: JSON.stringify([state.topic, state.phase, line.trim(), operands]),
    source: 'gameplay' as const,
  }
}

export function firstError(variantId: string, step: Step, choice: Choice, line: string): Evidence {
  const rule = choice.mistakeTag && misconceptionRules.get(choice.mistakeTag)
  const matched = rule && rule.matches(step, choice)
  return {
    ...baseEvidence(variantId, step, line), kind: matched ? 'suspected' : 'generic_error',
    mistakeTag: matched ? rule.tag : undefined, unassisted: true,
  }
}

export function confirmation(step: Step, evidence: Evidence, answer: number | null): Evidence | undefined {
  const rule = evidence.mistakeTag && misconceptionRules.get(evidence.mistakeTag)
  if (!rule || answer === null || evidence.kind !== 'suspected') return
  const check = rule.prompt(step)
  if (!check || (answer !== check.correct && !rule.supports(answer, check.options.length))) return
  return {
    ...evidence, evidenceId: `${evidence.evidenceId}/confirmation`, source: 'confirmation',
    kind: answer === check.correct ? 'refuted' : 'supported', unassisted: false, relatedEvidenceIds: [evidence.evidenceId],
  }
}

export type ConfirmationResult =
  | { verdict: 'skipped' }
  | { verdict: 'correct' | 'incorrect'; selected: string; expected: string; correction?: string }

// Grading the check and classifying a misconception are separate. A wrong
// response still needs a correction when it supports no specific hypothesis.
export function gradeConfirmation(decision: Decision, answer: number | null): ConfirmationResult | undefined {
  const check = decision.check
  if (!check) return
  if (answer === null) return { verdict: 'skipped' }
  if (!Number.isInteger(answer) || answer < 0 || answer >= check.options.length) return
  return {
    verdict: answer === check.correct ? 'correct' : 'incorrect',
    selected: check.options[answer], expected: check.options[check.correct],
    correction: check.corrections?.[answer],
  }
}

export const gapKey = (gap: Gap) => gap.mistakeTag ?? gap.skill
export function testsGap(step: Step, gap: Gap) {
  if (gap.mistakeTag) return misconceptionRules.get(gap.mistakeTag)?.isDiscriminatingOpportunity(step) ?? false
  return step.decision.skill === gap.skill && step.decision.options.length >= 2
}

export function rankGaps(topic: Topic, history: readonly Evidence[]): Gap[] {
  type Candidate = {
    gap: Gap; contexts: Set<string>; ids: string[]; first: number; supported: boolean; observations: Evidence[]
  }
  const open = new Map<string, Candidate>()
  const errored = new Set<string>()
  function add(gap: Gap, observation: Evidence, index: number) {
    const key = gapKey(gap)
    const candidate = open.get(key) ?? {
      gap, contexts: new Set<string>(), ids: [], first: index, supported: false, observations: [],
    }
    if (observation.unassisted) candidate.contexts.add(observation.contextKey)
    candidate.ids.push(observation.evidenceId)
    candidate.observations.push(observation)
    open.set(key, candidate)
  }
  for (const [index, item] of history.entries()) {
    const key = gapKey(item)
    if (item.kind === 'repair_pass' || (item.kind === 'independent_pass' && item.relatedEvidenceIds?.length)) {
      open.delete(key)
    } else if (item.kind === 'refuted') {
      const previous = open.get(key)
      open.delete(key)
      for (const observation of previous?.observations ?? []) add({ skill: item.skill }, observation, previous?.first ?? index)
      add({ skill: item.skill }, item, index)
    } else if (item.kind === 'supported') {
      const candidate = open.get(key)
      if (candidate) {
        add({ skill: item.skill, mistakeTag: item.mistakeTag }, item, index)
        candidate.supported = true
      }
    } else if (item.kind === 'suspected' || item.kind === 'generic_error') {
      errored.add(item.decisionId)
      add({ skill: item.skill, mistakeTag: item.mistakeTag }, item, index)
    } else if (item.kind === 'assisted_pass' && !errored.has(item.decisionId)) {
      add({ skill: item.skill, mistakeTag: item.mistakeTag }, item, index)
    }
  }
  const priority = ({ gap, contexts, supported }: Candidate) =>
    gap.mistakeTag ? supported || contexts.size >= 2 ? 0 : 1 : 2
  return [...open.values()].sort((a, b) =>
    priority(a) - priority(b) || b.contexts.size - a.contexts.size
    || topicSkills[topic].indexOf(a.gap.skill) - topicSkills[topic].indexOf(b.gap.skill) || a.first - b.first,
  ).map((candidate) => ({
    ...candidate.gap, sourceIds: candidate.ids,
    confidence: (['supported', 'suspected', 'generic_error'] as const)[priority(candidate)],
  }))
}
