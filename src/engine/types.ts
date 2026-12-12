export type Topic = 'loops' | 'recursion'
export type Skill = 'L_BOUND' | 'L_STOP' | 'L_UPDATE' | 'L_ACCUM'
  | 'L_WHILE_CHECK' | 'L_DO_FLOW'
  | 'R_BASE' | 'R_CALL' | 'R_RETURN' | 'R_LIFO'
export type TrialId = string
export type SourceSpan = { startByte: number; endByte: number; startLine: number; endLine: number }
export type TrialRequest =
  | { kind: 'curated'; trialId: TrialId; seed: number }
  | { kind: 'question-derived'; trialId: TrialId; seed: number; sourceRef: string; sourceSpans: readonly SourceSpan[]
    fidelity: 'concept-practice' | 'exact-supported'; validatedConfig?: LevelConfig }

interface Base {
  trialId?: TrialId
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
}
export type LevelConfig = LoopConfig | RecursionConfig
export type LoopState = {
  topic: 'loops'
  phase: 'FIRST_BODY' | 'CHECK' | 'BODY' | 'UPDATE' | 'DONE'
  i: number
  sum: number
  iterations: number
}
export type Frame = {
  frameId: string
  n: number
  stage: 'ENTER' | 'WAIT_CHILD' | 'COMBINE'
  childResult?: number
}
export type RecursiveState = {
  topic: 'recursion'
  phase: 'ENTER' | 'CALL' | 'BASE' | 'RECEIVER' | 'COMBINE' | 'DONE'
  frames: readonly Frame[]
  token?: number
}
export type SemanticState = LoopState | RecursiveState
export type Prop = 'sign' | 'body' | 'exit' | 'chest' | 'update' | 'base' | 'descend' | 'return' | 'rune'
export type Choice = { id: string; label: string; payload: string | number; prop: Prop; mistakeTag?: string }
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
  check?: {
    prompt: string
    options: readonly string[]
    correct: number
    corrections?: Readonly<Partial<Record<number, string>>>
  }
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
