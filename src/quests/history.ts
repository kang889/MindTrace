import { trialPath } from '../app/trialPaths'
import { getTrial } from '../engine/concepts/registry'
import type { Skill } from '../engine/types'
import { conceptFeedback } from '../learning/feedback'
import { assessmentReview } from '../learning/assessment'
import { summarizeLearningReport } from '../learning/learningReport'
import type { LearningReport } from '../learning/mastery'
import { questExamples } from './examples'
import type { CustomFinding, CustomSummary } from './customLearning'
import { stageReport, stageStatus } from './metadata'
import type { Quest } from './metadata'

const observationText: Partial<Record<Skill, string>> = {
  L_STOP: 'You chose to continue after a loop condition was false.',
  L_UPDATE: 'Your prediction didn’t match the updated counter.',
  A_INDEX: 'You chose a different index from the one the program accessed.',
  A_VALUE: 'Your prediction didn’t match the value stored at the selected index.',
  P_DEREF: 'Your prediction didn’t match the value at the pointer’s current address.',
  P_REF_PARAM: 'You chose a different cell from the one the reference parameter writes.',
  R_RETURN: 'Your prediction didn’t match the value returned by a recursive call.',
}

const reasoningText: Partial<Record<Skill, string>> = {
  A_VALUE: 'using the index as the stored value',
  L_UPDATE: 'leaving a counter unchanged after its update',
  P_DEREF: 'reading a different cell from the one named by the pointer',
  P_REF_PARAM: 'treating a reference parameter as a copy',
}

export function explainFinding({ skill, kind }: CustomFinding) {
  if (kind === 'assisted') return 'You used help on ' + conceptFeedback(skill).name.toLowerCase() + '.'
  const observation = observationText[skill] ?? 'You made an incorrect prediction about ' + conceptFeedback(skill).name.toLowerCase() + '.'
  const rule = reasoningText[skill]
  if (kind === 'possible' && rule) return observation + ' This suggests a possible difficulty with ' + rule + '.'
  if (kind === 'supported' && rule) return observation + ' Your answers point to a difficulty with ' + rule + '.'
  return observation
}

export function questHistory(data: { customQuests: readonly CustomSummary[]; quests: readonly Quest[]; reports: readonly LearningReport[] }) {
  const exact = data.customQuests.map((summary, index) => {
    const report = data.reports.find((entry) => entry.customDiscoveryId === summary.id && entry.trialId === summary.practice?.trialId)
    const exampleId = summary.version === 2 ? summary.exampleId : undefined
    return {
      summary, report, title: exampleId ? questExamples[exampleId].title : 'Custom Quest discovery ' + (data.customQuests.length - index),
      href: '/quests?custom=' + summary.id,
      progress: exactProgress(summary, report),
    }
  })
  const concepts = data.quests.map((quest) => {
    const stages = quest.stages.map((stage) => ({
      trial: getTrial(stage.trialId)!, status: stageStatus(stage, data.reports), report: stageReport(stage, data.reports), id: stage.id,
    }))
    return { quest, stages, completed: stages.filter(({ status }) => status === 'Complete').length, href: '/quests?quest=' + quest.id }
  })
  const seen = new Set(data.customQuests.map(({ id }) => id))
  const orphaned = data.reports.flatMap((report) => {
    const id = report.customDiscoveryId
    const trial = getTrial(report.trialId)
    if (!id || !trial || seen.has(id)) return []
    seen.add(id)
    return [{ id, trial, report, href: exactReportPath(report)!, progress: exactProgress(undefined, report) }]
  })
  return { exact, concepts, orphaned }
}

export function exactReportPath(report: LearningReport) {
  const trial = getTrial(report.trialId)
  if (!trial || !report.customDiscoveryId) return
  return trialPath('results', trial.world, trial.id, undefined, report.customDiscoveryId) + '&run=' + encodeURIComponent(report.runId)
}

export function exactProgress(summary?: CustomSummary, report?: LearningReport) {
  const practice = report ? report.rooms.length ? 'Complete' : 'Incomplete'
    : !summary?.practice ? summary ? 'Unavailable' : 'History unavailable'
      : summary.version === 1 || summary.practiceAttempted ? 'History unavailable' : 'Not started'
  const assessment = report?.assessment ? 'items' in report.assessment && !report.assessment.items.length ? 'Unavailable'
    : report.completed ? 'Complete' : 'Incomplete'
    : practice === 'History unavailable' ? 'History unavailable'
      : practice === 'Unavailable' ? 'Not assessed' : 'Not started'
  const review = report?.completed && report.assessment ? assessmentReview(report.topic, report.assessment) : []
  const score = review.length ? { correct: review.filter(({ correct }) => correct).length, total: review.length } : undefined
  return { discovery: summary ? 'Complete' : 'History unavailable', practice, assessment, score }
}

export function questEvidence(summary?: CustomSummary, report?: LearningReport) {
  const { concepts = [], review = [] } = report ? summarizeLearningReport(report, [], true) : {}
  const practised = new Set(report?.evidence.filter(({ meaningful, source }) => meaningful && source === 'gameplay').map(({ skill }) => skill))
  const findings = summary?.version === 2 ? summary.findings : []
  const skills = new Set([...(summary?.observed ?? []), ...practised, ...concepts.map(({ skill }) => skill)])
  return {
    review, rows: [...skills].map((skill) => {
      const finding = findings.find((entry) => entry.skill === skill)
      const notes = concepts.find((entry) => entry.skill === skill)
      const status = notes?.status === 'understanding_demonstrated' ? notes.status
        : notes?.status === 'needs_practice' || finding && finding.kind !== 'assisted' ? 'needs_practice' as const : 'not_assessed' as const
      return { skill, observed: summary?.observed.includes(skill) ?? false, practised: practised.has(skill), status, finding,
        assessment: review.some(({ fresh, primary }) => fresh && primary === skill) ? status : 'not_assessed' as const }
    }),
  }
}
