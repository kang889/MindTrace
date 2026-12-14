import { assessmentForms, isLegacyTopic, pilotAssessmentSignatures, productAssessmentBank, productBankVersion } from '../content/assessmentForms'
import type { Form, ProductItem } from '../content/assessmentForms'
import { exposureFamily } from '../engine/concepts/questionFamilies'
import { deriveSeed, shuffled } from '../engine/rng'
import type { Skill, Topic } from '../engine/types'
import { gapKey, rankGaps } from './diagnose'
import type { Evidence, Gap } from './diagnose'

type PilotAssessment = { form: Form; repeatedPool: boolean; answers: readonly number[] }
export type ManifestItem = Readonly<ProductItem & {
  order: readonly number[]
  fresh: boolean
  reason: 'recent_target' | 'unresolved' | 'unverified' | 'coverage'
  sourceEvidenceIds: readonly string[]
}>
export type AdaptiveAssessment = {
  bankVersion: typeof productBankVersion
  seed: number
  items: readonly ManifestItem[]
  unassessed: readonly { skill: Skill; mistakeTag?: string; reason: 'no_eligible_item' | 'primary_only' | 'previously_seen' }[]
  answers: readonly number[]
}
export type Assessment = PilotAssessment | AdaptiveAssessment
export type FormHistory = readonly Form[]

export function startAssessment(seed: number, seen: FormHistory): PilotAssessment {
  const previous = seen.at(-1)
  return {
    form: previous === 'A' ? 'B' : previous === 'B' ? 'A' : seed % 2 ? 'A' : 'B',
    repeatedPool: seen.includes('A') && seen.includes('B'),
    answers: [],
  }
}

export function selectAssessment(topic: Topic, seed: number, evidence: readonly Evidence[], recent: Gap | undefined,
  exposed: readonly string[] = [], gameplay: readonly string[] = [], bank = isLegacyTopic(topic) ? productAssessmentBank[topic] : []): AdaptiveAssessment {
  const known = new Set(exposed)
  const blocked = new Set([...pilotAssessmentSignatures, ...gameplay])
  const eligible = shuffled(bank.filter((item) => item.topic === topic && !blocked.has(item.signature)
    && Number.isInteger(item.correct) && item.correct >= 0 && item.correct < item.answers.length
    && item.answers.length >= 3 && new Set(item.answers).size === item.answers.length), seed)
  const assessedSkills = [...new Set(bank.map(({ primary }) => primary))]
  const gaps = rankGaps(topic, evidence, assessedSkills).filter(({ confidence, skill }) =>
    confidence !== 'assistance' && assessedSkills.includes(skill))
  const priorities = [...(recent ? [recent] : []), ...gaps.filter((gap) => !recent || gapKey(gap) !== gapKey(recent))]
  const shown = new Set(evidence.filter(({ kind, meaningful, unassisted, fresh }) => unassisted && meaningful === true && fresh !== false
    && (kind === 'independent_pass' || kind === 'repair_pass' || kind === 'transfer_pass')).map(({ skill }) => skill))
  const items: ManifestItem[] = []
  const usedSignatures = new Set<string>()
  const usedIds = new Set<string>()
  const usedSkills = new Set<Skill>()
  const usedFamilies = new Set<string>()
  const priorFamilies = new Set([...exposed, ...gameplay].map(exposureFamily))
  const prefer = (list: readonly ProductItem[]) => list.find(({ questionFamily }) => questionFamily
    && !priorFamilies.has(questionFamily) && !usedFamilies.has(questionFamily))
    ?? list.find(({ questionFamily }) => questionFamily && !usedFamilies.has(questionFamily)) ?? list[0]
  const pending = new Set(priorities)
  while (items.length < 3) {
    const remaining = eligible.filter(({ signature, id }) => !usedSignatures.has(signature) && !usedIds.has(id))
    if (!remaining.length) break
    const fresh = remaining.filter(({ signature }) => !known.has(signature))
    const pool = fresh.length ? fresh : remaining
    const distinct = pool.filter(({ primary }) => !usedSkills.has(primary))
    const coverage = distinct.length ? distinct : pool
    const matching = (list: readonly ProductItem[], gap: Gap) => {
      const sameSkill = list.filter(({ primary }) => primary === gap.skill)
      return prefer(sameSkill.filter((item) => gap.mistakeTag && item.tags.includes(gap.mistakeTag))) ?? prefer(sameSkill)
    }
    // Check the recent target first. Other priorities compete within the available diverse skills.
    const priorityPool = items.length === 0 && recent ? pool : coverage
    const target = [...pending].find((gap) => matching(gap === recent ? priorityPool : coverage, gap))
    const unverified = prefer(coverage.filter(({ primary }) => !shown.has(primary)))
    const item = (target && matching(target === recent ? priorityPool : coverage, target)) ?? unverified ?? prefer(coverage)
    if (target) pending.delete(target)
    usedSkills.add(item.primary)
    if (item.questionFamily) usedFamilies.add(item.questionFamily)
    usedIds.add(item.id)
    usedSignatures.add(item.signature)
    items.push(Object.freeze({
      ...item,
      code: Object.freeze([...item.code]), answers: Object.freeze([...item.answers]), tags: Object.freeze([...item.tags]),
      mistakes: Object.freeze({ ...item.mistakes }),
      order: Object.freeze(shuffled(item.answers.map((_, index) => index), deriveSeed(seed, 20 + items.length))),
      fresh: !known.has(item.signature),
      reason: target ? target === recent ? 'recent_target' : 'unresolved' : unverified ? 'unverified' : 'coverage',
      sourceEvidenceIds: Object.freeze([...(target?.sourceIds ?? [])]),
    }))
  }
  const selected = items.length === 3 ? items : []
  const unassessed: AdaptiveAssessment['unassessed'][number][] = []
  for (const { skill, mistakeTag } of priorities) {
    const covered = selected.filter(({ primary }) => primary === skill)
    const direct = covered.filter(({ tags }) => !mistakeTag || tags.includes(mistakeTag))
    if (direct.some(({ fresh }) => fresh)) continue
    unassessed.push({ skill, mistakeTag, reason: direct.length ? 'previously_seen' : covered.length ? 'primary_only' : 'no_eligible_item' })
  }
  return { seed, bankVersion: productBankVersion, items: Object.freeze(selected), unassessed, answers: [] }
}

