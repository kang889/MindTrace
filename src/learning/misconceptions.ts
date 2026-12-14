import type { Choice, Decision, Skill, Step, Topic } from '../engine/types'

export const skillNames: Record<Skill, string> = {
  L_BOUND: 'Loop boundaries', L_STOP: 'Loop termination', L_UPDATE: 'Counter updates', L_ACCUM: 'Accumulation',
  L_WHILE_CHECK: 'While entry check', L_DO_FLOW: 'Do-while execution order',
  L_NESTED_RESET: 'Inner counter reset', L_NESTED_ORDER: 'Nested counter order', L_NESTED_COUNT: 'Inner body count',
  L_CONTROL_FLOW: 'Break and continue', L_CONTROL_UPDATE: 'Update after a skip',
  R_BASE: 'Base cases', R_CALL: 'Child arguments', R_RETURN: 'Return expressions', R_LIFO: 'Return order',
  R_TAIL_ARGS: 'Accumulator arguments', R_TAIL_RETURN: 'Direct returns',
  R_BRANCH_ORDER: 'Child call order', R_BRANCH_RESULT: 'Saved child results', R_BRANCH_FRAME: 'Separate invocations',
  A_INDEX: 'Indexed values', A_BOUNDS: 'Array bounds', A_TRAVERSE: 'Traversal order', A_VALUE: 'Element values',
  A_ACCUM: 'Array totals', A_WRITE: 'Element assignment', A_SWAP: 'Swapping cells',
  P_ADDRESS: 'Addresses and values', P_DEREF: 'Dereferencing', P_REASSIGN: 'Changing a pointer binding', P_ALIAS: 'Shared targets',
  P_REFERENCE: 'Fixed reference bindings', P_VALUE_PARAM: 'Value parameters', P_REF_PARAM: 'Reference parameters',
}

export const topicSkills: Record<Topic, readonly Skill[]> = {
  loops: ['L_BOUND', 'L_STOP', 'L_UPDATE', 'L_ACCUM'],
  recursion: ['R_BASE', 'R_CALL', 'R_RETURN', 'R_LIFO'],
  arrays: ['A_INDEX', 'A_BOUNDS', 'A_TRAVERSE', 'A_VALUE', 'A_ACCUM', 'A_WRITE', 'A_SWAP'],
  memory: ['P_ADDRESS', 'P_DEREF', 'P_REASSIGN', 'P_ALIAS', 'P_REFERENCE', 'P_VALUE_PARAM', 'P_REF_PARAM'],
}

