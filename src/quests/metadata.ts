import { getTrial, trials } from '../engine/concepts/registry'
import type { SourceSpan } from '../engine/types'
import type { LearningReport } from '../learning/mastery'

export type QuestStage = { id: string; trialId: string; spans: SourceSpan[]; runIds: string[] }
export type Quest = { version: 1; id: string; title: string; language: 'cpp'; fidelity: 'concept-practice'; stages: QuestStage[]; partial: boolean; limitations?: string[] }
export const validSpan = (span: SourceSpan) => span && Number.isInteger(span.startByte) && Number.isInteger(span.endByte)
  && span.startByte >= 0 && span.endByte > span.startByte && span.endByte <= 2048
  && Number.isInteger(span.startLine) && Number.isInteger(span.endLine) && span.startLine > 0 && span.endLine >= span.startLine && span.endLine <= 2049
const identifier = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9-]{1,80}$/.test(value)
export function validQuest(value: unknown): value is Quest {
  if (!value || typeof value !== 'object') return false
  const quest = value as Quest
  return quest.version === 1 && identifier(quest.id) && typeof quest.title === 'string' && quest.title.length > 0 && quest.title.length <= 80
    && quest.language === 'cpp' && quest.fidelity === 'concept-practice' && typeof quest.partial === 'boolean'
    && (quest.limitations === undefined || Array.isArray(quest.limitations) && quest.limitations.length <= 2000 && quest.limitations.every((item) => typeof item === 'string' && item.length <= 512))
    && Array.isArray(quest.stages) && quest.stages.length > 0 && quest.stages.length <= trials.length
    && quest.stages.every((stage) => stage && identifier(stage.id) && !!getTrial(stage.trialId)
      && Array.isArray(stage.spans) && stage.spans.length > 0 && stage.spans.length <= 2000 && stage.spans.every(validSpan)
      && Array.isArray(stage.runIds) && stage.runIds.length <= 100 && stage.runIds.every(identifier)
      && new Set(stage.runIds).size === stage.runIds.length)
    && new Set(quest.stages.map((stage) => stage.id)).size === quest.stages.length
    && new Set(quest.stages.map((stage) => stage.trialId)).size === quest.stages.length
}
export function stageReport(stage: QuestStage, reports: readonly LearningReport[]) {
  return reports.find((report) => stage.runIds.includes(report.runId) && report.trialId === stage.trialId)
}
export function stageStatus(stage: QuestStage, reports: readonly LearningReport[]) {
  const linked = reports.filter((report) => stage.runIds.includes(report.runId) && report.trialId === stage.trialId)
  if (linked.some((report) => report.completed && report.assessment && (!('items' in report.assessment) || report.assessment.items.length === 3))) return 'Complete'
  if (!stage.runIds.length) return 'Not started'
  if (!linked.length) return 'History unavailable'
  if (linked.some((report) => report.assessment && 'items' in report.assessment && !report.assessment.items.length)) return 'Assessment unavailable'
  return 'Incomplete'
}
