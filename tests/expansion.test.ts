import { describe, expect, it } from 'vitest'
import { buildTrialRequest, reservedTrialSignatures, trials } from '../src/engine/concepts/registry'
import { expandedLoopLessons, expandedLoopTrial } from '../src/engine/concepts/expandedLoopTrials'
import { memoryLessons, memoryTrial } from '../src/engine/concepts/memoryTrials'
import { arrayLessons, arrayTrial } from '../src/engine/concepts/arrayTrials'
import { buildProgram } from '../src/engine/generate'
import { signature } from '../src/engine/signature'
import { generateVariant, validateRoomBindings } from '../src/engine/variants'
import { confirmation, confirmationCheck, firstError } from '../src/learning/diagnose'
import { selectAssessment } from '../src/learning/assessment'
import { explainStep } from '../src/learning/feedback'
import { roomFor } from '../src/content/maps'
import { canWalk, columns, distance, point, reachable, rows } from '../src/game/world/grid'

it.each(['arrays', 'memory'] as const)('E70 %s sanctuary keeps all interaction positions reachable', (world) => {
  const choice = (id: string) => ({ id, label: id, payload: id, prop: 'chest' as const })
  const choices = ['first', 'second', 'third'].map(choice)
  const entry = roomFor(world)
  expect(canWalk(point(4, 9), entry.blocked, entry.objects)).toBe(true)

  for (const options of [undefined, choices.slice(0, 1), choices.slice(0, 2), choices]) {
    const { spawn, blocked, objects } = roomFor(world, options)
    const floor = reachable(spawn, blocked, objects)
    expect(canWalk(spawn, blocked, objects)).toBe(true)
    expect(floor).toHaveLength((columns - 2) * (rows - 2) - blocked.size - objects.length)
    for (const object of objects) {
      expect(canWalk(object, blocked, [])).toBe(true)
      expect(floor.some((tile) => distance(tile, object) === 1)).toBe(true)
    }
  }
})

describe('E67–E69 array learning traces', () => {
  it('reads, checks without accessing invalid indices, accumulates and swaps exact cells', () => {
    const [index, traverse, modify] = arrayLessons
    const reading = buildProgram({ ...arrayTrial(index, 0), values: [4, 7, 2, 9], index: 1, other: 0, probe: 4 })
    expect(reading.result).toBe(7)
    expect(reading.steps.at(-1)?.decision.expectedChoiceId).toBe('Invalid index')
    expect(reading.steps.at(-1)?.next).toMatchObject({ values: [4, 7, 2, 9], result: 7 })
    const traversal = buildProgram({ ...arrayTrial(traverse, 0), values: [4, 7, 2], value: 0 })
    expect(traversal.steps.filter(({ decision }) => decision.skill === 'A_ACCUM').map(({ next }) => next)).toMatchObject(
      [{ sum: 4 }, { sum: 11 }, { sum: 13 }],)
    const swapping = buildProgram({ ...arrayTrial(modify, 0), values: [4, 7, 2], index: 0, other: 2, value: 5 })
    expect(swapping.steps.map(({ next }) => next)).toMatchObject([
      { values: [5, 7, 2] }, { temporary: 5 }, { values: [2, 7, 2] }, { values: [2, 7, 5] },
    ])
    expect(() => buildProgram({ ...arrayTrial(index, 0), index: 3 })).toThrow()
  })
})

it('E10/E68 preserves the separate bindings, shared cells and parameter lifetimes', () => {
  const [, alias, reference] = memoryLessons
  const pointers = buildProgram({ ...memoryTrial(alias, 0), cells: { a: 4, b: 9 }, target: 'a', delta: 2 })
  expect(pointers.steps.map(({ next }) => next)).toMatchObject([
    { bindings: { p: 'a' } }, { bindings: { p: 'a', q: 'a' } }, { bindings: { p: 'b', q: 'a' } },
    { cells: { a: 6, b: 9 } }, { cells: { a: 6, b: 9 }, result: 9 },
  ])
  const refs = buildProgram({ ...memoryTrial(reference, 0), cells: { a: 3, b: 7 }, target: 'a', write: 9 })
  expect(refs.steps.map(({ next }) => next)).toMatchObject([
    { bindings: { r: 'a' } }, { bindings: { r: 'a' }, cells: { a: 7, b: 7 } },
    { local: { kind: 'value', value: 7 } }, { cells: { a: 7, b: 7 }, local: { kind: 'value', value: 9 } },
    { local: undefined }, { local: { kind: 'reference', target: 'a' } },
    { cells: { a: 10, b: 7 } }, { local: undefined, cells: { a: 10, b: 7 } },
  ])
  expect(() => buildProgram({ ...memoryTrial(alias, 0), target: 'c' } as never)).toThrow()
})

