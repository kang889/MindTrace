import { useEffect, useRef } from 'react'
import type { Decision } from '../engine/types'
import type { Session } from '../session/controller'

type Props = {
  session: Session
  decision: Decision
  onConfirm: (answer: number | null) => void
  onRetry: () => void
  onGuide: () => void
}

export function FeedbackPanel({ session, decision, onConfirm, onRetry, onGuide }: Props) {
  const heading = useRef<HTMLHeadingElement>(null)
  const confirming = session.phase === 'confirm' && decision.check
  useEffect(() => { heading.current?.focus() }, [session.phase])
  return <section className="feedback-panel" aria-labelledby="feedback-title">
    <h2 id="feedback-title" tabIndex={-1} ref={heading}>{confirming ? 'Check your reasoning' : 'See how the code runs'}</h2>
    {session.feedback && <p>You chose <strong>{session.feedback.choice}</strong>. Execution is paused at line {decision.line}.</p>}
    {confirming ? <>
      <p className="reasoning-prompt">{confirming.prompt}</p>
      <div className="button-row">
        {confirming.options.map((option, index) => <button type="button" key={option} onClick={() => onConfirm(index)}>{option}</button>)}
        <button type="button" className="button-quiet" onClick={() => onConfirm(null)}>Skip to explanation</button>
      </div>
    </> : <>
      <p>{decision.explanation}</p>
      <p className="repair-preview"><span>Preview</span><code>{decision.preview}</code></p>
      <div className="button-row">
        <button type="button" className="button-primary" onClick={onRetry}>{session.feedback ? 'Try again' : 'Return to the room'}</button>
        {session.attempts >= 3 && <button type="button" onClick={onGuide}>Apply the correct step with help</button>}
      </div>
    </>}
  </section>
}
