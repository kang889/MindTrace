import { expect, test } from './fixtures'
import type { Page } from '@playwright/test'
import { trialPath } from '../src/app/trialPaths'
import { getTrial } from '../src/engine/concepts/registry'
import type { Program, Step } from '../src/engine/types'
import { progressKey } from '../src/storage/progress'
import type { LearningReport } from '../src/learning/mastery'

const cases = [
  ['arrays', 'Array Ruins', 'arrays.index', 'Array Indexing', 'void f(){int a[3]={4,7,2};int n=a[1];}'],
  ['arrays', 'Array Ruins', 'arrays.traverse', 'Array Traversal', 'void f(){int a[3]={4,7,2},sum=0;for(int i=0;i<3;i++){sum+=a[i];}}'],
  ['arrays', 'Array Ruins', 'arrays.modify', 'Array Modification', 'void f(){int a[3]={4,7,2};a[1]=5;}'],
  ['memory', 'Memory Vault', 'memory.address', 'Addresses & Dereferencing', 'void f(){int a=3;int* p=&a;*p=5;int n=*p;}'],
  ['memory', 'Memory Vault', 'memory.alias', 'Pointer Reassignment & Aliasing', 'void f(){int a=3,b=7;int* p=&a;int* q=p;p=&b;*q+=2;}'],
  ['memory', 'Memory Vault', 'memory.reference', 'References & Parameter Passing', 'void g(int& x){x=9;}void f(){int a=3;g(a);}'],
  ['loops', 'Loopwood Forest', 'loops.nested', 'Nested Loops', 'void f(){int n=0;for(int i=0;i<2;++i){for(int j=0;j<3;++j){++n;}}}'],
  ['loops', 'Loopwood Forest', 'loops.control', 'Break & Continue', 'void f(){int n=0;for(int i=0;i<5;++i){if(i==2)continue;n+=i;}}'],
] as const

const action = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const codeText = (page: Page) => page.locator('.line-text').allTextContents()
async function play(page: Page, program: Program, before?: (step: Step) => Promise<void>) {
  for (const step of program.steps) {
    await before?.(step)
    await action(page, step.decision.options.find(({ id }) => id === step.decision.expectedChoiceId)!.label)
  }
}

