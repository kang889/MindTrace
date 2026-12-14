import type { ProductItem } from '../../content/assessmentForms'
import { arrayRow, indicesBetween, validIndex, writeIndex } from '../arrays'
import { addressLabel, memoryRow, replaceCell } from '../memory'
import { traceChoices } from '../trace'
import type { WrongAnswer } from '../trace'
import type { Skill } from '../types'

type Query = {
  code: readonly string[]
  shape: string
  operands: readonly number[]
  prompt: string
  answer: string | number
  wrong: readonly WrongAnswer[]
  explanation: string
}

const sample = (code: readonly string[], body: readonly string[] = []) => [
  ...body, 'void sample() {', ...code.map((line) => `    ${line}`), '}',
]
const indexTest = (size: number, index: number) => validIndex(index, size) ? 'Valid' : 'Invalid'

export function arrayTransfer(family: 'index' | 'traverse' | 'modify', skill: Skill, variant: number, alternate: boolean): Query {
  const n = 10 + variant * 3
  const cells = [n + 4, n, n + 7, n + 2, n + 5]
  const start = `int arr[5] = {${cells.join(', ')}};`
  if (family === 'index') {
    const i = 1 + variant % 2
    const selected = alternate ? 4 - i : i + 1
    const expression = alternate ? '4 - i' : 'i + 1'
    const extra = alternate ? 1 : 0
    const code = sample([start, `int i = ${i};`, `int result = arr[${expression}] + arr[${extra}];`])
    const shape = alternate ? 'mirror-and-read' : 'adjacent-and-read'
    const operands = [...cells, i]
    if (skill === 'A_BOUNDS') {
      const candidate = alternate ? 4 - i - (variant % 2 ? 4 : 1) : i + (variant % 2 ? 4 : 1)
      const valid = indexTest(cells.length, candidate)
      return { code, shape, operands, prompt: `Would index ${candidate} be valid for a separate read from arr?`,
        answer: valid, wrong: [[valid === 'Valid' ? 'Invalid' : 'Valid', 'A_BOUNDS.WRONG_RANGE'], ['It depends on the values']],
        explanation: 'Only indices 0 through 4 are valid. This question does not execute the proposed read.' }
    }
    return { code, shape, operands, prompt: 'What value is stored in result?', answer: cells[selected] + cells[extra],
      wrong: [[selected + cells[extra], 'A_INDEX.USE_INDEX'], [cells[selected - 1] + cells[extra], 'A_INDEX.ONE_BASED']],
      explanation: `The computed index is ${selected}. Add the two values stored at indices ${selected} and ${extra}.` }
  }
  if (family === 'traverse') {
    const first = alternate ? 3 : 1
    const last = alternate ? 1 + variant % 2 : 2 + variant % 2
    const step = alternate ? -1 : 1
    const indices = indicesBetween(first, last, step)
    const initial = 3 + variant
    const terms = indices.map((i) => cells[i])
    const code = sample([start, `int sum = ${initial};`,
      `for (int i = ${first}; ${alternate ? `i > ${last - 1}` : `i <= ${last}`}; ${alternate ? '--i' : '++i'}) {`, '    sum += arr[i];', '}'])
    const shape = alternate ? 'descending-exclusive-slice' : 'ascending-inclusive-slice'
    const operands = [...cells, initial, first, last, step]
    if (skill === 'A_TRAVERSE') return { code, shape, operands, prompt: 'Which indices does the loop visit, in order?',
      answer: indices.join(', '), wrong: [[indices.slice(1).join(', '), 'A_TRAVERSE.SKIP'], [[...indices].reverse().join(', ')]],
      explanation: 'Start at the initial index and follow the update until the condition becomes false.' }
    if (skill === 'A_VALUE') return { code, shape, operands, prompt: 'What number is added on the first pass?',
      answer: terms[0], wrong: [[first, 'A_VALUE.USE_INDEX'], [terms.at(-1)!]],
      explanation: `The first pass reads the value stored in arr[${first}].` }
    return { code, shape, operands, prompt: 'What is sum after the loop?', answer: terms.reduce((sum, value) => sum + value, initial),
      wrong: [[terms.at(-1)!, 'A_ACCUM.REPLACE'], [indices.reduce((sum, i) => sum + i, initial), 'A_ACCUM.ADD_INDEX']],
      explanation: 'Add each visited cell’s value to the initial sum.' }
  }
  const temp = cells[alternate ? 2 : 1]
  const update = writeIndex(cells, 1, cells[0] + 1)
  const copied = alternate ? writeIndex(cells, 2, cells[0]) : writeIndex(update, 2, update[1])
  const after = alternate ? writeIndex(writeIndex(copied, 0, cells[1]), 1, temp) : writeIndex(copied, 0, temp)
  const code = sample(alternate ? [start, 'int temp = arr[2];', 'arr[2] = arr[0];', 'arr[0] = arr[1];', 'arr[1] = temp;']
    : [start, 'int temp = arr[1];', 'arr[1] = arr[0] + 1;', 'arr[2] = arr[1];', 'arr[0] = temp;'])
  const shape = alternate ? 'rotate-three-cells' : 'save-and-dependent-copy'
  if (skill === 'A_WRITE') return { code, shape, operands: cells, prompt: 'What is the array just after the assignment to arr[2]?',
    answer: arrayRow(copied), wrong: [[arrayRow(alternate ? writeIndex(cells, 0, cells[2]) : writeIndex(update, 0, copied[2])), 'A_WRITE.WRONG_CELL'],
      alternate ? [arrayRow(cells)] : [arrayRow(writeIndex(update, 2, cells[1])), 'A_WRITE.STALE_READ']],
    explanation: 'Read the value on the right at this line, then write only to index 2.' }
  return { code, shape, operands: cells, prompt: 'What is the final array?',
    answer: arrayRow(after), wrong: [[arrayRow(writeIndex(after, alternate ? 1 : 0, copied[2])), 'A_SWAP.LOSE_VALUE'], [arrayRow(copied)]],
    explanation: 'The last assignment uses the value saved in temp before any cell changed.' }
}

