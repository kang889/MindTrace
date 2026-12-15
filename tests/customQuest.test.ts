import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { Language, Parser } from 'web-tree-sitter'
import { executeCustomSource } from '../src/quests/customExecute'
import { validCustomTrace } from '../src/quests/customTrace'
import type { Snapshot, CustomTrace } from '../src/quests/customTrace'
import { customQuestRoom } from '../src/content/maps'
import { distance, key, reachable } from '../src/game/world/grid'
import { createCustomSession, customChoices, reduceCustomSession } from '../src/quests/customSession'
import { chooseCustomPractice, customSourceOverlap, customSummary, validCustomSummary } from '../src/quests/customLearning'
import { createCustomPracticeSession, getStep, makeReport, reduceSession } from '../src/session/controller'

let language: Language
const mixed = [
  'int a[3] = {2, 5, 8};',
  'int sum = 0;',
  'for (int i = 0; i < 3; i++) {',
  '  if (a[i] > 4) sum += a[i];',
  '}',
  'int j = 0;',
  'while (j < 2) { a[j] += sum; ++j; }',
  'if (sum < 0) a[0] = 0; else a[2] -= 1;',
].join('\n')
const memory = [
  'int down(int n, int& total) {',
  '  int local = n * 2;',
  '  if (n == 0) return total;',
  '  total += local;',
  '  int child = down(n - 1, total);',
  '  int result = child + local;',
  '  return result;',
  '}',
  'int main() {',
  '  int a = 3, b = 7;',
  '  int* p = &a;',
  '  int* q = p;',
  '  p = &b;',
  '  *q = 6;',
  '  *p = 9;',
  '  int result = down(2, a);',
  '  return result;',
  '}',
].join('\n')
const combined = [
  'int grow(int v, int& dst) {',
  '  ++v;',
  '  dst += v;',
  '  return v;',
  '}',
  'int main() {',
  '  int a[2]={3,8}; int total=0; int* p=&total; int start=4;',
  '  for(int i=0;i<2;++i) {',
  '    if(a[i]>5) {',
  '      int value=grow(start,total);',
  '      a[i]+=value;',
  '      *p+=a[i];',
  '    }',
  '  }',
  '  return total+start;',
  '}',
].join('\n')

beforeAll(async () => {
  await Parser.init()
  language = await Language.load('node_modules/tree-sitter-cpp/tree-sitter-cpp.wasm')
})

function trace(source: string) {
  const parser = new Parser()
  parser.setLanguage(language)
  const tree = parser.parse(source)!
  try {
    if (tree.rootNode.hasError) throw new Error('Syntax error')
    const result = executeCustomSource(tree.rootNode)
    expect(validCustomTrace(result, source)).toBe(true)
    for (const [i, step] of result.steps.entries()) {
      if (i > 0) expect(step.before).toEqual(result.steps[i - 1].after)
    }
    return result
  } finally {
    tree.delete()
    parser.delete()
  }
}
const val = (state: Snapshot, name: string) => state.at(-1)?.slots.slice().reverse().find((cell) => cell.name === name)?.value

