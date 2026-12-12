import type { Node } from 'web-tree-sitter'
import type { SourceSpan } from '../engine/types'

export type Allocation = { trialId: string; spans: SourceSpan[]; reason: string }
export type Analysis = { language: 'cpp'; allocations: Allocation[]; warnings: string[] }

export function matchConcepts(root: Node, source: string): Analysis {
  const allocations: Allocation[] = []
  const warnings: string[] = []
  const all: Node[] = []
  const walk = (node: Node) => { all.push(node); node.namedChildren.forEach(walk) }
  walk(root)
  const span = (node: Node): SourceSpan => ({
    startByte: new TextEncoder().encode(source.slice(0, node.startIndex)).length,
    endByte: new TextEncoder().encode(source.slice(0, node.endIndex)).length,
    startLine: node.startPosition.row + 1, endLine: node.endPosition.row + 1,
  })
  const add = (trialId: string, node: Node, reason: string) => {
    const existing = allocations.find((entry) => entry.trialId === trialId)
    if (existing) existing.spans.push(span(node))
    else allocations.push({ trialId, spans: [span(node)], reason })
  }
  const field = (node: Node | null, name: string) => node?.childForFieldName(name) ?? null
  const operator = (node: Node) => field(node, 'operator')?.text
  const ancestor = (node: Node, kinds: string[]) => {
    let parent = node.parent
    while (parent) { if (kinds.includes(parent.type)) return parent; parent = parent.parent }
    return null
  }
  const loopKinds = ['for_statement', 'while_statement', 'do_statement', 'for_range_loop']
  for (const node of all) {
    if (node.type.startsWith('preproc_')) { warnings.push(`Line ${node.startPosition.row + 1}: preprocessing needs manual review.`); continue }
    if (['break_statement', 'continue_statement', 'for_range_loop', 'pointer_declarator', 'lambda_expression'].includes(node.type)) {
      warnings.push(`Line ${node.startPosition.row + 1}: this construct has no matching trial.`)
    }
    if (!loopKinds.includes(node.type)) continue
    if (ancestor(node, loopKinds)) { warnings.push(`Line ${node.startPosition.row + 1}: nested loops are outside these trials.`); continue }
    const condition = field(node, 'condition')
    if (node.type === 'while_statement' || node.type === 'do_statement') {
      if (condition) add(node.type === 'while_statement' ? 'loops.while' : 'loops.do_while', node, 'Practise when the condition is checked. Body operations may differ from the game.')
      continue
    }
    if (node.type !== 'for_statement') continue
    const init = field(node, 'initializer')
    const update = field(node, 'update')
    const counter = init?.descendantsOfType('init_declarator')[0]?.childForFieldName('declarator')
    let step = 0
    if (update?.type === 'update_expression') step = update.children.some((child) => child.type === '++') ? 1 : -1
    if (update?.type === 'assignment_expression') {
      const value = field(update, 'right')
      if (value?.type === 'number_literal' && ['+=', '-='].includes(operator(update) ?? '')) step = Number(value.text) * (operator(update) === '-=' ? -1 : 1)
    }
    const consistent = counter?.type === 'identifier' && field(condition!, 'left')?.text === counter.text
      && (field(update!, 'argument') ?? field(update!, 'left'))?.text === counter.text
    const comparison = condition && operator(condition)
    if (consistent && Number.isSafeInteger(step) && step !== 0 &&
      (step > 0 ? ['<', '<='].includes(comparison ?? '') : ['>', '>='].includes(comparison ?? '')) && step !== -1) {
      add(step === 1 ? 'loops.for.basic' : 'loops.for.advanced', node, 'The same counter is initialised, compared and updated with a consistent constant step.')
    } else warnings.push(`Line ${node.startPosition.row + 1}: this for-loop form needs manual review.`)
  }
  const functions = all.filter((node) => node.type === 'function_definition' && node.parent?.type === 'translation_unit')
  for (const fn of functions) {
    const declarator = field(fn, 'declarator')
    const name = declarator && field(declarator, 'declarator')
    const parameters = declarator && field(declarator, 'parameters')
    const body = field(fn, 'body')
    if (!name || name.type !== 'identifier' || !body || !parameters) continue
    const calls = body.descendantsOfType('call_expression').filter((call) => field(call, 'function')?.text === name.text
      && ancestor(call, ['function_definition'])?.id === fn.id)
    if (!calls.length) continue
    const ambiguous = functions.filter((other) => field(field(other, 'declarator')!, 'declarator')?.text === name.text).length !== 1
      || body.descendantsOfType(['declaration', 'lambda_expression']).some((node) => node.type === 'lambda_expression'
        || field(field(node, 'declarator'), 'declarator')?.text === name.text || field(node, 'declarator')?.text === name.text)
      || calls.some((call) => field(call, 'function')?.type !== 'identifier'
        || field(call, 'arguments')?.namedChildCount !== parameters.namedChildCount)
    const base = body.descendantsOfType('if_statement')[0]
    const parameterNames = parameters.namedChildren.map((parameter) => field(parameter, 'declarator')?.text)
    const baseCondition = base && field(field(base, 'condition'), 'value')
    const baseReturn = base && field(base, 'consequence')
    const stepArgument = calls.every((call) => {
      const argument = field(call, 'arguments')?.namedChild(0)
      return argument?.type === 'binary_expression' && operator(argument) === '-'
        && field(argument, 'left')?.text === parameterNames[0]
        && field(argument, 'right')?.type === 'number_literal' && Number(field(argument, 'right')?.text) > 0
    })
    const declarations = root.namedChildren.filter((node) => node.type === 'declaration')
    const shadowed = parameterNames.includes(name.text) || declarations.some((node) =>
      node.descendantsOfType('function_declarator').some((decl) => field(decl, 'declarator')?.text === name.text))
    if (ambiguous || shadowed || !stepArgument || !baseCondition || baseCondition.type !== 'binary_expression'
      || !['==', '<='].includes(operator(baseCondition) ?? '') || field(baseCondition, 'left')?.text !== parameterNames[0]
      || baseReturn?.type !== 'return_statement' || baseReturn.descendantsOfType('call_expression').length
      || calls.some((call) => ancestor(call, loopKinds))) {
      warnings.push(`Line ${fn.startPosition.row + 1}: recursive calls are ambiguous or use an unsupported structure.`); continue
    }
    if (calls.length === 2) {
      const stored = calls.map((call) => call.parent?.type === 'init_declarator' ? call.parent : null)
      const statements = stored.map((node) => node?.parent)
      const returns = body.namedChildren.filter((node) => node.type === 'return_statement')
      const result = returns.at(-1)?.namedChild(0)
      if (stored.every(Boolean) && statements.every((node) => node?.parent?.id === body.id)
        && statements[0]!.endIndex <= statements[1]!.startIndex && result?.type === 'binary_expression' && operator(result) === '+'
        && field(result, 'left')?.text === field(stored[0]!, 'declarator')?.text
        && field(result, 'right')?.text === field(stored[1]!, 'declarator')?.text) {
        add('recursion.branching', fn, 'Two separate statements store recursive results, then combine both results.')
      } else warnings.push(`Line ${fn.startPosition.row + 1}: these calls have no supported sequence of child results.`)
    } else if (calls.length === 1) {
      const call = calls[0]
      if (ancestor(call, ['if_statement', 'conditional_expression', 'lambda_expression'])) {
        warnings.push(`Line ${call.startPosition.row + 1}: conditional recursive calls need manual review.`); continue
      }
      if (call.parent?.type === 'return_statement' && parameters.namedChildCount === 2
        && field(call, 'arguments')?.namedChildren[1]?.type === 'binary_expression'
        && operator(field(call, 'arguments')!.namedChildren[1]) === '+'
        && field(field(call, 'arguments')!.namedChildren[1], 'left')?.text === parameterNames[1]
        && field(field(call, 'arguments')!.namedChildren[1], 'right')?.text === parameterNames[0]) {
        add('recursion.tail', fn, 'A recursive call receives updated arguments and its result is returned directly.')
      } else if (call.parent?.type === 'binary_expression' && call.parent.parent?.type === 'return_statement'
        && ['+', '*'].includes(operator(call.parent) ?? '') && parameters.namedChildCount === 1) {
        const operand = field(call.parent, 'left')?.id === call.id ? field(call.parent, 'right') : field(call.parent, 'left')
        if (operand?.type === 'identifier'
          && body.descendantsOfType('init_declarator').filter((node) => field(node, 'declarator')?.text === operand.text).length === 1
          && body.descendantsOfType('assignment_expression').some((node) => field(node, 'left')?.text === operand.text && ancestor(node, loopKinds))) {
          warnings.push('The recursive return depends on a value calculated by the loop. Practise these concepts separately.')
        }
        add(operator(call.parent) === '*' || operator(baseCondition) !== '==' || field(baseCondition, 'right')?.text !== '0' ? 'recursion.linear.advanced' : 'recursion.basic', fn,
          'A function calls itself and combines the returned value with a local value.')
      } else warnings.push(`Line ${fn.startPosition.row + 1}: this recursive return has no matching trial.`)
    } else warnings.push(`Line ${fn.startPosition.row + 1}: this recursive structure has no matching trial.`)
  }
  allocations.sort((a, b) => a.spans[0].startByte - b.spans[0].startByte || a.trialId.localeCompare(b.trialId))
  if (allocations.length > 1) warnings.push('These concepts are practised separately. The game does not simulate their combined behaviour.')
  return { language: 'cpp', allocations, warnings: [...new Set(warnings)] }
}
