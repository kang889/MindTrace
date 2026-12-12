import { orderChoices, valueChoices } from './types'
import type { Comparator, Decision, LoopConfig, LoopState, Program, Step } from './types'

const comparisons: Record<Comparator, (a: number, b: number) => boolean> = {
  '<': (a, b) => a < b,
  '<=': (a, b) => a <= b,
  '>': (a, b) => a > b,
  '>=': (a, b) => a >= b,
}

export function buildLoop(config: LoopConfig): Program {
  const { start, bound, compare, step, initialSum } = config
  const update = step === 1 ? 'i++' : step === -1 ? 'i--' : `i ${step > 0 ? '+=' : '-='} ${Math.abs(step)}`
  const code = [
    `int sum = ${initialSum};`,
    `for (int i = ${start}; i ${compare} ${bound}; ${update}) {`,
    '    sum += i;',
    '}',
    '// sum is available here',
  ]
  const steps: Step[] = []
  let state: LoopState = { topic: 'loops', phase: 'CHECK', i: start, sum: initialSum, iterations: 0 }

  const advance = (next: LoopState, decision: Omit<Decision, 'id'>) => {
    const index = steps.length
    steps.push({
      state, next, decision: {
        ...decision, id: `${config.variantId}/${index}`, options: orderChoices(decision.options, config.seed, index),
      },
    })
    state = next
  }

  while (true) {
    const { i, sum, iterations } = state
    const condition = comparisons[compare](i, bound)
    if (condition && iterations >= 5) throw new Error('Loop exceeds five iterations or fails to terminate')
    const comparison = `${i} ${compare} ${bound}`
    const equality = i === bound
    advance({ ...state, phase: condition ? 'BODY' : 'DONE' }, {
      line: 2, skill: equality ? 'L_BOUND' : 'L_STOP', prompt: 'Which gate does the condition open?',
      expectedChoiceId: condition ? 'body' : 'exit',
      options: [
        { id: 'body', label: 'Run body', payload: 'body', prop: 'body', mistakeTag: condition ? undefined : equality ? 'L_BOUND.EXCLUSIVE_AS_INCLUSIVE' : 'L_STOP.BODY_AFTER_FALSE' },
        { id: 'exit', label: 'Exit loop', payload: 'exit', prop: 'exit', mistakeTag: !condition ? undefined : equality ? 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE' : undefined },
      ],
      check: { prompt: `Is ${comparison} true?`, options: ['True', 'False'], correct: condition ? 0 : 1 },
      explanation: condition
        ? `${comparison} is true${equality ? ' because this comparison includes equality' : ''}. Execution enters the loop body.`
        : `${comparison} is false${equality ? ' because this comparison excludes equality' : ''}. Execution leaves the loop with sum = ${sum}.`,
      preview: `${comparison} → ${condition ? 'body' : 'exit'}`,
      effect: condition ? 'Body gate opened.' : `Loop finished with sum = ${sum}.`,
    })
    if (!condition) break

    const total = sum + i
    advance({ ...state, sum: total, phase: 'UPDATE' }, {
      line: 3, skill: 'L_ACCUM', prompt: 'Choose the new value for the accumulator chest.',
      expectedChoiceId: String(total),
      options: valueChoices(total, [[i, 'L_ACCUM.OVERWRITE'], [sum], [total + step]], 'chest', (value) => `sum = ${value}`),
      check: {
        prompt: 'What does sum += i do?', options: ['Add i to the old sum', 'Replace sum with i'], correct: 0,
        corrections: { 1: `Replacing sum with ${i} would discard the previous sum of ${sum}. The += operator keeps that value and adds ${i}.` },
      },
      explanation: 'The += operator adds i to the value already in the chest.',
      preview: `${sum} + ${i} → ${total}`,
      effect: `Chest updated to ${total}.`,
    })

    const nextI = i + step
    advance({ ...state, i: nextI, iterations: iterations + 1, phase: 'CHECK' }, {
      line: 2, skill: 'L_UPDATE', prompt: 'Choose the next value of i at the update stones.',
      expectedChoiceId: String(nextI),
      options: valueChoices(nextI, [[i + 1, step > 1 ? 'L_UPDATE.ASSUME_UNIT' : undefined], [i, 'L_UPDATE.UNCHANGED'], [i - step]], 'update', (value) => `i = ${value}`),
      check: {
        prompt: `How does ${update} change i?`, options: step === 1
          ? [`By ${step}`, 'It leaves i unchanged']
          : [`By ${step}`, 'By 1', 'It leaves i unchanged'], correct: 0,
        corrections: step === 1 ? { 1: `i++ increases i from ${i} to ${nextI}.` } : {
          1: `The update is ${update}. Adding 1 would give ${i + 1}, but this update gives ${nextI}.`,
          2: `The counter changes from ${i} to ${nextI} when ${update} runs.`,
        },
      },
      explanation: `The update ${update} changes i from ${i} to ${nextI}. Then the condition is checked again.`,
      preview: `${i} ${step > 0 ? '+' : '−'} ${Math.abs(step)} → ${nextI}`,
      effect: `i is now ${nextI}. Check the condition again.`,
    })
  }
  return { config, code, steps, result: state.sum }
}
