import type { Analysis } from './match'

export function analyseSource(source: string, signal?: AbortSignal): Promise<Analysis> {
  if (new TextEncoder().encode(source).length > 2048) return Promise.reject(new Error('Use a C++ snippet of at most 2 KiB.'))
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./parser.worker.ts', import.meta.url), { type: 'module' })
    const id = 1
    const finish = () => { clearTimeout(timer); worker.terminate(); signal?.removeEventListener('abort', cancel) }
    const cancel = () => { finish(); reject(new Error('Analysis cancelled.')) }
    const timer = setTimeout(() => { finish(); reject(new Error('Analysis took too long. Try a smaller snippet.')) }, 2000)
    worker.onmessage = ({ data }) => {
      if (data.id !== id) return
      finish()
      if (data.ok) resolve(data.analysis)
      else reject(new Error(data.error))
    }
    worker.onerror = () => { finish(); reject(new Error('The local parser could not load. Try again or choose a world.')) }
    signal?.addEventListener('abort', cancel, { once: true })
    if (signal?.aborted) { cancel(); return }
    worker.postMessage({ id, language: 'cpp', source })
  })
}
