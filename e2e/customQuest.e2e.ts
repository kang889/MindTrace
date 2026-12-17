import { expect, test } from './fixtures'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { Language, Parser } from 'web-tree-sitter'
import { executeCustomSource } from '../src/quests/customExecute'
import { buildProgram } from '../src/engine/generate'
import { loops } from '../src/content/loops'
import type { Comparator } from '../src/engine/types'

test.use({ hasTouch: true })

const mixed = 'int uniqueLearnerTotal=0;\nfor(int i=0;i<2;i++){\n uniqueLearnerTotal+=i;\n}'
const aliases = 'int add(int& n){n+=2;return n;}\nint main(){int a=3;int* p=&a;*p=7;return add(a);}'
const creator = (page: Page) => page.getByLabel('C++ code')
const analyse = (page: Page) => page.getByRole('button', { name: 'Analyse code' })
const exactPlay = (page: Page) => page.getByRole('button', { name: 'Play your code', exact: true })
const controls = (page: Page) => page.getByRole('region', { name: 'Room controls' })
const objective = (page: Page) => page.getByRole('region', { name: /Does the loop condition/ })
async function openCreator(page: Page) {
  await page.goto('./#/quests')
  await expect(creator(page)).toBeVisible()
}
async function trace(source: string) {
  await Parser.init()
  const parser = new Parser()
  const language = await Language.load('node_modules/tree-sitter-cpp/tree-sitter-cpp.wasm')
  parser.setLanguage(language)
  const tree = parser.parse(source)!
  try { return executeCustomSource(tree.rootNode) } finally { tree.delete(); parser.delete() }
}

