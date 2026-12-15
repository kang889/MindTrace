import type { Analysis } from './match'
import { customLimits, validCustomTrace } from './customTrace'
import type { CustomTrace } from './customTrace'
import { QuestError, questProblem } from './questProblem'
import type { QuestProblem } from './questProblem'

export type QuestAnalysis = Analysis & { exact: { trace: CustomTrace } | { reason: string; problem: QuestProblem } }

export function analyseSource(source: string, signal?: AbortSignal): Promise<QuestAnalysis> {
  if (new TextEncoder().encode(source).length > customLimits.bytes) return Promise.reject(new QuestError({ code: 'limit', detail: 'Use a C++ snippet of at most 2 KiB' }))
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' })
    const id = 1
    let analysis: Analysis | undefined
    const finish = () => { clearTimeout(timer); worker.terminate(); signal?.removeEventListener('abort', cancel) }
    const fail = (problem: QuestProblem) => {
      finish()
      const error = new QuestError(problem)
      if (analysis) resolve({ ...analysis, exact: { reason: error.message, problem } })
      else reject(error)
    }
    const cancel = () => { finish(); reject(new Error('Analysis cancelled.')) }
    let timer = setTimeout(() => fail({ code: 'limit', detail: 'Analysis took too long' }), customLimits.milliseconds)
    worker.onmessage = ({ data }) => {
      if (data?.id !== id || signal?.aborted) return
      if (data.stage === 'concepts' && !analysis) {
        analysis = data.analysis as Analysis
        clearTimeout(timer)
        timer = setTimeout(() => fail({ code: 'limit', detail: 'Exact play took too long' }), customLimits.milliseconds)
        return
      }
      if (!data.ok || !analysis) { fail(questProblem(data.problem, { code: 'worker', detail: 'The local parser could not read this file' })); return }
      finish()
      if (validCustomTrace(data.exact?.trace, source)) resolve({ ...analysis, exact: { trace: data.exact.trace } })
      else {
        const problem = questProblem(data.exact?.problem, { code: 'worker', detail: 'The exact trace could not be validated' })
        resolve({ ...analysis, exact: { reason: new QuestError(problem).message, problem } })
      }
    }
    worker.onerror = () => fail({ code: 'worker', detail: 'The local parser could not load' })
    signal?.addEventListener('abort', cancel, { once: true })
    if (signal?.aborted) { cancel(); return }
    worker.postMessage({ id, language: 'cpp', source })
  })
}
