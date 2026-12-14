import { pilotAssessmentSignatures, productAssessmentBank } from '../../content/assessmentForms'
import type { ProductItem } from '../../content/assessmentForms'
import { ascendingForItems, descendingForItems, doWhileItems, unitDescendingForItems, whileItems } from '../../content/loopTrialAssessment'
import { loops } from '../../content/loops'
import { recursion } from '../../content/recursion'
import { branchItems, linearItems, tailItems } from '../../content/recursionTrialAssessment'
import { branchSkills, branchTrial, linearSkills, linearTrial, tailSkills, tailTrial } from '../../content/recursiveTrials'
import { gapOpportunities, testsGap } from '../../learning/diagnose'
import type { Gap } from '../../learning/diagnose'
import { misconceptionRules, topicSkills } from '../../learning/misconceptions'
import { buildLoop } from '../loops'
import { arrayDefinitions } from './arrayTrials'
import { memoryDefinitions } from './memoryTrials'
import { expandedLoopDefinitions } from './expandedLoopTrials'
import { buildRecursion } from '../recursion'
import { buildBranch, buildTail } from '../recursiveForms'
import { signature } from '../signature'
import type { BranchConfig, LevelConfig, LoopConfig, RecursionConfig, Program, Skill, TailConfig, Topic, TrialId, TrialRequest } from '../types'
import { integer, validateConfig } from '../validate'
import type { VariantRequest } from '../variants'
import { advancedCandidates, checkedLoopCandidates, forCandidates, recursionCandidates } from './candidates'
import type { CandidateRequest } from './candidates'
import { familyId } from './questionFamilies'
import type { QuestionFamily } from './questionFamilies'
import { branchCandidates, linearCandidates, tailCandidates } from './recursiveCandidates'

interface TrialDefinition<C extends LevelConfig> {
  id: TrialId
  world: Topic
  title: string
  description: string
  skills: readonly Skill[]
  templates: readonly string[]
  misconceptionTags: readonly string[]
  entry: (seed: number) => C
  accepts: (config: LevelConfig) => config is C
  build: (config: C) => Program
  candidates: (request: CandidateRequest<C>) => readonly C[]
  items: readonly ProductItem[]
  retiredItems?: readonly ProductItem[]
  questionFamilies?: readonly QuestionFamily<C>[]
  assessment?: (config: C) => readonly ProductItem[]
  usableDiscovery?: (program: Program) => boolean
  opportunities?: typeof gapOpportunities
}

function register<C extends LevelConfig>(definition: TrialDefinition<C>) {
  const { id, world, skills, items } = definition
  const families = definition.questionFamilies ?? []
  const reserved = [...items, ...(definition.retiredItems ?? [])]
  const knownTags = new Set(definition.misconceptionTags)
  if (knownTags.size !== definition.misconceptionTags.length || new Set(skills).size !== skills.length
    || !skills.length || [...knownTags].some((tag) => {
      const rule = misconceptionRules.get(tag)
      return !rule || !skills.includes(rule.skill)
    })
    || families.length > 0 && (!families.some(({ entry }) => entry)
      || new Set(families.map(({ id }) => id)).size !== families.length
      || families.some((family) => family.trialId !== id || family.purpose !== 'gameplay' || family.id !== familyId(id, family.shape)
        || family.skills.some((skill) => !skills.includes(skill))))
    || items.some((item) => item.topic !== world || !skills.includes(item.primary)
      || families.length > 0 && item.tags.some((tag) => !knownTags.has(tag)))
    || families.length > 0 && (skills.some((skill) => new Set(items.filter(({ primary }) => primary === skill)
      .map(({ questionFamily }) => questionFamily)).size < 2)
      || [...knownTags].some((tag) => !items.some(({ tags }) => tags.includes(tag))))
    || skills.some((skill) => items.filter(({ primary }) => primary === skill).length < 3)) {
    throw new Error(`Invalid trial definition: ${id}`)
  }
  function checked(config: LevelConfig): C {
    validateConfig(config)
    if (config.topic !== world || config.trialId !== undefined && config.trialId !== id
      || (families.length ? !families.some(({ shape }) => shape === config.shape) : config.shape !== undefined)
      || !definition.accepts(config) || !definition.templates.includes(config.templateId) || config.targets.some((skill) => !skills.includes(skill))) {
      throw new Error(`Configuration does not match trial ${id}`)
    }
    return config
  }
  return {
    id, world, title: definition.title, description: definition.description, skills,
    misconceptionTags: definition.misconceptionTags,
    version: 1, questionFamilies: families, assessmentItemIds: reserved.map(({ id }) => id),
    assessmentSignatures: reserved.map(({ signature }) => signature),
    structuralFamily: (config: LevelConfig) => families.find(({ shape }) => shape === config.shape)?.id,
    validate: checked,
    entry: (seed: number) => checked({ ...definition.entry(seed), trialId: id }),
    build: (config: LevelConfig) => definition.build(checked(config)),
    candidates: (request: VariantRequest) => definition.candidates({ ...request, previous: checked(request.previous) }),
    assessment: (config: LevelConfig) => definition.assessment?.(checked(config)) ?? items,
    signature: (config: LevelConfig) => signature(checked(config)),
    usableDiscovery: definition.usableDiscovery,
    opportunities: (program: Program, gap: Gap) => (definition.opportunities ?? gapOpportunities)(program, gap),
  }
}

