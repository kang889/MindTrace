import { callLabel, invocationTrace } from './invocations'
import { valueChoices } from './types'
import type { BranchConfig, Choice, Decision, Frame, InvocationArgs, TailConfig } from './types'

export function tailSource({ n, acc }: TailConfig) {
  return [
    'int f(int n, int acc) {',
    '    if (n == 0) return acc;',
    '    return f(n - 1, acc + n);',
    '}',
    `// Trace ${callLabel({ n, acc })}`,
  ]
}

export function branchSource({ n, offset }: BranchConfig) {
  return [
    'int fib(int n) {',
    `    if (n <= 1) return ${offset ? `n + ${offset}` : 'n'};`,
    '    int a = fib(n - 1);',
    '    int b = fib(n - 2);',
    '    return a + b;',
    '}',
    `// Trace fib(${n})`,
  ]
}

function baseCheck(frame: Frame, condition: string, matches: boolean): Omit<Decision, 'id'> {
  return {
    line: 2, skill: 'R_BASE', prompt: `Does ${frame.label} return here or descend?`,
    expectedChoiceId: matches ? 'base' : 'descend',
    options: [
      { id: 'base', label: 'Base altar', payload: 'base', prop: 'base' },
      { id: 'descend', label: 'Descend', payload: 'descend', prop: 'descend', mistakeTag: matches ? 'R_BASE.MISSED' : undefined },
    ],
    check: { prompt: `Is ${condition} true?`, options: ['True', 'False'], correct: matches ? 0 : 1 },
    explanation: matches ? `${condition} is true. This call takes the base return.`
      : `${condition} is false. This call reaches the first recursive statement.`,
    preview: `${condition} → ${matches ? 'base return' : 'descend'}`,
    effect: matches ? 'Base altar activated.' : 'Portal ready.',
  }
}

function baseReturn(value: number, expression: string, alternate: number): Omit<Decision, 'id'> {
  return {
    line: 2, skill: 'R_BASE', prompt: 'What value does this base case return?',
    expectedChoiceId: String(value),
    options: valueChoices(value, [[alternate], [value + 1], [value + 2]], 'base', (option) => `Return ${option}`),
    explanation: `Read the base return using this call’s local values. ${expression} gives ${value}.`,
    preview: `return ${expression} → ${value}`,
    effect: `Base returned ${value}.`,
  }
}

const option = (id: string, label: string, prop: Choice['prop'], mistakeTag?: string): Choice =>
  ({ id, label, payload: id, prop, mistakeTag })

export function buildTail(config: TailConfig) {
  const trace = invocationTrace(config, { n: config.n, acc: config.acc })
  const { advance, move, call, returning } = trace
  while (trace.state.phase !== 'DONE') {
    const { phase, frames } = trace.state
    const frame = frames.at(-1)!
    const { n, acc } = frame.args
    if (acc === undefined) throw new Error('Tail call requires both arguments')
    switch (phase) {
      case 'ENTER':
        advance(move(n === 0 ? 'BASE' : 'CALL', n === 0 ? 2 : 3), baseCheck(frame, `${n} == 0`, n === 0))
        break
      case 'BASE':
        advance(returning(acc), baseReturn(acc, 'acc', n))
        break
      case 'CALL': {
        const args = { n: n - 1, acc: acc + n }
        const correct = callLabel(args)
        const keep = callLabel({ n: n - 1, acc })
        const replace = callLabel({ n: n - 1, acc: n })
        const options = [
          option(correct, correct, 'descend'),
          option(keep, keep, 'descend', keep === replace ? undefined : 'R_TAIL_ARGS.KEEP_ACC'),
        ]
        if (replace !== correct && replace !== keep) options.push(option(replace, replace, 'descend', 'R_TAIL_ARGS.REPLACE_ACC'))
        advance(call(args, 'child', 'COMBINE', 3), {
          line: 3, skill: 'R_TAIL_ARGS', prompt: 'Which pair of arguments goes to the child?',
          expectedChoiceId: correct, options,
          check: {
            prompt: 'How does the child get its accumulator?', options: ['Add n to acc', 'Keep acc as it is', 'Replace acc with n'], correct: 0,
            corrections: { 1: `Passing acc alone loses this call’s n = ${n}.`, 2: `Passing n alone drops the running total of ${acc}.` },
          },
          explanation: `The child gets ${n} - 1 and ${acc} + ${n}. The caller keeps n = ${n} and acc = ${acc} while waiting.`,
          preview: `${frame.label} → ${correct}`,
          effect: `Descended to ${correct}.`,
        })
        break
      }
      case 'COMBINE': {
        const child = frame.childResults.child
        if (child === undefined) throw new Error('Tail return requires a child result')
        advance(returning(child), {
          line: 3, skill: 'R_TAIL_RETURN', prompt: 'The child has returned. What does this call return?',
          expectedChoiceId: String(child),
          options: valueChoices(child, [[child + n, 'R_TAIL_RETURN.ADD_AGAIN'], [child + n + 1]], 'rune', (value) => `Return ${value}`),
          check: {
            prompt: 'What happens after the child returns?', options: ['Return the child’s value unchanged', 'Add local n once more'], correct: 0,
            corrections: { 1: `The child received n as part of acc + n. Adding ${n} here would count it twice.` },
          },
          explanation: `The call is the whole return expression. The result ${child} passes back unchanged.`,
          preview: `Child returns ${child} → caller returns ${child}`,
          effect: `Returned ${child} unchanged.`,
        })
        break
      }
      default: throw new Error('Invalid tail recursion phase')
    }
  }
  return trace.program(tailSource(config))
}

