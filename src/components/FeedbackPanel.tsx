import { useEffect, useRef, useState } from 'react'
import type { Step } from '../engine/types'
import { confirmationCheck } from '../learning/diagnose'
import { explainStep } from '../learning/feedback'
import type { Session } from '../session/controller'

type Props = {
  session: Session
  step: Step
  onConfirm: (answer: number | null) => void
  onRetry: () => void
  onGuide: () => void
}

export function FeedbackPanel({ session, step, onConfirm, onRetry, onGuide }: Props) {
  const { decision } = step
  const heading = useRef<HTMLHeadingElement>(null)
  const [revealed, setRevealed] = useState(false)
  const guided = useRef<HTMLButtonElement>(null)
  const confirming = session.phase === 'confirm' && confirmationCheck(step, session.feedback?.evidence?.mistakeTag)
  const result = session.feedback?.confirmation
  const correction = result?.verdict === 'incorrect' ? result.correction : undefined
  const repair = confirming ? undefined : explainStep(session.program, step, session.lastAction?.choiceId)
  const title = confirming ? 'Check your reasoning'
    : result?.verdict === 'correct' ? 'Correct reasoning answer'
      : result?.verdict === 'incorrect' ? 'Incorrect reasoning answer' : 'See how the code runs'
  useEffect(() => {
    heading.current?.focus()
    if (window.matchMedia('(max-width: 760px)').matches) heading.current?.closest('section')?.scrollIntoView({ block: 'nearest' })
  }, [session.phase])
  useEffect(() => { if (revealed) guided.current?.focus() }, [revealed])
  return <section className="feedback-panel" aria-labelledby="feedback-title">
    <h2 id="feedback-title" tabIndex={-1} ref={heading} data-verdict={result?.verdict}>{title}</h2>
    {session.feedback && <p>You chose <strong>{session.feedback.choice}</strong>. Execution is paused at line {decision.line}.</p>}
    {confirming ? <>
      <p className="reasoning-prompt">{confirming.prompt}</p>
      <div className="button-row">
        {confirming.options.map((option, index) => <button type="button" key={option} onClick={() => onConfirm(index)}>{option}</button>)}
        <button type="button" className="button-quiet" onClick={() => onConfirm(null)}>Skip to explanation</button>
      </div>
    </> : repair && <>
      {result?.verdict === 'incorrect' && <p className="reasoning-answer">You answered <strong>{result.selected}</strong>. The correct answer is <strong>{result.expected}</strong>.</p>}
      {correction && <p>{correction}</p>}
      <p>{(!correction || session.feedback?.evidence?.kind !== 'supported') && repair.action && <>{repair.action}{' '}</>}{repair.explanation}</p>
      <figure className="repair-preview" aria-label="Correct operation preview">
        <figcaption><span>What the code does</span><code>{repair.operation}</code></figcaption>
        <dl>
          {repair.preview.map(({ label, value }) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
        </dl>
      </figure>
      <div className="button-row">
        <button type="button" className="button-primary" onClick={onRetry}>{session.feedback ? 'Try again' : 'Return to the room'}</button>
        {session.attempts >= 3 && (revealed
          ? <button type="button" ref={guided} onClick={onGuide}>Apply {decision.options.find(({ id }) => id === decision.expectedChoiceId)?.label} with help</button>
          : <button type="button" onClick={() => setRevealed(true)}>Show me the correct step</button>)}
      </div>
    </>}
  </section>
}
