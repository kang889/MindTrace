import { assessmentForms } from '../content/assessmentForms'
import { integer, validateConfig } from '../engine/validate'
import type { Skill, Topic } from '../engine/types'
import type { Form } from '../content/assessmentForms'
import { policyVersion } from '../learning/mastery'
import type { LearningReport } from '../learning/mastery'
import { topicSkills } from '../learning/misconceptions'

export const progressKey = 'mindtrace:v1'
const maxSize = 2_000_000
const maxReports = 20
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Progress = {
  schemaVersion: 1
  sound: boolean
  reports: LearningReport[]
  seen: Partial<Record<Topic, Form[]>>
  exposed: Partial<Record<Topic, string[]>>
}
type StorageStatus = 'ok' | 'damaged' | 'unavailable'
const blank = (): Progress => ({ schemaVersion: 1, sound: false, reports: [], seen: {}, exposed: {} })
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isForm = (value: unknown): value is Form => value === 'A' || value === 'B'
const isTopic = (value: unknown): value is Topic => value === 'loops' || value === 'recursion'
const whole = (value: unknown, min = 0, max = 0xffffffff): value is number =>
  typeof value === 'number' && integer(value, min, max)
const short = (value: unknown): value is string => typeof value === 'string' && value.length <= 512
const evidenceKinds = new Set(['suspected', 'supported', 'refuted', 'generic_error', 'independent_pass',
  'assisted_pass', 'repair_pass', 'transfer_pass', 'transfer_fail'])

function validReport(value: unknown): value is LearningReport {
  if (!object(value) || value.schemaVersion !== 1 || value.policyVersion !== policyVersion
    || value.contentVersion !== 1 || !isTopic(value.topic) || !short(value.runId) || !whole(value.seed)
    || (value.previousRunId !== undefined && (!short(value.previousRunId) || value.previousRunId === value.runId))
    || typeof value.completed !== 'boolean' || !['pending', 'completed', 'unavailable'].includes(String(value.practice))) return false
  const topic = value.topic
  const skill = (input: unknown): input is Skill => typeof input === 'string' && topicSkills[topic].includes(input as Skill)
  const gap = (input: unknown) => object(input) && skill(input.skill) && (input.mistakeTag === undefined || short(input.mistakeTag))
  if (!Array.isArray(value.rooms) || value.rooms.length > 2 || !value.rooms.every((room: unknown) => {
    if (!object(room) || !object(room.config) || room.config.topic !== topic || !short(room.signature)
      || !['initial', 'parallel', 'repair', 'skill_practice'].includes(String(room.reason))
      || (room.target !== undefined && !gap(room.target))
      || !whole(room.independentCorrect, 0, 30) || !whole(room.independentAttempts, 0, 30)
      || room.independentCorrect > room.independentAttempts || !whole(room.assistedSteps, 0, 30)) return false
    try {
      validateConfig(room.config)
      return true
    } catch { return false }
  })) return false
  if (!Array.isArray(value.skills) || !value.skills.every((record: unknown) => object(record) && skill(record.skill)
    && ['not_assessed', 'needs_practice', 'practised_with_help', 'independent_gameplay', 'transfer_demonstrated'].includes(String(record.status)))) return false
  if (!Array.isArray(value.patterns) || !value.patterns.every((record: unknown) => object(record) && gap(record)
    && ['corrected', 'open'].includes(String(record.status)))) return false
  if (!Array.isArray(value.evidence) || !value.evidence.every((item: unknown) => object(item) && gap(item)
    && short(item.evidenceId) && short(item.decisionId) && short(item.contextKey) && short(item.variantId)
    && typeof item.unassisted === 'boolean' && typeof item.kind === 'string' && evidenceKinds.has(item.kind)
    && ['gameplay', 'confirmation', 'transfer'].includes(String(item.source))
    && (item.relatedEvidenceIds === undefined || Array.isArray(item.relatedEvidenceIds) && item.relatedEvidenceIds.every(short)))
    || !Array.isArray(value.events) || value.events.length > 2000
    || !value.events.every((event: unknown) => object(event) && whole(event.seq) && short(event.kind) && object(event.payload))) return false
  if (value.assessment === undefined) return !value.completed
  const assessment = value.assessment
  if (!object(assessment) || !isForm(assessment.form) || typeof assessment.repeatedPool !== 'boolean' || !Array.isArray(assessment.answers)
    || assessment.answers.length > 3 || (value.completed && assessment.answers.length !== 3)) return false
  const items = assessmentForms[topic][assessment.form]
  return assessment.answers.every((answer: unknown, index: number) => whole(answer, 0, items[index].answers.length - 1))
}

export function readProgress(storage?: StorageLike): { data: Progress; status: StorageStatus } {
  let raw: string | null
  try {
    raw = (storage ?? localStorage).getItem(progressKey)
  } catch { return { data: blank(), status: 'unavailable' } }
  if (!raw) return { data: blank(), status: 'ok' }
  try {
    if (raw.length > maxSize) return { data: blank(), status: 'damaged' }
    const value: unknown = JSON.parse(raw)
    if (!object(value) || value.schemaVersion !== 1) return { data: blank(), status: 'damaged' }
    const data: Progress = { ...blank(), sound: value.sound === true }
    if (Array.isArray(value.reports)) data.reports = value.reports.filter(validReport).slice(0, maxReports)
    for (const topic of ['loops', 'recursion'] as const) {
      const forms = object(value.seen) && value.seen[topic]
      if (Array.isArray(forms)) data.seen[topic] = forms.filter(isForm).slice(-2)
      const signatures = object(value.exposed) && value.exposed[topic]
      if (Array.isArray(signatures)) data.exposed[topic] = signatures.filter(short).slice(-100)
    }
    const damaged = value.reports !== undefined && (!Array.isArray(value.reports) || value.reports.some((report) => !validReport(report)))
    return { data, status: damaged ? 'damaged' : 'ok' }
  } catch { return { data: blank(), status: 'damaged' } }
}

function update(change: (data: Progress) => void, storage?: StorageLike) {
  try {
    const target = storage ?? localStorage
    const { data, status } = readProgress(target)
    if (status === 'unavailable') return false
    change(data)
    const encode = () => JSON.stringify(data)
    let serialized = encode()
    for (let index = data.reports.length - 1; serialized.length > maxSize && index >= 0; index--) {
      data.reports[index] = { ...data.reports[index], events: [] }
      serialized = encode()
    }
    if (serialized.length > maxSize) return false
    target.setItem(progressKey, serialized)
    return true
  } catch { return false }
}

export function saveReport(report: LearningReport, storage?: StorageLike) {
  return update((data) => {
    data.reports = [report, ...data.reports.filter(({ runId }) => runId !== report.runId)].slice(0, maxReports)
  }, storage)
}

export function rememberForm(topic: Topic, form: Form, storage?: StorageLike) {
  return update((data) => {
    data.seen[topic] = [...(data.seen[topic] ?? []).filter((item) => item !== form), form]
  }, storage)
}

export function rememberVariant(topic: Topic, signature: string, storage?: StorageLike) {
  return update((data) => {
    data.exposed[topic] = [...(data.exposed[topic] ?? []).filter((item) => item !== signature), signature].slice(-100)
  }, storage)
}

export function persistSound(sound: boolean) {
  return update((data) => { data.sound = sound })
}

export function clearProgress(storage?: StorageLike) {
  try {
    (storage ?? localStorage).removeItem(progressKey)
    return true
  } catch { return false }
}