export function memoryTransfer(family: 'address' | 'alias' | 'reference', skill: Skill, variant: number, alternate: boolean): Query {
  const cells = { a: 12 + variant * 3, b: 23 + variant * 3 }
  const start = `int a = ${cells.a}, b = ${cells.b};`
  const offset = 2 + variant % 3
  const operands = [cells.a, cells.b, offset]
  const target = alternate ? 'b' : 'a'
  const other = alternate ? 'a' : 'b'
  if (family === 'address') {
    const updated = cells[other] + offset
    const code = sample(alternate ? [start, 'int* p = &b;', `b = a + ${offset};`, 'int result = *p;']
      : [start, 'int* p = &a;', 'int saved = *p;', `*p = b + ${offset};`, 'int result = saved + *p;'])
    const shape = alternate ? 'read-after-direct-write' : 'saved-plus-indirect-write'
    if (skill === 'P_ADDRESS') return { code, shape, operands, prompt: 'What does p contain after the last line of the body?',
      answer: addressLabel(target), wrong: [[`Value ${updated}`, 'P_ADDRESS.VALUE'], [addressLabel(other)]],
      explanation: 'The variable’s value changes, while p keeps the address it received during initialization.' }
    return { code, shape, operands, prompt: 'What value is stored in result?', answer: alternate ? updated : cells.a + updated,
      wrong: [[alternate ? cells.a : cells.a + cells.b, 'P_DEREF.WRONG_TARGET'], [alternate ? cells.b : updated]],
      explanation: alternate ? 'Dereference p after b changes.' : 'Add the saved old value of a to the new value read through p.' }
  }
  if (family === 'alias') {
    const p = 'a', q = 'b'
    const sequence = alternate ? [start, 'int* p = &b;', 'int* q = p;', 'p = &a;', `*q += ${offset};`, `*p = *q + ${offset};`]
      : [start, 'int* p = &a;', 'int* q = p;', `*p += ${offset};`, 'q = &b;', `*q += ${offset};`]
    const after = alternate ? { a: cells.b + offset * 2, b: cells.b + offset } : { a: cells.a + offset, b: cells.b + offset }
    const code = sample(sequence)
    const shape = alternate ? 'split-and-copy-updated' : 'increment-before-and-after-split'
    if (skill === 'P_ADDRESS' || skill === 'P_ALIAS') {
      const pointing = skill === 'P_ADDRESS' ? p : target
      return { code, shape, operands,
        prompt: skill === 'P_ADDRESS' ? 'What is stored in p when the body ends?' : 'What did q receive on the line int* q = p?',
        answer: addressLabel(pointing), wrong: [[`Value ${skill === 'P_ADDRESS' ? after[p] : cells[target]}`,
          skill === 'P_ADDRESS' ? 'P_ADDRESS.VALUE' : 'P_ALIAS.COPY_VALUE'], [addressLabel(pointing === 'a' ? 'b' : 'a')]],
        explanation: 'The pointer stores a cell address. Copying a pointer copies that address.' }
    }
    if (skill === 'P_REASSIGN') return { code, shape, operands, prompt: 'Which variables do p and q point to at the end?',
      answer: `p → ${p}; q → ${q}`, wrong: [[alternate ? 'p → a; q → a' : 'p → b; q → b', 'P_REASSIGN.MOVE_ALIAS'], ['p → b; q → a']],
      explanation: 'Reassignment changes only the named pointer.' }
    const wrong = alternate ? { a: cells.a, b: after.a } : { a: after.a + offset, b: cells.b }
    return { code, shape, operands, prompt: 'What are the final values of a and b?', answer: memoryRow(after),
      wrong: [[memoryRow(wrong), 'P_DEREF.WRONG_TARGET'], [memoryRow(cells)]],
      explanation: 'Follow the binding at each write. Both cells have been assigned through different pointers.' }
  }
  const functions = [`void copy(int x) { x += ${offset}; }`, `void update(int& x) { x += ${offset}; }`]
  const bound = alternate ? 'b' : 'a'
  const read = alternate ? 'a' : 'b'
  const assigned = replaceCell(cells, bound, cells[read])
  const affected = alternate ? bound : read
  const after = replaceCell(assigned, affected, assigned[affected] + offset)
  const pass = alternate ? 'copy(r);' : 'copy(a);'
  const ref = alternate ? 'update(r);' : 'update(b);'
  const code = sample([start, `int& r = ${bound};`, `r = ${read};`, ...(alternate ? [ref, pass] : [pass, ref])], functions)
  const shape = alternate ? 'reference-call-before-copy' : 'copy-before-reference-call'
  if (skill === 'P_REFERENCE') return { code, shape, operands, prompt: 'Which variable does r name after both calls?',
    answer: bound, wrong: [[read, 'P_REFERENCE.REBIND'], ['A separate local value']],
    explanation: 'Assignment and function calls do not change the variable to which r was originally bound.' }
  if (skill === 'P_VALUE_PARAM') {
    const before = alternate ? after : assigned
    const passed = alternate ? bound : 'a'
    return { code, shape, operands, prompt: 'What are a and b immediately after copy returns?', answer: memoryRow(before),
      wrong: [[memoryRow(replaceCell(before, passed, before[passed] + offset)), 'P_VALUE_PARAM.COPY_BACK'], [memoryRow(cells)]],
      explanation: 'Changing a value parameter affects the local copy. No value is copied back.' }
  }
  return { code, shape, operands, prompt: 'What are a and b when the body ends?', answer: memoryRow(after),
    wrong: [[memoryRow(assigned), 'P_REF_PARAM.LOCAL_COPY'], [memoryRow(replaceCell(assigned, read === affected ? bound : read, assigned[affected] + offset))]],
    explanation: 'Changing a reference parameter updates the caller cell it names.' }
}

export function transferBank(trialId: string, topic: ProductItem['topic'], skills: readonly Skill[],
  scenario: (skill: Skill, variant: number, alternate: boolean) => Query): ProductItem[] {
  const [, category] = trialId.split('.')
  return skills.flatMap((primary, group) => [0, 1, 2].map((offset) => {
    const { code, shape, operands, prompt, answer, wrong, explanation } = scenario(primary, group * 3 + offset, offset === 1)
    const choices = traceChoices(answer, wrong)
    if (choices.length !== 3) throw new Error(`Invalid transfer template: ${trialId}/${primary}/${offset}`)
    const mistakes = Object.fromEntries(choices.flatMap(({ mistakeTag }, i) => mistakeTag ? [[i, mistakeTag]] : []))
    return {
      id: `MT-${trialId}-T-${primary}-${offset}`, topic, primary, code, prompt, explanation,
      answers: choices.map(({ label }) => label), correct: 0, mistakes, tags: [...new Set(Object.values(mistakes))],
      questionFamily: `${trialId}/${shape}`, signature: [topic, category, shape, ...operands].join('/'),
      templateId: shape, contentVersion: 3, difficulty: 1,
    }
  }))
}
