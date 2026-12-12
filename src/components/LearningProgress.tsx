const stages = ['Discover', 'Practise', 'Assessment'] as const

export function LearningProgress({ stage }: { stage: (typeof stages)[number] }) {
  const current = stages.indexOf(stage)
  return <ol className="learning-progress" role="list" aria-label="Learning progress">
    {stages.map((label, index) => <li key={label} aria-current={index === current ? 'step' : undefined}
      className={index < current ? 'learning-stage-done' : undefined}>
      {index > 0 && <span className="learning-stage-arrow" aria-hidden="true">→</span>}
      <span>{label}{index < current && <span className="sr-only"> complete</span>}</span>
    </li>)}
  </ol>
}
