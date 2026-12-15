import type { Skill, Topic, TrialId } from '../engine/types'
import { defaultTrial } from '../engine/concepts/registry'
import type { RoomSummary } from './adaptive'
import { assessmentReview } from './assessment'
import type { Assessment } from './assessment'
import { gapKey, inspectEvidence } from './diagnose'
import type { Evidence } from './diagnose'
import { topicSkills } from './misconceptions'

export type SkillStatus = 'not_assessed' | 'needs_practice' | 'practised_with_help'
  | 'independent_gameplay' | 'transfer_demonstrated'
export type SkillRecord = { skill: Skill; status: SkillStatus }
type LearningDecision = { skill: Skill; correct: boolean; attempt: number; assisted: boolean; meaningful: boolean }

export function trackSkills(topic: Topic, decisions: readonly LearningDecision[], assessment?: Assessment,
  skills: readonly Skill[] = topicSkills[topic]): SkillRecord[] {
  const statuses = new Map<Skill, SkillStatus>()
  for (const decision of decisions) {
    if (!decision.meaningful) continue
    if (!decision.correct) {
      if (!decision.assisted && decision.attempt === 1) statuses.set(decision.skill, 'needs_practice')
    } else if (!decision.assisted && decision.attempt === 1) statuses.set(decision.skill, 'independent_gameplay')
    else if (statuses.get(decision.skill) !== 'independent_gameplay') statuses.set(decision.skill, 'practised_with_help')
  }
  if (assessment) {
    const review = assessmentReview(topic, assessment).filter(({ fresh }) => fresh)
    for (const skill of skills) {
      const direct = review.filter((item) => item.primary === skill)
      if (direct.length) statuses.set(skill, direct.every(({ correct }) => correct) ? 'transfer_demonstrated' : 'needs_practice')
    }
  }
  return skills.map((skill) => ({ skill, status: statuses.get(skill) ?? 'not_assessed' }))
}

export type PatternResult = {
  skill: Skill
  mistakeTag?: string
  status: 'corrected' | 'open'
  evidence: 'supported' | 'possible'
  verifiedBy?: 'gameplay' | 'transfer'
}

export function reportPatterns(topic: Topic, evidence: readonly Evidence[]): PatternResult[] {
  const { gaps, resolved } = inspectEvidence(topic, evidence)
  const open = gaps.filter(({ confidence }) => confidence !== 'assistance')
  const earlier = new Set(evidence.filter(({ kind }) => kind === 'suspected' || kind === 'generic_error' || kind === 'transfer_fail').map(gapKey))
  const corrected = [...resolved.values()].filter((item) => item.mistakeTag && item.kind !== 'refuted'
    && (item.kind === 'repair_pass' || earlier.has(gapKey(item))))
  return [
    ...open.map(({ skill, mistakeTag, confidence }): PatternResult => ({
      skill, mistakeTag, status: 'open', evidence: confidence === 'supported' ? 'supported' : 'possible',
    })),
    ...corrected.map(({ skill, mistakeTag, source }): PatternResult => ({
      skill, mistakeTag, status: 'corrected', evidence: 'supported', verifiedBy: source === 'transfer' ? 'transfer' : 'gameplay',
    })),
  ]
}

export type PracticeStatus = 'pending' | 'completed' | 'unavailable'
export const policyVersion = 'adaptive-v2'
type PolicyVersion = typeof policyVersion | 'two-challenge-v1'
export type LearningReport = {
  schemaVersion: 1 | 2
  contentVersion: 1 | 2
  policyVersion: PolicyVersion
  runId: string
  trialId?: TrialId
  trialVersion?: number
  customDiscoveryId?: string
  chainId?: string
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
  schemaVersion: 1 | 2
  policyVersion: PolicyVersion
  runId: string
  trialId?: TrialId
  topic: Topic
  variantId: string
  seed: number
  stage: string
  seq: number
  timestampRelativeMs: number
  kind: string
  payload: Record<string, unknown>
}

export function latestTrialReport(records: readonly LearningReport[], topic: Topic, trialId: TrialId) {
  return records.find((record) => !record.customDiscoveryId && record.topic === topic && (record.trialId ?? defaultTrial(topic).id) === trialId)
}

export function linkedPracticeCycles(report: LearningReport, records: readonly LearningReport[]) {
  const trialId = report.trialId ?? defaultTrial(report.topic).id
  const byId = new Map<string, LearningReport>()
  for (const record of records) {
    if (record.topic === report.topic && (record.trialId ?? defaultTrial(record.topic).id) === trialId && !byId.has(record.runId)) {
      byId.set(record.runId, record)
    }
  }
  byId.delete(report.runId)
  const cycles: LearningReport[] = []
  for (let id = report.previousRunId; id;) {
    const cycle = byId.get(id)
    if (!cycle) break
    cycles.push(cycle)
    byId.delete(id)
    id = cycle.previousRunId
  }
  return cycles.reverse()
}
