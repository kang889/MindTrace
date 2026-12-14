import { orderChoices, valueChoices } from './types'
import type { Comparator, Decision, LoopConfig, LoopState, Program, Step } from './types'

const comparisons: Record<Comparator, (a: number, b: number) => boolean> = {
  '<': (a, b) => a < b,
  '<=': (a, b) => a <= b,
  '>': (a, b) => a > b,
  '>=': (a, b) => a >= b,
}

export const loopCondition = (i: number, compare: Comparator, bound: number) => comparisons[compare](i, bound)

export const loopUpdate = (step: number) =>
  step === 1 ? 'i++' : step === -1 ? 'i--' : `i ${step > 0 ? '+=' : '-='} ${Math.abs(step)}`

export function loopSource({ kind = 'for', start, bound, compare, step, initialSum }: LoopConfig) {
  const update = loopUpdate(step)
  const condition = `i ${compare} ${bound}`
  const sum = `int sum = ${initialSum};`
  const initial = `int i = ${start}`
  const body = '    sum += i;'
  const tail = '// sum is available here'
  if (kind === 'while') return [sum, `${initial};`, `while (${condition}) {`, body, `    ${update};`, '}', tail]
  if (kind === 'do-while') return [sum, `${initial};`, 'do {', body, `    ${update};`, `} while (${condition});`, tail]
  return [sum, `for (${initial}; ${condition}; ${update}) {`, body, '}', tail]
}

