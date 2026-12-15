import { assessmentForms, isLegacyTopic, productBankVersion } from '../content/assessmentForms'
import { isTopic, worlds } from '../content/worlds'
import { exposureFamily } from '../engine/concepts/questionFamilies'
import { integer, validateConfig } from '../engine/validate'
import { defaultTrial, getTrial, trialForConfig } from '../engine/concepts/registry'
import type { Skill, Topic } from '../engine/types'
import type { Form } from '../content/assessmentForms'
import { policyVersion } from '../learning/mastery'
import type { LearningReport } from '../learning/mastery'
import { misconceptionNames } from '../learning/misconceptions'
import { validQuest } from '../quests/metadata'
import type { Quest } from '../quests/metadata'
import { cleanCustomSummary, isCustomId, validCustomSummary } from '../quests/customLearning'
import type { CustomSummary } from '../quests/customLearning'
import { parseAudioPreferences } from '../audio/policy'
import type { AudioPreferences } from '../audio/policy'

export const progressKey = 'mindtrace:v1'
const maxSize = 2_000_000
const maxReports = 20
type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
type Progress = {
  quests: Quest[]
  customQuests: CustomSummary[]
  schemaVersion: 1
  sound: boolean
  audio: AudioPreferences
  reports: LearningReport[]
  seen: Partial<Record<Topic, Form[]>>
  exposed: Partial<Record<Topic, string[]>>
  assessmentExposed: Partial<Record<Topic, string[]>>
  tutorialSeen: boolean
}
type StorageStatus = 'ok' | 'damaged' | 'unavailable'
const blank = (audio = parseAudioPreferences(undefined)): Progress => ({
  schemaVersion: 1, quests: [], customQuests: [], sound: audio.effects, audio, reports: [], seen: {}, exposed: {}, assessmentExposed: {}, tutorialSeen: false,
})
// Fallback when storage is blocked: the guide stays dismissed for this app lifetime only.
let guideDismissedInMemory = false
const object = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value)
const isForm = (value: unknown): value is Form => value === 'A' || value === 'B'
const whole = (value: unknown, min = 0, max = 0xffffffff): value is number =>
  typeof value === 'number' && integer(value, min, max)
const short = (value: unknown): value is string => typeof value === 'string' && value.length <= 512
const evidenceKinds = new Set(['suspected', 'supported', 'refuted', 'generic_error', 'independent_pass',
  'assisted_pass', 'repair_pass', 'transfer_pass', 'transfer_fail'])

