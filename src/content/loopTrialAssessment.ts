import { loops } from './loops'
import type { ProductItem } from './assessmentForms'
import { loopSource, loopUpdate } from '../engine/loops'
import { signature } from '../engine/signature'
import type { LoopConfig, Skill } from '../engine/types'

const common = ['L_BOUND', 'L_STOP', 'L_UPDATE', 'L_ACCUM'] as const

function buildBank(fixture: LoopConfig, trialSkills: readonly Skill[], suffix: string): ProductItem[] {
  const { kind, step } = fixture
  return trialSkills.flatMap((primary, group) => [0, 1, 2].map((index) => {
    const start = step < 0 ? 8 + index : 1 + index
    const falseEntry = primary === 'L_WHILE_CHECK' || primary === 'L_DO_FLOW' && index < 2
    const span = 3 * step
    const config: LoopConfig = {
      ...fixture, start, bound: falseEntry ? start : start + span, initialSum: group + 1,
      compare: falseEntry ? '<' : step < 0 ? '>=' : '<=',
    }
    const { bound, initialSum } = config
    const end = bound + step
    const total = initialSum + (start + bound) * 2
    const next = start + step
    const beforeCheck = kind !== 'for' && index === 0
    const updateTag = kind === 'while' ? 'L_WHILE.SKIP_UPDATE' : 'L_DO.CHECK_BEFORE_UPDATE'
    const data: Partial<Record<Skill, { prompt: string; values: readonly (number | string)[]; mistakes: Record<number, string>; explanation: string }>> = {
      L_BOUND: {
        prompt: 'What is the last value of i that executes the body?', values: [bound, bound - step, end],
        mistakes: { 1: 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE' }, explanation: `The comparison includes equality, so the loop runs at i = ${bound}.`,
      },
      L_STOP: {
        prompt: 'At what value of i does the condition first become false?', values: [end, end + step, bound],
        mistakes: { 1: 'L_STOP.BODY_AFTER_FALSE' }, explanation: `The check is true at ${bound}. The update moves i to ${end}, where the check fails.`,
      },
      L_UPDATE: beforeCheck ? {
        prompt: 'Which operation runs immediately after sum += i in the first body?',
        values: ['Update i', 'Check the condition', 'Add i to sum again'], mistakes: { 1: updateTag },
        explanation: `${loopUpdate(step)} is the next statement. Execution checks the condition after the update.`,
      } : {
        prompt: 'What is i just after the first counter update?',
        values: Math.abs(step) > 1 ? [next, start + Math.sign(step), start - step] : [next, start, next + step],
        mistakes: Math.abs(step) > 1 ? { 1: 'L_UPDATE.ASSUME_UNIT', 2: 'L_UPDATE.WRONG_DIRECTION' } : { 1: 'L_UPDATE.UNCHANGED' },
        explanation: `The update ${loopUpdate(step)} changes i from ${start} to ${next}.`,
      },
      L_ACCUM: {
        prompt: 'What is sum after the loop finishes?', values: [total, bound, total - initialSum],
        mistakes: { 1: 'L_ACCUM.OVERWRITE' }, explanation: `Add the four counter values from ${start} to ${bound} to the starting sum of ${initialSum}.`,
      },
      L_WHILE_CHECK: {
        prompt: 'How many times does the body run?', values: [0, 1, 2], mistakes: { 1: 'L_WHILE.BODY_BEFORE_CHECK' },
        explanation: `The first condition is ${start} < ${bound}, which is false. A while checks before running its body.`,
      },
      L_DO_FLOW: falseEntry ? {
        prompt: 'How many times does the body run?', values: [1, 0, 2], mistakes: { 1: 'L_DO.SKIP_FIRST_BODY' },
        explanation: `The body runs first. The update gives i = ${next}, then the condition is false.`,
      } : {
        prompt: 'What happens immediately after the first condition check?',
        values: ['Run another body', 'Exit the loop', 'Reset i'], mistakes: { 1: 'L_DO.PREMATURE_EXIT' },
        explanation: `The first check uses i = ${next}. It is still within the limit, so the body runs again.`,
      },
    }
    const item = data[primary]!
    return {
      id: `MT-${suffix}-${primary}-${index + 1}`, topic: 'loops', primary, tags: [...new Set(Object.values(item.mistakes))],
      mistakes: item.mistakes, signature: signature(config), templateId: config.templateId, contentVersion: 2, difficulty: 1,
      code: loopSource(config), prompt: item.prompt, answers: item.values.map(String), correct: 0, explanation: item.explanation,
    }
  }))
}

export const ascendingForItems = buildBank(loops.step, common, 'FOR-UP')
export const descendingForItems = buildBank(loops.down, common, 'FOR-DOWN')
export const unitDescendingForItems = buildBank({ ...loops.down, step: -1 }, common, 'FOR-DOWN-UNIT')
export const whileItems = buildBank(loops.while, [...common, 'L_WHILE_CHECK'], 'WHILE')
export const doWhileItems = buildBank(loops.doWhile, [...common, 'L_DO_FLOW'], 'DO')
