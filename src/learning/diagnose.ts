import type { Choice, Decision, Program, Skill, Step, Topic } from '../engine/types'
import { misconceptionRules, topicSkills } from './misconceptions'

export type Evidence = {
  evidenceId: string
  runId?: string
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
  meaningful?: boolean
  fresh?: boolean
}

export type Gap = Pick<Evidence, 'skill' | 'mistakeTag'> & {
  sourceIds?: readonly string[]
  confidence?: 'supported' | 'suspected' | 'generic_error' | 'assistance'
}

export const evidenceKey = (runId: string, variantId: string, decisionId: string) => `${runId}/${variantId}/${decisionId}`

export function baseEvidence(runId: string, variantId: string, step: Step, line: string) {
  const { state, decision } = step
  const operands = state.topic === 'loops' ? state.detail ? [state.i, state.sum, state.detail] : [state.i, state.sum]
    : state.topic === 'recursion' ? [state.frames.map(({ args, childResults, pending }) => state.family
      ? [args, childResults, pending?.destination] : [args.n, childResults.child]), state.token] : state
  return {
    runId, evidenceId: evidenceKey(runId, variantId, decision.id), variantId, decisionId: decision.id,
    skill: decision.skill, meaningful: decision.options.length > 1,
    contextKey: JSON.stringify([state.topic, state.phase, line.trim(), operands]),
    source: 'gameplay' as const,
  }
}

export function firstError(runId: string, variantId: string, step: Step, choice: Choice, line: string): Evidence {
  const rule = choice.mistakeTag && misconceptionRules.get(choice.mistakeTag)
  const matched = rule && rule.matches(step, choice)
  return {
    ...baseEvidence(runId, variantId, step, line), kind: matched ? 'suspected' : 'generic_error',
    mistakeTag: matched ? rule.tag : undefined, unassisted: true,
  }
}

export function confirmationCheck(step: Step, mistakeTag?: string) {
  return (mistakeTag ? misconceptionRules.get(mistakeTag)?.prompt(step) : undefined) ?? step.decision.check
}

export function confirmation(step: Step, evidence: Evidence, answer: number | null): Evidence | undefined {
  const rule = evidence.mistakeTag && misconceptionRules.get(evidence.mistakeTag)
  if (!rule || answer === null || evidence.kind !== 'suspected') return
  const check = rule.prompt(step)
  if (!check || !Number.isInteger(answer) || answer < 0 || answer >= check.options.length) return
  const outcome = check.outcomes ? check.outcomes[answer]
    : answer === check.correct ? 'refuted' : rule.supports(answer, check.options.length) ? 'supported' : 'inconclusive'
  if (outcome !== 'refuted' && outcome !== 'supported') return
  return {
    ...evidence, evidenceId: `${evidence.evidenceId}/confirmation`, source: 'confirmation',
    kind: outcome, unassisted: false, relatedEvidenceIds: [evidence.evidenceId],
  }
}

export type ConfirmationResult =
  | { verdict: 'skipped' }
  | { verdict: 'correct' | 'incorrect'; selected: string; expected: string; correction?: string }

// Grading the check and classifying a misconception are separate. A wrong
// response still needs a correction when it supports no specific hypothesis.
export function gradeConfirmation(decision: Decision, answer: number | null, check = decision.check): ConfirmationResult | undefined {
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
  if (step.decision.skill !== gap.skill || step.decision.options.length < 2) return false
  if (gap.mistakeTag) return misconceptionRules.get(gap.mistakeTag)?.isDiscriminatingOpportunity(step) ?? false
  return true
}

