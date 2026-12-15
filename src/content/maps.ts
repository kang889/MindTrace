import type { Choice, Prop, Topic } from '../engine/types'
import { key, point } from '../game/world/grid'
import type { Point } from '../game/world/grid'
import type { Station } from '../quests/customTrace'

export type RoomObject = Point & { id: string; label: string; prop: Prop }
export type RoomSpec = { spawn: Point; blocked: ReadonlySet<string>; objects: readonly RoomObject[] }

const anchors = {
  memory: { sign: point(5, 9), choices: [point(6, 5), point(10, 5), point(14, 5)] },
  arrays: { sign: point(5, 9), choices: [point(6, 5), point(10, 5), point(14, 5)] },
  loops: {
    sign: point(5, 9), body: point(14, 4), exit: point(14, 9),
    chest: [point(4, 3), point(8, 3), point(12, 3)],
    update: [point(4, 5), point(5, 7), point(4, 9)],
  },
  recursion: {
    sign: point(5, 9), base: point(10, 3), descend: point(14, 4), return: point(14, 9),
    callChoices: [point(9, 3), point(13, 4), point(17, 4)],
    baseChoices: [point(6, 3), point(10, 3), point(14, 3)],
    returnChoices: [point(8, 9), point(12, 9), point(16, 9)],
    rune: [point(7, 7), point(10, 7), point(13, 7)],
  },
}

// Match the solid footprints in each 20 × 12 room image. The outermost tiles are already impassable.
function blockedTiles(rows: readonly string[]) {
  return new Set(rows.flatMap((row, y) => Array.from(row, (tile, x) => tile === '#' ? key(point(x, y)) : '').filter(Boolean)))
}

const boundaries = {
  arrays: blockedTiles([
    '....................',
    '.##################.',
    '.##################.',
    '.##..............##.',
    '.##...............#.',
    '.###............###.',
    '.###............###.',
    '.##..............##.',
    '.##............#..#.',
    '.#..............#.#.',
    '.####..........####.',
    '....................',
  ]),
  memory: blockedTiles([
    '....................',
    '.##################.',
    '.##################.',
    '.###............###.',
    '.###............###.',
    '.##..............##.',
    '....................',
    '.##.#..........#..#.',
    '.##.#..........#.##.',
    '.##..............##.',
    '.##.............###.',
    '....................',
  ]),
  loops: new Set([
    ...Array.from({ length: 7 }, (_, x) => key(point(6 + x, 5))),
    ...Array.from({ length: 6 }, (_, x) => key(point(6 + x, 7))),
    ...Array.from({ length: 6 }, (_, x) => key(point(6 + x, 6))),
    '1,2', '1,4', '1,6', '1,9', '18,2', '18,4', '18,6', '18,9',
    '1,1', '2,1', '7,1', '12,1', '18,1',
    '13,2', '14,2', '15,2', '13,3', '14,3', '15,3',
    '13,7', '14,7', '15,7', '13,8', '14,8', '15,8',
  ]),
  recursion: new Set(['0,4', '19,4', '0,7', '19,7', '9,5', '10,5', '11,5', '9,6', '10,6', '11,6', '1,1', '5,1', '14,1', '18,1', '9,1', '10,1', '11,1']),
}

function choicePosition(topic: Topic, choice: Choice, index: number) {
  if (topic === 'loops') {
    const map = anchors.loops
    if (choice.prop === 'body' || choice.prop === 'exit') return map[choice.prop]
    return choice.prop === 'chest' ? map.chest[index] : map.update[index]
  }
  if (topic === 'arrays' || topic === 'memory') return anchors[topic].choices[index]
  const map = anchors.recursion
  if (choice.payload === 'base' || choice.payload === 'descend') return map[choice.payload]
  if (choice.prop === 'base') return map.baseChoices[index]
  if (choice.prop === 'descend') return map.callChoices[index]
  if (choice.prop === 'return') return map.returnChoices[index]
  return map.rune[index]
}

export function roomFor(topic: Topic, options?: readonly Choice[]): RoomSpec {
  const objects = options
    ? options.map((choice, index) => ({ ...choicePosition(topic, choice, index), id: choice.id, prop: choice.prop, label: choice.label }))
    : [{ ...anchors[topic].sign, id: 'orient', prop: 'sign' as const, label: 'Read the sign' }]
  return { spawn: point(3, 9), blocked: boundaries[topic], objects }
}

const customStations = {
  update: { prop: 'update', anchors: [point(6, 8), point(9, 8), point(12, 8)] },
  gate: { prop: 'body', anchors: [point(7, 6), point(10, 6), point(13, 6)] },
  array: { prop: 'chest', anchors: anchors.arrays.choices },
  stack: { prop: 'return', anchors: [point(7, 7), point(10, 7), point(13, 7)] },
  memory: { prop: 'rune', anchors: [point(8, 9), point(11, 9), point(14, 9)] },
} as const

export function customQuestRoom(station?: Station, options: readonly { id: string; label: string }[] = []): RoomSpec {
  const placement = station && customStations[station]
  return {
    spawn: point(6, 9), blocked: boundaries.memory,
    objects: placement ? (options.length ? options : [{ id: 'continue', label: 'Continue' }]).map((choice, index) => ({
      ...placement.anchors[index], id: choice.id, label: choice.label, prop: placement.prop,
    })) : [{ ...anchors.memory.sign, id: 'orient', label: 'Read the sign', prop: 'sign' }],
  }
}
