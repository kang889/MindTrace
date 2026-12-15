/* global Blob, URL, Worker, console, performance, process, setTimeout */
// Run with a temporary JSCPP 2.0.9/Browserify 17 installation. Only the fixed fixtures below reach g++.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { Buffer } from 'node:buffer'
import { join, resolve } from 'node:path'
import { gzipSync } from 'node:zlib'
import { transform } from 'esbuild'
import { chromium } from 'playwright'

if (!process.argv[2]) throw new Error('Pass the temporary directory containing JSCPP and Browserify.')
const probeRoot = resolve(process.argv[2])
const requireProbe = createRequire(join(probeRoot, 'package.json'))
const JSCPP = requireProbe('JSCPP')
const browserify = requireProbe('browserify')
const fixtures = [
  ['mixed', 'int main(){\nint a[3]={2,5,8}; int sum=0;\nfor(int i=0;i<3;i++){\nif(a[i]>4){ sum+=a[i]; }\n}\nreturn sum;\n}'],
  ['short circuit', 'int main(){\nint n=0;\nif (false && ++n) n=10;\nif (true || ++n) n+=2;\nreturn n;\n}'],
  ['reference', 'int bump(int& x){x+=2; return x;}\nint main(){int a=5; int b=bump(a); return a+b;}'],
  ['stack', 'int walk(int n){\nint frame=n+1;\nif(n==0) return frame;\nreturn frame+walk(n-1);\n}\nint main(){return walk(2);}'],
  ['alias', 'int main(){\nint a=5; int b=8; int* p=&a; int* q=p;\np=&b; *q=9; *p=4;\nreturn a+b;\n}'],
]
const work = mkdtempSync(join(probeRoot, 'run-'))
try {
  for (const [fixture, cpp] of fixtures) {
    const source = join(work, 'trusted.cpp')
    const executable = join(work, 'trusted.exe')
    writeFileSync(source, cpp)
    execFileSync(process.env.MINDTRACE_CXX ?? 'g++', ['-std=c++17', '-pedantic-errors', source, '-o', executable])
    let native = 0
    try { execFileSync(executable, { timeout: 2000 }) } catch (error) { native = error.status }
    try {
      const candidate = JSCPP.run(cpp, '')
      const debug = JSCPP.run(cpp, '', { debug: true, maxTimeout: 0 })
      const rows = []
      for (let i = 0; i < 70 && !debug.done; i++) {
        const node = debug.nextNode()
        const variables = debug.variable().filter(({ name }) => ['a', 'b', 'n', 'frame', 'sum'].includes(name))
          .map(({ name, value }) => [name, value])
        rows.push({ line: node?.sLine, variables })
        debug.next()
      }
      console.log(JSON.stringify({ fixture, native, candidate, rows }))
    } catch (error) { console.log(JSON.stringify({ fixture, native, error: String(error) })) }
  }

  const entry = join(work, 'worker.cjs')
  writeFileSync(entry, [
    'const js = require("JSCPP");',
    'onmessage = ({data}) => {',
    '  const d = js.run(data, "", {debug: true, maxTimeout: 0});',
    '  let steps = 0; while (!d.done) { d.next(); steps++; }',
    '  postMessage(steps);',
    '};',
  ].join('\n'))
  const bundle = await new Promise((resolve, reject) => browserify(entry).bundle((error, data) =>
    error ? reject(error) : resolve(data.toString())))
  const { code } = await transform(bundle, { minify: true })
  const browser = await chromium.launch()
  try {
    const page = await browser.newPage()
    const result = await page.evaluate(async (script) => {
      const url = URL.createObjectURL(new Blob([script], { type: 'text/javascript' }))
      const start = performance.now()
      const worker = new Worker(url)
      const steps = await new Promise((resolve, reject) => {
        worker.onerror = reject
        worker.onmessage = ({ data }) => resolve(data)
        worker.postMessage('int main(){int i=0;while(i<4)++i;return i;}')
      })
      const startupAndRunMs = performance.now() - start
      worker.terminate()
      const nonterminating = new Worker(url)
      let replied = false
      nonterminating.onmessage = () => { replied = true }
      nonterminating.postMessage('int main(){while(true){}return 0;}')
      await new Promise((resolve) => setTimeout(resolve, 100))
      nonterminating.terminate()
      await new Promise((resolve) => setTimeout(resolve, 50))
      URL.revokeObjectURL(url)
      return { steps, startupAndRunMs, infiniteWorkerReplied: replied }
    }, code)
    console.log(JSON.stringify({ raw: Buffer.byteLength(code), gzip: gzipSync(code).length, ...result }))
  } finally { await browser.close() }
} finally { rmSync(work, { recursive: true, force: true }) }
