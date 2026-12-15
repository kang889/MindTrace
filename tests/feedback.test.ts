import { expect, it } from 'vitest'
import { loops } from '../src/content/loops'
import { branchTrial, linearTrial, tailTrial } from '../src/content/recursiveTrials'
import { getTrial, trials } from '../src/engine/concepts/registry'
import { buildProgram } from '../src/engine/generate'
import { deriveSeed } from '../src/engine/rng'
import { signature } from '../src/engine/signature'
import { describeDiscovery, describePractice } from '../src/learning/checkpoints'
import { gradeConfirmation } from '../src/learning/diagnose'
import { conceptFeedback, explainStep } from '../src/learning/feedback'
import { misconceptionRules } from '../src/learning/misconceptions'
import { createSession, getStep, makeReport, reduceSession } from '../src/session/controller'
import type { Session } from '../src/session/controller'

function start(id = 'loops.for.basic', seed = 0, archivedCycles: Session['archivedCycles'] = [], exposed: readonly string[] = []) {
  const runId = `${id}/${seed}`
  return reduceSession({ ...createSession({ kind: 'curated', trialId: id, seed }, runId, 0, { exposed }), archivedCycles },
    { type: 'orient', runId })
}

function commit(session: Session, choiceId = getStep(session).decision.expectedChoiceId) {
  return reduceSession(session, { type: 'commit', intent: {
    runId: session.runId, revision: session.revision, variantId: session.program.config.variantId,
    decisionId: getStep(session).decision.id, source: 'accessible-control', choiceId,
  } })
}

function finish(session: Session) {
  while (session.phase === 'play' || session.phase === 'retry') session = commit(session)
  return session
}

function mistake(session: Session, tag: string, answer: number | 'correct' | null) {
  while (session.phase === 'play' && !getStep(session).decision.options.some(({ mistakeTag }) => mistakeTag === tag)) {
    session = commit(session)
  }
  expect(session.phase).toBe('play')
  const { decision } = getStep(session)
  session = commit(session, decision.options.find(({ mistakeTag }) => mistakeTag === tag)!.id)
  return reduceSession(session, { type: 'confirm', answer: answer === 'correct' ? decision.check!.correct : answer })
}

it.each(trials)('E55 supplies feedback for the choices and registered concepts in $title', (trial) => {
  for (const skill of trial.skills) expect(conceptFeedback(skill)).toMatchObject({ name: expect.any(String), definition: expect.any(String) })
  for (const mistakeTag of trial.misconceptionTags) {
    const rule = misconceptionRules.get(mistakeTag)!
    expect(rule).toBeDefined()
    expect(conceptFeedback(rule.skill, mistakeTag).focus).toBeTruthy()
  }
  for (const seed of [0, 1]) {
    const program = trial.build(trial.entry(seed))
    for (const step of program.steps) {
      for (const choice of step.decision.options.filter(({ id }) => id !== step.decision.expectedChoiceId)) {
        const feedback = explainStep(program, step, choice.id)
        expect(feedback.selected).toBe(choice.label)
        expect(feedback.correct).toBe(step.decision.options.find(({ id }) => id === step.decision.expectedChoiceId)?.label)
        expect(feedback.explanation).toBeTruthy()
        expect(feedback.line).toBe(program.code[step.decision.line - 1].trim())
        expect(feedback.preview).toHaveLength(2)
        expect(feedback.preview.every(({ value }) => value !== '' && value !== '—')).toBe(true)
      }
    }
  }
})