export function gapOpportunities(program: Program, gap: Gap) {
  const steps = program.steps.filter((step) => testsGap(step, gap))
  if (gap.skill === 'R_BASE' && !['base', 'descend'].every((choice) => program.steps.some(({ decision }) =>
    decision.skill === 'R_BASE' && decision.expectedChoiceId === choice))) return []
  if (gap.skill === 'L_STOP' && !steps.some(({ decision }) => decision.expectedChoiceId === 'exit')) return []
  if (gap.skill === 'L_ACCUM' && !steps.some(({ state, decision }) =>
    state.topic === 'loops' && state.sum !== 0 && decision.options.some(({ mistakeTag }) => mistakeTag === 'L_ACCUM.OVERWRITE'))) return []
  if (gap.skill === 'R_RETURN' && !steps.some(({ state, decision }) => state.topic === 'recursion'
    && Boolean(state.frames.at(-1)?.childResults.child)
    && decision.options.some(({ mistakeTag }) => mistakeTag === 'R_RETURN.IGNORE_CHILD' || mistakeTag === 'R_RETURN.IGNORE_LOCAL'))) return []
  return steps
}

type EvidenceCycle = { topic: Topic; runId: string; evidence: readonly Evidence[] }

export function cumulativeEvidence(topic: Topic, archived: readonly EvidenceCycle[], runId: string, active: readonly Evidence[]) {
  const evidence = new Map<string, Evidence>()
  for (const cycle of [...archived, { topic, runId, evidence: active }]) {
    if (cycle.topic !== topic) continue
    const ids = new Map(cycle.evidence.map((item) => [
      item.evidenceId, item.runId ? item.evidenceId : evidenceKey(cycle.runId, item.variantId, item.evidenceId),
    ]))
    for (const item of cycle.evidence) {
      const evidenceId = ids.get(item.evidenceId)!
      if (!evidence.has(evidenceId)) evidence.set(evidenceId, item.runId ? item : {
        ...item, runId: cycle.runId, evidenceId, relatedEvidenceIds: item.relatedEvidenceIds?.map((id) => ids.get(id) ?? id),
      })
    }
  }
  return [...evidence.values()]
}

export function inspectEvidence(topic: Topic, history: readonly Evidence[], skills: readonly Skill[] = topicSkills[topic]) {
  type Candidate = {
    gap: Gap; contexts: Set<string>; ids: string[]; first: number; supported: boolean; error: boolean; observations: Evidence[]
  }
  const open = new Map<string, Candidate>()
  const resolved = new Map<string, Evidence>()
  const errored = new Set<string>()
  function add(gap: Gap, observation: Evidence, index: number) {
    const key = gapKey(gap)
    const candidate = open.get(key) ?? {
      gap, contexts: new Set<string>(), ids: [], first: index, supported: false, error: false, observations: [],
    }
    if (observation.kind === 'suspected' || observation.kind === 'generic_error' || observation.kind === 'transfer_fail') {
      candidate.error = true
      if (observation.unassisted) candidate.contexts.add(observation.contextKey)
    }
    candidate.ids.push(observation.evidenceId)
    candidate.observations.push(observation)
    open.set(key, candidate)
  }
  for (const [index, item] of history.entries()) {
    const key = gapKey(item)
    if (item.unassisted && (item.kind === 'repair_pass' || item.kind === 'transfer_pass'
      || (item.kind === 'independent_pass' && item.relatedEvidenceIds?.length))) {
      if (open.has(key) || !resolved.has(key) || resolved.get(key)?.kind === 'refuted') resolved.set(key, item)
      open.delete(key)
    } else if (item.kind === 'refuted') {
      const previous = open.get(key)
      if (!previous) continue
      const refuted = previous.observations.filter((observation) => item.relatedEvidenceIds?.includes(observation.evidenceId)
        ?? (observation.runId === item.runId && observation.decisionId === item.decisionId))
      if (!refuted.length) continue
      const retained = previous.observations.filter((observation) => !refuted.includes(observation))
      open.delete(key)
      for (const observation of retained) {
        add(previous.gap, observation, previous.first)
        if (observation.kind === 'supported') open.get(key)!.supported = true
      }
      for (const observation of refuted) add({ skill: item.skill }, observation, previous.first)
      add({ skill: item.skill }, item, index)
      if (!retained.length) resolved.set(key, item)
    } else if (item.kind === 'supported') {
      const candidate = open.get(key)
      if (candidate) {
        add({ skill: item.skill, mistakeTag: item.mistakeTag }, item, index)
        candidate.supported = true
      }
    } else if (item.kind === 'suspected' || item.kind === 'generic_error' || item.kind === 'transfer_fail') {
      errored.add(evidenceKey(item.runId ?? '', item.variantId, item.decisionId))
      resolved.delete(key)
      add({ skill: item.skill, mistakeTag: item.mistakeTag }, item, index)
    } else if (item.kind === 'assisted_pass' && item.meaningful !== false
      && ![...resolved.values()].some((result) => result.skill === item.skill && result.kind !== 'refuted')
      && !errored.has(evidenceKey(item.runId ?? '', item.variantId, item.decisionId))) {
      add({ skill: item.skill, mistakeTag: item.mistakeTag }, item, index)
    }
  }
  const priority = ({ gap, contexts, supported, error }: Candidate) =>
    gap.mistakeTag ? supported || contexts.size >= 2 ? 0 : 1 : error ? 2 : 3
  const gaps = [...open.values()].sort((a, b) =>
    priority(a) - priority(b) || b.contexts.size - a.contexts.size
    || skills.indexOf(a.gap.skill) - skills.indexOf(b.gap.skill) || a.first - b.first,
  ).map((candidate) => ({
    ...candidate.gap, sourceIds: candidate.ids,
    contexts: [...candidate.contexts],
    confidence: (['supported', 'suspected', 'generic_error', 'assistance'] as const)[priority(candidate)],
  }))
  return { gaps, resolved }
}

