export const questExamples = {
  treasure: {
    title: 'The Hidden Treasure', description: 'Loops, arrays and conditions', sprite: 3,
    source: [
      'int a[3] = {2, 5, 8};', 'int total = 0;',
      'for (int i = 0; i < 3; ++i) {', '    if (a[i] > 4) total += a[i];', '}',
    ].join('\n'),
  },
  dungeon: {
    title: 'The Recursive Dungeon', description: 'Function calls and recursion', sprite: 7,
    source: [
      'int climb(int n) {', '    if (n <= 0) return 0;', '    int child = climb(n - 1);', '    return n + child;', '}', '',
      'int main() {', '    int result = climb(3);', '    return result;', '}',
    ].join('\n'),
  },
  memory: {
    title: 'The Memory Puzzle', description: 'Pointers and references', sprite: 8,
    source: [
      'int change(int& x) {', '    x += 2;', '    return x;', '}', '',
      'int main() {', '    int a = 3;', '    int b = 7;', '    int* p = &a;', '    int* q = p;',
      '    p = &b;', '    *q = 5;', '    int result = change(b);', '    return a + result;', '}',
    ].join('\n'),
  },
} as const
export type QuestExampleId = keyof typeof questExamples
export const exampleIds = Object.keys(questExamples) as QuestExampleId[]
export function isQuestExampleId(value: unknown): value is QuestExampleId {
  return typeof value === 'string' && Object.hasOwn(questExamples, value)
}
