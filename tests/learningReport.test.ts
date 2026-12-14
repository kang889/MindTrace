import { describe, expect, it } from 'vitest'
import { productBankVersion } from '../src/content/assessmentForms'
import type { ProductItem } from '../src/content/assessmentForms'
import { trials } from '../src/engine/concepts/registry'
import type { Skill } from '../src/engine/types'
import type { AdaptiveAssessment } from '../src/learning/assessment'
import { rankGaps } from '../src/learning/diagnose'
import type { Evidence } from '../src/learning/diagnose'
import { conceptFeedback } from '../src/learning/feedback'
import { assessmentStatus, challengeProgress, summarizeLearningReport } from '../src/learning/learningReport'
import { reportPatterns, trackSkills } from '../src/learning/mastery'
import type { LearningReport } from '../src/learning/mastery'
import { misconceptionNames, misconceptionRules, skillNames } from '../src/learning/misconceptions'
import { createSession, makeReport } from '../src/session/controller'

const perfect = { form: 'A', repeatedPool: false, answers: [0, 0, 0] } as const
const loops = makeReport(createSession('loops', 'test'))
const recursion = makeReport(createSession('recursion', 'test'))
const observed = (skill: Evidence['skill'], kind: Evidence['kind'], id: string, mistakeTag?: string): Evidence => ({
  skill, kind, decisionId: id, evidenceId: id, contextKey: id, variantId: 'entry', source: 'gameplay',
  unassisted: kind !== 'assisted_pass', mistakeTag,
})
const notTested = 'We haven’t tested this concept enough yet.'
const usedInGame = 'You used this concept correctly during the game, without hints.'
const helped = 'You used hints or guided steps during the game.'
const freshCorrect = 'You answered a new question about this concept correctly, without help.'
const freshWrong = 'You got a question about this concept wrong in the final assessment.'
const focus = (tag: string) => misconceptionNames[tag].toLowerCase()

// Input: report and items with answers | Action: builds an adaptive manifest | Output: completed report
function assessed(report: LearningReport, items: readonly ProductItem[], answers: readonly number[], fresh = true): LearningReport {
  const assessment: AdaptiveAssessment = {
    bankVersion: productBankVersion, seed: 0, unassessed: [], answers,
    items: items.map((item) => ({ ...item, order: item.answers.map((_, index) => index), fresh, reason: 'coverage', sourceEvidenceIds: [] })),
  }
  return { ...report, completed: answers.length === items.length && items.length === 3, assessment }
}

it('keeps a perfect score and an unresolved specific difficulty on one concept row', () => {
  const tag = 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE'
  const error = observed('L_BOUND', 'suspected', 'inclusive', tag)
  const summary = summarizeLearningReport({
    ...loops, completed: true, assessment: perfect,
    skills: [...loops.skills, { skill: 'L_BOUND', status: 'transfer_demonstrated' }],
    evidence: [error, { ...error, evidenceId: 'confirmation', kind: 'supported', source: 'confirmation', unassisted: false },
      observed('L_BOUND', 'generic_error', 'boundary')],
  })
  expect(summary.review.filter(({ correct }) => correct)).toHaveLength(3)
  expect(summary.concepts.filter(({ skill }) => skill === 'L_BOUND')).toEqual([
    { skill: 'L_BOUND', status: 'needs_practice',
      current: [freshCorrect, 'You still need to practise including the value at the loop limit without hints.'],
      practice: conceptFeedback('L_BOUND', tag).practice, details: [] },
  ])
  expect(summary.concepts.find(({ skill }) => skill === 'L_UPDATE')?.status).toBe('not_assessed')
  expect(summary.overview).toContain('One concept needs more practice.')
  expect(summary.overview).toContain('We haven’t tested one concept enough yet.')
})

it('describes saved challenge progress separately from the assessment state', () => {
  expect(challengeProgress(loops)).toBe('0 of 2 challenges complete')
  expect(assessmentStatus(loops)).toBe('Assessment not started')
  expect(assessmentStatus({ ...loops, assessment: { ...perfect, answers: [] } })).toBe('Assessment incomplete')
  expect(assessmentStatus({ ...loops, assessment: { ...perfect, answers: [0] } })).toBe('Assessment incomplete')
  expect(assessmentStatus({ ...loops, completed: true, assessment: perfect })).toBe('Assessment complete')
})

