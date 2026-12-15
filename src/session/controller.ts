import { buildTrialRequest, defaultTrial, trialForConfig } from '../engine/concepts/registry'
import { exposureFamily } from '../engine/concepts/questionFamilies'
import { deriveSeed } from '../engine/rng'
import { signature } from '../engine/signature'
import { customSourceOverlap } from '../quests/customLearning'
import type { CustomPractice } from '../quests/customLearning'
import type { Program, Skill, Topic, TrialId, TrialRequest } from '../engine/types'
import { generateVariant } from '../engine/variants'
import { planPractice } from '../learning/adaptive'
import type { RoomSummary, VariantPlan } from '../learning/adaptive'
import { answerEvidence, assessmentReview, selectAssessment, submitAnswer } from '../learning/assessment'
import type { AdaptiveAssessment } from '../learning/assessment'
import { baseEvidence, confirmation, confirmationCheck, cumulativeEvidence, evidenceKey, firstError, gapKey, gradeConfirmation, rankGaps, testsGap } from '../learning/diagnose'
import type { ConfirmationResult, Evidence, Gap } from '../learning/diagnose'
import { policyVersion, reportPatterns, trackSkills } from '../learning/mastery'
import type { PracticeStatus, LearningReport, SessionEvent } from '../learning/mastery'

export type RunOptions = { exposed?: readonly string[]; assessmentExposed?: readonly string[] }

export type Intent = {
  runId: string
  variantId: string
  decisionId: string
  revision: number
  choiceId: string
  source: 'world' | 'accessible-control'
}
export type Commit = Intent & {
  correct: boolean
  attempt: number
  assisted: boolean
  meaningful: boolean
  skill: Skill
}
export type Session = {
  runId: string
  trialId: TrialId
  seed: number
  program: Program
  variant: VariantPlan
  rooms: readonly RoomSummary[]
  next?: VariantPlan
  replay?: { program: Program; seed: number; exposed: readonly string[] }
  archivedCycles: readonly LearningReport[]
  previouslyOpen: readonly Gap[]
  practice: PracticeStatus
  options: RunOptions
  custom?: CustomPractice
  index: number
  revision: number
  phase: 'orient' | 'play' | 'confirm' | 'repair' | 'retry' | 'complete' | 'transfer' | 'results' | 'abandoned'
  attempts: number
  assisted: boolean
  hinted: boolean
  evidence: readonly Evidence[]
  history: readonly Commit[]
  events: readonly SessionEvent[]
  assessment?: AdaptiveAssessment
  feedback?: { choice: string; evidence?: Evidence; confirmation?: ConfirmationResult }
  lastAction?: { correct: boolean; choiceId: string; message: string }
}

export type Command = (
  | { type: 'restart'; runId: string; seed?: number; options?: RunOptions }
  | { type: 'orient'; runId: string }
  | { type: 'commit'; intent: Intent; guided?: boolean }
  | { type: 'confirm'; answer: number | null }
  | { type: 'retry' }
  | { type: 'guide' }
  | { type: 'hint' }
  | { type: 'next-room' }
  | { type: 'start-transfer'; exposed?: readonly string[] }
  | { type: 'assessment-item-displayed'; itemId: string }
  | { type: 'practise-again'; fromRunId: string; runId: string }
  | { type: 'submit-transfer'; itemId: string; choice: number }
  | { type: 'finish-unavailable-assessment' }
  | { type: 'abandon'; reason: 'left' | 'restart' }
) & { elapsed?: number }

function event(session: Session, kind: string, elapsed = 0, payload: SessionEvent['payload'] = {}): Session {
  if (session.events.length >= 2000) {
    // Keep the beginning and most recent events, including the terminal event.
    session = { ...session, events: [...session.events.slice(0, 2), ...session.events.slice(3)] }
  }
  const previous = session.events.at(-1)
  const record: SessionEvent = {
    schemaVersion: 2, policyVersion, seq: (previous?.seq ?? 0) + 1,
    runId: session.runId, trialId: session.trialId, topic: session.program.config.topic, variantId: session.program.config.variantId,
    seed: session.program.config.seed, stage: session.phase,
    timestampRelativeMs: Math.max(previous?.timestampRelativeMs ?? 0, Math.floor(elapsed)),
    kind, payload,
  }
  return { ...session, events: [...session.events, record] }
}

