import { useEffect, useState } from 'react'

type Props = {
  headingId: string
  missionId: string
  instruction: string
  progress: string
  challenge?: string
  description?: string
  excerpt?: string
  waitingForGuide: boolean
}

export function MissionBanner({
  headingId, missionId, instruction, progress, challenge, description, excerpt, waitingForGuide,
}: Props) {
  const [announcement, setAnnouncement] = useState<{ id: string; text: string }>()

  useEffect(() => {
    if (waitingForGuide) return
    const frame = requestAnimationFrame(() => {
      // Wait until the live region exists. A fresh node also announces repeated instructions.
      setAnnouncement((previous) => previous?.id === missionId ? previous : { id: missionId, text: instruction })
    })
    return () => cancelAnimationFrame(frame)
  }, [missionId, instruction, waitingForGuide])

  return <section className="objective" aria-labelledby={headingId}>
    {!waitingForGuide && <span key={missionId} className="mission-glow" aria-hidden="true" />}
    <img src={import.meta.env.BASE_URL + 'assets/common/mark.png'} width={32} height={32} alt="" />
    <div className="mission-brief">
      <p className="mission-label">Current Mission</p>
      <h2 id={headingId}>{instruction}</h2>
      {description && <p className="mission-description">{description}</p>}
      {excerpt && <code className="mission-description mission-source">{excerpt}</code>}
    </div>
    <p className="objective-progress">
      <span>{progress}</span>
      {challenge && <span className="challenge-count">{challenge}</span>}
    </p>
    <span className="sr-only mission-announcement" aria-live="polite" aria-atomic="true">
      {announcement && <span key={announcement.id}>{announcement.text}</span>}
    </span>
  </section>
}
