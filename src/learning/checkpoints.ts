import type { Skill } from '../engine/types'
import type { Session } from '../session/controller'
import { reportPatterns } from './mastery'
import { skillNames, topicSkills } from './misconceptions'

const skillInAction: Record<Skill, string> = {
  L_BOUND: 'deciding what happens when the counter reaches its limit',
  L_STOP: 'deciding when the loop should stop',
  L_UPDATE: 'working out how the counter changes',
  L_ACCUM: 'keeping track of the running total',
  R_BASE: 'working out when a call stops or what it returns at that point',
  R_CALL: 'working out which value to pass to the next call',
  R_RETURN: 'combining the current call’s value with the smaller call’s result',
  R_LIFO: 'following which call receives a returned value',
}

export function describeDiscovery(session: Session) {
  const topic = session.program.config.topic
  const mistakes = new Set(reportPatterns(topic, session.evidence).filter(({ status }) => status === 'open').map(({ skill }) => skill))
  const helped = new Set(session.history.filter(({ meaningful, assisted }) => meaningful && assisted).map(({ skill }) => skill))
  const independent = new Set(session.history.filter(({ meaningful, assisted, correct, attempt }) =>
    meaningful && !assisted && correct && attempt === 1).map(({ skill }) => skill))
  const strengths = topicSkills[topic].filter((skill) => independent.has(skill) && !mistakes.has(skill) && !helped.has(skill))
  const difficulties = topicSkills[topic].flatMap((skill) => mistakes.has(skill) ? [`You had trouble ${skillInAction[skill]}.`]
    : helped.has(skill) ? [`You used help with ${skillInAction[skill]}.`] : [])
  const target = session.next?.target?.skill
  const example = session.next?.repeated ? 'a familiar example' : 'a fresh example'
  const next = target
    ? `You’ll revisit ${skillNames[target].toLowerCase()} with ${example} after ${mistakes.has(target) ? 'a mistake' : 'using help'} in Challenge 1.`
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
  return { title, outcome }
}
