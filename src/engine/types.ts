export type Topic = 'loops' | 'recursion' | 'arrays' | 'memory'
export type Skill = 'L_BOUND' | 'L_STOP' | 'L_UPDATE' | 'L_ACCUM'
  | 'L_WHILE_CHECK' | 'L_DO_FLOW'
  | 'R_BASE' | 'R_CALL' | 'R_RETURN' | 'R_LIFO'
  | 'R_TAIL_ARGS' | 'R_TAIL_RETURN' | 'R_BRANCH_ORDER' | 'R_BRANCH_RESULT' | 'R_BRANCH_FRAME'
  | 'A_INDEX' | 'A_BOUNDS' | 'A_TRAVERSE' | 'A_VALUE' | 'A_ACCUM' | 'A_WRITE' | 'A_SWAP'
  | 'L_NESTED_RESET' | 'L_NESTED_ORDER' | 'L_NESTED_COUNT' | 'L_CONTROL_FLOW' | 'L_CONTROL_UPDATE'
  | 'P_ADDRESS' | 'P_DEREF' | 'P_REASSIGN' | 'P_ALIAS' | 'P_REFERENCE' | 'P_VALUE_PARAM' | 'P_REF_PARAM'
export type TrialId = string
export type QuestionShape = 'computed-read' | 'check-then-read' | 'reverse' | 'interior-slice'
  | 'dependent-write' | 'swap-only' | 'read-then-copy' | 'copy-through-pointer'
  | 'mutate-then-rebind' | 'rebind-copy' | 'reference-only' | 'parameter-swap'
export type SourceSpan = { startByte: number; endByte: number; startLine: number; endLine: number }
export type TrialRequest =
  | { kind: 'curated'; trialId: TrialId; seed: number }
  | { kind: 'question-derived'; trialId: TrialId; seed: number; sourceRef: string; sourceSpans: readonly SourceSpan[]
    questId?: string; stageId?: string
    fidelity: 'concept-practice' | 'exact-supported'; validatedConfig?: LevelConfig }

interface Base {
  trialId?: TrialId
  shape?: QuestionShape
  schemaVersion: 1
  templateId: string
  variantId: string
  seed: number
  difficulty: 1 | 2 | 3
  targets: readonly Skill[]
}