export function buildLoop(config: LoopConfig, advanced = false): Program {
  const { kind = 'for', start, bound, compare, step, initialSum } = config
  const update = loopUpdate(step)
  const code = loopSource(config)
  const steps: Step[] = []
  let state: LoopState = { topic: 'loops', phase: kind === 'do-while' ? 'FIRST_BODY' : 'CHECK', i: start, sum: initialSum, iterations: 0 }

  const advance = (next: LoopState, decision: Omit<Decision, 'id'>) => {
    const index = steps.length
    steps.push({
      state, next, decision: {
        ...decision, id: `${config.variantId}/${index}`, options: orderChoices(decision.options, config.seed, index),
      },
    })
    state = next
  }

  if (kind === 'do-while') {
    advance({ ...state, phase: 'BODY' }, {
      line: 3, skill: 'L_DO_FLOW', prompt: 'What runs first when execution reaches do?',
      expectedChoiceId: 'body',
      options: [
        { id: 'body', label: 'Run body', payload: 'body', prop: 'body' },
        { id: 'precheck', label: 'Check condition first', payload: 'precheck', prop: 'exit', mistakeTag: 'L_DO.SKIP_FIRST_BODY' },
      ],
      check: {
        prompt: 'If the condition starts false, does a do-while skip its first body?',
        options: ['No, the body still runs', 'Yes, the first body is skipped'], correct: 0,
      },
      explanation: loopCondition(start, compare, bound)
        ? 'A do-while runs its body first. The condition is checked after the update.'
        : `${start} ${compare} ${bound} starts false. A do-while still runs its first body before checking.`,
      preview: 'do → body → condition', effect: 'Run the first loop body.',
    })
  }

  while (state.phase !== 'DONE') {
    const { i, sum, iterations } = state
    if (state.phase === 'CHECK') {
      const condition = loopCondition(i, compare, bound)
      const comparison = `${i} ${compare} ${bound}`
      const equality = i === bound
      const firstWhile = kind === 'while' && iterations === 0
      const postContinue = kind === 'do-while' && condition && !equality
      advance({ ...state, phase: condition ? 'BODY' : 'DONE' }, {
        line: kind === 'do-while' ? 6 : kind === 'while' ? 3 : 2,
        skill: firstWhile ? 'L_WHILE_CHECK' : postContinue ? 'L_DO_FLOW' : equality ? 'L_BOUND' : 'L_STOP',
        prompt: 'Which gate does the condition open?',
        expectedChoiceId: condition ? 'body' : 'exit',
        options: [
          { id: 'body', label: 'Run body', payload: 'body', prop: 'body', mistakeTag: condition ? undefined
            : firstWhile ? 'L_WHILE.BODY_BEFORE_CHECK' : equality ? 'L_BOUND.EXCLUSIVE_AS_INCLUSIVE' : 'L_STOP.BODY_AFTER_FALSE' },
          { id: 'exit', label: 'Exit loop', payload: 'exit', prop: 'exit', mistakeTag: !condition ? undefined
            : firstWhile ? undefined : postContinue ? 'L_DO.PREMATURE_EXIT' : equality ? 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE' : undefined },
        ],
        check: firstWhile && !condition ? {
          prompt: 'What happens when the first while condition is false?',
          options: ['The body is skipped', 'The body runs once before checking'], correct: 0,
        } : postContinue ? {
          prompt: 'What does a do-while do when its check is true after the body?',
          options: ['Run another body', 'Exit after the first body'], correct: 0,
        } : { prompt: `Is ${comparison} true?`, options: ['True', 'False'], correct: condition ? 0 : 1 },
        explanation: condition
          ? `${comparison} is true${equality ? ' because this comparison includes equality' : ''}. Execution enters the loop body.`
          : firstWhile ? `${comparison} is false on the first check. While checks before the body, so no iteration runs and sum stays ${sum}.`
            : `${comparison} is false${equality ? ' because this comparison excludes equality' : ''}. Execution leaves the loop with sum = ${sum}.`,
        preview: `${comparison} → ${condition ? 'body' : 'exit'}`,
        effect: condition ? 'Body gate opened.' : `Loop finished with sum = ${sum}.`,
      })
      continue
    }

    if (state.phase === 'BODY') {
      if (iterations >= 5) throw new Error('Loop exceeds five iterations or fails to terminate')
      const total = sum + i
      if (!Number.isSafeInteger(total)) throw new Error('Accumulator exceeds the supported range')
      advance({ ...state, sum: total, phase: 'UPDATE' }, {
        line: kind === 'for' ? 3 : 4, skill: 'L_ACCUM', prompt: 'Choose the new value for the accumulator chest.',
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
      continue
    }

    const nextI = i + step
    const orderTag = kind === 'do-while' ? 'L_DO.CHECK_BEFORE_UPDATE' : 'L_WHILE.SKIP_UPDATE'
    const assumed = advanced ? Math.sign(step) : 1
    const numeric = valueChoices(nextI, advanced
      ? [[Math.abs(step) === 1 ? i : i + assumed, Math.abs(step) === 1 ? undefined : 'L_UPDATE.ASSUME_UNIT'], [i - step, 'L_UPDATE.WRONG_DIRECTION']]
      : kind !== 'for' ? [[i, 'L_UPDATE.UNCHANGED']]
        : [[i + 1, step > 1 ? 'L_UPDATE.ASSUME_UNIT' : undefined], [i, 'L_UPDATE.UNCHANGED'], [i - step]],
    'update', (value) => `i = ${value}`)
    advance({ ...state, i: nextI, iterations: iterations + 1, phase: 'CHECK' }, {
      line: kind === 'for' ? 2 : 5, skill: 'L_UPDATE', prompt: 'Choose the next value of i at the update stones.',
      expectedChoiceId: String(nextI),
      options: kind === 'for' ? numeric : [...numeric, { id: 'check-now', label: 'Check condition now', payload: 'check-now', prop: 'exit', mistakeTag: orderTag }],
      check: kind !== 'for' ? {
        prompt: 'What must happen before the next condition check?', options: [`Change i to ${nextI}`, 'Check the condition immediately', 'Leave i unchanged'], correct: 0,
        corrections: { 1: `${update} runs inside the body. The condition is checked after i becomes ${nextI}.`, 2: `${update} changes i to ${nextI}.` },
      } : advanced ? {
        prompt: `How does ${update} change i?`, options: [`By ${step}`, `By ${Math.abs(step) === 1 ? 0 : assumed}`, `By ${-step}`], correct: 0,
        corrections: { 1: `The update changes i by ${step}, giving ${nextI}.`, 2: `${update} moves i ${step < 0 ? 'down' : 'up'} to ${nextI}.` },
      } : {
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
