import type { Node } from 'web-tree-sitter'
import { customLimits, isInt } from './customTrace'
import type { SourceSpan } from './customTrace'
import { QuestError } from './questProblem'
import type { QuestProblem } from './questProblem'

type Kind = 'int' | 'array' | 'pointer' | 'reference'
type Binary = '+' | '-' | '*' | '/' | '%' | '<' | '<=' | '>' | '>=' | '==' | '!=' | '&&' | '||'
type Unary = '+' | '-' | '!'
type Assignment = '=' | '+=' | '-=' | '*=' | '/=' | '%='
export type Binding = { id: number; name: string; kind: Kind; size?: number; parameter?: true }
type Variable = { kind: 'var'; binding: Binding; span: SourceSpan }
export type Place = Variable | { kind: 'index'; binding: Binding; index: Expr; span: SourceSpan }
  | { kind: 'deref'; pointer: Variable; span: SourceSpan }
export type Expr = Place | { kind: 'number'; value: number; span: SourceSpan }
  | { kind: 'unary'; op: Unary; value: Expr; span: SourceSpan }
  | { kind: 'binary'; op: Binary; left: Expr; right: Expr; span: SourceSpan }
  | { kind: 'address'; target: Place; span: SourceSpan }
  | { kind: 'call'; name: string; args: Expr[]; span: SourceSpan }
type Test = { value: Expr; body: Stmt }
export type Stmt = (
  { kind: 'block'; body: Stmt[] } |
  { kind: 'declare'; binding: Binding; value?: Expr | Expr[] } |
  { kind: 'assign'; target: Place; op: Assignment; value: Expr } |
  { kind: 'update'; target: Place; delta: -1 | 1 } |
  { kind: 'if'; alternative?: Stmt } & Test |
  { kind: 'loop'; initial: Stmt[]; update?: Stmt } & Test |
  { kind: 'return' | 'expression'; value: Expr } |
  { kind: 'empty' }
) & { span: SourceSpan }
type FunctionSignature = { name: string; parameters: Binding[]; body: Node; at: SourceSpan }
export type CustomProgram = { entry: 'fragment' | 'main'; body: Stmt[]; functions: Map<string, { parameters: Binding[]; body: Stmt; at: SourceSpan }> }

const binary = new Set<string>(['+', '-', '*', '/', '%', '<', '<=', '>', '>=', '==', '!=', '&&', '||'])
const assignment = new Set<string>(['=', '+=', '-=', '*=', '/=', '%='])
const named = (node: Node) => node.namedChildren.filter((child) => child.type !== 'comment')
const span = (node: Node): SourceSpan => ({ start: node.startIndex, end: node.endIndex, line: node.startPosition.row + 1 })
function unsupported(node: Node, reason = 'This C++ form is outside the exact-play subset', code: QuestProblem['code'] = 'unsupported'): never {
  if (code === 'unsupported' && node.type.startsWith('preproc_')) {
    throw new QuestError({ code: 'include', detail: 'This directive needs the C++ preprocessor, which is outside exact play', line: node.startPosition.row + 1 })
  }
  throw new QuestError({ code, detail: reason, line: node.startPosition.row + 1 })
}
function field(node: Node, name: string) {
  return node.childForFieldName(name) ?? unsupported(node)
}
function only(node: Node) {
  const contents = named(node)
  if (contents.length !== 1) unsupported(node)
  return contents[0]
}
function childrenAllowed(node: Node, names: readonly string[]) {
  if (named(node).some((child) => !names.includes(child.type))) unsupported(node)
}
function isPlace(value: Expr): value is Place {
  return value.kind === 'var' || value.kind === 'index' || value.kind === 'deref'
}
function makeScope() { return new Map<string, Binding>() }
function valueKind(value: Expr) {
  if (value.kind === 'var') return value.binding.kind === 'reference' ? 'int' : value.binding.kind
  return value.kind === 'address' ? 'pointer' : 'int'
}

