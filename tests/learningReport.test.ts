import { expect, it } from 'vitest'
import { rankGaps } from '../src/learning/diagnose'
import type { Evidence } from '../src/learning/diagnose'
import { assessmentStatus, challengeProgress, summarizeLearningReport } from '../src/learning/learningReport'
import { reportPatterns, trackSkills } from '../src/learning/mastery'
import { createSession, makeReport } from '../src/session/controller'

const perfect = { form: 'A', repeatedPool: false, answers: [0, 0, 0] } as const
const loops = makeReport(createSession('loops', 'test'))
const recursion = makeReport(createSession('recursion', 'test'))
const observed = (skill: Evidence['skill'], kind: Evidence['kind'], id: string, mistakeTag?: string): Evidence => ({
  skill, kind, decisionId: id, evidenceId: id, contextKey: id, variantId: 'entry', source: 'gameplay',
  unassisted: kind !== 'assisted_pass', mistakeTag,
})

it('keeps a perfect score and an unresolved specific difficulty on one concept row', () => {
  const error = observed('L_BOUND', 'suspected', 'inclusive', 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE')
  const summary = summarizeLearningReport({
    ...loops, completed: true, assessment: perfect,
    skills: [...loops.skills, { skill: 'L_BOUND', status: 'transfer_demonstrated' }],
    evidence: [error, { ...error, evidenceId: 'confirmation', kind: 'supported', source: 'confirmation', unassisted: false },
      observed('L_BOUND', 'generic_error', 'boundary')],
  })
  expect(summary.review.filter(({ correct }) => correct)).toHaveLength(3)
  expect(summary.concepts.filter(({ skill }) => skill === 'L_BOUND')).toEqual([
    { skill: 'L_BOUND', status: 'needs_practice',
      current: 'Correct on a new assessment question. Still needs a check without help for including the value at the loop limit.', history: undefined },
  ])
  expect(summary.concepts.find(({ skill }) => skill === 'L_UPDATE')?.status).toBe('not_assessed')
  expect(summary.overview).toContain('One concept needs more practice.')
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
    { skill: 'R_BASE', status: 'needs_practice', current: 'Missed on the assessment.',
      history: 'In a fresh challenge, you independently corrected an earlier mistake involving choosing the base case.' },
    { skill: 'R_CALL', status: 'not_assessed', current: 'Too little evidence from fresh steps without help.', history: undefined },
    { skill: 'R_RETURN', status: 'understanding_demonstrated', current: 'Correct on a new assessment question.', history: undefined },
    { skill: 'R_LIFO', status: 'understanding_demonstrated', current: 'Correct on a new assessment question.', history: undefined },
  ])
})

it('treats a refuted gameplay hypothesis as history after direct independent assessment', () => {
  const error = observed('R_BASE', 'suspected', 'entry', 'R_BASE.MISSED')
  const refuted: Evidence = { ...error, evidenceId: 'check', kind: 'refuted', source: 'confirmation', unassisted: false }
  const summary = summarizeLearningReport({ ...recursion, completed: true, assessment: perfect, evidence: [error, refuted] })
  expect(summary.concepts[0]).toMatchObject({ status: 'understanding_demonstrated', history: 'Earlier gameplay included a mistake.' })
  expect(summary.concepts[0].current).toBe('Correct on a new assessment question.')
})

it('keeps help as context without making it a report gap or independent credit', () => {
  const helped = observed('L_UPDATE', 'assisted_pass', 'helped')
  const independent = observed('L_UPDATE', 'independent_pass', 'independent')
  const earlierReport = { ...loops, evidence: [helped], patterns: [{ skill: 'L_UPDATE', status: 'open', evidence: 'possible' }] } as const
  expect(rankGaps('loops', [helped])).toHaveLength(1)
  expect(reportPatterns('loops', [helped])).toEqual([])
  expect(summarizeLearningReport(earlierReport).concepts[2]).toMatchObject({
    status: 'not_assessed', history: 'Some gameplay steps used help.',
  })
  const withIndependent = { ...earlierReport, evidence: [independent, helped],
    skills: [{ skill: 'L_UPDATE', status: 'independent_gameplay' }] } as const
  expect(summarizeLearningReport(withIndependent).concepts[2].status).toBe('understanding_demonstrated')
  const solo = { skill: 'L_UPDATE', correct: true, attempt: 1, assisted: false, meaningful: true } as const
  expect(trackSkills('loops', [solo, { ...solo, assisted: true }])[2].status).toBe('independent_gameplay')
})

it('gives no assessment credit to incomplete and repeated question pools', () => {
  const incomplete = summarizeLearningReport({ ...loops, assessment: { ...perfect, answers: [0, 0] } })
  const repeated = summarizeLearningReport({ ...loops, completed: true, assessment: { ...perfect, repeatedPool: true } })
  expect(incomplete.review).toHaveLength(0)
  expect(repeated.review).toHaveLength(3)
  for (const result of [incomplete, repeated]) {
    expect(result.concepts.every(({ status }) => status === 'not_assessed')).toBe(true)
  }
})

it('does not credit a game step that has only one available action', () => {
  const singleChoice = observed('R_LIFO', 'independent_pass', 'resume-sole-caller')
  const summary = summarizeLearningReport({
    ...recursion, evidence: [singleChoice],
    skills: trackSkills('recursion', [{ skill: 'R_LIFO', correct: true, attempt: 1, assisted: false, meaningful: false }]),
  })
  expect(summary.concepts[3].status).toBe('not_assessed')
})

it('reopens a specific gameplay difficulty when the same mistake returns later', () => {
  const tag = 'L_ACCUM.OVERWRITE'
  const earlier = observed('L_ACCUM', 'suspected', 'entry', tag)
  const repaired = observed('L_ACCUM', 'repair_pass', 'practice', tag)
  const later = observed('L_ACCUM', 'suspected', 'later', tag)
  const closed = summarizeLearningReport({ ...loops, evidence: [earlier, repaired] })
  const open = summarizeLearningReport({ ...loops, evidence: [earlier, repaired, later] })
  expect(closed.concepts[3]).toMatchObject({ status: 'understanding_demonstrated', history: expect.stringContaining('corrected') })
  expect(open.concepts[3]).toMatchObject({ status: 'needs_practice', current: expect.stringContaining('previous sum'), history: undefined })
})
