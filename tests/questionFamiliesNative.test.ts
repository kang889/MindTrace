import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import type { ProductItem } from '../src/content/assessmentForms'
import { trials } from '../src/engine/concepts/registry'
import type { Program } from '../src/engine/types'

type Oracle = { name: string; prefix: string[]; body: string[]; expected: string }
const output = (expression: string) => `std::cout << ${expression} << '\\n';`
const bindings = (code: readonly string[]) => ['p', 'q', 'r'].filter((name) => code.some((line) => line.includes(` ${name} = &`)
  || line.includes(`& ${name} = `) || line.includes(`* ${name} = `)))
const address = (name: string) => `(${name === 'r' ? '&r' : name} == &a ? 'a' : 'b')`
const array = (length: number) => `row(arr, ${length})`

function observeGameplay(program: Program): Oracle {
  const { config, code, steps } = program
  const entry: Oracle = { name: String(config.shape ?? config.templateId), prefix: [], body: [...code], expected: '' }
  if (config.topic === 'arrays') {
    if (config.family === 'index') {
      const { decision } = steps.find(({ decision }) => decision.skill === 'A_BOUNDS')!
      const bounds = /Is (.+) a valid index|Would arr\[([^\]]+)\] be valid/.exec(code[decision.line - 1])!
      entry.body.push(`int checked = ${bounds[1] ?? bounds[2]};`, output(`result << ',' << (checked >= 0 && checked < ${config.values.length})`))
      entry.expected = `${program.result},${Number(decision.expectedChoiceId === 'Valid index')}`
    } else if (config.family === 'traverse') {
      const line = code.findIndex((line) => line.includes('sum +='))
      entry.body.splice(line, 1, 'std::cout << i << ":";', code[line], 'std::cout << sum << ",";')
      entry.body.push(output('sum'))
      const changes = steps.flatMap(({ state, next, decision }) => state.topic === 'arrays' && next.topic === 'arrays'
        && decision.skill === 'A_ACCUM' ? [`${state.index}:${next.sum},`] : [])
      entry.expected = changes.join('') + program.result
    } else {
      const rows: string[] = []
      entry.body = code.flatMap((line, i) => {
        const state = steps.find(({ decision }) => decision.line === i + 1)?.next
        if (state?.topic !== 'arrays') return [line]
        rows.push(`[${state.values.join(', ')}]${state.temporary !== undefined ? ':' + state.temporary : ''}`)
        return [line, output(array(config.values.length) + (state.temporary !== undefined ? ' << ":" << temp' : ''))]
      })
      entry.expected = rows.join('\n')
    }
  } else if (config.topic === 'memory') {
    const start = code.findIndex((line) => line.startsWith('int a ='))
    const rows: string[] = []
    const localRows: string[] = []
    entry.prefix = code.slice(0, start).flatMap((line, i) => {
      if (config.shape !== 'parameter-swap' || ![1, 2, 3, 6, 7, 8].includes(i)) return [line]
      const next = steps.find(({ decision }) => decision.line === i + 1)?.next
      if (next?.topic !== 'memory' || !next.local || !next.localY) throw new Error('Missing call state')
      const param = (local: typeof next.local) => local!.kind === 'value' ? local!.value : next.cells[local!.target]
      localRows.push(`${param(next.local)},${param(next.localY)},${next.temporary}`)
      return [line, output("x << ',' << y << ',' << temp")]
    })
    entry.body = code.slice(start).flatMap((line, i) => {
      const next = steps.filter(({ decision }) => decision.line === start + i + 1).at(-1)?.next
      if (next?.topic !== 'memory') return [line]
      const pointers = bindings(code.slice(start, start + i + 1))
      const hasResult = line.startsWith('int result =') || line.startsWith('int copied =')
      rows.push(`${next.cells.a},${next.cells.b}` + pointers.map((name) => `,${next.bindings[name as 'p' | 'q' | 'r']}`).join('')
        + (hasResult ? `,${next.result}` : ''))
      return [line, output("a << ',' << b" + pointers.map((name) => ` << ',' << ${address(name)}`).join('')
        + (hasResult ? ` << ',' << ${line.startsWith('int result') ? 'result' : 'copied'}` : ''))]
    })
    entry.expected = (localRows.length ? [...localRows.slice(0, 3), rows[0], ...localRows.slice(3), rows[1]] : rows).join('\n')
  }
  return entry
}

