import { useId } from 'react'
import type { SemanticState } from '../engine/types'

function highlight(line: string) {
  return line.split(/(\/\/.*|\b(?:int|if|return|for)\b|\b\d+\b|\+\+|--|\+=|-=|<=|>=|==|[+*<>=-])/).map((part, index) => {
    const kind = part.startsWith('//') ? 'comment' : /^[0-9]/.test(part) ? 'literal'
      : /^(int|if|return|for)$/.test(part) ? 'keyword' : /^[+*<>=-]/.test(part) ? 'operator' : ''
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

export function StateInspector({ state }: { state: SemanticState }) {
  return (
    <section className="panel inspector" aria-labelledby="inspector-heading">
      <header className="panel-heading">
        <h2 id="inspector-heading">{state.topic === 'loops' ? 'Live state' : 'Call stack'}</h2>
        {state.topic === 'recursion' && <span>{state.frames.length} {state.frames.length === 1 ? 'frame' : 'frames'}</span>}
      </header>
      {state.topic === 'loops' ? (
        <dl className="variables">
          <div><dt>{state.phase === 'DONE' ? 'Last i (loop scope)' : 'i'}</dt><dd>{state.i}</dd></div>
          <div><dt>sum</dt><dd>{state.sum}</dd></div>
          <div><dt>Iterations</dt><dd>{state.iterations}</dd></div>
        </dl>
      ) : (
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
