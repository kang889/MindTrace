import { Parser, Language } from 'web-tree-sitter'
import runtimeUrl from 'web-tree-sitter/web-tree-sitter.wasm?url'
import grammarUrl from 'tree-sitter-cpp/tree-sitter-cpp.wasm?url'
import { matchConcepts } from './match'
import { executeCustomSource } from './customExecute'
import { customLimits, validCustomTrace } from './customTrace'
import { QuestError } from './questProblem'

self.onmessage = async ({ data }: MessageEvent<{ id: number; source: string; language: string }>) => {
  let parser: Parser | undefined
  try {
    if (data.language !== 'cpp' || typeof data.source !== 'string' || new TextEncoder().encode(data.source).length > customLimits.bytes
      || Array.from(data.source).some((character) => character.charCodeAt(0) < 32 && !['\t', '\n', '\r'].includes(character))) throw new QuestError({ code: 'limit', detail: 'Use a UTF-8 C++ snippet of at most 2 KiB' })
    await Parser.init({ locateFile: () => runtimeUrl })
    const language = await Language.load(grammarUrl)
    parser = new Parser()
    parser.setLanguage(language)
    const tree = parser.parse(data.source)
    if (!tree) throw new QuestError({ code: 'syntax', detail: 'Check the C++ syntax and try again' })
    try {
      const stack = [{ node: tree.rootNode, depth: 0 }]
      let count = 0
      while (stack.length) {
        const { node, depth } = stack.pop()!
        if (++count > customLimits.nodes || depth > customLimits.syntaxDepth) throw new QuestError({ code: 'limit', detail: 'This code is too complex', line: node.startPosition.row + 1 })
        if (node.isMissing || node.type === 'ERROR') throw new QuestError({ code: 'syntax', detail: 'Check the C++ syntax and try again', line: node.startPosition.row + 1 })
        for (const child of node.children.reverse()) stack.push({ node: child, depth: depth + 1 })
      }
      const analysis = matchConcepts(tree.rootNode, data.source)
      self.postMessage({ id: data.id, stage: 'concepts', analysis })
      try {
        const trace = executeCustomSource(tree.rootNode)
        if (!validCustomTrace(trace, data.source)) throw new QuestError({ code: 'limit', detail: 'This trace exceeds the exact-play limits' })
        self.postMessage({ id: data.id, ok: true, exact: { trace } })
      } catch (error) {
        self.postMessage({ id: data.id, ok: true, exact: { problem: error instanceof QuestError
          ? error.problem : { code: 'worker', detail: 'The exact engine is unavailable' } } })
      }
    } finally { tree.delete() }
  } catch (error) {
    self.postMessage({ id: data.id, ok: false, problem: error instanceof QuestError
      ? error.problem : { code: 'worker', detail: 'The local parser could not start' } })
  } finally { parser?.delete() }
}
