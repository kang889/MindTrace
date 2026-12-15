import { expect, test } from './fixtures'
import type { Page } from '@playwright/test'
import { branchTrial, linearTrial, tailTrial } from '../src/content/recursiveTrials'
import { getTrial } from '../src/engine/concepts/registry'
import { buildProgram } from '../src/engine/generate'
import { signature } from '../src/engine/signature'
import { testsGap } from '../src/learning/diagnose'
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
  await expect(page.getByRole('heading', { name: 'Loops', exact: true })).toBeFocused()
  await expect(page.getByRole('listitem')).toHaveCount(6)
  await page.screenshot({ path: info.outputPath('trial-picker-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 375, height: 812 })
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({ path: info.outputPath('trial-picker-narrow.png'), fullPage: true })
  await page.getByRole('link', { name: 'Worlds' }).click()
  await page.getByRole('link', { name: 'Enter Recursive Depths' }).click()
  await expect(page.getByRole('listitem')).toHaveCount(4)
  for (const name of ['Advanced Linear Recursion', 'Tail Recursion', 'Branching Recursion']) {
    await expect(page.getByRole('link', { name: `Start ${name}` })).toBeVisible()
  }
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
    const testedTags = id === 'loops.for.advanced' && (entry.config as LoopConfig).step === -1 ? ['L_UPDATE.WRONG_DIRECTION'] : tags
    await playTrace(page, entry, async ({ decision }) => {
      const wrong = decision.options.find(({ mistakeTag }) => testedTags.some((tag) => tag === mistakeTag))
      if (target || !wrong) return
      target = wrong.mistakeTag
      await action(page, wrong.label)
      await expect(page.getByRole('figure', { name: 'Correct operation preview' })).toHaveCount(0)
      const check = decision.check!
      await action(page, check.options[check.correct === 0 ? 1 : 0])
      await expect(page.getByRole('heading', { name: 'Incorrect reasoning answer' })).toBeFocused()
      await expect(page.getByRole('figure', { name: 'Correct operation preview' })).toContainText(decision.preview)
      await action(page, 'Try again')
    })
    expect(testedTags).toContain(target)
    await expect(page.getByRole('heading', { name: 'Discovery checkpoint' })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Mistakes, help and gaps' }).getByText('Incorrect choice · Used help')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Your next challenge' })).toContainText('Challenge 2 will check')
    await action(page, 'Start personalised practice')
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
    await page.getByRole('button', { name: /^Start (personalised practice|Challenge 2)$/ }).click()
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
    await page.getByText('Detailed answer review', { exact: true }).click()
    await page.locator('.report-review summary').first().focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('How the code runs', { exact: true }).first()).toBeVisible()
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

async function displayedRecursion(page: Page, trialId: string) {
  await expect(page.locator('.line-text').first()).toBeVisible()
  const code = await sourceFor(page)
  const trace = /Trace (?:f|fib)\((\d+)(?:, (\d+))?\)/.exec(code)
  if (!trace) throw new Error('Expected a C++ recursion trace')
  const n = Number(trace[1])
  if (trialId === 'recursion.tail') return buildProgram(tailTrial(n, Number(trace[2])))
  if (trialId === 'recursion.branching') return buildProgram(branchTrial(n, Number(/return n \+ (\d+);/.exec(code)?.[1] ?? 0)))
  return buildProgram(linearTrial(n, Number(/if \(n <= 1\) return (\d+);/.exec(code)?.[1])))
}

const recursionCases = [
  ['recursion.linear.advanced', 'Advanced Linear Recursion', 1, 'R_BASE', 'R_BASE.AS_EQUAL_ONE', 1],
  ['recursion.tail', 'Tail Recursion', 0, 'R_TAIL_ARGS', 'R_TAIL_ARGS.REPLACE_ACC', 2],
  ['recursion.branching', 'Branching Recursion', 0, 'R_BRANCH_RESULT', 'R_BRANCH_RESULT.OVERWRITE_FIRST', 2],
] as const