function legacyItems(topic: Topic, form: Form) {
  return isLegacyTopic(topic) ? assessmentForms[topic][form] : []
}

function itemsFor(topic: Topic, assessment: Assessment) {
  return 'items' in assessment ? assessment.items : legacyItems(topic, assessment.form)
}

export function activeQuestion(assessment: AdaptiveAssessment) {
  const item = assessment.items[assessment.answers.length]
  if (!item) return
  return {
    id: item.id, signature: item.signature, code: item.code, prompt: item.prompt, fresh: item.fresh,
    choices: item.order.map((id) => ({ id, label: item.answers[id] })),
  }
}

export function questionAt(topic: Topic, seed: number, form: Form, index: number) {
  const item = legacyItems(topic, form)[index]
  if (!item) return
  return {
    id: item.id, code: item.code, prompt: item.prompt,
    choices: shuffled(item.answers.map((label, id) => ({ id, label })), deriveSeed(seed, 20 + index)),
  }
}

export function submitAnswer<T extends Assessment>(topic: Topic, assessment: T, itemId: string, choice: number): T {
  const item = itemsFor(topic, assessment)[assessment.answers.length]
  if (!item || item.id !== itemId || !Number.isInteger(choice) || choice < 0 || choice >= item.answers.length) return assessment
  return { ...assessment, answers: [...assessment.answers, choice] }
}

export function assessmentReview(topic: Topic, assessment: Assessment) {
  const items = itemsFor(topic, assessment)
  if (items.length !== 3 || assessment.answers.length !== items.length) return []
  return items.map((item, index) => ({
    id: item.id, prompt: item.prompt, code: item.code, primary: item.primary, secondary: item.secondary,
    correct: item.correct === assessment.answers[index],
    selected: item.answers[assessment.answers[index]], answer: item.answers[item.correct], explanation: item.explanation,
    fresh: 'fresh' in item ? item.fresh : !('repeatedPool' in assessment && assessment.repeatedPool),
    tags: 'tags' in item ? item.tags : [],
    mistakeTag: 'mistakes' in item ? item.mistakes[assessment.answers[index]] : undefined,
    signature: 'signature' in item ? item.signature : undefined,
  }))
}

export function answerEvidence(topic: Topic, assessment: Assessment, index: number) {
  const item = itemsFor(topic, assessment)[index]
  return { correct: assessment.answers[index] === item.correct, primary: item.primary, secondary: item.secondary }
}

export function questionIds(topic: Topic, form: Form) {
  return legacyItems(topic, form).map(({ id }) => id)
}
