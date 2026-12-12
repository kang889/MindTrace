import type { Skill } from '../engine/types'
import { assessmentReview } from './assessment'
import { reportPatterns } from './mastery'
import type { LearningReport } from './mastery'
import { misconceptionNames, topicSkills } from './misconceptions'

export const conceptStatusLabels = {
  understanding_demonstrated: 'Understanding demonstrated',
  needs_practice: 'Needs more practice',
  not_assessed: 'Not assessed',
} as const

type ConceptStatus = keyof typeof conceptStatusLabels
type ConceptSummary = { skill: Skill; status: ConceptStatus; current?: string; history?: string }

const list = new Intl.ListFormat('en', { style: 'long', type: 'conjunction' })

export function summarizeLearningReport(report: LearningReport) {
  const review = report.completed && report.assessment ? assessmentReview(report.topic, report.assessment) : []
  const freshReview = report.assessment?.repeatedPool ? [] : review
  const patterns = report.evidence.length ? reportPatterns(report.topic, report.evidence) : report.patterns
  const concepts = topicSkills[report.topic].map((skill): ConceptSummary => {
    const evidence = report.evidence.filter((item) => item.skill === skill)
    const direct = freshReview.filter(({ primary }) => primary === skill)
    const missed = direct.some(({ correct }) => !correct)
    const passed = direct.length > 0 && !missed
    // The skill record excludes steps that only offer one choice. A linked
    // practice pass separately records an independently tested target.
    const independent = report.skills.some((record) => record.skill === skill && record.status === 'independent_gameplay')
      || evidence.some(({ kind, unassisted, relatedEvidenceIds }) => unassisted
        && (kind === 'repair_pass' || kind === 'independent_pass' && relatedEvidenceIds?.length))
    const wasAssisted = evidence.some(({ kind }) => kind === 'assisted_pass')
      || !evidence.length && report.skills.some((record) => record.skill === skill && record.status === 'practised_with_help')
    const observations = patterns.filter((pattern) => pattern.skill === skill)
    const open = observations.filter(({ status }) => status === 'open')
    const specific = open.filter(({ mistakeTag }) => mistakeTag !== undefined)
    const names = (items: typeof observations) => list.format([...new Set(items.flatMap(({ mistakeTag }) => {
      const label = mistakeTag && misconceptionNames[mistakeTag]
      return typeof label === 'string' && label ? [label.toLowerCase()] : []
    }))])

    // A fresh question can resolve a general concern. A specific gameplay
    // pattern requires independent evidence on that operation.
    const unresolved = passed ? specific : open
    const status: ConceptStatus = missed || unresolved.length ? 'needs_practice'
      : passed || independent ? 'understanding_demonstrated' : 'not_assessed'
    const unverified = names(unresolved)
    const gap = unverified ? `Gameplay did not independently verify ${unverified}.`
      : unresolved.length ? 'An earlier gameplay mistake remains unverified.' : undefined
    const assessment = missed ? 'Missed on the assessment.' : passed && gap ? 'Correct on the assessment.' : undefined
    const current = [assessment, gap].filter(Boolean).join(' ') || undefined

    const repaired = names(observations.filter(({ status }) => status === 'corrected'))
    const earlierError = evidence.some(({ kind }) => kind === 'suspected' || kind === 'generic_error') || open.length > 0
    const history = repaired ? `In a fresh challenge, you independently corrected an earlier mistake involving ${repaired}.`
      : !gap && earlierError ? 'Earlier gameplay included a mistake.'
      : !gap && wasAssisted ? 'Some gameplay steps used help.' : undefined
    return { skill, status, current, history }
  })

  const demonstrated = concepts.filter(({ status }) => status === 'understanding_demonstrated').length
  const gaps = concepts.filter(({ status }) => status === 'needs_practice').length
  const unassessed = concepts.filter(({ status }) => status === 'not_assessed').length
  const overview = [
    demonstrated ? `You demonstrated understanding of ${demonstrated} ${demonstrated === 1 ? 'concept' : 'concepts'}.`
      : 'Understanding has yet to be demonstrated independently.',
    gaps === 1 ? 'One concept has an unresolved difficulty.' : gaps ? `${gaps} concepts have unresolved difficulties.` : '',
    unassessed === 1 ? 'One concept had too little independent evidence.' : unassessed ? `${unassessed} concepts had too little independent evidence.` : '',
  ].filter(Boolean).join(' ')

  return { review, concepts, overview }
}