export function rankGaps(topic: Topic, history: readonly Evidence[], skills?: readonly Skill[]) {
  return inspectEvidence(topic, history, skills).gaps
}

export function learnerSnapshot(topic: Topic, history: readonly Evidence[], skills: readonly Skill[] = topicSkills[topic]) {
  const { gaps, resolved } = inspectEvidence(topic, history, skills)
  const targets = new Map<string, Gap>(skills.map((skill) => [skill, { skill }]))
  for (const { skill, mistakeTag } of history) if (mistakeTag) targets.set(mistakeTag, { skill, mistakeTag })
  return [...targets].map(([key, target]) => {
    const evidence = history.filter(({ skill, mistakeTag }) => skill === target.skill && (!target.mistakeTag || mistakeTag === target.mistakeTag))
    const errors = evidence.filter(({ kind }) => kind === 'suspected' || kind === 'generic_error' || kind === 'transfer_fail')
    const verification = evidence.filter(({ kind, unassisted, meaningful, fresh, relatedEvidenceIds }) => unassisted && fresh !== false
      && (kind === 'repair_pass' || kind === 'transfer_pass' || kind === 'independent_pass' && (meaningful === true || relatedEvidenceIds?.length)))
    const open = gaps.find((gap) => target.mistakeTag ? gapKey(gap) === key : gap.skill === target.skill)
    const latestResolution = resolved.get(key)
    const underlyingIds = new Set(evidence.map(({ evidenceId }) => evidenceId))
    return {
      ...target, state: open ? 'unresolved' : latestResolution?.kind === 'refuted' ? 'refuted'
        : verification.length ? 'verified' : 'unobserved',
      confidence: open?.confidence,
      supportIds: [...new Set([...errors.map(({ evidenceId }) => evidenceId), ...(open?.sourceIds ?? []),
        ...evidence.filter(({ kind }) => kind === 'supported').map(({ evidenceId }) => evidenceId)])],
      errorContexts: [...new Set(errors.filter(({ unassisted }) => unassisted).map(({ contextKey }) => contextKey))],
      verificationIds: verification.map(({ evidenceId }) => evidenceId),
      assistanceIds: history.filter(({ kind, skill, relatedEvidenceIds }) => kind === 'assisted_pass' && skill === target.skill
        && (!target.mistakeTag || relatedEvidenceIds?.some((id) => underlyingIds.has(id)))).map(({ evidenceId }) => evidenceId),
    }
  })
}
