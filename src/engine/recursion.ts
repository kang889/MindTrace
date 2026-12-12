import { orderChoices, valueChoices } from './types'
import type { Choice, Decision, Frame, Program, RecursionConfig, RecursiveState, Step } from './types'

const frame = (n: number): Frame => ({ frameId: `f-${n}`, n, stage: 'ENTER' })
const invocation = (n: number) => `f(${n})`

function returning(frames: readonly Frame[], token: number, chooseReceiver = true): RecursiveState {
  if (chooseReceiver && frames.length >= 3) return { topic: 'recursion', frames, token, phase: 'RECEIVER' }
  if (frames.length === 1) return { topic: 'recursion', frames: [], token, phase: 'DONE' }
  const parent = frames[frames.length - 2]
  const updated: Frame = { ...parent, childResult: token, stage: 'COMBINE' }
  return { topic: 'recursion', frames: [...frames.slice(0, -2), updated], token, phase: 'COMBINE' }
}

export function buildRecursion(config: RecursionConfig): Program {
  const { n: input, base, baseValue, combine } = config
  const operator = combine === 'add' ? '+' : '*'
  const code = [
    'int f(int n) {',
    `    if (n == ${base}) return ${baseValue};`,
    `    return n ${operator} f(n - 1);`,
    '}',
    `// Trace ${invocation(input)}`,
  ]
  const steps: Step[] = []
  let state: RecursiveState = { topic: 'recursion', frames: [frame(input)], phase: 'ENTER' }
  const advance = (next: RecursiveState, decision: Omit<Decision, 'id'>) => {
    const index = steps.length
    steps.push({
      state, next, decision: {
        ...decision, id: `${config.variantId}/${index}`, options: orderChoices(decision.options, config.seed, index),
      },
    })
    state = next
  }

  while (state.phase !== 'DONE') {
    const { frames, phase, token } = state
    const active = frames[frames.length - 1]
    const { n, childResult } = active
    const atBase = n === base
    switch (phase) {
      case 'ENTER':
        advance({ ...state, phase: atBase ? 'BASE' : 'CALL' }, {
          line: 2, skill: 'R_BASE', prompt: `Does ${invocation(n)} return here or descend?`,
          expectedChoiceId: atBase ? 'base' : 'descend',
          options: [
            { id: 'base', label: 'Base altar', payload: 'base', prop: 'base', mistakeTag: atBase ? undefined : 'R_BASE.MISSED' },
            { id: 'descend', label: 'Descend', payload: 'descend', prop: 'descend', mistakeTag: atBase ? 'R_BASE.MISSED' : undefined },
          ],
          check: { prompt: `Is ${n} == ${base} true?`, options: ['True', 'False'], correct: atBase ? 0 : 1 },
          explanation: atBase ? `${n} == ${base} is true. This call returns without making a child call.`
            : `${n} == ${base} is false. Execution reaches the recursive call.`,
          preview: `${n} == ${base} → ${atBase ? 'base return' : 'descend'}`,
          effect: atBase ? 'Base altar activated.' : 'Portal ready. Choose the child argument.',
        })
        break
      case 'CALL':
        advance({ topic: 'recursion', phase: 'ENTER', frames: [...frames.slice(0, -1), { ...active, stage: 'WAIT_CHILD' }, frame(n - 1)] }, {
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
        advance(returning(frames, baseValue), {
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
        const options: Choice[] = [parent, ...olderFrames].map((receiver) => ({
          id: receiver.frameId, label: invocation(receiver.n), payload: receiver.n, prop: 'return',
          mistakeTag: receiver === parent ? undefined : 'R_LIFO.SKIP_CALLER',
        }))
        advance(returning(frames, token, false), {
          line: atBase ? 2 : 3, skill: 'R_LIFO', prompt: `Which waiting frame receives the token ${token}?`,
          expectedChoiceId: parent.frameId, options,
          check: { prompt: 'Who receives the value from the active frame first?', options: ['Its immediate caller', 'An older waiting caller'], correct: 0 },
          explanation: `${invocation(parent.n)} made this call. A return removes one frame and resumes its immediate caller.`,
          preview: `${invocation(n)} → ${invocation(parent.n)} carries ${token}`,
          effect: `Returned to ${invocation(parent.n)} with ${token}.`,
        })
        break
      }
      case 'COMBINE': {
        if (childResult === undefined) throw new Error('A frame cannot combine before its child returns')
        const total = combine === 'add' ? n + childResult : n * childResult
        if (Math.abs(total) > 999) throw new Error('Return exceeds the supported range')
        const alternative = combine === 'add' ? n * childResult : n + childResult
        const distractors: [number, string?][] = [[n, 'R_RETURN.IGNORE_CHILD'], [childResult, 'R_RETURN.IGNORE_LOCAL']]
        if (alternative !== n && alternative !== childResult) distractors.push([alternative])
        advance(returning(frames, total), {
          line: 3, skill: 'R_RETURN', prompt: 'Combine this frame’s n with its child’s return.',
          expectedChoiceId: String(total),
          options: valueChoices(total, distractors, 'rune', (value) => `Return ${value}`),
          check: {
            prompt: 'Which expression produces the return token?', options: [`Local n ${operator} child return`, 'Local n alone', 'Child return alone'], correct: 0,
            corrections: {
              1: `Using only local n drops the child’s return of ${childResult}. The expression uses both values.`,
              2: `Using only the child’s return drops this frame’s n, which is ${n}. The expression uses both values.`,
            },
          },
          explanation: `${invocation(n)} still has its own n. The return expression combines it with the child’s value.`,
          preview: `${n} ${operator} ${childResult} → ${total}`,
          effect: `Frame ${invocation(n)} produced ${total}.`,
        })
        break
      }
    }
  }
  return { config, code, steps, result: state.token ?? 0 }
}
