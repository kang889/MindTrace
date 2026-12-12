import { describe, expect, it } from 'vitest'
import { loops } from '../src/content/loops'
import { recursion } from '../src/content/recursion'
import { roomFor } from '../src/content/maps'
import { buildProgram } from '../src/engine/generate'
import { canWalk, distance, key, reachable } from '../src/game/world/grid'
import type { Topic } from '../src/engine/types'

describe('bounded C++ execution', () => {
  it.each([
    [loops.entry, [1, 2, 3], 6], [loops.boundary, [2, 3, 4], 9], [loops.exclusive, [1, 2, 3], 6],
    [loops.step, [2, 4, 6, 8], 20], [loops.down, [5, 3, 1], 9],
    [loops.accumulation, [1, 2, 3], 10], [loops.zero, [], 0],
  ])('traces $templateId', (config, iterations, sum) => {
    const program = buildProgram(config)
    const body = program.steps.flatMap(({ state }) => state.topic === 'loops' && state.phase === 'BODY' ? [state.i] : [])
    expect(body).toEqual(iterations)
    expect(program.result).toBe(sum)
    expect(program.steps.at(-1)?.decision.expectedChoiceId).toBe('exit')
  })

  it.each([
    [recursion.entry, [3, 2, 1, 0], [0, 1, 3, 6]], [recursion.similar, [4, 3, 2, 1, 0], [0, 1, 3, 6, 10]],
    [recursion.baseOne, [3, 2, 1], [1, 3, 6]], [recursion.product, [4, 3, 2, 1], [1, 2, 6, 24]],
    [recursion.returnTwo, [3, 2, 1, 0], [2, 3, 5, 8]], [recursion.baseOnly, [0], [0]],
  ])('traces $templateId', (config, calls, returns) => {
    const program = buildProgram(config)
    const enter = program.steps.flatMap(({ state }) => state.topic === 'recursion' && state.phase === 'ENTER' ? [state.frames.at(-1)?.args.n] : [])
    const tokens = program.steps.flatMap(({ state, decision }) =>
      state.topic === 'recursion' && (state.phase === 'BASE' || state.phase === 'COMBINE') ? [Number(decision.expectedChoiceId)] : [])
    expect(enter).toEqual(calls)
    expect(tokens).toEqual(returns)
    expect(program.result).toBe(returns.at(-1))
    expect(program.steps.at(-1)?.next).toMatchObject({ phase: 'DONE', frames: [] })
  })

  it('keeps a return token on the originating frame until its immediate caller is selected', () => {
    const program = buildProgram(recursion.entry)
    const baseStep = program.steps.find(({ state }) => state.phase === 'BASE')
    expect(baseStep?.next).toMatchObject({ phase: 'RECEIVER', token: 0, frames: [
      { args: { n: 3 } }, { args: { n: 2 } }, { args: { n: 1 } }, { args: { n: 0 } },
    ] })
    const receiver = program.steps.find(({ state }) => state.phase === 'RECEIVER')
    expect(receiver?.decision.expectedChoiceId).toBe('f-1')
    expect(receiver?.next).toMatchObject({ phase: 'COMBINE', frames: [{ args: { n: 3 } }, { args: { n: 2 } }, { args: { n: 1 }, childResults: { child: 0 } }] })
  })

  it('rejects ranges, invalid configurations and unbounded traces', () => {
    expect(() => buildProgram({ ...loops.entry, step: 0 })).toThrow()
    expect(() => buildProgram({ ...loops.entry, step: -1 })).toThrow()
    expect(() => buildProgram({ ...loops.entry, bound: 8 })).toThrow()
    expect(() => buildProgram({ ...loops.entry, start: NaN })).toThrow()
    expect(() => buildProgram({ ...loops.entry, seed: -1 })).toThrow()
    expect(() => buildProgram({ ...recursion.entry, n: 5 })).toThrow()
    expect(() => buildProgram({ ...recursion.entry, n: 0, base: 1 })).toThrow()
    expect(() => buildProgram({ ...recursion.entry, combine: 'multiply' })).toThrow()
  })
})

describe('room bindings', () => {
  it.each<Topic>(['loops', 'recursion'])('has distinct, reachable and deterministic props for %s', (topic) => {
    const config = topic === 'loops' ? loops.entry : recursion.entry
    const program = buildProgram(config)
    expect(program).toEqual(buildProgram(config))
    for (const { decision } of program.steps) {
      expect(decision.options.filter((choice) => choice.id === decision.expectedChoiceId)).toHaveLength(1)
      expect(new Set(decision.options.map((choice) => choice.payload)).size).toBe(decision.options.length)
      expect(decision.line).toBeGreaterThanOrEqual(1)
      expect(decision.line).toBeLessThanOrEqual(program.code.length)
    }
    for (const options of [undefined, ...program.steps.map(({ decision }) => decision.options)]) {
      const { spawn, blocked, objects } = roomFor(topic, options)
      expect(canWalk(spawn, blocked, objects)).toBe(true)
      expect(new Set(objects.map(key)).size).toBe(objects.length)
      const floor = reachable(spawn, blocked, objects)
      for (const object of objects) {
        expect(blocked.has(key(object))).toBe(false)
        expect(floor.some((position) => distance(position, object) === 1)).toBe(true)
      }
    }
  })
})
