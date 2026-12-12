import { loopUpdate } from '../engine/loops'
import type { Choice, Program, Skill, Step } from '../engine/types'
import { misconceptionNames, misconceptionRules, skillNames } from './misconceptions'
import { repairPreview } from './repairs'

const definitions: Record<Skill, string> = {
  L_BOUND: 'Which counter values fit the loop’s limit.',
  L_STOP: 'When the loop stops running the code inside it.',
  L_UPDATE: 'How much the counter changes and in which direction.',
  L_ACCUM: 'How each pass adds to the running total.',
  L_WHILE_CHECK: 'A while loop checks its condition before running the code inside it.',
  L_DO_FLOW: 'A do-while runs the code inside it before checking whether to repeat.',
  R_BASE: 'When a call can return a value without making another call.',
  R_CALL: 'Which values a call passes to the next call it starts.',
  R_RETURN: 'How a call uses its own input and the value it gets back.',
  R_LIFO: 'Which waiting call gets the value back first.',
  R_TAIL_ARGS: 'How a call passes an updated running total to the next call.',
  R_TAIL_RETURN: 'When a call passes the value back unchanged.',
  R_BRANCH_ORDER: 'Which call finishes before the next one begins.',
  R_BRANCH_RESULT: 'Where the two values are saved and how they are used.',
  R_BRANCH_FRAME: 'Why two calls with the same input still run separately.',
}

export function conceptFeedback(skill: Skill, mistakeTag?: string) {
  return { name: skillNames[skill], definition: definitions[skill], focus: mistakeTag && misconceptionNames[mistakeTag] || skillNames[skill] }
}

function loopExplanation(program: Program, { state, next, decision }: Step) {
  if (program.config.topic !== 'loops' || state.topic !== 'loops' || next.topic !== 'loops') return decision.explanation
  const { kind, compare, bound, step } = program.config
  const { i, sum } = state
  switch (state.phase) {
    case 'FIRST_BODY':
      return `A do-while runs the code inside the loop before it checks the condition. This first pass starts with i = ${i} and sum = ${sum}.`
    case 'CHECK': {
      const comparison = `${i} ${compare} ${bound}`
      const equal = i === bound
      if (next.phase === 'BODY') return `${comparison} is true${equal ? ' because the rule allows equality' : ''}. Run the code inside the loop with i = ${i}.`
      if (kind === 'while' && state.iterations === 0) return `While checks before the first pass. ${comparison} is false, so the code inside is skipped and sum stays ${sum}.`
      return `${comparison} is false${equal ? ` because ${compare} means ${compare === '<' ? 'less' : 'greater'} than` : ''}. Leave the loop with sum = ${sum}.`
    }
    case 'BODY':
      return `In sum += i, += adds to the running total. Keep ${sum} and add ${i} to get ${next.sum}.`
    case 'UPDATE':
      return `${loopUpdate(step)} moves i ${step < 0 ? 'down' : 'up'} by ${Math.abs(step)}, from ${i} to ${next.i}. Then the loop checks the condition again.`
    default: return decision.explanation
  }
}

