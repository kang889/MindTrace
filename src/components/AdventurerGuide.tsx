import { Dialog } from './Dialog'

type Props = {
  mode: 'welcome' | 'help'
  orienting: boolean
  close: () => void
  hint?: () => void
}

// Input: welcome/help mode, orientation state, close and optional hint actions | Action: renders the single instruction poster over the room | Output: modal guide
export function AdventurerGuide({ mode, orienting, close, hint }: Props) {
  const welcome = mode === 'welcome'
  return <Dialog title="Adventurer’s Guide" className="guide" close={close}>
    <p className="guide-tagline">Learn to read code through adventure</p>
    <p className="guide-goal"><strong>Your goal:</strong> Read the code and choose what happens next.</p>
    <dl className="guide-controls">
      <div>
        <dt>Move</dt>
        <dd className="guide-keys" aria-hidden="true">
          <span><kbd>W</kbd></span><span><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></span>
        </dd>
        <dd>WASD or arrow keys. On a touch screen, use the arrow buttons below the map.</dd>
      </div>
      <div>
        <dt>Interact</dt>
        <dd className="guide-keys" aria-hidden="true"><span><kbd>E</kbd><kbd>Space</kbd></span></dd>
        <dd>Stand next to a marked object and press E, or Space when the map has focus. You can also use the named action buttons.</dd>
      </div>
      <div>
        <dt>Solve</dt>
        <dd className="guide-keys" aria-hidden="true"><code className="guide-code">sum += i;</code></dd>
        <dd>Check the highlighted C++ line and the current values before you choose. A wrong choice gives you feedback and a retry.</dd>
      </div>
    </dl>
    <h3 className="guide-heading">Learning journey</h3>
    <ol className="guide-journey">
      <li><strong>Discover</strong> Trace the code step by step.</li>
      <li><strong>Practise</strong> Try a new challenge adapted to how you did.</li>
      <li><strong>Assessment</strong> Answer three questions without gameplay help, then read your report.</li>
    </ol>
    {orienting && <p className="guide-task"><strong>First task:</strong> Read the sign in your room. The Read the sign button does the same.</p>}
    <div className="guide-actions">
      <div className="button-row">
        <button type="button" className="button-primary" onClick={close}>{welcome ? 'Begin Adventure' : 'Back to room'}</button>
        {hint && <button type="button" onClick={hint}>Show the current step with help</button>}
      </div>
      {welcome && <p className="guide-footer">Reopen this guide anytime through Help.</p>}
    </div>
  </Dialog>
}
