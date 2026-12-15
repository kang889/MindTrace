import { shuffled, deriveSeed } from '../engine/rng'
import { reasoningProbe } from '../learning/reasoning'
import type { QuestExampleId } from './examples'
import type { WorldInteraction } from '../game/bridge'
import type { CustomTrace, Transition } from './customTrace'
import { isInt } from './customTrace'

export type CustomInput = { source: string; trace: CustomTrace; exampleId?: QuestExampleId }
type Choice = { id: string; label: string; value: number | boolean }
type Answer = {
  index: number
  choice: number | boolean
  correct: boolean
  assisted: boolean
  confirmation?: 'supported' | 'refuted' | 'inconclusive' | 'skipped'
}
export type CustomSession = {
  id: string
  seed: number
  index: number
  revision: number
  phase: 'orient' | 'play' | 'repair' | 'complete'
  answers: Answer[]
  assistance: boolean
  action?: { correct: boolean; choiceId: string }
  verdict?: string
}
export type CustomCommand =
  | { kind: 'commit'; intent: WorldInteraction }
  | { kind: 'retry' | 'hint'; revision: number }
  | { kind: 'confirm'; revision: number; answer: number | null }

let pending: CustomInput | undefined
export function prepareCustomQuest(input?: CustomInput) { pending = input }
export function pendingCustomQuest() { return pending }

export function customChoices(step: Transition | undefined, seed: number, index: number): Choice[] {
  if (!step?.assessable || step.answer === undefined) return []
  const answer = step.answer
  const values: (number | boolean)[] = step.observed === 'reference-write' && step.wrong !== undefined ? [answer, step.wrong]
    : typeof answer === 'boolean' ? [answer, !answer] :
    [...new Set([answer, step.wrong, answer + 1, answer - 1, 0])].filter(isInt).slice(0, 3)
  return shuffled(values, deriveSeed(seed, index + 1)).map((value, i) => ({
    id: index + ':' + i, label: step.observed === 'reference-write' ? 'Cell ' + value : typeof value === 'boolean' ? value ? 'True' : 'False' : String(value), value,
  }))
}

export function customConfirmation(step: Transition | undefined, session: CustomSession) {
  const answer = session.answers.at(-1)
  if (answer?.assisted || answer?.correct !== false || answer.confirmation || answer.index !== session.index) return
  if (step?.observed === 'array-value' && step.wrong === answer.choice) {
    return reasoningProbe('A_VALUE.USE_INDEX', session.seed, session.index, false)
  }
  if (step?.observed === 'dereference' && step.wrong !== undefined && step.wrong === answer.choice) {
    return reasoningProbe('P_DEREF.WRONG_TARGET', session.seed, session.index, false)
  }
  if (step?.observed === 'reference-write' && step.wrong === answer.choice) {
    return reasoningProbe('P_REF_PARAM.LOCAL_COPY', session.seed, session.index, false)
  }
  if (step?.observed === 'loop-update' && step.wrong === answer.choice) {
    const start = 12 + session.seed % 9
    return { prompt: 'A different counter is ' + start + '. What value is stored after counter += 2?',
      options: [String(start + 2), String(start), String(start + 1)], correct: 0,
      outcomes: ['refuted', 'supported', 'inconclusive'] as const }
  }
}

export function createCustomSession(id: string, seed: number): CustomSession {
  return { id, seed, index: 0, revision: 0, phase: 'orient', answers: [], assistance: false }
}

export function reduceCustomSession(trace: CustomTrace, session: CustomSession, command: CustomCommand): CustomSession {
  const { index, id, revision, phase } = session
  const step = trace.steps[index]
  if (command.kind === 'commit') {
    const intent = command.intent
    if (intent.runId !== id || intent.revision !== revision) return session
    if (phase === 'orient' && intent.id === 'orient') return { ...session, revision: revision + 1, phase: 'play' }
    if (phase !== 'play') return session
    const choices = customChoices(step, session.seed, index)
    const choice = choices.find(({ id }) => id === intent.id)
    if (!choice && (choices.length || intent.id !== 'continue')) return session
    const correct = !choice || step.answer === choice.value
    // One initial error and one accepted answer per decision are enough for the learning record.
    const retain = choice && (correct || session.answers.at(-1)?.index !== index)
    const answers = retain ? [...session.answers, { index, choice: choice.value, correct, assisted: session.assistance }] : session.answers
    if (!correct) return { ...session, answers, revision: revision + 1, phase: 'repair', assistance: true,
      action: { correct, choiceId: intent.id } }
    return { ...session, answers, revision: revision + 1, index: index + 1, assistance: false,
      verdict: undefined, phase: index + 1 === trace.steps.length ? 'complete' : 'play', action: choice ? { correct, choiceId: intent.id } : undefined }
  }
  if (command.revision !== revision) return session
  if (command.kind === 'hint' && phase === 'play' && step.assessable) {
    return { ...session, revision: revision + 1, phase: 'repair', assistance: true, action: undefined }
  }
  if (phase !== 'repair') return session
  const probe = customConfirmation(step, session)
  if (command.kind === 'retry') {
    return probe ? session : { ...session, revision: revision + 1, phase: 'play', verdict: undefined, action: undefined }
  }
  if (command.kind !== 'confirm' || !probe) return session
  const answer = command.answer
  const outcome = answer === null ? 'skipped' : probe.outcomes?.[answer]
  if (!outcome) return session
  const expected = probe.options[probe.correct]
  const previous = session.answers.at(-1)!
  return { ...session, revision: revision + 1, answers: [...session.answers.slice(0, -1), { ...previous, confirmation: outcome }],
    action: undefined, verdict: answer === null ? 'Reasoning check skipped.' : answer === probe.correct ? 'That reasoning is correct.' : 'In that example, the answer is ' + expected + '.' }
}
