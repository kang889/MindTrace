import { deriveSeed, shuffled } from '../engine/rng'
import type { ReasoningCheck } from '../engine/types'

type Entry = readonly [question: string, correct: string, supports: string, inconclusive: string, correction: string]

function probes({ n, size }: { n: number; size: number }): Record<string, Entry> {
  return {
    'A_INDEX.USE_INDEX': [`An array holds {${n}, ${n + 3}, ${n + 5}}. What does arr[1] name?`,
      `The cell holding ${n + 3}`, 'The number 1 itself', 'The first cell', 'The subscript chooses a cell. Reading the cell returns its stored value.'],
    'A_INDEX.ONE_BASED': [`For this array of ${size} cells, which slot does arr[1] select?`,
      'The second slot', 'The first slot', 'The last slot', 'The first slot has index 0. Index 1 is the second slot.'],
    'A_BOUNDS.WRONG_RANGE': [`An array has ${size} elements. Which pair gives the first and last legal indices?`,
      `0 and ${size - 1}`, `1 and ${size}`, `0 and ${size + 1}`, 'Start at zero and stop one before the length.'],
    'A_VALUE.USE_INDEX': [`At index 0 the cell contains ${n}. Which number does reading that cell supply?`,
      String(n), '0', String(n + 1), 'Use the data in the cell, not the index used to find it.'],
    'A_ACCUM.REPLACE': [`The total already contains ${n}. When sum += value runs, what happens to the old total?`,
      'It stays as part of the new total', 'The new value replaces it', 'It becomes the current index', 'Compound addition keeps the old total and adds the right-hand value.'],
    'A_ACCUM.ADD_INDEX': [`Index 2 stores ${n}. What does sum += arr[2] add?`,
      String(n), '2', String(n + 2), 'The right side reads the stored value before it is added.'],
    'A_WRITE.WRONG_CELL': [`In arr[1] = arr[0] + ${n}, which subscript chooses the destination?`,
      'The left subscript, 1', 'The right subscript, 0', 'Both subscripts', 'Write to the cell on the left. The right side only supplies a value.'],
    'A_WRITE.STALE_READ': [`Cell 1 starts at ${n}. It is set to ${n + 3}, then copied into cell 0. Which value is copied?`,
      String(n + 3), String(n), String(n + 1), 'The later read sees the value from the earlier write.'],
    'A_SWAP.LOSE_VALUE': [`temp saved the value ${n}. The original array cell then changes to ${n + 3}. What does temp now contain?`,
      String(n), String(n + 3), 'No value', 'An int temporary holds its own value after the original cell changes.'],
    'P_ADDRESS.VALUE': [`a currently holds ${n}. Which part of int* p = &a determines what p stores?`,
      'The address operator &', 'The current number in a', 'The name p', 'The & operator yields an address. The number in a may change independently.'],
    'P_DEREF.WRONG_TARGET': [`p points to b and a holds ${n}. Which cell does *p = a write?`,
      'b, the cell p names', 'a, the cell supplying the value', 'The pointer p itself', 'Follow the pointer to find the destination of the dereference.'],
    'P_REASSIGN.MOVE_ALIAS': ['q copied p. Later only q is assigned a new address. What happens to the address stored in p?',
      'It stays the same', 'It follows q to the new cell', 'It becomes null', 'A pointer copy has its own stored address. Reassigning one pointer leaves the other alone.'],
    'P_ALIAS.COPY_VALUE': [`p points to a, which holds ${n}. When q = p runs, what does q receive?`,
      'The address stored in p', `The number ${n} from a`, 'The address of p itself', 'Copying a pointer copies its address value, not the pointee’s number.'],
    'P_REFERENCE.REBIND': ['r is already bound to a. Which name still identifies the original cell after r = b?',
      'Both a and r', 'Only a, because r now names b', 'Neither, because the cell ends', 'Assignment changes the value in a. The reference still names a.'],
    'P_VALUE_PARAM.COPY_BACK': [`A function receives int x and increments x from ${n} to ${n + 1}. On return, what happens to its argument variable?`,
      `It stays ${n}`, `It becomes ${n + 1}`, 'Its lifetime ends', 'A value parameter is a local copy. Its changes are not copied back.'],
    'P_REF_PARAM.LOCAL_COPY': [`A function receives int& x and assigns ${n} to x. Where is ${n} stored?`,
      'In the caller’s original cell', 'Only in a local copy', 'In a new pointer', 'A reference parameter names the caller’s cell. Assignment writes directly to that cell.'],
  }
}

export function reasoningProbe(tag: string, seed: number, index: number, stops: boolean): ReasoningCheck | undefined {
  const derived = deriveSeed(seed, index + 1)
  const n = 6 + derived % 7
  const entry: Entry | undefined = tag === 'A_TRAVERSE.SKIP' && stops
    ? ['The loop condition is false before the next iteration. What can still execute in this iteration?',
      'No body runs', 'The body still runs once', 'Only the update runs', 'A false guard ends the loop before the body or update.']
    : tag === 'A_TRAVERSE.SKIP'
      ? ['A loop’s next condition passes after i decreases by one. Which index is visited next?',
        'The new value of i', 'The index one step beyond the new i', 'The original value of i', 'Each pass visits the new index after the update.']
      : probes({ n, size: 3 + derived % 3 })[tag]
  if (!entry) return
  const [prompt, correct, supports, inconclusive, correction] = entry
  const responses = shuffled([
    { label: correct, outcome: 'refuted' }, { label: supports, outcome: 'supported' }, { label: inconclusive, outcome: 'inconclusive' },
  ] as const, derived)
  return {
    prompt, options: responses.map(({ label }) => label),
    correct: responses.findIndex(({ outcome }) => outcome === 'refuted'),
    outcomes: responses.map(({ outcome }) => outcome),
    corrections: Object.fromEntries(responses.flatMap(({ outcome }, i) => outcome === 'refuted' ? [] : [[i, correction]])),
  }
}
