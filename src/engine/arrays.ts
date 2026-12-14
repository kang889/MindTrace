import { trace } from './trace'
import type { ArrayConfig, ArrayState, Program } from './types'

export const validIndex = (index: number, size: number) => index >= 0 && index < size
export const writeIndex = (cells: readonly number[], at: number, value: number) =>
  cells.map((cell, i) => i === at ? value : cell)
export const arrayRow = (cells: readonly number[]) => `[${cells.join(', ')}]`

export const indicesBetween = (start: number, end: number, step: 1 | -1) =>
  Array.from({ length: Math.abs(start - end) + 1 }, (_, i) => start + i * step)

function traversal(values: readonly number[], reverse: boolean, interior: boolean) {
  const step = reverse ? -1 : 1
  const start = reverse ? values.length - 1 : interior ? 1 : 0
  const end = reverse ? 0 : values.length - (interior ? 2 : 1)
  return { start, end, step, indices: indicesBetween(start, end, step) }
}

export function buildArray(config: ArrayConfig, legacyItems = false): Program {
  const { values, index, other, probe, value, family, shape } = config
  const walk = traversal(values, shape === 'reverse', shape === 'interior-slice')
  const start: ArrayState = { topic: 'arrays', phase: family === 'index' ? 'ACCESS' : family === 'traverse' ? 'VISIT' : 'WRITE',
    values, index: family === 'traverse' ? walk.start : family === 'index' && shape ? undefined : index, sum: family === 'traverse' ? value : undefined }
  const run = trace(config, start, !legacyItems)
  const code = [`int arr[${values.length}] = {${values.join(', ')}};`]
  const change = (at: number, replacement: number) => writeIndex(run.state.values, at, replacement)
  const row = arrayRow

  if (family === 'index') {
    const computed = shape === 'computed-read'
    const checkFirst = shape === 'check-then-read'
    const valid = validIndex(probe, values.length)
    const check = (line: number, next: ArrayState, prompt: string) => run.add(next, line, 'A_BOUNDS', prompt,
      [valid ? 'Valid index' : 'Invalid index', valid ? 'Invalid index' : 'Valid index', 'Depends on the stored values'],
      `Only indices 0 through ${values.length - 1} are valid. This check does not access the array.`, 'A_BOUNDS.WRONG_RANGE')
    if (computed) code.push(`int i = ${index - 1};`, 'int result = arr[i + 1];', `// Is i + (${probe - index + 1}) a valid index?`)
    else if (checkFirst) code.push(`int i = ${probe + 1};`, '// Is i - 1 a valid index?', `int result = arr[${values.length - 1} - ${values.length - 1 - index}];`)
    else code.push(`int result = arr[${index}];`, `// Would arr[${probe}] be valid?`)
    if (checkFirst) check(3, { ...start, phase: 'ACCESS' }, 'Is i − 1 valid for this array?')
    const expression = computed ? 'i + 1' : checkFirst ? `${values.length - 1} - ${values.length - 1 - index}` : String(index)
    const oneBased = index > 0 && !legacyItems
    const wrongValue = oneBased ? values[index - 1] : values[other]
    run.add({ ...run.state, phase: checkFirst ? 'DONE' : 'BOUNDARY', index: shape ? index : probe, result: values[index] },
      computed ? 3 : checkFirst ? 4 : 2, 'A_INDEX', `What value does arr[${expression}] return?`,
      [values[index], index, wrongValue], `Index ${index} selects the cell that holds ${values[index]}.`,
      ['A_INDEX.USE_INDEX', oneBased ? 'A_INDEX.ONE_BASED' : undefined])
    if (!checkFirst) check(computed ? 4 : 3, { ...run.state, phase: 'DONE' },
      computed ? `Is the index i + (${probe - index + 1}) valid for this array?` : `Is index ${probe} valid for this array?`)
  } else if (family === 'traverse') {
    const { start: first, end, step, indices } = walk
    const condition = shape === 'reverse' ? `i >= ${end}` : shape === 'interior-slice' ? `i <= ${end}` : `i < ${values.length}`
    code.push(`int sum = ${value};`, `for (int i = ${first}; ${condition}; ${step === 1 ? '++i' : '--i'}) {`, '    sum += arr[i];', '}')
    for (const i of indices) {
      const element = values[i]
      run.add({ ...run.state, phase: 'VALUE', index: i }, 3, 'A_TRAVERSE', `With i = ${i}, which element does this pass visit?`,
        [`arr[${i}]`, `arr[${i + step}]`, 'Exit the loop'], `The check passes at i = ${i}. The current cell is arr[${i}].`, 'A_TRAVERSE.SKIP')
      run.add({ ...run.state, phase: 'ACCUMULATE', result: element }, 4, 'A_VALUE', `What does arr[${i}] contribute?`,
        [element, i, values[(i + 1) % values.length]], `The expression arr[i] supplies the stored value ${element}, not the index ${i}.`, 'A_VALUE.USE_INDEX')
      const sum = run.state.sum!
      run.add({ ...run.state, phase: 'VISIT', index: i + step, sum: sum + element }, 4, 'A_ACCUM', `What is sum just after adding arr[${i}]?`,
        [sum + element, element, sum + i], `Add ${element} to the old sum ${sum}. The for update then advances i.`, ['A_ACCUM.REPLACE', legacyItems ? undefined : 'A_ACCUM.ADD_INDEX'])
    }
    const stop = end + step
    run.add({ ...run.state, phase: 'DONE' }, 3, 'A_TRAVERSE', `What happens when i reaches ${stop}?`,
      ['Exit the loop', `arr[${stop}]`, 'Reset i and repeat'], 'The condition is false. Leave the loop without accessing another cell.', 'A_TRAVERSE.SKIP')
  } else if (shape === 'dependent-write') {
    code.push(`arr[${index}] = ${value};`, `arr[${other}] = arr[${index}] + 1;`)
    const after = change(index, value)
    run.add({ ...start, index, values: after }, 2, 'A_WRITE', 'Which array results from the first assignment?',
      [row(after), row(change(other, value)), row(values)], 'The left subscript selects the only cell to change.', 'A_WRITE.WRONG_CELL')
    run.add({ ...run.state, index: other, values: change(other, value + 1), phase: 'DONE', result: value + 1 }, 3, 'A_WRITE',
      'Which array results from the second assignment?',
      [row(change(other, value + 1)), row(change(index, value + 1)), row(change(other, values[index] + 1))],
      `The right side reads the updated ${value}; only arr[${other}] receives the result.`, ['A_WRITE.WRONG_CELL', 'A_WRITE.STALE_READ'])
  } else if (shape === 'swap-only') {
    code.push(`int temp = arr[${other}];`, `arr[${other}] = arr[${index}];`, `arr[${index}] = temp;`)
    const saved = values[other]
    run.add({ ...start, phase: 'SWAP', index: other, temporary: saved }, 2, 'A_SWAP', 'What is saved in temp?',
      [saved, values[index], other], 'The temporary keeps the original value of the other cell.', 'A_SWAP.LOSE_VALUE')
    run.add({ ...run.state, values: change(other, values[index]) }, 3, 'A_WRITE', 'Where does the copy go?',
      [row(change(other, values[index])), row(change(index, saved)), row(values)], 'The left subscript is the destination.', 'A_WRITE.WRONG_CELL')
    run.add({ ...run.state, phase: 'DONE', index, values: change(index, saved), result: saved }, 4, 'A_SWAP', 'What is the final array?',
      [row(change(index, saved)), row(run.state.values), row(values)], 'Copy the saved value back to complete the swap.', 'A_SWAP.LOSE_VALUE')
  } else {
    const after = change(index, value)
    code.push(`arr[${index}] = ${value};`, `int temp = arr[${index}];`, `arr[${index}] = arr[${other}];`, `arr[${other}] = temp;`)
    run.add({ ...run.state, values: after, phase: 'SWAP' }, 2, 'A_WRITE', `What is the array just after arr[${index}] is assigned?`,
      [row(after), row(change(other, value)), row(values)], `Only arr[${index}] changes. Every other cell keeps its value.`, 'A_WRITE.WRONG_CELL')
    run.add({ ...run.state, temporary: value }, 3, 'A_SWAP', 'What value is saved in temp?',
      [value, values[index], after[other]], `Save the current value ${value} before overwriting arr[${index}].`, 'A_SWAP.LOSE_VALUE')
    const moved = change(index, after[other])
    run.add({ ...run.state, values: moved, index: other }, 4, 'A_SWAP', 'What is the array after copying the other cell?',
      [row(moved), row(after), row(change(other, value))], `Copy ${after[other]} into arr[${index}]. The previous value is still in temp.`, 'A_SWAP.LOSE_VALUE')
    run.add({ ...run.state, values: change(other, value), phase: 'DONE', result: value }, 5, 'A_SWAP', 'What is the final array after the swap?',
      [row(change(other, value)), row(moved), row(after)], `Write the saved value ${value} into arr[${other}] to finish the swap.`, 'A_SWAP.LOSE_VALUE')
  }
  return { config, code, steps: run.steps, result: run.state.sum ?? run.state.result ?? 0 }
}
