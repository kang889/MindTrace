import { expect, it } from 'vitest'
import { assessmentForms } from '../src/content/assessmentForms'
import { createSession, makeReport } from '../src/session/controller'
import { clearProgress, guideSeen, progressKey, readProgress, rememberForm, rememberGuideDismissed, rememberVariant, saveReport } from '../src/storage/progress'

function memory(initial?: string) {
  let payload = initial ?? null
  return {
    getItem: (key: string) => key === progressKey ? payload : null,
    setItem: (_key: string, data: string) => { payload = data },
    removeItem: () => { payload = null },
  }
}

it('migrates sound-only saves and preserves preferences while bounding local history', () => {
  const storage = memory('{"schemaVersion":1,"sound":true}')
  expect(readProgress(storage)).toMatchObject({ status: 'ok', data: { sound: true } })
  rememberForm('loops', 'A', storage)
  rememberForm('loops', 'B', storage)
  rememberForm('loops', 'A', storage)
  rememberVariant('loops', 'loops/1/<=/3/1/0', storage)
  for (let run = 0; run < 22; run++) {
    expect(saveReport(makeReport(createSession('loops', `run-${run}`)), storage)).toBe(true)
  }
  const { data } = readProgress(storage)
  expect(data.reports).toHaveLength(20)
  expect(data.reports[0].runId).toBe('run-21')
  expect(data.seen.loops).toEqual(['B', 'A'])
  expect(data.exposed.loops).toEqual(['loops/1/<=/3/1/0'])
  expect(data.sound).toBe(true)
  expect(clearProgress(storage)).toBe(true)
  expect(readProgress(storage).data.reports).toHaveLength(0)
})

it('E82 keeps the stored effects mirror consistent and restores both defaults on clear', () => {
  const report = makeReport(createSession('loops', 'kept-audio-progress'))
  const quest = { version: 1, id: 'audio-quest', title: 'Quest', language: 'cpp', fidelity: 'concept-practice', partial: false,
    stages: [{ id: 'stage-audio', trialId: 'loops.for.basic', runIds: [report.runId],
      spans: [{ startByte: 0, endByte: 4, startLine: 1, endLine: 1 }] }] }
  const storage = memory(JSON.stringify({ schemaVersion: 1, sound: true, reports: [report], quests: [quest],
    audio: { music: false, effects: false, musicVolume: 0, effectsVolume: 0 } }))
  expect(rememberVariant('loops', 'signature', storage)).toBe(true)
  expect(JSON.parse(storage.getItem(progressKey)!)).toMatchObject({ sound: false,
    audio: { music: false, effects: false, musicVolume: 0, effectsVolume: 0 },
    reports: [{ runId: report.runId }], quests: [{ id: quest.id }] })
  expect(readProgress(memory('{"schemaVersion":1}')).data).toMatchObject({ sound: true, audio: { music: true, effects: true } })
  expect(readProgress(memory('{"schemaVersion":1,"sound":false}')).data).toMatchObject({ sound: false, audio: { effects: false } })
  expect(clearProgress(storage)).toBe(true)
  expect(readProgress(storage).data).toMatchObject({ sound: true, audio: { music: true, effects: true }, quests: [], reports: [] })
})

it('ignores corrupted data and keeps the report usable after a quota exception', () => {
  expect(readProgress(memory('{bad json')).status).toBe('damaged')
  expect(readProgress(memory('{"schemaVersion":5}')).status).toBe('damaged')
  expect(readProgress(memory('{"schemaVersion":1,"reports":[null,{"topic":"loops"}]}')).status).toBe('damaged')
  const report = makeReport(createSession('recursion', 'test'))
  const damaged = memory(JSON.stringify({ schemaVersion: 1, reports: [report, { ...report, evidence: [null] }] }))
  const recovered = readProgress(damaged)
  expect(recovered.status).toBe('damaged')
  expect(recovered.data.reports.map(({ runId }) => runId)).toEqual([report.runId])
  const storage = { ...memory(), setItem: () => { throw new Error('Quota exceeded') } }
  expect(saveReport(report, storage)).toBe(false)
  expect(report.topic).toBe('recursion')
  expect(JSON.stringify(report)).not.toMatch(/email|fingerprint|keyStroke/i)
})

