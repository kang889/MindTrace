import { expect, it } from 'vitest'
import { pilotAssessmentSignatures } from '../src/content/assessmentForms'
import type { ProductItem } from '../src/content/assessmentForms'
import { loops } from '../src/content/loops'
import { roomFor } from '../src/content/maps'
import { buildTrialRequest, defaultTrial, getTrial, reservedTrialSignatures as assessmentSignatures, trials } from '../src/engine/concepts/registry'
import { buildProgram } from '../src/engine/generate'
import { signature } from '../src/engine/signature'
import { deriveSeed } from '../src/engine/rng'
import type { LoopConfig, TrialId, TrialRequest } from '../src/engine/types'
import { generateVariant, validateRoomBindings } from '../src/engine/variants'
import { assessmentReview } from '../src/learning/assessment'
import { testsGap } from '../src/learning/diagnose'
import { summarizeLearningReport } from '../src/learning/learningReport'
import { linkedPracticeCycles } from '../src/learning/mastery'
import { createSession, getStep, makeReport, reduceSession } from '../src/session/controller'
import type { Session } from '../src/session/controller'
import { readProgress } from '../src/storage/progress'

const curated = (trialId: TrialId, seed = 0): TrialRequest => ({ kind: 'curated', trialId, seed })

it('E33–E35 resolves curated and legacy trials and rejects mismatched IDs, configs and future requests', () => {
  expect(trials.map(({ id }) => id)).toEqual([
    'loops.for.basic', 'loops.for.advanced', 'loops.while', 'loops.do_while', 'loops.nested', 'loops.control',
    'recursion.basic', 'recursion.linear.advanced', 'recursion.tail', 'recursion.branching',
    'arrays.index', 'arrays.traverse', 'arrays.modify', 'memory.address', 'memory.alias', 'memory.reference',
  ])
  expect(defaultTrial('loops').id).toBe('loops.for.basic')
  expect(defaultTrial('recursion').id).toBe('recursion.basic')
  expect(() => buildTrialRequest(curated('loops.unknown'))).toThrow()
  expect(() => buildTrialRequest(curated('loops.while', -1))).toThrow()
  expect(() => buildProgram({ ...loops.while, trialId: 'recursion.basic' })).toThrow()
  expect(() => buildProgram({ ...loops.while, trialId: 'loops.for.basic' })).toThrow()
  expect(() => buildTrialRequest({
    kind: 'question-derived', trialId: 'loops.while', seed: 0, sourceRef: 'fixture',
    sourceSpans: [{ startByte: 0, endByte: 20, startLine: 1, endLine: 2 }], fidelity: 'exact-supported', validatedConfig: loops.while,
  })).toThrow(/unavailable/)
  expect(signature({ ...loops.entry, trialId: 'label-only', seed: 1 })).toBe(signature(loops.entry))
  expect(signature(loops.while)).not.toBe(signature(loops.entry))
  expect(signature(loops.doWhile)).not.toBe(signature(loops.while))
})

const fixtures: [string, LoopConfig, number[], number, string, number[]][] = [
  ['up', { ...loops.step, trialId: 'loops.for.advanced' }, [2, 4, 6, 8], 20, 'CHECK', [2, 3, 2]],
  ['down', { ...loops.down, trialId: 'loops.for.advanced' }, [5, 3, 1], 9, 'CHECK', [2, 3, 2]],
  ['while with zero iterations', loops.whileZero, [], 0, 'CHECK', [3]],
  ['while with three iterations', loops.while, [1, 2, 3], 6, 'CHECK', [3, 4, 5]],
  ['do-while with a false initial condition', loops.doOnce, [4], 4, 'FIRST_BODY', [3, 4, 5, 6]],
  ['do-while with three iterations', loops.doWhile, [1, 2, 3], 6, 'FIRST_BODY', [3, 4, 5, 6]],
]