function validReport(value: unknown): value is LearningReport {
  if (!object(value) || !((value.schemaVersion === 2 && value.contentVersion === 2 && value.policyVersion === policyVersion)
    || (value.schemaVersion === 1 && value.contentVersion === 1 && value.policyVersion === 'two-challenge-v1'))
    || !isTopic(value.topic) || !short(value.runId) || !whole(value.seed)
    || value.customDiscoveryId !== undefined && !isCustomId(value.customDiscoveryId)
    || (value.chainId !== undefined && !short(value.chainId))
    || (value.previousRunId !== undefined && (!short(value.previousRunId) || value.previousRunId === value.runId))
    || typeof value.completed !== 'boolean' || !['pending', 'completed', 'unavailable'].includes(String(value.practice))) return false
  const topic = value.topic
  if (!isLegacyTopic(topic) && (value.schemaVersion === 1 || value.trialId === undefined)) return false
  const trial = value.trialId === undefined ? defaultTrial(topic) : typeof value.trialId === 'string' ? getTrial(value.trialId) : undefined
  if (!trial || trial.world !== topic || value.trialVersion !== undefined && value.trialVersion !== trial.version) return false
  const skill = (input: unknown): input is Skill => trial.skills.some((entry) => entry === input)
  const gap = (input: unknown) => object(input) && skill(input.skill) && (input.mistakeTag === undefined || short(input.mistakeTag))
  if (!Array.isArray(value.rooms) || value.rooms.length > 2 || !value.rooms.every((room: unknown) => {
    if (!object(room) || !object(room.config) || room.config.topic !== topic || !short(room.signature)
      || !['initial', 'parallel', 'repair', 'skill_practice'].includes(String(room.reason))
      || (room.target !== undefined && !gap(room.target))
      || !whole(room.independentCorrect, 0, 30) || !whole(room.independentAttempts, 0, 30)
      || room.independentCorrect > room.independentAttempts || !whole(room.assistedSteps, 0, 30)) return false
    try {
      validateConfig(room.config)
      return trialForConfig(room.config).id === trial.id && Boolean(trial.validate(room.config))
    } catch { return false }
  })) return false
  if (!Array.isArray(value.skills) || !value.skills.every((record: unknown) => object(record) && skill(record.skill)
    && ['not_assessed', 'needs_practice', 'practised_with_help', 'independent_gameplay', 'transfer_demonstrated'].includes(String(record.status)))) return false
  if (!Array.isArray(value.patterns) || !value.patterns.every((record: unknown) => object(record) && gap(record)
    && ['corrected', 'open'].includes(String(record.status)))) return false
  if (!Array.isArray(value.evidence) || !value.evidence.every((item: unknown) => object(item) && gap(item)
    && short(item.evidenceId) && short(item.decisionId) && short(item.contextKey) && short(item.variantId)
    && (item.runId === undefined || item.runId === value.runId)
    && (item.meaningful === undefined || typeof item.meaningful === 'boolean')
    && (item.fresh === undefined || typeof item.fresh === 'boolean')
    && typeof item.unassisted === 'boolean' && typeof item.kind === 'string' && evidenceKinds.has(item.kind)
    && ['gameplay', 'confirmation', 'transfer'].includes(String(item.source))
    && (item.relatedEvidenceIds === undefined || Array.isArray(item.relatedEvidenceIds) && item.relatedEvidenceIds.every(short)))
    || !Array.isArray(value.events) || value.events.length > 2000
    || !value.events.every((event: unknown) => object(event) && whole(event.seq) && short(event.kind) && object(event.payload))) return false
  if (value.assessment === undefined) return !value.completed
  const assessment = value.assessment
  if (!object(assessment) || !Array.isArray(assessment.answers) || assessment.answers.length > 3
    || (value.completed && assessment.answers.length !== 3)) return false
  const submissions: unknown[] = assessment.answers
  if ('items' in assessment) {
    const tag = (name: unknown) => short(name) && Object.hasOwn(misconceptionNames, name)
    const items = assessment.items
    if (assessment.bankVersion !== productBankVersion || !whole(assessment.seed)
      || !Array.isArray(items) || ![0, 3].includes(items.length) || assessment.answers.length > items.length
      || !Array.isArray(assessment.unassessed) || assessment.unassessed.length > 20
      || !assessment.unassessed.every((entry: unknown) => object(entry) && gap(entry)
        && ['no_eligible_item', 'primary_only', 'previously_seen'].includes(String(entry.reason)))
      || !items.every((item: unknown, index) => {
        if (!object(item) || !short(item.id) || !trial.assessmentItemIds.includes(item.id)
          || !short(item.signature) || item.topic !== topic || !skill(item.primary)
          || (item.secondary !== undefined && !skill(item.secondary)) || !short(item.templateId)
          || (item.contentVersion === 3 ? !short(item.questionFamily) || !item.questionFamily.startsWith(`${trial.id}/`) || exposureFamily(item.signature) !== item.questionFamily
            : item.contentVersion !== 2) || item.difficulty !== 1 || typeof item.fresh !== 'boolean'
          || !['recent_target', 'unresolved', 'unverified', 'coverage'].includes(String(item.reason))
          || !Array.isArray(item.code) || item.code.length > 30 || !item.code.every(short)
          || !short(item.prompt) || !short(item.explanation) || !Array.isArray(item.answers)
          || item.answers.length < 3 || item.answers.length > 6 || !item.answers.every(short)
          || new Set(item.answers).size !== item.answers.length || !whole(item.correct, 0, item.answers.length - 1)
          || !Array.isArray(item.tags) || !item.tags.every(tag) || !object(item.mistakes)
          || !Array.isArray(item.sourceEvidenceIds) || !item.sourceEvidenceIds.every(short)
          || !Array.isArray(item.order) || item.order.length !== item.answers.length
          || new Set(item.order).size !== item.order.length) return false
        const last = item.answers.length - 1
        const tags: unknown[] = item.tags
        return Object.entries(item.mistakes).every(([choice, name]) => whole(Number(choice), 0, last)
          && Number(choice) !== item.correct && tags.includes(name))
          && item.order.every((choice) => whole(choice, 0, last))
          && (index >= submissions.length || whole(submissions[index], 0, last))
      })) return false
    return new Set(items.map((item) => item.id)).size === items.length
      && new Set(items.map((item) => item.signature)).size === items.length
  }
  if (!isLegacyTopic(topic) || trial.id !== defaultTrial(topic).id) return false
  if (!isForm(assessment.form) || typeof assessment.repeatedPool !== 'boolean') return false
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
    const data: Progress = { ...blank(parseAudioPreferences(value.audio, value.sound)),
      tutorialSeen: value.tutorialSeen === true }
    if (Array.isArray(value.quests)) data.quests = value.quests.filter(validQuest)
      .filter((quest, index, quests) => quests.findIndex((other) => other.id === quest.id) === index).slice(0, 20)
    if (Array.isArray(value.customQuests)) data.customQuests = value.customQuests.filter(validCustomSummary)
      .filter((entry, index, entries) => entries.findIndex(({ id }) => id === entry.id) === index).slice(0, 20).map(cleanCustomSummary)
    if (Array.isArray(value.reports)) data.reports = value.reports.filter(validReport).slice(0, maxReports).map((report) => {
      const trial = getTrial(report.trialId) ?? defaultTrial(report.topic)
      return { ...report, trialId: trial.id, trialVersion: report.trialVersion ?? trial.version }
    })
    for (const { topic } of Object.values(worlds)) {
      const forms = object(value.seen) && value.seen[topic]
      if (Array.isArray(forms)) data.seen[topic] = forms.filter(isForm).slice(-2)
      const signatures = object(value.exposed) && value.exposed[topic]
      if (Array.isArray(signatures)) data.exposed[topic] = signatures.filter(short).slice(-100)
      const assessmentSignatures = object(value.assessmentExposed) && value.assessmentExposed[topic]
      if (Array.isArray(assessmentSignatures)) data.assessmentExposed[topic] = assessmentSignatures.filter(short).slice(-100)
    }
    const damaged = value.reports !== undefined && (!Array.isArray(value.reports) || value.reports.some((report) => !validReport(report)))
      || value.customQuests !== undefined && (!Array.isArray(value.customQuests) || value.customQuests.some((entry) => !validCustomSummary(entry)))
      || value.quests !== undefined && (!Array.isArray(value.quests) || value.quests.some((quest) => !validQuest(quest)))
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
    if (report.customDiscoveryId) data.customQuests = data.customQuests.map((entry) => entry.version === 2
      && entry.id === report.customDiscoveryId && entry.practice?.trialId === report.trialId ? { ...entry, practiceAttempted: true } : entry)
  }, storage)
}

