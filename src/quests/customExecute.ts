import type { Node } from 'web-tree-sitter'
import { lowerCustomSource } from './customSyntax'
import type { Binding, CustomProgram, Expr, Place, Stmt } from './customSyntax'
import { customLimits, isInt } from './customTrace'
import { QuestError } from './questProblem'
import type { QuestProblem } from './questProblem'
import type { CustomTrace, SourceSpan, Snapshot, Transition, ValueView } from './customTrace'

type Cell = { id: number; name: string; live: boolean; initializing?: boolean; recursiveValue?: boolean; value?: number | Cell | Cell[] }
type RuntimeFrame = { id: number; name: string; locals: Map<number, Cell>; scopes: Binding[][] }
type Detail = Omit<Transition, 'before' | 'after' | 'span' | 'assessable'>
type Value = number | Cell
type Return = { value: number; span: SourceSpan; usesChild: boolean }

export function executeCustomSource(root: Node): CustomTrace {
  return execute(lowerCustomSource(root))
}

function execute(program: CustomProgram): CustomTrace {
  const steps: Transition[] = []
  const frames: RuntimeFrame[] = []
  let operations = 0
  let slots = 0
  let cellId = 0
  let frameId = 0
  let final: Snapshot = []
  const deadline = performance.now() + customLimits.milliseconds
  function fail(at: SourceSpan, reason: string, code: QuestProblem['code'] = 'undefined'): never {
    throw new QuestError({ code, detail: reason, line: at.line })
  }
  function tick(at: SourceSpan) {
    if (++operations > customLimits.operations || performance.now() > deadline) fail(at, 'Exact play exceeded the operation limit', 'limit')
  }
  function integer(value: Value, at: SourceSpan): number {
    if (!isInt(value)) fail(at, 'Signed int overflow or unsupported integer result')
    return value === 0 ? 0 : value
  }
  function read(cell: Cell, at: SourceSpan): Value {
    if (!cell.live) fail(at, 'This address refers to an object whose lifetime has ended')
    const value = cell.value
    if (value === undefined || Array.isArray(value)) fail(at, 'This operation reads an uninitialised or non-scalar value')
    if (typeof value !== 'number' && !value.live) fail(at, 'This pointer refers to an object whose lifetime has ended')
    return value
  }
  function snapshot(): Snapshot {
    return frames.map((frame) => ({
      id: frame.id, name: frame.name,
      slots: [...frame.locals.values()].map((cell) => {
        let value: ValueView = null
        if (Array.isArray(cell.value)) value = cell.value.map((item) => typeof item.value === 'number' ? item.value : null)
        else if (typeof cell.value === 'number') value = cell.value
        else if (cell.value) value = { address: cell.value.id, name: cell.value.name, alive: cell.value.live }
        return { id: cell.id, name: cell.name, value }
      }),
    }))
  }
  function record(at: SourceSpan, before: Snapshot, detail: Detail) {
    if (steps.length >= customLimits.steps) fail(at, 'Exact play exceeded the transition limit', 'limit')
    steps.push({ ...detail, span: at, before, after: snapshot() })
  }
  function newFrame(name: string, at: SourceSpan): RuntimeFrame {
    if (frames.length >= customLimits.frames) fail(at, 'Exact play exceeded the call depth limit', 'limit')
    const frame: RuntimeFrame = { id: ++frameId, name, locals: new Map(), scopes: [[]] }
    frames.push(frame)
    return frame
  }
  const active = () => frames.at(-1)!
  function allocate(name: string, at: SourceSpan): Cell {
    if (++slots > customLimits.slots) fail(at, 'Exact play exceeded the live object limit', 'limit')
    return { id: ++cellId, name, live: true }
  }
  function declare(binding: Binding, at: SourceSpan): Cell {
    const cell = allocate(binding.name, at)
    active().locals.set(binding.id, cell)
    active().scopes.at(-1)!.push(binding)
    if (binding.size !== undefined) {
      cell.value = Array.from({ length: binding.size }, (_, i) => allocate(binding.name + '[' + i + ']', at))
    }
    return cell
  }
  function local(binding: Binding, at: SourceSpan) {
    return active().locals.get(binding.id) ?? fail(at, 'This local object is outside its lifetime')
  }
  function endScope(frame: RuntimeFrame, scope: Binding[]) {
    for (const binding of scope) {
      const cell = frame.locals.get(binding.id)!
      cell.live = false
      slots--
      if (Array.isArray(cell.value)) {
        for (const member of cell.value) member.live = false
        slots -= cell.value.length
      }
      frame.locals.delete(binding.id)
    }
  }
  function inScope(at: SourceSpan, run: () => Return | undefined) {
    const frame = active()
    const scope: Binding[] = []
    frame.scopes.push(scope)
    const result = run()
    const before = scope.length ? snapshot() : undefined
    endScope(frame, scope)
    frame.scopes.pop()
    if (before) record(at, before, { station: 'update', op: 'scope', label: 'Leave the local scope' })
    return result
  }
  function pointed(value: Value, at: SourceSpan): Cell {
    if (typeof value === 'number' || !value.live) fail(at, 'An address must identify an object that is still alive')
    return value
  }
  function place(target: Place, reading = false): Cell {
    tick(target.span)
    if (target.kind === 'deref') return pointed(read(local(target.pointer.binding, target.span), target.span), target.span)
    if (target.kind === 'index') {
      const index = integer(evaluate(target.index), target.index.span)
      const array = local(target.binding, target.span)
      if (array.initializing) fail(target.span, 'An array initializer cannot access its own array in exact play', 'unsupported')
      const values = array.value
      if (!Array.isArray(values) || index < 0 || index >= values.length) fail(target.span, 'Array index outside the declared bounds')
      const cell = values[index]
      if (reading && target.index.kind === 'number') {
        // Only distinguish the index from the contents when their numeric values differ.
        const value = cell.value
        const distinguishable = typeof value === 'number' && value !== index
        record(target.span, snapshot(), { station: 'array', op: 'read',
          label: 'What value is stored in ' + cell.name + '?',
          answer: distinguishable ? value : undefined, wrong: distinguishable ? index : undefined,
          observed: distinguishable ? 'array-value' : undefined })
      } else {
        record(target.span, snapshot(), {
          station: 'array', op: 'index', label: 'Which index of ' + target.binding.name + ' is accessed?',
          answer: index, wrong: index + 1, observed: 'array-index',
        })
      }
      return cell
    }
    const cell = local(target.binding, target.span)
    if (cell.initializing) fail(target.span, 'This initializer uses an uninitialised object')
    return target.binding.kind === 'reference' ? pointed(read(cell, target.span), target.span) : cell
  }
  function checkedArithmetic(operator: string, a: number, b: number, at: SourceSpan) {
    if ((operator === '/' || operator === '%') && (b === 0 || a === -2147483648 && b === -1)) {
      fail(at, b === 0 ? 'Division or remainder by zero' : 'Signed division overflow')
    }
    switch (operator) {
      case '+': return integer(a + b, at)
      case '-': return integer(a - b, at)
      case '*': return integer(a * b, at)
      case '/': return integer(Math.trunc(a / b), at)
      case '%': return integer(a % b, at)
      case '<': return Number(a < b)
      case '<=': return Number(a <= b)
      case '>': return Number(a > b)
      case '>=': return Number(a >= b)
      case '==': return Number(a === b)
      case '!=': return Number(a !== b)
      default: return fail(at, 'Unsupported integer operation')
    }
  }
  function evaluate(expr: Expr): Value {
    tick(expr.span)
    switch (expr.kind) {
      case 'number': return expr.value
      case 'address': return place(expr.target)
      case 'var': return read(place(expr), expr.span)
      case 'index': return read(place(expr, true), expr.span)
      case 'deref': {
        const target = place(expr)
        const value = integer(read(target, expr.span), expr.span)
        record(expr.span, snapshot(), {
          station: 'memory', op: 'dereference', label: 'What value does ' + expr.pointer.binding.name + ' point to?',
          answer: value, observed: 'dereference',
          wrong: [...active().locals.values()].find((cell) =>
            cell !== target && typeof cell.value === 'number' && cell.value !== value)?.value as number | undefined,
        })
        return value
      }
      case 'unary': {
        const value = integer(evaluate(expr.value), expr.span)
        if (expr.op === '!') return Number(!value)
        return expr.op === '-' ? integer(-value, expr.span) : value
      }
      case 'binary': {
        const left = integer(evaluate(expr.left), expr.span)
        if (expr.op === '&&') return left ? Number(evaluate(expr.right) !== 0) : 0
        if (expr.op === '||') return left ? 1 : Number(evaluate(expr.right) !== 0)
        return checkedArithmetic(expr.op, left, integer(evaluate(expr.right), expr.span), expr.span)
      }
      case 'call': {
        const fn = program.functions.get(expr.name)!
        const values = expr.args.map((arg, i) => fn.parameters[i].kind === 'reference'
          && (arg.kind === 'var' || arg.kind === 'deref') ? place(arg) : evaluate(arg))
        return call(expr.name, expr.span, values)
      }
    }
  }
  function fromRecursiveResult(expr: Expr): boolean {
    switch (expr.kind) {
      case 'call': return expr.name === active().name
      case 'var': return expr.binding.kind === 'int' && Boolean(local(expr.binding, expr.span).recursiveValue)
      case 'unary': return expr.op !== '!' && fromRecursiveResult(expr.value)
      case 'binary': return ['+', '-', '*', '/', '%'].includes(expr.op)
        && (fromRecursiveResult(expr.left) || fromRecursiveResult(expr.right))
      default: return false
    }
  }
  function assignment(target: Place, next: Value, operator: string, at: SourceSpan, loopUpdate = false, usesChild = false) {
    const cell = place(target)
    const before = snapshot()
    const old = typeof cell.value === 'number' ? cell.value : undefined
    const value = operator === '=' ? next : checkedArithmetic(operator[0], integer(read(cell, at), at), integer(next, at), at)
    cell.value = value
    cell.recursiveValue = usesChild || operator !== '=' && cell.recursiveValue
    const memory = target.kind === 'deref' || target.kind === 'var' && ['pointer', 'reference'].includes(target.binding.kind)
    const station = target.kind === 'index' ? 'array' : memory ? 'memory' : 'update'
    const parameter = target.kind === 'var' && target.binding.kind === 'reference' && target.binding.parameter
      ? local(target.binding, at) : undefined
    const observed = parameter ? 'reference-write'
      : loopUpdate && (operator === '+=' || operator === '-=') && old !== undefined && old !== value ? 'loop-update' : undefined
    record(at, before, {
      station, op: loopUpdate ? 'increment' : typeof value === 'number' ? 'assign' : 'bind',
      label: parameter ? 'Which cell does reference parameter ' + parameter.name + ' write?'
        : typeof value === 'number' ? 'What value is stored in ' + cell.name + '?' : cell.name + ' points to ' + value.name,
      answer: parameter ? cell.id : typeof value === 'number' ? value : undefined,
      wrong: parameter?.id ?? (old !== value ? old : undefined), observed,
    })
  }
  function runList(statements: Stmt[]) {
    for (const stmt of statements) {
      const value = run(stmt)
      if (value !== undefined) return value
    }
  }
  function run(stmt: Stmt, loopUpdate = false): Return | undefined {
    const at = stmt.span
    tick(at)
    switch (stmt.kind) {
      case 'empty': return
      case 'block': return inScope(at, () => runList(stmt.body))
      case 'return': return { value: integer(evaluate(stmt.value), at), span: at, usesChild: fromRecursiveResult(stmt.value) }
      case 'expression': evaluate(stmt.value); return
      case 'declare': {
        const { binding, value } = stmt
        // The name is in scope before its initializer, including when it shadows another name.
        const initial = snapshot()
        const cell = declare(binding, at)
        record(at, initial, { station: binding.kind === 'array' ? 'array' : 'update', op: 'declare', label: 'Enter scope: ' + binding.name })
        if (!value) return
        cell.initializing = true
        if (Array.isArray(value)) {
          const cells = cell.value as Cell[]
          for (let i = 0; i < cells.length; i++) {
            const item = cells[i]
            const next = i < value.length ? integer(evaluate(value[i]), at) : 0
            const before = snapshot()
            item.value = next
            record(at, before, { station: 'array', op: 'assign', label: 'Initialise ' + item.name, answer: next })
          }
          cell.initializing = false
          return
        }
        const next = binding.kind === 'reference' && (value.kind === 'var' || value.kind === 'deref')
          ? place(value) : evaluate(value)
        const before = snapshot()
        cell.initializing = false
        cell.value = next
        cell.recursiveValue = fromRecursiveResult(value)
        record(at, before, {
          station: typeof next === 'number' ? 'update' : 'memory',
          op: typeof next === 'number' ? 'assign' : 'bind',
          label: typeof next === 'number' ? 'What is the starting value of ' + binding.name + '?' : binding.name + ' binds to ' + next.name,
          answer: typeof next === 'number' ? next : undefined,
        })
        return
      }
      case 'assign': {
        const value = evaluate(stmt.value)
        assignment(stmt.target, value, stmt.op, at, loopUpdate, fromRecursiveResult(stmt.value))
        return
      }
      case 'update': assignment(stmt.target, Math.abs(stmt.delta), stmt.delta === 1 ? '+=' : '-=', at, loopUpdate); return
      case 'if': {
        const take = evaluate(stmt.value) !== 0
        record(at, snapshot(), { station: 'gate', op: 'branch', label: 'Is the if condition true?', answer: take })
        return take ? run(stmt.body) : stmt.alternative ? run(stmt.alternative) : undefined
      }
      case 'loop': return inScope(at, () => {
        runList(stmt.initial)
        for (let iteration = 0; ; iteration++) {
          tick(at)
          const enter = evaluate(stmt.value) !== 0
          const bound = stmt.value.kind === 'binary' && (stmt.value.op === '<' || stmt.value.op === '<=')
          record(at, snapshot(), { station: 'gate', op: 'loop', label: 'Does the loop condition allow another iteration?',
            answer: enter, observed: bound && !enter ? 'loop-bound' : undefined })
          if (!enter) return
          if (iteration >= customLimits.iterations) fail(at, 'A loop exceeded five iterations', 'limit')
          const result = run(stmt.body)
          if (result !== undefined) return result
          if (stmt.update) run(stmt.update, true)
        }
      })
    }
  }
  function call(name: string, at: SourceSpan, args: Value[] = []) {
    const fn = program.functions.get(name)!
    const before = snapshot()
    const frame = newFrame(name, at)
    fn.parameters.forEach((binding, index) => { declare(binding, at).value = args[index] })
    record(at, before, { station: 'stack', op: 'call', label: 'Enter ' + name + ' with a new frame' })
    if (fn.body.kind !== 'block') return fail(at, 'Unsupported function body')
    const returned = runList(fn.body.body)
    if (returned === undefined && name !== 'main') return fail(fn.body.span, 'An int function ended without a return value')
    const value = returned?.value ?? 0
    const beforeReturn = snapshot()
    if (name === 'main') final = beforeReturn
    endScope(frame, frame.scopes[0])
    frames.pop()
    record(returned?.span ?? fn.body.span, beforeReturn, {
      station: 'stack', op: 'return', label: 'Which value does ' + name + ' return?', answer: value,
      observed: returned?.usesChild ? 'recursive-return' : undefined,
    })
    return value
  }

  const at = program.entry === 'main' ? program.functions.get('main')!.at : program.body[0].span
  let result: number | undefined
  if (program.entry === 'main') result = call('main', at)
  else {
    newFrame('fragment', at)
    runList(program.body)
    final = snapshot()
  }
  if (!steps.some((step) => step.answer !== undefined)) fail(at, 'No supported playable operations were found', 'unsupported')
  // Keep at least one question from each station or reviewed observation before filling the remaining slots.
  const questions = steps.filter((step) => step.answer !== undefined)
  const priorities = new Map<string, Transition>()
  for (const step of questions) {
    const group = step.observed ?? step.station
    if (!priorities.has(group)) priorities.set(group, step)
  }
  const selected = new Set(priorities.values())
  for (const step of questions) {
    if (selected.size >= customLimits.decisions) break
    selected.add(step)
  }
  for (const step of selected) step.assessable = true
  return { version: 1, entry: program.entry, steps, final, result }
}