export function buildBranch(config: BranchConfig) {
  const trace = invocationTrace(config, { n: config.n }, 'fib')
  const { advance, move, call, returning } = trace
  while (trace.state.phase !== 'DONE') {
    const { phase, frames } = trace.state
    const frame = frames.at(-1)!
    const { n } = frame.args
    const { a, b } = frame.childResults
    const first = a === undefined
    const line = first ? 3 : 4
    const args: InvocationArgs = { n: n - (first ? 1 : 2) }
    const label = callLabel(args, 'fib')
    const descend = () => first ? call(args, 'a', 'CALL', 4) : call(args, 'b', 'COMBINE', 5)
    switch (phase) {
      case 'ENTER':
        advance(move(n <= 1 ? 'BASE' : 'CALL', n <= 1 ? 2 : 3), baseCheck(frame, `${n} <= 1`, n <= 1))
        break
      case 'BASE':
        advance(returning(n + config.offset), baseReturn(n + config.offset, config.offset ? `n + ${config.offset}` : 'n', n))
        break
      case 'CALL': {
        const correct = first ? `Call ${label} for a` : `Call ${label} for b`
        const wrong = first ? `Call fib(${n - 2}) for b` : `Return a = ${a}`
        advance(trace.hasInvoked(args) ? move('NEW_INVOCATION', line) : descend(), {
          line, skill: 'R_BRANCH_ORDER', prompt: 'Which operation comes next?',
          expectedChoiceId: 'next-child',
          options: [option('next-child', correct, 'descend'), option('out-of-order', wrong, first ? 'descend' : 'rune',
            first ? 'R_BRANCH_ORDER.SECOND_EARLY' : 'R_BRANCH_ORDER.SKIP_SECOND')],
          check: { prompt: 'Which statement does C++ execute next?', options: [correct, wrong], correct: 0,
            corrections: { 1: first ? 'The assignment to a must finish before reaching the statement for b.'
              : 'The final return needs b as well as a. The assignment to b comes next.' } },
          explanation: first ? `Line 3 calls ${label} and waits for its return before executing line 4.`
            : `The first result stays in a = ${a}. Line 4 calls ${label} to obtain b.`,
          preview: first ? `Line 3 → ${label} for a` : `Keep a = ${a} → ${label} for b`,
          effect: first ? 'The first assignment begins.' : `Kept a = ${a} and began the second assignment.`,
        })
        break
      }
      case 'NEW_INVOCATION':
        advance(descend(), {
          line, skill: 'R_BRANCH_FRAME', prompt: `${label} has already run. What does this statement do?`,
          expectedChoiceId: 'new-call',
          options: [option('new-call', 'Start a new call', 'descend'),
            option('reuse-call', 'Reuse an earlier result', 'descend', 'R_BRANCH_FRAME.REUSE_CALL')],
          check: { prompt: 'What does a repeated argument mean here?', options: ['Another call with the same input', 'Skip calling and use a past result'], correct: 0,
            corrections: { 1: 'There is no look-up or saved result associated with that input. This statement calls fib again.' } },
          explanation: `This statement calls ${label} again. The new frame has its own place on the stack and its own return destination.`,
          preview: `${label} → new invocation for ${first ? 'a' : 'b'}`,
          effect: `Started a new ${label}.`,
        })
        break
      case 'COMBINE':
        if (a === undefined || b === undefined) throw new Error('Both child results are required')
        advance(returning(a + b), {
          line: 5, skill: 'R_BRANCH_RESULT', prompt: 'Use the two saved results. What does this call return?',
          expectedChoiceId: String(a + b),
          options: valueChoices(a + b, [[b, 'R_BRANCH_RESULT.DROP_FIRST'], [2 * b, 'R_BRANCH_RESULT.OVERWRITE_FIRST'], [a + b + 1]], 'rune',
            (value) => `Return ${value}`),
          check: { prompt: 'Which values belong in the return expression?',
            options: ['The saved a and b', 'Only b', 'Use b in place of a and b'], correct: 0,
            corrections: { 1: `Returning b alone drops a = ${a}.`, 2: `The second assignment writes b = ${b}. It leaves a = ${a} in this frame.` } },
          explanation: `The two calls filled separate slots. This frame adds a = ${a} and b = ${b}.`,
          preview: `${a} + ${b} → ${a + b}`,
          effect: `Frame ${frame.label} returned ${a + b}.`,
        })
        break
      default: throw new Error('Invalid branching recursion phase')
    }
  }
  return trace.program(branchSource(config))
}
