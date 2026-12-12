import { expect, it } from 'vitest'
import { branchTrial, linearTrial, tailTrial } from '../src/content/recursiveTrials'
import { getTrial, reservedTrialSignatures, trials } from '../src/engine/concepts/registry'
import { buildProgram } from '../src/engine/generate'
import { signature } from '../src/engine/signature'
import type { Program, Skill } from '../src/engine/types'
import { generateVariant, validateRoomBindings } from '../src/engine/variants'
import { assessmentReview } from '../src/learning/assessment'
import { rankGaps, testsGap } from '../src/learning/diagnose'
import { misconceptionRules } from '../src/learning/misconceptions'
import { repairPreview } from '../src/learning/repairs'
import { createSession, getStep, learnerEvidence, makeReport, reduceSession } from '../src/session/controller'
import type { Session } from '../src/session/controller'
import { readProgress } from '../src/storage/progress'

const cases = [
  ['recursion.linear.advanced', 1, 'R_BASE', 'R_BASE.AS_EQUAL_ONE', 1],
  ['recursion.linear.advanced', 0, 'R_RETURN', 'R_RETURN.ADD_INSTEAD', 3],
  ['recursion.tail', 0, 'R_TAIL_ARGS', 'R_TAIL_ARGS.KEEP_ACC', 1],
  ['recursion.tail', 0, 'R_TAIL_ARGS', 'R_TAIL_ARGS.REPLACE_ACC', 2],
  ['recursion.tail', 0, 'R_TAIL_RETURN', 'R_TAIL_RETURN.ADD_AGAIN', 1],
  ['recursion.branching', 0, 'R_BRANCH_ORDER', 'R_BRANCH_ORDER.SECOND_EARLY', 1],
  ['recursion.branching', 0, 'R_BRANCH_ORDER', 'R_BRANCH_ORDER.SKIP_SECOND', 1],
  ['recursion.branching', 0, 'R_BRANCH_RESULT', 'R_BRANCH_RESULT.DROP_FIRST', 1],
  ['recursion.branching', 0, 'R_BRANCH_RESULT', 'R_BRANCH_RESULT.OVERWRITE_FIRST', 2],
  ['recursion.branching', 0, 'R_BRANCH_FRAME', 'R_BRANCH_FRAME.REUSE_CALL', 1],
] as const satisfies readonly (readonly [string, number, Skill, string, number])[]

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

function verifyTrace(program: Program, invocationLimit: number) {
  expect(validateRoomBindings(program)).toBe(true)
  expect(program.steps.length).toBeLessThanOrEqual(60)
  const visited = new Set<string>()
  for (const { state, next, decision } of program.steps) {
    if (state.topic !== 'recursion' || next.topic !== 'recursion') throw new Error('Expected recursion')
    expect(state.frames.length).toBeLessThanOrEqual(5)
    expect(state.frames.at(-1)?.line).toBe(decision.line)
    expect(decision.options.length).toBeGreaterThan(1)
    expect(decision.options.length).toBeLessThanOrEqual(3)
    if (state.phase === 'ENTER') {
      const child = state.frames.at(-1)!
      expect(visited.has(child.invocationId)).toBe(false)
      visited.add(child.invocationId)
      expect(child.parentId).toBe(state.frames.at(-2)?.invocationId ?? null)
    }
    for (const [index, frame] of state.frames.entries()) {
      const child = state.frames[index + 1]
      if (child) expect(frame.pending).toMatchObject({ childId: child.invocationId })
      const carried = next.frames.find(({ invocationId }) => invocationId === frame.invocationId)
      if (carried) expect(carried.args).toBe(frame.args)
      expect(Object.values(frame.childResults).every(Number.isSafeInteger)).toBe(true)
    }
  }
  expect(visited.size).toBeLessThanOrEqual(invocationLimit)
  expect(program.steps.at(-1)?.next).toMatchObject({ topic: 'recursion', phase: 'DONE', frames: [], token: program.result })
}

it('E46–E49 preserves immutable callers and separate slots for repeated child arguments', () => {
  const config = branchTrial(4, 0)
  const program = buildProgram(config)
  expect(program).toEqual(buildProgram(config))
  expect(program.result).toBe(3)
  verifyTrace(program, 9)
  const firstReturn = program.steps.find(({ next }) => next.topic === 'recursion' && next.phase === 'CALL'
    && next.frames.length === 1 && next.frames[0].childResults.a !== undefined)!
  expect(firstReturn.state).toMatchObject({ frames: [{ pending: { destination: 'a', resumeAt: 'CALL', line: 4 }, childResults: {} }, {}] })
  expect(firstReturn.next).toMatchObject({ frames: [{ childResults: { a: 2 }, line: 4 }] })
  const combine = program.steps.at(-1)!
  expect(combine.state).toMatchObject({ frames: [{ childResults: { a: 2, b: 1 }, line: 5 }] })
  expect(firstReturn.next).toMatchObject({ frames: [{ childResults: { a: 2 } }] })
  expect(firstReturn.next.topic === 'recursion' && firstReturn.next.frames[0].childResults.b).toBeUndefined()

  const tail = buildProgram(tailTrial(3, 0))
  verifyTrace(tail, 5)
  expect(tail.steps[1].next).toMatchObject({ frames: [
    { args: { n: 3, acc: 0 }, pending: { destination: 'child', resumeAt: 'COMBINE' } }, { args: { n: 2, acc: 3 } },
  ] })
  expect(tail.steps.filter(({ state }) => state.phase === 'COMBINE').map(({ next }) => next.topic === 'recursion' && next.token))
    .toEqual([6, 6, 6])
})