export type Comparator = '<' | '<=' | '>' | '>='
export type LoopConfig = Base & {
  topic: 'loops'
  kind?: 'for' | 'while' | 'do-while'
  start: number
  bound: number
  compare: Comparator
  step: number
  initialSum: number
}
export type RecursionConfig = Base & {
  topic: 'recursion'
  n: number
  base: 0 | 1
  baseValue: number
  combine: 'add' | 'multiply'
} & ({ family?: undefined; predicate?: undefined } | { family: 'linear'; predicate?: 'at-most-one' })
export type TailConfig = Base & { topic: 'recursion'; family: 'tail'; n: number; acc: number }
export type BranchConfig = Base & { topic: 'recursion'; family: 'branching'; n: number; offset: number }
export type RecursiveConfig = RecursionConfig | TailConfig | BranchConfig
export type ArrayConfig = Base & {
  topic: 'arrays'
  family: 'index' | 'traverse' | 'modify'
  values: readonly number[]
  index: number
  probe: number
  other: number
  value: number
}
export type Cell = 'a' | 'b'
export type MemoryConfig = Base & {
  topic: 'memory'
  family: 'address' | 'alias' | 'reference'
  cells: Readonly<Record<Cell, number>>
  target: Cell
  write: number
  delta: number
}
export type NestedLoopConfig = Base & {
  topic: 'loops'; kind: 'nested'; outerStart: number; outerCount: number; innerCount: number
}
export type ControlLoopConfig = Base & {
  topic: 'loops'; kind: 'control'; start: number; count: number; trigger: number; action: 'break' | 'continue'
}
export type ExpandedLoopConfig = NestedLoopConfig | ControlLoopConfig
export type LevelConfig = LoopConfig | ExpandedLoopConfig | RecursiveConfig | ArrayConfig | MemoryConfig
export type LoopState = {
  topic: 'loops'
  phase: 'FIRST_BODY' | 'CHECK' | 'BODY' | 'UPDATE' | 'DONE'
  i: number
  sum: number
  iterations: number
  detail?: { kind: 'nested'; j?: number; outerStart: number; outerCount: number; innerCount: number }
    | { kind: 'control'; action: 'break' | 'continue'; trigger: number; skipped?: boolean }
}
export type InvocationArgs = Readonly<{ n: number; acc?: number }>
export type ResultSlot = 'child' | 'a' | 'b'
export type ResumePhase = 'CALL' | 'COMBINE'
export type Frame = Readonly<{
  invocationId: string
  ordinal: number
  parentId: string | null
  args: InvocationArgs
  label: string
  line: number
  pending?: Readonly<{ childId: string; destination: ResultSlot; resumeAt: ResumePhase; line: number }>
  childResults: Readonly<Partial<Record<ResultSlot, number>>>
}>
export type RecursiveState = {
  topic: 'recursion'
  family?: RecursiveConfig['family']
  phase: 'ENTER' | 'CALL' | 'NEW_INVOCATION' | 'BASE' | 'RECEIVER' | 'COMBINE' | 'DONE'
  frames: readonly Frame[]
  token?: number
}
export type ArrayState = {
  topic: 'arrays'
  phase: 'ACCESS' | 'BOUNDARY' | 'VISIT' | 'VALUE' | 'ACCUMULATE' | 'WRITE' | 'SWAP' | 'DONE'
  values: readonly number[]
  index?: number
  sum?: number
  temporary?: number
  result?: number
}
export type Parameter = Readonly<{ kind: 'value'; value: number } | { kind: 'reference'; target: Cell }>
export type MemoryState = {
  topic: 'memory'
  phase: 'BIND' | 'DEREFERENCE' | 'MEMORY_WRITE' | 'PARAMETER' | 'PARAMETER_RETURN' | 'DONE'
  cells: Readonly<Record<Cell, number>>
  bindings: Readonly<Partial<Record<'p' | 'q' | 'r', Cell>>>
  local?: Parameter
  localY?: Parameter
  temporary?: number
  result?: number
  resultLabel?: 'copied'
}
export type SemanticState = LoopState | RecursiveState | ArrayState | MemoryState
export type Prop = 'sign' | 'body' | 'exit' | 'chest' | 'update' | 'base' | 'descend' | 'return' | 'rune'
export type Choice = { id: string; label: string; payload: string | number; prop: Prop; mistakeTag?: string }
export type ReasoningCheck = {
  prompt: string
  options: readonly string[]
  correct: number
  corrections?: Readonly<Partial<Record<number, string>>>
  outcomes?: readonly ('supported' | 'refuted' | 'inconclusive')[]
}
export type Decision = {
  id: string
  line: number
  skill: Skill
  prompt: string
  options: readonly Choice[]
  expectedChoiceId: string
  explanation: string
  preview: string
  effect: string
  check?: ReasoningCheck
  probes?: Readonly<Partial<Record<string, ReasoningCheck>>>
}
export type Step = { state: SemanticState; next: SemanticState; decision: Decision }
export type Program = { config: LevelConfig; code: readonly string[]; steps: readonly Step[]; result: number }

export function valueChoices(
  correct: number,
  distractors: readonly [value: number, tag?: string][],
  prop: Prop,
  label = (value: number) => String(value),
): Choice[] {
  const values = new Map<number, string | undefined>([[correct, undefined]])
  for (const [value, tag] of distractors) {
    if (!values.has(value)) values.set(value, tag)
    else if (value !== correct && values.get(value) !== tag) values.set(value, undefined)
  }
  if (values.size === 1) values.set(correct + 1, undefined)
  return [...values].slice(0, 3).map(([value, mistakeTag]) => ({
    id: String(value), label: label(value), payload: value, prop, mistakeTag,
  }))
}

export function orderChoices(options: readonly Choice[], seed: number, index: number): Choice[] {
  let state = (seed ^ Math.imul(index + 1, 0x9e3779b9)) >>> 0
  const ordered = [...options]
  for (let i = ordered.length - 1; i > 0; i--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const j = Math.floor((state / 0x100000000) * (i + 1))
    ;[ordered[i], ordered[j]] = [ordered[j], ordered[i]]
  }
  return ordered
}