it.each(fixtures)('E36–E38 traces %s with the executed source lines', (_name, config, values, total, first, lines) => {
  const program = buildProgram(config)
  if (config.kind === 'for') expect(program.code[1]).toMatch(/^for \(int i = \d+; i (?:<=|>=) \d+; i (?:\+=|-=) \d+\) \{$/)
  expect(program.steps[0].state.phase).toBe(first)
  expect(program.steps.slice(0, lines.length).map(({ decision }) => decision.line)).toEqual(lines)
  expect(program.steps.flatMap(({ state }) => state.topic === 'loops' && state.phase === 'BODY' ? [state.i] : [])).toEqual(values)
  expect(program.result).toBe(total)
  expect(program.steps.at(-1)?.next.phase).toBe('DONE')
  expect(validateRoomBindings(program)).toBe(true)
  expect(roomFor(program.config.topic).blocked).toBe(roomFor('loops').blocked)
})

const scenarios = [
  ['loops.for.advanced', 0, 'L_UPDATE', 'L_UPDATE.ASSUME_UNIT'],
  ['loops.for.advanced', 1, 'L_UPDATE', 'L_UPDATE.WRONG_DIRECTION'],
  ['loops.while', 1, 'L_WHILE_CHECK', 'L_WHILE.BODY_BEFORE_CHECK'],
  ['loops.while', 0, 'L_UPDATE', 'L_WHILE.SKIP_UPDATE'],
  ['loops.do_while', 1, 'L_DO_FLOW', 'L_DO.SKIP_FIRST_BODY'],
  ['loops.do_while', 0, 'L_UPDATE', 'L_DO.CHECK_BEFORE_UPDATE'],
  ['loops.do_while', 0, 'L_DO_FLOW', 'L_DO.PREMATURE_EXIT'],
] as const

function commit(session: Session, choiceId = getStep(session).decision.expectedChoiceId) {
  return reduceSession(session, { type: 'commit', intent: {
    runId: session.runId, variantId: session.program.config.variantId, revision: session.revision, source: 'accessible-control',
    decisionId: getStep(session).decision.id, choiceId,
  } })
}

function finish(session: Session) {
  while (session.phase === 'play' || session.phase === 'retry') session = commit(session)
  return session
}

it.each(scenarios)('E39–E40 adapts %s seed %i to %s / %s across 200 seeds', (id, entrySeed, skill, mistakeTag) => {
  const trial = getTrial(id)!
  const config = trial.entry(entrySeed)
  const gap = { skill, mistakeTag }
  const seen = [signature(config)]
  for (let seed = 0; seed < 200; seed++) {
    const plan = generateVariant({ previous: config, ordinal: 2, reason: 'repair', target: gap, seen, seed, fresh: true })
    expect(plan?.config.trialId).toBe(id)
    expect(seen).not.toContain(signature(plan!.config))
    expect(assessmentSignatures.has(signature(plan!.config))).toBe(false)
    expect(trial.opportunities(plan!, gap).length).toBeGreaterThan(0)
  }
  let session = reduceSession(createSession(curated(id, entrySeed), 'trial-run'), { type: 'orient', runId: 'trial-run' })
  while (session.phase === 'play' && !testsGap(getStep(session), gap)) session = commit(session)
  expect(session.phase).toBe('play')
  const { decision } = getStep(session)
  const wrong = decision.options.find((option) => option.mistakeTag === mistakeTag)!
  session = commit(session, wrong.id)
  const confirm = mistakeTag === 'L_UPDATE.WRONG_DIRECTION' ? 2 : decision.check!.correct === 0 ? 1 : 0
  session = reduceSession(session, { type: 'confirm', answer: confirm })
  expect(session.evidence.at(-1)?.kind).toBe('supported')
  const entry = finish(reduceSession(session, { type: 'retry' }))
  expect(entry.next?.target?.mistakeTag).toBe(mistakeTag)
  const startPractice = reduceSession(entry, { type: 'next-room' })
  let assisted = startPractice
  while (assisted.phase === 'play' && !testsGap(getStep(assisted), gap)) assisted = commit(assisted)
  assisted = finish(reduceSession(reduceSession(assisted, { type: 'hint' }), { type: 'retry' }))
  expect(assisted.evidence.some((item) => item.kind === 'repair_pass' && item.mistakeTag === mistakeTag)).toBe(false)
  const practice = finish(startPractice)
  expect(practice.evidence.some((item) => item.kind === 'repair_pass' && item.mistakeTag === mistakeTag)).toBe(true)
  expect(practice.assessment).toBeUndefined()
  const replay = reduceSession(practice, { type: 'practise-again', fromRunId: practice.runId, runId: 'replay' })
  expect(replay.trialId).toBe(id)
  expect(replay.archivedCycles[0].trialId).toBe(id)
  expect(practice.rooms.map((room) => room.signature)).not.toContain(signature(replay.program.config))
  const assessment = reduceSession(practice, { type: 'start-transfer' })
  expect(assessment.assessment?.items).toHaveLength(3)
  expect(assessment.assessment?.items[0].primary).toBe(skill)
  expect(assessmentReview(trial.world, assessment.assessment!)).toEqual([])
  expect(assessment.assessment?.items.every(({ id: item }) => trial.assessmentItemIds.includes(item))).toBe(true)
}, 30_000)

it.each(trials)('E39 handles exhausted fresh practice for $title and keeps assessment available', (trial) => {
  const previous = trial.entry(0)
  const exposed = trial.candidates({ previous, seed: deriveSeed(0, 2), ordinal: 2, reason: 'parallel', seen: [], fresh: true })
    .map(signature).filter((item) => !assessmentSignatures.has(item))
  const session = createSession(curated(trial.id), 'exhausted', 0, { exposed })
  const entry = finish(reduceSession(session, { type: 'orient', runId: session.runId }))
  expect(entry.practice).toBe('unavailable')
  expect(entry.next).toBeUndefined()
  expect(entry.rooms).toHaveLength(1)
  const assessment = reduceSession(entry, { type: 'start-transfer' })
  expect(assessment.assessment?.items).toHaveLength(3)
})

function expectedAnswer({ code, primary, prompt }: ProductItem) {
  const source = code.join('\n')
  if (source.includes('for (')) {
    expect(code[1]).toMatch(/^for \(int i = \d+; i (?:<=|>=|<|>) \d+; (?:i (?:\+=|-=) \d+|\+\+i|i--)\) \{$/)
  }
  const sum = Number(/int sum = (\d+)/.exec(source)![1])
  const start = Number(/int i = (\d+)/.exec(source)![1])
  const [, comparator, limit] = /i (<=|>=|<|>) (-?\d+)/.exec(source)!
  const bound = Number(limit)
  const range = /i (\+=|-=) (\d+)/.exec(source)
  const step = range ? Number(range[2]) * (range[1] === '+=' ? 1 : -1) : /(?:i--|--i)/.test(source) ? -1 : 1
  const condition = (i: number) => comparator === '<=' ? i <= bound : comparator === '>=' ? i >= bound : comparator === '<' ? i < bound : i > bound
  const values: number[] = []
  let i = start
  if (source.includes('do {')) {
    do { values.push(i); i += step } while (condition(i) && values.length < 6)
  } else {
    for (; condition(i) && values.length < 6; i += step) values.push(i)
  }
  expect(values.length).toBeLessThanOrEqual(5)
  if (primary === 'L_BOUND') return String(values.at(-1))
  if (primary === 'L_STOP') return String(i)
  if (primary === 'L_ACCUM') return String(values.reduce((total, current) => total + current, sum))
  if (primary === 'L_UPDATE') return prompt.includes('Which operation') ? 'Update i' : String(start + step)
  return prompt.includes('How many') ? String(values.length) : condition(start + step) ? 'Run another body' : 'Exit the loop'
}

it('E40 verifies every new assessment answer and its canonical reservation independently', () => {
  const identities = new Set(pilotAssessmentSignatures)
  for (const id of ['loops.for.advanced', 'loops.while', 'loops.do_while']) {
    const trial = getTrial(id)!
    const seeds = id === 'loops.for.advanced' ? [0, 1, 3] : [0, 1]
    const banks = seeds.map((seed) => trial.assessment(trial.entry(seed)))
    for (const item of new Set(banks.flat())) {
      expect(identities.has(item.signature)).toBe(false)
      identities.add(item.signature)
      expect(assessmentSignatures.has(item.signature)).toBe(true)
      expect(new Set(item.answers).size).toBe(3)
      expect(item.answers[item.correct]).toBe(expectedAnswer(item))
    }
    for (const bank of banks) for (const skill of trial.skills) expect(bank.filter(({ primary }) => primary === skill)).toHaveLength(3)
  }
})

it.each(trials.filter(({ world, id }) => world === 'arrays' || world === 'memory' || id === 'loops.nested' || id === 'loops.control'))(
  'E69 replays a fresh cycle in $title',
  (trial) => {
    let session = createSession(curated(trial.id), 'original')
    session = finish(reduceSession(session, { type: 'orient', runId: session.runId }))
    session = finish(reduceSession(session, { type: 'next-room' }))
    const replay = reduceSession(session, { type: 'practise-again', fromRunId: session.runId, runId: 'replay' })
    expect(replay.runId).toBe('replay')
    expect(replay.trialId).toBe(trial.id)
    expect(replay.archivedCycles[0]).toMatchObject({ trialId: trial.id, runId: 'original' })
    expect(session.rooms.map((room) => room.signature)).not.toContain(signature(replay.program.config))
    expect(assessmentSignatures.has(signature(replay.program.config))).toBe(false)
  },
)

it('E35 migrates world-only records and excludes a different trial even if a run ID is linked', () => {
  const { trialId: _, trialVersion: __, ...legacy } = makeReport(createSession('loops', 'old'))
  expect([_, __]).toEqual(['loops.for.basic', 1])
  const other = makeReport(createSession(curated('loops.while'), 'other'))
  const current = { ...makeReport(createSession(curated('loops.do_while'), 'new')), previousRunId: other.runId }
  const records = readProgress({ getItem: () => JSON.stringify({ schemaVersion: 1, reports: [legacy, other, current] }),
    setItem() {}, removeItem() {} }).data.reports
  expect(records[0]).toMatchObject({ runId: 'old', trialId: 'loops.for.basic', trialVersion: 1, policyVersion: legacy.policyVersion })
  expect(linkedPracticeCycles(current, records)).toEqual([])
  expect(summarizeLearningReport(current, [other]).concepts.map(({ skill }) => skill)).toContain('L_DO_FLOW')
  expect(summarizeLearningReport(current, [other]).concepts.map(({ skill }) => skill)).not.toContain('L_WHILE_CHECK')
})
