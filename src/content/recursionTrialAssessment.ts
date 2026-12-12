import { linearSource } from '../engine/recursion'
import { branchSource, tailSource } from '../engine/recursiveForms'
import { signature } from '../engine/signature'
import type { RecursiveConfig, Skill } from '../engine/types'
import type { ProductItem } from './assessmentForms'
import { branchTrial, linearTrial, tailTrial } from './recursiveTrials'

function item(config: RecursiveConfig, primary: Skill, index: number, prompt: string,
  answers: readonly (string | number)[], explanation: string, mistakes: ProductItem['mistakes'] = {}): ProductItem {
  const code = config.family === 'tail' ? tailSource(config)
    : config.family === 'branching' ? branchSource(config) : linearSource(config)
  return {
    id: `MT-${config.templateId}-${primary}-${index + 1}`, topic: 'recursion', primary, code, prompt,
    answers: answers.map(String), correct: 0, explanation, mistakes, tags: Object.values(mistakes),
    signature: signature(config), templateId: config.templateId, contentVersion: 2, difficulty: 1,
  }
}

export const linearItems = [
  ...[4, 5, 6].map((base, i) => item(linearTrial(0, base), 'R_BASE', i, 'What does f(0) do on line 2?',
    [`Return ${base}`, 'Continue because n is not 1', 'Return 0', 'Continue because multiplying by n comes first'],
    `0 is less than or equal to 1, so the function returns ${base} before reaching the recursive call.`,
    { 1: 'R_BASE.AS_EQUAL_ONE', 3: 'R_BASE.MISSED' })),
  ...[3, 4, 5].map((n, i) => item(linearTrial(n, 4), 'R_CALL', i, 'What argument does the first recursive call receive?',
    [n - 1, n, n + 1], `The expression n - 1 passes ${n - 1}. The caller still has n = ${n}.`,
    { 1: 'R_CALL.UNCHANGED_ARG', 2: 'R_CALL.INCREASED_ARG' })),
  ...[[3, 10], [4, 30], [5, 120]].map(([n, child], i) => item(linearTrial(n, 5), 'R_RETURN', i, `What value does f(${n}) return?`,
    [n * child, n, child, n + child], `The child returns ${child}. The caller multiplies it by its local n = ${n} to return ${n * child}.`,
    { 1: 'R_RETURN.IGNORE_CHILD', 2: 'R_RETURN.IGNORE_LOCAL', 3: 'R_RETURN.ADD_INSTEAD' })),
  ...[[4, 6], [5, 6], [5, 3]].map(([n, base], i) => item(linearTrial(n, base), 'R_LIFO', i,
    'Which call first receives the value returned by f(1)?', ['f(2)', 'f(3)', 'f(4)'],
    'Only f(2) made the call to f(1). The return resumes f(2) before any older caller.',
    { 1: 'R_LIFO.SKIP_CALLER', 2: 'R_LIFO.SKIP_CALLER' })),
]

export const tailItems = [
  ...[24, 25, 26].map((acc, i) => item(tailTrial(0, acc), 'R_BASE', i, `What does f(0, ${acc}) do?`,
    [`Return ${acc}`, 'Call f again', 'Return 0'], `When n equals 0, the base case returns the local accumulator of ${acc}.`,
    { 1: 'R_BASE.MISSED' })),
  ...[24, 25, 26].map((acc, i) => {
    const n = i + 1
    return item(tailTrial(n, acc), 'R_TAIL_ARGS', i, 'Which call does line 3 make first?',
      [`f(${n - 1}, ${acc + n})`, `f(${n - 1}, ${acc})`, `f(${n - 1}, ${n})`],
      `Compute n - 1 and acc + n from the caller’s original arguments. The new accumulator is ${acc} + ${n}.`,
      { 1: 'R_TAIL_ARGS.KEEP_ACC', 2: 'R_TAIL_ARGS.REPLACE_ACC' })
  }),
  ...[[2, 27, 30], [3, 28, 34], [4, 29, 39]].map(([n, acc, child], i) => item(tailTrial(n, acc), 'R_TAIL_RETURN', i,
    `The first child returns ${child}. What does the initial call return?`, [child, child + n, acc],
    `The return expression is just the call. The original invocation returns the child’s ${child} unchanged.`,
    { 1: 'R_TAIL_RETURN.ADD_AGAIN' })),
]

export const branchItems = [
  ...[6, 7, 8].map((offset, i) => {
    const n = i % 2
    return item(branchTrial(n, offset), 'R_BASE', i, `What does fib(${n}) do on line 2?`,
      [`Return ${n + offset}`, 'Call fib again', `Return ${n}`], `The base condition is true. This call returns ${n} + ${offset}.`,
      { 1: 'R_BASE.MISSED' })
  }),
  ...[6, 7, 8].map((offset, i) => item(branchTrial(3, offset), 'R_BRANCH_ORDER', i,
    'Which calls does the initial fib(3) make directly, and in which order?',
    ['fib(2), then fib(1)', 'fib(1), then fib(2)', 'Only fib(2)'],
    'The first statement waits for fib(2) to return into a. The next statement calls fib(1) to get b.',
    { 1: 'R_BRANCH_ORDER.SECOND_EARLY', 2: 'R_BRANCH_ORDER.SKIP_SECOND' })),
  ...[[6, 20, 13], [7, 23, 15], [8, 26, 17]].map(([offset, a, b], i) => item(branchTrial(4, offset), 'R_BRANCH_RESULT', i,
    `At line 5 in the initial call, a is ${a} and b is ${b}. What is returned?`,
    [a + b, b, 2 * b], `The call adds its saved values ${a} and ${b}. Assigning b leaves a unchanged.`,
    { 1: 'R_BRANCH_RESULT.DROP_FIRST', 2: 'R_BRANCH_RESULT.OVERWRITE_FIRST' })),
  ...[[4, 9, 3], [3, 9, 2], [3, 5, 2]].map(([n, offset, visits], i) => item(branchTrial(n, offset), 'R_BRANCH_FRAME', i,
    `How many separate calls to fib(1) occur while tracing fib(${n})?`, [visits, 1, visits + 1],
    `Tracing both child statements reaches fib(1) ${visits} times. Each visit is a new invocation.`,
    { 1: 'R_BRANCH_FRAME.REUSE_CALL' })),
]
