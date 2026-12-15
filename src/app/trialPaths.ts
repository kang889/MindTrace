import { defaultTrial } from '../engine/concepts/registry'
import type { Topic } from '../engine/types'

export function trialPath(stage: 'play' | 'transfer' | 'results', topic: Topic, trialId = defaultTrial(topic).id,
  quest?: { entry: { id: string }; stage: { id: string } }, custom?: string) {
  const path = `/${stage}/${topic}${trialId === defaultTrial(topic).id ? '' : `/${trialId}`}`
  if (custom) return path + '?' + new URLSearchParams({ custom })
  return quest ? `${path}?${new URLSearchParams({ quest: quest.entry.id, stage: quest.stage.id })}` : path
}

export function trialPicker(topic: Topic) {
  return `/trials/${topic}`
}