export const misconceptionNames: Record<string, string> = {
  'L_NESTED_RESET.KEEP_J': 'Reinitialising the inner counter', 'L_NESTED_ORDER.OUTER_EARLY': 'Finishing the inner loop before updating the outer counter',
  'L_NESTED_COUNT.OUTER_ONLY': 'Counting inner body executions', 'L_CONTROL_FLOW.EXIT_AS_SKIP': 'Exiting immediately on break',
  'L_CONTROL_FLOW.SKIP_AS_EXIT': 'Skipping the current body without exiting', 'L_CONTROL_UPDATE.RECHECK': 'Applying the for update before rechecking',
  'P_ADDRESS.VALUE': 'Keeping an address separate from its cell value', 'P_DEREF.WRONG_TARGET': 'Following the current pointer binding',
  'P_REASSIGN.MOVE_ALIAS': 'Reassigning only the named pointer', 'P_ALIAS.COPY_VALUE': 'Copying an address rather than a cell value',
  'P_REFERENCE.REBIND': 'Assigning through a fixed reference', 'P_VALUE_PARAM.COPY_BACK': 'Keeping the value parameter separate from the caller',
  'P_REF_PARAM.LOCAL_COPY': 'Updating the caller through a reference parameter',
  'A_INDEX.USE_INDEX': 'Reading the value stored at an index', 'A_BOUNDS.WRONG_RANGE': 'Checking the valid index range',
  'A_TRAVERSE.SKIP': 'Visiting each index and stopping at the array limit', 'A_VALUE.USE_INDEX': 'Using the element instead of its index',
  'A_ACCUM.REPLACE': 'Keeping the previous array total', 'A_WRITE.WRONG_CELL': 'Writing to only the selected cell',
  'A_SWAP.LOSE_VALUE': 'Keeping the saved value until the swap finishes',
  'A_INDEX.ONE_BASED': 'Counting array indices from zero', 'A_ACCUM.ADD_INDEX': 'Adding the stored element to the total',
  'A_WRITE.STALE_READ': 'Reading the value after the latest assignment',
  'L_BOUND.INCLUSIVE_AS_EXCLUSIVE': 'Including the value at the loop limit',
  'L_BOUND.EXCLUSIVE_AS_INCLUSIVE': 'Leaving out the value at the loop limit',
  'L_STOP.BODY_AFTER_FALSE': 'Stopping on a false condition',
  'L_UPDATE.ASSUME_UNIT': 'Changing the counter by the amount in the code',
  'L_UPDATE.UNCHANGED': 'Applying the counter update',
  'L_UPDATE.WRONG_DIRECTION': 'Moving the counter in the correct direction',
  'L_ACCUM.OVERWRITE': 'Keeping the previous sum',
  'L_WHILE.BODY_BEFORE_CHECK': 'Checking before the first while iteration',
  'L_WHILE.SKIP_UPDATE': 'Updating i before checking while again',
  'L_DO.SKIP_FIRST_BODY': 'Running the first do-while body',
  'L_DO.PREMATURE_EXIT': 'Continuing after a true do-while check',
  'L_DO.CHECK_BEFORE_UPDATE': 'Updating i before the do-while condition',
  'R_BASE.EARLY_STOP': 'Checking the base condition before returning',
  'R_BASE.MISSED': 'Choosing the base case',
  'R_BASE.AS_EQUAL_ONE': 'Including zero in the base case',
  'R_CALL.UNCHANGED_ARG': 'Changing the child argument',
  'R_CALL.INCREASED_ARG': 'Moving the child argument towards the base',
  'R_RETURN.IGNORE_CHILD': 'Using the child’s return',
  'R_RETURN.IGNORE_LOCAL': 'Using the caller’s local argument',
  'R_RETURN.ADD_INSTEAD': 'Multiplying the caller and child values',
  'R_LIFO.SKIP_CALLER': 'Returning to the immediate caller',
  'R_TAIL_ARGS.KEEP_ACC': 'Adding the current input to the accumulator',
  'R_TAIL_ARGS.REPLACE_ACC': 'Keeping the previous accumulator in the sum',
  'R_TAIL_RETURN.ADD_AGAIN': 'Returning the child’s result unchanged',
  'R_BRANCH_ORDER.SECOND_EARLY': 'Finishing the call for a first',
  'R_BRANCH_ORDER.SKIP_SECOND': 'Making the call for b before returning',
  'R_BRANCH_RESULT.DROP_FIRST': 'Including both results in the sum',
  'R_BRANCH_RESULT.OVERWRITE_FIRST': 'Keeping a after b is assigned',
  'R_BRANCH_FRAME.REUSE_CALL': 'Starting each invocation separately',
}

interface Rule {
  tag: string
  skill: Skill
  targetFamily: string
  feedbackKey: string
  prompt: (step: Step) => Decision['check']
  matches: (step: Step, choice: Choice) => boolean
  isDiscriminatingOpportunity: (step: Step) => boolean
  supports: (answer: number, optionCount: number) => boolean
}

function rule(tag: string, skill: Skill, targetFamily: string, context: (step: Step) => boolean,
  supports: Rule['supports'] = () => true): Rule {
  function isDiscriminatingOpportunity(step: Step) {
    return step.decision.skill === skill && context(step) && step.decision.options
      .some((option) => option.id !== step.decision.expectedChoiceId && option.mistakeTag === tag)
  }
  return {
    tag, skill, targetFamily, feedbackKey: tag, prompt: ({ decision }) => decision.probes?.[tag] ?? decision.check, supports, isDiscriminatingOpportunity,
    matches: (step, choice) => choice.mistakeTag === tag && choice.id !== step.decision.expectedChoiceId
      && isDiscriminatingOpportunity(step),
  }
}

