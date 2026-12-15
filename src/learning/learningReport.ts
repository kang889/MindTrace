import type { Skill } from '../engine/types'
import { defaultTrial, getTrial } from '../engine/concepts/registry'
import { assessmentReview } from './assessment'
import { cumulativeEvidence } from './diagnose'
import { reportPatterns } from './mastery'
import type { LearningReport } from './mastery'
import { conceptFeedback } from './feedback'

export const conceptStatusLabels = {
  understanding_demonstrated: 'Understanding demonstrated',
  needs_practice: 'Needs more practice',
  not_assessed: 'Not assessed',
} as const

type ConceptStatus = keyof typeof conceptStatusLabels
// current: visible plain-language result and open difficulties. practice: reviewed rule when practice is needed.
// details: secondary evidence and history shown under "How we know".
export type ConceptSummary = { skill: Skill; status: ConceptStatus; current: string[]; practice?: string; details: string[] }

const list = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })

export function assessmentStatus({ assessment, completed }: LearningReport) {
  if (!assessment) return 'Assessment not started'
  if ('items' in assessment && assessment.items.length === 0) return 'Assessment unavailable'
  return completed ? 'Assessment complete' : 'Assessment incomplete'
}

export function challengeProgress({ rooms, customDiscoveryId }: LearningReport) {
  if (customDiscoveryId) return rooms.length ? 'Authored practice complete' : 'Authored practice incomplete'
  return `${rooms.length} of 2 challenges complete`
}