it('checks both assessment forms against independent arithmetic and trace expectations', () => {
  const iterations = (initial: number, condition: (i: number) => boolean, step: number) => {
    const values = []
    for (let i = initial; condition(i); i += step) values.push(i)
    return values
  }
  const add = (n: number, base: number, value: number): number => n === base ? value : n + add(n - 1, base, value)
  const loopsA = [iterations(2, (i) => i < 6, 2).join(', '),
    String(iterations(1, (i) => i <= 3, 1).reduce((total, i) => total + i, 3)), String(iterations(4, (i) => i > 4, -1).length)]
  const loopsB = [iterations(3, (i) => i < 9, 3).join(', '),
    String(iterations(2, (i) => i <= 4, 1).reduce((total, i) => total + i, 5)), String(iterations(5, (i) => i > 5, -1).length)]
  const answers = {
    loops: { A: loopsA, B: loopsB },
    recursion: {
      A: ['f(3), f(2), f(1)', String(add(2, 0, 3)), 'f(1)'],
      B: ['f(4), f(3), f(2), f(1)', String(add(2, 0, 2)), 'f(2)'],
    },
  }
  for (const topic of ['loops', 'recursion'] as const) {
    for (const form of ['A', 'B'] as const) {
      const items = assessmentForms[topic][form]
      expect(items.map(({ answers, correct }) => answers[correct])).toEqual(answers[topic][form])
      expect(items.every(({ answers }) => new Set(answers).size === answers.length)).toBe(true)
    }
  }
})

it('defaults the guide preference to unseen for new, legacy and malformed saves', () => {
  expect(guideSeen(memory())).toBe(false)
  expect(guideSeen(memory('{"schemaVersion":1,"sound":true}'))).toBe(false)
  for (const value of ['"yes"', '1', 'null', '{}']) {
    expect(readProgress(memory(`{"schemaVersion":1,"tutorialSeen":${value}}`)).data.tutorialSeen).toBe(false)
  }
  expect(guideSeen(memory('{"schemaVersion":1,"tutorialSeen":true}'))).toBe(true)
})

it('persists guide dismissal without disturbing reports, quests, audio or exposure history', () => {
  const report = makeReport(createSession('loops', 'kept-run'))
  const quest = { version: 1, id: 'quest-1', title: 'Quest', language: 'cpp', fidelity: 'concept-practice', partial: false,
    stages: [{ id: 'stage-1', trialId: 'loops.for.basic', runIds: ['kept-run'],
      spans: [{ startByte: 0, endByte: 4, startLine: 1, endLine: 1 }] }] }
  const storage = memory(JSON.stringify({
    schemaVersion: 1, sound: true, audio: { music: false, effects: true, musicVolume: 0.4, effectsVolume: 0.6 },
    reports: [report], exposed: { loops: ['sig-a'] }, assessmentExposed: { recursion: ['sig-b'] }, quests: [quest],
  }))
  const before = readProgress(storage).data
  expect(before.tutorialSeen).toBe(false)
  expect(before.quests).toHaveLength(1)
  expect(before.reports).toHaveLength(1)
  expect(rememberGuideDismissed(storage)).toBe(true)
  const after = readProgress(storage).data
  expect(after).toEqual({ ...before, tutorialSeen: true })
  expect(guideSeen(storage)).toBe(true)
  // Later writes from other features keep the flag.
  rememberVariant('loops', 'sig-c', storage)
  rememberForm('loops', 'A', storage)
  expect(readProgress(storage).data.tutorialSeen).toBe(true)
  expect(clearProgress(storage)).toBe(true)
  expect(guideSeen(storage)).toBe(false)
})

it('merges guide dismissal with the latest data written by another tab', () => {
  const storage = memory('{"schemaVersion":1}')
  const otherTab = makeReport(createSession('recursion', 'other-tab'))
  expect(saveReport(otherTab, storage)).toBe(true)
  expect(rememberGuideDismissed(storage)).toBe(true)
  expect(saveReport(makeReport(createSession('loops', 'this-tab')), storage)).toBe(true)
  const { data } = readProgress(storage)
  expect(data.tutorialSeen).toBe(true)
  expect(data.reports.map(({ runId }) => runId)).toEqual(['this-tab', 'other-tab'])
  clearProgress(storage)
})

it('remembers dismissal in memory when storage is blocked, and clearing resets it', () => {
  const blocked = {
    getItem: () => { throw new Error('blocked') },
    setItem: () => { throw new Error('blocked') },
    removeItem: () => { throw new Error('blocked') },
  }
  expect(guideSeen(blocked)).toBe(false)
  expect(rememberGuideDismissed(blocked)).toBe(false)
  expect(guideSeen(blocked)).toBe(true)
  expect(guideSeen(memory())).toBe(true)
  expect(clearProgress(blocked)).toBe(false)
  expect(guideSeen(memory())).toBe(false)
})
