import { createContext, useCallback, useContext, useEffect, useReducer, useRef, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { isTopic } from '../content/worlds'
import { signature } from '../engine/signature'
import type { Topic, TrialId } from '../engine/types'
import { defaultTrial, getTrial } from '../engine/concepts/registry'
import { createCustomPracticeSession, createSession, makeReport, reduceSession } from '../session/controller'
import type { Command, Session } from '../session/controller'
import { linkQuestRun, readProgress, rememberAssessmentItem, rememberVariant, saveReport } from '../storage/progress'
import type { Quest, QuestStage } from '../quests/metadata'
import { trialPicker } from './trialPaths'
import { isCustomId, pendingCustomPractice, prepareCustomPractice } from '../quests/customLearning'
import type { CustomPractice } from '../quests/customLearning'

type Run = {
  quest?: { entry: Quest; stage: QuestStage }
  session: Session
  dispatch: (command: Command) => void
  restart: () => void
  practiseAgain: () => void
  abandon: (reason: 'left' | 'restart') => void
  storageFailed: boolean
  recordAssessmentExposure: (signature: string, itemId: string) => void
}
const Context = createContext<Run | null>(null)

function runParameters(topic: Topic) {
  const { data } = readProgress()
  const seed = globalThis.crypto?.getRandomValues(new Uint32Array(1))[0] ?? (Date.now() >>> 0)
  return {
    seed, runId: newRunId(seed),
    options: { exposed: data.exposed[topic], assessmentExposed: data.assessmentExposed[topic] },
  }
}

function newRunId(seed: number) {
  return globalThis.crypto?.randomUUID?.() ?? `run-${seed}-${performance.now()}`
}

function ActiveJourney({ topic, trialId, custom }: { topic: Topic; trialId: TrialId; custom?: CustomPractice }) {
  const { pathname, search } = useLocation()
  const [quest] = useState(() => {
    const params = new URLSearchParams(search)
    const entry = readProgress().data.quests.find((quest) => quest.id === params.get('quest'))
    const stage = entry?.stages.find((stage) => stage.id === params.get('stage') && stage.trialId === trialId)
    return entry && stage ? { entry, stage } : undefined
  })
  const [session, dispatch] = useReducer(reduceSession, topic, (value) => {
    const { runId, seed, options } = runParameters(value)
    if (custom) return createCustomPracticeSession(custom, runId, options)
    return createSession(quest ? { kind: 'question-derived', trialId, seed, sourceRef: quest.entry.id,
      questId: quest.entry.id, stageId: quest.stage.id, sourceSpans: quest.stage.spans, fidelity: 'concept-practice' }
      : { kind: 'curated', trialId, seed }, runId, 0, options)
  })
  const [storageFailed, setStorageFailed] = useState(false)
  const release = useRef<number | undefined>(undefined)
  useEffect(() => {
    window.clearTimeout(release.current)
    return () => {
      release.current = window.setTimeout(() => {
        if (custom && pendingCustomPractice(custom.discoveryId, trialId) === custom) prepareCustomPractice()
      }, 0)
    }
  }, [custom, trialId])
  const start = useRef(performance.now())
  const exposedSignature = signature(session.program.config)
  const previousCycle = session.archivedCycles.at(-1)

  useEffect(() => {
    if (!quest || pathname.startsWith('/results/') && session.phase !== 'results') return
    if (!linkQuestRun(quest.entry.id, quest.stage.id, makeReport(session))) setStorageFailed(true)
  }, [quest, session, pathname])

  useEffect(() => {
    if (pathname.startsWith('/play/') && !rememberVariant(topic, exposedSignature)) setStorageFailed(true)
  }, [topic, pathname, exposedSignature])
  useEffect(() => {
    if (previousCycle && !saveReport(previousCycle)) setStorageFailed(true)
  }, [previousCycle])
  const recordAssessmentExposure = useCallback((signature: string, itemId: string) => {
    if (!rememberAssessmentItem(topic, signature)) setStorageFailed(true)
    dispatch({ type: 'assessment-item-displayed', itemId, elapsed: performance.now() - start.current })
  }, [topic])
  useEffect(() => {
    if ((session.phase === 'results' || session.phase === 'complete' && session.practice === 'completed'
      || session.custom && (session.phase === 'orient' || session.phase === 'transfer'))
      && !saveReport(makeReport(session))) setStorageFailed(true)
  }, [session])

  function send(command: Command) {
    if (command.type === 'start-transfer') command = { ...command, exposed: readProgress().data.assessmentExposed[topic] }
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

  function practiseAgain() {
    if (!session.replay) return
    send({ type: 'practise-again', fromRunId: session.runId, runId: newRunId(session.replay.seed) })
    start.current = performance.now()
  }

  return <Context.Provider value={{ quest, session, dispatch: send, abandon, restart, practiseAgain, storageFailed, recordAssessmentExposure }}>
    {quest && <aside className="content-width quest-context"><Link className="button button-quiet" to={`/quests?quest=${quest.entry.id}`}>{quest.entry.title} · Return to quest</Link>
      <p>Trial {quest.entry.stages.findIndex((stage) => stage.id === quest.stage.id) + 1} of {quest.entry.stages.length}. Practise the concepts in your code. The game uses a different example.</p></aside>}
    {custom && <aside className="content-width quest-context"><Link to={'/quests?custom=' + custom.discoveryId}>Custom Quest discovery</Link><p>This authored challenge practises a concept from your run.</p></aside>}
    <Outlet /></Context.Provider>
}

export function useJourney() {
  const run = useContext(Context)
  if (!run) throw new Error('A MindTrace world is required')
  return run
}

export default function Journey() {
  const { topic, trialId } = useParams()
  const { search, pathname } = useLocation()
  if (!isTopic(topic)) return <Navigate to="/topics" replace state={{ unavailable: true }} />
  const trial = trialId === undefined ? defaultTrial(topic) : getTrial(trialId)
  const params = new URLSearchParams(search)
  if (params.has('quest') && !readProgress().data.quests.some((quest) => quest.id === params.get('quest')
    && quest.stages.some((stage) => stage.id === params.get('stage') && stage.trialId === trial?.id))) return <Navigate to="/quests" replace />
  const customId = params.get('custom')
  const custom = customId && trial ? pendingCustomPractice(customId, trial.id) : undefined
  if (customId && (!isCustomId(customId) || params.has('quest'))) return <Navigate to="/quests" replace />
  if (customId && !custom && !pathname.startsWith('/results/')) return <Navigate to={'/quests?custom=' + customId} replace />
  return trial?.world === topic ? <ActiveJourney key={[trial.id, params.get('quest'), params.get('stage'), customId].join(':')}
    topic={topic} trialId={trial.id} custom={custom || undefined} />
    : <Navigate to={trialPicker(topic)} replace state={{ unavailable: true }} />
}