function variantStarted(session: Session, elapsed = 0) {
  const { config } = session.program
  const previouslyOpen = rankGaps(config.topic, learnerEvidence(session), trialForConfig(config).skills)
  return event({ ...session, previouslyOpen }, 'variant_started', elapsed, {
    templateId: config.templateId, difficulty: config.difficulty, targets: config.targets,
    reason: session.variant.reason, target: session.variant.target, signature: signature(config),
    sourceEvidenceIds: session.variant.target?.sourceIds, validation: 'passed', contentVersion: 2,
    previouslyExposed: session.variant.repeated ?? false,
    structuralFamily: trialForConfig(config).structuralFamily(config),
    includedRuns: [...session.archivedCycles.map(({ runId }) => runId), session.runId],
  })
}

export function learnerEvidence(session: Session) {
  const { topic } = session.program.config
  const trial = trialForConfig(session.program.config)
  const archives = session.archivedCycles.filter((cycle) => (cycle.trialId ?? defaultTrial(cycle.topic).id) === session.trialId)
  return [...(session.custom?.evidence ?? []), ...cumulativeEvidence(topic, archives, session.runId, session.evidence)].filter(({ skill, mistakeTag, source }) =>
    trial.skills.includes(skill) && (!mistakeTag || source === 'transfer' || trial.misconceptionTags.includes(mistakeTag)))
}

export function createSession(entry: Topic | TrialRequest, runId: string, seed = 0, options: RunOptions = {}): Session {
  const request = typeof entry === 'string' ? { kind: 'curated' as const, trialId: defaultTrial(entry).id, seed } : entry
  const entryProgram = buildTrialRequest(request)
  const trial = trialForConfig(entryProgram.config)
  const returning = trial.questionFamilies.some(({ id }) => options.exposed?.some((identity) => exposureFamily(identity) === id))
  const program = returning ? generateVariant({ previous: entryProgram.config, seed: request.seed, ordinal: 1,
    reason: 'initial', seen: [], exposed: options.exposed, fresh: true }) ?? entryProgram : entryProgram
  return startCycle(program, runId, request.seed, options)
}

export function createCustomPracticeSession(plan: CustomPractice, runId: string, options: RunOptions,
  archived: readonly LearningReport[] = []): Session {
  return startCycle(plan.variant.program, runId, plan.seed, options, archived, plan)
}

function startCycle(program: Program, runId: string, seed: number, options: RunOptions,
  archivedCycles: readonly LearningReport[] = [], custom?: CustomPractice): Session {
  const session: Session = {
    runId, trialId: trialForConfig(program.config).id, seed: seed >>> 0, program, variant: {
      program, reason: custom?.variant.reason ?? 'initial', target: custom?.variant.target, repeated: options.exposed?.includes(signature(program.config)) ?? false,
    }, rooms: [], practice: 'pending', options,
    archivedCycles, custom, previouslyOpen: custom?.variant.target ? [custom.variant.target] : [],
    phase: 'orient', index: 0, revision: 0, attempts: 0, assisted: false, hinted: false,
    evidence: [], history: [], events: [],
  }
  return variantStarted(event(session, 'run_started', 0, {
    seed: session.seed, mode: custom ? 'custom-practice' : archivedCycles.length ? 'replay' : 'normal', contentVersion: 2,
    previousRunId: archivedCycles.at(-1)?.runId, chainId: archivedCycles[0]?.runId ?? runId,
  }))
}

export function getStep(session: Session) {
  return session.program.steps[Math.min(session.index, session.program.steps.length - 1)]
}

