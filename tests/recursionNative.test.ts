import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import type { ProductItem } from '../src/content/assessmentForms'
import { recursion } from '../src/content/recursion'
import { branchItems, linearItems, tailItems } from '../src/content/recursionTrialAssessment'
import { branchTrial, linearTrial, tailTrial } from '../src/content/recursiveTrials'
import { buildProgram } from '../src/engine/generate'
import type { Program, RecursiveConfig } from '../src/engine/types'

const fixtures: readonly [RecursiveConfig, number, number[]][] = [
  [recursion.entry, 6, [3, 2, 1, 0]],
  [linearTrial(4, 1), 24, [4, 3, 2, 1]], [linearTrial(1, 1), 1, [1]], [linearTrial(0, 1), 1, [0]],
  [linearTrial(3, 2), 12, [3, 2, 1]],
  [{ ...linearTrial(3, 2), base: 0, predicate: undefined, combine: 'add' }, 8, [3, 2, 1, 0]],
  [{ ...linearTrial(3, 2), base: 0, predicate: undefined }, 12, [3, 2, 1, 0]],
  [tailTrial(3, 0), 6, [3, 2, 1, 0]], [tailTrial(3, 2), 8, [3, 2, 1, 0]], [tailTrial(0, 7), 7, [0]],
  [branchTrial(0, 0), 0, [0]], [branchTrial(1, 0), 1, [1]],
  [branchTrial(3, 0), 2, [3, 2, 1, 0, 1]], [branchTrial(4, 0), 3, [4, 3, 2, 1, 0, 1, 2, 1, 0]],
  [branchTrial(4, 2), 13, [4, 3, 2, 1, 0, 1, 2, 1, 0]],
]

type Trace = { result: number; calls: number[][]; returns: number[][]; slots: number[][] }

const logging = `
#include <iostream>
#include <vector>
using Rows = std::vector<std::vector<int>>;
Rows calls, returns, slots;
std::vector<int> live;
void enter(int n, int acc) {
    int id = int(calls.size()) + 1;
    calls.push_back({id, live.empty() ? 0 : live.back(), n, acc});
    live.push_back(id);
}
int returned(int value) {
    returns.push_back({live.back(), value});
    live.pop_back();
    return value;
}
void assigned(int slot, int value) { slots.push_back({live.back(), slot, value}); }
void print(const Rows& rows) {
    for (const auto& row : rows) {
        for (int x : row) std::cout << x << ' ';
        std::cout << ';';
    }
    std::cout << '\\n';
}
`

function nativeSource(snippets: readonly (readonly string[])[]) {
  const functions = snippets.map(([declaration, ...code], i) => {
    const actual = code.slice(0, -1).map((line) => line.replace(/return (.+);/, 'return returned($1);')
      .replace(/int ([ab]) = fib\(.+?\);/, (statement, slot: string) =>
        `${statement} assigned(${slot === 'a' ? 1 : 2}, ${slot});`))
    return [`namespace sample${i} {`, declaration, `    enter(n, ${declaration.includes('int acc') ? 'acc' : '-1'});`, ...actual, '}'].join('\n')
  })
  const runs = snippets.map((code, i) => {
    const expression = code.at(-1)!.replace('// Trace ', '')
    return `    calls.clear(); returns.clear(); slots.clear(); std::cout << sample${i}::${expression} << '\\n';
    print(calls); print(returns); print(slots);`
  })
  return [logging, ...functions, 'int main() {', ...runs, '}'].join('\n')
}

function readTrace(lines: readonly string[]): Trace {
  const rows = (line: string) => line.split(';').filter(Boolean).map((row) => row.trim().split(' ').map(Number))
  return { result: Number(lines[0]), calls: rows(lines[1]), returns: rows(lines[2]), slots: rows(lines[3]) }
}