function registerExtension<C extends LevelConfig>(definition: Omit<TrialDefinition<C>, 'misconceptionTags'>) {
  return register({ ...definition, misconceptionTags: rulesFor(definition.skills).map(({ tag }) => tag) })
}

const loopTags = ['L_BOUND.INCLUSIVE_AS_EXCLUSIVE', 'L_BOUND.EXCLUSIVE_AS_INCLUSIVE', 'L_STOP.BODY_AFTER_FALSE', 'L_ACCUM.OVERWRITE']
const loopDefinition = { world: 'loops', build: buildLoop, skills: topicSkills.loops } as const
const checkedLoop = (kind: LoopConfig['kind']) => (config: LevelConfig): config is LoopConfig =>
  config.topic === 'loops' && config.kind === kind && config.step === 1 && (config.compare === '<=' || config.compare === '<')
const rulesFor = (skills: readonly Skill[]) => [...misconceptionRules.values()].filter(({ skill }) => skills.includes(skill))
const basicRecursionTags = rulesFor(topicSkills.recursion).filter(({ targetFamily }) => targetFamily !== 'R-LINEAR').map(({ tag }) => tag)
const narrowBaseOpportunity: typeof gapOpportunities = (program, gap) =>
  gap.mistakeTag === 'R_BASE.AS_EQUAL_ONE' || gap.mistakeTag === 'R_RETURN.ADD_INSTEAD'
    ? program.steps.filter((step) => testsGap(step, gap)) : gapOpportunities(program, gap)

