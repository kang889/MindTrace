import { getTrial, trialForConfig } from '../engine/concepts/registry'
import { generateVariant } from '../engine/variants'
import type { Program, Skill, Topic, TrialId } from '../engine/types'
import type { VariantPlan } from '../learning/adaptive'
import { inspectEvidence } from '../learning/diagnose'
import type { Evidence, Gap } from '../learning/diagnose'
import type { CustomInput, CustomSession } from './customSession'
import type { Transition } from './customTrace'
import { customLimits } from './customTrace'

const observations = {
  'loop-bound': { skill: 'L_STOP', trial: 'loops.for.basic' },
  'loop-update': { skill: 'L_UPDATE', trial: 'loops.for.basic' },
  'array-index': { skill: 'A_INDEX', trial: 'arrays.index' },
  dereference: { skill: 'P_DEREF', trial: 'memory.address' },
  'reference-write': { skill: 'P_REF_PARAM', trial: 'memory.reference' },
  'recursive-return': { skill: 'R_RETURN', trial: 'recursion.basic' },
} as const satisfies Record<NonNullable<Transition['observed']>, { skill: Skill; trial: TrialId }>

export type CustomSummary = {
  version: 1
  mode: 'exact-discovery'
  id: string
  observed: Skill[]
  steps: number
  firstTry: number
  prompted: number
  assisted: number
  practice?: { trialId: TrialId; target?: Skill }
}
export type CustomPractice = {
  discoveryId: string
  variant: VariantPlan
  evidence: readonly Evidence[]
  seed: number
  allow: (program: Program) => boolean
  assessmentOverlap: (code: readonly string[]) => boolean
}
let active: CustomPractice | undefined
export function prepareCustomPractice(plan?: CustomPractice) { active = plan }
export function pendingCustomPractice(id: string | null, trialId: TrialId) {
  return active?.discoveryId === id && trialForConfig(active.variant.program.config).id === trialId ? active : undefined
}

function evidenceFrom(input: CustomInput, session: CustomSession) {
  return session.answers.flatMap((answer, sequence): Evidence[] => {
    const step = input.trace.steps[answer.index]
    if (!step.observed) return []
    const { skill } = observations[step.observed]
    const key = session.id + '/custom/' + answer.index
    const candidate = answer.choice === step.wrong && step.observed === 'loop-update' ? 'L_UPDATE.UNCHANGED'
      : answer.choice === step.wrong && step.observed === 'dereference' ? 'P_DEREF.WRONG_TARGET'
        : answer.choice === step.wrong && step.observed === 'reference-write' ? 'P_REF_PARAM.LOCAL_COPY' : undefined
    const pattern = !answer.correct && !answer.assisted ? candidate : undefined
    const kind = answer.correct ? answer.assisted ? 'assisted_pass' : 'independent_pass' : pattern ? 'suspected' : 'generic_error'
    const item: Evidence = { runId: session.id, variantId: 'exact-discovery', decisionId: String(answer.index),
      evidenceId: key + '/' + sequence, contextKey: step.op + '/' + step.span.start + '/' + step.span.end,
      skill, source: 'gameplay', kind, mistakeTag: pattern, meaningful: true, unassisted: !answer.assisted,
    }
    return answer.confirmation === 'supported' || answer.confirmation === 'refuted'
      ? [item, { ...item, evidenceId: item.evidenceId + '/confirmation', source: 'confirmation',
        kind: answer.confirmation, unassisted: false, relatedEvidenceIds: [item.evidenceId] }] : [item]
  })
}

// Compare whole token streams and reviewed operation shapes with identifiers renamed.
function shapes(code: string) {
  const text = code.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, '')
  const tokens = (part: string) => part.match(/[a-zA-Z_]\w*|\d+|\+\+|--|[+*/%<>=!-]=|&&|\|\||[^\s]/g) ?? []
  const keywords = new Set(['int', 'main', 'void', 'for', 'while', 'if', 'else', 'return', 'true', 'false'])
  function canonical(part: string) {
    const names = new Map<string, number>()
    const mapped = tokens(part).map((token) => {
      if (!/^[a-zA-Z_]/.test(token) || keywords.has(token)) return token
      if (!names.has(token)) names.set(token, names.size)
      return '@' + names.get(token)
    }).join(' ')
    return mapped.replace(/(<|>) (- )?(\d+)(?= [;)}]|$)/g, (_, sign: string, negative: string | undefined, literal: string) => {
      const bound = Number(literal) * (negative ? -1 : 1) + (sign === '<' ? -1 : 1)
      return sign + '= ' + (bound < 0 ? '- ' + Math.abs(bound) : bound)
    })
  }
  return {
    whole: canonical(text),
    operations: new Set(text.split(/[;{}\r\n]+/).map(canonical).filter((operation) =>
      /(?:^| )\d+(?: |$)/.test(operation) && /(?:\[|[<>]|[+\-*/%]=|[+\-*/%] |\+\+|--)/.test(operation))),
  }
}