it('keeps a verified earlier repair as history when a fresh assessment exposes a difficulty', () => {
  const tag = 'R_BASE.MISSED'
  const summary = summarizeLearningReport({
    ...recursion, completed: true, assessment: { ...perfect, answers: [1, 0, 0] },
    evidence: [observed('R_BASE', 'suspected', 'entry', tag), observed('R_BASE', 'repair_pass', 'practice', tag)],
  })
  expect(summary.concepts).toEqual([
    { skill: 'R_BASE', status: 'needs_practice', current: [freshWrong], practice: conceptFeedback('R_BASE').practice,
      details: ['You corrected an earlier mistake about choosing the base case in a new challenge without help.'] },
    { skill: 'R_CALL', status: 'not_assessed', current: [notTested], details: [] },
    { skill: 'R_RETURN', status: 'understanding_demonstrated', current: [freshCorrect], details: [] },
    { skill: 'R_LIFO', status: 'understanding_demonstrated', current: [freshCorrect], details: [] },
  ])
})

it('treats a refuted gameplay hypothesis as history after direct independent assessment', () => {
  const error = observed('R_BASE', 'suspected', 'entry', 'R_BASE.MISSED')
  const refuted: Evidence = { ...error, evidenceId: 'check', kind: 'refuted', source: 'confirmation', unassisted: false }
  const summary = summarizeLearningReport({ ...recursion, completed: true, assessment: perfect, evidence: [error, refuted] })
  expect(summary.concepts[0]).toMatchObject({ status: 'understanding_demonstrated', details: ['You made a mistake earlier in the game.'] })
  expect(summary.concepts[0].current).toEqual([freshCorrect])
  expect(summary.concepts[0].practice).toBeUndefined()
})

it('keeps help as context without making it a report gap or independent credit', () => {
  const help = observed('L_UPDATE', 'assisted_pass', 'helped')
  const independent = observed('L_UPDATE', 'independent_pass', 'independent')
  const earlierReport = { ...loops, evidence: [help], patterns: [{ skill: 'L_UPDATE', status: 'open', evidence: 'possible' }] } as const
  expect(rankGaps('loops', [help])).toHaveLength(1)
  expect(reportPatterns('loops', [help])).toEqual([])
  expect(summarizeLearningReport(earlierReport).concepts[2]).toEqual({
    skill: 'L_UPDATE', status: 'not_assessed', current: [notTested], details: [helped],
  })
  const withIndependent = { ...earlierReport, evidence: [independent, help],
    skills: [{ skill: 'L_UPDATE', status: 'independent_gameplay' }] } as const
  expect(summarizeLearningReport(withIndependent).concepts[2]).toMatchObject({
    status: 'understanding_demonstrated', current: [usedInGame], details: [helped],
  })
  const solo = { skill: 'L_UPDATE', correct: true, attempt: 1, assisted: false, meaningful: true } as const
  expect(trackSkills('loops', [solo, { ...solo, assisted: true }])[2].status).toBe('independent_gameplay')
})

it('gives no assessment credit to incomplete and repeated question pools', () => {
  const incomplete = summarizeLearningReport({ ...loops, assessment: { ...perfect, answers: [0, 0] } })
  const repeated = summarizeLearningReport({ ...loops, completed: true, assessment: { ...perfect, repeatedPool: true } })
  expect(incomplete.review).toHaveLength(0)
  expect(repeated.review).toHaveLength(3)
  for (const result of [incomplete, repeated]) {
    expect(result.concepts.every(({ status, current }) => status === 'not_assessed' && current.join() === notTested)).toBe(true)
  }
})

it('does not credit a game step that has only one available action', () => {
  const singleChoice = observed('R_LIFO', 'independent_pass', 'resume-sole-caller')
  const summary = summarizeLearningReport({
    ...recursion, evidence: [singleChoice],
    skills: trackSkills('recursion', [{ skill: 'R_LIFO', correct: true, attempt: 1, assisted: false, meaningful: false }]),
  })
  expect(summary.concepts[3]).toEqual({ skill: 'R_LIFO', status: 'not_assessed', current: [notTested], details: [] })
})