function beginTransfer(session: Session, elapsed: number, exposed: readonly string[] = []) {
  const cycles = [...session.archivedCycles.map(({ rooms }) => rooms), session.rooms]
  const recent = session.custom?.variant.target ?? cycles.map((rooms) => rooms[1]?.target).reverse().find(Boolean)
  const entry = session.rooms[0]?.config ?? session.program.config
  const bank = trialForConfig(entry).assessment(entry)
  const known = [...(session.options.assessmentExposed ?? []), ...exposed]
  const custom = session.custom
  const eligible = custom ? bank.filter((item) => !known.includes(item.signature)
    && !custom.assessmentOverlap(item.code)
    && !customSourceOverlap(session.program.code.join('\n'), item.code, session.trialId === 'recursion.basic')) : bank
  const assessment = selectAssessment(session.program.config.topic, session.seed, learnerEvidence(session), recent,
    known,
    [...(session.options.exposed ?? []), ...cycles.flatMap((rooms) => rooms.map((room) => room.signature))], eligible)
  return event({ ...session, assessment, next: undefined, replay: undefined, phase: 'transfer', revision: session.revision + 1 },
    assessment.items.length ? 'transfer_started' : 'transfer_unavailable', elapsed, {
      bankVersion: assessment.bankVersion, seed: assessment.seed, unassessed: assessment.unassessed,
      items: assessment.items.map(({ id, signature, questionFamily, primary, tags, reason, sourceEvidenceIds, fresh }) =>
        ({ id, signature, questionFamily, primary, tags, reason, sourceEvidenceIds, fresh })),
    })
}

function completeRoom(session: Session, elapsed: number) {
  const { config } = session.program
  const trial = trialForConfig(config)
  const decisions = session.history.filter(({ variantId }) => variantId === config.variantId)
  const independent = decisions.filter(({ attempt, assisted, meaningful }) => attempt === 1 && !assisted && meaningful)
  const { target, repeated, reason } = session.variant
  const practice = Boolean(session.custom) || session.rooms.length === 1
  const verified: Evidence[] = []
  const checks = session.previouslyOpen.map((gap) => {
    const opportunities = trial.opportunities(session.program, gap).map(({ decision }) => ({
      decisionId: decision.id,
      independentlyCorrect: independent.some((commit) => commit.decisionId === decision.id && commit.correct),
    }))
    const contradictory = session.evidence.some((item) => item.variantId === config.variantId && item.skill === gap.skill
      && (item.kind === 'generic_error' || item.kind === 'suspected') && (!gap.mistakeTag || item.mistakeTag === gap.mistakeTag))
    if (!repeated && !contradictory && opportunities.length && opportunities.every(({ independentlyCorrect }) => independentlyCorrect)) {
      const decisionId = opportunities[0].decisionId
      verified.push({
        runId: session.runId, evidenceId: `${evidenceKey(session.runId, config.variantId, decisionId)}/verify/${gap.mistakeTag ?? gap.skill}`,
        contextKey: signature(config), variantId: config.variantId, decisionId, skill: gap.skill, mistakeTag: gap.mistakeTag,
        kind: gap.mistakeTag ? 'repair_pass' : 'independent_pass', source: 'gameplay', unassisted: true, meaningful: true,
        relatedEvidenceIds: [...(gap.sourceIds ?? []), ...opportunities.map(({ decisionId }) =>
          `${evidenceKey(session.runId, config.variantId, decisionId)}/accepted`)],
      })
    }
    return { skill: gap.skill, mistakeTag: gap.mistakeTag, opportunities }
  })
  const opportunities = target ? checks.find((check) => check.skill === target.skill && check.mistakeTag === target.mistakeTag)?.opportunities : undefined
  const evidence = [...session.evidence, ...verified]
  const room: RoomSummary = {
    config, signature: signature(config), reason, target, repeated, opportunities,
    independentCorrect: independent.filter(({ correct }) => correct).length,
    independentAttempts: independent.length,
    assistedSteps: decisions.filter(({ correct, assisted }) => correct && assisted).length,
  }
  const rooms = [...session.rooms, room]
  const completed = event({
    ...session, evidence, rooms, phase: 'complete', practice: practice ? 'completed' : 'pending',
  }, 'variant_completed', elapsed, {
    independentCorrect: room.independentCorrect, independentAttempts: room.independentAttempts,
    assistedSteps: room.assistedSteps,
    unresolved: rankGaps(config.topic, learnerEvidence({ ...session, evidence }), trial.skills),
    checks, verified: verified.map(({ evidenceId }) => evidenceId),
  })
  if (practice) {
    const exposed = [...(session.options.exposed ?? []), ...rooms.map((room) => room.signature)]
    const seed = deriveSeed(session.seed, 3)
    if (session.custom) {
      const program = generateVariant({ previous: config, seed, ordinal: 2, reason, target,
        seen: exposed, exposed, fresh: true, allow: session.custom.allow })
      return program ? { ...completed, replay: { seed, program, exposed } } : completed
    }
    const previous = session.rooms[0].config
    const program = generateVariant({ previous, seed, ordinal: 1, reason: 'initial', seen: exposed, exposed, fresh: true })
    if (!program || !generateVariant({
      previous: program.config, seed: deriveSeed(seed, 2), ordinal: 2, reason: 'parallel',
      seen: [...exposed, signature(program.config)], fresh: true,
    })) return completed
    return { ...completed, replay: { seed, program, exposed } }
  }
  const plan = planPractice({ ...completed, evidence: learnerEvidence(completed), exposed: session.options.exposed })
  if (plan?.kind === 'ready') return event({ ...completed, next: plan.variant }, 'practice_planned', elapsed, {
    ...plan.audit, reason: plan.variant.reason, target: plan.variant.target, signature: signature(plan.variant.program.config),
    seed: plan.variant.program.config.seed, templateId: plan.variant.program.config.templateId, contentVersion: 2, validation: 'passed',
  })
  return event({ ...completed, practice: 'unavailable' }, 'practice_unavailable', elapsed, {
    target: plan?.kind === 'unavailable' ? plan.target : undefined,
    seed: plan?.kind === 'unavailable' ? plan.seed : undefined, reason: 'no_valid_unseen_variant_after_samples_and_fallbacks',
    audit: plan?.audit,
  })
}

