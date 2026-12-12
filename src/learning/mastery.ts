import type { Skill, Topic } from '../engine/types'
import type { RoomSummary } from './adaptive'
import { assessmentReview } from './assessment'
import type { Assessment } from './assessment'
import { gapKey, rankGaps } from './diagnose'
import type { Evidence } from './diagnose'
import { topicSkills } from './misconceptions'

export type SkillStatus = 'not_assessed' | 'needs_practice' | 'practised_with_help'
  | 'independent_gameplay' | 'transfer_demonstrated'
export type SkillRecord = { skill: Skill; status: SkillStatus }
type LearningDecision = { skill: Skill; correct: boolean; attempt: number; assisted: boolean; meaningful: boolean }

export function trackSkills(topic: Topic, decisions: readonly LearningDecision[], assessment?: Assessment): SkillRecord[] {
  const statuses = new Map<Skill, SkillStatus>()
  for (const decision of decisions) {
    if (!decision.meaningful) continue
    if (!decision.correct) {
      if (!decision.assisted && decision.attempt === 1) statuses.set(decision.skill, 'needs_practice')
    } else if (!decision.assisted && decision.attempt === 1) statuses.set(decision.skill, 'independent_gameplay')
    else if (statuses.get(decision.skill) !== 'independent_gameplay') statuses.set(decision.skill, 'practised_with_help')
  }
  if (assessment && !assessment.repeatedPool) {
    const review = assessmentReview(topic, assessment)
    for (const skill of topicSkills[topic]) {
      const direct = review.filter((item) => item.primary === skill)
      if (direct.length) statuses.set(skill, direct.every(({ correct }) => correct) ? 'transfer_demonstrated' : 'needs_practice')
    }
  }
  return topicSkills[topic].map((skill) => ({ skill, status: statuses.get(skill) ?? 'not_assessed' }))
}

export type PatternResult = {
  skill: Skill
  mistakeTag?: string
  status: 'corrected' | 'open'
  evidence: 'supported' | 'possible'
}

export function reportPatterns(topic: Topic, evidence: readonly Evidence[]): PatternResult[] {
  const observedErrors = new Set(evidence.filter(({ kind }) => kind === 'suspected' || kind === 'generic_error')
    .map(({ evidenceId }) => evidenceId))
  // A hint can guide adaptive selection without establishing a conceptual difficulty.
  const open = rankGaps(topic, evidence).filter(({ sourceIds }) => sourceIds?.some((id) => observedErrors.has(id)))
  const openKeys = new Set(open.map(gapKey))
  const corrected = new Map<string, Evidence>()
  for (const item of evidence) {
    if (item.kind === 'repair_pass' && item.unassisted && !openKeys.has(gapKey(item))) corrected.set(gapKey(item), item)
  }
  return [
    ...open.map(({ skill, mistakeTag, confidence }): PatternResult => ({
      skill, mistakeTag, status: 'open', evidence: confidence === 'supported' ? 'supported' : 'possible',
    })),
    ...[...corrected.values()].map(({ skill, mistakeTag }): PatternResult => ({
      skill, mistakeTag, status: 'corrected', evidence: 'supported',
    })),
  ]
}

export type PracticeStatus = 'pending' | 'completed' | 'unavailable'
export const policyVersion = 'two-challenge-v1'
export type LearningReport = {
  schemaVersion: 1
  contentVersion: 1
  policyVersion: typeof policyVersion
  runId: string
  previousRunId?: string
  topic: Topic
  seed: number
  completed: boolean
  practice: PracticeStatus
  rooms: readonly RoomSummary[]
  skills: readonly SkillRecord[]
  patterns: readonly PatternResult[]
  assessment?: Assessment
  evidence: readonly Evidence[]
  events: readonly SessionEvent[]
}

export type SessionEvent = {
  schemaVersion: 1
  policyVersion: typeof policyVersion
  runId: string
  topic: Topic
  variantId: string
  seed: number
  stage: string
  seq: number
  timestampRelativeMs: number
  kind: string
  payload: Record<string, unknown>
}
