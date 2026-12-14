import { beforeAll, expect, test } from 'vitest'
import { Parser, Language } from 'web-tree-sitter'
import { resolve } from 'node:path'
import { matchConcepts } from '../src/quests/match'
import { buildTrialRequest } from '../src/engine/concepts/registry'
import { stageStatus, validQuest } from '../src/quests/metadata'

let parser: Parser
beforeAll(async () => {
  await Parser.init()
  parser = new Parser()
  parser.setLanguage(await Language.load(resolve('node_modules/tree-sitter-cpp/tree-sitter-cpp.wasm')))
})
const fixtures: [string, string, string[]][] = [
  ['basic for', 'void f(){for(int i=0;i<4;i++){}}', ['loops.for.basic']],
  ['advanced for', 'void f(){for(int i=8;i>0;i-=2){}}', ['loops.for.advanced']],
  ['while', 'void f(){int i=0;while(i<4){i++;}}', ['loops.while']],
  ['do while', 'void f(){int i=0;do{i++;}while(i<4);}', ['loops.do_while']],
  ['basic recursion', 'int f(int n){if(n==0)return 0;return n+f(n-1);}', ['recursion.basic']],
  ['advanced linear', 'int f(int n){if(n<=1)return 1;return n*f(n-1);}', ['recursion.linear.advanced']],
  ['tail', 'int f(int n,int acc){if(n==0)return acc;return f(n-1,acc+n);}', ['recursion.tail']],
  ['branching', 'int f(int n){if(n<=1)return n;int a=f(n-1);int b=f(n-2);return a+b;}', ['recursion.branching']],
  ['mixed', 'int f(int n){if(n==0)return 0;int i=0,sum=0;while(i<n){sum+=i;i++;}return sum+f(n-1);}', ['recursion.basic','loops.while']],
  ['decoys', 'void f(){const char* s="while(f())";/* for(;;) f(); */}', []],
  ['ordinary call', 'int g(int n){return n;} int f(int n){return g(n);}', []],
  ['overloads', 'int f(int n){if(n==0)return 0;return n+f(n-1);} int f(int n,int a){return a;}', []],
  ['mutual calls', 'int f(int n){return g(n);} int g(int n){return f(n);}', []],
  ['conditional calls', 'int f(int n){if(n==0)return 0;if(n>2)return n+f(n-1);else return n+f(n-2);}', []],
  ['unsequenced branching', 'int f(int n){if(n<=1)return n;return f(n-1)+f(n-2);}', ['recursion.branching']],
  ['descending unit', 'void f(){for(int i=4;i>0;i--){}}', ['loops.for.advanced']],
  ['update comment decoy', 'void f(){for(int i=4;i>0;i/*++*/--){}}', ['loops.for.advanced']],
  ['nested function scope', 'int f(int n){if(n==0)return 0;class C{int g(int n){return n+f(n-1);}};return n;}', []],
  ['prior declaration', 'void f(){int i=0;for(;i<4;++i){}}', ['loops.for.basic']],
  ['assignment update', 'void f(){for(int i=6;i>=0;i=i-2){}}', ['loops.for.advanced']],
  ['wrong direction', 'void f(){for(int i=4;i>0;++i){}}', []],
  ['wrong update operand', 'void f(){int j=0;for(int i=0;i<4;i=j+1){}}', []],
  ['braced base', 'int f(int n){if(n==0){return 0;}return n+f(n-1);}', ['recursion.basic']],
  ['tail swapped accumulator', 'int f(int n,int sum){if(n==0){return sum;}return f(n-1,n+sum);}', ['recursion.tail']],
  ['side-effect operands', 'int f(int n){if(n<=1)return n;return f(n-1)+f(n--);}', []],
  ['array read', 'void f(){int a[3]={4,7,2};int n=a[1];}', ['arrays.index']],
  ['array write', 'void f(){int a[3]={4,7,2};a[1]=5;}', ['arrays.modify']],
  ['array traversal', 'void f(){int a[3]={4,7,2},sum=0;for(int i=0;i<3;i++){sum+=a[i];}}', ['loops.for.basic','arrays.traverse']],
  ['array declaration only', 'void f(){int a[3]={4,7,2};}', []],
  ['out of bounds', 'void f(){int a[3]={4,7,2};int n=a[3];}', []],
  ['member subscript', 'void f(){int n=cell.a[1];}', []],
  ['address', 'void f(){int a=3;int* p=&a;*p=5;int n=*p;}', ['memory.address']],
  ['pointer copy', 'void f(){int a=3,b=7;int* p=&a;int* q=p;p=&b;*q+=2;}', ['memory.address','memory.alias']],
  ['safe reference', 'void f(){int a=3,b=7;int& r=a;r=b;}', ['memory.reference']],
  ['reference call', 'void g(int& x){x=9;}void f(){int a=3;g(a);}', ['memory.reference']],
  ['value call', 'void g(int x){x=9;}void f(){int a=3;g(a);}', ['memory.reference']],
  ['null pointer', 'void f(){int* p=nullptr;int n=*p;}', []],
  ['array decay', 'void f(){int a[3]={1,2,3};int* p=a;int n=*p;}', []],
  ['dangling pointer', 'void f(){int* p;{int a=3;p=&a;}int n=*p;}', []],
  ['bounded nested', 'void f(){int count=0;for(int i=0;i<2;++i){for(int j=0;j<3;++j){++count;}}}', ['loops.nested']],
  ['bounded continue', 'void f(){int sum=0;for(int i=0;i<5;++i){if(i==2)continue;sum+=i;}}', ['loops.control']],
  ['bounded break', 'void f(){int sum=0;for(int i=0;i<5;++i){if(i==2){break;}sum+=i;}}', ['loops.control']],
  ['unsupported conditional loops', 'void f(){for(int i=0;i<5;++i){if(i==2)break; if(i==3)continue;}}', []],
  ['range for', 'void f(){for(int i:values){}}', []],
]
test.each(fixtures)('labelled AST allocation %s', (_label, source, expected) => {
  const tree = parser.parse(source)!
  expect(tree.rootNode.hasError).toBe(false)
  try {
    const analysis = matchConcepts(tree.rootNode, source)
    expect(analysis.allocations.map((entry)=>entry.trialId)).toEqual(expected)
    if (_label === 'unsequenced branching') expect(analysis.warnings.join(' ')).toContain('does not guarantee')
    if (_label === 'mixed') expect(analysis.warnings).toContain('The recursive return depends on a value calculated by the loop. Practise these concepts separately.')
  }
  finally { tree.delete() }
})
test('UTF-8 and CRLF source spans retain original byte locations', () => {
  const source='// café 🌱\r\nvoid f(){while(true){}}'
  const tree=parser.parse(source)!
  const span=matchConcepts(tree.rootNode,source).allocations[0].spans[0]
  expect(span.startByte).toBe(new TextEncoder().encode(source.slice(0,source.indexOf('while'))).length)
  expect(span.startLine).toBe(2)
  tree.delete()
})
test('exact and incomplete imported requests are rejected', () => {
  expect(()=>buildTrialRequest({kind:'question-derived',trialId:'loops.while',seed:1,sourceRef:'q',sourceSpans:[],fidelity:'exact-supported'})).toThrow()
  expect(()=>buildTrialRequest({kind:'question-derived',trialId:'loops.while',seed:1,sourceRef:'q',sourceSpans:[],fidelity:'concept-practice'})).toThrow()
})
test('quest metadata validates registered stages and missing history stays unavailable', () => {
  const stage={id:'s',trialId:'loops.while',spans:[{startByte:0,endByte:5,startLine:1,endLine:1}],runIds:['run']}
  expect(validQuest({version:1,id:'q',title:'Practice',language:'cpp',fidelity:'concept-practice',partial:false,stages:[stage]})).toBe(true)
  expect(stageStatus(stage,[])).toBe('History unavailable')
  expect(stageStatus({...stage,runIds:[]},[])).toBe('Not started')
})

