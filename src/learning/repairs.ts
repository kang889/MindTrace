import type { Step } from '../engine/types'

type PreviewValue = { label: string; value: string | number }

export function repairPreview({ state, next, decision }: Step): [PreviewValue, PreviewValue] {
  if (state.topic === 'loops' && next.topic === 'loops') {
    if (state.phase === 'FIRST_BODY') return [{ label: 'First operation', value: 'Run the body' },
      { label: 'Condition check', value: 'After the body and update' }]
    if (state.phase === 'BODY') return [{ label: 'Previous sum', value: state.sum }, { label: 'New sum', value: next.sum }]
    if (state.phase === 'UPDATE') return [{ label: 'Current i', value: state.i }, { label: 'Next i', value: next.i }]
    const runs = decision.expectedChoiceId === 'body'
    return [{ label: 'Condition result', value: runs ? 'True' : 'False' },
      { label: 'Next operation', value: runs ? 'Enter loop body' : 'Exit the loop' }]
  }

  if (state.topic === 'recursion' && next.topic === 'recursion') {
    const frame = state.frames.at(-1)
    const active = `f(${frame?.n})`
    const caller = next.frames.at(-1)
    switch (state.phase) {
      case 'ENTER':
        return [{ label: 'Current call', value: active },
          { label: 'Next operation', value: next.phase === 'BASE' ? 'Return from the base case' : 'Make a recursive call' }]
      case 'CALL':
        return [{ label: 'Caller waits', value: active }, { label: 'Child starts', value: `f(${caller?.n})` }]
      case 'RECEIVER':
        return [{ label: 'Finishing frame', value: active }, { label: 'Caller receives the value', value: `f(${caller?.n})` }]
      case 'COMBINE':
        return [{ label: 'Child returned', value: frame?.childResult ?? '—' }, { label: 'Combined return', value: next.token ?? '—' }]
      case 'BASE':
        return [{ label: 'Base case', value: active }, { label: 'Return token', value: next.token ?? '—' }]
    }
  }

  throw new Error('A repair preview requires an active semantic step')
}