it('E50 keeps overlapping or coincident wrong actions uncertain', () => {
  const ambiguous = buildProgram(tailTrial(3, 3)).steps.find(({ decision }) => decision.skill === 'R_TAIL_ARGS')!
  expect(ambiguous.decision.options.find(({ id }) => id === 'f(2, 3)')?.mistakeTag).toBeUndefined()
  const branch = buildProgram(branchTrial(3, 0))
  const root = branch.steps.at(-1)!
  expect(testsGap(root, { skill: 'R_BRANCH_RESULT', mistakeTag: 'R_BRANCH_RESULT.OVERWRITE_FIRST' })).toBe(false)
  expect(branch.steps.filter(({ decision }) => decision.skill === 'R_BRANCH_FRAME')).toHaveLength(1)
})

it.each(cases)('E50–E51 %s confirms, corrects and verifies %s / %s / %s', (id, seed, skill, mistakeTag, answer) => {
  const trial = getTrial(id)!
  const gap = { skill, mistakeTag }
  const created = createSession({ kind: 'curated', trialId: id, seed }, `run-${mistakeTag}`)
  let session = reduceSession(created, { type: 'orient', runId: created.runId })
  while (session.phase === 'play' && !testsGap(getStep(session), gap)) session = commit(session)
  expect(session.phase).toBe('play')
  const step = getStep(session)
  session = commit(session, step.decision.options.find((option) => option.mistakeTag === mistakeTag)!.id)
  expect(session.phase).toBe('confirm')
  expect(commit(session)).toBe(session)
  const refuted = reduceSession(session, { type: 'confirm', answer: step.decision.check!.correct })
  expect(refuted.evidence.at(-1)).toMatchObject({ kind: 'refuted', mistakeTag })
  expect(refuted.feedback?.confirmation?.verdict).toBe('correct')
  session = reduceSession(session, { type: 'confirm', answer })
  expect(session.evidence.at(-1)).toMatchObject({ kind: 'supported', mistakeTag })
  expect(session.feedback?.confirmation?.verdict).toBe('incorrect')
  expect(repairPreview(getStep(session))).toHaveLength(2)
  expect(commit(session)).toBe(session)
  const discovery = finish(reduceSession(session, { type: 'retry' }))
  expect(discovery.history.some(({ correct, assisted, attempt }) => correct && assisted && attempt === 2)).toBe(true)
  expect(discovery.next?.target?.mistakeTag).toBe(mistakeTag)
  const practiceStart = reduceSession(discovery, { type: 'next-room' })
  const practice = finish(practiceStart)
  expect(practice.evidence.some((evidence) => evidence.kind === 'repair_pass' && evidence.mistakeTag === mistakeTag)).toBe(true)
  let helped = practiceStart
  while (!testsGap(getStep(helped), gap)) helped = commit(helped)
  helped = finish(reduceSession(reduceSession(helped, { type: 'hint' }), { type: 'retry' }))
  expect(rankGaps('recursion', learnerEvidence(helped), trial.skills)).toContainEqual(expect.objectContaining(gap))
  expect(helped.evidence.some((evidence) => evidence.kind === 'repair_pass' && evidence.mistakeTag === mistakeTag)).toBe(false)

  const entry = reduceSession(practice, { type: 'practise-again', fromRunId: practice.runId, runId: 'replay' })
  expect(entry.archivedCycles).toHaveLength(1)
  expect(learnerEvidence(entry).some((record) => record.mistakeTag === mistakeTag)).toBe(true)
  const replay = finish(reduceSession(entry, { type: 'orient', runId: entry.runId }))
  const second = finish(reduceSession(replay, { type: 'next-room' }))
  const rooms = [...practice.rooms, ...second.rooms]
  expect(rooms).toHaveLength(4)
  const gameplay = new Set(rooms.map((room) => room.signature))
  expect(gameplay.size).toBe(4)
  let assessment = reduceSession(second, { type: 'start-transfer' })
  expect(assessment.assessment?.items[0]).toMatchObject({ primary: skill, tags: expect.arrayContaining([mistakeTag]) })
  expect(assessmentReview('recursion', assessment.assessment!)).toEqual([])
  for (const item of assessment.assessment!.items) {
    expect(trial.assessmentItemIds).toContain(item.id)
    expect(gameplay.has(item.signature)).toBe(false)
    assessment = reduceSession(assessment, { type: 'submit-transfer', itemId: item.id, choice: item.correct })
  }
  const stored = readProgress({ getItem: () => JSON.stringify({ schemaVersion: 1, reports: [makeReport(assessment), ...entry.archivedCycles] }),
    setItem() {}, removeItem() {} })
  expect(stored.status).toBe('ok')
  expect(stored.data.reports).toHaveLength(2)
  expect(stored.data.reports[0]).toMatchObject({ trialId: id, previousRunId: practice.runId, completed: true })
})

