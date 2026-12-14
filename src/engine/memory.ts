import { trace } from './trace'
import type { Cell, MemoryConfig, MemoryState, Program } from './types'

export const memoryRow = ({ a, b }: MemoryState['cells']) => `a = ${a}, b = ${b}`
export const replaceCell = (cells: MemoryState['cells'], cell: Cell, value: number) => ({ ...cells, [cell]: value })
export const addressLabel = (cell: Cell) => `Address ${cell.toUpperCase()} (&${cell})`

export function buildMemory(config: MemoryConfig, legacyItems = false): Program {
  if (config.shape) return buildMemoryFamily(config)
  const { cells, target, write, delta, family } = config
  const other = target === 'a' ? 'b' : 'a'
  const address = addressLabel
  const assign = (cell: Cell, value: number) => replaceCell(run.state.cells, cell, value)
  const row = memoryRow
  const code = [`int a = ${cells.a}, b = ${cells.b};`]
  const run = trace<MemoryState>(config, { topic: 'memory', phase: 'BIND', cells, bindings: {} }, !legacyItems)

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

function buildMemoryFamily(config: MemoryConfig): Program {
  const { cells, target, delta, shape } = config
  const other = target === 'a' ? 'b' : 'a'
  const run = trace<MemoryState>(config, {
    topic: 'memory', phase: shape === 'parameter-swap' ? 'PARAMETER' : 'BIND', cells, bindings: {},
  }, true)
  const code = [`int a = ${cells.a}, b = ${cells.b};`]
  function step(line: string, next: Partial<MemoryState>, skill: Parameters<typeof run.add>[2], prompt: string,
    answers: Parameters<typeof run.add>[4], explanation: string, tag?: string) {
    code.push(line)
    run.add({ ...run.state, ...next }, code.length, skill, prompt, answers, explanation, tag, 'rune')
  }
  const row = memoryRow
  function writeThrough(pointer: 'p' | 'q', amount: number, line: string) {
    const cell = run.state.bindings[pointer]!
    const opposite = cell === 'a' ? 'b' : 'a'
    const before = run.state.cells
    const after = replaceCell(before, cell, amount)
    step(line, { cells: after, phase: 'MEMORY_WRITE' }, 'P_DEREF', `What changes through *${pointer}?`,
      [row(after), row(replaceCell(before, opposite, amount)), row(before)],
      `Follow ${pointer} to ${cell}. The assignment changes that cell and leaves the stored address alone.`, 'P_DEREF.WRONG_TARGET')
  }
  function bind(pointer: 'p' | 'q', cell: Cell) {
    const bindings = { ...run.state.bindings, [pointer]: cell }
    const remaining = pointer === 'p' ? 'q' : 'p'
    const pair = (p: Cell, q: Cell) => `p → ${p}; q → ${q}`
    step(`${pointer} = &${cell};`, { bindings, phase: 'BIND' }, 'P_REASSIGN', 'Where do both pointers point after reassignment?',
      [pair(bindings.p!, bindings.q!), pair(cell, cell), pair(run.state.bindings.p!, run.state.bindings.q!)],
      `Only ${pointer} receives &${cell}. ${remaining} keeps its own stored address.`, 'P_REASSIGN.MOVE_ALIAS')
  }
  if (shape === 'reference-only') {
    const after = replaceCell(cells, target, cells[other] + delta)
    step(`int& r = ${target};`, { bindings: { r: target } }, 'P_REFERENCE', 'Which variable does r name?',
      [target, other, 'A separate int'], `r stays bound to ${target} for its lifetime.`)
    step(`r = ${other} + ${delta};`, { cells: after, phase: 'MEMORY_WRITE' }, 'P_REFERENCE', 'What does this assignment do?',
      [row(after), `r now names ${other}`, row(cells)],
      `Read ${other} and add ${delta}, then store the result in ${target}. r still names ${target}.`, 'P_REFERENCE.REBIND')
    step(`int result = ${target} + r;`, { result: after[target] * 2, phase: 'DONE' }, 'P_REFERENCE',
      'What is the result when the variable and its reference are read?',
      [after[target] * 2, cells[target] + cells[other], cells[target] * 2],
      'Both expressions read the same updated cell.', 'P_REFERENCE.REBIND')
  } else if (shape === 'parameter-swap') {
    code.unshift(...[false, true].flatMap((ref) => [
      `void swap${ref ? 'Ref' : 'Copy'}(int${ref ? '&' : ''} x, int${ref ? '&' : ''} y) {`,
      '    int temp = x;', '    x = y;', '    y = temp;', '}',
    ]))
    const callerPair = ({ a, b }: MemoryState['cells']) => `(${a}, ${b})`
    for (const byRef of [false, true]) {
      const { a, b } = run.state.cells
      const call = `swap${byRef ? 'Ref' : 'Copy'}(a, b);`
      const skill = byRef ? 'P_REF_PARAM' : 'P_VALUE_PARAM'
      const tag = byRef ? 'P_REF_PARAM.LOCAL_COPY' : 'P_VALUE_PARAM.COPY_BACK'
      const value = (value: number) => ({ kind: 'value' as const, value })
      const x = byRef ? { kind: 'reference' as const, target: 'a' as const } : value(a)
      const y = byRef ? { kind: 'reference' as const, target: 'b' as const } : value(b)
      step(call, { local: x, localY: y, phase: 'PARAMETER_RETURN' }, skill, 'How are x and y connected to a and b?',
        byRef ? ['Aliases of a and b', 'Separate copies', 'Aliases of b and a'] : ['Separate copies', 'Aliases of a and b', 'Pointer addresses'],
        byRef ? 'Both reference parameters name their original caller cells.' : 'Each value parameter is a separate local copy.', tag)
      const line = byRef ? 7 : 2
      run.add({ ...run.state, temporary: a }, line, skill, 'What is saved in temp?', [a, b, a + b],
        'Save the value read through x before overwriting x.', undefined, 'rune')
      run.add({ ...run.state, local: byRef ? x : value(b), cells: byRef ? { a: b, b } : cells },
        line + 1, skill, 'What are the caller values (a, b) after x = y?',
        [callerPair(byRef ? { a: b, b } : cells), callerPair(byRef ? cells : { a: b, b }), callerPair({ a, b: a })],
        byRef ? 'Writing x changes the caller’s a.' : 'Only the local x changes.', tag, 'rune')
      const swapped = { a: b, b: a }
      run.add({ ...run.state, localY: byRef ? y : value(a), cells: byRef ? swapped : cells }, line + 2, skill,
        'What are the caller values (a, b) after y receives temp?',
        [callerPair(byRef ? swapped : cells), callerPair(byRef ? cells : swapped), callerPair({ a: b, b })],
        byRef ? 'Writing y stores the saved value in the caller’s b.' : 'The caller still has both original values.', tag, 'rune')
      run.add({ ...run.state, local: undefined, localY: undefined, temporary: undefined,
        phase: byRef ? 'DONE' : 'PARAMETER', result: byRef ? swapped.a : undefined }, code.length, skill,
      'Which caller values (a, b) survive the return?',
      [callerPair(run.state.cells), callerPair(byRef ? cells : swapped), callerPair({ a, b: a })],
      'The call’s locals end here. The caller retains the values in its own cells.', tag, 'rune')
    }
  } else {
    step(`int* p = &${target};`, { bindings: { p: target } }, 'P_ADDRESS', 'What is stored in p?',
      [addressLabel(target), `Value ${cells[target]}`, addressLabel(other)], 'The address and the stored value are separate.', 'P_ADDRESS.VALUE')
    if (config.family === 'alias') {
      step('int* q = p;', { bindings: { p: target, q: target } }, 'P_ALIAS', 'What does q receive from p?',
        [addressLabel(target), `Value ${cells[target]}`, 'The address of p'], 'Copy the address held by p.', 'P_ALIAS.COPY_VALUE')
      if (shape === 'mutate-then-rebind') {
        writeThrough('q', cells[target] + delta, `*q += ${delta};`)
        bind('p', other)
        const result = run.state.cells[target] + run.state.cells[other]
        step('int result = *p + *q;', { phase: 'DONE', result }, 'P_DEREF', 'What is the total of both dereferenced values?',
          [result, run.state.cells[target] * 2, run.state.cells[other] * 2],
          'The pointers now name separate live cells. Read each cell once.', undefined)
      } else {
        bind('q', other)
        writeThrough('p', cells[target] + delta, `*p += ${delta};`)
        step('int result = *q;', { phase: 'DONE', result: cells[other] }, 'P_DEREF', 'What value does *q read?',
          [cells[other], run.state.cells[target], addressLabel(other)], 'q reads the cell it now names.', 'P_DEREF.WRONG_TARGET')
      }
    } else if (shape === 'read-then-copy') {
      step('int copied = *p;', { result: cells[target], resultLabel: 'copied', phase: 'DEREFERENCE' }, 'P_DEREF', 'What value goes into copied?',
        [cells[target], cells[other], addressLabel(target)], 'Dereferencing reads the value of the named cell.', 'P_DEREF.WRONG_TARGET')
      const after = replaceCell(cells, other, cells[target])
      step(`${other} = copied;`, { cells: after, phase: 'DONE' }, 'P_DEREF', 'What are a and b after copying the read value?',
        [row(after), row(replaceCell(cells, target, cells[other])), row(cells)],
        'The destination of the copy is the variable on the left. p retains its address.')
    } else {
      writeThrough('p', cells[other], `*p = ${other};`)
      step('int result = *p;', { result: cells[other], phase: 'DONE' }, 'P_DEREF', 'What does *p read after the write?',
        [cells[other], cells[target], addressLabel(target)], 'The same address now contains the copied value.')
    }
  }
  return { config, code, steps: run.steps, result: run.state.result ?? 0 }
}