it('E55 explains the actual loop total, base check, tail arguments and branching destination', () => {
  const accumulator = buildProgram({ ...loops.entry, initialSum: 5, start: 2 })
  const addition = accumulator.steps.find(({ decision }) => decision.skill === 'L_ACCUM')!
  expect(explainStep(accumulator, addition, '2')).toMatchObject({
    selected: 'sum = 2', correct: 'sum = 7', line: 'sum += i;', operation: '5 + 2 → 7',
    action: 'Choosing 2 would throw away the old total of 5.',
    preview: [{ label: 'Previous sum', value: 5 }, { label: 'New sum', value: 7 }],
  })
  const linear = buildProgram(linearTrial(0, 1))
  expect(explainStep(linear, linear.steps[0], 'descend').explanation).toContain('0 <= 1 is true')
  const tail = buildProgram(tailTrial(3, 3))
  const ambiguous = explainStep(tail, tail.steps[1], 'f(2, 3)')
  expect(ambiguous).toMatchObject({ selected: 'f(2, 3)', correct: 'f(2, 6)', action: undefined })
  expect(ambiguous.explanation).toContain('acc + n = 3 + 3 = 6')
  const branch = buildProgram(branchTrial(3, 0))
  const returning = branch.steps.find(({ next }) => next.topic === 'recursion' && next.frames.length === 1
    && next.frames.at(-1)?.childResults.b !== undefined)!
  expect(explainStep(branch, returning).explanation).toContain('fib(3) made this call and gets 1 in b.')
})

it('E55–E56 distinguishes observed errors, incorrect reasoning and refuted explanations', () => {
  const tag = 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE'
  const refuted = mistake(start(), tag, 'correct')
  expect(refuted.feedback?.confirmation?.verdict).toBe('correct')
  expect(refuted.evidence.at(-1)?.kind).toBe('refuted')
  const discovery = describeDiscovery(finish(reduceSession(refuted, { type: 'retry' })))
  expect(discovery.notes.find(({ skill }) => skill === 'L_BOUND')).toMatchObject({
    status: 'Incorrect choice · Used help', hypotheses: [],
    example: expect.stringContaining('you chose “Exit loop”. The code needed “Run body”.'),
  })
  expect(discovery.next.reason).toContain('You made a mistake in Challenge 1')
  expect(discovery.next).toMatchObject({ observation: 'Mistake to review · Loop boundaries', personalised: true })
  const supported = mistake(start(), tag, 1)
  expect(supported.feedback?.confirmation?.verdict).toBe('incorrect')
  expect(supported.evidence.at(-1)?.kind).toBe('supported')
  expect(describeDiscovery(finish(reduceSession(supported, { type: 'retry' }))).next).toMatchObject({
    observation: expect.stringMatching(/^Difficulty shown in your reasoning/), personalised: true,
  })
  expect(gradeConfirmation(getStep(supported).decision, 1)).toMatchObject({ selected: 'False', expected: 'True' })
  expect(commit(supported)).toBe(supported)
  const uncertain = mistake(start('recursion.basic'), 'R_RETURN.IGNORE_CHILD', 2)
  expect(uncertain.feedback?.confirmation).toMatchObject({ verdict: 'incorrect', selected: 'Child return alone' })
  expect(uncertain.evidence.at(-1)?.kind).toBe('suspected')
  expect(explainStep(uncertain.program, getStep(uncertain), uncertain.lastAction?.choiceId).action).toMatch(/leaves out the value/)
})

it('E56 distinguishes a single suspected mistake, repeated contexts, help-only practice and a clean run', () => {
  const tag = 'R_TAIL_ARGS.KEEP_ACC'
  const single = mistake(start('recursion.tail'), tag, null)
  const first = reduceSession(single, { type: 'retry' })
  const singleResult = describeDiscovery(finish(first)).next
  expect(singleResult.reason).toContain('You made a mistake in Challenge 1')
  expect(singleResult.observation).toMatch(/^Possible difficulty/)
  const checkpoint = finish(first)
  expect(describeDiscovery({ ...checkpoint, next: { ...checkpoint.next!, repeated: true } }).next).toMatchObject({
    action: expect.stringContaining('a familiar example'), personalised: false,
  })
  const repeated = mistake(commit(first), tag, null)
  expect(describeDiscovery(finish(reduceSession(repeated, { type: 'retry' }))).next.reason).toContain('a similar mistake in different steps')
  let help = start()
  while (getStep(help).decision.skill !== 'L_ACCUM') help = commit(help)
  help = finish(reduceSession(reduceSession(help, { type: 'hint' }), { type: 'retry' }))
  const advised = describeDiscovery(help)
  expect(advised.next).toMatchObject({ observation: 'Used help · Accumulation',
    reason: 'You used help with this in Challenge 1.', personalised: true })
  expect(advised.notes.find(({ skill }) => skill === 'L_ACCUM')).toMatchObject({ status: 'Used help', example: undefined })
  const clean = describeDiscovery(finish(start()))
  expect(clean.observedDifficulty).toBe(false)
  expect(clean.next).toMatchObject({ reason: 'The review found no specific difficulty to target.',
    action: expect.stringContaining('Parallel practice'), observation: 'No mistake or use of help was recorded in this challenge.', personalised: false })
})

