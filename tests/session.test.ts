import { expect, it } from 'vitest'
import { loops } from '../src/content/loops'
import { recursion } from '../src/content/recursion'
import { buildProgram } from '../src/engine/generate'
import { gradeConfirmation } from '../src/learning/diagnose'
import { repairPreview } from '../src/learning/repairs'
import { createSession, getStep, reduceSession } from '../src/session/controller'
import type { Intent, Session } from '../src/session/controller'

function intent(session: Session, choiceId = getStep(session).decision.expectedChoiceId): Intent {
  return {
    runId: session.runId, variantId: session.program.config.variantId, revision: session.revision,
    decisionId: getStep(session).decision.id, choiceId, source: 'world',
  }
}

function play(session: Session, choiceId?: string) {
  return reduceSession(session, { type: 'commit', intent: intent(session, choiceId) })
}

it('keeps entry orientation unscored and rejects duplicate, stale and forged actions', () => {
  const start = createSession('loops', 'test')
  expect(play(start)).toBe(start)
  const playing = reduceSession(start, { type: 'orient', runId: 'test' })
  expect(playing.history).toHaveLength(0)
  const move = intent(playing)
  const next = reduceSession(playing, { type: 'commit', intent: move })
  expect(next.index).toBe(1)
  expect(reduceSession(next, { type: 'commit', intent: move })).toBe(next)
  expect(reduceSession(next, { type: 'commit', intent: { ...intent(next), runId: 'stale' } })).toBe(next)
  expect(play(next, 'invalid')).toBe(next)
})

it('supports an inclusive-boundary hypothesis, keeps frozen state and records the retry as assisted', () => {
  let session = reduceSession(createSession('loops', 'test'), { type: 'orient', runId: 'test' })
  for (let step = 0; step < 6; step++) session = play(session)
  const original = getStep(session).state
  expect(original).toMatchObject({ i: 3, sum: 3 })
  session = play(session, 'exit')
  expect(session.phase).toBe('confirm')
  expect(getStep(session).state).toBe(original)
  expect(play(session)).toBe(session)
  session = reduceSession(session, { type: 'confirm', answer: 1 })
  expect(session.feedback?.confirmation).toMatchObject({ verdict: 'incorrect', selected: 'False', expected: 'True' })
  expect(session.events.at(-2)).toMatchObject({ kind: 'confirmation_answered', payload: { verdict: 'incorrect', response: 1 } })
  expect(getStep(session).state).toBe(original)
  expect(play(session)).toBe(session)
  expect(reduceSession(session, { type: 'confirm', answer: 0 })).toBe(session)
  expect(session.evidence.filter(({ mistakeTag }) => mistakeTag).map(({ kind, mistakeTag }) => [kind, mistakeTag])).toEqual([
    ['suspected', 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE'], ['supported', 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE'],
  ])
  session = play(reduceSession(session, { type: 'retry' }))
  expect(session.history.at(-1)).toMatchObject({ attempt: 2, assisted: true, correct: true })
  while (session.phase === 'play') session = play(session)
  expect(session.phase).toBe('complete')
  expect(getStep(session).next).toMatchObject({ sum: 6, iterations: 3, phase: 'DONE' })
})

it('refutes a stack-order hypothesis after a correct confirmation', () => {
  let session = reduceSession(createSession('recursion', 'test'), { type: 'orient', runId: 'test' })
  while (getStep(session).state.phase !== 'RECEIVER') session = play(session)
  session = play(session, 'f-3')
  expect(getStep(session).state).toMatchObject({ phase: 'RECEIVER', token: 0 })
  session = reduceSession(session, { type: 'confirm', answer: 0 })
  expect(session.evidence.at(-1)).toMatchObject({ kind: 'refuted', mistakeTag: 'R_LIFO.SKIP_CALLER' })
  expect(session.feedback?.confirmation).toMatchObject({ verdict: 'correct', expected: 'Its immediate caller' })
  expect(getStep(session).state).toMatchObject({ phase: 'RECEIVER', token: 0 })
  expect(play(session)).toBe(session)
})

it('corrects an incorrect reasoning answer even if it supports no specific misconception', () => {
  let session = reduceSession(createSession('recursion', 'test'), { type: 'orient', runId: 'test' })
  while (!getStep(session).decision.options.some(({ mistakeTag }) => mistakeTag === 'R_RETURN.IGNORE_CHILD')) session = play(session)
  const step = getStep(session)
  session = play(session, step.decision.options.find(({ mistakeTag }) => mistakeTag === 'R_RETURN.IGNORE_CHILD')!.id)
  session = reduceSession(session, { type: 'confirm', answer: 2 })
  expect(session.events.at(-2)).toMatchObject({ kind: 'confirmation_answered', payload: { verdict: 'incorrect', evidence: 'uncertain' } })
  expect(session.feedback?.confirmation).toMatchObject({
    verdict: 'incorrect', selected: 'Child return alone', correction: 'Using only the child’s return drops this frame’s n, which is 2. The expression uses both values.',
  })
  expect(repairPreview(step)).toEqual([{ label: 'Child returned', value: 1 }, { label: 'Combined return', value: 3 }])
  expect(getStep(session)).toBe(step)
  expect(play(session)).toBe(session)
  session = play(reduceSession(session, { type: 'retry' }))
  expect(session.history.at(-1)).toMatchObject({ attempt: 2, assisted: true, correct: true })
})

it('grades every authored reasoning choice and supplies a concrete preview for every step', () => {
  for (const layout of [...Object.values(loops), ...Object.values(recursion)]) {
    for (const step of buildProgram(layout).steps) {
      expect(repairPreview(step)).toHaveLength(2)
      const check = step.decision.check
      if (!check) continue
      expect(gradeConfirmation(step.decision, null)).toEqual({ verdict: 'skipped' })
      expect(gradeConfirmation(step.decision, -1)).toBeUndefined()
      for (const [index, selected] of check.options.entries()) {
        expect(gradeConfirmation(step.decision, index)).toMatchObject({
          verdict: index === check.correct ? 'correct' : 'incorrect', selected, expected: check.options[check.correct],
        })
      }
    }
  }
})