export const trials = [
  register<LoopConfig>({
    ...loopDefinition, id: 'loops.for.basic', title: 'Basic For Loops', description: 'Trace the condition, running total and counter update.',
    templates: ['L-ENTRY', 'L-BOUND-REPAIR', 'L-EXCLUSIVE', 'L-STEP2', 'L-DOWN', 'L-ACCUM', 'L-ZERO'],
    misconceptionTags: [...loopTags, 'L_UPDATE.UNCHANGED'],
    accepts: (config): config is LoopConfig => config.topic === 'loops' && (config.kind === 'for' || config.kind === undefined)
      && (!config.trialId || config.step === 1 && (config.compare === '<=' || config.compare === '<')),
    entry: () => loops.entry, candidates: forCandidates, items: productAssessmentBank.loops,
  }),
  register<LoopConfig>({
    ...loopDefinition, id: 'loops.for.advanced', title: 'Advanced For Loops', description: 'Follow larger steps and counters that count backwards.',
    templates: ['L-STEP2', 'L-DOWN'], build: (config) => buildLoop(config, true),
    misconceptionTags: [...loopTags, 'L_UPDATE.ASSUME_UNIT', 'L_UPDATE.WRONG_DIRECTION'],
    accepts: (config): config is LoopConfig => config.topic === 'loops' && (config.kind === 'for' || config.kind === undefined)
      && config.step !== 1 && (config.step < 0 ? config.compare.startsWith('>') : config.compare.startsWith('<')),
    entry: (seed) => seed % 4 === 3 ? { ...loops.down, step: -1 } : seed % 2 ? loops.down : loops.step, candidates: advancedCandidates,
    items: [...ascendingForItems, ...descendingForItems, ...unitDescendingForItems],
    assessment: ({ step }) => step === -1 ? unitDescendingForItems : step < 0 ? descendingForItems : ascendingForItems,
  }),
  register<LoopConfig>({
    ...loopDefinition, id: 'loops.while', title: 'While Loops', description: 'Check the condition before each pass and update inside the body.',
    templates: ['L-WHILE'],
    skills: [...topicSkills.loops, 'L_WHILE_CHECK'],
    misconceptionTags: [...loopTags, 'L_UPDATE.UNCHANGED', 'L_WHILE.BODY_BEFORE_CHECK', 'L_WHILE.SKIP_UPDATE'],
    accepts: checkedLoop('while'), entry: (seed) => seed % 2 ? loops.whileZero : loops.while,
    candidates: checkedLoopCandidates, items: whileItems,
  }),
  register<LoopConfig>({
    ...loopDefinition, id: 'loops.do_while', title: 'Do-While Loops', description: 'Run the first body before checking whether to repeat.',
    templates: ['L-DO-WHILE'],
    skills: [...topicSkills.loops, 'L_DO_FLOW'],
    misconceptionTags: [...loopTags, 'L_UPDATE.UNCHANGED', 'L_DO.SKIP_FIRST_BODY', 'L_DO.PREMATURE_EXIT', 'L_DO.CHECK_BEFORE_UPDATE'],
    accepts: checkedLoop('do-while'), entry: (seed) => seed % 2 ? loops.doOnce : loops.doWhile,
    candidates: checkedLoopCandidates, items: doWhileItems,
  }),
  ...expandedLoopDefinitions.map(registerExtension),
  register<RecursionConfig>({
    id: 'recursion.basic', world: 'recursion', title: 'Basic Recursion', description: 'Follow calls down to the base case and carry their results back.',
    templates: ['R-ENTRY', 'R-SIMILAR', 'R-BASE1', 'R-PRODUCT', 'R-RETURN2', 'R-BASEONLY'],
    skills: topicSkills.recursion, misconceptionTags: basicRecursionTags,
    accepts: (config): config is RecursionConfig => config.topic === 'recursion' && config.family === undefined
      && (!config.trialId || config.base === 0 && config.combine === 'add'),
    entry: () => recursion.entry, build: buildRecursion, candidates: recursionCandidates, items: productAssessmentBank.recursion,
    usableDiscovery: (program) => program.steps.some((step) => testsGap(step, { skill: 'R_RETURN', mistakeTag: 'R_RETURN.IGNORE_CHILD' })),
  }),
  register<RecursionConfig>({
    id: 'recursion.linear.advanced', world: 'recursion', title: 'Advanced Linear Recursion',
    description: 'Trace a new base condition and multiply results on the way back.',
    templates: ['R-LINEAR'], skills: linearSkills, misconceptionTags: rulesFor(linearSkills).map(({ tag }) => tag),
    accepts: (config): config is RecursionConfig => config.topic === 'recursion' && config.family === 'linear',
    entry: (seed) => linearTrial(seed % 5 === 1 ? 0 : 4, 1), build: buildRecursion, candidates: linearCandidates,
    items: linearItems, opportunities: narrowBaseOpportunity,
  }),
  register<TailConfig>({
    id: 'recursion.tail', world: 'recursion', title: 'Tail Recursion',
    description: 'Pass a running total to the next call and follow the return back.',
    templates: ['R-TAIL'], skills: tailSkills, misconceptionTags: ['R_BASE.MISSED',
      ...rulesFor(tailSkills.slice(1)).map(({ tag }) => tag)],
    accepts: (config): config is TailConfig => config.topic === 'recursion' && config.family === 'tail',
    entry: () => tailTrial(3, 2), build: buildTail, candidates: tailCandidates,
    items: tailItems,
  }),
  register<BranchConfig>({
    id: 'recursion.branching', world: 'recursion', title: 'Branching Recursion',
    description: 'Follow two recursive calls and keep track of each result.',
    templates: ['R-BRANCH'], skills: branchSkills, misconceptionTags: ['R_BASE.MISSED',
      ...rulesFor(branchSkills.slice(1)).map(({ tag }) => tag)],
    accepts: (config): config is BranchConfig => config.topic === 'recursion' && config.family === 'branching',
    entry: (seed) => seed % 2 ? branchTrial(3, 1) : branchTrial(4, 0), build: buildBranch, candidates: branchCandidates,
    items: branchItems,
  }),
  ...arrayDefinitions.map(registerExtension),
  ...memoryDefinitions.map(registerExtension),
]