function recursionExplanation(program: Program, { state, next, decision }: Step) {
  if (program.config.topic !== 'recursion' || state.topic !== 'recursion' || next.topic !== 'recursion') return decision.explanation
  const active = state.frames.at(-1)
  const top = next.frames.at(-1)
  if (!active) return decision.explanation
  const { label, args, childResults } = active
  const { n, acc } = args
  switch (state.phase) {
    case 'ENTER': {
      const config = program.config
      const condition = config.family === 'tail' ? `${n} == 0`
        : config.family === 'branching' || config.predicate === 'at-most-one' ? `${n} <= 1` : `${n} == ${config.base}`
      return next.phase === 'BASE'
        ? `${condition} is true. This is the base case, where ${label} can return without calling again.`
        : `${condition} is false. ${label} goes to the next line and starts another call.`
    }
    case 'BASE':
    case 'RECEIVER': {
      const receiver = state.frames.at(-2)
      const destination = receiver?.pending?.destination
      const value = state.phase === 'BASE' ? next.token : state.token
      const base = state.phase === 'BASE' ? `The base case returns ${value}${acc === undefined ? '' : ', the current running total (acc)'}.` : `${label} returns ${value}.`
      return receiver ? `${base} ${receiver.label} made this call and gets ${value}${destination === 'a' || destination === 'b' ? ` in ${destination}` : ' first'}.`
        : `${base} That is the result of the starting call.`
    }
    case 'CALL':
      if (state.family === 'branching') return decision.explanation
      if (acc !== undefined) return `Use n - 1 = ${n - 1} and acc + n = ${acc} + ${n} = ${acc + n}. ${label} keeps its own values and waits for ${top?.label}.`
      return `The new call gets n - 1 = ${n - 1}. The caller, ${label}, keeps its own n = ${n} while it waits.`
    case 'NEW_INVOCATION':
      return `The code starts ${top?.label} again as call #${top?.ordinal}. This call returns its own value to ${label}.`
    case 'COMBINE':
      if (childResults.a !== undefined && childResults.b !== undefined) return decision.explanation
      if (acc !== undefined) return `The return line calls the same function again. When that call gives back ${childResults.child}, ${label} passes ${next.token} back unchanged.`
      return `${label} keeps its own n = ${n} and uses the value ${childResults.child} from the call it started. ${decision.preview}.`
    default: return decision.explanation
  }
}

type ChoiceExplanation = (step: Step, choice: Choice) => string | undefined
const choiceExplanations: Readonly<Record<string, ChoiceExplanation>> = {
  'L_ACCUM.OVERWRITE': ({ state }) => state.topic === 'loops' ? `Choosing ${state.i} would throw away the old total of ${state.sum}.` : undefined,
  'L_WHILE.SKIP_UPDATE': () => 'Checking now would use the old counter value.',
  'L_DO.CHECK_BEFORE_UPDATE': () => 'Checking now would use the old counter value.',
  'R_RETURN.IGNORE_CHILD': () => 'That choice leaves out the value from the call that just finished.',
  'R_RETURN.IGNORE_LOCAL': () => 'That choice leaves out this call’s own input.',
  'R_RETURN.ADD_INSTEAD': () => 'That choice adds the values. The code uses * to multiply them.',
  'R_TAIL_ARGS.KEEP_ACC': () => 'That choice leaves the running total unchanged.',
  'R_TAIL_ARGS.REPLACE_ACC': () => 'That choice replaces the running total with n.',
  'R_TAIL_RETURN.ADD_AGAIN': () => 'That choice adds n a second time.',
  'R_BRANCH_ORDER.SECOND_EARLY': () => 'That would start b before a has received its value.',
  'R_BRANCH_ORDER.SKIP_SECOND': () => 'Returning now leaves b without a value.',
  'R_BRANCH_RESULT.DROP_FIRST': () => 'That choice leaves out the value saved in a.',
  'R_BRANCH_RESULT.OVERWRITE_FIRST': () => 'That choice uses b twice and loses the value saved in a.',
  'R_BRANCH_FRAME.REUSE_CALL': () => 'That would skip a call that this line actually makes.',
}

export function explainStep(program: Program, step: Step, choiceId?: string) {
  const { decision } = step
  const selected = decision.options.find(({ id }) => id === choiceId && id !== decision.expectedChoiceId)
  const correct = decision.options.find(({ id }) => id === decision.expectedChoiceId)
  const rule = selected?.mistakeTag ? misconceptionRules.get(selected.mistakeTag) : undefined
  const action = selected && rule?.matches(step, selected) ? choiceExplanations[rule.feedbackKey]?.(step, selected) : undefined
  const explanation = step.state.topic === 'loops' ? loopExplanation(program, step) : recursionExplanation(program, step)
  return {
    selected: selected?.label, correct: correct?.label, action, explanation,
    line: program.code[decision.line - 1]?.trim(), operation: decision.preview, preview: repairPreview(step),
  }
}
