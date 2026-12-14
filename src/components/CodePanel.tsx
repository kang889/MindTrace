import { useId } from 'react'
import type { LoopState, SemanticState } from '../engine/types'

function highlight(line: string) {
  return line.split(/(\/\/.*|\b(?:int|void|if|return|for|break|continue)\b|\b\d+\b|\+\+|--|\+=|-=|<=|>=|==|[+*<>=-])/).map((part, index) => {
    const kind = part.startsWith('//') ? 'comment' : /^[0-9]/.test(part) ? 'literal'
      : /^(int|void|if|return|for|break|continue)$/.test(part) ? 'keyword' : /^[+*<>=-]/.test(part) ? 'operator' : ''
    return <span key={index} className={kind || undefined}>{part}</span>
  })
}

export function CodePanel({ code, activeLine, phase }: { code: readonly string[]; activeLine?: number; phase?: string }) {
  const heading = useId()
  return (
    <section className="panel code-panel" aria-labelledby={heading}>
      <header className="panel-heading"><h2 id={heading}>Program</h2><span className="code-language">C++</span></header>
      <pre className="program" aria-label="C++ program"><code>
        {code.map((line, index) => (
          <span className="code-line" aria-current={activeLine === index + 1 ? 'step' : undefined} key={index}>
            <span className="line-number" aria-hidden="true">{index + 1}</span>
            <span className="line-text">{highlight(line)}</span>{'\n'}
          </span>
        ))}
      </code></pre>
      {phase && <p className="phase-label"><span className="code-indicator" aria-hidden="true" />{phase}</p>}
    </section>
  )
}

function NestedGrid({ state, detail }: { state: LoopState; detail: Extract<LoopState['detail'], { kind: 'nested' }> }) {
  const { outerStart, outerCount, innerCount, j } = detail
  if (!innerCount) return <p>The inner check starts false. There are no cells to visit.</p>
  return <table className="loop-grid">
    <caption>Inner body visits</caption>
    <thead><tr><th scope="col">i / j</th>{Array.from({ length: innerCount }, (_, col) =>
      <th scope="col" key={col}>{col}</th>)}</tr></thead>
    <tbody>{Array.from({ length: outerCount }, (_, row) => <tr key={row}>
      <th scope="row">{row + outerStart}</th>
      {Array.from({ length: innerCount }, (_, col) => {
        const active = state.i === row + outerStart && j === col
        const visited = row * innerCount + col < state.iterations
        return <td key={col} aria-current={active || undefined}>{active ? 'Next' : visited ? 'Done' : '—'}</td>
      })}
    </tr>)}</tbody>
  </table>
}

export function StateInspector({ state }: { state: SemanticState }) {
  return (
    <section className="panel inspector" aria-labelledby="inspector-heading">
      <header className="panel-heading">
        <h2 id="inspector-heading">{state.topic === 'recursion' ? 'Call stack' : 'Live state'}</h2>
        {state.topic === 'recursion' && <span>{state.frames.length} {state.frames.length === 1 ? 'frame' : 'frames'}</span>}
      </header>
      {state.topic === 'memory' ? <>
        <ol className="indexed-cells" aria-label="Memory cells">
          {Object.entries(state.cells).map(([cell, value]) => <li key={cell}>
            <span>Address {cell.toUpperCase()} · {cell}</span><strong>{value}</strong>
          </li>)}
        </ol>
        <dl className="variables">
          {Object.entries(state.bindings).map(([name, cell]) => <div key={name}>
            <dt>{name}</dt><dd aria-label={`Points to address ${cell.toUpperCase()}, variable ${cell}`}>→ {cell.toUpperCase()} ({cell})</dd>
          </div>)}
          {([['x', state.local], ['y', state.localY]] as const).map(([name, parameter]) => parameter && <div key={name}><dt>Callee {name}</dt>
            <dd>{parameter.kind === 'value' ? `Local copy: ${parameter.value}` : `→ ${parameter.target.toUpperCase()} (${parameter.target})`}</dd></div>)}
          {state.temporary !== undefined && <div><dt>temp</dt><dd>{state.temporary}</dd></div>}
          {state.result !== undefined && <div><dt>{state.resultLabel ?? 'Result'}</dt><dd>{state.result}</dd></div>}
        </dl>
        <p>Addresses A and B identify cells in this model.</p>
      </> : state.topic === 'arrays' ? <>
        <ol className="indexed-cells" aria-label="Indexed chests">
          {state.values.map((value, index) => <li key={index} aria-current={state.index === index || undefined}>
            <span>Index {index}</span><strong>{value}</strong>{state.index === index && <small>Selected</small>}
          </li>)}
        </ol>
        <dl className="variables">
          {state.sum !== undefined && <div><dt>sum</dt><dd>{state.sum}</dd></div>}
          {state.temporary !== undefined && <div><dt>temp</dt><dd>{state.temporary}</dd></div>}
          {state.result !== undefined && <div><dt>Last value</dt><dd>{state.result}</dd></div>}
        </dl>
      </> : state.topic === 'loops' ? <>
        {state.detail?.kind === 'nested' && <NestedGrid state={state} detail={state.detail} />}
        <dl className="variables">
          <div><dt>{state.phase === 'DONE' ? 'Last i (loop scope)' : 'i'}</dt><dd>{state.i}</dd></div>
          {state.detail?.kind === 'nested' && <div><dt>j</dt><dd>{state.detail.j ?? '—'}</dd></div>}
          <div><dt>{state.detail?.kind === 'nested' ? 'count' : 'sum'}</dt><dd>{state.sum}</dd></div>
          {state.detail?.kind !== 'nested' && <div><dt>{state.detail?.kind === 'control' ? 'Bodies that added i' : 'Iterations'}</dt><dd>{state.iterations}</dd></div>}
        </dl>
        {state.detail?.kind === 'control' && state.detail.skipped && <p>Body skipped. Update i next.</p>}
      </> : (
        <>
          {state.frames.length ? <ol className="frames" aria-label="Call frames, oldest to active">
            {state.frames.map((frame, index) => (
              <li key={frame.invocationId} className={index === state.frames.length - 1 ? 'frame-active' : ''}>
                <code>{frame.label}</code><span>{index === state.frames.length - 1 ? 'Active' : 'Waiting'}
                  {state.family === 'branching' && ` · Call #${frame.ordinal}`}</span>
                {state.family && (frame.pending || Object.keys(frame.childResults).length > 0) &&
                  <div className="frame-detail">
                    {Object.entries(frame.childResults).map(([slot, value]) => <code key={slot}>{slot} = {value}</code>)}
                    {frame.pending && <span>{frame.pending.destination === 'child'
                      ? `Waiting on line ${frame.line}` : `${frame.pending.destination} pending · line ${frame.line}`}</span>}
                  </div>}
              </li>
            ))}
          </ol> : <p className="empty-stack">All frames have returned.</p>}
          {state.token !== undefined && (!state.family || state.phase === 'RECEIVER' || state.phase === 'DONE') && <dl className="return-token">
            <dt>{state.phase === 'COMBINE' ? 'Child returned' : 'Return token'}</dt><dd>{state.token}</dd>
          </dl>}
        </>
      )}
    </section>
  )
}