export function customSourceOverlap(source: string, other: readonly string[]) {
  const a = shapes(source)
  const b = shapes(other.join('\n'))
  return a.whole === b.whole || [...a.operations].some((operation) => b.operations.has(operation))
}

export function chooseCustomPractice(input: CustomInput, session: CustomSession, exposed: Partial<Record<Topic, readonly string[]>>) {
  const evidence = evidenceFrom(input, session)
  const trialIds = [...new Set(evidence.map(({ skill }) => Object.values(observations).find((entry) => entry.skill === skill)!.trial))]
  const ranked = trialIds.flatMap((id) => {
    const trial = getTrial(id)!
    const records = evidence.filter(({ skill }) => trial.skills.includes(skill))
    return inspectEvidence(trial.world, records, trial.skills).gaps.filter(({ confidence }) => confidence !== 'assistance')
      .map((target) => ({ trial, records, target }))
  })
  const priority: Gap['confidence'][] = ['supported', 'suspected', 'generic_error', 'assistance']
  ranked.sort((a, b) => priority.indexOf(a.target.confidence) - priority.indexOf(b.target.confidence)
    || b.target.contexts.length - a.target.contexts.length)
  const candidates: { trial: NonNullable<ReturnType<typeof getTrial>>; target?: Gap; records: Evidence[] }[] = [
    ...ranked, ...trialIds.map((id) => ({ trial: getTrial(id)!, records: evidence.filter(({ skill }) => getTrial(id)!.skills.includes(skill)) })),
  ]
  const assessmentOverlap = (code: readonly string[]) => customSourceOverlap(input.source, code)
  const allow = (program: Program) => !assessmentOverlap(program.code)
  for (const { trial, records, target } of candidates) {
    const reason = target?.mistakeTag ? 'repair' : target ? 'skill_practice' : 'parallel'
    const program = generateVariant({ previous: trial.entry(session.seed), seed: session.seed, ordinal: 2,
      reason, target, exposed: exposed[trial.world], seen: [], fresh: true, allow })
    if (program) return { discoveryId: session.id, variant: { program, reason, target }, seed: session.seed,
      evidence: records, allow, assessmentOverlap } satisfies CustomPractice
  }
}

export function customSummary(session: CustomSession, input: CustomInput, practice?: CustomPractice): CustomSummary {
  const observed = [...new Set(session.answers.flatMap(({ index }) => {
    const observation = input.trace.steps[index].observed
    return observation ? [observations[observation].skill] : []
  }))]
  return {
    version: 1, mode: 'exact-discovery', id: session.id, observed, steps: input.trace.steps.length,
    firstTry: session.answers.filter(({ correct, assisted }) => correct && !assisted).length,
    prompted: input.trace.steps.filter((step) => step.assessable).length,
    assisted: session.answers.filter(({ correct, assisted }) => correct && assisted).length,
    practice: practice ? { trialId: trialForConfig(practice.variant.program.config).id, target: practice.variant.target?.skill } : undefined,
  }
}

export function isCustomId(value: unknown): value is string {
  return typeof value === 'string' && /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(value)
}
function count(value: unknown, max: number): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max
}
export function validCustomSummary(value: unknown): value is CustomSummary {
  if (typeof value !== 'object' || !value) return false
  const entry = value as Partial<CustomSummary>
  const skills: readonly Skill[] = Object.values(observations).map(({ skill }) => skill)
  if (!(entry.version === 1 && entry.mode === 'exact-discovery' && isCustomId(entry.id)
    && Array.isArray(entry.observed) && entry.observed.length <= skills.length && entry.observed.every((skill) => skills.includes(skill))
    && count(entry.steps, customLimits.steps) && count(entry.prompted, customLimits.decisions) && entry.prompted <= entry.steps
    && count(entry.firstTry, entry.prompted) && count(entry.assisted, entry.prompted) && entry.firstTry + entry.assisted <= entry.prompted)) return false
  if (entry.practice === undefined) return true
  if (!entry.practice || typeof entry.practice !== 'object' || typeof entry.practice.trialId !== 'string') return false
  const trial = getTrial(entry.practice.trialId)
  return Boolean(trial && Object.values(observations).some(({ trial: id }) => id === trial.id && entry.observed!.some((skill) => trial.skills.includes(skill)))
    && (entry.practice.target === undefined || entry.observed.includes(entry.practice.target) && trial.skills.includes(entry.practice.target)))
}

export function cleanCustomSummary(summary: CustomSummary): CustomSummary {
  return {
    version: 1, mode: 'exact-discovery', id: summary.id, steps: summary.steps, observed: [...new Set(summary.observed)],
    firstTry: summary.firstTry, prompted: summary.prompted, assisted: summary.assisted,
    practice: summary.practice ? { trialId: summary.practice.trialId, target: summary.practice.target } : undefined,
  }
}