export function summarizeLearningReport(report: LearningReport, records: readonly LearningReport[] = [],
  assessmentOnly = Boolean(report.customDiscoveryId)) {
  const trial = getTrial(report.trialId) ?? defaultTrial(report.topic)
  const previous = records.filter((entry) => entry.topic === report.topic && (entry.trialId ?? defaultTrial(entry.topic).id) === trial.id)
  const review = report.completed && report.assessment ? assessmentReview(report.topic, report.assessment) : []
  const freshReview = review.filter(({ fresh }) => fresh)
  const cumulative = cumulativeEvidence(report.topic, previous, report.runId, report.evidence)
  const patterns = cumulative.length ? reportPatterns(report.topic, cumulative) : report.patterns
  const concepts = trial.skills.map((skill): ConceptSummary => {
    const evidence = cumulative.filter((item) => item.skill === skill)
    const direct = freshReview.filter(({ primary }) => primary === skill)
    const missed = direct.some(({ correct }) => !correct)
    const passed = direct.length > 0 && !missed
    // The skill record excludes steps that only offer one choice. A linked
    // practice pass separately records an independently tested target.
    const independent = [...previous, report].some(({ skills }) => skills.some((record) =>
      record.skill === skill && record.status === 'independent_gameplay'))
      || evidence.some(({ kind, unassisted, relatedEvidenceIds, meaningful, fresh }) => unassisted && fresh !== false
        && (kind === 'repair_pass' || kind === 'independent_pass' && (relatedEvidenceIds?.length || meaningful === true)))
    const wasAssisted = evidence.some(({ kind }) => kind === 'assisted_pass')
      || !evidence.length && report.skills.some((record) => record.skill === skill && record.status === 'practised_with_help')
    const observations = patterns.filter((pattern) => pattern.skill === skill)
    const open = observations.filter(({ status }) => status === 'open')
    const specific = open.filter(({ mistakeTag }) => mistakeTag !== undefined)
    const names = (items: readonly { mistakeTag?: string }[]) => list.format([...new Set(items.flatMap(({ mistakeTag }) => {
      const label = mistakeTag && conceptFeedback(skill, mistakeTag).focus
      return typeof label === 'string' && label ? [label.toLowerCase()] : []
    }))])

    // A fresh question can resolve a general concern. A specific gameplay
    // pattern requires independent evidence on that operation.
    const unresolved = passed ? specific : open
    const status: ConceptStatus = missed || unresolved.length ? 'needs_practice'
      : passed || independent && !assessmentOnly ? 'understanding_demonstrated' : 'not_assessed'
    const observed = names(unresolved.filter(({ evidence }) => evidence === 'supported'))
    const possible = names(unresolved.filter(({ evidence }) => evidence === 'possible'))
    const gaps = [observed && `You still need to practise ${observed} without hints.`,
      possible && `An earlier answer suggests you may need more practice with ${possible}.`,
      !observed && !possible && unresolved.length ? 'An earlier mistake on this concept hasn’t been checked again without hints yet.' : '']
      .filter(Boolean)

    const repaired = names(observations.filter(({ status, verifiedBy }) => status === 'corrected' && verifiedBy !== 'transfer'))
    const assessedRepair = names(observations.filter(({ status, verifiedBy }) => status === 'corrected' && verifiedBy === 'transfer'))
    // A repair stays history when the same mistake later reopened the gap.
    const openTags = new Set(open.flatMap(({ mistakeTag }) => mistakeTag ? [mistakeTag] : []))
    const relapsed = names(evidence.filter(({ kind, unassisted, mistakeTag }) => kind === 'repair_pass' && unassisted
      && mistakeTag !== undefined && openTags.has(mistakeTag)))
    const repairedSentence = repaired && `You corrected an earlier mistake about ${repaired} in a new challenge without help.`
    const single = direct.length === 1
    const wrong = direct.filter(({ correct }) => !correct).length
    const result = missed ? single ? 'You got a question about this concept wrong in the final assessment.'
      : `You got ${wrong === direct.length ? direct.length : `${wrong} of ${direct.length}`} questions about this concept wrong in the final assessment.`
      : passed ? single ? 'You answered a new question about this concept correctly, without help.'
        : `You answered ${direct.length} new questions about this concept correctly, without help.`
        : status === 'understanding_demonstrated' ? repairedSentence || 'You used this concept correctly during the game, without hints.'
          : status === 'not_assessed' ? 'We haven’t tested this concept enough yet.' : ''

    const earlierError = evidence.some(({ kind }) => kind === 'suspected' || kind === 'generic_error') || open.length > 0
    const history = [
      assessedRepair && `You corrected an earlier mistake about ${assessedRepair} on a new assessment question.`,
      repairedSentence !== result && repairedSentence,
      relapsed && `Earlier, you corrected a mistake about ${relapsed} in a new challenge without help.`,
      passed && independent && 'You also used this concept correctly during the game, without hints.',
    ].filter((line): line is string => typeof line === 'string' && line.length > 0)
    const details = [...history, assessmentOnly && !passed && independent ? 'You used this concept correctly in practice without hints.' : '',
      !gaps.length && !repaired && !assessedRepair && !relapsed && earlierError ? 'You made a mistake earlier in the game.' : '',
      wasAssisted ? 'You used hints or guided steps during the game.' : ''].filter(Boolean)
    const rules = [...new Set(unresolved.map(({ mistakeTag }) => conceptFeedback(skill, mistakeTag).practice))]
    const practice = status === 'needs_practice' ? rules.join(' ') || conceptFeedback(skill).practice : undefined
    return { skill, status, current: [result, ...gaps].filter(Boolean), practice, details }
  })

  const demonstrated = concepts.filter(({ status }) => status === 'understanding_demonstrated').length
  const gaps = concepts.filter(({ status }) => status === 'needs_practice').length
  const unassessed = concepts.filter(({ status }) => status === 'not_assessed').length
  const overview = [
    demonstrated ? `You showed understanding of ${demonstrated} ${demonstrated === 1 ? 'concept' : 'concepts'} without help.` : '',
    gaps === 1 ? 'One concept needs more practice.' : gaps ? `${gaps} concepts need more practice.` : '',
    unassessed === 1 ? 'We haven’t tested one concept enough yet.' : unassessed ? `We haven’t tested ${unassessed} concepts enough yet.` : '',
  ].filter(Boolean).join(' ')

  return { review, concepts, overview }
}
