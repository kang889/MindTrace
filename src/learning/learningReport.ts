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
type ConceptSummary = { skill: Skill; status: ConceptStatus; current?: string; history?: string }

const list = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })

export function assessmentStatus({ assessment, completed }: LearningReport) {
  if (!assessment) return 'Assessment not started'
  if ('items' in assessment && assessment.items.length === 0) return 'Assessment unavailable'
  return completed ? 'Assessment complete' : 'Assessment incomplete'
}

export function challengeProgress({ rooms }: LearningReport) {
  return `${rooms.length} of 2 challenges complete`
}

export function summarizeLearningReport(report: LearningReport, records: readonly LearningReport[] = []) {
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
    const names = (items: typeof observations) => list.format([...new Set(items.flatMap(({ mistakeTag }) => {
      const label = mistakeTag && conceptFeedback(skill, mistakeTag).focus
      return typeof label === 'string' && label ? [label.toLowerCase()] : []
    }))])

    // A fresh question can resolve a general concern. A specific gameplay
    // pattern requires independent evidence on that operation.
    const unresolved = passed ? specific : open
    const status: ConceptStatus = missed || unresolved.length ? 'needs_practice'
      : passed || independent ? 'understanding_demonstrated' : 'not_assessed'
    const observed = names(unresolved.filter(({ evidence }) => evidence === 'supported'))
    const possible = names(unresolved.filter(({ evidence }) => evidence === 'possible'))
    const gap = [observed && `Still needs a check without help for ${observed}.`,
      possible && `An earlier answer may point to difficulty with ${possible}.`,
      !observed && !possible && unresolved.length ? 'An earlier mistake still needs a check without help.' : undefined].filter(Boolean).join(' ')
    const result = missed ? 'Missed on the assessment.' : passed ? 'Correct on a new assessment question.'
      : status === 'understanding_demonstrated' ? 'You showed this without help in gameplay.'
        : status === 'not_assessed' ? 'Too little evidence from fresh steps without help.' : undefined
    const current = [result, gap].filter(Boolean).join(' ') || undefined

    const repaired = names(observations.filter(({ status, verifiedBy }) => status === 'corrected' && verifiedBy !== 'transfer'))
    const assessedRepair = names(observations.filter(({ status, verifiedBy }) => status === 'corrected' && verifiedBy === 'transfer'))
    const earlierError = evidence.some(({ kind }) => kind === 'suspected' || kind === 'generic_error') || open.length > 0
    const repairHistory = assessedRepair ? `A new assessment question cleared an earlier difficulty involving ${assessedRepair}.`
      : repaired ? `In a fresh challenge, you independently corrected an earlier mistake involving ${repaired}.`
      : !gap && earlierError ? 'Earlier gameplay included a mistake.' : undefined
    const history = [repairHistory, wasAssisted && 'Some gameplay steps used help.'].filter(Boolean).join(' ') || undefined
    return { skill, status, current, history }
  })

  const demonstrated = concepts.filter(({ status }) => status === 'understanding_demonstrated').length
  const gaps = concepts.filter(({ status }) => status === 'needs_practice').length
  const unassessed = concepts.filter(({ status }) => status === 'not_assessed').length
  const overview = [
    demonstrated ? `You showed understanding of ${demonstrated} ${demonstrated === 1 ? 'concept' : 'concepts'} without help.` : '',
    gaps === 1 ? 'One concept needs more practice.' : gaps ? `${gaps} concepts need more practice.` : '',
    unassessed === 1 ? 'One concept still needs a check.' : unassessed ? `${unassessed} concepts still need a check.` : '',
  ].filter(Boolean).join(' ')

  return { review, concepts, overview }
}
