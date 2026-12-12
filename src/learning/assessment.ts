import { assessmentForms } from '../content/assessmentForms'
import type { Form } from '../content/assessmentForms'
import { deriveSeed, shuffled } from '../engine/rng'
import type { Topic } from '../engine/types'

export type Assessment = { form: Form; repeatedPool: boolean; answers: readonly number[] }
export type FormHistory = readonly Form[]

export function startAssessment(seed: number, seen: FormHistory): Assessment {
  const previous = seen.at(-1)
  return {
    form: previous === 'A' ? 'B' : previous === 'B' ? 'A' : seed % 2 ? 'A' : 'B',
    repeatedPool: seen.includes('A') && seen.includes('B'),
    answers: [],
  }
}

export function questionAt(topic: Topic, seed: number, form: Form, index: number) {
  const item = assessmentForms[topic][form][index]
  if (!item) return
  return {
    id: item.id, code: item.code, prompt: item.prompt,
    choices: shuffled(item.answers.map((label, id) => ({ id, label })), deriveSeed(seed, 20 + index)),
  }
}

export function submitAnswer(topic: Topic, assessment: Assessment, itemId: string, choice: number): Assessment {
  const item = assessmentForms[topic][assessment.form][assessment.answers.length]
  if (!item || item.id !== itemId || !Number.isInteger(choice) || choice < 0 || choice >= item.answers.length) return assessment
  return { ...assessment, answers: [...assessment.answers, choice] }
}

export function assessmentReview(topic: Topic, assessment: Assessment) {
  const items = assessmentForms[topic][assessment.form]
  if (assessment.answers.length !== items.length) return []
  return items.map((item, index) => ({
    id: item.id, prompt: item.prompt, code: item.code, primary: item.primary, secondary: item.secondary,
    correct: item.correct === assessment.answers[index],
    selected: item.answers[assessment.answers[index]], answer: item.answers[item.correct], explanation: item.explanation,
  }))
}

export function answerEvidence(topic: Topic, assessment: Assessment, index: number) {
  const item = assessmentForms[topic][assessment.form][index]
  return { correct: assessment.answers[index] === item.correct, primary: item.primary, secondary: item.secondary }
}

export function questionIds(topic: Topic, form: Form) {
  return assessmentForms[topic][form].map(({ id }) => id)
}
