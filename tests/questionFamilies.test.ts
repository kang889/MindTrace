import { expect, it } from 'vitest'
import { pilotAssessmentSignatures } from '../src/content/assessmentForms'
import { memoryLessons, memoryTrial } from '../src/engine/concepts/memoryTrials'
import { traceAssessment } from '../src/engine/concepts/traceAssessment'
import { buildMemory } from '../src/engine/memory'
import { getTrial, reservedTrialSignatures, trials } from '../src/engine/concepts/registry'
import { exposureFamily } from '../src/engine/concepts/questionFamilies'
import { signature } from '../src/engine/signature'
import { traceChoices } from '../src/engine/trace'
import { generateVariant, validateRoomBindings } from '../src/engine/variants'
import { activeQuestion, assessmentReview, selectAssessment, submitAnswer } from '../src/learning/assessment'
import { confirmation, confirmationCheck, firstError, testsGap } from '../src/learning/diagnose'
import { createSession, getStep, makeReport, reduceSession } from '../src/session/controller'
import type { Session } from '../src/session/controller'
import { readProgress } from '../src/storage/progress'

const refined = trials.filter(({ questionFamilies }) => questionFamilies.length)
const run = (trialId: string, exposed: string[] = []) =>
  createSession({ kind: 'curated', trialId, seed: 410 }, 'family-run', 0, { exposed })

it('E72 retains the sixteen trial IDs and old config, signature and transfer exclusions', () => {
  expect(trials).toHaveLength(16)
  expect(refined).toHaveLength(6)
  const trial = getTrial('arrays.index')!
  const config = trial.entry(0)
  expect(signature(config)).toBe('arrays/index/5/6/4/0/-1')
  expect(trial.build(config).code[1]).toBe('int result = arr[0];')
  expect(trial.assessmentItemIds).toContain('MT-A-INDEX-A_INDEX-0')
  expect(reservedTrialSignatures.has('arrays/index/46/47/45/0/-1')).toBe(true)
  expect(() => trial.build({ ...config, shape: 'reverse' })).toThrow()
  expect(() => trial.build({ ...config, shape: 'mirror-and-read' } as never)).toThrow()
  expect(() => trial.build({ ...config, values: [1, 1, 2] } as never)).toThrow()
  expect(() => getTrial('loops.for.basic')!.build({ ...getTrial('loops.for.basic')!.entry(0), shape: 'reverse' })).toThrow()
})

it.each(refined)('E73 $id generates distinct bounded programs across 32 seeds', (trial) => {
  const fingerprints = new Set<string>()
  for (const family of trial.questionFamilies) {
    const signatures = new Set<string>()
    const programs = Array.from({ length: 32 }, (_, seed) => trial.build(family.generate(seed)))
    fingerprints.add(programs[4].code.join('\n'))
    for (const [seed, program] of programs.entries()) {
      const identity = signature(program.config)
      const label = `${family.id} seed ${seed}`
      expect(trial.build(family.generate(seed)), label).toEqual(program)
      expect(exposureFamily(identity), label).toBe(family.id)
      expect(validateRoomBindings(program), label).toBe(true)
      expect(reservedTrialSignatures.has(identity), label).toBe(false)
      expect(program.steps.every(({ decision }) => decision.options.length >= 2 && decision.options.length <= 3
        && family.skills.includes(decision.skill)), label).toBe(true)
      expect(signatures.has(identity), label).toBe(false)
      signatures.add(identity)
    }
  }
  expect(fingerprints.size).toBe(3)
  const previous = trial.entry(0)
  const candidates = trial.candidates({ previous, seed: 10, ordinal: 2, reason: 'parallel', seen: [] })
  expect(candidates).toHaveLength(32)
  expect(trial.questionFamilies.map(({ id }) => candidates.filter((candidate) => trial.structuralFamily(candidate) === id).length))
    .toEqual([11, 11, 10])
})

it.each(refined)('E74 $id avoids used structures on returning entry and keeps a bounded fallback', (trial) => {
  const first = run(trial.id)
  expect(trial.structuralFamily(first.program.config)).toBe(`${trial.id}/base`)
  const old = signature(first.program.config)
  const next = run(trial.id, [old])
  expect(trial.structuralFamily(next.program.config)).not.toBe(`${trial.id}/base`)
  const shaped = trial.questionFamilies.filter(({ entry }) => !entry)
  const blocked = shaped.flatMap(({ generate }) => Array.from({ length: 32 }, (_, i) => signature(generate(i))))
  const same = run(trial.id, [old, ...blocked])
  expect(trial.structuralFamily(same.program.config)).toBe(`${trial.id}/base`)
  expect(signature(same.program.config)).not.toBe(old)
  const all = trial.questionFamilies.flatMap(({ generate }) => Array.from({ length: 32 }, (_, i) => signature(generate(i))))
  expect(run(trial.id, all).variant.repeated).toBe(true)
})

it('E74 the stale-read target outranks novelty and cannot fall back to an unrelated family as repair', () => {
  const trial = getTrial('arrays.modify')!
  const family = trial.questionFamilies.find(({ shape }) => shape === 'dependent-write')!
  const previous = family.generate(0)
  const target = { skill: 'A_WRITE' as const, mistakeTag: 'A_WRITE.STALE_READ' }
  const request = { previous, seed: 2, ordinal: 2, reason: 'repair' as const, target, seen: [signature(previous)], fresh: true }
  const practice = generateVariant(request)!
  expect(trial.structuralFamily(practice.config)).toBe(family.id)
  expect(practice.steps.some((step) => testsGap(step, target))).toBe(true)
  const seen = trial.candidates(request).filter((config) => config.shape === family.shape).map(signature)
  expect(generateVariant({ ...request, seen })).toBeUndefined()
  expect(generateVariant({ ...request, seen, target: undefined, reason: 'parallel' })?.config.shape).not.toBe(family.shape)
})