for (const [id, title, seed, skill, mistakeTag, answer] of recursionCases) {
  test(`E51–E53 ${title} repairs, verifies, replays and reloads a new assessment`, async ({ page }, info) => {
    test.setTimeout(60_000)
    const trial = getTrial(id)!
    const gap = { skill, mistakeTag }
    await page.addInitScript((fixtureSeed) => {
      const getRandom = crypto.getRandomValues.bind(crypto)
      crypto.getRandomValues = (array) => {
        if (array instanceof Uint32Array && array.length === 1) {
          array[0] = fixtureSeed
          return array
        }
        return getRandom(array)
      }
    }, seed)
    await page.goto('./#/trials/recursion')
    const start = page.getByRole('link', { name: `Start ${title}` })
    await start.focus()
    await page.keyboard.press('Enter')
    await expect(page.locator('canvas')).toBeVisible()
    await expect(page.getByText('Temple chamber', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Read the sign' }).focus()
    await page.keyboard.press('Enter')
    const entry = await displayedRecursion(page, id)
    let diagnosed = false
    let narrow = false
    await playTrace(page, entry, async (step) => {
      const { state, decision } = step
      await expect(page.locator('.code-line[aria-current="step"] .line-number')).toHaveText(String(decision.line))
      if (id === 'recursion.branching' && state.topic === 'recursion' && state.frames[0]?.pending?.destination === 'b' && !narrow) {
        narrow = true
        await expect(page.getByText('b pending · line 4')).toBeVisible()
        await expect(page.locator('.frames li').first().getByText('a = 2', { exact: true })).toBeVisible()
        await page.setViewportSize({ width: 375, height: 812 })
        await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
        await page.screenshot({ path: info.outputPath('branch-pending-375.png'), fullPage: true })
        await page.setViewportSize({ width: 1280, height: 720 })
      }
      if (diagnosed || !testsGap(step, gap)) return
      diagnosed = true
      if (id === 'recursion.branching') {
        await expect(page.locator('.frames .frame-active').getByText(/^a = /)).toBeVisible()
        await expect(page.locator('.frames .frame-active').getByText(/^b = /)).toBeVisible()
        await expect(page.getByRole('button', { name: decision.options.find(({ id }) => id === decision.expectedChoiceId)!.label,
          exact: true })).toBeInViewport({ ratio: 0.95 })
      }
      if (id === 'recursion.tail') await expect(page.locator('.frames .frame-active code')).toHaveText('f(3, 2)')
      await page.screenshot({ path: info.outputPath(`${id}-desktop.png`), fullPage: true })
      if (id === 'recursion.tail') await page.setViewportSize({ width: 375, height: 812 })
      await action(page, decision.options.find((choice) => choice.mistakeTag === mistakeTag)!.label)
      await expect(page.getByRole('figure', { name: 'Correct operation preview' })).toHaveCount(0)
      await action(page, decision.check!.options[answer])
      await expect(page.getByRole('heading', { name: 'Incorrect reasoning answer' })).toBeFocused()
      await expect(page.getByRole('figure', { name: 'Correct operation preview' })).toContainText(decision.preview)
      await expect(page.getByText(decision.check!.corrections![answer]!)).toBeVisible()
      await expect(page.getByRole('region', { name: 'Room controls' })).toHaveCount(0)
      if (id === 'recursion.tail') await expect(page.getByRole('button', { name: 'Try again' })).toBeInViewport({ ratio: 1 })
      await page.screenshot({ path: info.outputPath(`${id}-repair.png`), fullPage: true })
      await page.getByRole('button', { name: 'Try again' }).focus()
      await page.keyboard.press('Enter')
    })
    expect(diagnosed).toBe(true)
    if (id === 'recursion.branching') expect(narrow).toBe(true)
    await expect(page.getByRole('heading', { name: 'Discovery checkpoint' })).toBeFocused()
    await expect(page.getByRole('region', { name: 'Mistakes, help and gaps' }).getByText('Incorrect choice · Used help')).toBeVisible()
    await expect(page.getByRole('region', { name: 'Your next challenge' })).toContainText('Your reasoning answer showed this difficulty in Challenge 1.')
    await action(page, 'Start personalised practice')
    const practice = await displayedRecursion(page, id)
    expect(practice.steps.some((step) => testsGap(step, gap))).toBe(true)
    await playTrace(page, practice)
    await expect(page.getByText('Verified without help')).toBeVisible()
    if (id === 'recursion.tail') {
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
      await page.screenshot({ path: info.outputPath('feedback-practice-375.png'), fullPage: true })
    }
    await action(page, 'Practise again')
    await action(page, 'Read the sign')
    const replay = await displayedRecursion(page, id)
    await playTrace(page, replay)
    await page.getByRole('button', { name: /^Start (personalised practice|Challenge 2)$/ }).click()
    const replayPractice = await displayedRecursion(page, id)
    await playTrace(page, replayPractice)
    await action(page, 'Start final assessment')

    const gameplay = [entry, practice, replay, replayPractice].map(({ config }) => signature(config))
    expect(new Set(gameplay).size).toBe(4)
    const bank = trial.assessment(entry.config)
    for (let index = 0; index < 3; index++) {
      await expect(page.getByRole('heading', { name: `Final assessment ${index + 1} of 3` })).toBeVisible()
      await expect(page.locator('canvas')).toHaveCount(0)
      await expect(page.getByText('Expected answer', { exact: true })).toHaveCount(0)
      const code = normalize(await sourceFor(page))
      const question = bank.find((item) => normalize(item.code.join('\n')) === code)!
      expect(question).toBeDefined()
      expect(gameplay).not.toContain(question.signature)
      if (!index) expect(question.tags).toContain(mistakeTag)
      await page.getByRole('radio', { name: question.answers[question.correct], exact: true }).check()
      await action(page, index === 2 ? 'Submit and view report' : 'Submit and continue')
    }
    await expect(page.getByText('3 / 3 correct')).toBeVisible()
    await expect(page.getByText('Understanding demonstrated').first()).toBeVisible()
    await page.getByText('Detailed answer review', { exact: true }).click()
    await page.locator('.report-review summary').first().focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('How the code runs', { exact: true }).first()).toBeVisible()
    if (id === 'recursion.branching') await page.screenshot({ path: info.outputPath('feedback-report-desktop.png'), fullPage: true })
    await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1') ?? '{}').reports?.[0]?.completed)).toBe(true)
    await page.reload()
    await expect(page.getByText('3 / 3 correct')).toBeVisible()
    const [latest, prior]: LearningReport[] = await page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1')!).reports)
    expect(latest).toMatchObject({ trialId: id, previousRunId: prior.runId, completed: true })
    expect(prior.trialId).toBe(id)
    expect(prior.evidence).toContainEqual(expect.objectContaining({ kind: 'repair_pass', mistakeTag }))
    expect(prior.assessment).toBeUndefined()
  })
}
