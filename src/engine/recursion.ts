import { valueChoices } from './types'
import { callLabel, invocationTrace } from './invocations'
import type { Choice, Frame, Program, RecursionConfig } from './types'

const invocation = (n: number) => callLabel({ n })

export function linearSource({ n, base, baseValue, combine, predicate }: RecursionConfig) {
  return [
    'int f(int n) {',
    `    if (n ${predicate === 'at-most-one' ? '<=' : '=='} ${base}) return ${baseValue};`,
    `    return n ${combine === 'add' ? '+' : '*'} f(n - 1);`,
    '}',
    `// Trace ${invocation(n)}`,
  ]
}

export function buildRecursion(config: RecursionConfig): Program {
  const { n: input, base, baseValue, combine } = config
  const operator = combine === 'add' ? '+' : '*'
  const predicate = config.predicate === 'at-most-one' ? '<=' : '=='
  const trace = invocationTrace(config, { n: input })
  const { advance, move, call, returning } = trace

  while (trace.state.phase !== 'DONE') {
    const { frames, phase, token } = trace.state
    const active = frames[frames.length - 1]
    const { n } = active.args
    const childResult = active.childResults.child
    const atBase = predicate === '<=' ? n <= base : n === base
    const condition = `${n} ${predicate} ${base}`
    const belowBoundary = predicate === '<=' && n === 0
    switch (phase) {
      case 'ENTER':
        advance(move(atBase ? 'BASE' : 'CALL', atBase ? 2 : 3), {
          line: 2, skill: 'R_BASE', prompt: `Does ${invocation(n)} return here or descend?`,
          expectedChoiceId: atBase ? 'base' : 'descend',
          options: [
            { id: 'base', label: 'Base altar', payload: 'base', prop: 'base', mistakeTag: atBase ? undefined : 'R_BASE.MISSED' },
            { id: 'descend', label: 'Descend', payload: 'descend', prop: 'descend',
              mistakeTag: belowBoundary ? 'R_BASE.AS_EQUAL_ONE' : atBase ? 'R_BASE.MISSED' : undefined },
          ],
          check: belowBoundary ? {
            prompt: 'Why does the base condition match when n is 0?', correct: 0,
            options: ['0 is less than 1', 'It matches only when n equals 1'],
            corrections: { 1: 'The operator <= includes values below 1 as well as 1 itself.' },
          } : { prompt: `Is ${condition} true?`, options: ['True', 'False'], correct: atBase ? 0 : 1 },
          explanation: atBase ? `${condition} is true. This call returns without making a child call.`
            : `${condition} is false. Execution reaches the recursive call.`,
          preview: `${condition} → ${atBase ? 'base return' : 'descend'}`,
          effect: atBase ? 'Base altar activated.' : 'Portal ready. Choose the child argument.',
        })
        break
      case 'CALL':
        advance(call({ n: n - 1 }, 'child', 'COMBINE', 3), {
          line: 3, skill: 'R_CALL', prompt: 'Choose the argument to send through the portal.',
          expectedChoiceId: String(n - 1),
          options: valueChoices(n - 1, [[n, 'R_CALL.UNCHANGED_ARG'], [n + 1, 'R_CALL.INCREASED_ARG'], [base]], 'descend', invocation),
          check: {
            prompt: 'Which argument expression is passed to f?', options: ['n - 1', 'n', 'n + 1'], correct: 0,
            corrections: {
              1: `Passing n would call ${invocation(n)} again. The code subtracts 1 and calls ${invocation(n - 1)}.`,
              2: `n + 1 would call ${invocation(n + 1)} and move away from the base case. The code calls ${invocation(n - 1)}.`,
            },
          },
          explanation: 'The child receives n - 1. The caller keeps its own n while waiting.',
          preview: `${invocation(n)} → ${invocation(n - 1)}`,
          effect: `Descended to ${invocation(n - 1)}.`,
        })
        break
      case 'BASE':
        advance(returning(baseValue, true), {
          line: 2, skill: 'R_BASE', prompt: 'Take the return token printed in the base clause.',
          expectedChoiceId: String(baseValue),
          options: valueChoices(baseValue, [[n], [baseValue + 1], [baseValue + 2]], 'base', (value) => `Return ${value}`),
          explanation: `The base clause explicitly returns ${baseValue}.`,
          preview: `return ${baseValue} → token ${baseValue}`,
          effect: `Base returned ${baseValue}.`,
        })
        break
      case 'RECEIVER': {
        if (token === undefined) throw new Error('A return needs a value')
        const parent = frames[frames.length - 2]
        const olderFrames = frames.slice(0, -2).reverse().slice(0, 2)
        const receiverId = (receiver: Frame) => config.family ? receiver.invocationId : `f-${receiver.args.n}`
        const options: Choice[] = [parent, ...olderFrames].map((receiver) => ({
          id: receiverId(receiver), label: receiver.label, payload: receiverId(receiver), prop: 'return',
          mistakeTag: receiver === parent ? undefined : 'R_LIFO.SKIP_CALLER',
        }))
        advance(returning(token), {
          line: atBase ? 2 : 3, skill: 'R_LIFO', prompt: `Which waiting frame receives the token ${token}?`,
          expectedChoiceId: receiverId(parent), options,
          check: { prompt: 'Who receives the value from the active frame first?', options: ['Its immediate caller', 'An older waiting caller'], correct: 0 },
          explanation: `${parent.label} made this call. A return removes one frame and resumes its immediate caller.`,
          preview: `${invocation(n)} → ${parent.label} carries ${token}`,
          effect: `Returned to ${parent.label} with ${token}.`,
        })
        break
      }
      case 'COMBINE': {
        if (childResult === undefined) throw new Error('A frame cannot combine before its child returns')
        const total = combine === 'add' ? n + childResult : n * childResult
        const alternative = combine === 'add' ? n * childResult : n + childResult
        const distractors: [number, string?][] = [[n, 'R_RETURN.IGNORE_CHILD'], [childResult, 'R_RETURN.IGNORE_LOCAL']]
        const distinguishMultiply = config.family === 'linear' && combine === 'multiply' && alternative !== total
          && alternative !== n && alternative !== childResult
        if (distinguishMultiply) {
          if (n % 2) distractors.reverse()
          distractors.unshift([alternative, 'R_RETURN.ADD_INSTEAD'])
        } else if (alternative !== n && alternative !== childResult) distractors.push([alternative])
        advance(returning(total, true), {
          line: 3, skill: 'R_RETURN', prompt: 'Combine this frame’s n with its child’s return.',
          expectedChoiceId: String(total),
          options: valueChoices(total, distractors, 'rune', (value) => `Return ${value}`),
          check: {
            prompt: 'Which expression produces the return token?', options: [`Local n ${operator} child return`, 'Local n alone', 'Child return alone',
              ...(distinguishMultiply ? ['Local n + child return'] : [])], correct: 0,
            corrections: {
              1: `Using only local n drops the child’s return of ${childResult}. The expression uses both values.`,
              2: `Using only the child’s return drops this frame’s n, which is ${n}. The expression uses both values.`,
              ...(distinguishMultiply ? { 3: `Adding gives ${alternative}. The * operator multiplies ${n} and ${childResult} to give ${total}.` } : {}),
            },
          },
          explanation: `${invocation(n)} still has its own n. The return expression combines it with the child’s value.`,
          preview: `${n} ${operator} ${childResult} → ${total}`,
          effect: `Frame ${invocation(n)} produced ${total}.`,
        })
        break
      }
      default: throw new Error('Invalid linear recursion phase')
    }
  }
  return trace.program(linearSource(config))
}
