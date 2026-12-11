import type { Choice, Decision, Skill } from '../engine/types'

export type Evidence = {
  skill: Skill
  decisionId: string
  kind: 'suspected' | 'supported' | 'refuted' | 'unclassified'
  mistakeTag?: string
}

export function firstError(decision: Decision, choice: Choice): Evidence {
  return {
    skill: decision.skill,
    decisionId: decision.id,
    kind: choice.mistakeTag ? 'suspected' : 'unclassified',
    mistakeTag: choice.mistakeTag,
  }
}

export function confirmation(decision: Decision, evidence: Evidence, answer: number | null): Evidence | undefined {
  if (!decision.check || answer === null || evidence.kind !== 'suspected') return
  const { correct, options } = decision.check
  if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) return
  if (answer === correct) return { ...evidence, kind: 'refuted' }

  // A return-expression choice distinguishes which operand was omitted.
  if (evidence.mistakeTag === 'R_RETURN.IGNORE_LOCAL' && answer !== 2) return
  if (evidence.mistakeTag === 'R_RETURN.IGNORE_CHILD' && answer !== 1) return
  if (evidence.mistakeTag === 'R_CALL.INCREASED_ARG') return
  return { ...evidence, kind: 'supported' }
}