function presentRepair(session: Session, elapsed: number) {
  return event({ ...session, phase: 'repair' }, 'repair_shown', elapsed, {
    decisionId: getStep(session).decision.id, mistakeTag: session.feedback?.evidence?.mistakeTag,
    skill: getStep(session).decision.skill,
    feedbackKey: session.feedback?.evidence?.mistakeTag ?? getStep(session).decision.skill,
  })
}

export function reduceSession(session: Session, command: Command): Session {
  const step = getStep(session)
  const { decision } = step
  const elapsed = command.elapsed ?? 0
  const { topic, variantId } = session.program.config
  switch (command.type) {
    case 'restart':
      if (session.custom) return createCustomPracticeSession(session.custom, command.runId, command.options ?? session.options)
      return createSession({ kind: 'curated', trialId: session.trialId, seed: command.seed ?? 0 }, command.runId, 0, command.options)
    case 'orient':
      return session.phase === 'orient' && command.runId === session.runId
        ? { ...session, phase: 'play', revision: session.revision + 1 } : session
    case 'confirm': {
      if (session.phase !== 'confirm') return session
      const { answer } = command
      const candidate = session.feedback?.evidence
      const check = confirmationCheck(step, candidate?.mistakeTag)
      const result = gradeConfirmation(decision, answer, check)
      if (!result) return session
      const evidence = candidate && confirmation(step, candidate, answer)
      return presentRepair(event({
        ...session, revision: session.revision + 1,
        evidence: evidence ? [...session.evidence, evidence] : session.evidence,
        feedback: session.feedback && { ...session.feedback, evidence: evidence ?? candidate, confirmation: result },
      }, 'confirmation_answered', elapsed, {
        decisionId: decision.id, promptId: `${decision.id}/check`, response: answer ?? 'skipped', verdict: result.verdict,
        evidence: evidence?.kind ?? 'uncertain',
        classification: answer === null ? 'skipped' : check?.outcomes?.[answer] ?? evidence?.kind ?? 'inconclusive',
      }), elapsed)
    }
    case 'retry':
      return session.phase === 'repair'
        ? { ...session, phase: 'retry', revision: session.revision + 1, feedback: undefined } : session
    case 'guide': {
      if (session.phase !== 'repair' || session.attempts < 3) return session
      const retry = reduceSession(event(session, 'guided_step', elapsed, { decisionId: decision.id, reason: 'requested after retries' }), { type: 'retry' })
      return reduceSession(retry, { type: 'commit', elapsed, guided: true, intent: {
        runId: retry.runId, variantId, decisionId: decision.id, revision: retry.revision,
        choiceId: decision.expectedChoiceId, source: 'accessible-control',
      } })
    }
    case 'hint':
      if (session.phase !== 'play' && session.phase !== 'retry') return session
      return presentRepair(event({
        ...session, assisted: true, hinted: true, revision: session.revision + 1, feedback: undefined, lastAction: undefined,
      }, 'hint_requested', elapsed, { decisionId: decision.id, level: 'explanation' }), elapsed)
    case 'next-room': {
      const plan = session.next
      if (session.phase !== 'complete' || !plan || session.rooms.length !== 1) return session
      return variantStarted({
        ...session, program: plan.program, variant: plan, next: undefined, phase: 'play',
        revision: session.revision + 1, index: 0, attempts: 0, assisted: false, hinted: false,
        lastAction: undefined, feedback: undefined,
      }, elapsed)
    }
    case 'start-transfer': {
      return session.phase === 'complete' && session.practice !== 'pending' ? beginTransfer(session, elapsed, command.exposed) : session
    }
    case 'assessment-item-displayed': {
      if (session.phase !== 'transfer' || !session.assessment) return session
      const item = session.assessment.items[session.assessment.answers.length]
      if (item?.id !== command.itemId || session.events.some(({ kind, payload }) =>
        kind === 'assessment_item_displayed' && payload.itemId === item.id)) return session
      return event(session, 'assessment_item_displayed', elapsed, { itemId: item.id, signature: item.signature, fresh: item.fresh })
    }
    case 'practise-again': {
      const replay = session.replay
      if (session.phase !== 'complete' || session.practice !== 'completed' || !replay
        || trialForConfig(replay.program.config).id !== session.trialId
        || command.fromRunId !== session.runId || !command.runId || command.runId === session.runId) return session
      const archived = makeReport(event(session, 'cycle_replayed', elapsed, { nextRunId: command.runId }))
      if (session.custom) return createCustomPracticeSession({
        ...session.custom, seed: replay.seed, variant: { ...session.variant, program: replay.program },
      }, command.runId, { ...session.options, exposed: replay.exposed }, [...session.archivedCycles, archived])
      return startCycle(replay.program, command.runId, replay.seed, { ...session.options, exposed: replay.exposed },
        [...session.archivedCycles, archived])
    }
    case 'submit-transfer': {
      if (session.phase !== 'transfer' || !session.assessment) return session
      const assessment = submitAnswer(topic, session.assessment, command.itemId, command.choice)
      if (assessment === session.assessment) return session
      const submitted = event({ ...session, assessment, revision: session.revision + 1 }, 'transfer_submitted', elapsed, {
        itemId: command.itemId, answer: command.choice, ...answerEvidence(topic, assessment, assessment.answers.length - 1),
      })
      const review = assessmentReview(topic, assessment)
      if (!review.length) return submitted
      const prior = new Map(rankGaps(topic, learnerEvidence(session)).map((gap) => [gapKey(gap), gap.sourceIds]))
      const evidence = review.filter(({ fresh }) => fresh).flatMap(({ id, correct, primary, tags, mistakeTag, signature }): Evidence[] =>
        [undefined, ...(correct ? tags : mistakeTag ? [mistakeTag] : [])].map((tag) => ({
          runId: session.runId, evidenceId: `${evidenceKey(session.runId, variantId, id)}/${tag ?? primary}`,
          contextKey: signature ?? id, source: 'transfer', skill: primary, mistakeTag: tag,
          decisionId: id, variantId, kind: correct ? 'transfer_pass' : 'transfer_fail', unassisted: true, meaningful: true,
          relatedEvidenceIds: correct ? prior.get(tag ?? primary) : undefined,
        })))
      return event({ ...submitted, phase: 'results', evidence: [...session.evidence, ...evidence] }, 'run_completed', elapsed, {
        answered: review.length, correct: review.filter((item) => item.correct).length,
        rooms: session.rooms.length, practice: session.practice,
      })
    }
    case 'finish-unavailable-assessment':
      return session.phase === 'transfer' && session.assessment?.items.length === 0
        ? { ...session, phase: 'results', revision: session.revision + 1 } : session
    case 'abandon':
      if (session.phase === 'results' || session.phase === 'abandoned' || session.phase === 'orient') return session
      return event({ ...session, phase: 'abandoned' }, 'run_abandoned', elapsed, { reason: command.reason, from: session.phase })
    case 'commit': {
      const intent = command.intent
      if ((session.phase !== 'play' && session.phase !== 'retry') || intent.runId !== session.runId
        || intent.variantId !== variantId || intent.decisionId !== decision.id || intent.revision !== session.revision
        || (intent.source !== 'world' && intent.source !== 'accessible-control')) return session
      const choice = decision.options.find((option) => option.id === intent.choiceId)
      if (!choice) return session

      const correct = choice.id === decision.expectedChoiceId
      const attempt = session.attempts + 1
      const assisted = session.assisted || attempt > 1
      const record: Commit = { ...intent, correct, attempt, assisted, skill: decision.skill, meaningful: decision.options.length > 1 }
      const common = event({
        ...session, revision: session.revision + 1,
        history: correct || attempt === 1 ? [...session.history, record] : session.history,
      }, 'decision_committed', elapsed, {
        decisionId: decision.id, skill: decision.skill, choiceId: choice.id, expectedChoiceId: decision.expectedChoiceId,
        correct, attemptIndex: attempt, firstAttempt: attempt === 1, assisted, hintBefore: session.hinted, mistakeTag: choice.mistakeTag,
        postRepair: session.rooms.length === 1 && session.events.some((record) => record.variantId !== variantId
          && record.kind === 'repair_shown' && record.payload.skill === decision.skill),
      })
      if (correct) {
        const contextIds = assisted ? [...new Set([
          ...session.evidence.filter(({ decisionId, kind }) => decisionId === decision.id && (kind === 'suspected' || kind === 'generic_error'))
            .map(({ evidenceId }) => evidenceId),
          ...session.previouslyOpen.filter((gap) => testsGap(step, gap)).flatMap(({ sourceIds }) => sourceIds ?? []),
        ])] : []
        const accepted: Evidence = {
          ...baseEvidence(session.runId, variantId, step, session.program.code[decision.line - 1]),
          evidenceId: `${evidenceKey(session.runId, variantId, decision.id)}/accepted`,
          kind: assisted ? 'assisted_pass' : 'independent_pass', unassisted: !assisted,
          fresh: !session.variant.repeated,
          relatedEvidenceIds: contextIds.length ? contextIds : undefined,
          assistanceReason: assisted ? command.guided ? 'guided_step' : session.hinted ? 'hint' : 'repair' : undefined,
        }
        const next: Session = {
          ...common, index: session.index + 1, attempts: 0, assisted: false, hinted: false, feedback: undefined,
          phase: 'play', evidence: [...session.evidence, accepted],
          lastAction: { correct: true, choiceId: choice.id, message: decision.effect },
        }
        return next.index === session.program.steps.length ? completeRoom(next, elapsed) : next
      }
      const evidence = attempt === 1 && !assisted
        ? firstError(session.runId, variantId, step, choice, session.program.code[decision.line - 1]) : undefined
      const incorrect: Session = {
        ...common, phase: 'confirm', attempts: attempt, assisted: true, feedback: { choice: choice.label, evidence },
        evidence: evidence ? [...session.evidence, evidence] : session.evidence,
        lastAction: { correct: false, choiceId: choice.id, message: 'Execution paused.' },
      }
      return attempt === 1 && !assisted && confirmationCheck(step, evidence?.mistakeTag) ? incorrect : presentRepair(incorrect, elapsed)
    }
  }
}

