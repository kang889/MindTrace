import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { Language, Parser } from 'web-tree-sitter'
import { executeCustomSource } from '../src/quests/customExecute'
import { exampleIds, questExamples } from '../src/quests/examples'
import { pilotAssessmentSignatures } from '../src/content/assessmentForms'
import { validCustomTrace } from '../src/quests/customTrace'
import type { Snapshot, CustomTrace } from '../src/quests/customTrace'
import { customQuestRoom } from '../src/content/maps'
import { distance, key, reachable } from '../src/game/world/grid'
import { createCustomSession, customChoices, customConfirmation, reduceCustomSession } from '../src/quests/customSession'
import { chooseCustomPractice, customSourceOverlap, customSummary, validCustomSummary } from '../src/quests/customLearning'
import { createCustomPracticeSession, getStep, makeReport, reduceSession } from '../src/session/controller'
import { exactProgress, explainFinding, questEvidence } from '../src/quests/history'
import { QuestError } from '../src/quests/questProblem'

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
  expect(wrong!.index).toBe(before!.index)
  expect(wrong!.phase).toBe('repair')
  expect(reduceCustomSession(exact, wrong!, { kind: 'commit', intent: { runId: run.id, revision: before!.revision, id: 'continue' } })).toBe(wrong)
  expect(session.phase).toBe('complete')
})

function solve(exact: CustomTrace, error?: 'array-index' | 'loop-bound', seed = 102) {
  let session = createCustomSession(crypto.randomUUID(), seed)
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
  return { session, wrong: missed?.wrong, before: missed?.before }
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
  expect(customSourceOverlap('int a[3]={2,5,8};', ['int cells[3] = {4, 6, 9};'])).toBe(false)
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

it('E92 verifies all three shipped examples against native checkpoints and an eligible independent assessment', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mindtrace-quest-examples-'))
  let native: string
  try {
    const executable = join(dir, 'examples.exe')
    execFileSync(process.env.MINDTRACE_CXX || 'g++', ['-std=c++17', '-pedantic-errors', 'tests/fixtures/questExamples.cpp', '-o', executable])
    native = execFileSync(executable, { encoding: 'utf8', timeout: 2000 }).replace(/\r\n/g, '\n').trim()
  } finally { rmSync(dir, { recursive: true, force: true }) }
  const rows: string[] = []
  for (const id of exampleIds) {
    const { source } = questExamples[id]
    const exact = trace(source)
    if (id === 'treasure') {
      for (const [i, step] of exact.steps.entries()) {
        if (step.op !== 'branch') continue
        const write = exact.steps.slice(i + 1).find((next) => next.op === 'assign' || next.op === 'loop')
        const state = step.answer && write?.op === 'assign' ? write.after : step.after
        rows.push('treasure:' + val(step.before, 'i') + ':' + Number(step.answer) + ':' + val(state, 'total'))
      }
    } else if (id === 'dungeon') {
      for (const step of exact.steps.filter((entry) => entry.op === 'return' && entry.before.at(-1)?.name === 'climb')) {
        rows.push('climb:' + val(step.before, 'n') + ':' + step.answer)
      }
      rows.push('dungeon:' + exact.result)
    } else {
      const bind = exact.steps.find((step) => step.op === 'bind' && step.span.line === 11)!
      const p = val(bind.after, 'p')
      const q = val(bind.after, 'q')
      rows.push('alias:' + Number(!!p && typeof p === 'object' && 'name' in p && p.name === 'b')
        + ':' + Number(!!q && typeof q === 'object' && 'name' in q && q.name === 'a'))
      const write = exact.steps.find((step) => step.op === 'assign' && step.station === 'memory' && step.span.line === 12)!
      rows.push('write:' + val(write.after, 'a') + ':' + val(write.after, 'b'))
      const ref = exact.steps.find((step) => step.observed === 'reference-write')!
      rows.push('ref:' + ref.after[0].slots.find(({ name }) => name === 'b')?.value)
      rows.push('memory:' + exact.result)
    }
    for (const seed of [0, 1, 17, 102, 2026, 0xffffffff]) {
      const discovery = solve(exact, undefined, seed).session
      const plan = chooseCustomPractice({ source, trace: exact }, discovery, {})
      expect(plan, id + ' seed ' + seed).toBeDefined()
      const practiced = finishPractice(createCustomPracticeSession(plan!, 'example-practice', {}))
      const assessed = reduceSession(practiced, { type: 'start-transfer' })
      expect(assessed.assessment?.items, id + ' seed ' + seed).toHaveLength(3)
      expect(assessed.assessment?.items.every((item) => item.fresh && !pilotAssessmentSignatures.has(item.signature)
        && !customSourceOverlap(source, item.code)), id + ' seed ' + seed).toBe(true)
    }
  }
  expect(rows.join('\n')).toBe(native)
})

