import { expect, it } from 'vitest'
import { pilotAssessmentSignatures, productAssessmentBank } from '../src/content/assessmentForms'
import type { ProductItem } from '../src/content/assessmentForms'
import type { Skill } from '../src/engine/types'
import type { LegacyTopic } from '../src/content/assessmentForms'
import { activeQuestion, assessmentReview, selectAssessment, submitAnswer } from '../src/learning/assessment'
import { rankGaps } from '../src/learning/diagnose'
import type { Evidence, Gap } from '../src/learning/diagnose'
import { summarizeLearningReport } from '../src/learning/learningReport'
import { topicSkills } from '../src/learning/misconceptions'
import { createSession, makeReport, reduceSession } from '../src/session/controller'

const topics: LegacyTopic[] = ['loops', 'recursion']
const priorities = {
  loops: { recent: 'L_ACCUM', weak: 'L_UPDATE', tag: 'L_UPDATE.UNCHANGED' },
  recursion: { recent: 'R_RETURN', weak: 'R_CALL', tag: 'R_CALL.UNCHANGED_ARG' },
} as const

function expected(item: ProductItem) {
  const source = item.code.join('\n')
  if (item.topic === 'loops') {
    const match = /int sum = (\d+);\s*for \(int i = (\d+); i <= (\d+); i\+\+\)/.exec(source)
    if (!match) throw new Error(`Unexpected loop question ${item.id}`)
    let i = Number(match[2])
    let sum = Number(match[1])
    const values: number[] = []
    for (; i <= Number(match[3]); i++) {
      values.push(i)
      sum += i
    }
    const answers: Partial<Record<Skill, number>> = { L_BOUND: values.at(-1), L_STOP: i, L_UPDATE: values[1], L_ACCUM: sum }
    return String(answers[item.primary])
  }
  const base = /if \(n == (\d+)\) return (\d+);\s*return n \+ f\(n - 1\);/.exec(source)
  const start = /Evaluate f\((\d+)\)/.exec(source)
  if (!base || !start) throw new Error(`Unexpected recursion question ${item.id}`)
  const calls: number[] = []
  const returns = new Map<number, number>()
  function execute(n: number): number {
    calls.push(n)
    const value = n === Number(base![1]) ? Number(base![2]) : n + execute(n - 1)
    returns.set(n, value)
    return value
  }
  const result = execute(Number(start[1]))
  const answers: Partial<Record<Skill, string>> = { R_BASE: `f(${calls.at(-1)})`, R_CALL: String(calls[1]),
    R_RETURN: String(result), R_LIFO: `f(${[...returns.keys()][1]})` }
  return answers[item.primary]
}

const suspect = (gap: Gap): Evidence => ({
  ...gap, evidenceId: 'entry/1', decisionId: 'entry/1', contextKey: 'context', variantId: 'entry', source: 'gameplay',
  kind: 'suspected', unassisted: true,
})

it.each(topics)('E28–E30: independently checks every %s key and frozen ordering over 200 seeds', (topic) => {
  const bank = productAssessmentBank[topic]
  expect(new Set(bank.map(({ signature }) => signature)).size).toBe(bank.length)
  for (const skill of topicSkills[topic]) expect(bank.filter(({ primary }) => primary === skill)).toHaveLength(3)
  for (const item of bank) {
    expect(pilotAssessmentSignatures.has(item.signature)).toBe(false)
    expect(item.answers[item.correct]).toBe(expected(item))
    expect(new Set(item.answers).size).toBe(item.answers.length)
  }
  for (let seed = 0; seed < 200; seed++) {
    let assessment = selectAssessment(topic, seed, [], undefined)
    expect(assessment).toEqual(selectAssessment(topic, seed, [], undefined))
    expect(new Set(assessment.items.map(({ primary }) => primary)).size).toBe(3)
    for (const item of assessment.items) {
      const shown = activeQuestion(assessment)!
      expect(shown.choices.map(({ id }) => id)).toEqual(item.order)
      expect(shown).not.toHaveProperty('correct')
      expect(assessmentReview(topic, assessment)).toEqual([])
      assessment = submitAnswer(topic, assessment, item.id, shown.choices.find(({ label }) => label === expected(item))!.id)
    }
    expect(assessmentReview(topic, assessment).every(({ correct }) => correct)).toBe(true)
  }
})

it.each(topics)('E29–E31: %s assessment selects the actual target and other weakness, and handles mixed exposure', (topic) => {
  const { recent, weak, tag } = priorities[topic]
  const pending = suspect({ skill: weak, mistakeTag: tag })
  const seen = productAssessmentBank[topic].slice(2).map(({ signature }) => signature)
  const adaptive = selectAssessment(topic, 3, [pending], { skill: recent })
  expect(adaptive.items.slice(0, 2).map(({ primary }) => primary)).toEqual([recent, weak])
  expect(adaptive.items[1].tags).toContain(tag)
  expect(adaptive.items[1].sourceEvidenceIds).toEqual([pending.evidenceId])
  expect(selectAssessment(topic, 3, [pending], { skill: recent }, seen).items.filter(({ fresh }) => fresh)).toHaveLength(2)
  expect(selectAssessment(topic, 3, [pending], { skill: recent }, [], [], productAssessmentBank[topic].slice(0, 2)).items).toEqual([])

  const session = createSession(topic, 'test')
  const archive = makeReport({ ...session, runId: 'earlier', evidence: [pending] })
  let assessment = adaptive
  for (const item of adaptive.items) assessment = submitAnswer(topic, assessment, item.id, item.correct)
  const checked = adaptive.items[1]
  const grade: Evidence = {
    evidenceId: 'grade', decisionId: checked.id, contextKey: checked.signature, variantId: 'second', kind: 'transfer_pass',
    source: 'transfer', unassisted: true, skill: weak,
  }
  const report = makeReport({ ...session, archivedCycles: [archive], evidence: [grade], assessment, phase: 'results' })
  const row = (current: typeof report) => summarizeLearningReport(current, [archive]).concepts.find(({ skill }) => skill === weak)
  expect(row(report)?.status).toBe('needs_practice')
  expect(row({ ...report, evidence: [grade, { ...grade, evidenceId: 'direct', mistakeTag: tag }] })?.status).toBe('understanding_demonstrated')
  expect(rankGaps(topic, [pending, { ...grade, mistakeTag: tag },
    { ...pending, evidenceId: 'later', contextKey: 'fresh-error' }]).map(({ mistakeTag }) => mistakeTag)).toEqual([tag])
})

it('reports assessment exhaustion without scoring a partial or duplicate manifest', () => {
  const session = createSession('loops', 'exhausted')
  const assessment = selectAssessment('loops', 2, [], undefined, [], [], [])
  const results = reduceSession({ ...session, assessment, phase: 'transfer' }, { type: 'finish-unavailable-assessment' })
  expect(results.phase).toBe('results')
  expect(makeReport(results).completed).toBe(false)
  expect(assessmentReview('loops', assessment)).toEqual([])
})
