import { trialForConfig } from '../engine/concepts/registry'
import { learnerEvidence } from '../session/controller'
import type { Session } from '../session/controller'
import { gapKey, inspectEvidence } from './diagnose'
import type { Evidence, Gap } from './diagnose'
import { conceptFeedback, explainStep } from './feedback'
import { reportPatterns } from './mastery'

const label = ({ skill, mistakeTag }: Gap) => conceptFeedback(skill, mistakeTag).focus
const error = ({ kind }: Evidence) => kind === 'suspected' || kind === 'generic_error' || kind === 'transfer_fail'
type RankedGap = ReturnType<typeof inspectEvidence>['gaps'][number]

function recordedPlan(session: Session) {
  const event = session.events.find(({ kind }) => kind === 'practice_planned' || kind === 'practice_unavailable')
  const audit = event?.kind === 'practice_unavailable'
    ? event.payload.audit as { ranked?: unknown; rejected?: unknown } | undefined : event?.payload
  const ranked: readonly RankedGap[] = Array.isArray(audit?.ranked) ? audit.ranked : []
  const rejected: readonly { target?: string; reason: string }[] = Array.isArray(audit?.rejected) ? audit.rejected : []
  return { ranked, rejected }
}

function nextChallenge(session: Session, evidence: readonly Evidence[], observedDifficulty: boolean) {
  const { next } = session
  const { ranked, rejected } = recordedPlan(session)
  const rejectedTarget = (gap: Gap) => rejected.some(({ target, reason }) => target === gapKey(gap) && reason === 'no_fresh_valid_variant')
  const observed = next?.target ?? ranked.find(rejectedTarget) ?? (!next ? ranked[0] : undefined)
  const source = evidence.filter(({ evidenceId }) => observed?.sourceIds?.includes(evidenceId))
  const failures = source.filter(error)
  const contexts = new Set(failures.filter(({ unassisted }) => unassisted).map(({ contextKey }) => contextKey))
  const supported = source.some(({ kind }) => kind === 'supported')
  const observation = !observed ? observedDifficulty ? 'A mistake or use of help was recorded, but the review found no specific difficulty.'
    : 'No mistake or use of help was recorded in this challenge.'
    : `${supported ? 'Difficulty shown in your reasoning' : observed.mistakeTag ? contexts.size > 1 ? 'Difficulty seen in several steps' : 'Possible difficulty'
      : failures.length ? 'Mistake to review' : source.some(({ kind }) => kind === 'assisted_pass') ? 'Used help' : 'Area to check'} · ${label(observed)}`
  if (!next) return { observation, personalised: false, action: 'A fresh practice challenge is unavailable. You can still take the final assessment.' }
  const example = next.repeated ? 'a familiar example' : 'a fresh example'
  if (!next.target) {
    const unavailable = ranked.find(rejectedTarget)
    return {
      observation, personalised: false,
      action: `Parallel practice gives you ${example} that uses the same rules.`,
      reason: unavailable ? `A fresh challenge for ${label(unavailable).toLowerCase()} was unavailable.`
        : 'The review found no specific difficulty to target.',
    }
  }
  const selected = next.target
  const index = ranked.findIndex((gap) => gapKey(gap) === gapKey(selected))
  const previousOnly = source.length > 0 && source.every(({ runId }) => runId !== session.runId)
  const place = previousOnly ? 'in earlier practice' : source.some(({ runId }) => runId !== session.runId)
    ? 'across your practice cycles' : 'in Challenge 1'
  const reason = supported
    ? `Your reasoning answer showed this difficulty ${place}.`
    : contexts.size > 1 ? `You made a similar mistake in different steps ${place}.`
      : failures.length ? `You made a mistake ${place}. The next challenge checks whether you can apply this rule on your own.`
        : source.some(({ kind }) => kind === 'assisted_pass') ? `You used help with this ${place}.` : undefined
  const current = ranked[index]
  const skipped = index > 0 ? ranked.slice(0, index).find(rejectedTarget) : undefined
  const tied = current && ranked.some((candidate, position) => position !== index && candidate.confidence === current.confidence
    && candidate.contexts.length === current.contexts.length)
  const focus = selected.mistakeTag?.startsWith('L_BOUND.') ? 'what happens right at the loop limit' : label(selected).toLowerCase()
  return {
    observation, personalised: !next.repeated && next.reason !== 'parallel',
    action: `Challenge 2 will check ${focus} with ${example}.`,
    reason: [reason, skipped ? `A fresh example for ${label(skipped).toLowerCase()}, considered first, was unavailable.`
      : tied ? 'Several difficulties had similar evidence. The challenge starts with this one.' : undefined].filter(Boolean).join(' ') || undefined,
  }
}