it('E56 explains ties, earlier evidence, rejected higher priorities and exhausted generation', () => {
  const id = 'recursion.linear.advanced'
  const tag = 'R_RETURN.ADD_INSTEAD'
  const earlier = mistake(start(id), tag, 3)
  const archived = [makeReport(finish(reduceSession(earlier, { type: 'retry' })))]
  const later = start(id, 1, archived)
  const clean = describeDiscovery(finish(later))
  expect(clean.next.reason).toContain('in earlier practice')
  expect(clean.notes.some(({ status }) => status.includes('Earlier practice'))).toBe(true)
  const withBaseError = (session: Session) => finish(reduceSession(mistake(session, 'R_BASE.AS_EQUAL_ONE', 1), { type: 'retry' }))
  const tied = withBaseError(later)
  expect(tied.next?.target?.mistakeTag).toBe('R_BASE.AS_EQUAL_ONE')
  expect(describeDiscovery(tied).next.reason).toContain('Several difficulties had similar evidence')
  const exposedBase = [1, 2, 3, 4, 5, 6].map((value) => signature(linearTrial(0, value)))
  const fallback = withBaseError(start(id, 1, archived, exposedBase))
  expect(fallback.next?.target?.mistakeTag).toBe(tag)
  expect(describeDiscovery(fallback).next.reason).toContain('considered first, was unavailable')
  const trial = getTrial(id)!
  const previous = trial.entry(1)
  const candidates = trial.candidates({ previous, seed: deriveSeed(1, 2), ordinal: 2, reason: 'parallel', seen: [], fresh: true })
  const exhaust = withBaseError(start(id, 1, [], [...exposedBase, ...candidates.map(signature)]))
  expect(exhaust.practice).toBe('unavailable')
  expect(describeDiscovery(exhaust).next).toMatchObject({ action: expect.stringContaining('still take the final assessment'),
    observation: expect.stringMatching(/^Difficulty shown in your reasoning/), personalised: false })
})

it('E57 distinguishes verification, remaining difficulty, help, untested and familiar practice', () => {
  const first = mistake(start(), 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE', 1)
  const entry = finish(reduceSession(first, { type: 'retry' }))
  const beginning = reduceSession(entry, { type: 'next-room' })
  const verified = finish(beginning)
  expect(describePractice(verified).verified).toHaveLength(1)
  expect(describePractice(verified).outcome).toContain('first try without help')
  const missed = mistake(beginning, 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE', 1)
  const assisted = finish(reduceSession(missed, { type: 'retry' }))
  expect(describePractice(assisted)).toMatchObject({
    outcome: 'You made an incorrect choice. You completed a step with help.', verified: [], remaining: [expect.any(String)],
  })
  const familiar = finish({ ...beginning, variant: { ...beginning.variant, repeated: true } })
  expect(describePractice(familiar)).toMatchObject({ repeated: true, verified: [], remaining: [expect.any(String)] })
  const earlier = mistake(start('recursion.linear.advanced'), 'R_RETURN.ADD_INSTEAD', 3)
  const linked = [makeReport(finish(reduceSession(earlier, { type: 'retry' })))]
  const base = mistake(start('recursion.linear.advanced', 1, linked), 'R_BASE.AS_EQUAL_ONE', 1)
  const short = finish(reduceSession(finish(reduceSession(base, { type: 'retry' })), { type: 'next-room' }))
  expect(describePractice(short)).toMatchObject({ verified: [expect.any(String)], untested: [expect.stringContaining('Multiplying')] })
})