test('E85 E86 E88 E89 plays exact source through the room, fresh practice, assessment and Journal recovery', async ({ page }, info) => {
  test.setTimeout(65_000)
  const sent: string[] = []
  page.on('request', (req) => { sent.push(req.url(), req.postData() ?? '') })
  await page.setViewportSize({ width: 1440, height: 900 })
  await openCreator(page)
  await creator(page).fill(mixed)
  await analyse(page).click()
  await exactPlay(page).click()
  const room = page.getByLabel('Game room.', { exact: false })
  await expect(page.locator('canvas')).toBeVisible()
  await expect(controls(page).getByRole('button', { name: 'Read the sign' })).toBeVisible()
  await room.focus()
  await page.keyboard.press('e')
  await expect(page.getByText('Step 1 of', { exact: false })).toBeVisible()
  const execution = await trace(mixed)
  let missed = false
  for (const [i, step] of execution.steps.entries()) {
    if (!missed && step.op === 'loop' && step.assessable && step.answer === false) {
      await expect(objective(page)).toBeVisible()
      const before = await page.getByRole('region', { name: 'Live state' }).innerText()
      await controls(page).getByRole('button', { name: 'True', exact: true }).click()
      await expect(controls(page).getByText(/next answer is false/)).toBeVisible()
      await expect(page.getByRole('region', { name: 'Live state' })).toHaveText(before, { useInnerText: true })
      await controls(page).getByRole('button', { name: 'Retry step' }).click()
      missed = true
    }
    if (step.op === 'loop' && i === execution.steps.findIndex(({ op }) => op === 'loop')) {
      await page.screenshot({ path: info.outputPath('custom-room-desktop.png'), fullPage: true })
      for (const [width, height] of [[375, 812], [320, 640], [812, 375]]) {
        await page.setViewportSize({ width, height })
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
        await expect(page.locator('canvas')).toBeVisible()
        await page.screenshot({ path: info.outputPath('custom-room-' + width + '.png'), fullPage: true })
      }
      await page.setViewportSize({ width: 1440, height: 900 })
    }
    const label = step.assessable ? typeof step.answer === 'boolean' ? step.answer ? 'True' : 'False' : String(step.answer) : 'Continue'
    await controls(page).getByRole('button', { name: label, exact: true }).click()
  }
  expect(missed).toBe(true)
  await expect(page.getByRole('heading', { name: 'Custom Quest complete' })).toBeFocused()
  await expect(page.getByText(/targets loop termination/i)).toBeVisible()
  await expect(page.getByText('You chose to continue after a loop condition was false.')).toBeVisible()
  await page.screenshot({ path: info.outputPath('quest-discovery.png'), fullPage: true })
  await page.setViewportSize({ width: 375, height: 812 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({ path: info.outputPath('quest-discovery-375.png'), fullPage: true })
  await page.setViewportSize({ width: 1440, height: 900 })
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.evaluate(() => {
    document.addEventListener('animationstart', (event) => {
      if (event.animationName !== 'mission-arrival') return
      const data = document.documentElement.dataset
      data.practiceMissionArrivals = String(Number(data.practiceMissionArrivals ?? 0) + 1)
    })
  })
  const practiceArrivals = () => page.evaluate(() => Number(document.documentElement.dataset.practiceMissionArrivals ?? 0))
  await page.getByRole('link', { name: 'Start practice · Basic For Loops' }).click()
  await expect(page.getByText('This authored challenge practises a concept from your run.')).toBeVisible()
  await expect.poll(practiceArrivals).toBe(1)
  await page.getByRole('button', { name: 'Read the sign', exact: true }).click()
  await expect.poll(practiceArrivals).toBe(2)
  const practiceMission = page.locator('.objective')
  await expect(practiceMission.getByText('Current Mission', { exact: true })).toBeVisible()
  await expect(practiceMission.locator('.challenge-count')).toHaveText('Challenge 2 of 2')
  await expect(practiceMission.locator('.mission-glow')).toHaveCSS('opacity', '0')
  await page.screenshot({ path: info.outputPath('mission-linked-practice.png'), fullPage: true })
  const practiceViewport = page.viewportSize()!
  for (const [width, height] of [[375, 812], [320, 640], [812, 375]]) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(practiceMission.getByRole('heading', { level: 2 })).toBeVisible()
    await expect(practiceMission.locator('.challenge-count')).toBeVisible()
    if (width === 320) await page.screenshot({ path: info.outputPath('mission-linked-practice-320.png'), fullPage: true })
  }
  await page.setViewportSize(practiceViewport)
  await expect.poll(practiceArrivals).toBe(2)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const code = (await page.locator('.line-text').allTextContents()).join('\n')
  const start = Number(/int i = (-?\d+)/.exec(code)![1])
  const [, cmp, bound] = /i (<=|>=|<|>) (-?\d+)/.exec(code)!
  const initialSum = Number(/int sum = (-?\d+)/.exec(code)![1])
  const authored = buildProgram({ ...loops.entry, start, compare: cmp as Comparator, bound: Number(bound), initialSum })
  for (const { decision } of authored.steps) {
    const correct = decision.options.find(({ id }) => id === decision.expectedChoiceId)!
    await controls(page).getByRole('button', { name: correct.label, exact: true }).click()
  }
  await page.getByRole('button', { name: 'Start final assessment' }).click()
  await expect(page.getByRole('heading', { name: /Final assessment/ })).toBeFocused()
  await expect(page.locator('.objective')).toHaveCount(0)
  for (let i = 0; i < 3; i++) {
    await page.getByRole('radio').first().check()
    await page.getByRole('button', { name: i === 2 ? 'Submit and view report' : 'Submit and continue' }).click()
  }
  await expect(page.getByRole('heading', { name: 'Learning report' })).toBeFocused()
  await expect(page.getByText(/Discovery choices are recorded separately/)).toBeVisible()
  await page.getByText('Progress tools', { exact: true }).click()
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Export my progress' }).click()])
  const exported = await readFile((await download.path())!, 'utf8')
  expect(JSON.parse(exported).customDiscoveryId).toMatch(/^[a-f0-9-]+$/)
  expect(exported).not.toContain('uniqueLearnerTotal')
  await page.getByRole('link', { name: /Custom Quest discovery/, exact: true }).last().click()
  await expect(page.getByRole('link', { name: 'View practice and assessment report' })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('link', { name: 'Re-import code' })).toBeVisible()
  const stored = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage }, state: history.state }))
  expect(stored).not.toContain('uniqueLearnerTotal')
  expect(sent.join('\n')).not.toContain('uniqueLearnerTotal')
  await page.goto('./#/journal')
  await expect(page.getByRole('tablist', { name: 'Worlds' })).toBeVisible()
  await page.getByRole('navigation', { name: 'Journal views' }).getByRole('link', { name: 'Personal Quests' }).click()
  await expect(page).toHaveURL(/view=quests/)
  await expect(page.getByRole('tablist', { name: 'Worlds' })).toHaveCount(0)
  const discoveries = page.getByRole('list', { name: 'Custom Quest discoveries' })
  await expect(discoveries.getByRole('listitem')).toHaveCount(1)
  const journal = page.getByRole('region', { name: 'Personal Quests', exact: true })
  await expect(journal.getByText('Complete', { exact: true })).toHaveCount(3)
  await expect(journal.getByText(/[0-3]\/3 correct/)).toBeVisible()
  await expect(journal.getByText(/Practice focus.*Loop termination/)).toBeVisible()
  for (const [width, height] of [[1440, 900], [375, 812], [320, 640], [812, 375]]) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({ path: info.outputPath('quest-journal-' + width + '.png'), fullPage: true })
  }
  await discoveries.getByRole('link', { name: 'Custom Quest discovery 1', exact: true }).click()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Delete discovery summary' }).click()
  const afterDelete = await page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1')!))
  expect(afterDelete.customQuests).toHaveLength(0)
  expect(afterDelete.reports.some((entry: { customDiscoveryId?: string }) => entry.customDiscoveryId)).toBe(true)
  await page.getByRole('link', { name: /My Learning/ }).click()
  await page.getByRole('link', { name: 'Practice report · Basic For Loops' }).click()
  await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
})

