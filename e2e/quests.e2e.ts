import { expect, test } from './fixtures'

test('E43 local production worker and E44 confirmed source preview', async ({ page, baseURL }, info) => {
  const wasm: string[] = []
  const sent: string[] = []
  page.on('response', (response) => { if (response.url().endsWith('.wasm') && response.ok()) wasm.push(response.url()) })
  page.on('request', request => { if (request.postData()) sent.push(request.postData()!) })
  await page.goto('#/quests')
  const source='int f(int n){if(n==0)return 0;int i=0,sum=0;while(i<n){sum+=i;i++;}return sum+f(n-1);}'
  await page.getByLabel('C++ code').fill(source)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
  expect(wasm).toHaveLength(2)
  expect(wasm.every(url => url.startsWith(baseURL!))).toBe(true)
  expect(sent).toEqual([])
  await expect(page.getByText(/combined behaviour/)).toBeVisible()
  await page.getByRole('checkbox',{name:'Basic Recursion'}).uncheck()
  await page.screenshot({path:info.outputPath('quest-preview-desktop.png'),fullPage:true})
  await page.getByRole('button',{name:'Accept quest'}).click()
  await expect(page.getByRole('heading',{name:'While Loops',exact:true})).toBeVisible()
  const stored=await page.evaluate(()=>localStorage.getItem('mindtrace:v1')!)
  expect(stored).not.toContain(source)
  expect(JSON.parse(stored).quests[0].stages).toHaveLength(1)
  await page.reload()
  await page.setViewportSize({width:375,height:812})
  await expect.poll(()=>page.evaluate(()=>document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({path:info.outputPath('quest-detail-375.png'),fullPage:true})
  await page.getByRole('link',{name:'Begin trial'}).click()
  await expect(page.getByRole('button',{name:'Read the sign'})).toBeVisible()
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mindtrace:v1')!).quests[0].stages[0].runIds.length)).toBe(1)
  await page.reload()
  await expect(page.getByRole('button',{name:'Read the sign'})).toBeVisible()
})

test('E43 errors, UTF-8 file parity and missing WASM preserve curated navigation',async ({page})=>{
  await page.goto('#/quests')
  await page.getByLabel('C++ code').fill('void f( {')
  await page.getByRole('button',{name:'Analyse code'}).click()
  await expect(page.getByRole('status')).toContainText('syntax')
  await page.getByLabel('C++ code').fill('x'.repeat(2049))
  await page.getByRole('button',{name:'Analyse code'}).click()
  await expect(page.getByRole('status')).toContainText('2 KiB')
  await page.getByLabel('Or choose a .cpp file').setInputFiles({name:'example.cpp',mimeType:'text/plain',buffer:Buffer.from('void f(){while(true){}}')})
  await page.getByRole('button',{name:'Analyse code'}).click()
  await expect(page.getByRole('checkbox',{name:'While Loops'})).toBeVisible()
  await page.route('**/*.wasm',route=>route.abort())
  await page.getByRole('button',{name:'Analyse code'}).click()
  await expect(page.getByRole('status')).not.toHaveText('Reading your code…')
  await page.getByRole('link',{name:'Choose a world'}).click()
  await expect(page.getByRole('link',{name:'Enter Loopwood Forest'})).toBeVisible()
})

import { getTrial } from '../src/engine/concepts/registry'
import { buildProgram } from '../src/engine/generate'
import { loops } from '../src/content/loops'
import { recursion } from '../src/content/recursion'
import type { Comparator, Program } from '../src/engine/types'
import type { Page } from '@playwright/test'

async function displayedProgram(page: Page, topic: 'loops' | 'recursion'): Promise<Program> {
  await expect(page.locator('.line-text').first()).toBeVisible()
  const code = (await page.locator('.line-text').allTextContents()).join('\n')
  if (topic === 'loops') {
    const start = Number(/int i = (-?\d+)/.exec(code)![1])
    const [, comparison, bound] = /i (<=|>=|<|>) (-?\d+)/.exec(code)!
    const sum = Number(/int sum = (-?\d+)/.exec(code)![1])
    return buildProgram({...loops.entry,start,bound:Number(bound),compare:comparison as Comparator,initialSum:sum})
  }
  const n = Number(/Trace f\((\d+)\)/.exec(code)![1])
  const [, base, value] = /if \(n == (0|1)\) return (\d+);/.exec(code)!
  return buildProgram({...recursion.entry,n,base:base==='1'?1:0,baseValue:Number(value)})
}
async function completeGame(page: Page, program: Program) {
  for (const step of program.steps) {
    const option = step.decision.options.find(option=>option.id===step.decision.expectedChoiceId)!
    await page.getByRole('button',{name:option.label,exact:true}).click()
  }
}
test('E45 two-world quest uses complete learning cycles and retains its own reports', async ({page},info)=>{
  const audio: string[] = []
  page.on('request', (request) => {
    const asset = new URL(request.url()).pathname.match(/\/assets\/audio\/([^/]+)\.mp3$/)?.[1]
    if (asset) audio.push(asset)
  })
  await page.addInitScript(() => {
    if (!localStorage.getItem('mindtrace:v1')) localStorage.setItem('mindtrace:v1', JSON.stringify({
      schemaVersion: 1, audio: { music: true, effects: true, musicVolume: 1, effectsVolume: 1 },
    }))
    const starts: number[] = []
    Object.assign(window, { questAudioStarts: starts })
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      if (this.buffer) starts.push(this.buffer.duration)
    }
  })
  const started = () => page.evaluate(() => (window as unknown as { questAudioStarts: number[] }).questAudioStarts)
  await page.goto('#/quests')
  await page.getByLabel('C++ code').fill('void loop(){for(int i=0;i<3;i++){}} int f(int n){if(n==0)return 0;return n+f(n-1);}')
  await page.getByRole('button',{name:'Analyse code'}).click()
  await expect(page.getByRole('checkbox')).toHaveCount(2)
  await page.getByRole('button',{name:'Accept quest'}).click()
  await page.getByRole('link',{name:'Begin trial'}).first().click()
  for (const topic of ['loops','recursion'] as const) {
    await expect(page.locator('.game-frame')).toBeFocused()
    await page.keyboard.press('d')
    await expect(page.locator('.prop-label-near')).toHaveText('Read the sign')
    await page.keyboard.press('Space')
    const discovery = await displayedProgram(page,topic)
    await completeGame(page,discovery)
    await page.getByRole('button',{name:'Start Challenge 2',exact:true}).click()
    await completeGame(page,await displayedProgram(page,topic))
    if (topic === 'loops') {
      await page.getByRole('button',{name:'Practise again',exact:true}).click()
      await page.getByRole('button',{name:'Read the sign'}).click()
      await completeGame(page,await displayedProgram(page,topic))
      await page.getByRole('button',{name:'Start Challenge 2',exact:true}).click()
      await completeGame(page,await displayedProgram(page,topic))
      await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mindtrace:v1')!).quests[0].stages[0].runIds.length)).toBe(2)
    }
    await page.getByRole('button',{name:'Start final assessment',exact:true}).click()
    await expect(page).toHaveURL(/#\/transfer\/.*\?quest=[^&]+&stage=.+/)
    const beforeAssessment = audio.length
    const soundsBeforeAssessment = (await started()).length
    const trial = getTrial(topic==='loops'?'loops.for.basic':'recursion.basic')!
    for (let index=0;index<3;index++) {
      await expect(page.getByRole('heading',{name:'Final assessment '+(index+1)+' of 3'})).toBeVisible()
      await expect(page.locator('canvas')).toHaveCount(0)
      if (index === 0) {
        await page.keyboard.press('w')
        await page.keyboard.press('e')
        await expect(page.getByRole('radio', { checked: true })).toHaveCount(0)
      }
      const code=(await page.locator('.line-text').allTextContents()).map(line=>line.trim()).join('\n')
      const item=trial.assessment(discovery.config).find(item=>item.code.map(line=>line.trim()).join('\n')===code)!
      expect(item).toBeDefined()
      await page.getByRole('radio',{name:item.answers[item.correct],exact:true}).check()
      expect(audio).toHaveLength(beforeAssessment)
      expect(await started()).toHaveLength(soundsBeforeAssessment)
      await page.getByRole('button',{name:index===2?'Submit and view report':'Submit and continue',exact:true}).click()
    }
    await expect(page.getByText('3 / 3 correct')).toBeVisible()
    const completion = topic === 'loops' ? ['trial'] : ['trial', 'quest']
    await expect.poll(() => audio.filter((cue) => cue === 'trial' || cue === 'quest')).toEqual(completion)
    await expect.poll(async () => (await started()).filter((duration) => duration > 0.85 && duration < 1.2))
      .toEqual([expect.closeTo(topic === 'loops' ? 0.906 : 1.119, 2)])
    await expect(page).toHaveURL(/#\/results\/.*\?quest=[^&]+&stage=.+/)
    await page.reload()
    await expect(page.getByText('3 / 3 correct')).toBeVisible()
    expect(audio.filter((cue) => cue === 'trial' || cue === 'quest')).toEqual(completion)
    if (topic==='loops') await page.getByRole('link',{name:'Next trial',exact:true}).click()
  }
  await page.getByRole('link',{name:'Return to quest',exact:true}).click()
  await expect(page.getByText('2 of 2 trials complete.')).toBeVisible()
  await page.reload()
  await expect(page.getByText('2 of 2 trials complete.')).toBeVisible()
  await page.screenshot({path:info.outputPath('quest-complete-desktop.png'),fullPage:true})
  await page.getByRole('link',{name:'View session report'}).first().click()
  await expect(page.getByText('3 / 3 correct')).toBeVisible()
  expect(audio.filter((cue) => cue === 'trial' || cue === 'quest')).toEqual(['trial', 'quest'])
  await page.getByRole('link',{name:'Return to quest',exact:true}).click()
  await page.getByRole('link', { name: /My Learning/ }).click()
  const history = page.getByRole('list', { name: 'Concept-practice quests' })
  await expect(history).toContainText('2 of 2 trials complete')
  await history.getByText('Trial progress and learning evidence').click()
  await history.getByRole('link', { name: 'View session report' }).first().click()
  await expect(page.getByText('3 / 3 correct')).toBeVisible()
  await page.getByRole('link',{name:'Return to quest',exact:true}).click()
  page.on('dialog',dialog=>dialog.accept())
  await page.getByRole('button',{name:'Delete quest',exact:true}).click()
  await expect.poll(()=>page.evaluate(()=>JSON.parse(localStorage.getItem('mindtrace:v1')!).quests.length)).toBe(0)
  expect(await page.evaluate(()=>JSON.parse(localStorage.getItem('mindtrace:v1')!).reports.some((report:{completed:boolean})=>report.completed))).toBe(true)
})

test('E43 worker enforces depth, AST size, binary and UTF-8 input limits',async ({page})=>{
  await page.goto('#/quests')
  for (const source of ['void f(){'+'{'.repeat(70)+';'+ '}'.repeat(70)+'}', ';'.repeat(1100), 'void f(){\u0000}']) {
    await page.getByLabel('C++ code').fill(source)
    await page.getByRole('button',{name:'Analyse code'}).click()
    await expect(page.getByRole('status')).toHaveText(/too complex|UTF-8/)
    await expect(page.getByRole('button',{name:'Accept quest'})).toHaveCount(0)
  }
  await page.getByLabel('Or choose a .cpp file').setInputFiles({name:'invalid.cpp',mimeType:'text/plain',buffer:Buffer.from([0xff,0xfe,0x00])})
  await expect(page.getByRole('status')).toHaveText(/UTF-8/)
})

test('E45 unavailable browser storage gives a recovery without a phantom quest',async ({page})=>{
  await page.addInitScript(()=>{Storage.prototype.setItem=()=>{throw new Error('blocked')}})
  await page.goto('#/quests')
  await page.getByLabel('C++ code').fill('void f(){while(true){}}')
  await page.getByRole('button',{name:'Analyse code'}).click()
  await page.getByRole('button',{name:'Accept quest'}).click()
  await expect(page.getByRole('status')).toContainText('could not save')
  await expect(page.getByRole('link',{name:'Begin trial'})).toHaveCount(0)
  await page.getByRole('link',{name:'Choose a world'}).click()
  await expect(page.getByRole('link',{name:'Enter Loopwood Forest'})).toBeVisible()
})

import { createSession, makeReport } from '../src/session/controller'
import { selectAssessment } from '../src/learning/assessment'

test('E45 quest-specific incomplete, unavailable and evicted history survive Back and clear',async ({page})=>{
  const first=makeReport(createSession('loops','incomplete-quest-run'))
  const second={...makeReport(createSession('recursion','unavailable-quest-run')),assessment:selectAssessment('recursion',0,[],undefined,[],[],[])}
  const span={startByte:0,endByte:10,startLine:1,endLine:1}
  const quest={version:1,id:'status-quest',title:'Status quest',language:'cpp',fidelity:'concept-practice',partial:false,stages:[
    {id:'first',trialId:'loops.for.basic',spans:[span],runIds:[first.runId]},
    {id:'second',trialId:'recursion.basic',spans:[span],runIds:[second.runId]},
    {id:'third',trialId:'recursion.tail',spans:[span],runIds:['evicted-run']},
  ]}
  await page.addInitScript((data)=>{if(!sessionStorage.getItem('quest-status-seeded')){localStorage.setItem('mindtrace:v1',data);sessionStorage.setItem('quest-status-seeded','yes')}},JSON.stringify({schemaVersion:1,reports:[first,second],quests:[quest]}))
  await page.goto('#/quests?quest=status-quest')
  await expect(page.getByText(/Loopwood Forest · Incomplete/)).toBeVisible()
  await expect(page.getByText(/Recursive Depths · Assessment unavailable/)).toBeVisible()
  await expect(page.getByText(/Recursive Depths · History unavailable/)).toBeVisible()
  await page.getByRole('link',{name:'View session report'}).first().focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading',{name:'Assessment not started'})).toBeVisible()
  await page.goBack()
  await expect(page.getByRole('heading',{name:'Status quest'})).toBeVisible()
  await page.getByRole('link',{name:'View session report'}).nth(1).click()
  await expect(page.getByRole('heading',{name:'Assessment unavailable'})).toBeVisible()
  await page.getByText('Progress tools',{exact:true}).click()
  await page.getByRole('button',{name:'Clear local progress'}).click()
  await page.getByRole('button',{name:'Clear saved data'}).click()
  await page.goto('#/journal?view=quests')
  await expect(page.getByRole('link',{name:'Status quest'})).toHaveCount(0)
  await expect(page.getByText(/No saved quests yet/)).toBeVisible()
})
test('E43 cancelling a waiting worker releases the creator',async({page})=>{
  await page.route('**/*.wasm',()=>{})
  await page.goto('#/quests')
  await page.getByLabel('C++ code').fill('while(true){}')
  await page.getByRole('button',{name:'Analyse code'}).click()
  await page.getByRole('button',{name:'Cancel analysis'}).click()
  await expect(page.getByRole('status')).toHaveText('Analysis cancelled.')
  await expect(page.getByRole('button',{name:'Analyse code'})).toBeEnabled()
})