const rules = [
  rule('L_NESTED_RESET.KEEP_J', 'L_NESTED_RESET', 'L-NESTED', ({ state }) => state.topic === 'loops' && state.detail?.kind === 'nested', (answer) => answer === 1),
  rule('L_NESTED_ORDER.OUTER_EARLY', 'L_NESTED_ORDER', 'L-NESTED', ({ state }) => state.topic === 'loops' && state.detail?.kind === 'nested', (answer) => answer === 1),
  rule('L_NESTED_COUNT.OUTER_ONLY', 'L_NESTED_COUNT', 'L-NESTED', ({ state }) => state.topic === 'loops' && state.detail?.kind === 'nested', (answer) => answer === 1),
  rule('L_CONTROL_FLOW.EXIT_AS_SKIP', 'L_CONTROL_FLOW', 'L-CONTROL', ({ state }) => state.topic === 'loops' && state.detail?.kind === 'control', (answer) => answer === 1),
  rule('L_CONTROL_FLOW.SKIP_AS_EXIT', 'L_CONTROL_FLOW', 'L-CONTROL', ({ state }) => state.topic === 'loops' && state.detail?.kind === 'control', (answer) => answer === 1),
  rule('L_CONTROL_UPDATE.RECHECK', 'L_CONTROL_UPDATE', 'L-CONTROL', ({ state }) => state.topic === 'loops' && state.detail?.kind === 'control', (answer) => answer === 1),
  rule('P_ADDRESS.VALUE', 'P_ADDRESS', 'P-ADDRESS', ({ state }) => state.topic === 'memory', (answer) => answer === 1),
  rule('P_DEREF.WRONG_TARGET', 'P_DEREF', 'P-ADDRESS', ({ state }) => state.topic === 'memory', (answer) => answer === 1),
  rule('P_REASSIGN.MOVE_ALIAS', 'P_REASSIGN', 'P-ALIAS', ({ state }) => state.topic === 'memory', (answer) => answer === 1),
  rule('P_ALIAS.COPY_VALUE', 'P_ALIAS', 'P-ALIAS', ({ state }) => state.topic === 'memory', (answer) => answer === 1),
  rule('P_REFERENCE.REBIND', 'P_REFERENCE', 'P-REFERENCE', ({ state }) => state.topic === 'memory', (answer) => answer === 1),
  rule('P_VALUE_PARAM.COPY_BACK', 'P_VALUE_PARAM', 'P-REFERENCE', ({ state }) => state.topic === 'memory', (answer) => answer === 1),
  rule('P_REF_PARAM.LOCAL_COPY', 'P_REF_PARAM', 'P-REFERENCE', ({ state }) => state.topic === 'memory', (answer) => answer === 1),
  rule('A_INDEX.USE_INDEX', 'A_INDEX', 'A-INDEX', ({ state }) => state.topic === 'arrays', (answer) => answer === 1),
  rule('A_BOUNDS.WRONG_RANGE', 'A_BOUNDS', 'A-INDEX', ({ state }) => state.topic === 'arrays', (answer) => answer === 1),
  rule('A_TRAVERSE.SKIP', 'A_TRAVERSE', 'A-TRAVERSE', ({ state }) => state.topic === 'arrays', (answer) => answer === 1),
  rule('A_VALUE.USE_INDEX', 'A_VALUE', 'A-TRAVERSE', ({ state }) => state.topic === 'arrays', (answer) => answer === 1),
  rule('A_ACCUM.REPLACE', 'A_ACCUM', 'A-TRAVERSE', ({ state }) => state.topic === 'arrays', (answer) => answer === 1),
  rule('A_WRITE.WRONG_CELL', 'A_WRITE', 'A-MODIFY', ({ state }) => state.topic === 'arrays', (answer) => answer === 1),
  rule('A_INDEX.ONE_BASED', 'A_INDEX', 'A-INDEX', ({ state }) => state.topic === 'arrays'),
  rule('A_ACCUM.ADD_INDEX', 'A_ACCUM', 'A-TRAVERSE', ({ state }) => state.topic === 'arrays'),
  rule('A_WRITE.STALE_READ', 'A_WRITE', 'A-MODIFY', ({ state }) => state.topic === 'arrays'),
  rule('A_SWAP.LOSE_VALUE', 'A_SWAP', 'A-MODIFY', ({ state }) => state.topic === 'arrays', (answer) => answer === 1),
  rule('L_BOUND.INCLUSIVE_AS_EXCLUSIVE', 'L_BOUND', 'L-BOUND-REPAIR', ({ state, decision }) => state.phase === 'CHECK' && decision.expectedChoiceId === 'body'),
  rule('L_BOUND.EXCLUSIVE_AS_INCLUSIVE', 'L_BOUND', 'L-EXCLUSIVE', ({ state, decision }) => state.phase === 'CHECK' && decision.expectedChoiceId === 'exit'),
  rule('L_STOP.BODY_AFTER_FALSE', 'L_STOP', 'L-BOUND-REPAIR', ({ state, decision }) => state.phase === 'CHECK' && decision.expectedChoiceId === 'exit'),
  rule('L_UPDATE.ASSUME_UNIT', 'L_UPDATE', 'L-STEP2', ({ state, next }) => state.topic === 'loops' && state.phase === 'UPDATE'
    && next.topic === 'loops' && Math.abs(next.i - state.i) !== 1, (answer) => answer === 1),
  rule('L_UPDATE.UNCHANGED', 'L_UPDATE', 'L-ENTRY', ({ state }) => state.phase === 'UPDATE', (answer, count) => answer === count - 1),
  rule('L_UPDATE.WRONG_DIRECTION', 'L_UPDATE', 'L-STEP2', ({ state }) => state.phase === 'UPDATE', (answer) => answer === 2),
  rule('L_ACCUM.OVERWRITE', 'L_ACCUM', 'L-ACCUM', ({ state }) => state.topic === 'loops' && state.phase === 'BODY' && state.sum !== 0),
  rule('L_WHILE.BODY_BEFORE_CHECK', 'L_WHILE_CHECK', 'L-WHILE', ({ state }) => state.phase === 'CHECK'),
  rule('L_WHILE.SKIP_UPDATE', 'L_UPDATE', 'L-WHILE', ({ state }) => state.phase === 'UPDATE', (answer) => answer === 1),
  rule('L_DO.SKIP_FIRST_BODY', 'L_DO_FLOW', 'L-DO-WHILE', ({ state }) => state.phase === 'FIRST_BODY'),
  rule('L_DO.PREMATURE_EXIT', 'L_DO_FLOW', 'L-DO-WHILE', ({ state }) => state.phase === 'CHECK'),
  rule('L_DO.CHECK_BEFORE_UPDATE', 'L_UPDATE', 'L-DO-WHILE', ({ state }) => state.phase === 'UPDATE', (answer) => answer === 1),
  rule('R_BASE.MISSED', 'R_BASE', 'R-SIMILAR', ({ state }) => state.phase === 'ENTER'),
  rule('R_BASE.AS_EQUAL_ONE', 'R_BASE', 'R-LINEAR', ({ state }) => state.phase === 'ENTER'),
  rule('R_CALL.UNCHANGED_ARG', 'R_CALL', 'R-SIMILAR', ({ state }) => state.phase === 'CALL', (answer) => answer === 1),
  rule('R_CALL.INCREASED_ARG', 'R_CALL', 'R-SIMILAR', ({ state }) => state.phase === 'CALL', (answer) => answer === 2),
  rule('R_RETURN.IGNORE_CHILD', 'R_RETURN', 'R-RETURN2', ({ state }) => state.topic === 'recursion'
    && state.phase === 'COMBINE' && Boolean(state.frames.at(-1)?.childResults.child), (answer) => answer === 1),
  rule('R_RETURN.IGNORE_LOCAL', 'R_RETURN', 'R-RETURN2', ({ state }) => state.phase === 'COMBINE', (answer) => answer === 2),
  rule('R_RETURN.ADD_INSTEAD', 'R_RETURN', 'R-LINEAR', ({ state }) => state.phase === 'COMBINE', (answer) => answer === 3),
  rule('R_LIFO.SKIP_CALLER', 'R_LIFO', 'R-SIMILAR', ({ state }) => state.topic === 'recursion'
    && state.phase === 'RECEIVER' && state.frames.length >= 3),
  rule('R_TAIL_ARGS.KEEP_ACC', 'R_TAIL_ARGS', 'R-TAIL', ({ state }) => state.phase === 'CALL', (answer) => answer === 1),
  rule('R_TAIL_ARGS.REPLACE_ACC', 'R_TAIL_ARGS', 'R-TAIL', ({ state }) => state.phase === 'CALL', (answer) => answer === 2),
  rule('R_TAIL_RETURN.ADD_AGAIN', 'R_TAIL_RETURN', 'R-TAIL', ({ state }) => state.phase === 'COMBINE'),
  rule('R_BRANCH_ORDER.SECOND_EARLY', 'R_BRANCH_ORDER', 'R-BRANCH', ({ decision }) => decision.line === 3),
  rule('R_BRANCH_ORDER.SKIP_SECOND', 'R_BRANCH_ORDER', 'R-BRANCH', ({ decision }) => decision.line === 4),
  rule('R_BRANCH_RESULT.DROP_FIRST', 'R_BRANCH_RESULT', 'R-BRANCH', ({ state }) => state.phase === 'COMBINE', (answer) => answer === 1),
  rule('R_BRANCH_RESULT.OVERWRITE_FIRST', 'R_BRANCH_RESULT', 'R-BRANCH', ({ state }) => state.phase === 'COMBINE', (answer) => answer === 2),
  rule('R_BRANCH_FRAME.REUSE_CALL', 'R_BRANCH_FRAME', 'R-BRANCH', ({ state }) => state.phase === 'NEW_INVOCATION'),
]

export const misconceptionRules: ReadonlyMap<string, Rule> = new Map(rules.map((entry) => [entry.tag, entry]))