it('E93 reads legacy, planned, incomplete, unavailable and independent quest outcomes without gameplay credit', () => {
  const input = { source: mixed, trace: trace(mixed) }
  const discovery = solve(input.trace, 'loop-bound').session
  const plan = chooseCustomPractice(input, discovery, {})!
  const summary = customSummary(discovery, input, plan)
  const { practice } = summary
  expect(exactProgress(summary)).toMatchObject({ discovery: 'Complete', practice: 'Not started', assessment: 'Not started' })
  expect(exactProgress({ ...summary, version: 1, practice })).toMatchObject({ practice: 'History unavailable' })
  expect(exactProgress({ ...summary, practiceAttempted: true })).toMatchObject({ assessment: 'History unavailable' })
  expect(exactProgress({ ...summary, practice: undefined })).toMatchObject({ practice: 'Unavailable', assessment: 'Not assessed' })
  expect(summary.findings.map(explainFinding)).toContain('You chose to continue after a loop condition was false.')
  expect(validCustomSummary({ ...summary, exampleId: 'untrusted' })).toBe(false)
  expect(validCustomSummary({ ...summary, findings: [{ skill: 'L_STOP', kind: 'supported' }] })).toBe(false)
  const practiceSession = createCustomPracticeSession(plan, 'practice-stage', {})
  const unfinished = makeReport(practiceSession)
  expect(exactProgress(summary, unfinished)).toMatchObject({ practice: 'Incomplete' })
  const practiced = finishPractice(practiceSession)
  const offered = reduceSession(practiced, { type: 'start-transfer' })
  expect(exactProgress(summary, makeReport(practiced))).toMatchObject({ practice: 'Complete', assessment: 'Not started' })
  expect(exactProgress(summary, makeReport(offered))).toMatchObject({ assessment: 'Incomplete' })
  expect(exactProgress(undefined, makeReport(practiced))).toMatchObject({ discovery: 'History unavailable', practice: 'Complete' })
  expect(questEvidence(summary, makeReport(practiced)).rows.every((item) => item.status !== 'understanding_demonstrated')).toBe(true)
  expect(exactProgress(summary, makeReport({ ...offered, assessment: { ...offered.assessment!, items: [] } }))).toMatchObject({ assessment: 'Unavailable' })
  const assessed = offered.assessment!.items.reduce((session, item) =>
    reduceSession(session, { type: 'submit-transfer', itemId: item.id, choice: item.correct }), offered)
  expect(exactProgress(summary, makeReport(assessed))).toMatchObject({ assessment: 'Complete' })
  const names = questEvidence(summary, makeReport(assessed)).rows.filter((item) => item.status === 'understanding_demonstrated').map(({ skill }) => skill)
  expect(new Set(names)).toEqual(new Set(offered.assessment!.items.map(({ primary }) => primary)))
})

function finishPractice(session: ReturnType<typeof createCustomPracticeSession>) {
  session = reduceSession(session, { type: 'orient', runId: session.runId })
  for (const { decision } of session.program.steps) {
    session = reduceSession(session, { type: 'commit', intent: {
      runId: session.runId, variantId: session.program.config.variantId, decisionId: decision.id,
      revision: session.revision, choiceId: decision.expectedChoiceId, source: 'accessible-control',
    } })
  }
  return session
}

