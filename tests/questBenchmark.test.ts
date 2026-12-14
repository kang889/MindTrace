import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, it } from 'vitest'
import { Language, Parser } from 'web-tree-sitter'
import { getTrial } from '../src/engine/concepts/registry'
import { matchConcepts } from '../src/quests/match'

type Sample = [label: string, source: string, expected: string[], warning?: string]

it('E71 reports pre-labelled allocation and warning metrics', async () => {
  const samples: Sample[] = JSON.parse(readFileSync('tests/fixtures/questBenchmark.json', 'utf-8'))
  expect(samples.length).toBeGreaterThanOrEqual(30)
  expect(samples.length).toBeLessThanOrEqual(50)
  expect(new Set(samples.map(([, source]) => source)).size).toBe(samples.length)
  await Parser.init()
  const parser = new Parser()
  parser.setLanguage(await Language.load(resolve('node_modules/tree-sitter-cpp/tree-sitter-cpp.wasm')))
  const counts = new Map<string, { tp: number; fp: number; fn: number }>()
  const mismatches: { label: string; missed: string[]; extra: string[]; expectedWarning?: string }[] = []
  let exact = 0
  let rejected = 0
  let warned = 0
  try {
    for (const [label, source, expected, expectedWarning] of samples) {
      expect(expected.every(getTrial), label).toBe(true)
      const tree = parser.parse(source)!
      try {
        expect(tree.rootNode.hasError, label).toBe(false)
        const result = matchConcepts(tree.rootNode, source)
        const actual = result.allocations.map(({ trialId }) => trialId)
        const missed = expected.filter((id) => !actual.includes(id))
        const extra = actual.filter((id) => !expected.includes(id))
        const warningOk = !expectedWarning || result.warnings.some((warning) => warning.includes(expectedWarning))
        if (!missed.length && !extra.length) exact++
        if (!expected.length && !actual.length) rejected++
        if (expectedWarning && warningOk) warned++
        if (extra.length || missed.length || !warningOk) mismatches.push({ label, missed, extra, expectedWarning: warningOk ? undefined : expectedWarning })
        for (const id of new Set([...expected, ...actual])) {
          const score = counts.get(id) ?? { tp: 0, fp: 0, fn: 0 }
          if (extra.includes(id)) score.fp++
          else if (missed.includes(id)) score.fn++
          else score.tp++
          counts.set(id, score)
        }
      } finally { tree.delete() }
    }
  } finally { parser.delete() }
  console.log(JSON.stringify({ samples: samples.length, exact, rejected, negatives: samples.filter((row) => !row[2].length).length,
    warned, expectedWarnings: samples.filter((row) => row[3]).length, perTrial: Object.fromEntries([...counts].sort()), mismatches }))
  expect(mismatches).toEqual([])
})