function observeTransfer(item: ProductItem): Oracle {
  const start = item.code.indexOf('void sample() {')
  const prefix = item.code.slice(0, start)
  const body = item.code.slice(start + 1, -1)
  const [, trial] = item.signature.split('/')
  const final = (expression: string) => body.push(output(expression))
  const a = `"a = " << a << ", b = " << b`
  const addressString = (value: string) => `(${value} == &a ? "Address A (&a)" : "Address B (&b)")`
  switch (item.primary) {
    case 'A_INDEX': final('result'); break
    case 'A_BOUNDS': {
      const index = Number(/index (-?\d+)/.exec(item.prompt)![1])
      final(`(${index} >= 0 && ${index} < int(sizeof(arr) / sizeof(arr[0])) ? "Valid" : "Invalid")`)
      break
    }
    case 'A_VALUE': {
      const position = body.findIndex((line) => line.includes('sum += arr[i]'))
      body.splice(position, 0, 'if (first) { std::cout << arr[i]; first = false; }')
      body.unshift('bool first = true;')
      final('""'); body.push('(void)sum;')
      break
    }
    case 'A_TRAVERSE': {
      const position = body.findIndex((line) => line.includes('sum += arr[i]'))
      body.splice(position, 0, 'std::cout << (first ? "" : ", ") << i; first = false;')
      body.unshift('bool first = true;')
      final('""'); body.push('(void)sum;')
      break
    }
    case 'A_ACCUM': final('sum'); break
    case 'A_SWAP': final(array(5)); break
    case 'A_WRITE': body.splice(body.findIndex((line) => line.includes('arr[2] =')) + 1, 0, output(array(5))); break
    case 'P_ADDRESS': final(addressString('p')); break
    case 'P_DEREF': final(trial === 'address' ? 'result' : a); break
    case 'P_ALIAS': body.splice(body.findIndex((line) => line.includes('q = p;')) + 1, 0, output(addressString('q'))); break
    case 'P_REASSIGN': final(`"p → " << ${address('p')} << "; q → " << ${address('q')}`); break
    case 'P_REFERENCE': final(address('r')); break
    case 'P_VALUE_PARAM': body.splice(body.findIndex((line) => /^\s*copy\(/.test(line)) + 1, 0, output(a)); break
    case 'P_REF_PARAM': final(a); break
    default: throw new Error(`Missing independent observation for ${item.primary}`)
  }
  return { name: item.id, prefix, body, expected: item.answers[item.correct] }
}

it.skipIf(!process.env.MINDTRACE_CXX)('E73/E75 native C++17 agrees with every gameplay shape and transfer template', () => {
  const compiler = process.env.MINDTRACE_CXX!
  const refined = trials.filter(({ questionFamilies }) => questionFamilies.length)
  const cases = refined.flatMap((trial) => [
    ...trial.questionFamilies.flatMap((family) => [0, 1, 2, 7].map((seed) => observeGameplay(trial.build(family.generate(seed))))),
    ...trial.assessment(trial.entry(0)).map(observeTransfer),
  ])
  expect(cases).toHaveLength(120)
  const directory = mkdtempSync(join(tmpdir(), 'mindtrace-question-oracles-'))
  const file = join(directory, 'questions.cpp')
  const executable = join(directory, 'questions.exe')
  try {
    const units = cases.map(({ prefix, body }, index) => `namespace trial${index} {
${prefix.join('\n')}
void run() { ${body.join('\n')} }
}`)
    writeFileSync(file, `#include <iostream>
#include <string>
std::string row(const int* values, int count) {
    std::string result = "[";
    for (int i = 0; i < count; ++i) {
        if (i > 0) result += ", ";
        result += std::to_string(values[i]);
    }
    return result + "]";
}
${units.join('\n')}
int main() {
${cases.map((_, i) => `trial${i}::run(); std::cout << "--end--\\n";`).join('\n')}
}
`)
    execFileSync(compiler, /(?:^|[\\/])cl(?:\.exe)?$/i.test(compiler)
      ? ['/nologo', '/std:c++17', '/utf-8', '/EHsc', '/W3', file, `/Fe:${executable}`]
      : ['-std=c++17', '-Wall', '-Wno-unused-variable', '-pedantic', file, '-o', executable], { cwd: directory })
    const observed = execFileSync(executable, { encoding: 'utf-8' }).replace(/\r/g, '').split('--end--\n')
    expect(observed).toHaveLength(cases.length + 1)
    cases.forEach(({ name, expected }, index) => expect(observed[index].trim(), `${name}/${index}`).toBe(expected))
  } finally { rmSync(directory, { recursive: true, force: true }) }
}, 30_000)
