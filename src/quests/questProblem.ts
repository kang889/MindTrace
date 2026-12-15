const guidance = {
  syntax: ['Check the C++ syntax', 'Check the marked line for a missing semicolon, brace or expression.'],
  invalid: ['This program has an invalid declaration or call', 'Check the marked declaration, variable name or arguments.'],
  unsupported: ['This C++ form is outside exact play', 'Try one of the verified example adventures, or use any concept trials listed below.'],
  include: ['Includes and macros are outside exact play', 'Try a self-contained snippet with local integers.'],
  nested_call: ['A function call is inside another expression', 'For a supported direct call, you can store its result in a local int before using it in arithmetic. Check that the change preserves the order of effects.'],
  direct_call: ['Exact play needs a defined direct call', 'Use a supported helper defined before the call. A helper can call itself directly.'],
  entry: ['The program needs a clear starting point', 'Add an explicit int main() with no arguments, or try a standalone statement fragment.'],
  pointer_parameter: ['Pointer parameters are outside exact play', 'Try The Memory Puzzle to see a pointer local to main and an int& parameter.'],
  pointer_arithmetic: ['Pointer arithmetic is outside exact play', 'Try The Memory Puzzle for supported pointer binding and dereferencing.'],
  undefined: ['This operation has no defined result', 'Check the live values at the line shown. Use valid array indices, initialized objects and representable int values.'],
  limit: ['This code exceeds the exact-play limit', 'Try a smaller example with fewer operations, loop iterations or calls.'],
  worker: ['The local analyser is unavailable', 'Try again, or choose a world to practise an existing trial.'],
} as const

export type QuestProblem = { code: keyof typeof guidance; detail: string; line?: number }
export class QuestError extends Error {
  constructor(readonly problem: QuestProblem) {
    super(problem.detail + (problem.line === undefined ? '' : ' (line ' + problem.line + ')') + '.')
  }
}

export function questProblem(value: unknown, fallback: QuestProblem): QuestProblem {
  if (!value || typeof value !== 'object') return fallback
  const problem = value as Partial<QuestProblem>
  return typeof problem.code === 'string' && Object.hasOwn(guidance, problem.code)
    && typeof problem.detail === 'string' && problem.detail.length <= 180
    && (problem.line === undefined || Number.isInteger(problem.line) && problem.line >= 1 && problem.line <= 2049)
    ? { code: problem.code, line: problem.line, detail: problem.detail } : fallback
}

export function problemGuidance(problem: QuestProblem) {
  const [title, next] = guidance[problem.code]
  return { title, next }
}
