import { expect, it } from 'vitest'
import { assessmentForms } from '../src/content/assessmentForms'
import { createSession, makeReport } from '../src/session/controller'
import { clearProgress, progressKey, readProgress, rememberForm, rememberVariant, saveReport } from '../src/storage/progress'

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
