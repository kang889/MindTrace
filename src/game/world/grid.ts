export type Point = { x: number; y: number }
export type Direction = 'up' | 'left' | 'down' | 'right'
export const directions: Record<Direction, Point> = {
  up: { x: 0, y: -1 }, left: { x: -1, y: 0 }, down: { x: 0, y: 1 }, right: { x: 1, y: 0 },
}
export const tileSize = 16
export const columns = 20
export const rows = 12
export const width = columns * tileSize
export const height = rows * tileSize
export const point = (x: number, y: number): Point => ({ x, y })
export const key = ({ x, y }: Point) => `${x},${y}`
export const distance = (a: Point, b: Point) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
export const offset = (a: Point, b: Point) => point(a.x + b.x, a.y + b.y)
export const center = (tile: number) => tile * tileSize + tileSize / 2

export function canWalk(position: Point, blocked: ReadonlySet<string>, objects: readonly Point[]) {
  return position.x > 0 && position.x < columns - 1 && position.y > 0 && position.y < rows - 1
    && !blocked.has(key(position)) && !objects.some((object) => distance(position, object) === 0)
}

export function reachable(start: Point, blocked: ReadonlySet<string>, objects: readonly Point[]) {
  const visited = new Set([key(start)])
  const queue = [start]
  for (let index = 0; index < queue.length; index++) {
    for (const delta of Object.values(directions)) {
      const next = offset(queue[index], delta)
      if (visited.has(key(next)) || !canWalk(next, blocked, objects)) continue
      visited.add(key(next))
      queue.push(next)
    }
  }
  return queue
}
