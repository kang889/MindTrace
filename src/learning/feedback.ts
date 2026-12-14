import { loopUpdate } from '../engine/loops'
import type { Choice, Program, Skill, Step } from '../engine/types'
import { misconceptionNames, misconceptionRules, skillNames } from './misconceptions'
import { repairPreview } from './repairs'

const definitions: Record<Skill, string> = {
  L_NESTED_RESET: 'Each outer pass starts a fresh inner loop.', L_NESTED_ORDER: 'The inner counter runs while the outer counter waits.',
  L_NESTED_COUNT: 'The inner body can run multiple times per outer pass.', L_CONTROL_FLOW: 'Break exits a loop and continue skips the rest of a pass.',
  L_CONTROL_UPDATE: 'A for loop applies its update after a continue.',
  P_ADDRESS: 'An address identifies a storage cell.', P_DEREF: 'Dereferencing accesses the cell at the stored address.',
  P_REASSIGN: 'Reassignment changes which cell a pointer identifies.', P_ALIAS: 'Two bindings can name the same live cell.',
  P_REFERENCE: 'A reference stays bound to its original variable.', P_VALUE_PARAM: 'A value parameter is a local copy of an argument.',
  P_REF_PARAM: 'A reference parameter names the caller’s variable.',
  A_INDEX: 'An index identifies a cell, which holds a separate value.', A_BOUNDS: 'A fixed array has a limited range of valid indices.',
  A_TRAVERSE: 'A loop visits each cell using its current counter.', A_VALUE: 'Reading an element supplies the value in the selected cell.',
  A_ACCUM: 'Each element contributes to a running total.', A_WRITE: 'An assignment changes one selected cell.',
  A_SWAP: 'A temporary keeps one original value while two cells exchange values.',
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

// Reviewed concept-level rules for "What to practise". They describe the C++ rule, never a learner's past choice.
const practiceRules: Record<Skill, string> = {
  L_NESTED_RESET: 'Start j at its initial value when the outer body reaches the inner for.', L_NESTED_ORDER: 'Work through the inner j values at one i before moving i.',
  L_NESTED_COUNT: 'Count one execution for each time control reaches the inner body.', L_CONTROL_FLOW: 'Follow the exact word on the triggered line.',
  L_CONTROL_UPDATE: 'Apply the update on the for header before testing the next pass.',
  P_ADDRESS: 'Read &a as the address of a.', P_DEREF: 'Follow the address before reading or writing the value.',
  P_REASSIGN: 'Track the pointer named on the left of the assignment.', P_ALIAS: 'Record each binding separately and look for a shared target.',
  P_REFERENCE: 'Read an assignment through a reference as a write to its original variable.',
  P_VALUE_PARAM: 'Track the parameter separately from the caller variable.', P_REF_PARAM: 'Follow int& to the caller cell when tracing assignments.',
  A_INDEX: 'Find the numbered cell first. Read the value inside it.', A_BOUNDS: 'A size n array has indices 0 through n - 1.',
  A_TRAVERSE: 'Check the condition before visiting a cell, then apply the counter update.', A_VALUE: 'Evaluate arr[i] by looking up i in the array.',
  A_ACCUM: 'Add each visited value to the current sum.', A_WRITE: 'Apply the assignment to the index on the left.',
  A_SWAP: 'Save one value, copy the other, then write the saved value.',
  L_BOUND: 'With < or >, a counter equal to the limit fails the check. With <= or >=, it passes and the code inside runs.',
  L_STOP: 'The loop stops at the first check that is false. After that, only the code after the loop runs.',
  L_UPDATE: 'Read the update line exactly. It says how much i changes and whether it goes up or down.',
  L_ACCUM: 'sum += i adds the current i to the total you already have. It never replaces the total.',
  L_WHILE_CHECK: 'A while loop checks its condition first. If the first check is false, the code inside never runs.',
  L_DO_FLOW: 'A do-while runs its code once before the first check, then repeats only while the condition is true.',
  R_BASE: 'Check the base-case condition first. Return when it is true, and make the recursive call when it is false.',
  R_CALL: 'Work out the new argument from the call line, such as n - 1, so each call moves towards the base case.',
  R_RETURN: 'When the child call returns, combine its value with this call’s own n, exactly as the return line says.',
  R_LIFO: 'A returned value goes to the call that made it: the most recent call that is still waiting.',
  R_TAIL_ARGS: 'In the call line, work out both new arguments: n - 1 and the new running total, acc + n.',
  R_TAIL_RETURN: 'When the return line is only the recursive call, pass the child’s value back unchanged.',
  R_BRANCH_ORDER: 'Finish the call on line 3 and save its value in a before line 4 starts the call for b.',
  R_BRANCH_RESULT: 'Each call’s value is saved in its own variable. The return line uses both a and b.',
  R_BRANCH_FRAME: 'Every call starts its own invocation, even when an earlier call used the same input.',
}

// Reviewed rule reminders for each registered mistake pattern, keyed by misconception tag.
const mistakePractice: Readonly<Record<string, string>> = {
  'L_NESTED_RESET.KEEP_J': 'On the next outer pass, the declaration int j = 0 runs again. Do not carry the old j into it.',
  'L_NESTED_ORDER.OUTER_EARLY': 'After an inner body, increment j. Increment i only after j fails the inner check.',
  'L_NESTED_COUNT.OUTER_ONLY': 'Count the inner body executions across every row, including zero when the inner check starts false.',
  'L_CONTROL_FLOW.EXIT_AS_SKIP': 'Break jumps straight past the loop. It skips the remaining body and the update.',
  'L_CONTROL_FLOW.SKIP_AS_EXIT': 'Continue skips the rest of this body only. Run the for update and check whether another pass can start.',
  'L_CONTROL_UPDATE.RECHECK': 'After continue in a for, apply ++i before checking the condition with the new counter.',
  'P_ADDRESS.VALUE': 'For p = &a, p stores the address of a. To access the integer itself, use *p.',
  'P_DEREF.WRONG_TARGET': 'Read the current address in p or q, then change only the cell that address identifies.',
  'P_REASSIGN.MOVE_ALIAS': 'In p = &b, change p’s binding alone. q keeps its previous address.',
  'P_ALIAS.COPY_VALUE': 'q = p copies the address. A later write through either pointer reaches the same cell until a pointer is rebound.',
  'P_REFERENCE.REBIND': 'If r aliases a, r = b copies b’s value into a. r still names a.',
  'P_VALUE_PARAM.COPY_BACK': 'Assignments to int x change the local copy. Returning does not copy x into the argument.',
  'P_REF_PARAM.LOCAL_COPY': 'Assignments to int& x write directly to the caller variable. That value remains after return.',
  'A_INDEX.USE_INDEX': 'arr[1] reads the contents of the cell labelled 1. The label is only its position.',
  'A_BOUNDS.WRONG_RANGE': 'Reject negative indices and indices at or beyond the array size before any access.',
  'A_TRAVERSE.SKIP': 'Visit the index shown by i. Stop as soon as i < size becomes false.',
  'A_VALUE.USE_INDEX': 'Use the value in arr[i] for the sum. i only selects which cell to read.',
  'A_ACCUM.REPLACE': 'sum += arr[i] preserves the old total and adds one element to it.',
  'A_WRITE.WRONG_CELL': 'arr[k] = value changes only cell k. Read the destination before you write.',
  'A_INDEX.ONE_BASED': 'Count from zero: the first cell is arr[0] and the second is arr[1].',
  'A_ACCUM.ADD_INDEX': 'Read the stored value through arr[i] before adding it to the running total.',
  'A_WRITE.STALE_READ': 'Apply earlier writes before reading the same cell again.',
  'A_SWAP.LOSE_VALUE': 'The first cell has already changed during the final write, so use the saved temp value.',
  'L_BOUND.INCLUSIVE_AS_EXCLUSIVE': 'With <= or >=, a counter equal to the limit still passes the check, so the code inside runs for that value.',
  'L_BOUND.EXCLUSIVE_AS_INCLUSIVE': 'With < or >, a counter equal to the limit fails the check, so the loop stops before that value.',
  'L_STOP.BODY_AFTER_FALSE': 'Once the condition is false, leave the loop. The code inside does not run again.',
  'L_UPDATE.ASSUME_UNIT': 'Use the step written in the update, such as i += 2. The counter does not always change by 1.',
  'L_UPDATE.UNCHANGED': 'The update line always changes i. Apply it before the next check.',
  'L_UPDATE.WRONG_DIRECTION': 'Check the update’s direction: i++ and += move i up, while i-- and -= move it down.',
  'L_ACCUM.OVERWRITE': 'sum += i keeps the old total and adds i to it. It does not replace sum with i.',
  'L_WHILE.BODY_BEFORE_CHECK': 'Check a while loop’s condition before the first pass. If it starts false, skip the code inside completely.',
  'L_WHILE.SKIP_UPDATE': 'Inside a while loop, run the update line before going back to the condition.',
  'L_DO.SKIP_FIRST_BODY': 'A do-while always runs its code once before the first check, even when the condition starts false.',
  'L_DO.PREMATURE_EXIT': 'After each pass, a do-while repeats while its condition is true. It does not stop after the first pass.',
  'L_DO.CHECK_BEFORE_UPDATE': 'In a do-while, finish the update line before checking the condition at the bottom.',
  'R_BASE.EARLY_STOP': 'Return from the base case only when its condition is true. Otherwise, continue to the recursive call.',
  'R_BASE.MISSED': 'When the base-case condition is true, return straight away. When it is false, go on to the recursive call.',
  'R_BASE.AS_EQUAL_ONE': 'A condition such as n <= 1 is true for values below 1 as well, including 0.',
  'R_CALL.UNCHANGED_ARG': 'Pass the argument written in the call, such as n - 1, rather than the same n again.',
  'R_CALL.INCREASED_ARG': 'For a call such as f(n - 1), the argument gets smaller and moves towards the base case.',
  'R_RETURN.IGNORE_CHILD': 'Use the value the child call returned in this call’s return expression.',
  'R_RETURN.IGNORE_LOCAL': 'Include this call’s own n in the return expression, as well as the child’s value.',
  'R_RETURN.ADD_INSTEAD': 'Use the operator in the return line. When it says *, multiply this call’s n by the child’s value.',
  'R_LIFO.SKIP_CALLER': 'A call returns its value to the call that made it, the one just above it on the stack.',
  'R_TAIL_ARGS.KEEP_ACC': 'Pass acc + n as the new running total, not the old acc unchanged.',
  'R_TAIL_ARGS.REPLACE_ACC': 'Add n to the running total with acc + n. Don’t replace the total with n.',
  'R_TAIL_RETURN.ADD_AGAIN': 'n was already added in acc + n. When the child returns, pass its value back unchanged.',
  'R_BRANCH_ORDER.SECOND_EARLY': 'Line 3 must finish, with its value saved in a, before line 4 starts the call for b.',
  'R_BRANCH_ORDER.SKIP_SECOND': 'After a is saved, line 4 still makes the call for b. Return only when both values are ready.',
  'R_BRANCH_RESULT.DROP_FIRST': 'The return line adds a + b. Use both saved values, not only b.',
  'R_BRANCH_RESULT.OVERWRITE_FIRST': 'Saving b does not change a. Each variable keeps its own value until the return.',
  'R_BRANCH_FRAME.REUSE_CALL': 'Each fib call runs again, even with an input seen before. The code does not save or reuse earlier results.',
}

// Input: skill and optional mistake tag | Action: looks up reviewed copy | Output: name, definition, focus and practice rule
export function conceptFeedback(skill: Skill, mistakeTag?: string) {
  return {
    name: skillNames[skill], definition: definitions[skill], focus: mistakeTag && misconceptionNames[mistakeTag] || skillNames[skill],
    practice: mistakeTag && Object.hasOwn(mistakePractice, mistakeTag) ? mistakePractice[mistakeTag] : practiceRules[skill],
  }
}

function loopExplanation(program: Program, { state, next, decision }: Step) {
  if (program.config.topic !== 'loops' || program.config.kind === 'nested' || program.config.kind === 'control' || state.topic !== 'loops' || next.topic !== 'loops') return decision.explanation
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
  const explanation = step.state.topic === 'loops' && !step.state.detail ? loopExplanation(program, step)
    : step.state.topic === 'recursion' ? recursionExplanation(program, step) : decision.explanation
  return {
    selected: selected?.label, correct: correct?.label, action, explanation,
    line: program.code[decision.line - 1]?.trim(), operation: decision.preview, preview: repairPreview(step),
  }
}
