const storageKey = 'mindtrace:v1'

export function readSound() {
  try {
    const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    return !!data && typeof data === 'object' && 'schemaVersion' in data && data.schemaVersion === 1
      && 'sound' in data && data.sound === true
  } catch {
    return false
  }
}

export function saveSound(sound: boolean) {
  try {
    localStorage.setItem(storageKey, JSON.stringify({ schemaVersion: 1, sound }))
  } catch {
    // The current tab can still use its in-memory preference.
  }
}
