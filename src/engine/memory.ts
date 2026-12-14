import { trace } from './trace'
import type { Cell, MemoryConfig, MemoryState, Program } from './types'

export function buildMemory(config: MemoryConfig): Program {
  const { cells, target, write, delta, family } = config
  const other = target === 'a' ? 'b' : 'a'
  const address = (cell: Cell) => `Address ${cell.toUpperCase()} (&${cell})`
  const assign = (cell: Cell, value: number) => ({ ...run.state.cells, [cell]: value })
  const row = ({ a, b }: MemoryState['cells']) => `a = ${a}, b = ${b}`
  const code = [`int a = ${cells.a}, b = ${cells.b};`]
  const run = trace<MemoryState>(config, { topic: 'memory', phase: 'BIND', cells, bindings: {} })

  if (family === 'reference') {
    code.unshift(`void byValue(int x) { x = ${write}; }`, `void byReference(int& x) { x = ${write + 1}; }`)
    code.push(`int& r = ${target};`, `r = ${other};`, `byValue(${target});`, `byReference(${target});`)
    run.add({ ...run.state, phase: 'MEMORY_WRITE', bindings: { r: target } }, 4, 'P_REFERENCE', 'Which variable does r name?',
      [target, other, 'A separate int'], `The reference r is another name for ${target}. Its binding stays fixed.`, undefined, 'rune')
    run.add({ ...run.state, phase: 'PARAMETER', cells: assign(target, cells[other]) }, 5, 'P_REFERENCE', 'What happens to r when the assignment runs?',
      [`It still names ${target}`, `It now names ${other}`, 'It becomes a separate int'],
      `Assignment copies the value into ${target}. The reference still names ${target}.`, 'P_REFERENCE.REBIND', 'rune')
    const before = run.state.cells[target]
    run.add({ ...run.state, phase: 'PARAMETER_RETURN', local: { kind: 'value', value: before } }, 6, 'P_VALUE_PARAM', 'How does byValue receive x?',
      ['A separate copy of the argument', 'An alias of the caller cell', 'An address stored in a pointer'],
      `The int parameter x is a separate local copy of ${before}.`, 'P_VALUE_PARAM.COPY_BACK', 'rune')
    run.add({ ...run.state, phase: 'PARAMETER_RETURN', local: { kind: 'value', value: write } }, 1, 'P_VALUE_PARAM',
      'After assigning to the value parameter, what are x and the caller value?',
      [`x = ${write}, caller = ${before}`, `x = ${write}, caller = ${write}`, `x = ${before}, caller = ${before}`],
      'The assignment changes the local copy. The caller cell stays unchanged.', 'P_VALUE_PARAM.COPY_BACK', 'rune')
    run.add({ ...run.state, phase: 'PARAMETER', local: undefined }, 6, 'P_VALUE_PARAM', 'What happens to the value parameter on return?',
      ['The local copy ends', 'It is copied back to the caller', 'It becomes a reference'],
      'Returning ends the lifetime of the local copy. The caller keeps its value.', 'P_VALUE_PARAM.COPY_BACK', 'rune')
    run.add({ ...run.state, phase: 'PARAMETER_RETURN', local: { kind: 'reference', target } }, 7, 'P_REF_PARAM', 'What does the reference parameter x name?',
      [`Caller variable ${target}`, 'A separate local copy', `Caller variable ${other}`],
      `The int& parameter is an alias of the caller’s ${target}.`, 'P_REF_PARAM.LOCAL_COPY', 'rune')
    run.add({ ...run.state, cells: assign(target, write + 1), result: write + 1 }, 2, 'P_REF_PARAM', 'What is the caller value after x is assigned?',
      [write + 1, before, write], `Assigning through x changes ${target} to ${write + 1}.`, 'P_REF_PARAM.LOCAL_COPY', 'rune')
    run.add({ ...run.state, phase: 'DONE', local: undefined }, 7, 'P_REF_PARAM', 'What happens to the caller value after the reference call returns?',
      ['The changed value remains', 'The old value returns', 'The caller variable ends'],
      'The parameter ends on return. The caller variable remains and keeps the change.', 'P_REF_PARAM.LOCAL_COPY', 'rune')
  } else {
    code.push(`int* p = &${target};`)
    run.add({ ...run.state, phase: 'DEREFERENCE', bindings: { p: target } }, 2, 'P_ADDRESS', 'What is stored in p?',
      [address(target), `Value ${cells[target]}`, address(other)], `&${target} supplies a symbolic address, separate from the value in ${target}.`,
      'P_ADDRESS.VALUE', 'rune')
    if (family === 'alias') {
      code.push('int* q = p;', `p = &${other};`, `*q += ${delta};`)
      run.add({ ...run.state, phase: 'BIND', bindings: { p: target, q: target } }, 3, 'P_ALIAS', 'What does q receive from p?',
        [address(target), `Value ${cells[target]}`, 'The address of p'], 'Copy the address. Both pointers now name the same cell.', 'P_ALIAS.COPY_VALUE', 'rune')
      run.add({ ...run.state, phase: 'MEMORY_WRITE', bindings: { p: other, q: target } }, 4, 'P_REASSIGN', 'Which bindings follow p’s reassignment?',
        [`p → ${other}; q → ${target}`, `p → ${other}; q → ${other}`, `p → ${target}; q → ${target}`],
        `Only p acquires a new address. q keeps &${target}, and neither cell changes.`, 'P_REASSIGN.MOVE_ALIAS', 'rune')
      run.add({ ...run.state, phase: 'DEREFERENCE', cells: assign(target, cells[target] + delta) }, 5, 'P_DEREF', 'What changes when *q is incremented?',
        [row(assign(target, cells[target] + delta)), row(assign(other, cells[other] + delta)), row(cells)],
        `Follow q to ${target} and add ${delta} there. Both bindings stay unchanged.`, 'P_DEREF.WRONG_TARGET', 'rune')
    } else {
      code.push(`*p = ${write};`)
      run.add({ ...run.state, cells: assign(target, write) }, 3, 'P_DEREF', 'Which cell changes after the write through p?',
        [row(assign(target, write)), row(assign(other, write)), 'p receives a new address'],
        `Follow p to ${target}; only its value changes. The address stored in p is unchanged.`, 'P_DEREF.WRONG_TARGET', 'rune')
    }
    const cell = run.state.bindings.p!
    const current = run.state.cells[cell]
    code.push('int result = *p;')
    run.add({ ...run.state, phase: 'DONE', result: current }, code.length, 'P_DEREF', 'What value is read through p?',
      [current, run.state.cells[cell === 'a' ? 'b' : 'a'], address(cell)],
      `Follow p to ${cell}. The read returns ${current} and leaves the cells and bindings unchanged.`, 'P_DEREF.WRONG_TARGET', 'rune')
  }
  return { config, code, steps: run.steps, result: run.state.result ?? 0 }
}