const registered = new Map(trials.map((trial) => [trial.id, trial]))
const registeredSignatures = trials.flatMap(({ assessmentSignatures }) => assessmentSignatures)
if (registered.size !== trials.length
  || new Set(trials.flatMap(({ assessmentItemIds }) => assessmentItemIds)).size !== trials.flatMap(({ assessmentItemIds }) => assessmentItemIds).length
  || new Set(registeredSignatures).size !== registeredSignatures.length
  || registeredSignatures.some((identity) => pilotAssessmentSignatures.has(identity))) {
  throw new Error('Trial and assessment IDs and signatures must be unique')
}
export const reservedTrialSignatures: ReadonlySet<string> = new Set([...pilotAssessmentSignatures, ...registeredSignatures])

export function getTrial(id: string | undefined) {
  return id === undefined ? undefined : registered.get(id)
}

export function defaultTrial(world: Topic) {
  return trials.find((trial) => trial.world === world)!
}

export function trialForConfig(config: LevelConfig) {
  const trial = config.trialId === undefined ? defaultTrial(config.topic) : getTrial(config.trialId)
  if (!trial) throw new Error('Unknown trial')
  return trial
}

export function buildTrialRequest(request: TrialRequest) {
  if (request.kind !== 'curated' && request.kind !== 'question-derived') throw new Error('Invalid trial request kind')
  if (request.kind === 'question-derived' && request.fidelity === 'exact-supported') throw new Error('Exact requests are unavailable')
  if (request.kind !== 'curated' && (request.fidelity !== 'concept-practice' || request.validatedConfig !== undefined
    || !request.questId || !request.stageId || request.sourceRef !== request.questId
    || !/^[a-zA-Z0-9-]{1,80}$/.test(request.questId) || !/^[a-zA-Z0-9-]{1,80}$/.test(request.stageId)
    || !Array.isArray(request.sourceSpans) || !request.sourceSpans.length || request.sourceSpans.length > 2000
    || request.sourceSpans.some((span) => !span || !Number.isInteger(span.startByte) || !Number.isInteger(span.endByte)
      || span.startByte < 0 || span.endByte <= span.startByte || span.endByte > 2048
      || !Number.isInteger(span.startLine) || !Number.isInteger(span.endLine) || span.startLine < 1 || span.endLine < span.startLine || span.endLine > 2049))) throw new Error('Invalid concept-practice request')
  const trial = getTrial(request.trialId)
  if (!trial || !integer(request.seed, 0, 0xffffffff)) throw new Error('Invalid trial request')
  return trial.build(trial.entry(request.seed))
}
