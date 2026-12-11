import { buildProgram } from '../engine/generate'
import { loops } from '../content/loops'
import { recursion } from '../content/recursion'
import { confirmation, firstError } from '../learning/diagnose'
import type { Evidence } from '../learning/diagnose'
import type { Program, Topic } from '../engine/types'

export type Intent = {
  runId: string
  variantId: string
  decisionId: string
  revision: number
  choiceId: string
  source: 'world' | 'accessible-control'
}
export type Commit = Intent & { correct: boolean; attempt: number; assisted: boolean }
export type Session = {
  runId: string
  program: Program
  index: number
  revision: number
  phase: 'orient' | 'play' | 'confirm' | 'repair' | 'retry' | 'complete'
  attempts: number
  assisted: boolean
  evidence: readonly Evidence[]
  history: readonly Commit[]
  feedback?: { choice: string; evidence?: Evidence }
  lastAction?: { correct: boolean; choiceId: string; message: string }
}

export type Command =
  | { type: 'restart'; runId: string }
  | { type: 'orient'; runId: string }
  | { type: 'commit'; intent: Intent }
  | { type: 'confirm'; answer: number | null }
  | { type: 'retry' }
  | { type: 'hint' }

export function createSession(topic: Topic, runId: string): Session {
  return {
    runId, program: buildProgram(topic === 'loops' ? loops.entry : recursion.entry),
    phase: 'orient', index: 0, revision: 0, attempts: 0, assisted: false, evidence: [], history: [],
  }
}

export function getStep(session: Session) {
  return session.program.steps[Math.min(session.index, session.program.steps.length - 1)]
}

export function reduceSession(session: Session, command: Command): Session {
  const { decision } = getStep(session)
  switch (command.type) {
    case 'restart':
      return createSession(session.program.config.topic, command.runId)
    case 'orient':
      return session.phase === 'orient' && command.runId === session.runId
        ? { ...session, phase: 'play', revision: session.revision + 1 } : session
    case 'confirm': {
      if (session.phase !== 'confirm') return session
      const { answer } = command
      if (answer !== null && (!Number.isInteger(answer) || answer < 0 || answer >= (decision.check?.options.length ?? 0))) return session
      const candidate = session.feedback?.evidence
      const evidence = candidate && confirmation(decision, candidate, answer)
      return {
        ...session, phase: 'repair', revision: session.revision + 1,
        evidence: evidence ? [...session.evidence, evidence] : session.evidence,
      }
    }
    case 'retry':
      return session.phase === 'repair'
        ? { ...session, phase: 'retry', revision: session.revision + 1, feedback: undefined } : session
    case 'hint':
      if (session.phase !== 'play' && session.phase !== 'retry') return session
      return {
        ...session, phase: 'repair', assisted: true, revision: session.revision + 1,
        feedback: undefined, lastAction: undefined,
      }
    case 'commit': {
      const intent = command.intent
      if ((session.phase !== 'play' && session.phase !== 'retry') || intent.runId !== session.runId
        || intent.variantId !== session.program.config.variantId || intent.decisionId !== decision.id
        || intent.revision !== session.revision
        || (intent.source !== 'world' && intent.source !== 'accessible-control')) return session
      const choice = decision.options.find((option) => option.id === intent.choiceId)
      if (!choice) return session

      const correct = choice.id === decision.expectedChoiceId
      const attempt = session.attempts + 1
      const common = {
        ...session, revision: session.revision + 1,
        history: [...session.history, { ...intent, correct, attempt, assisted: session.assisted || attempt > 1 }],
      }
      if (correct) {
        return {
          ...common, index: session.index + 1, attempts: 0, assisted: false, feedback: undefined,
          phase: session.index + 1 === session.program.steps.length ? 'complete' : 'play',
          lastAction: { correct: true, choiceId: choice.id, message: decision.effect },
        }
      }
      const evidence = attempt === 1 && !session.assisted ? firstError(decision, choice) : undefined
      return {
        ...common, phase: attempt === 1 && !session.assisted && decision.check ? 'confirm' : 'repair',
        attempts: attempt, assisted: true, feedback: { choice: choice.label, evidence },
        evidence: evidence ? [...session.evidence, evidence] : session.evidence,
        lastAction: { correct: false, choiceId: choice.id, message: 'Step paused for a reasoning check.' },
      }
    }
  }
}
