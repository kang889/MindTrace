import { createContext, useContext, useLayoutEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { persistAudio, progressKey, readProgress } from '../storage/progress'
import { AudioManager } from './manager'
import { parseAudioPreferences } from './policy'
import type { AudioPreferences } from './policy'

type AudioContextValue = {
  manager: AudioManager
  preferences: AudioPreferences
  change: (patch: Partial<AudioPreferences>) => void
  reset: () => void
}
const AudioContext = createContext<AudioContextValue | null>(null)

export function useAudio() {
  const value = useContext(AudioContext)
  if (!value) throw new Error('MindTrace audio provider is missing')
  return value
}

export function AudioProvider() {
  const { pathname } = useLocation()
  const [manager] = useState(() => new AudioManager())
  const [preferences, setPreferences] = useState(() => readProgress().data.audio)

  useLayoutEffect(() => {
    manager.setRoute(pathname)
  }, [manager, pathname])
  useLayoutEffect(() => {
    manager.setPreferences(preferences)
  }, [manager, preferences])
  useLayoutEffect(() => {
    const activate = (event: Event) => { if (event.isTrusted) manager.activate() }
    const foreground = () => manager.setForeground(!document.hidden && document.hasFocus())
    const background = () => manager.setForeground(false)
    const storage = (event: StorageEvent) => {
      if (event.key === progressKey || event.key === null) setPreferences(readProgress().data.audio)
    }
    foreground()
    window.addEventListener('focus', foreground)
    window.addEventListener('blur', background)
    window.addEventListener('pagehide', background)
    window.addEventListener('pageshow', foreground)
    window.addEventListener('storage', storage)
    document.addEventListener('visibilitychange', foreground)
    document.addEventListener('click', activate)
    document.addEventListener('keydown', activate)
    // iOS unlocks audio on touchend and sends no click for taps on non-clickable elements; Howler's own listener goes after the first unlock.
    document.addEventListener('touchend', activate, { passive: true })
    manager.activate()
    return () => {
      window.removeEventListener('focus', foreground)
      window.removeEventListener('blur', background)
      window.removeEventListener('pagehide', background)
      window.removeEventListener('pageshow', foreground)
      window.removeEventListener('storage', storage)
      document.removeEventListener('visibilitychange', foreground)
      document.removeEventListener('click', activate)
      document.removeEventListener('keydown', activate)
      document.removeEventListener('touchend', activate)
      manager.dispose()
    }
  }, [manager])

  function change(patch: Partial<AudioPreferences>) {
    const next = parseAudioPreferences({ ...preferences, ...patch })
    setPreferences(next)
    manager.setPreferences(next)
    manager.activate()
    persistAudio(next)
  }

  return <AudioContext.Provider value={{ manager, preferences, change, reset: () => setPreferences(parseAudioPreferences(undefined)) }}>
    <Outlet />
  </AudioContext.Provider>
}