it('E84–E87 matches trusted native C++17 checkpoints across both exact slices', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mindtrace-custom-'))
  let native: string
  try {
    const executable = join(dir, 'custom.exe')
    execFileSync(process.env.MINDTRACE_CXX || 'g++', [
      '-std=c++17', '-pedantic-errors', 'tests/fixtures/customQuest.cpp', '-o', executable,
    ])
    native = execFileSync(executable, { encoding: 'utf8', timeout: 2000 }).replace(/\r\n/g, '\n').trim()
  } finally { rmSync(dir, { recursive: true, force: true }) }
  const first = trace(mixed)
  const second = trace(memory)
  const mixedRows: string[] = []
  for (const step of first.steps) {
    if (step.op === 'loop' && step.span.line === 3 && step.answer) mixedRows.push('for ' + val(step.before, 'i') + ' ' + val(step.before, 'sum'))
    if (step.op === 'assign' && step.span.line === 4) mixedRows.push('sum ' + val(step.after, 'i') + ' ' + val(step.after, 'sum'))
    if (step.op === 'assign' && step.station === 'array' && step.span.line === 7) mixedRows.push('write ' + val(step.after, 'j') + ' ' + step.answer)
  }
  const a = val(first.final, 'a') as number[]
  mixedRows.push('final ' + a[0] + ' ' + a[2])
  const memoryRows: string[] = []
  const caller = (state: Snapshot, name: string) => state[0].slots.find((cell) => cell.name === name)?.value
  for (const step of second.steps) {
    if (step.op === 'assign' && step.span.line === 15) memoryRows.push('alias ' + val(step.after, 'a') + ' ' + val(step.after, 'b'))
    if (step.op === 'assign' && step.span.line === 2) memoryRows.push('enter ' + val(step.after, 'n') + ' ' + val(step.after, 'local'))
    if (step.op === 'assign' && step.span.line === 4) memoryRows.push('ref ' + val(step.after, 'local') + ' ' + caller(step.after, 'a'))
    if (step.op === 'return' && step.span.line === 7) memoryRows.push('unwind ' + val(step.before, 'n') + ' ' + step.answer)
  }
  memoryRows.push('final ' + val(second.final, 'a') + ' ' + second.result)
  const third = trace(combined)
  const combinedRows = third.steps.flatMap((step) => {
    if (step.op === 'assign' && step.span.line === 3) return ['parameter ' + val(step.after, 'v') + ' ' + caller(step.after, 'total')]
    if (step.op === 'assign' && step.span.line === 11) return ['combined array ' + step.answer + ' ' + val(step.after, 'start')]
    if (step.op === 'assign' && step.span.line === 12) return ['combined total ' + step.answer + ' ' + val(step.after, 'start')]
    return []
  })
  combinedRows.push('combined return ' + third.result + ' 0')
  expect([...mixedRows, ...memoryRows, ...combinedRows].join('\n')).toBe(native)
  expect(third.steps.filter((step) => step.op === 'branch').map((step) => step.answer)).toEqual([false, true])
  const bind = second.steps.filter((step) => step.op === 'bind').at(-1)!
  expect(val(bind.after, 'p')).toMatchObject({ name: 'b', alive: true })
  expect(val(bind.after, 'q')).toMatchObject({ name: 'a', alive: true })
  expect(second.steps.filter((step) => step.op === 'call').map((step) => step.after.at(-1)?.id)).toEqual([1, 2, 3, 4])
  expect(first.steps.filter((step) => step.op === 'branch' && step.span.line === 4).map((step) => step.answer)).toEqual([false, true, true])
  expect(first.steps.filter((step) => step.assessable)).toHaveLength(20)
})

it('E85 validates dead branches and preserves scope, zero visits, short-circuiting and negative integer math', () => {
  const result = trace('int a=3; { int a=9; a++; } for(int i=2;i<1;++i) { a=0; } int u; if (false && u) a=0; int b=-7/2; int c=-7%2;')
  expect(val(result.final, 'a')).toBe(3)
  expect(val(result.final, 'b')).toBe(-3)
  expect(val(result.final, 'c')).toBe(-1)
  expect(result.steps.filter((step) => step.op === 'loop').map((step) => step.answer)).toEqual([false])
  expect(() => trace('int n=2; if (false) { double z=2; }')).toThrow(/Only int/)
  expect(() => trace('int n=1; { int n=n; }')).toThrow(/uninitialised/)
})

it.each([
  ['overflow', 'int a=2147483647; ++a;', /overflow/],
  ['division', 'int a=1/0;', /zero/],
  ['bounds', 'int a[2]={}; int b=a[-1];', /bounds/],
  ['uninitialised array', 'int a[2]; int b=a[0];', /uninitialised/],
  ['null', 'int* p=nullptr;', /supported/],
  ['dangling', 'int* p; { int a=2; p=&a; } int b=*p;', /lifetime/],
  ['pointer arithmetic', 'int a=1; int* p=&a; p+=1;', /match/],
  ['ambiguous side effects', 'int n=2; int a=n++ + n++;', /ordered/],
  ['loops', 'int i=0; while(i<6) ++i;', /iterations/],
  ['recursive depth', 'int f(int n){int m=f(n+1);return m;} int main(){return f(0);}', /depth/],
  ['storage', 'int a[5]={},b[5]={},c[5]={};', /live object/],
  ['forward call', 'int main(){return foo(2);} int foo(int n){return n;}', /defined direct call/],
  ['no entry', 'int f(int x){return x;}', /int main/],
  ['preprocessor', '#include <string>\nint a=1;', /outside/],
])('E85/E87 rejects %s without a partial trace', (_label, source, error) => {
  expect(() => trace(source)).toThrow(error)
})

