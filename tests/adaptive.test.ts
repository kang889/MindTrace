import { describe, expect, it, vi } from 'vitest'
import { assessmentSignatures } from '../src/content/assessmentForms'
import { loops } from '../src/content/loops'
import { recursion } from '../src/content/recursion'
import { buildProgram } from '../src/engine/generate'
import { signature } from '../src/engine/signature'
import type { LegacyTopic } from '../src/content/assessmentForms'
import type { LevelConfig, Topic } from '../src/engine/types'
import { generateVariant, validateRoomBindings } from '../src/engine/variants'
import * as planner from '../src/learning/adaptive'
import { activeQuestion, assessmentReview, selectAssessment } from '../src/learning/assessment'
import { cumulativeEvidence, gapKey, rankGaps, testsGap } from '../src/learning/diagnose'
import type { Gap } from '../src/learning/diagnose'
import { createSession, getStep, learnerEvidence, makeReport, reduceSession } from '../src/session/controller'
import type { Intent, Session } from '../src/session/controller'

function command(session: Session, choiceId = getStep(session).decision.expectedChoiceId) {
  const intent: Intent = {
    runId: session.runId, revision: session.revision, variantId: session.program.config.variantId,
    decisionId: getStep(session).decision.id, choiceId, source: 'accessible-control',
  }
  return { type: 'commit' as const, intent }
}
const accept = (session: Session) => reduceSession(session, command(session))
const begin = (topic: Topic) => reduceSession(createSession(topic, 'test', 1234), { type: 'orient', runId: 'test' })
const variants = [
  ['loops', 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE', 1, 'L_BOUND'],
  ['loops', 'L_ACCUM.OVERWRITE', 1, 'L_ACCUM'],
  ['recursion', 'R_BASE.MISSED', 0, 'R_BASE'],
  ['recursion', 'R_RETURN.IGNORE_CHILD', 1, 'R_RETURN'],
] as const

function finish(session: Session) {
  while (session.phase === 'play' || session.phase === 'retry') session = accept(session)
  return session
}

function atOpportunity(session: Session, gap: Gap) {
  while (session.phase === 'play' && !testsGap(getStep(session), gap)) session = accept(session)
  expect(session.phase).toBe('play')
  return session
}

function makeMistake(session: Session, gap: Gap, response: number | null) {
  session = atOpportunity(session, gap)
  const step = getStep(session)
  const wrong = step.decision.options.find((option) => option.mistakeTag === gap.mistakeTag && option.id !== step.decision.expectedChoiceId)
  if (!wrong) throw new Error('The required distractor is missing')
  session = reduceSession(session, command(session, wrong.id))
  expect(getStep(session)).toBe(step)
  session = reduceSession(session, { type: 'confirm', answer: response })
  return accept(reduceSession(session, { type: 'retry' }))
}

function missEach(session: Session, gaps: readonly Gap[]) {
  const waiting = [...gaps]
  while (session.phase === 'play') {
    const step = getStep(session)
    const index = waiting.findIndex((gap) => testsGap(step, gap))
    if (index === -1) session = accept(session)
    else {
      const [gap] = waiting.splice(index, 1)
      const wanted = gap.mistakeTag === 'R_RETURN.IGNORE_CHILD' ? 1 : undefined
      session = makeMistake(session, gap, wanted ?? (step.decision.check?.correct === 0 ? 1 : 0))
    }
  }
  expect(waiting).toEqual([])
  return session
}

const multiple = {
  loops: [
    { skill: 'L_BOUND', mistakeTag: 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE' },
    { skill: 'L_ACCUM', mistakeTag: 'L_ACCUM.OVERWRITE' },
  ],
  recursion: [
    { skill: 'R_BASE', mistakeTag: 'R_BASE.MISSED' },
    { skill: 'R_RETURN', mistakeTag: 'R_RETURN.IGNORE_CHILD' },
  ],
} as const satisfies Record<LegacyTopic, readonly Gap[]>

it.each<LegacyTopic>(['loops', 'recursion'])('E25–E27: verifies incidental %s gaps and only reopens on contradictory evidence', (topic) => {
  const gaps = multiple[topic]
  const discovery = missEach(begin(topic), gaps)
  expect(rankGaps(topic, learnerEvidence(discovery)).map(gapKey)).toEqual(gaps.map(gapKey))
  const practice = reduceSession(discovery, { type: 'next-room' })
  const familiar = finish({ ...practice, variant: { ...practice.variant, repeated: true } })
  expect(rankGaps(topic, learnerEvidence(familiar)).map(gapKey)).toEqual(gaps.map(gapKey))
  const checkpoint = finish(practice)
  expect(checkpoint.evidence.filter(({ kind }) => kind === 'repair_pass').map(gapKey)).toEqual(gaps.map(gapKey))
  const replay = reduceSession(checkpoint, { type: 'practise-again', fromRunId: checkpoint.runId, runId: 'cycle-two' })
  expect(replay.archivedCycles).toHaveLength(1)
  const archived = replay.archivedCycles[0]
  const combined = cumulativeEvidence(topic, [archived, archived], replay.runId, [])
  expect(combined).toHaveLength(archived.evidence.length)
  expect(new Set(combined.map(({ evidenceId }) => evidenceId)).size).toBe(combined.length)
  expect(rankGaps(topic, combined)).toEqual([])
  const playing = reduceSession(replay, { type: 'orient', runId: replay.runId })
  const clean = finish(playing)
  expect(clean.next?.reason).toBe('parallel')
  const reopened = missEach(playing, [gaps[1]])
  expect(reopened.next?.target?.mistakeTag).toBe(gaps[1].mistakeTag)
  expect(rankGaps(topic, learnerEvidence(reopened)).map(gapKey)).toEqual([gapKey(gaps[1])])
})

it.each<LegacyTopic>(['loops', 'recursion'])('E25–E26: clean %s replay keeps earlier gaps when opportunities are missing', (topic) => {
  const discovery = missEach(begin(topic), multiple[topic])
  const practice = reduceSession(discovery, { type: 'next-room' })
  let session = practice
  while (session.phase === 'play') {
    if (multiple[topic].some((gap) => testsGap(getStep(session), gap))) {
      session = reduceSession(reduceSession(session, { type: 'hint' }), { type: 'retry' })
    }
    session = accept(session)
  }
  expect(session.evidence.some(({ kind }) => kind === 'repair_pass')).toBe(false)
  const program = buildProgram(topic === 'loops'
    ? { ...loops.exclusive, start: 2, bound: 5 } : { ...recursion.entry, n: 1, baseValue: 1 })
  const replay = reduceSession({ ...session, replay: { program, seed: 7, exposed: session.rooms.map((room) => room.signature) } },
    { type: 'practise-again', fromRunId: session.runId, runId: 'limited-replay' })
  const checkpoint = finish(reduceSession(replay, { type: 'orient', runId: replay.runId }))
  const remaining = rankGaps(topic, learnerEvidence(checkpoint))
  const missing = topic === 'loops' ? multiple.loops[0] : multiple.recursion[1]
  expect(remaining.map(gapKey)).toContain(gapKey(missing))
  expect(checkpoint.evidence.some((item) => item.kind === 'repair_pass' && gapKey(item) === gapKey(missing))).toBe(false)
  if (topic === 'recursion') expect(checkpoint.next?.target?.mistakeTag).toBe(missing.mistakeTag)
  else expect(checkpoint.events.find(({ kind }) => kind === 'practice_planned')?.payload.rejected).toEqual(
    expect.arrayContaining([expect.objectContaining({ target: gapKey(missing), reason: 'no_fresh_valid_variant' })]))
})

describe('the two-challenge policy', () => {
  it.each<Topic>(['loops', 'recursion'])('E19: gives a clean %s entry one fresh parallel variant and then transfer', (topic) => {
    const entry = finish(begin(topic))
    expect(entry.next?.reason).toBe('parallel')
    expect(entry.next?.program.config.difficulty).toBe(entry.program.config.difficulty)
    const practice = reduceSession(entry, { type: 'next-room' })
    expect(reduceSession(practice, { type: 'next-room' })).toBe(practice)
    expect(signature(practice.program.config)).not.toBe(signature(entry.program.config))
    const checkpoint = finish(practice)
    expect(checkpoint.phase).toBe('complete')
    expect(checkpoint.assessment).toBeUndefined()
    expect(checkpoint.rooms).toHaveLength(2)
    expect(reduceSession(checkpoint, { type: 'next-room' })).toBe(checkpoint)
    expect(reduceSession(entry, { type: 'start-transfer' })).toBe(entry)
    const transfer = reduceSession(checkpoint, { type: 'start-transfer' })
    expect(transfer.phase).toBe('transfer')
    expect(transfer.events.filter(({ kind }) => kind === 'variant_started')).toHaveLength(2)
  })

  it.each(variants)('E20: %s targets %s and certifies only independent verification', (topic, mistakeTag, response, skill) => {
    const gap = { skill, mistakeTag }
    const entry = finish(makeMistake(begin(topic), gap, response))
    expect(entry.next).toMatchObject({ reason: 'repair', target: { skill, mistakeTag } })
    expect(entry.rooms[0].assistedSteps).toBe(1)
    expect(entry.evidence.some(({ kind }) => kind === 'repair_pass')).toBe(false)
    const practice = reduceSession(entry, { type: 'next-room' })
    const opportunities = practice.program.steps.filter((step) => testsGap(step, gap))
    expect(opportunities.length).toBeGreaterThan(0)
    const checkpoint = finish(practice)
    expect(checkpoint.evidence.filter(({ kind }) => kind === 'repair_pass')).toHaveLength(1)
    expect(checkpoint.rooms[1].opportunities).toEqual(opportunities.map(({ decision }) => ({
      decisionId: decision.id, independentlyCorrect: true,
    })))
  })

  it('E20: the two loop and two recursion targets have distinct semantic content for the same seed', () => {
    for (const topic of ['loops', 'recursion'] as const) {
      const outputs = variants.filter(([world]) => world === topic).map(([, mistakeTag, , skill]) => {
        const previous = topic === 'loops' ? loops.entry : recursion.entry
        return generateVariant({ previous, target: { mistakeTag, skill }, seed: 4, seen: [signature(previous)], ordinal: 2, reason: 'repair' })
      })
      expect(outputs.every(Boolean)).toBe(true)
      expect(signature(outputs[0]!.config)).not.toBe(signature(outputs[1]!.config))
    }
  })

  it('E21: refutes specific evidence, leaves skips suspected, and treats requested hints as assistance', () => {
    const gap = { skill: 'L_BOUND', mistakeTag: 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE' } as const
    const refuted = finish(makeMistake(begin('loops'), gap, 0))
    expect(refuted.next).toMatchObject({ reason: 'skill_practice', target: { skill: 'L_BOUND' } })
    expect(refuted.next?.target?.mistakeTag).toBeUndefined()
    expect(refuted.evidence.some(({ kind }) => kind === 'refuted')).toBe(true)
    const skipped = finish(makeMistake(begin('loops'), gap, null))
    expect(skipped.next?.target?.confidence).toBe('suspected')
    const hinted = reduceSession(begin('recursion'), { type: 'hint' })
    const afterHint = accept(reduceSession(hinted, { type: 'retry' }))
    expect(afterHint.history[0]).toMatchObject({ attempt: 1, correct: true, assisted: true })
    expect(finish(afterHint).next?.reason).toBe('skill_practice')
  })

  it('E21: coincident recursion distractors produce broad practice and never a specific claim', () => {
    let session = begin('recursion')
    while (getStep(session).decision.expectedChoiceId !== '6' || getStep(session).state.phase !== 'COMBINE') session = accept(session)
    const generic = getStep(session).decision.options.find((option) => !option.mistakeTag && option.id !== getStep(session).decision.expectedChoiceId)
    if (!generic) throw new Error('Expected a non-diagnostic distractor')
    session = reduceSession(session, command(session, generic.id))
    expect(session.feedback?.evidence).toMatchObject({ kind: 'generic_error' })
    expect(session.feedback?.evidence?.mistakeTag).toBeUndefined()
    session = reduceSession(session, { type: 'confirm', answer: null })
    const entry = finish(reduceSession(session, { type: 'retry' }))
    expect(entry.next?.reason).toBe('skill_practice')
    expect(makeReport(entry).patterns.every((pattern) => !pattern.mistakeTag)).toBe(true)
  })

  it.each<Topic>(['loops', 'recursion'])('E22: mixed %s practice and repeated assisted attempts do not clear the gap', (topic) => {
    const gap: Gap = topic === 'loops' ? { skill: 'L_ACCUM', mistakeTag: 'L_ACCUM.OVERWRITE' }
      : { skill: 'R_BASE', mistakeTag: 'R_BASE.MISSED' }
    let source = atOpportunity(begin(topic), gap)
    const check = getStep(source).decision.check!
    source = makeMistake(source, gap, check.correct === 0 ? 1 : 0)
    const entry = finish(source)
    let practice = reduceSession(entry, { type: 'next-room' })
    practice = accept(atOpportunity(practice, gap))
    practice = atOpportunity(practice, gap)
    const wrong = getStep(practice).decision.options.find(({ mistakeTag }) => mistakeTag === gap.mistakeTag)!
    practice = reduceSession(practice, command(practice, wrong.id))
    practice = reduceSession(practice, { type: 'confirm', answer: null })
    for (let retry = 0; retry < 2; retry++) {
      practice = reduceSession(practice, { type: 'retry' })
      practice = reduceSession(practice, command(practice, wrong.id))
    }
    practice = reduceSession(practice, { type: 'guide' })
    const checkpoint = finish(practice)
    expect(checkpoint.phase).toBe('complete')
    expect(checkpoint.rooms).toHaveLength(2)
    expect(checkpoint.evidence.some(({ kind }) => kind === 'repair_pass')).toBe(false)
    expect(rankGaps(topic, checkpoint.evidence)[0]).toMatchObject({ mistakeTag: gap.mistakeTag })
    expect(checkpoint.events.filter(({ kind }) => kind === 'guided_step')).toHaveLength(1)
  })

  it('E22: revealing any target opportunity prevents repair credit', () => {
    const gap = { skill: 'L_ACCUM', mistakeTag: 'L_ACCUM.OVERWRITE' } as const
    const entry = finish(makeMistake(begin('loops'), gap, 1))
    let practice = atOpportunity(reduceSession(entry, { type: 'next-room' }), gap)
    practice = reduceSession(practice, { type: 'hint' })
    const checkpoint = finish(reduceSession(practice, { type: 'retry' }))
    expect(checkpoint.phase).toBe('complete')
    expect(checkpoint.evidence.some(({ kind }) => kind === 'repair_pass')).toBe(false)
    expect(checkpoint.rooms[1].opportunities?.some(({ independentlyCorrect }) => !independentlyCorrect)).toBe(true)
  })

  it('E23: exhausts candidate and fallback signatures, records unavailability once and allows transfer', () => {
    const start = begin('loops')
    const available = finish(start)
    const used = Array.from({ length: 11 }, (_, index) => signature({ ...loops.entry, start: index, bound: index + 2 }))
    const unavailable = planner.planPractice({ seed: start.seed, rooms: available.rooms, evidence: [], seen: used })
    expect(unavailable).toMatchObject({ kind: 'unavailable' })
    const stub = vi.spyOn(planner, 'planPractice').mockReturnValue(unavailable)
    try {
      let running = start
      while (running.index < running.program.steps.length - 1) running = accept(running)
      const finalChoice = command(running)
      const failed = reduceSession(running, finalChoice)
      expect(reduceSession(failed, finalChoice)).toBe(failed)
      expect(failed.events.filter(({ kind }) => kind === 'practice_unavailable')).toHaveLength(1)
      expect(failed.next).toBeUndefined()
      const transfer = reduceSession(failed, { type: 'start-transfer' })
      expect(transfer.phase).toBe('transfer')
      expect(transfer.rooms).toHaveLength(1)
    } finally { stub.mockRestore() }
  })

  it.each<Topic>(['loops', 'recursion'])('restarts %s only from the practice checkpoint and preserves the closed cycle', (topic) => {
    const entry = finish(begin(topic))
    const replay = { type: 'practise-again' as const, fromRunId: entry.runId, runId: 'replay' }
    expect(reduceSession(entry, replay)).toBe(entry)
    const checkpoint = finish(reduceSession(entry, { type: 'next-room' }))
    const next = reduceSession(checkpoint, replay)
    expect(next).toMatchObject({ runId: 'replay', phase: 'orient', rooms: [], evidence: [], history: [] })
    expect(reduceSession(next, replay)).toBe(next)
    expect(next.archivedCycles[0]).toMatchObject({ runId: entry.runId, practice: 'completed', completed: false, evidence: checkpoint.evidence })
    expect(next.archivedCycles[0].assessment).toBeUndefined()
    expect(checkpoint.rooms.map(({ signature: identity }) => identity)).not.toContain(signature(next.program.config))
    const replayEntry = finish(reduceSession(next, { type: 'orient', runId: next.runId }))
    expect(replayEntry.next?.reason).toBe('parallel')
    expect(replayEntry.next?.repeated).toBe(false)
  })

  it('offers assessment when the checkpoint has no new replay traces', () => {
    const exposed = Array.from({ length: 11 }, (_, start) => start).filter((start) => start !== 2)
      .map((start) => signature({ ...loops.entry, start, bound: start + 2 }))
    const start = createSession('loops', 'test', 1, { exposed })
    const discovery = finish(reduceSession(start, { type: 'orient', runId: start.runId }))
    const checkpoint = finish(reduceSession(discovery, { type: 'next-room' }))
    expect(checkpoint.practice).toBe('completed')
    expect(checkpoint.replay).toBeUndefined()
    expect(reduceSession(checkpoint, { type: 'start-transfer' }).phase).toBe('transfer')
  })
})

describe('generator families', () => {
  it('rejects a replay discovery trace when the recursion return mistakes have identical answers', () => {
    const seen = [2, 3].flatMap((n) => [0, 1, 2, 3].filter((baseValue) => n !== 2 || baseValue !== 1)
      .map((baseValue) => signature({ ...recursion.entry, n, baseValue })))
    seen.push(signature(recursion.similar))
    expect(generateVariant({ previous: recursion.entry, seed: 4, seen, ordinal: 1, reason: 'initial', fresh: true })).toBeUndefined()
  })

  const cases: [LevelConfig, Gap?][] = [
    [loops.entry], [recursion.entry],
    [loops.entry, { skill: 'L_BOUND', mistakeTag: 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE' }],
    [loops.entry, { skill: 'L_ACCUM', mistakeTag: 'L_ACCUM.OVERWRITE' }],
    [loops.entry, { skill: 'L_STOP', mistakeTag: 'L_STOP.BODY_AFTER_FALSE' }],
    [loops.entry, { skill: 'L_UPDATE', mistakeTag: 'L_UPDATE.UNCHANGED' }],
    [loops.step, { skill: 'L_UPDATE', mistakeTag: 'L_UPDATE.ASSUME_UNIT' }],
    [loops.exclusive, { skill: 'L_BOUND', mistakeTag: 'L_BOUND.EXCLUSIVE_AS_INCLUSIVE' }],
    [recursion.entry, { skill: 'R_BASE', mistakeTag: 'R_BASE.MISSED' }],
    [recursion.entry, { skill: 'R_CALL', mistakeTag: 'R_CALL.UNCHANGED_ARG' }],
    [recursion.entry, { skill: 'R_CALL', mistakeTag: 'R_CALL.INCREASED_ARG' }],
    [recursion.entry, { skill: 'R_RETURN', mistakeTag: 'R_RETURN.IGNORE_CHILD' }],
    [recursion.entry, { skill: 'R_RETURN', mistakeTag: 'R_RETURN.IGNORE_LOCAL' }],
    [recursion.entry, { skill: 'R_LIFO', mistakeTag: 'R_LIFO.SKIP_CALLER' }],
  ]
  it.each(cases)('checks 200 reproducible seeds for %j %j', (previous, target) => {
    const original = signature(previous)
    for (let seed = 0; seed < 200; seed++) {
      const request = { previous, target, seed: Math.imul(seed, 0x9e3779b9) >>> 0, ordinal: 2,
        seen: [original], fresh: true, reason: target ? 'repair' as const : 'parallel' as const }
      const program = generateVariant(request)
      if (!program) throw new Error(`No valid generation at seed ${seed} for ${target?.mistakeTag ?? previous.topic}`)
      const identity = signature(program.config)
      expect(identity).not.toBe(original)
      expect(assessmentSignatures.has(identity)).toBe(false)
      expect(program.config.difficulty).toBe(previous.difficulty)
      expect(validateRoomBindings(program)).toBe(true)
      expect(target ? program.steps.some((step) => testsGap(step, target)) : true).toBe(true)
      expect(generateVariant(request)).toEqual(program)
    }
  }, 30_000)
})

it.each<Topic>(['loops', 'recursion'])('keeps %s transfer held out and withholds review until three distinct submissions', (topic) => {
  const entry = finish(begin(topic))
  const checkpoint = finish(reduceSession(entry, { type: 'next-room' }))
  let session = reduceSession(checkpoint, { type: 'start-transfer' })
  const items = session.assessment!.items
  expect(new Set(items.map(({ primary }) => primary)).size).toBe(3)
  for (const [index, item] of items.entries()) {
    const shown = activeQuestion(session.assessment!)
    expect(shown).not.toHaveProperty('correct')
    expect(shown).not.toHaveProperty('explanation')
    expect(assessmentReview(topic, session.assessment!)).toEqual([])
    expect(shown?.choices.map(({ id }) => id)).toEqual(item.order)
    const submit = { type: 'submit-transfer' as const, itemId: item.id, choice: index === 0 ? 1 : item.correct }
    session = reduceSession(session, submit)
    expect(reduceSession(session, submit)).toBe(session)
  }
  expect(session.phase).toBe('results')
  const report = makeReport(session)
  expect(report.skills.find(({ skill }) => skill === items[0].primary)?.status).toBe('needs_practice')
  expect(report.skills.find(({ skill }) => skill === items[0].secondary)?.status).not.toBe('transfer_demonstrated')
  expect(assessmentReview(topic, session.assessment!).filter(({ correct }) => correct)).toHaveLength(2)
  const seen = items.map(({ signature }) => signature)
  expect(selectAssessment(topic, session.seed, [], undefined, seen).items.every(({ fresh }) => fresh)).toBe(true)
})