it('keeps an earlier repair as history when the same mistake returns later', () => {
  const tag = 'L_ACCUM.OVERWRITE'
  const earlier = observed('L_ACCUM', 'suspected', 'entry', tag)
  const repaired = observed('L_ACCUM', 'repair_pass', 'practice', tag)
  const later = observed('L_ACCUM', 'suspected', 'later', tag)
  const closed = summarizeLearningReport({ ...loops, evidence: [earlier, repaired] })
  const open = summarizeLearningReport({ ...loops, evidence: [earlier, repaired, later] })
  expect(closed.concepts[3]).toEqual({ skill: 'L_ACCUM', status: 'understanding_demonstrated', details: [],
    current: ['You corrected an earlier mistake about keeping the previous sum in a new challenge without help.'] })
  expect(open.concepts[3]).toEqual({ skill: 'L_ACCUM', status: 'needs_practice',
    current: ['An earlier answer suggests you may need more practice with keeping the previous sum.'],
    practice: conceptFeedback('L_ACCUM', tag).practice,
    details: ['Earlier, you corrected a mistake about keeping the previous sum in a new challenge without help.'] })
})

it('labels a difficulty verified on a fresh assessment question as an assessment repair', () => {
  const tag = 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE'
  const transfer: Evidence = { ...observed('L_BOUND', 'transfer_pass', 'question', tag), source: 'transfer' }
  const summary = summarizeLearningReport({ ...loops, completed: true, assessment: perfect,
    evidence: [observed('L_BOUND', 'suspected', 'entry', tag), transfer] })
  expect(summary.concepts[0]).toEqual({ skill: 'L_BOUND', status: 'understanding_demonstrated', current: [freshCorrect],
    details: ['You corrected an earlier mistake about including the value at the loop limit on a new assessment question.'] })
})