test('repeated constructs retain every source span',()=>{
  const source='void f(){while(true){} while(false){}}'
  const tree=parser.parse(source)!
  const analysis=matchConcepts(tree.rootNode,source)
  expect(analysis.allocations).toHaveLength(1)
  expect(analysis.allocations[0].spans).toHaveLength(2)
  tree.delete()
})

import { vi } from 'vitest'
import { clearProgress, readProgress, saveQuest, linkQuestRun, deleteQuest } from '../src/storage/progress'
import { createSession, makeReport } from '../src/session/controller'

test('quest storage preserves legacy reports, links actual runs and clears all quest metadata',()=>{
  const values=new Map<string,string>()
  const storage={getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>{values.set(key,value)},removeItem:(key:string)=>{values.delete(key)}}
  vi.stubGlobal('localStorage',storage)
  try {
    const quest={version:1 as const,id:'quest',title:'C++ practice',language:'cpp' as const,fidelity:'concept-practice' as const,partial:false,
      stages:[{id:'stage',trialId:'loops.while',spans:[{startByte:0,endByte:10,startLine:1,endLine:1}],runIds:[]}]}
    expect(saveQuest(quest)).toBe(true)
    const report=makeReport(createSession({kind:'curated',trialId:'loops.while',seed:3},'linked-run'))
    expect(linkQuestRun('quest','stage',report)).toBe(true)
    expect(linkQuestRun('quest','stage',report)).toBe(true)
    expect(readProgress().data.quests[0].stages[0].runIds).toEqual(['linked-run'])
    expect(stageStatus(readProgress().data.quests[0].stages[0],readProgress().data.reports)).toBe('Incomplete')
    expect(deleteQuest('quest')).toBe(true)
    expect(readProgress().data.reports).toHaveLength(1)
    expect(saveQuest(quest)).toBe(true)
    expect(clearProgress()).toBe(true)
    expect(readProgress().data.quests).toEqual([])
    expect(readProgress().data.reports).toEqual([])
  } finally {vi.unstubAllGlobals()}
})
test('legacy and damaged quest metadata retain usable existing progress',()=>{
  const storage={getItem:()=>JSON.stringify({schemaVersion:1,reports:[],quests:[{version:99,source:'untrusted'}]}),setItem:()=>{},removeItem:()=>{}}
  expect(readProgress(storage).status).toBe('damaged')
  expect(readProgress(storage).data.quests).toEqual([])
  expect(readProgress({...storage,getItem:()=>JSON.stringify({schemaVersion:1,reports:[]})}).status).toBe('ok')
  expect(readProgress({...storage,getItem:()=>{throw new Error('blocked')}}).status).toBe('unavailable')
})
