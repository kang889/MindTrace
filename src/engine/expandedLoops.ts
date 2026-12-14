import { trace } from './trace'
import type { ExpandedLoopConfig, LoopState, Program } from './types'

export function buildExpandedLoop(config: ExpandedLoopConfig): Program {
  if (config.kind === 'nested') {
    const { outerStart, outerCount, innerCount } = config
    const stop = outerStart + outerCount
    const shape = { kind: 'nested', outerStart, outerCount, innerCount } as const
    const run = trace<LoopState>(config, { topic: 'loops', phase: 'CHECK', i: outerStart, sum: 0, iterations: 0, detail: shape })
    const code = ['int count = 0;', `for (int i = ${outerStart}; i < ${stop}; ++i) {`,
      `    for (int j = 0; j < ${innerCount}; ++j) {`, '        ++count;', '    }', '}']
    for (let i = outerStart; i < stop; i++) {
      run.add({ ...run.state, i, phase: 'BODY', detail: { ...shape, j: 0 } }, 3, 'L_NESTED_RESET',
        `What starts the inner loop when i = ${i}?`, ['Set j to 0', 'Keep the previous j', 'Increase i again'],
        'Each outer pass enters the inner for statement and runs its initialiser again.',
        i === outerStart ? undefined : 'L_NESTED_RESET.KEEP_J', 'update')
      for (let j = 0; j < innerCount; j++) {
        const count = run.state.iterations + 1
        run.add({ ...run.state, sum: count, iterations: count, detail: { ...shape, j: j + 1 } }, 4, 'L_NESTED_ORDER',
          `The body runs at i = ${i}, j = ${j}. Which counter updates next?`,
          ['Increase j', 'Increase i', 'Reset both counters'],
          'Finish the inner body and update j. The outer counter waits until the inner loop ends.', 'L_NESTED_ORDER.OUTER_EARLY', 'update')
      }
      run.add({ ...run.state, i: i + 1, phase: 'CHECK', detail: { ...shape, j: innerCount } }, 3, 'L_NESTED_ORDER',
        `What follows the failed j < ${innerCount} check at i = ${i}?`,
        ['Leave the inner loop and update i', 'Run another inner body', 'Stop both loops immediately'],
        'The inner condition is false. Leave the inner loop, then update the outer counter before its next check.', undefined, 'update')
    }
    run.add({ ...run.state, phase: 'DONE' }, 2, 'L_NESTED_COUNT', 'How many times did ++count run?',
      [run.state.iterations, outerCount === run.state.iterations ? outerCount + 1 : outerCount, run.state.iterations + 2],
      `The inner body ran ${run.state.iterations} times in total. Only its executions change count.`, innerCount === 1 ? undefined : 'L_NESTED_COUNT.OUTER_ONLY')
    return { config, code, steps: run.steps, result: run.state.iterations }
  }

  const { start, count, trigger, action } = config
  const detail = { kind: 'control', trigger, action } as const
  const stop = start + count
  const run = trace<LoopState>(config, { topic: 'loops', phase: 'CHECK', i: start, sum: 0, iterations: 0, detail })
  const code = ['int sum = 0;', `for (int i = ${start}; i < ${stop}; ++i) {`, `    if (i == ${trigger}) ${action};`, '    sum += i;', '}']
  for (let i = start; i < stop; i++) {
    const triggered = i === trigger
    const exit = triggered && action === 'break'
    const skip = triggered && action === 'continue'
    run.add({ ...run.state, phase: exit ? 'DONE' : skip ? 'UPDATE' : 'BODY', detail: { ...detail, skipped: skip } },
      3, 'L_CONTROL_FLOW', `At i = ${i}, what happens just after the if check?`,
      exit ? ['Exit the loop', 'Skip to the update', 'Add i to sum']
        : skip ? ['Skip to the update', 'Exit the loop', 'Add i to sum'] : ['Add i to sum', 'Skip to the update', 'Exit the loop'],
      exit ? 'break exits the loop at once, before the remaining body and the update.'
        : skip ? 'continue skips the remaining body. The for update still runs.' : 'The condition is false. The body goes on to add i.',
      exit ? 'L_CONTROL_FLOW.EXIT_AS_SKIP' : skip ? 'L_CONTROL_FLOW.SKIP_AS_EXIT' : undefined, 'update')
    if (exit) break
    if (!skip) {
      const sum = run.state.sum
      run.add({ ...run.state, phase: 'UPDATE', sum: sum + i, iterations: run.state.iterations + 1 }, 4,
        'L_CONTROL_FLOW', `What is sum after adding i = ${i}?`, [sum + i, sum, sum + i + 1],
        `The body adds ${i} to the previous sum ${sum}.`)
    }
    run.add({ ...run.state, phase: 'CHECK', i: i + 1, detail }, 2, 'L_CONTROL_UPDATE',
      `What is the counter after the for update at i = ${i}?`, [i + 1, i, i + 2],
      skip ? 'continue goes to ++i, then the loop checks its condition again.' : 'The for update adds one before the next condition check.',
      'L_CONTROL_UPDATE.RECHECK', 'update')
  }
  if (run.state.phase !== 'DONE') {
    run.add({ ...run.state, phase: 'DONE' }, 2, 'L_CONTROL_FLOW', `What happens at i = ${stop}?`,
      ['Exit the loop', 'Add i to sum', 'Run the update again'], 'The for condition is false, so the body and update do not run.', undefined, 'update')
  }
  return { config, code, steps: run.steps, result: run.state.sum }
}
