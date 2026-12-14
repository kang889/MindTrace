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
  const integerLiteral = (node: Node | null) => node?.type === 'number_literal' && /^(0|[1-9]\d*)$/.test(node.text) ? Number(node.text) : NaN
  const forStep = (node: Node) => {
    const init = field(node, 'initializer')
    const declared = init?.type === 'declaration' ? field(init, 'declarator') : null
    const previous = node.parent?.namedChildren.filter((child) => child.endIndex <= node.startIndex && child.type !== 'comment').at(-1)
    const prior = previous?.type === 'declaration' ? field(previous, 'declarator') : null
    const counter = field(declared, 'declarator') ?? field(init, 'left') ?? field(prior, 'declarator')
    const condition = field(node, 'condition')
    const update = field(node, 'update')
    const target = field(update, 'argument') ?? field(update, 'left')
    const limit = field(condition, 'right')
    if (!Number.isSafeInteger(integerLiteral(limit)) && limit?.type !== 'identifier') return 0
    if (init?.type === 'declaration' && init.namedChildren.filter((child) => child.type === 'init_declarator').length !== 1) return 0
    if (counter?.type !== 'identifier' || field(condition, 'left')?.text !== counter.text || target?.type !== 'identifier'
      || target.text !== counter.text || condition?.type !== 'binary_expression' || !update) return 0
    if (declared ? declared.type !== 'init_declarator' || field(init, 'type')?.text !== 'int' || !field(declared, 'value')
      : prior?.type !== 'init_declarator' || field(previous ?? null, 'type')?.text !== 'int'
      || field(prior, 'declarator')?.text !== counter.text || !field(prior, 'value')
      || init !== null && (init.type !== 'assignment_expression' || operator(init) !== '=' || !Number.isSafeInteger(integerLiteral(field(init, 'right'))))) return 0
    const right = field(update, 'right')
    const op = operator(update)
    const step = update.type === 'update_expression' ? (op === '++' ? 1 : op === '--' ? -1 : 0)
      : update.type === 'assignment_expression' && (op === '+=' || op === '-=') ? integerLiteral(right) * (op === '-=' ? -1 : 1)
      : update.type === 'assignment_expression' && op === '=' && right?.type === 'binary_expression'
        && field(right, 'left')?.text === counter.text && ['+', '-'].includes(operator(right) ?? '')
        ? integerLiteral(field(right, 'right')) * (operator(right) === '-' ? -1 : 1) : 0
    const comparison = operator(condition)
    return Number.isSafeInteger(step) && Math.abs(step) <= 3
      && (step > 0 ? ['<', '<='].includes(comparison ?? '') : ['>', '>='].includes(comparison ?? '')) ? step : 0
  }
  const bodyStatements = (node: Node | null) => node?.type === 'compound_statement'
    ? node.namedChildren.filter((child) => child.type !== 'comment') : node ? [node] : []
  const handled = new Set<number>()
  const modifiesCounter = (body: Node | null, counters: readonly string[]) => body?.descendantsOfType(['assignment_expression', 'update_expression'])
    .some((change) => counters.includes((field(change, 'left') ?? field(change, 'argument'))?.text ?? ''))
  const boundedFor = (node: Node) => {
    const init = field(field(node, 'initializer'), 'declarator')
    const counter = field(init, 'declarator')
    const condition = field(node, 'condition')
    const start = integerLiteral(field(init, 'value'))
    const stop = integerLiteral(field(condition, 'right')) + Number(condition && operator(condition) === '<=')
    return node.type === 'for_statement' && forStep(node) === 1 && counter?.type === 'identifier'
      && Number.isSafeInteger(start) && Number.isSafeInteger(stop) && stop >= start
      ? { counter: counter.text, start, stop } : undefined
  }
  const declaredBefore = (node: Node, name: string) => {
    let child = node
    while (child.parent) {
      const parent = child.parent
      if (parent.type === 'compound_statement' || parent.type === 'translation_unit') {
        const declarations = parent.namedChildren.filter((sibling) => sibling.type === 'declaration' && sibling.endIndex <= child.startIndex).reverse()
        for (const declaration of declarations) {
          for (const entry of declaration.namedChildren) {
            const shape = entry.type === 'init_declarator' ? field(entry, 'declarator') : entry.type === 'identifier' ? entry : null
            if ((field(shape, 'declarator') ?? shape)?.text === name) return { declaration, entry, shape }
          }
        }
      }
      child = parent
    }
  }
  for (const node of all) {
    if (handled.has(node.id)) continue
    if (node.type === 'subscript_expression') {
      const name = field(node, 'argument')
      const index = field(node, 'indices')?.namedChild(0) ?? null
      const array = name?.type === 'identifier' ? declaredBefore(node, name.text) : undefined
      const size = integerLiteral(field(array?.shape ?? null, 'size'))
      const initial = field(array?.entry ?? null, 'value')
      if (!array || array.shape?.type !== 'array_declarator' || field(array.declaration, 'type')?.text !== 'int'
        || size < 3 || size > 5 || !Number.isInteger(size) || initial?.type !== 'initializer_list'
        || initial.namedChildCount !== size || initial.namedChildren.some((value) => !Number.isSafeInteger(integerLiteral(value)))) {
        warnings.push(`Line ${node.startPosition.row + 1}: array type, shape or initialisation needs manual review.`)
        continue
      }
      const assignment = ancestor(node, ['assignment_expression'])
      const writing = field(assignment, 'left')?.id === node.id
      const loop = ancestor(node, loopKinds)
      const init = field(loop, 'initializer')
      const counter = field(init, 'declarator')
      const condition = field(loop, 'condition')
      const value = integerLiteral(index)
      if (Number.isInteger(value) && value >= 0 && value < size) {
        if (!writing || operator(assignment!) === '=') add(writing ? 'arrays.modify' : 'arrays.index', node,
          writing ? 'Practise writing to one fixed array cell.' : 'Practise reading a fixed array cell.')
      } else if (loop?.type === 'for_statement' && forStep(loop) === 1 && integerLiteral(field(counter, 'value')) === 0
        && integerLiteral(field(condition, 'right')) === size && condition && operator(condition) === '<'
        && index?.type === 'identifier' && field(counter, 'declarator')?.text === index.text
        && assignment && operator(assignment) === '+=' && field(assignment, 'right')?.id === node.id
        && field(assignment, 'left')?.type === 'identifier' && field(assignment, 'left')?.text !== index.text
        && bodyStatements(field(loop, 'body')).some((statement) => statement.type === 'expression_statement'
          && statement.namedChild(0)?.id === assignment.id) && bodyStatements(field(loop, 'body')).length === 1) {
        add('arrays.traverse', node, 'A bounded loop adds each element to a running total.')
      } else warnings.push(`Line ${node.startPosition.row + 1}: the array index or operation needs manual review.`)
      continue
    }
    if (node.type.startsWith('preproc_')) { warnings.push(`Line ${node.startPosition.row + 1}: preprocessing needs manual review.`); continue }
    if (['break_statement', 'continue_statement', 'for_range_loop', 'lambda_expression'].includes(node.type)) {
      warnings.push(`Line ${node.startPosition.row + 1}: this construct has no matching trial.`)
    }
    if (!loopKinds.includes(node.type)) continue
    if (ancestor(node, loopKinds)) { warnings.push(`Line ${node.startPosition.row + 1}: nested loops are outside these trials.`); continue }
    const body = field(node, 'body')
    const controlKinds = ['break_statement', 'continue_statement']
    const descendants = body?.descendantsOfType([...loopKinds, ...controlKinds]) ?? []
    const distinct = descendants.filter((child) => child.id !== body?.id)
    const owned = body && [...loopKinds, ...controlKinds].includes(body.type) ? [body, ...distinct] : descendants
    if (owned.length) {
      const outer = boundedFor(node)
      const [inside] = bodyStatements(body)
      const inner = inside?.type === 'for_statement' ? boundedFor(inside) : undefined
      if (owned.length === 1 && outer && inner && owned[0].id === inside.id && bodyStatements(body).length === 1
        && outer.counter !== inner.counter && outer.stop - outer.start >= 2 && outer.stop - outer.start <= 3
        && inner.stop - inner.start <= 3 && !field(inside, 'body')?.descendantsOfType(['call_expression', 'if_statement']).length
        && !modifiesCounter(field(inside, 'body'), [outer.counter, inner.counter])) {
        add('loops.nested', node, 'Trace the outer counter and a fresh inner loop on each pass.')
        handled.add(inside.id)
        continue
      }
      const branch = bodyStatements(body).find((child) => child.type === 'if_statement')
      const predicate = field(field(branch ?? null, 'condition'), 'value')
      const [consequence] = bodyStatements(field(branch ?? null, 'consequence'))
      if (owned.length === 1 && outer && outer.stop - outer.start >= 3 && outer.stop - outer.start <= 5
        && branch && !field(branch, 'alternative') && bodyStatements(field(branch, 'consequence')).length === 1 && consequence?.id === owned[0].id
        && controlKinds.includes(consequence.type) && predicate?.type === 'binary_expression' && operator(predicate) === '=='
        && field(predicate, 'left')?.text === outer.counter && Number.isSafeInteger(integerLiteral(field(predicate, 'right')))
        && !body?.descendantsOfType('call_expression').length && !modifiesCounter(body, [outer.counter])) {
        add('loops.control', node, 'Follow a conditional break or continue owned by this bounded for loop.')
        handled.add(consequence.id)
        continue
      }
      warnings.push(`Line ${node.startPosition.row + 1}: nested loops and early control need manual review.`)
      continue
    }
    const condition = field(node, 'condition')
    if (node.type === 'while_statement' || node.type === 'do_statement') {
      if (condition) add(node.type === 'while_statement' ? 'loops.while' : 'loops.do_while', node, 'Practise when the condition is checked. Body operations may differ from the game.')
      continue
    }
    if (node.type !== 'for_statement') continue
    const step = forStep(node)
    if (step) add(step === 1 ? 'loops.for.basic' : 'loops.for.advanced', node,
      'The same counter is initialised, compared and updated with a consistent constant step.')
    else warnings.push(`Line ${node.startPosition.row + 1}: this for-loop form needs manual review.`)
  }
  const functions = all.filter((node) => node.type === 'function_definition' && node.parent?.type === 'translation_unit')
  const fnName = (fn: Node) => field(field(fn, 'declarator'), 'declarator')?.text
  const simpleCall = (name: string) => {
    const definitions = functions.filter((fn) => fnName(fn) === name)
    if (definitions.length !== 1 || root.namedChildren.some((node) => node.type === 'declaration'
      && node.descendantsOfType('function_declarator').some((decl) => field(decl, 'declarator')?.text === name))) return false
    const [fn] = definitions
    const parameters = field(field(fn, 'declarator'), 'parameters')
    const parameter = parameters?.namedChild(0) ?? null
    const shape = field(parameter, 'declarator')
    const argument = shape?.type === 'reference_declarator' ? shape.namedChild(0) : shape
    const body = field(fn, 'body')
    const assignment = body?.namedChild(0)?.namedChild(0)
    const returned = body?.namedChild(1)
    return parameters?.namedChildCount === 1 && field(parameter, 'type')?.text === 'int' && argument?.type === 'identifier'
      && assignment?.type === 'assignment_expression' && operator(assignment) === '=' && field(assignment, 'left')?.text === argument.text
      && Number.isSafeInteger(integerLiteral(field(assignment, 'right')))
      && (field(fn, 'type')?.text === 'void' && body?.namedChildCount === 1
        || field(fn, 'type')?.text === 'int' && body?.namedChildCount === 2
          && returned?.type === 'return_statement' && returned.namedChild(0)?.text === argument.text)
  }
  for (const fn of functions) {
    const body = field(fn, 'body')
    if (!body) continue
    // shortcut: direct statements over live local ints only, extend after reviewing scope and lifetime semantics.
    const locals = new Set<string>()
    const pointers = new Map<string, string>()
    const references = new Set<string>()
    const op = (node: Node | null, token: string) => node?.type === 'pointer_expression' && node.children.some((child) => child.type === token)
    const operand = (node: Node | null) => field(node, 'argument')?.text ?? ''
    const parserWarning = (node: Node) => warnings.push(`Line ${node.startPosition.row + 1}: this memory operation needs manual review.`)
    const read = (node: Node | null) => {
      if (!node || !op(node, '*')) return false
      if (pointers.has(operand(node))) add('memory.address', node, 'Follow the address to read the live integer.')
      else parserWarning(node)
      return true
    }
    for (const statement of body.namedChildren) {
      if (statement.type === 'declaration') {
        for (const entry of statement.namedChildren) {
          const shape = field(entry, 'declarator')
          const value = field(entry, 'value')
          if (entry.type !== 'init_declarator') {
            if (entry.type === 'pointer_declarator' || entry.type === 'reference_declarator') parserWarning(entry)
            continue
          }
          if (shape?.type === 'pointer_declarator' || shape?.type === 'reference_declarator') {
            const name = shape.type === 'pointer_declarator' ? field(shape, 'declarator') : shape.namedChild(0)
            if (field(statement, 'type')?.text !== 'int' || name?.type !== 'identifier') { parserWarning(entry); continue }
            if (shape.type === 'reference_declarator' && value?.type === 'identifier' && locals.has(value.text)) {
              references.add(name.text)
              add('memory.reference', entry, 'A reference binds to a live local int.')
            } else if (shape.type === 'pointer_declarator' && op(value, '&') && locals.has(operand(value))) {
              pointers.set(name.text, operand(value))
              add('memory.address', entry, 'Store the address of a live local int.')
            } else if (shape.type === 'pointer_declarator' && value?.type === 'identifier' && pointers.has(value.text)) {
              pointers.set(name.text, pointers.get(value.text)!)
              add('memory.alias', entry, 'Copy the address held by a local pointer.')
            } else parserWarning(entry)
          } else if (shape?.type === 'identifier' && field(statement, 'type')?.text === 'int' && value) {
            if (Number.isSafeInteger(integerLiteral(value)) || value.type === 'identifier' && locals.has(value.text)) locals.add(shape.text)
            else read(value)
          }
        }
        continue
      }
      const expr = statement.type === 'expression_statement' ? statement.namedChild(0) : null
      if (expr?.type === 'assignment_expression') {
        const left = field(expr, 'left')
        const right = field(expr, 'right')
        const name = left?.text ?? ''
        if (left?.type === 'identifier' && pointers.has(name)) {
          if (operator(expr) === '=' && op(right, '&') && locals.has(operand(right))) {
            pointers.set(name, operand(right))
            add('memory.alias', expr, 'Reassign one pointer to a different live cell.')
          } else if (operator(expr) === '=' && right?.type === 'identifier' && pointers.has(right.text)) {
            pointers.set(name, pointers.get(right.text)!)
            add('memory.alias', expr, 'Copy the address without copying the cell value.')
          } else { pointers.delete(name); parserWarning(expr) }
        } else if (op(left, '*')) {
          const pointer = operand(left)
          if (left && pointers.has(pointer) && ['=', '+=', '-='].includes(operator(expr) ?? '') && Number.isSafeInteger(integerLiteral(right))) {
            const aliases = [...pointers.values()].filter((target) => target === pointers.get(pointer)).length
            add(aliases > 1 ? 'memory.alias' : 'memory.address', expr, 'A dereference writes to the bound cell.')
          } else parserWarning(expr)
        } else if (left?.type === 'identifier' && references.has(name)) {
          if (operator(expr) === '=' && (Number.isSafeInteger(integerLiteral(right)) || right?.type === 'identifier' && locals.has(right.text))) {
            add('memory.reference', expr, 'Assignment through a reference changes its original cell.')
          } else parserWarning(expr)
        } else read(right)
      } else if (expr?.type === 'call_expression') {
        const callee = field(expr, 'function')
        const args = field(expr, 'arguments')
        const arg = args?.namedChild(0)
        const shadow = callee && declaredBefore(expr, callee.text)
        if (callee?.type === 'identifier' && !shadow && args?.namedChildCount === 1
          && arg?.type === 'identifier' && locals.has(arg.text) && simpleCall(callee.text)) {
          add('memory.reference', expr, 'Compare the local parameter with the caller’s integer.')
        } else if (statement.descendantsOfType('identifier').some((id) => pointers.has(id.text) || references.has(id.text))) {
          pointers.clear()
          references.clear()
          parserWarning(statement)
        }
      } else if (statement.type !== 'comment' && (statement.descendantsOfType(['pointer_expression', 'pointer_declarator', 'reference_declarator']).length
        || statement.descendantsOfType('identifier').some((id) => pointers.has(id.text) || references.has(id.text)))) {
        pointers.clear()
        references.clear()
        parserWarning(statement)
      }
    }
  }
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
    const consequence = base && field(base, 'consequence')
    const baseReturn = consequence?.type === 'compound_statement' && consequence.namedChildCount === 1
      ? consequence.namedChild(0) : consequence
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
      } else if (parameterNames.length === 1 && body.namedChildCount === 2 && body.namedChild(0)?.id === base.id
        && !field(base, 'alternative') && operator(baseCondition) === '<=' && field(baseCondition, 'right')?.text === '1'
        && (baseReturn.namedChild(0)?.text === parameterNames[0] || Number.isSafeInteger(integerLiteral(baseReturn.namedChild(0))))
        && result?.type === 'binary_expression' && operator(result) === '+'
        && calls.every((call) => call.parent?.id === result.id)
        && calls.map((call) => field(field(call, 'arguments')?.namedChild(0) ?? null, 'right')?.text).sort().join(',') === '1,2') {
        add('recursion.branching', fn, 'Two pure recursive results are added. The trial uses separate, sequenced calls.')
        warnings.push('C++ does not guarantee which addition operand runs first. The trial does not simulate that order.')
      } else warnings.push(`Line ${fn.startPosition.row + 1}: these calls have no supported sequence of child results.`)
    } else if (calls.length === 1) {
      const call = calls[0]
      if (ancestor(call, ['if_statement', 'conditional_expression', 'lambda_expression'])) {
        warnings.push(`Line ${call.startPosition.row + 1}: conditional recursive calls need manual review.`); continue
      }
      const accumulator = field(call, 'arguments')?.namedChild(1) ?? null
      if (call.parent?.type === 'return_statement' && parameters.namedChildCount === 2
        && accumulator?.type === 'binary_expression' && ['+', '*'].includes(operator(accumulator) ?? '')
        && [field(accumulator, 'left')?.text, field(accumulator, 'right')?.text].sort().join(',')
          === [...parameterNames].sort().join(',')) {
        add('recursion.tail', fn, 'A recursive call receives updated arguments and its result is returned directly.')
      } else if (call.parent?.type === 'binary_expression' && call.parent.parent?.type === 'return_statement'
        && ['+', '*'].includes(operator(call.parent) ?? '') && parameters.namedChildCount === 1) {
        const operand = field(call.parent, 'left')?.id === call.id ? field(call.parent, 'right') : field(call.parent, 'left')
        if (operand?.type !== 'identifier' && operand?.type !== 'number_literal') {
          warnings.push(`Line ${fn.startPosition.row + 1}: this recursive return has no matching trial.`)
          continue
        }
        if (operand.type === 'identifier'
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