it.each([
  ['int f(int* p){return *p;}\nint main(){return 0;}', 'pointer_parameter', 1],
  ['int a=0; int* p=&a;\n p+=1;', 'pointer_arithmetic', 2],
  ['int f(int n){return n;}\nint main(){return 1+f(2);}', 'nested_call', 2],
  ['int f(int n){return n;}', 'entry', 1],
  ['int a[2]={1,2};\nint result=a[2];', 'undefined', 2],
  ['int n=0;\nwhile(n<7) ++n;', 'limit', 2],
] as const)('E95 points to the supported diagnosis and source line for %s', (source, code, line) => {
  let problem
  try { trace(source) } catch (error) {
    expect(error).toBeInstanceOf(QuestError)
    problem = (error as QuestError).problem
  }
  expect(problem).toMatchObject({ code, line })
})

it('E96 distinguishes an array index from its stored value and gates misconception claims by the actual choices', () => {
  const source = 'int cache[2] = {7, 9};\nint found = cache[1];'
  const input = { source, trace: trace(source) }
  const step = input.trace.steps.find((entry) => entry.observed === 'array-value')!
  expect(step).toMatchObject({ answer: 9, wrong: 1 })
  expect(trace('int a[2]={4,1}; int x=a[1];').steps.find((entry) => entry.op === 'read')?.observed).toBeUndefined()
  function discover(mode: 'correct' | 'hinted' | 'confirmed' | 'ambiguous' | 'possible') {
    const exact = input.trace
    let session = createCustomSession(crypto.randomUUID(), 102)
    const commit = (id: string) => { session = reduceCustomSession(exact, session, { kind: 'commit', intent: { id, runId: session.id, revision: session.revision } }) }
    commit('orient')
    for (const current of exact.steps) {
      const available = customChoices(current, session.seed, session.index)
      if (current === step && mode !== 'correct') {
        if (mode === 'hinted') {
          session = reduceCustomSession(exact, session, { kind: 'hint', revision: session.revision })
          session = reduceCustomSession(exact, session, { kind: 'retry', revision: session.revision })
        }
        commit(available.find(({ value }) => mode === 'ambiguous' ? value !== current.answer && value !== current.wrong : value === current.wrong)!.id)
        const probe = customConfirmation(current, session)
        if (mode === 'confirmed' || mode === 'possible') {
          expect(probe).toBeDefined()
          const answer = mode === 'confirmed' ? probe!.outcomes!.indexOf('supported') : null
          session = reduceCustomSession(exact, session, { kind: 'confirm', revision: session.revision, answer })
        } else expect(probe).toBeUndefined()
        session = reduceCustomSession(exact, session, { kind: 'retry', revision: session.revision })
      }
      commit(available.find(({ value }) => value === current.answer)?.id ?? 'continue')
    }
    return session
  }
  for (const [mode, expected] of [['correct', undefined], ['hinted', 'assisted'], ['ambiguous', 'incorrect'],
    ['possible', 'possible'], ['confirmed', 'supported']] as const) {
    const session = discover(mode)
    expect(session.phase).toBe('complete')
    expect(customSummary(session, input).findings.find(({ skill }) => skill === 'A_VALUE')?.kind, mode).toBe(expected)
  }
  const plan = chooseCustomPractice(input, discover('confirmed'), {})!
  expect(plan.variant.target).toMatchObject({ skill: 'A_VALUE', mistakeTag: 'A_VALUE.USE_INDEX' })
  const practiced = finishPractice(createCustomPracticeSession(plan, 'array-value', {}))
  const assessed = reduceSession(practiced, { type: 'start-transfer' })
  expect(assessed.assessment?.items).toHaveLength(3)
  expect(assessed.assessment?.items.some((item) => item.fresh && item.primary === 'A_VALUE' && item.tags.includes('A_VALUE.USE_INDEX'))).toBe(true)
})
