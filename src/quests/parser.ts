import type { Analysis } from './match'
import { customLimits, validCustomTrace } from './customTrace'
import type { CustomTrace } from './customTrace'

export type QuestAnalysis = Analysis & { exact: { trace: CustomTrace } | { reason: string } }

export function analyseSource(source: string, signal?: AbortSignal): Promise<QuestAnalysis> {
  if (new TextEncoder().encode(source).length > customLimits.bytes) return Promise.reject(new Error('Use a C++ snippet of at most 2 KiB.'))
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' })
    const id = 1
    let analysis: Analysis | undefined
    const finish = () => { clearTimeout(timer); worker.terminate(); signal?.removeEventListener('abort', cancel) }
    const fail = (reason: string) => {
      finish()
      if (analysis) resolve({ ...analysis, exact: { reason } })
      else reject(new Error(reason))
    }
    const cancel = () => { finish(); reject(new Error('Analysis cancelled.')) }
    let timer = setTimeout(() => fail('Analysis took too long. Try a smaller snippet.'), customLimits.milliseconds)
    worker.onmessage = ({ data }) => {
      if (data?.id !== id || signal?.aborted) return
      if (data.stage === 'concepts' && !analysis) {
        analysis = data.analysis as Analysis
        clearTimeout(timer)
        timer = setTimeout(() => fail('Exact play took too long. Try a smaller snippet.'), customLimits.milliseconds)
        return
      }
      if (!data.ok || !analysis) { fail(data.error || 'The local parser could not read this file.'); return }
      finish()
      if (validCustomTrace(data.exact?.trace, source)) resolve({ ...analysis, exact: { trace: data.exact.trace } })
      else resolve({ ...analysis, exact: { reason: typeof data.exact?.reason === 'string' && data.exact.reason.length <= 160
        ? data.exact.reason : 'The exact trace could not be validated.' } })
    }
    worker.onerror = () => fail('The local parser could not load. Try again or choose a world.')
    signal?.addEventListener('abort', cancel, { once: true })
    if (signal?.aborted) { cancel(); return }
    worker.postMessage({ id, language: 'cpp', source })
  })
}