export function lowerCustomSource(root: Node): CustomProgram {
  const signatures = new Map<string, FunctionSignature>()
  let scopes = [makeScope()]
  let bindingId = 0
  let returning = false
  const visibleFunctions = new Set<string>()
  function scope<T>(lower: () => T): T {
    scopes.push(makeScope())
    try { return lower() } finally { scopes.pop() }
  }
  function name(node: Node) {
    if (node.type !== 'identifier' || !/^[A-Za-z][A-Za-z0-9_]{0,39}$/.test(node.text)
      || node.text.includes('__') || ['and', 'or', 'not', 'xor', 'bitand', 'bitor', 'compl', 'not_eq', 'and_eq', 'or_eq', 'xor_eq'].includes(node.text)) {
      unsupported(node, 'Use a simple non-reserved character name')
    }
    return node.text
  }
  function bind(node: Node): Binding {
    if (node.type === 'identifier') return { id: ++bindingId, name: name(node), kind: 'int' }
    if (node.type === 'pointer_declarator' && named(node).length === 1) {
      return { id: ++bindingId, name: name(field(node, 'declarator')), kind: 'pointer' }
    }
    if (node.type === 'reference_declarator' && node.children[0]?.type === '&') {
      return { id: ++bindingId, name: name(only(node)), kind: 'reference' }
    }
    if (node.type === 'array_declarator') {
      const size = field(node, 'size')
      if (size.type !== 'number_literal' || !/^[1-5]$/.test(size.text)) unsupported(size, 'Use a literal array length from 1 to ' + customLimits.array)
      return { id: ++bindingId, name: name(field(node, 'declarator')), kind: 'array', size: Number(size.text) }
    }
    return unsupported(node, 'Use a local int, fixed int array, int pointer or int reference')
  }
  function insert(binding: Binding, node: Node) {
    const local = scopes.at(-1)!
    if (local.has(binding.name)) unsupported(node, 'Duplicate name in the same scope', 'invalid')
    local.set(binding.name, binding)
  }
  function variable(node: Node): Variable {
    const key = name(node)
    for (let i = scopes.length - 1; i >= 0; i--) {
      const binding = scopes[i].get(key)
      if (binding) return { kind: 'var', binding, span: span(node) }
    }
    return unsupported(node, 'A variable is outside its declared local scope', 'invalid')
  }
  function integer(node: Node, allowCall = false) {
    const value = expression(node, allowCall)
    if (valueKind(value) !== 'int') unsupported(node, 'An integer value is required here')
    return value
  }
  function place(node: Node, kind: 'int' | 'pointer' = 'int') {
    const value = expression(node)
    if (!isPlace(value) || valueKind(value) !== kind) unsupported(node, 'Use a writable ' + kind + ' object here')
    return value
  }
  function reference(node: Node) {
    const target = place(node)
    if (target.kind !== 'var' && target.kind !== 'deref') unsupported(node, 'Reference bindings currently need a local integer object')
    return target
  }
  function expression(node: Node, allowCall = false): Expr {
    const at = span(node)
    switch (node.type) {
      case 'identifier': return variable(node)
      case 'true': return { kind: 'number', value: 1, span: at }
      case 'false': return { kind: 'number', value: 0, span: at }
      case 'number_literal': {
        const value = Number(node.text)
        if (!/^-?(0|[1-9]\d*)$/.test(node.text) || !isInt(value) || value === -2147483648) unsupported(node, 'Use a base-10 signed int literal in range')
        return { kind: 'number', value, span: at }
      }
      case 'parenthesized_expression': return expression(only(node), allowCall)
      case 'subscript_expression': {
        const base = variable(field(node, 'argument'))
        if (base.binding.kind !== 'array') unsupported(node, 'Index a fixed local int array')
        return { kind: 'index', binding: base.binding, index: integer(only(field(node, 'indices'))), span: at }
      }
      case 'pointer_expression': {
        const op = field(node, 'operator').text
        if (op === '&') return { kind: 'address', target: reference(field(node, 'argument')), span: at }
        const pointer = expression(field(node, 'argument'))
        if (op !== '*' || pointer.kind !== 'var' || pointer.binding.kind !== 'pointer') unsupported(node, 'Dereference a simple local int pointer')
        return { kind: 'deref', pointer, span: at }
      }
      case 'unary_expression': {
        const op = field(node, 'operator').text
        if (op !== '+' && op !== '-' && op !== '!') unsupported(node, 'Unsupported unary operator')
        return { kind: 'unary', op, value: integer(field(node, 'argument')), span: at }
      }
      case 'binary_expression': {
        const op = field(node, 'operator').text
        if (!binary.has(op)) unsupported(node, 'Unsupported or ambiguous binary operation')
        const left = expression(field(node, 'left'))
        const right = expression(field(node, 'right'))
        if (valueKind(left) !== 'int' || valueKind(right) !== 'int') {
          if ((op === '+' || op === '-') && (valueKind(left) === 'pointer' || valueKind(right) === 'pointer')) {
            unsupported(node, 'Exact play cannot add or subtract an offset from a pointer', 'pointer_arithmetic')
          }
          unsupported(node, 'This operation requires integer operands')
        }
        return { kind: 'binary', op: op as Binary, left, right, span: at }
      }
      case 'call_expression': {
        const callee = name(field(node, 'function'))
        const signature = signatures.get(callee)
        if (!signature || !visibleFunctions.has(callee) || callee === 'main') {
          unsupported(node, 'Use a defined direct call to a supported helper', 'direct_call')
        }
        if (!allowCall) unsupported(node, 'A call is only supported as a whole statement, initializer, assignment value or return', 'nested_call')
        const args = named(field(node, 'arguments'))
        if (args.length !== signature.parameters.length) unsupported(node, 'Call arguments do not match the function', 'invalid')
        return { kind: 'call', name: callee, args: args.map((arg, i) =>
          signature.parameters[i].kind === 'reference' ? reference(arg) : integer(arg)), span: at }
      }
      default: return unsupported(node, 'Use an integer expression with supported, ordered operations')
    }
  }
  function intType(node: Node) {
    if (field(node, 'type').text !== 'int') unsupported(node, 'Only int declarations and return types are supported')
  }
  function declarations(node: Node): Stmt[] {
    intType(node)
    childrenAllowed(node, ['primitive_type', 'identifier', 'init_declarator', 'array_declarator', 'pointer_declarator', 'reference_declarator'])
    return node.childrenForFieldName('declarator').map((entry) => {
      const binding = bind(entry.type === 'init_declarator' ? field(entry, 'declarator') : entry)
      insert(binding, entry)
      const value = entry.childForFieldName('value')
      if (binding.kind === 'reference' && !value) unsupported(entry, 'A reference needs an initial binding')
      if (!value) return { kind: 'declare', binding, span: span(entry) }
      if (entry.type !== 'init_declarator' || entry.children.every((child) => child.type !== '=')) unsupported(entry, 'Use an = initializer')
      if (binding.kind === 'array') {
        if (value.type !== 'initializer_list' || named(value).length > binding.size!) unsupported(value, 'Use a brace list that fits the fixed array')
        return { kind: 'declare', binding, value: named(value).map((item) => integer(item)), span: span(entry) }
      }
      const initial = binding.kind === 'int' ? integer(value, true) : binding.kind === 'reference' ? reference(value) : expression(value)
      if (binding.kind === 'pointer' && valueKind(initial) !== 'pointer') unsupported(value, 'Initialize pointers with a live object address or another pointer')
      return { kind: 'declare', binding, value: initial, span: span(entry) }
    })
  }
  function action(node: Node): Stmt {
    const at = span(node)
    if (node.type === 'update_expression') {
      const op = field(node, 'operator').text
      if (op !== '++' && op !== '--') unsupported(node)
      return { kind: 'update', delta: op === '++' ? 1 : -1, target: place(field(node, 'argument')), span: at }
    }
    if (node.type === 'assignment_expression') {
      const op = field(node, 'operator').text
      if (!assignment.has(op)) unsupported(node, 'Unsupported assignment operator')
      const target = expression(field(node, 'left'))
      if (!isPlace(target) || valueKind(target) === 'array') unsupported(node, 'Assign to a single writable object')
      const value = expression(field(node, 'right'), true)
      if (valueKind(target) === 'pointer' && op !== '=') unsupported(node, 'Assignment types do not match the supported pointer rebind', 'pointer_arithmetic')
      if (valueKind(value) !== valueKind(target)) unsupported(node, 'Assignment types do not match', 'invalid')
      return { kind: 'assign', target, op: op as Assignment, value, span: at }
    }
    if (node.type === 'call_expression') return { kind: 'expression', value: integer(node, true), span: at }
    return unsupported(node, 'Use an assignment, update or direct call as a statement')
  }
  function block(node: Node): Stmt {
    return { kind: 'block', body: scope(() => statements(named(node))), span: span(node) }
  }
  function scoped(node: Node): Stmt {
    if (node.type === 'compound_statement') return block(node)
    return { kind: 'block', body: scope(() => statements([node])), span: span(node) }
  }
  function condition(node: Node) {
    if (node.type !== 'condition_clause') return integer(node)
    return integer(only(node))
  }
  function statement(node: Node): Stmt {
    const at = span(node)
    switch (node.type) {
      case 'compound_statement': return block(node)
      case 'expression_statement':
        return named(node).length === 0 ? { kind: 'empty', span: at } : action(only(node))
      case 'return_statement':
        if (!returning) unsupported(node, 'A fragment cannot return a value without an explicit int main', 'entry')
        return { kind: 'return', value: integer(only(node), true), span: at }
      case 'if_statement': {
        if (node.children.some((child) => child.type === 'constexpr' || child.type === 'consteval')) unsupported(node)
        const value = condition(field(node, 'condition'))
        const body = scoped(field(node, 'consequence'))
        const alternative = node.childForFieldName('alternative')
        const conditionNode = field(node, 'condition')
        childrenAllowed(node, [conditionNode.type, field(node, 'consequence').type, 'else_clause'])
        return { kind: 'if', value, body, alternative: alternative ? scoped(only(alternative)) : undefined, span: value.span }
      }
      case 'while_statement': {
        const value = condition(field(node, 'condition'))
        return { kind: 'loop', value, body: scoped(field(node, 'body')), initial: [], span: value.span }
      }
      case 'for_statement': return scope(() => {
        const initializer = node.childForFieldName('initializer')
        const initial = initializer ? initializer.type === 'declaration' ? declarations(initializer) : [action(initializer)] : []
        const value = condition(field(node, 'condition'))
        const update = node.childForFieldName('update')
        const updateStmt = update ? action(update) : undefined
        return { kind: 'loop', value, initial, update: updateStmt, body: scoped(field(node, 'body')), span: value.span }
      })
      default: return unsupported(node)
    }
  }
  function statements(nodes: readonly Node[]): Stmt[] {
    return nodes.flatMap((node) => node.type === 'declaration' ? declarations(node) : [statement(node)])
  }

  if (/\\\r?\n/.test(root.text)) unsupported(root, 'Line splicing is outside exact play')
  const nodes = named(root)
  if (!nodes.length) unsupported(root, 'Enter an executable C++ fragment')
  if (nodes.every((node) => node.type !== 'function_definition')) {
    return { entry: 'fragment', body: statements(nodes), functions: new Map() }
  }
  for (const node of nodes) {
    if (node.type !== 'function_definition') unsupported(node, 'A complete program must put executable statements inside its functions')
    intType(node)
    childrenAllowed(node, ['primitive_type', 'function_declarator', 'compound_statement'])
    const declaration = field(node, 'declarator')
    if (declaration.type !== 'function_declarator') unsupported(declaration)
    childrenAllowed(declaration, ['identifier', 'parameter_list'])
    const functionName = name(field(declaration, 'declarator'))
    if (signatures.has(functionName)) unsupported(node, 'Function overloading is outside exact play')
    const parameters = named(field(declaration, 'parameters')).map((param) => {
      if (param.type !== 'parameter_declaration') unsupported(param)
      intType(param)
      if (param.childForFieldName('declarator')?.type === 'pointer_declarator') unsupported(param, 'Exact play supports int* locals and int or int& parameters', 'pointer_parameter')
      childrenAllowed(param, ['primitive_type', 'identifier', 'reference_declarator'])
      const binding = bind(field(param, 'declarator'))
      if (binding.kind !== 'int' && binding.kind !== 'reference') unsupported(param, 'Use int or int& parameters')
      return { ...binding, parameter: true as const }
    })
    const body = field(node, 'body')
    if (body.type !== 'compound_statement') unsupported(body)
    signatures.set(functionName, { name: functionName, parameters, body, at: span(declaration) })
  }
  if (!signatures.has('main') || signatures.get('main')!.parameters.length) unsupported(root, 'Provide an explicit int main() with no arguments', 'entry')
  returning = true
  const functions: CustomProgram['functions'] = new Map()
  for (const { name: functionName, parameters, body, at } of signatures.values()) {
    scopes = [makeScope()]
    visibleFunctions.add(functionName)
    parameters.forEach((parameter) => insert(parameter, body))
    functions.set(functionName, { parameters, at, body: { kind: 'block', body: statements(named(body)), span: span(body) } })
  }
  return { entry: 'main', body: [], functions }
}
