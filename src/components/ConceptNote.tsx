import type { ReactNode } from 'react'
import { conceptFeedback } from '../learning/feedback'
import type { ConceptSummary } from '../learning/learningReport'

// Input: one concept summary and a page-specific heading | Action: renders the shared report/journal concept body | Output: concept note markup
export function ConceptNote({ concept, heading }: { concept: ConceptSummary; heading: ReactNode }) {
  const { name, definition } = conceptFeedback(concept.skill)
  return <>
    {heading}
    <p className="concept-definition">{definition}</p>
    {concept.current.map((line) => <p key={line} className="concept-current">{line}</p>)}
    {concept.practice && <p className="concept-practice"><strong>What to practise:</strong> {concept.practice}</p>}
    {concept.details.length > 0 && <details className="concept-details">
      <summary aria-label={`How we know about ${name.toLowerCase()}`}>How we know</summary>
      <ul>{concept.details.map((line) => <li key={line}>{line}</li>)}</ul>
    </details>}
  </>
}