test('E85 E87 E89 upload parity, cancellation, exact rejection and re-import preserve concept practice', async ({ page }) => {
  await openCreator(page)
  await creator(page).fill(aliases)
  await analyse(page).click()
  const preview = page.getByRole('region', { name: 'Play your code' })
  await expect(preview.getByText(/Stack station/)).toBeVisible()
  const text = await preview.innerText()
  await page.getByLabel('Or choose a .cpp file').setInputFiles({ name: 'private.cpp', mimeType: 'text/plain', buffer: Buffer.from(aliases) })
  await analyse(page).click()
  await expect(preview).toHaveText(text, { useInnerText: true })
  await exactPlay(page).click()
  await expect(page.getByRole('heading', { name: 'Custom Quest', exact: true })).toBeVisible()
  await page.setViewportSize({ width: 375, height: 812 })
  await controls(page).getByRole('button', { name: 'Read the sign' }).tap()
  await expect(page.getByText('Stack station', { exact: true }).first()).toBeVisible()
  await expect(page.getByLabel('Game room.', { exact: false })).toContainText('Continue')
  await controls(page).getByRole('button', { name: 'Continue' }).tap()
  await expect(page.getByRole('region', { name: 'Live state' })).toContainText('main · frame 1')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Re-import your C++ code' })).toBeVisible()
  await page.getByRole('link', { name: 'Return to Personal Quests' }).click()

  await creator(page).fill('int z=0; while(z<7) ++z;')
  await analyse(page).click()
  await expect(preview).toContainText('exceeded five iterations')
  await expect(exactPlay(page)).toHaveCount(0)
  await expect(page.getByRole('checkbox', { name: 'While Loops' })).toBeVisible()
  let release!: () => void
  const delayed = new Promise<void>((resolve) => { release = resolve })
  const delayWasm = async (route: import('@playwright/test').Route) => {
    await delayed
    await route.abort().catch(() => {})
  }
  await page.route('**/*.wasm', delayWasm)
  try {
    await analyse(page).click()
    await page.getByRole('button', { name: 'Cancel analysis' }).click()
    await expect(page.getByRole('status')).toContainText('Analysis cancelled')
    await expect(preview).toHaveCount(0)
    await analyse(page).click()
    await expect(page.getByRole('status')).toContainText('Analysis took too long')
    await expect(exactPlay(page)).toHaveCount(0)
  } finally {
    release()
    await page.unroute('**/*.wasm', delayWasm)
  }
  await page.route('**/*.wasm', (route) => route.abort())
  await analyse(page).click()
  await expect(page.getByRole('status')).not.toHaveText('Reading your code…')
  await expect(exactPlay(page)).toHaveCount(0)
  await expect(page.getByRole('link', { name: 'Choose a world' })).toBeVisible()
})
