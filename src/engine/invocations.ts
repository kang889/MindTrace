import { orderChoices } from './types'
import type { Decision, Frame, InvocationArgs, Program, RecursiveConfig, RecursiveState, ResultSlot, ResumePhase, Step } from './types'

export const callLabel = ({ n, acc }: InvocationArgs, name = 'f') => acc === undefined ? `${name}(${n})` : `${name}(${n}, ${acc})`

export function invocationTrace(config: RecursiveConfig, root: InvocationArgs, name = 'f') {
  const steps: Step[] = []
  const seen = new Set<string>()
  let ordinal = 0
  const frame = (args: InvocationArgs, parentId: string | null): Frame => {
    if (++ordinal > (config.family === 'branching' ? 9 : 5)) throw new Error('Invocation limit exceeded')
    const label = callLabel(args, name)
    seen.add(label)
    return { invocationId: `${config.variantId}/${ordinal}`, ordinal, parentId, args, label, line: 2, childResults: {} }
  }
  const model = { topic: 'recursion', family: config.family } as const
  let state: RecursiveState = { ...model, frames: [frame(root, null)], phase: 'ENTER' }

  function advance(next: RecursiveState, decision: Omit<Decision, 'id'>) {
    const index = steps.length
    if (index >= 60) throw new Error('Decision limit exceeded')
    steps.push({
      state, next, decision: {
        ...decision, id: `${config.variantId}/${index}`, options: orderChoices(decision.options, config.seed, index),
      },
    })
    state = next
  }

  function move(phase: RecursiveState['phase'], line: number): RecursiveState {
    return { ...state, phase, frames: [...state.frames.slice(0, -1), { ...state.frames.at(-1)!, line }] }
  }

  function call(args: InvocationArgs, destination: ResultSlot, resumeAt: ResumePhase, line: number): RecursiveState {
    const { frames } = state
    if (frames.length >= 5 || Object.values(args).some((value) => !Number.isSafeInteger(value))) {
      throw new Error('Invalid recursive call or depth limit exceeded')
    }
    const caller = frames.at(-1)!
    const child = frame(args, caller.invocationId)
    const pending = { childId: child.invocationId, destination, resumeAt, line }
    return { ...model, phase: 'ENTER', frames: [...frames.slice(0, -1), { ...caller, pending }, child] }
  }

  function returning(token: number, receiverChoice = false): RecursiveState {
    if (!Number.isSafeInteger(token) || Math.abs(token) > 999) throw new Error('Return exceeds the supported range')
    const { frames } = state
    if (receiverChoice && frames.length >= 3) return { ...state, token, phase: 'RECEIVER' }
    if (frames.length === 1) return { ...model, frames: [], token, phase: 'DONE' }
    const child = frames.at(-1)!
    const parent = frames.at(-2)!
    const { pending, ...caller } = parent
    if (!pending || pending.childId !== child.invocationId || child.parentId !== caller.invocationId) {
      throw new Error('Return without a matching caller and continuation')
    }
    const resumed = { ...caller, line: pending.line, childResults: { ...caller.childResults, [pending.destination]: token } }
    return { ...model, frames: [...frames.slice(0, -2), resumed], token, phase: pending.resumeAt }
  }

  function program(code: readonly string[]): Program {
    if (state.phase !== 'DONE' || state.token === undefined) throw new Error('Incomplete recursive trace')
    return { config, code, steps, result: state.token }
  }

  return { get state() { return state }, advance, move, call, returning, program, hasInvoked: (args: InvocationArgs) => seen.has(callLabel(args, name)) }
}
