import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { getTrial } from '../src/engine/concepts/registry'
import { buildProgram } from '../src/engine/generate'
import type { Comparator, LoopConfig, Program, Step } from '../src/engine/types'
import type { LearningReport } from '../src/learning/mastery'

const action = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const sourceFor = async (page: Page) => (await page.locator('.line-text').allTextContents()).join('\n')
const normalize = (code: string) => code.split('\n').map((line) => line.trim()).join('\n')

async function displayedLoop(page: Page, trialId: string) {
  await expect(page.locator('.line-text').first()).toBeVisible()
  const code = await sourceFor(page)
  const start = Number(/int i = (-?\d+)/.exec(code)![1])
  const [, compare, bound] = /i (<=|>=|<|>) (-?\d+)/.exec(code)!
  const delta = /i (\+=|-=) (\d+)/.exec(code)
  const step = delta ? Number(delta[2]) * (delta[1] === '+=' ? 1 : -1) : code.includes('i--') ? -1 : 1
  const initialSum = Number(/int sum = (-?\d+)/.exec(code)![1])
  const fixture = getTrial(trialId)!.entry(step < 0 ? 1 : 0) as LoopConfig
  return buildProgram({ ...fixture, start, bound: Number(bound), compare: compare as Comparator, step, initialSum })
}

async function playTrace(page: Page, program: Program, before?: (step: Step) => Promise<void>) {
  for (const step of program.steps) {
    await before?.(step)
    await action(page, step.decision.options.find(({ id }) => id === step.decision.expectedChoiceId)!.label)
  }
}

test('E34 shows the registered trials with shared art, keyboard navigation and legacy links', async ({ page }, info) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Enter Loopwood Forest' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Loopwood Forest' })).toBeFocused()
  await expect(page.getByRole('listitem')).toHaveCount(4)
  await page.screenshot({ path: info.outputPath('trial-picker-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 375, height: 812 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({ path: info.outputPath('trial-picker-narrow.png'), fullPage: true })
  await page.getByRole('link', { name: 'Worlds' }).click()
  await page.getByRole('link', { name: 'Enter Recursive Depths' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await page.getByRole('link', { name: 'Start Basic Recursion' }).click()
  await expect(page.locator('canvas')).toBeVisible()
  await page.goto('./#/play/recursion/loops.while')
  await expect(page.getByRole('status')).toHaveText('That trial is unavailable. Choose a trial below.')
  await page.goto('./#/play/loops')
  await expect(page.getByRole('button', { name: 'Read the sign' })).toBeVisible()
  await expect(page.getByText('Basic For Loops', { exact: true })).toBeVisible()
})

const cases = [
  ['loops.for.advanced', 'Advanced For Loops', ['L_UPDATE.ASSUME_UNIT']],
  ['loops.while', 'While Loops', ['L_WHILE.BODY_BEFORE_CHECK', 'L_WHILE.SKIP_UPDATE']],
  ['loops.do_while', 'Do-While Loops', ['L_DO.SKIP_FIRST_BODY']],
] as const

for (const [id, title, tags] of cases) {
  test(`E36–E40 ${title} repairs, adapts, replays, assesses and reloads in its own trial`, async ({ page }, info) => {
    const trial = getTrial(id)!
    await page.goto('./#/trials/loops')
    await page.getByRole('link', { name: `Start ${title}` }).click()
    await expect(page.locator('canvas')).toBeVisible()
    await expect(page.getByText('Forest circuit', { exact: true })).toBeVisible()
    await action(page, 'Read the sign')
    const entry = await displayedLoop(page, id)
    let target: string | undefined
    await playTrace(page, entry, async ({ decision }) => {
      const wrong = decision.options.find(({ mistakeTag }) => tags.some((tag) => tag === mistakeTag))
      if (target || !wrong) return
      target = wrong.mistakeTag
      await action(page, wrong.label)
      const check = decision.check!
      await action(page, check.options[check.correct === 0 ? 1 : 0])
      await expect(page.getByRole('heading', { name: 'Incorrect reasoning answer' })).toBeFocused()
      await action(page, 'Try again')
    })
    expect(tags).toContain(target)
    await expect(page.getByRole('heading', { name: 'Discovery checkpoint' })).toBeVisible()
    await action(page, 'Start Challenge 2')
    const practice = await displayedLoop(page, id)
    if (id === 'loops.do_while') await page.setViewportSize({ width: 375, height: 812 })
    await page.screenshot({ path: info.outputPath(`${id}-practice.png`), fullPage: true })
    await playTrace(page, practice)
    await expect(page.getByText('Verified without help')).toBeVisible()
    await expect(page.getByRole('radio')).toHaveCount(0)
    await action(page, 'Practise again')
    await action(page, 'Read the sign')
    const replay = await displayedLoop(page, id)
    expect(replay.code).not.toEqual(entry.code)
    expect(replay.code).not.toEqual(practice.code)
    await playTrace(page, replay)
    await action(page, 'Start Challenge 2')
    const replayPractice = await displayedLoop(page, id)
    await playTrace(page, replayPractice)
    await action(page, 'Start final assessment')

    const bank = [...new Set([trial.assessment(entry.config), trial.assessment(replay.config)].flat())]
    for (let index = 0; index < 3; index++) {
      await expect(page.getByRole('heading', { name: `Final assessment ${index + 1} of 3` })).toBeVisible()
      await expect(page.getByText('Expected answer', { exact: true })).toHaveCount(0)
      const code = normalize(await sourceFor(page))
      const question = bank.find((item) => normalize(item.code.join('\n')) === code)!
      expect(question).toBeDefined()
      await page.getByRole('radio', { name: question.answers[question.correct], exact: true }).check()
      await action(page, index === 2 ? 'Submit and view report' : 'Submit and continue')
    }
    await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
    await expect(page.getByText('3 / 3 correct')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Concept results' }).getByRole('listitem')).toHaveCount(trial.skills.length)
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1') ?? '{}').reports?.[0]?.completed)).toBe(true)
    await page.reload()
    await expect(page.getByText('3 / 3 correct')).toBeVisible()
    const records: LearningReport[] = await page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1')!).reports)
    const [latest, earlier] = records
    expect(latest.trialId).toBe(id)
    expect(earlier.trialId).toBe(id)
    expect(latest.previousRunId).toBe(earlier.runId)
    expect(new Set(records.flatMap(({ rooms }) => rooms.map(({ signature }) => signature))).size).toBe(4)
    expect(earlier.assessment).toBeUndefined()
  })
}
