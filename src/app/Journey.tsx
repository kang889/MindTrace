import { createContext, useContext, useEffect, useReducer, useRef, useState } from 'react'
import { matchPath, Navigate, Outlet, useLocation } from 'react-router-dom'
import { isTopic } from '../content/worlds'
import { signature } from '../engine/signature'
import type { Topic } from '../engine/types'
import { createSession, makeReport, reduceSession } from '../session/controller'
import type { Command, Session } from '../session/controller'
import { readProgress, rememberForm, rememberVariant, saveReport } from '../storage/progress'

type Run = {
  session: Session
  dispatch: (command: Command) => void
  restart: () => void
  abandon: (reason: 'left' | 'restart') => void
  storageFailed: boolean
}
const Context = createContext<Run | null>(null)

function runParameters(topic: Topic) {
  const { data } = readProgress()
  const seed = globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ?? (Date.now() >>> 0)
  return {
    seed, runId: globalThis.crypto?.randomUUID?.() ?? `run-${seed}-${performance.now()}`,
    options: { exposed: data.exposed[topic], forms: data.seen[topic] },
  }
}

function ActiveJourney({ topic }: { topic: Topic }) {
  const [session, dispatch] = useReducer(reduceSession, topic, (value) => {
    const { runId, seed, options } = runParameters(value)
    return createSession(value, runId, seed, options)
  })
  const [storageFailed, setStorageFailed] = useState(false)
  const start = useRef(performance.now())
  const form = session.assessment?.form
  const practiceSignature = session.variant.reason !== 'initial' ? signature(session.program.config) : undefined

  useEffect(() => {
    if (practiceSignature && !rememberVariant(topic, practiceSignature)) setStorageFailed(true)
  }, [topic, practiceSignature])
  useEffect(() => {
    if (form && !rememberForm(topic, form)) setStorageFailed(true)
  }, [topic, form])
  useEffect(() => {
    if (session.phase === 'results' && !saveReport(makeReport(session))) setStorageFailed(true)
  }, [session])

  function send(command: Command) {
    dispatch({ ...command, elapsed: performance.now() - start.current })
  }

  function abandon(reason: 'left' | 'restart') {
    const next = reduceSession(session, { type: 'abandon', reason, elapsed: performance.now() - start.current })
    if (next === session) return
    if (!saveReport(makeReport(next))) setStorageFailed(true)
    send({ type: 'abandon', reason })
  }

  function restart() {
    abandon('restart')
    start.current = performance.now()
    send({ type: 'restart', ...runParameters(topic) })
  }

  return <Context.Provider value={{ session, dispatch: send, abandon, restart, storageFailed }}><Outlet /></Context.Provider>
}

export function useJourney() {
  const run = useContext(Context)
  if (!run) throw new Error('A MindTrace world is required')
  return run
}

export default function Journey() {
  const { pathname } = useLocation()
  const topic = matchPath('/:stage/:topic', pathname)?.params.topic
  return isTopic(topic) ? <ActiveJourney key={topic} topic={topic} />
    : <Navigate to="/topics" replace state={{ unavailable: true }} />
}