export function saveQuest(quest: Quest) {
  if (!validQuest(quest)) return false
  return update((data) => { data.quests = [quest, ...data.quests.filter((entry) => entry.id !== quest.id)].slice(0, 20) })
}

export function saveCustomSummary(summary: CustomSummary) {
  if (!validCustomSummary(summary)) return false
  return update((data) => {
    data.customQuests = [cleanCustomSummary(summary), ...data.customQuests.filter(({ id }) => id !== summary.id)].slice(0, 20)
  })
}

export function deleteCustomSummary(id: string) {
  return update((data) => { data.customQuests = data.customQuests.filter((entry) => entry.id !== id) })
}

export function deleteQuest(id: string) {
  return update((data) => { data.quests = data.quests.filter((quest) => quest.id !== id) })
}

export function linkQuestRun(questId: string, stageId: string, report: LearningReport) {
  return update((data) => {
    const stage = data.quests.find((quest) => quest.id === questId)?.stages.find((stage) => stage.id === stageId && stage.trialId === report.trialId)
    if (!stage) throw new Error('Quest stage unavailable')
    stage.runIds = [...new Set([report.runId, ...stage.runIds])].slice(0, 100)
    data.reports = [report, ...data.reports.filter((entry) => entry.runId !== report.runId)].slice(0, maxReports)
  })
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

export function rememberAssessmentItem(topic: Topic, signature: string, storage?: StorageLike) {
  return update((data) => {
    data.assessmentExposed[topic] = [...new Set([...(data.assessmentExposed[topic] ?? []), signature])].slice(-100)
  }, storage)
}

export function persistAudio(preferences: AudioPreferences) {
  return update((data) => { data.audio = parseAudioPreferences(preferences); data.sound = data.audio.effects })
}

// Input: optional storage | Action: reads the saved or in-memory guide dismissal | Output: true when the guide was dismissed
export function guideSeen(storage?: StorageLike) {
  return guideDismissedInMemory || readProgress(storage).data.tutorialSeen
}

// Input: optional storage | Action: remembers dismissal in memory and merges it into current storage | Output: true when persisted
export function rememberGuideDismissed(storage?: StorageLike) {
  guideDismissedInMemory = true
  return update((data) => { data.tutorialSeen = true }, storage)
}

// Input: optional storage | Action: removes saved progress and the in-memory guide flag | Output: true when storage was cleared
export function clearProgress(storage?: StorageLike) {
  guideDismissedInMemory = false
  try {
    (storage ?? localStorage).removeItem(progressKey)
    return true
  } catch { return false }
}
