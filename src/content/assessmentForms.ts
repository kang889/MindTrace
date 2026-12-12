import { loopSignature, recursionSignature } from '../engine/signature'
import type { Skill, Topic } from '../engine/types'

export type Form = 'A' | 'B'
export type AssessmentItem = {
  id: string
  code: readonly string[]
  prompt: string
  answers: readonly string[]
  correct: number
  explanation: string
  primary: Skill
  secondary?: Skill
}

const loopCode = (start: number, comparison: string, update: string, sum: number) => [
  `int sum = ${sum};`, `for (int i = ${start}; i ${comparison}; ${update}) {`, '    sum += i;', '}',
]
const zeroCode = (value: number) => [
  'int count = 0;', `for (int i = ${value}; i > ${value}; i--) {`, '    count++;', '}',
]
const recursionCode = (base: number, value: number, left: 'n' | '2', call: number) => [
  'int f(int n) {', `    if (n == ${base}) return ${value};`, `    return ${left} + f(n - 1);`, '}', `// Evaluate f(${call})`,
]

export const assessmentForms: Record<Topic, Record<Form, readonly AssessmentItem[]>> = {
  loops: {
    A: [
      { id: 'L-A1', code: loopCode(2, '< 6', 'i += 2', 0), prompt: 'Which values of i execute the body?',
        answers: ['2, 4', '2, 4, 6', '2, 3, 4, 5'], correct: 0, primary: 'L_BOUND', secondary: 'L_UPDATE',
        explanation: 'The update advances by 2. The check 6 < 6 is false, so the body runs at 2 and 4.' },
      { id: 'L-A2', code: loopCode(1, '<= 3', 'i++', 3), prompt: 'What is sum after the loop?',
        answers: ['9', '6', '3', '8'], correct: 0, primary: 'L_ACCUM',
        explanation: 'Start with 3, then add 1, 2 and 3. The final sum is 9.' },
      { id: 'L-A3', code: zeroCode(4), prompt: 'How many times does the body run?',
        answers: ['0', '1', '4'], correct: 0, primary: 'L_STOP', secondary: 'L_BOUND',
        explanation: 'The first check is 4 > 4, which is false. The body never runs.' },
    ],
    B: [
      { id: 'L-B1', code: loopCode(3, '< 9', 'i += 3', 0), prompt: 'Which values of i execute the body?',
        answers: ['3, 6', '3, 6, 9', '3, 4, 5, 6, 7, 8'], correct: 0, primary: 'L_BOUND', secondary: 'L_UPDATE',
        explanation: 'The update advances by 3. The check 9 < 9 is false, so the body runs at 3 and 6.' },
      { id: 'L-B2', code: loopCode(2, '<= 4', 'i++', 5), prompt: 'What is sum after the loop?',
        answers: ['14', '9', '4', '10'], correct: 0, primary: 'L_ACCUM',
        explanation: 'Start with 5, then add 2, 3 and 4. The final sum is 14.' },
      { id: 'L-B3', code: zeroCode(5), prompt: 'How many times does the body run?',
        answers: ['0', '1', '5'], correct: 0, primary: 'L_STOP', secondary: 'L_BOUND',
        explanation: 'The first check is 5 > 5, which is false. The body never runs.' },
    ],
  },
  recursion: {
    A: [
      { id: 'R-A1', code: recursionCode(1, 2, 'n', 3), prompt: 'Which calls occur when evaluating f(3)?',
        answers: ['f(3), f(2), f(1)', 'f(3), f(2), f(1), f(0)', 'f(3), f(1)'], correct: 0, primary: 'R_BASE', secondary: 'R_CALL',
        explanation: 'Each call subtracts 1 from n. The call at n = 1 returns immediately.' },
      { id: 'R-A2', code: recursionCode(0, 3, 'n', 2), prompt: 'What does f(2) return?',
        answers: ['6', '3', '2', '5'], correct: 0, primary: 'R_RETURN',
        explanation: 'f(0) returns 3. Then f(1) returns 1 + 3, and f(2) returns 2 + 4, which is 6.' },
      { id: 'R-A3', code: recursionCode(0, 0, '2', 3), prompt: 'Which call receives the value returned by f(0) first?',
        answers: ['f(1)', 'f(2)', 'f(3)'], correct: 0, primary: 'R_LIFO',
        explanation: 'f(1) called f(0), so f(1) receives its value first.' },
    ],
    B: [
      { id: 'R-B1', code: recursionCode(1, 3, 'n', 4), prompt: 'Which calls occur when evaluating f(4)?',
        answers: ['f(4), f(3), f(2), f(1)', 'f(4), f(3), f(2), f(1), f(0)', 'f(4), f(2), f(1)'], correct: 0,
        primary: 'R_BASE', secondary: 'R_CALL', explanation: 'The calls step down one at a time. At n = 1 the base case returns.' },
      { id: 'R-B2', code: recursionCode(0, 2, 'n', 2), prompt: 'What does f(2) return?',
        answers: ['5', '3', '2', '4'], correct: 0, primary: 'R_RETURN',
        explanation: 'f(0) returns 2. Then f(1) returns 1 + 2, and f(2) returns 2 + 3, which is 5.' },
      { id: 'R-B3', code: recursionCode(1, 1, '2', 4), prompt: 'Which call receives the value returned by f(1) first?',
        answers: ['f(2)', 'f(3)', 'f(4)'], correct: 0, primary: 'R_LIFO',
        explanation: 'f(2) is the immediate caller of f(1), so it receives the return first.' },
    ],
  },
}

// The count++ and literal-2 return bodies are outside the gameplay grammar.
export const assessmentSignatures: ReadonlySet<string> = new Set([
  loopSignature(2, '<', 6, 2, 0), loopSignature(1, '<=', 3, 1, 3),
  loopSignature(3, '<', 9, 3, 0), loopSignature(2, '<=', 4, 1, 5),
  recursionSignature(3, 1, 2, 'add'), recursionSignature(2, 0, 3, 'add'),
  recursionSignature(4, 1, 3, 'add'), recursionSignature(2, 0, 2, 'add'),
])
