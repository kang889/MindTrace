import { Parser, Language } from 'web-tree-sitter'
import runtimeUrl from 'web-tree-sitter/web-tree-sitter.wasm?url'
import grammarUrl from 'tree-sitter-cpp/tree-sitter-cpp.wasm?url'
import { matchConcepts } from './match'
import { executeCustomSource } from './customExecute'
import { customLimits, validCustomTrace } from './customTrace'

self.onmessage = async ({ data }: MessageEvent<{ id: number; source: string; language: string }>) => {
  let parser: Parser | undefined
  try {
    if (data.language !== 'cpp' || typeof data.source !== 'string' || new TextEncoder().encode(data.source).length > customLimits.bytes
      || Array.from(data.source).some((character) => character.charCodeAt(0) < 32 && !['\t', '\n', '\r'].includes(character))) throw new Error('Use a UTF-8 C++ snippet of at most 2 KiB.')
    await Parser.init({ locateFile: () => runtimeUrl })
    const language = await Language.load(grammarUrl)
    parser = new Parser()
    parser.setLanguage(language)
    const tree = parser.parse(data.source)
    if (!tree) throw new Error('The code could not be parsed.')
    try {
      const stack = [{ node: tree.rootNode, depth: 0 }]
      let count = 0
      while (stack.length) {
        const { node, depth } = stack.pop()!
        if (++count > customLimits.nodes || depth > customLimits.syntaxDepth) throw new Error('This code is too complex. Try a smaller snippet.')
        if (node.isMissing || node.type === 'ERROR') throw new Error('Check the C++ syntax and try again.')
        stack.push(...node.children.map((node) => ({ node, depth: depth + 1 })))
      }
      const analysis = matchConcepts(tree.rootNode, data.source)
      self.postMessage({ id: data.id, stage: 'concepts', analysis })
      try {
        const trace = executeCustomSource(tree.rootNode)
        if (!validCustomTrace(trace, data.source)) throw new Error('This trace exceeds the exact-play limits.')
        self.postMessage({ id: data.id, ok: true, exact: { trace } })
      } catch (error) {
        self.postMessage({ id: data.id, ok: true, exact: {
          reason: error instanceof Error ? error.message : 'The exact engine is unavailable.',
        } })
      }
    } finally { tree.delete() }
  } catch (error) {
    self.postMessage({ id: data.id, ok: false, error: error instanceof Error ? error.message : 'The local parser could not start.' })
  } finally { parser?.delete() }
}
