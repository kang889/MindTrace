import type { Topic } from '../engine/types'

export const worlds = {
  loops: {
    topic: 'loops',
    name: 'Loopwood Forest',
    concept: 'Loops',
    folder: 'loopwood',
    description: 'Trace a for loop through gates, a chest and update stones.',
    objective: 'Open the forest exit by tracing the loop to its final sum.',
    inspect: 'Trail sign',
  },
  recursion: {
    topic: 'recursion',
    name: 'Recursive Depths',
    concept: 'Recursion',
    folder: 'recursion',
    description: 'Descend through the call stack and carry each return back to its caller.',
    objective: 'Descend to the base case and return one frame at a time.',
    inspect: 'Entry sign',
  },
} as const

export function isTopic(value: string | undefined): value is Topic {
  return value === 'loops' || value === 'recursion'
}
