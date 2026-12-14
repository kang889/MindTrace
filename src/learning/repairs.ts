import type { Step } from '../engine/types'

type PreviewValue = { label: string; value: string | number }

export function repairPreview({ state, next, decision }: Step): [PreviewValue, PreviewValue] {
  if (state.topic === 'memory' && next.topic === 'memory') {
    const show = (entry: typeof state) => `a = ${entry.cells.a}, b = ${entry.cells.b}${Object.entries(entry.bindings).map(([name, cell]) => `; ${name} → ${cell.toUpperCase()}`).join('')}`
    return [{ label: 'Before', value: show(state) }, { label: 'After', value: show(next) }]
  }

  if (state.topic === 'arrays' && next.topic === 'arrays') {
    return [{ label: 'Before', value: state.values.join(', ') }, { label: 'After', value: next.values.join(', ') }]
  }

  if (state.topic === 'loops' && next.topic === 'loops') {
    if (state.detail?.kind === 'nested' && next.detail?.kind === 'nested') {
      const cell = (i: number, j?: number) => `i = ${i}, j = ${j ?? 'not started'}`
      return [{ label: 'Before', value: cell(state.i, state.detail.j) }, { label: 'After', value: cell(next.i, next.detail.j) }]
    }
    if (state.detail?.kind === 'control') return [{ label: 'Counter', value: state.i }, { label: 'Next operation', value: decision.expectedChoiceId }]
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
    const active = frame?.label ?? '—'
    const caller = next.frames.at(-1)
    switch (state.phase) {
      case 'ENTER':
        return [{ label: 'Current call', value: active },
          { label: 'Next operation', value: next.phase === 'BASE' ? 'Return from the base case' : 'Make a recursive call' }]
      case 'CALL':
        if (frame?.childResults.a !== undefined) return [{ label: 'First result stays in a', value: frame.childResults.a },
          { label: 'Next statement', value: 'Call again for b' }]
        return next.phase === 'NEW_INVOCATION'
          ? [{ label: 'Current call', value: active }, { label: 'Next statement', value: 'Make a new call for a' }]
          : [{ label: 'Caller waits', value: active }, { label: 'Child starts', value: caller?.label ?? '—' }]
      case 'NEW_INVOCATION':
        return [{ label: 'Caller waits', value: active },
          { label: 'New invocation', value: caller ? `${caller.label} · Call #${caller.ordinal}` : '—' }]
      case 'RECEIVER':
        return [{ label: 'Finishing frame', value: active }, { label: 'Caller receives the value', value: caller?.label ?? '—' }]
      case 'COMBINE':
        if (frame?.childResults.child !== undefined) return [{ label: 'Child returned', value: frame.childResults.child },
          { label: frame.args.acc === undefined ? 'Combined return' : 'Direct return', value: next.token ?? '—' }]
        return [{ label: 'Saved child results', value: Object.entries(frame?.childResults ?? {})
          .map(([slot, value]) => `${slot} = ${value}`).join(', ') }, { label: 'Return token', value: next.token ?? '—' }]
      case 'BASE':
        return [{ label: 'Base case', value: active }, { label: 'Return token', value: next.token ?? '—' }]
    }
  }

  throw new Error('A repair preview requires an active semantic step')
}
