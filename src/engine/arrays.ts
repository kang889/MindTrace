import { trace } from './trace'
import type { ArrayConfig, ArrayState, Program } from './types'

export function buildArray(config: ArrayConfig): Program {
  const { values, index, other, probe, value, family } = config
  const start: ArrayState = { topic: 'arrays', phase: family === 'index' ? 'ACCESS' : family === 'traverse' ? 'VISIT' : 'WRITE',
    values, index: family === 'traverse' ? 0 : index, sum: family === 'traverse' ? value : undefined }
  const run = trace(config, start)
  const code = [`int arr[${values.length}] = {${values.join(', ')}};`]
  const change = (at: number, replacement: number) => run.state.values.map((cell, i) => i === at ? replacement : cell)
  const row = (cells: readonly number[]) => `[${cells.join(', ')}]`

  if (family === 'index') {
    code.push(`int result = arr[${index}];`, `// Would arr[${probe}] be valid?`)
    run.add({ ...start, phase: 'BOUNDARY', index: probe, result: values[index] }, 2, 'A_INDEX', `What value does arr[${index}] return?`,
      [values[index], index, values[other]], `Index ${index} selects the cell that holds ${values[index]}.`, 'A_INDEX.USE_INDEX')
    const valid = probe >= 0 && probe < values.length
    run.add({ ...run.state, phase: 'DONE' }, 3, 'A_BOUNDS', `Is index ${probe} valid for this array?`,
      [valid ? 'Valid index' : 'Invalid index', valid ? 'Invalid index' : 'Valid index', 'Depends on the stored values'],
      `Only indices 0 through ${values.length - 1} are valid. This check does not access the array.`, 'A_BOUNDS.WRONG_RANGE')
  } else if (family === 'traverse') {
    code.push(`int sum = ${value};`, `for (int i = 0; i < ${values.length}; ++i) {`, '    sum += arr[i];', '}')
    for (const [i, element] of values.entries()) {
      run.add({ ...run.state, phase: 'VALUE', index: i }, 3, 'A_TRAVERSE', `With i = ${i}, which element does this pass visit?`,
        [`arr[${i}]`, `arr[${i + 1}]`, 'Exit the loop'], `The check passes at i = ${i}. The current cell is arr[${i}].`, 'A_TRAVERSE.SKIP')
      run.add({ ...run.state, phase: 'ACCUMULATE', result: element }, 4, 'A_VALUE', `What does arr[${i}] contribute?`,
        [element, i, values[(i + 1) % values.length]], `The expression arr[i] supplies the stored value ${element}, not the index ${i}.`, 'A_VALUE.USE_INDEX')
      const sum = run.state.sum!
      run.add({ ...run.state, phase: 'VISIT', index: i + 1, sum: sum + element }, 4, 'A_ACCUM', `What is sum just after adding arr[${i}]?`,
        [sum + element, element, sum + i], `Add ${element} to the old sum ${sum}. The for update then advances i.`, 'A_ACCUM.REPLACE')
    }
    run.add({ ...run.state, phase: 'DONE' }, 3, 'A_TRAVERSE', `What happens when i reaches ${values.length}?`,
      ['Exit the loop', `arr[${values.length}]`, 'Reset i and repeat'], 'The condition is false. Leave the loop without accessing another cell.', 'A_TRAVERSE.SKIP')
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