it('E41/E68 resets j, counts zero and nonzero rows, and updates only after continue', () => {
  const [nested, control] = expandedLoopLessons
  const nestedConfig = expandedLoopTrial(nested, 0)
  expect(nestedConfig.kind).toBe('nested')
  if (nestedConfig.kind !== 'nested') throw new Error('Expected the nested trial fixture')
  const grid = buildProgram({ ...nestedConfig, outerStart: 0, outerCount: 2, innerCount: 3 })
  expect(grid.result).toBe(6)
  expect(grid.steps.filter(({ decision }) => decision.skill === 'L_NESTED_RESET').map(({ next }) => next)).toMatchObject([
    { i: 0, detail: { j: 0 } }, { i: 1, detail: { j: 0 } },
  ])
  expect(buildProgram({ ...nestedConfig, innerCount: 0 }).result).toBe(0)
  const base = { ...expandedLoopTrial(control, 0), kind: 'control' as const, start: 0, count: 5, trigger: 2 }
  const skipped = buildProgram({ ...base, action: 'continue' })
  expect(skipped.result).toBe(8)
  expect(skipped.steps.find(({ decision }) => decision.skill === 'L_CONTROL_UPDATE' && decision.prompt.includes('i = 2'))?.next)
    .toMatchObject({ i: 3, sum: 1 })
  const exited = buildProgram({ ...base, action: 'break' })
  expect(exited.result).toBe(1)
  expect(exited.steps.at(-1)?.next).toMatchObject({ i: 2, sum: 1, phase: 'DONE' })
  expect(buildProgram({ ...base, action: 'break', trigger: 0 }).result).toBe(0)
  expect(buildProgram({ ...base, action: 'continue', trigger: 4 }).result).toBe(6)
  expect(buildProgram({ ...base, action: 'break', trigger: 5 }).result).toBe(10)
})

it('E69 selects different practice traces for confusing break with continue and vice versa', () => {
  const control = expandedLoopLessons[1]
  const entry = expandedLoopTrial(control, 0)
  if (entry.kind !== 'control') throw new Error('Expected the loop control fixture')
  const traces = (['break', 'continue'] as const).map((action) => {
    const program = buildProgram({ ...entry, action, start: 0, count: 5, trigger: 2 })
    const step = program.steps.find(({ decision }) => decision.skill === 'L_CONTROL_FLOW'
      && decision.options.some(({ mistakeTag }) => mistakeTag))!
    const choice = step.decision.options.find(({ mistakeTag }) => mistakeTag)!
    const gap = firstError('control', program.config.variantId, step, choice, program.code[step.decision.line - 1])
    expect(confirmation(step, gap, 1)?.kind).toBe('supported')
    const prior = signature(program.config)
    const practice = generateVariant({ previous: program.config, seed: 91, ordinal: 2, reason: 'repair',
      target: gap, seen: [prior], fresh: true })
    expect(practice?.config).toMatchObject({ kind: 'control', action })
    expect(signature(practice!.config)).not.toBe(prior)
    return signature(practice!.config)
  })
  expect(new Set(traces).size).toBe(2)
})

describe('E69 registered expansion integration', () => {
  for (const trial of trials.filter(({ id }) => !/^(loops\.(for\.|while|do_while)|recursion\.)/.test(id))) {
    it(`${trial.id} has reachable choices, targeted fresh practice and held-out assessment`, () => {
      const id = trial.id
      const direct = buildTrialRequest({ kind: 'curated', trialId: id, seed: 4 })
      const imported = buildTrialRequest({
        kind: 'question-derived', trialId: id, fidelity: 'concept-practice', seed: 4, sourceRef: 'q', questId: 'q', stageId: 's',
        sourceSpans: [{ startByte: 0, endByte: 10, startLine: 1, endLine: 1 }],
      })
      expect(imported).toEqual(direct)
      expect(validateRoomBindings(direct)).toBe(true)
      const candidates = trial.candidates({ previous: direct.config, seed: 0, ordinal: 2, reason: 'repair', seen: [] })
        .map((config) => trial.build(config))
      const seen = [signature(direct.config)]
      expect(reservedTrialSignatures.has(seen[0])).toBe(false)
      for (const tag of trial.misconceptionTags) {
        const example = [direct, ...candidates].find((program) => program.steps.some(({ decision }) => decision.options.some(({ mistakeTag }) => mistakeTag === tag)))
        const step = example?.steps.find(({ decision }) => decision.options.some(({ mistakeTag }) => mistakeTag === tag))
        expect(step, tag).toBeDefined()
        if (!step || !example) continue
        const choice = step.decision.options.find(({ mistakeTag }) => mistakeTag === tag)!
        const error = firstError('test', example.config.variantId, step, choice, example.code[step.decision.line - 1])
        expect(error.kind).toBe('suspected')
        expect(explainStep(example, step, choice.id).explanation).toBeTruthy()
        const check = confirmationCheck(step, tag)
        const supported = confirmation(step, error, check?.outcomes?.indexOf('supported') ?? 1)!
        expect(supported?.kind).toBe('supported')
        const prior = example.config
        const variant = generateVariant({ previous: prior, seed: 91, ordinal: 2, reason: 'repair', target: error, seen: [...seen, signature(example.config)], fresh: true })
        expect(variant).toBeDefined()
        expect(signature(variant!.config)).not.toBe(signature(example.config))
        expect(trial.opportunities(variant!, error).length).toBeGreaterThan(0)
        const bank = trial.assessment(direct.config)
        const assessment = selectAssessment(trial.world, 22, [error, supported], error, [], [...seen, signature(variant!.config)], bank)
        expect(assessment.items).toHaveLength(3)
        expect(assessment.items.every(({ fresh, signature }) => fresh && reservedTrialSignatures.has(signature))).toBe(true)
        expect(assessment.items[0].tags).toContain(tag)
      }
    })
  }
})
