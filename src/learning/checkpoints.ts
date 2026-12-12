import type { Skill } from '../engine/types'
import { trialForConfig } from '../engine/concepts/registry'
import { learnerEvidence } from '../session/controller'
import type { Session } from '../session/controller'
import { gapKey } from './diagnose'
import { reportPatterns } from './mastery'
import { misconceptionNames, skillNames } from './misconceptions'

const namePattern = ({ skill, mistakeTag }: { skill: Skill; mistakeTag?: string }) =>
  mistakeTag && misconceptionNames[mistakeTag] || skillNames[skill]

const skillInAction: Record<Skill, string> = {
  L_BOUND: 'deciding what happens when the counter reaches its limit',
  L_STOP: 'deciding when the loop should stop',
  L_UPDATE: 'working out how the counter changes',
  L_ACCUM: 'keeping track of the running total',
  L_WHILE_CHECK: 'checking the condition before entering the while body',
  L_DO_FLOW: 'following the order of a do-while loop',
  R_BASE: 'working out when a call stops or what it returns at that point',
  R_CALL: 'working out which value to pass to the next call',
  R_RETURN: 'combining the current call’s value with the smaller call’s result',
  R_LIFO: 'following which call receives a returned value',
  R_TAIL_ARGS: 'passing the updated total to the next call',
  R_TAIL_RETURN: 'passing a child’s return back unchanged',
  R_BRANCH_ORDER: 'finishing the first child before starting the second',
  R_BRANCH_RESULT: 'keeping and combining both child results',
  R_BRANCH_FRAME: 'tracking separate calls with the same input',
}

export function describeDiscovery(session: Session) {
  const topic = session.program.config.topic
  const { skills } = trialForConfig(session.program.config)
  const cumulative = learnerEvidence(session)
  const mistakes = new Set(reportPatterns(topic, cumulative).filter(({ status }) => status === 'open').map(({ skill }) => skill))
  const currentMistakes = new Set(reportPatterns(topic, session.evidence).filter(({ status }) => status === 'open').map(({ skill }) => skill))
  const helped = new Set(session.history.filter(({ meaningful, assisted }) => meaningful && assisted).map(({ skill }) => skill))
  const independent = new Set(session.history.filter(({ meaningful, assisted, correct, attempt }) =>
    meaningful && !assisted && correct && attempt === 1).map(({ skill }) => skill))
  const strengths = skills.filter((skill) => independent.has(skill) && !currentMistakes.has(skill) && !helped.has(skill))
  const difficulties = skills.flatMap((skill) => mistakes.has(skill) ? [currentMistakes.has(skill)
    ? `You had trouble ${skillInAction[skill]}.` : `An earlier cycle showed difficulty ${skillInAction[skill]}.`]
    : helped.has(skill) ? [`You used help with ${skillInAction[skill]}.`] : [])
  const target = session.next?.target?.skill
  const example = session.next?.repeated ? 'a familiar example' : 'a fresh example'
  const selected = session.next?.target
  const prior = selected?.sourceIds?.some((id) => cumulative.some((item) => item.evidenceId === id && item.runId !== session.runId))
  const focus = selected?.mistakeTag?.startsWith('L_BOUND.') ? 'what happens right at the loop limit'
    : selected && namePattern(selected).toLowerCase()
  const next = selected && target
    ? `You’ll revisit ${focus} with ${example} ${prior ? 'based on an earlier practice cycle.'
      : `after ${mistakes.has(target) ? 'a mistake' : 'using help'} in Challenge 1.`}`
    : `You’ll use the same rules with ${example} to check how they apply to different values.`
  return { strengths, difficulties, next }
}

export function describePractice(session: Session) {
  const practice = session.rooms[1]
  const target = practice.target?.skill
  const opportunities = practice.opportunities ?? []
  const doneWithoutHelp = target
    ? opportunities.length > 0 && opportunities.every(({ independentlyCorrect }) => independentlyCorrect)
    : practice.independentAttempts > 0 && !session.history.some(({ variantId, meaningful, assisted, correct }) =>
      variantId === practice.config.variantId && meaningful && (assisted || !correct))
  const title = target ? skillNames[target] : 'Practice with the same rules'
  const outcome = doneWithoutHelp
    ? practice.repeated ? 'You solved the familiar trace without help. This skill still needs a check with a fresh example.'
      : target ? 'You got each of those decisions right on the first try without help.'
        : 'You worked through the practice decisions correctly on your first try without help.'
    : target ? 'You still needed help with some of those decisions.'
      : 'You used help on some practice decisions.'
  const remaining = reportPatterns(session.program.config.topic, learnerEvidence(session)).filter(({ status }) => status === 'open')
  const open = new Set(remaining.map(gapKey))
  const verified = session.evidence.filter((item) => item.variantId === practice.config.variantId && item.relatedEvidenceIds?.length
    && (item.kind === 'repair_pass' || item.kind === 'independent_pass') && !open.has(gapKey(item)))
  return { title, outcome, verified: [...new Set(verified.map(namePattern))], remaining: [...new Set(remaining.map(namePattern))] }
}
