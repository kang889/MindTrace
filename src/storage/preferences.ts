import { persistSound, readProgress } from './progress'

export function readSound() {
  return readProgress().data.sound
}

export function saveSound(sound: boolean) {
  persistSound(sound)
}