it.each(refined)('E75 $id has independently graded transfer structures and tests each rule', (trial) => {
  const entry = trial.entry(0)
  const bank = trial.assessment(entry)
  expect(bank).toHaveLength(trial.skills.length * 3)
  for (const skill of trial.skills) {
    const items = bank.filter(({ primary }) => primary === skill)
    expect(new Set(items.map(({ questionFamily }) => questionFamily)).size).toBe(2)
    expect(new Set(items.map(({ signature }) => signature)).size).toBe(3)
  }
  for (const item of bank) {
    expect(item.contentVersion).toBe(3)
    expect(item.questionFamily).toBe(exposureFamily(item.signature))
    expect(new Set(item.answers).size).toBe(3)
    expect(item.mistakes[item.correct]).toBeUndefined()
    expect(pilotAssessmentSignatures.has(item.signature)).toBe(false)
    expect(reservedTrialSignatures.has(item.signature)).toBe(true)
  }
  for (const mistakeTag of trial.misconceptionTags) {
    const item = bank.find(({ tags }) => tags.includes(mistakeTag))!
    expect(item, mistakeTag).toBeDefined()
    const target = { skill: item.primary, mistakeTag }
    const manifest = selectAssessment(trial.world, 42, [], target, [], [signature(entry)], bank)
    expect(manifest.items[0].tags).toContain(mistakeTag)
    expect(new Set(manifest.items.map(({ questionFamily }) => questionFamily)).size).toBeGreaterThan(1)
    expect(manifest.items).toHaveLength(3)
    expect(activeQuestion(manifest)).not.toHaveProperty('correct')
    expect(assessmentReview(trial.world, manifest)).toEqual([])
    const graded = manifest.items.reduce((assessment, current) => submitAnswer(trial.world, assessment, current.id, current.correct), manifest)
    expect(assessmentReview(trial.world, graded).every(({ correct }) => correct)).toBe(true)
  }
})

it('E76 colliding rules remain generic and a shuffled contextual check grades all four responses', () => {
  expect(traceChoices(1, [[1, 'true'], [3, 'first'], ['3', 'second'], [4, 'third']]))
    .toMatchObject([{ label: '1', mistakeTag: undefined }, { label: '3', mistakeTag: undefined }, { label: '4', mistakeTag: 'third' }])
  const trial = getTrial('arrays.modify')!
  const family = trial.questionFamilies.find(({ shape }) => shape === 'dependent-write')!
  const keys = new Set<number>()
  for (let seed = 0; seed < 12; seed++) {
    const program = trial.build(family.generate(seed))
    const step = program.steps[1]
    const wrong = step.decision.options.find(({ mistakeTag }) => mistakeTag === 'A_WRITE.STALE_READ')!
    const error = firstError('run', 'v', step, wrong, program.code[step.decision.line - 1])
    expect(error.kind).toBe('suspected')
    const check = confirmationCheck(step, error.mistakeTag)!
    keys.add(check.correct)
    expect(check.prompt).not.toBe(step.decision.prompt)
    expect(check.options).not.toContain(wrong.label)
    expect(confirmation(step, error, check.outcomes!.indexOf('supported'))).toMatchObject({ kind: 'supported', unassisted: false })
    expect(confirmation(step, error, check.outcomes!.indexOf('refuted'))).toMatchObject({ kind: 'refuted', unassisted: false })
    expect(confirmation(step, error, check.outcomes!.indexOf('inconclusive'))).toBeUndefined()
    expect(confirmation(step, error, null)).toBeUndefined()
  }
  expect(keys.size).toBe(3)
})

it('E75 saves a frozen v3 assessment and reads an original v2 item without regrading', () => {
  let session = run('memory.address')
  session = reduceSession(session, { type: 'orient', runId: session.runId })
  const complete = (input: Session) => {
    while (input.phase === 'play') {
      const { decision } = getStep(input)
      input = reduceSession(input, { type: 'commit', intent: { runId: input.runId, variantId: input.program.config.variantId,
        decisionId: decision.id, revision: input.revision, choiceId: decision.expectedChoiceId, source: 'accessible-control' } })
    }
    return input
  }
  session = complete(session)
  session = complete(reduceSession(session, { type: 'next-room' }))
  const report = makeReport(reduceSession(session, { type: 'start-transfer' }))
  const current = report.assessment
  if (!current || !('items' in current)) throw new Error('Expected the frozen transfer manifest')
  const first = current.items[0]
  const lesson = memoryLessons[0]
  const oldBank = traceAssessment(lesson.skills, (seed) => memoryTrial(lesson, seed, true), (config) => buildMemory(config, true))
  const oldManifest = selectAssessment('memory', 3, [], undefined, [], [], oldBank)
  const old = { ...report, runId: 'old', evidence: [], assessment: { ...oldManifest, answers: oldManifest.items.map(({ correct }) => correct) } }
  const result = readProgress({ getItem: () => JSON.stringify({ schemaVersion: 1, reports: [report, old] }), setItem() {}, removeItem() {} })
  expect(result.data.reports).toHaveLength(2)
  expect(result.data.reports[0].assessment).toHaveProperty('items.0', first)
  expect(assessmentReview('memory', result.data.reports[1].assessment!)[0]).toMatchObject({ correct: true, answer: oldManifest.items[0].answers[oldManifest.items[0].correct] })
})