describe('every registered skill in all eight trials', () => {
  it('has reviewed, distinct concept and mistake-specific practice rules', () => {
    const skills = new Set(trials.flatMap((trial) => trial.skills))
    expect(trials).toHaveLength(8)
    expect(skills.size).toBe(15)
    for (const skill of skills) {
      const { name, definition, practice } = conceptFeedback(skill)
      expect([name, definition, practice].every((text) => text.length > 10 || text === name)).toBe(true)
      expect(name).toBe(skillNames[skill])
    }
    for (const tag of Object.keys(misconceptionNames)) {
      const rule = misconceptionRules.get(tag)
      const skill: Skill = rule?.skill ?? 'R_BASE'
      expect(conceptFeedback(skill, tag).practice).not.toBe(conceptFeedback(skill).practice)
    }
  })

  for (const trial of trials) {
    it(`${trial.id} reports each evidence type in plain words without changing status`, () => {
      const base = makeReport(createSession({ kind: 'curated', trialId: trial.id, seed: 0 }, `cover-${trial.id}`))
      const summary = (report: LearningReport) => summarizeLearningReport(report).concepts
      const empty = summary(base)
      expect(empty.map(({ skill }) => skill)).toEqual(trial.skills)
      expect(empty.every(({ status, current, details }) => status === 'not_assessed' && current.join() === notTested && !details.length)).toBe(true)

      for (const skill of trial.skills) {
        const row = (report: LearningReport) => summary(report).find((concept) => concept.skill === skill)!
        expect(row({ ...base, skills: [{ skill, status: 'independent_gameplay' }] }))
          .toEqual({ skill, status: 'understanding_demonstrated', current: [usedInGame], details: [] })
        expect(row({ ...base, evidence: [{ ...observed(skill, 'assisted_pass', 'help'), meaningful: true }] }))
          .toEqual({ skill, status: 'not_assessed', current: [notTested], details: [helped] })
        const generic = row({ ...base, evidence: [observed(skill, 'generic_error', 'slip')] })
        expect(generic).toMatchObject({ status: 'needs_practice', practice: conceptFeedback(skill).practice,
          current: ['An earlier mistake on this concept hasn’t been checked again without hints yet.'] })
      }

      for (const tag of trial.misconceptionTags) {
        const skill = misconceptionRules.get(tag)!.skill
        const row = (report: LearningReport) => summary(report).find((concept) => concept.skill === skill)!
        const error = observed(skill, 'suspected', `error-${tag}`, tag)
        const supported = { ...error, evidenceId: `${error.evidenceId}/check`, kind: 'supported', source: 'confirmation', unassisted: false } as const
        const refuted = { ...supported, kind: 'refuted', relatedEvidenceIds: [error.evidenceId] } as const
        expect(row({ ...base, evidence: [error, supported] })).toEqual({ skill, status: 'needs_practice', details: [],
          current: [`You still need to practise ${focus(tag)} without hints.`], practice: conceptFeedback(skill, tag).practice })
        expect(row({ ...base, evidence: [error] })).toMatchObject({ status: 'needs_practice',
          current: [`An earlier answer suggests you may need more practice with ${focus(tag)}.`] })
        // A refuted specific hypothesis is not reported as that difficulty; the unverified mistake stays general.
        expect(row({ ...base, evidence: [error, refuted] }).current)
          .toEqual(['An earlier mistake on this concept hasn’t been checked again without hints yet.'])
        expect(row({ ...base, evidence: [error, observed(skill, 'repair_pass', `repair-${tag}`, tag)] })).toEqual({
          skill, status: 'understanding_demonstrated', details: [],
          current: [`You corrected an earlier mistake about ${focus(tag)} in a new challenge without help.`] })
      }
    })

    it(`${trial.id} explains fresh, missed, mixed, repeated and unavailable assessments`, () => {
      const base = makeReport(createSession({ kind: 'curated', trialId: trial.id, seed: 0 }, `assess-${trial.id}`))
      const items = trial.assessment(trial.entry(0))
      for (const skill of trial.skills) {
        const own = items.filter(({ primary }) => primary === skill)
        const other = items.find(({ primary }) => primary !== skill)!
        const row = (report: LearningReport) => summarizeLearningReport(report).concepts.find((concept) => concept.skill === skill)!
        const wrongAnswer = (item: ProductItem) => item.correct === 0 ? 1 : 0
        const one = [own[0], other, items.find((item) => item !== other && item.primary !== skill) ?? other]
        expect(row(assessed(base, one, one.map(({ correct }) => correct)))).toEqual({
          skill, status: 'understanding_demonstrated', current: [freshCorrect], details: [] })
        expect(row(assessed(base, one, [wrongAnswer(own[0]), one[1].correct, one[2].correct]))).toEqual({
          skill, status: 'needs_practice', current: [freshWrong], practice: conceptFeedback(skill).practice, details: [] })
        const two = [own[0], own[1], other]
        expect(row(assessed(base, two, two.map(({ correct }) => correct))).current)
          .toEqual(['You answered 2 new questions about this concept correctly, without help.'])
        expect(row(assessed(base, two, [wrongAnswer(own[0]), own[1].correct, other.correct])).current)
          .toEqual(['You got 1 of 2 questions about this concept wrong in the final assessment.'])
        expect(row(assessed(base, two, [wrongAnswer(own[0]), wrongAnswer(own[1]), other.correct])).current)
          .toEqual(['You got 2 questions about this concept wrong in the final assessment.'])
        expect(row(assessed(base, one, one.map(({ correct }) => correct), false)))
          .toEqual({ skill, status: 'not_assessed', current: [notTested], details: [] })
        expect(row(assessed(base, one, [own[0].correct]))).toMatchObject({ status: 'not_assessed', current: [notTested] })
        expect(row(assessed(base, [], []))).toMatchObject({ status: 'not_assessed', current: [notTested] })
      }
    })
  }
})

it('reads legacy and evicted-history reports without rewriting their evidence', () => {
  const evidence = [observed('L_ACCUM', 'suspected', 'entry', 'L_ACCUM.OVERWRITE')]
  const current = { ...loops, evidence, previousRunId: 'evicted-run' }
  const legacy = { ...current, trialId: undefined, trialVersion: undefined }
  const snapshot = structuredClone(current)
  const modern = summarizeLearningReport(current)
  expect(summarizeLearningReport(legacy).concepts).toEqual(modern.concepts)
  expect(current).toEqual(snapshot)
  expect(modern.concepts[3].status).toBe('needs_practice')
})

it('shows no answers or grades before the assessment is complete', () => {
  const summary = summarizeLearningReport({ ...loops, assessment: { ...perfect, answers: [0, 0] } })
  expect(summary.review).toEqual([])
  expect(summary.concepts.flatMap(({ current, details }) => [...current, ...details]).join(' ')).not.toMatch(/correct|wrong|assessment/i)
})