export function makeReport(session: Session): LearningReport {
  const topic = session.program.config.topic
  const trial = trialForConfig(session.program.config)
  const patterns = reportPatterns(topic, session.evidence)
  const open = new Set(patterns.filter(({ status }) => status === 'open').map(({ skill }) => skill))
  const repeated = new Set(session.rooms.filter((room) => room.repeated).map((room) => room.config.variantId))
  if (session.variant.repeated) repeated.add(session.program.config.variantId)
  const skills = trackSkills(topic, session.history.filter(({ variantId }) => !repeated.has(variantId)), session.assessment, trial.skills).map((record) =>
    record.status === 'independent_gameplay' && open.has(record.skill)
      ? { ...record, status: 'needs_practice' as const } : record)
  return {
    schemaVersion: 2, contentVersion: 2, policyVersion, runId: session.runId, topic, seed: session.seed,
    trialId: session.trialId, trialVersion: trial.version, customDiscoveryId: session.custom?.discoveryId,
    chainId: session.archivedCycles[0]?.chainId ?? session.archivedCycles[0]?.runId ?? session.runId,
    completed: session.phase === 'results' && session.assessment?.answers.length === 3, practice: session.practice, rooms: session.rooms,
    previousRunId: session.archivedCycles.at(-1)?.runId,
    patterns, skills, assessment: session.assessment, evidence: session.evidence, events: session.events,
  }
}
