export const learningStages = ['Discover', 'Practise', 'Assessment'] as const

export function LearningProgress({ stage }: { stage: (typeof learningStages)[number] }) {
  const current = learningStages.indexOf(stage)
  return <ol className="learning-progress" role="list" aria-label="Learning progress">
    {learningStages.map((label, index) => <li key={label} aria-current={index === current ? 'step' : undefined}
      className={index < current ? 'learning-stage-done' : undefined}>
      {index > 0 && <span className="learning-stage-arrow" aria-hidden="true">→</span>}
      <span>{label}{index < current && <span className="sr-only"> complete</span>}</span>
    </li>)}
  </ol>
}