it('E86 every station is reachable, rejects stale commits and preserves the state on a wrong answer', () => {
  for (const station of ['update', 'gate', 'array', 'stack', 'memory', undefined] as const) {
    const objects = ['one', 'two', 'three'].map((id) => ({ id, label: id }))
    const room = customQuestRoom(station, objects)
    if (station) expect(customQuestRoom(station).objects[0]).toMatchObject({ id: 'continue' })
    const walkable = reachable(room.spawn, room.blocked, room.objects)
    expect(new Set(room.objects.map(key)).size).toBe(station ? 3 : 1)
    for (const object of room.objects) {
      expect(room.blocked.has(key(object))).toBe(false)
      expect(walkable.some((point) => distance(point, object) === 1)).toBe(true)
    }
  }
  const exact = trace(mixed)
  const run = createCustomSession(crypto.randomUUID(), 102)
  expect(reduceCustomSession(exact, run, { kind: 'commit', intent: { runId: run.id, revision: 0, id: 'continue' } })).toBe(run)
  const { session, wrong, before } = solve(exact, 'array-index')
  expect(wrong.index).toBe(before.index)
  expect(wrong.phase).toBe('repair')
  expect(reduceCustomSession(exact, wrong, { kind: 'commit', intent: { runId: run.id, revision: before.revision, id: 'continue' } })).toBe(wrong)
  expect(session.phase).toBe('complete')
})

function solve(exact: CustomTrace, error?: 'array-index' | 'loop-bound') {
  let session = createCustomSession(crypto.randomUUID(), 102)
  const send = (id: string) => reduceCustomSession(exact, session, { kind: 'commit', intent: { id, runId: session.id, revision: session.revision } })
  session = send('orient')
  let missed: { wrong: typeof session; before: typeof session } | undefined
  for (const step of exact.steps) {
    const available = customChoices(step, session.seed, session.index)
    const correct = available.find((choice) => choice.value === step.answer)?.id ?? 'continue'
    if (error && !missed && step.observed === error && available.length
      && (error !== 'loop-bound' || !exact.steps.slice(session.index + 1).some((other) => other.assessable && other.observed === error))) {
      const before = session
      session = send(available.find(({ id }) => id !== correct)!.id)
      missed = { before, wrong: session }
      session = reduceCustomSession(exact, session, { kind: 'retry', revision: session.revision })
    }
    session = send(correct)
  }
  return { session, wrong: missed!.wrong, before: missed!.before }
}

it('E88 mistakes in the same submitted program lead to different authored practice and independent transfer', () => {
  const input = { source: mixed, trace: trace(mixed) }
  const indexError = solve(input.trace, 'array-index').session
  const loopError = solve(input.trace, 'loop-bound').session
  const array = chooseCustomPractice(input, indexError, {})!
  const loop = chooseCustomPractice(input, loopError, {})!
  expect(array.variant.target?.skill).toBe('A_INDEX')
  expect(loop.variant.target?.skill).toBe('L_STOP')
  expect(array.variant.program.config.topic).toBe('arrays')
  expect(loop.variant.program.config.topic).toBe('loops')
  expect(customSourceOverlap('int a[3]={2,5,8};', ['int cells[3] = {2, 5, 8};'])).toBe(true)
  expect(customSourceOverlap('if (a < 4) a=1;', ['if (b <= 3) b=1;'])).toBe(true)
  const summary = customSummary(indexError, input, array)
  expect(validCustomSummary(summary)).toBe(true)
  expect(JSON.stringify(summary)).not.toContain('sum')
  for (const plan of [array, loop]) {
    let authored = createCustomPracticeSession(plan, 'practice', {})
    authored = reduceSession(authored, { type: 'orient', runId: authored.runId })
    for (const { decision } of authored.program.steps) {
      expect(getStep(authored).decision).toEqual(decision)
      authored = reduceSession(authored, { type: 'commit', intent: {
        runId: authored.runId, variantId: authored.program.config.variantId, decisionId: decision.id,
        revision: authored.revision, choiceId: decision.expectedChoiceId, source: 'accessible-control',
      } })
    }
    expect(authored.practice).toBe('completed')
    expect(authored.rooms).toHaveLength(1)
    authored = reduceSession(authored, { type: 'start-transfer' })
    expect(authored.assessment?.items).toHaveLength(3)
    for (const item of authored.assessment!.items) {
      expect(item.fresh).toBe(true)
      expect(plan.assessmentOverlap(item.code)).toBe(false)
      expect(customSourceOverlap(authored.program.code.join('\n'), item.code)).toBe(false)
      authored = reduceSession(authored, { type: 'submit-transfer', itemId: item.id, choice: item.correct })
    }
    expect(makeReport(authored)).toMatchObject({ customDiscoveryId: plan.discoveryId, completed: true })
    expect(makeReport(authored).evidence.every(({ runId }) => runId === authored.runId)).toBe(true)
  }
})