it.each(trials.filter(({ id }) => cases.some(([trialId]) => trialId === id)))(
  'E52 sweeps 200 seeds and reserved signatures for $title', (trial) => {
    const scenarios = cases.filter(([id]) => id === trial.id)
    const bank = trial.assessment(trial.entry(0))
    for (const skill of trial.skills) expect(bank.filter(({ primary }) => primary === skill)).toHaveLength(3)
    for (const item of bank) {
      expect(reservedTrialSignatures.has(item.signature)).toBe(true)
      expect(new Set(item.answers).size).toBe(item.answers.length)
      expect(item.tags.every((tag) => misconceptionRules.get(tag)?.skill === item.primary)).toBe(true)
    }
    for (let seed = 0; seed < 200; seed++) {
      const [, entrySeed, skill, mistakeTag] = scenarios[seed % scenarios.length]
      const previous = trial.entry(entrySeed)
      const seen = [signature(previous)]
      const initial = trial.build(trial.entry(seed))
      verifyTrace(initial, trial.id === 'recursion.branching' ? 9 : 5)
      const target = { skill, mistakeTag }
      const planned = generateVariant({ previous, seed, ordinal: 2, reason: 'repair', seen, target, fresh: true })!
      expect(planned.config.trialId).toBe(trial.id)
      expect(seen).not.toContain(signature(planned.config))
      expect(reservedTrialSignatures.has(signature(planned.config))).toBe(false)
      expect(trial.opportunities(planned, target).length).toBeGreaterThan(0)
      verifyTrace(planned, trial.id === 'recursion.branching' ? 9 : 5)
    }
  }, 30_000)

it('E52 rejects configurations outside the bounded registered forms', () => {
  expect(() => buildProgram({ ...linearTrial(4, 1), n: 6 })).toThrow()
  expect(() => buildProgram({ ...linearTrial(4, 1), baseValue: Number.MAX_SAFE_INTEGER })).toThrow()
  expect(() => buildProgram({ ...tailTrial(3, 2), n: -1 })).toThrow()
  expect(() => buildProgram({ ...tailTrial(3, 2), acc: 30 })).toThrow()
  expect(() => buildProgram(branchTrial(5, 0))).toThrow()
  expect(() => buildProgram(branchTrial(4, -1))).toThrow()
  expect(() => buildProgram({ ...tailTrial(3, 2), trialId: 'recursion.basic' })).toThrow()
  expect(signature({ ...linearTrial(3, 2), base: 0, predicate: undefined, combine: 'add' })).toBe('recursion/3/0/2/add')
})

it('E51 excludes evidence from other recursion trials and withholds transfer credit for familiar items', () => {
  const source = createSession({ kind: 'curated', trialId: 'recursion.linear.advanced', seed: 1 }, 'linear')
  let playback = reduceSession(source, { type: 'orient', runId: source.runId })
  playback = commit(playback, 'descend')
  playback = finish(reduceSession(reduceSession(playback, { type: 'confirm', answer: 1 }), { type: 'retry' }))
  const other = makeReport(playback)
  expect(other.evidence.some(({ skill, kind }) => skill === 'R_BASE' && kind === 'supported')).toBe(true)

  const trial = getTrial('recursion.tail')!
  const assessmentExposed = trial.assessmentSignatures
  const tail = createSession({ kind: 'curated', trialId: trial.id, seed: 0 }, 'tail', 0, { assessmentExposed })
  const session = { ...tail, archivedCycles: [other] }
  expect(learnerEvidence(session)).toEqual([])
  const discovery = finish(reduceSession(session, { type: 'orient', runId: session.runId }))
  expect(discovery.next?.reason).toBe('parallel')
  const practice = finish(reduceSession(discovery, { type: 'next-room' }))
  let assessment = reduceSession(practice, { type: 'start-transfer' })
  expect(assessment.assessment?.items.every(({ fresh }) => !fresh)).toBe(true)
  for (const item of assessment.assessment!.items) {
    assessment = reduceSession(assessment, { type: 'submit-transfer', itemId: item.id, choice: item.correct })
  }
  expect(assessment.evidence.some(({ source }) => source === 'transfer')).toBe(false)
})
