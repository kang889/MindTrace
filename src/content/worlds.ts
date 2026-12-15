import type { Topic } from '../engine/types'

export const worlds = {
  loops: {
    topic: 'loops',
    name: 'Loopwood Forest',
    concept: 'Loops',
    folder: 'loopwood',
    description: 'Trace loop conditions, counter updates, nested loops and early exits.',
    objective: 'Open the forest exit by tracing the loop to its final sum.',
    inspect: 'Trail sign',
    chamber: 'Forest circuit', result: 'Final sum', music: 'loops',
  },
  recursion: {
    topic: 'recursion',
    name: 'Recursive Depths',
    concept: 'Recursion',
    folder: 'recursion',
    description: 'Follow calls to a base case and trace how return values reach their callers.',
    objective: 'Descend to the base case and return one frame at a time.',
    inspect: 'Entry sign',
    chamber: 'Temple chamber', result: 'Final return', music: 'recursion',
  },
  arrays: {
    topic: 'arrays', name: 'Array Ruins', concept: 'Arrays', folder: 'arrays',
    description: 'Read, traverse and update values stored at array indices.', objective: 'Follow the index and trace the value in each chest.',
    inspect: 'Ruins sign', chamber: 'Indexed chest gallery', result: 'Final result', music: 'loops',
  },
  memory: {
    topic: 'memory', name: 'Memory Vault', concept: 'Pointers & References', folder: 'memory',
    description: 'Trace addresses, shared variables and value or reference parameters.', objective: 'Follow each binding to the live cell it names.',
    inspect: 'Vault sign', chamber: 'Crystal vault', result: 'Final value', music: 'recursion',
  },
} as const

export function isTopic(value: unknown): value is Topic {
  return typeof value === 'string' && Object.hasOwn(worlds, value)
}
