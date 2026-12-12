import { defaultTrial } from '../engine/concepts/registry'
import type { Topic } from '../engine/types'

export function trialPath(stage: 'play' | 'transfer' | 'results', topic: Topic, trialId = defaultTrial(topic).id) {
  return `/${stage}/${topic}${trialId === defaultTrial(topic).id ? '' : `/${trialId}`}`
}

export function trialPicker(topic: Topic) {
  return `/trials/${topic}`
}