for (const [world, worldName, id, title, source] of cases) {
  test(`E67–E70 ${title} direct, quest and complete learning cycle`, async ({ page }, info) => {
    await page.goto('./#/topics')
    await page.getByRole('link', { name: `Enter ${worldName}` }).click()
    await page.getByRole('link', { name: `Start ${title}` }).click()
    await expect(page).toHaveURL((url) => url.hash === `#${trialPath('play', world, id)}`)
    await expect(page.locator('canvas')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Read the sign' })).toBeVisible()

    await page.goto('./#/quests')
    const mixed = id === 'memory.reference'
    const input = mixed ? `${source} void rooms(){int a[3]={4,7,2};a[0]=5;for(int i=0;i<3;i++){}} int sum(int n){if(n==0)return 0;return n+sum(n-1);}` : source
    await page.getByRole('textbox', { name: /C\+\+ code/ }).fill(input)
    await action(page, 'Analyse code')
    await expect(page.getByRole('checkbox', { name: title, exact: true })).toBeChecked()
    await action(page, 'Accept quest')
    const questUrl = page.url()
    if (mixed) {
      await expect(page.getByText('0 of 4 trials complete.')).toBeVisible()
      await expect(page.getByText('These concepts are practised separately.', { exact: false })).toBeVisible()
    }
    const stage = page.getByRole('listitem').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
    await stage.getByRole('link', { name: 'Begin trial' }).click()
    await action(page, 'Read the sign')

    const trial = getTrial(id)!
    const prior = trial.entry(0)
    const configs = trial.questionFamilies.length
      ? trial.questionFamilies.flatMap(({ generate }) => Array.from({ length: 32 }, (_, seed) => generate(seed)))
      : [prior, ...trial.candidates({ previous: prior, seed: 0, ordinal: 2, reason: 'parallel', seen: [] })]
    const programs = configs.map((config) => trial.build(config))
    const shown = async () => {
      await expect(page.locator('.line-text').first()).toBeVisible()
      const code = (await codeText(page)).join('\n')
      const found = programs.find((program) => program.code.join('\n') === code)
      expect(found, code).toBeDefined()
      return found!
    }
    const start = await shown()
    let tag: string | undefined
    await play(page, start, async ({ decision }) => {
      const wrong = decision.options.find(({ mistakeTag }) => mistakeTag)
      if (tag || !wrong?.mistakeTag) return
      tag = wrong.mistakeTag
      await action(page, wrong.label)
      const check = decision.probes?.[tag] ?? decision.check!
      if (decision.probes) await expect(page.getByRole('heading', { name: 'Check your reasoning' })).toBeVisible()
      await action(page, check.options[check.outcomes?.indexOf('supported') ?? 1])
      await expect(page.getByRole('figure', { name: 'Correct operation preview' })).toBeVisible()
      await action(page, 'Try again')
    })
    expect(tag).toBeDefined()
    await expect(page.getByRole('region', { name: 'Your next challenge' })).toContainText('Challenge 2 will check')
    await action(page, 'Start personalised practice')
    let practice = await shown()
    expect(practice.code).not.toEqual(start.code)
    if (id === 'arrays.traverse' || id === 'memory.reference' || id === 'loops.nested') {
      await page.screenshot({ path: info.outputPath(`${world}-desktop.png`), fullPage: true })
      for (const [width, height] of [[375, 812], [320, 568], [812, 375]]) {
        await page.setViewportSize({ width, height })
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        await expect(page.getByRole('region', { name: 'Live state' })).toBeVisible()
        await page.screenshot({ path: info.outputPath(`${world}-${width}.png`), fullPage: true })
      }
      await page.setViewportSize({ width: 1280, height: 720 })
    }
    await play(page, practice)
    await expect(page.getByText('Verified without help')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Practise again' })).toBeVisible()
    if (id === 'arrays.index') {
      await action(page, 'Practise again')
      await action(page, 'Read the sign')
      const replay = await shown()
      expect(replay.config.shape).not.toBe(start.config.shape)
      expect(replay.config.shape).not.toBe(practice.config.shape)
      await play(page, replay)
      await page.getByRole('button', { name: /^Start (personalised practice|Challenge 2)$/ }).click()
      practice = await shown()
      await play(page, practice)
    }
    await action(page, 'Start final assessment')
    for (let i = 1; i <= 3; i++) {
      await expect(page.getByRole('heading', { name: `Final assessment ${i} of 3` })).toBeVisible()
      await expect(page.getByText('Expected answer', { exact: true })).toHaveCount(0)
      if (trial.questionFamilies.length) await expect(page.locator('.line-text').filter({ hasText: 'void sample()' })).toBeVisible()
      const lines = (await codeText(page)).join('\n')
      const item = trial.assessment(practice.config).find(({ code }) => code.join('\n') === lines)
      expect(item, lines).toBeDefined()
      await page.getByRole('radio', { name: item!.answers[item!.correct], exact: true }).check()
      await action(page, i === 3 ? 'Submit and view report' : 'Submit and continue')
    }
    await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
    await expect(page.getByText('3 / 3 correct', { exact: true })).toBeVisible()
    const report: LearningReport = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).reports[0], progressKey)
    expect(report.trialId).toBe(id)
    expect(report.rooms).toHaveLength(2)
    expect(report.assessment).toHaveProperty('items', Array.from({ length: 3 }, () => expect.objectContaining({ fresh: true })))
    expect(await page.evaluate(({ key, input }) => localStorage.getItem(key)?.includes(input), { key: progressKey, input })).toBe(false)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
    await page.getByRole('link', { name: 'My Learning', exact: true }).click()
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.getByRole('link', { name: `View session report for ${title}` })).toBeVisible()
    if (mixed) {
      await page.goto(questUrl)
      await expect(page.getByText('1 of 4 trials complete.')).toBeVisible()
      await expect(stage.getByRole('link', { name: 'View session report' })).toBeVisible()
      await stage.getByRole('link', { name: 'View session report' }).click()
      await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
    }
  })
}