function gameTrace(program: Program): Trace {
  const calls: number[][] = [], returns: number[][] = [], slots: number[][] = []
  for (const { state, next } of program.steps) {
    if (state.topic !== 'recursion' || next.topic !== 'recursion') throw new Error('Expected recursion')
    const { ordinal, args } = state.frames.at(-1)!
    if (state.phase === 'ENTER') calls.push([ordinal, state.frames.at(-2)?.ordinal ?? 0, args.n, args.acc ?? -1])
    if (state.frames.length === next.frames.length + 1) {
      returns.push([ordinal, next.token!])
      const caller = state.frames.at(-2)
      const destination = caller?.pending?.destination
      if (destination === 'a' || destination === 'b') {
        slots.push([caller!.ordinal, destination === 'a' ? 1 : 2, next.frames.at(-1)!.childResults[destination]!])
      }
    }
  }
  return { result: program.result, calls, returns, slots }
}

function nativeAnswer(item: ProductItem, trace: Trace): string {
  switch (item.primary) {
    case 'R_BASE':
      expect(trace.calls).toHaveLength(1)
      return `Return ${trace.result}`
    case 'R_CALL': return String(trace.calls[1][2])
    case 'R_RETURN': return String(trace.result)
    case 'R_LIFO': {
      const parent = trace.calls.find(([, , n]) => n === 1)![1]
      return `f(${trace.calls[parent - 1][2]})`
    }
    case 'R_TAIL_ARGS': return `f(${trace.calls[1][2]}, ${trace.calls[1][3]})`
    case 'R_TAIL_RETURN':
      expect(item.prompt).toContain(`child returns ${trace.returns.find(([id]) => id === 2)![1]}`)
      return String(trace.result)
    case 'R_BRANCH_ORDER':
      return trace.calls.filter(([, parent]) => parent === 1).map(([, , n]) => `fib(${n})`).join(', then ')
    case 'R_BRANCH_RESULT': {
      const [a, b] = trace.slots.filter(([id]) => id === 1).map(([, , value]) => value)
      expect(item.prompt).toContain(`a is ${a} and b is ${b}`)
      return String(trace.result)
    }
    case 'R_BRANCH_FRAME': return String(trace.calls.filter(([, , n]) => n === 1).length)
    default: throw new Error(`Unexpected recursion skill: ${item.primary}`)
  }
}

it.skipIf(!process.env.MINDTRACE_CXX)('E46–E52 checks 15 invocation traces and all 33 reserved recursion items with native C++17', () => {
  const programs = fixtures.map(([config]) => buildProgram(config))
  const bank = [...linearItems, ...tailItems, ...branchItems]
  expect(bank).toHaveLength(33)
  const directory = mkdtempSync(join(tmpdir(), 'mindtrace-recursion-'))
  try {
    const compiler = process.env.MINDTRACE_CXX!
    const msvc = /(?:^|[\\/])cl(?:\.exe)?$/i.test(compiler)
    const source = join(directory, 'trace.cpp')
    const executable = join(directory, process.platform === 'win32' ? 'trace.exe' : 'trace')
    writeFileSync(source, nativeSource([...programs, ...bank].map(({ code }) => code)))
    execFileSync(compiler, msvc
      ? ['/nologo', '/EHsc', '/std:c++17', source, `/Fe${executable}`]
      : ['-std=c++17', source, '-o', executable], { cwd: directory })
    const lines = execFileSync(executable, { encoding: 'utf8' }).split(/\r?\n/)
    const traceAt = (index: number) => readTrace(lines.slice(index * 4, index * 4 + 4))
    fixtures.forEach(([, expectedResult, expectedCalls], index) => {
      const native = traceAt(index)
      expect(native.result).toBe(expectedResult)
      expect(native.calls.map(([, , n]) => n)).toEqual(expectedCalls)
      expect(gameTrace(programs[index])).toEqual(native)
    })
    bank.forEach((item, index) => expect(item.answers[item.correct], item.id)
      .toBe(nativeAnswer(item, traceAt(programs.length + index))))
  } finally {
    rmSync(directory, { recursive: true, force: true })
  }
}, 30_000)