export function describeDiscovery(session: Session) {
  const topic = session.program.config.topic
  const { skills } = trialForConfig(session.program.config)
  const cumulative = learnerEvidence(session)
  const open = inspectEvidence(topic, cumulative, skills).gaps
  const room = session.rooms[0]
  const commits = session.history.filter(({ meaningful, variantId }) => meaningful && variantId === room?.config.variantId)
  const strengths = skills.filter((skill) => !room?.repeated && commits.some((entry) =>
    entry.skill === skill && entry.correct && !entry.assisted && entry.attempt === 1)
    && !commits.some((entry) => entry.skill === skill && (!entry.correct || entry.assisted)))
  const notes = skills.flatMap((skill) => {
    const related = commits.filter((entry) => entry.skill === skill)
    const wrong = related.find(({ correct }) => !correct)
    const helped = related.some(({ assisted, correct }) => assisted && correct)
    const solved = related.filter(({ assisted, correct, attempt }) => !assisted && correct && attempt === 1).length
    const gaps = open.filter((candidate) => candidate.skill === skill && candidate.mistakeTag && candidate.confidence !== 'assistance')
    const earlier = open.some((candidate) => candidate.skill === skill && candidate.sourceIds?.some((id) =>
      cumulative.some((item) => item.evidenceId === id && item.runId !== session.runId)))
    if (!wrong && !helped && !earlier) return []
    const status = [wrong ? 'Incorrect choice' : undefined, helped ? 'Used help' : undefined,
      earlier ? 'Earlier practice' : undefined].filter(Boolean).join(' · ')
    const exampleStep = wrong && session.program.steps.find(({ decision }) => decision.id === wrong.decisionId)
    const example = exampleStep && explainStep(session.program, exampleStep, wrong.choiceId)
    const hypotheses = gaps.map((gap) =>
      cumulative.some((item) => gap.sourceIds?.includes(item.evidenceId) && item.kind === 'supported')
        ? `Your reasoning answer showed difficulty with ${label(gap).toLowerCase()}.`
        : `This choice may point to difficulty with ${label(gap).toLowerCase()}.`)
    return [{
      skill, status, hypotheses, solved: !room?.repeated ? solved : 0,
      example: exampleStep && example?.selected && example.correct
        ? `At line ${exampleStep.decision.line}, you chose “${example.selected}”. The code needed “${example.correct}”. ${example.operation}.` : undefined,
    }]
  })
  const unchecked = skills.filter((skill) => !strengths.includes(skill) && !notes.some((note) => note.skill === skill))
  const observedDifficulty = commits.some(({ correct, assisted }) => !correct || assisted)
  return { strengths, notes, unchecked, observedDifficulty, next: nextChallenge(session, cumulative, observedDifficulty) }
}

export function describePractice(session: Session) {
  const practice = session.rooms[session.custom ? 0 : 1]
  const target = practice.target
  const commits = session.history.filter(({ variantId, meaningful }) => meaningful && variantId === practice.config.variantId)
  const opportunities = practice.opportunities ?? []
  const tested = target ? commits.filter(({ decisionId }) => opportunities.some((item) => item.decisionId === decisionId)) : commits
  const wrong = tested.some(({ correct }) => !correct)
  const helped = tested.some(({ correct, assisted }) => correct && assisted)
  const verifiedFocus = !target || opportunities.every(({ independentlyCorrect }) => independentlyCorrect)
  const outcome = !tested.length ? 'This challenge did not test the focus.'
    : wrong || helped ? [wrong && 'You made an incorrect choice.', helped && 'You completed a step with help.'].filter(Boolean).join(' ')
      : !verifiedFocus ? 'Some steps still need a check without help.'
        : target ? 'You got each of those decisions right on the first try without help.'
        : 'You worked through the practice decisions correctly on your first try without help.'
  const remaining = reportPatterns(session.program.config.topic, learnerEvidence(session)).filter(({ status }) => status === 'open')
  const open = new Set(remaining.map(gapKey))
  const verified = session.evidence.filter((item) => item.variantId === practice.config.variantId && item.relatedEvidenceIds?.length
    && item.unassisted && item.fresh !== false && (item.kind === 'repair_pass' || item.kind === 'independent_pass') && !open.has(gapKey(item)))
  const trial = trialForConfig(session.program.config)
  const untested = new Set(remaining.filter((gap) => !trial.opportunities(session.program, gap).length).map(gapKey))
  return {
    title: target ? conceptFeedback(target.skill).name : 'Practice with the same rules',
    focus: target?.mistakeTag ? label(target) : undefined, outcome, repeated: practice.repeated,
    verified: [...new Set(verified.map(label))],
    remaining: [...new Set(remaining.filter((gap) => !untested.has(gapKey(gap))).map(label))],
    untested: [...new Set(remaining.filter((gap) => untested.has(gapKey(gap))).map(label))],
  }
}
