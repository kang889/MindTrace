import type { Choice, Decision, Skill, Step, Topic } from '../engine/types'

export const skillNames: Record<Skill, string> = {
  L_BOUND: 'Loop boundaries', L_STOP: 'Loop termination', L_UPDATE: 'Counter updates', L_ACCUM: 'Accumulation',
  L_WHILE_CHECK: 'While entry check', L_DO_FLOW: 'Do-while execution order',
  R_BASE: 'Base cases', R_CALL: 'Child arguments', R_RETURN: 'Return expressions', R_LIFO: 'Return order',
  R_TAIL_ARGS: 'Accumulator arguments', R_TAIL_RETURN: 'Direct returns',
  R_BRANCH_ORDER: 'Child call order', R_BRANCH_RESULT: 'Saved child results', R_BRANCH_FRAME: 'Separate invocations',
}

export const topicSkills: Record<Topic, readonly Skill[]> = {
  loops: ['L_BOUND', 'L_STOP', 'L_UPDATE', 'L_ACCUM'],
  recursion: ['R_BASE', 'R_CALL', 'R_RETURN', 'R_LIFO'],
}

export const misconceptionNames: Record<string, string> = {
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
    tag, skill, targetFamily, feedbackKey: tag, prompt: ({ decision }) => decision.check, supports, isDiscriminatingOpportunity,
    matches: (step, choice) => choice.mistakeTag === tag && choice.id !== step.decision.expectedChoiceId
      && isDiscriminatingOpportunity(step),
  }
}

const rules = [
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
