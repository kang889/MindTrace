export const customLimits = {
  bytes: 2048, nodes: 2000, syntaxDepth: 64, milliseconds: 2000, operations: 1000,
  steps: 100, iterations: 5, frames: 5, array: 5, slots: 16, decisions: 20, messageBytes: 800_000,
} as const

export type SourceSpan = { start: number; end: number; line: number }
export type Station = 'update' | 'gate' | 'array' | 'stack' | 'memory'
export type ValueView = number | null | { address: number; name: string; alive: boolean } | (number | null)[]
export type FrameView = { id: number; name: string; slots: { id: number; name: string; value: ValueView }[] }
export type Snapshot = readonly FrameView[]
export type Operation = 'declare' | 'assign' | 'index' | 'read' | 'branch' | 'loop' | 'increment'
  | 'bind' | 'dereference' | 'call' | 'return' | 'scope'
export type Transition = {
  span: SourceSpan
  station: Station
  op: Operation
  label: string
  before: Snapshot
  after: Snapshot
  answer?: number | boolean
  wrong?: number
  observed?: 'loop-bound' | 'loop-update' | 'array-index' | 'array-value' | 'dereference' | 'reference-write' | 'recursive-return'
  assessable?: boolean
}
export type CustomTrace = {
  version: 1
  entry: 'fragment' | 'main'
  steps: Transition[]
  final: Snapshot
  result?: number
}

export const stationNames: Record<Station, string> = {
  update: 'Update stones', gate: 'Decision gate', array: 'Indexed chests', stack: 'Stack station', memory: 'Memory station',
}
export const isInt = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= -2147483648 && value <= 2147483647

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

const short = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 120
const ordinal = (value: unknown): value is number => typeof value === 'number' && Number.isSafeInteger(value)
  && value > 0 && value <= customLimits.operations
const identifier = (value: unknown): value is string => short(value) && /^[A-Za-z][A-Za-z_0-9]*$/.test(value)
const stations = Object.keys(stationNames)
const operations = new Set(['declare', 'assign', 'index', 'read', 'branch', 'loop', 'increment', 'bind', 'dereference', 'call', 'return', 'scope'])
const observations = new Set(['loop-bound', 'loop-update', 'array-index', 'array-value', 'dereference', 'reference-write', 'recursive-return'])
const scalar = (value: unknown) => value === null || isInt(value)
const validValue = (value: unknown) => scalar(value)
  || Array.isArray(value) && value.length >= 1 && value.length <= customLimits.array && value.every(scalar)
  || object(value) && ordinal(value.address) && short(value.name) && typeof value.alive === 'boolean'

function snapshot(value: unknown): value is Snapshot {
  if (!Array.isArray(value) || value.length > customLimits.frames) return false
  let slots = 0
  const frames = new Set<number>()
  for (const frame of value) {
    if (!object(frame) || !ordinal(frame.id) || frames.has(frame.id) || !identifier(frame.name) || !Array.isArray(frame.slots)) return false
    frames.add(frame.id)
    for (const slot of frame.slots) {
      if (!object(slot) || ++slots > customLimits.slots || !ordinal(slot.id) || !identifier(slot.name) || !validValue(slot.value)) return false
    }
  }
  return true
}

export function validCustomTrace(value: unknown, source: string): value is CustomTrace {
  if (!object(value) || value.version !== 1 || value.entry !== 'fragment' && value.entry !== 'main'
    || !Array.isArray(value.steps) || !value.steps.length || value.steps.length > customLimits.steps
    || !snapshot(value.final) || value.result !== undefined && !isInt(value.result)
    || value.entry === 'main' && !isInt(value.result)) return false
  let decisions = 0
  if (!value.steps.every((step: unknown) => {
    if (!object(step) || !object(step.span) || !Number.isInteger(step.span.start) || !Number.isInteger(step.span.end)
      || typeof step.span.start !== 'number' || typeof step.span.end !== 'number' || step.span.start < 0
      || step.span.start >= step.span.end || step.span.end > source.length
      || step.span.line !== source.slice(0, step.span.start).split('\n').length
      || !short(step.label) || !stations.includes(String(step.station)) || !operations.has(String(step.op))
      || step.observed !== undefined && !observations.has(String(step.observed))
      || step.answer !== undefined && !isInt(step.answer) && typeof step.answer !== 'boolean'
      || step.wrong !== undefined && (!isInt(step.wrong) || step.wrong === step.answer)
      || step.assessable !== undefined && (step.assessable !== true || step.answer === undefined || ++decisions > customLimits.decisions)) return false
    return snapshot(step.before) && snapshot(step.after)
  })) return false
  return new TextEncoder().encode(JSON.stringify(value)).length <= customLimits.messageBytes
}
