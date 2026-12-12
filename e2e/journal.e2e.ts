import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { assessmentForms } from '../src/content/assessmentForms'
import { trials } from '../src/engine/concepts/registry'
import type { Session } from '../src/session/controller'
import { createSession, getStep, makeReport, reduceSession } from '../src/session/controller'
import { progressKey } from '../src/storage/progress'

const notes = (page: Page) => page.getByRole('region', { name: 'Field notes' })
const trialButton = (page: Page, title: string) => page.getByRole('list', { name: 'Trial index' })
  .getByRole('button').filter({ has: page.getByText(title, { exact: true }) })
const advancedId = 'recursion.linear.advanced'

function commit(session: Session, choiceId = getStep(session).decision.expectedChoiceId) {
  return reduceSession(session, { type: 'commit', intent: {
    runId: session.runId, variantId: session.program.config.variantId, decisionId: getStep(session).decision.id,
    revision: session.revision, source: 'accessible-control', choiceId,
  } })
}

function discovery(trialId: string, runId: string, seed: number, mistakeTag?: string) {
  let session = reduceSession(createSession({ kind: 'curated', trialId, seed }, runId), { type: 'orient', runId })
  let missed = false
  while (session.phase === 'play' || session.phase === 'retry') {
    const { decision } = getStep(session)
    const wrong = mistakeTag && !missed && decision.options.find((choice) => choice.mistakeTag === mistakeTag)
    if (wrong) {
      session = commit(session, wrong.id)
      session = reduceSession(session, { type: 'confirm', answer: decision.check?.correct === 0 ? 1 : 0 })
      session = reduceSession(session, { type: 'retry' })
      missed = true
    }
    session = commit(session, decision.expectedChoiceId)
  }
  if (mistakeTag) expect(missed).toBe(true)
  return makeReport(session)
}

async function seed(page: Page, reports: unknown[]) {
  const raw = JSON.stringify({ schemaVersion: 1, reports })
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem('journal-fixture-seeded')) {
      localStorage.setItem(key, value)
      sessionStorage.setItem('journal-fixture-seeded', 'yes')
    }
  }, { key: progressKey, value: raw })
  return raw
}

test('E42 explores all eight trials by keyboard and starts the selected trial from mobile', async ({ page }, info) => {
  await page.goto('./#/topics')
  await page.getByRole('link', { name: 'My Learning' }).focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Adventurer’s Journal' })).toBeFocused()
  expect(await page.evaluate(async () => (await document.fonts.load('16px Silkscreen')).some((font) => font.status === 'loaded'))).toBe(true)
  for (const [world, name] of [['loops', 'Loopwood Forest'], ['recursion', 'Recursive Depths']] as const) {
    const tab = page.getByRole('tab', { name })
    if (world === 'recursion') {
      await page.getByRole('tab', { name: 'Loopwood Forest' }).focus()
      await page.keyboard.press('ArrowRight')
      await expect(tab).toBeFocused()
    }
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    const image = page.getByRole('tabpanel', { name }).locator('img')
    await expect(image).toHaveJSProperty('naturalWidth', 320)
    await expect(image).toHaveAttribute('src', new RegExp(`/assets/${world === 'loops' ? 'loopwood' : 'recursion'}/preview.png$`))
    await expect(page.getByRole('list', { name: 'Trial index' }).getByRole('button')).toHaveCount(4)
    for (const trial of trials.filter((trial) => trial.world === world)) {
      const button = trialButton(page, trial.title)
      await button.focus()
      await page.keyboard.press('Space')
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(1)
      await expect(notes(page).getByText('Not assessed', { exact: true })).toHaveCount(trial.skills.length)
      await expect(notes(page).locator('.journal-status i')).toHaveCount(trial.skills.length)
      await expect(page.getByRole('link', { name: /View latest report/ })).toHaveCount(0)
    }
  }
  await page.setViewportSize({ width: 375, height: 812 })
  const branch = trialButton(page, 'Branching Recursion')
  await branch.focus()
  const action = page.getByRole('link', { name: 'Explore trial Branching Recursion' })
  await expect(page.locator('.journal-index li').filter({ has: page.getByRole('button', { name: /Branching Recursion/ }) })
    .getByRole('article')).toHaveCount(1)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({ path: info.outputPath('journal-empty-375.png'), fullPage: true })
  await page.keyboard.press('Tab')
  await expect(action).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#\/play\/recursion\/recursion\.branching$/)
  await expect(page.getByRole('button', { name: 'Read the sign' })).toBeVisible()
})

test('E42 shows only the latest linked evidence and updates when another tab clears progress', async ({ page, context }, info) => {
  const earlier = discovery(advancedId, 'linked', 1, 'R_BASE.AS_EQUAL_ONE')
  const unrelated = discovery(advancedId, 'unrelated', 0)
  const sharedSkill = discovery('recursion.basic', 'different-trial', 0)
  const latest = { ...makeReport(createSession({ kind: 'curated', trialId: advancedId, seed: 0 }, 'latest')), previousRunId: earlier.runId }
  const duplicate = { ...earlier, evidence: [], skills: [], patterns: [] }
  const legacy = { ...discovery('loops.for.basic', 'legacy', 0, 'L_ACCUM.OVERWRITE'), trialId: undefined, trialVersion: undefined,
    schemaVersion: 1, contentVersion: 1, policyVersion: 'two-challenge-v1', completed: true,
    assessment: { form: 'A', repeatedPool: false, answers: assessmentForms.loops.A.map(({ correct }) => correct) } }
  const saved = await seed(page, [latest, unrelated, sharedSkill, earlier, duplicate, legacy])
  await page.goto('./#/journal?world=loops&trial=recursion.linear.advanced')
  await expect(trialButton(page, 'Basic For Loops')).toContainText('Assessment complete')
  await expect(trialButton(page, 'Basic For Loops')).toHaveAttribute('aria-pressed', 'true')
  await expect(notes(page).getByRole('listitem').first()).toContainText('Accumulation')
  await expect(notes(page).getByText('Understanding demonstrated', { exact: true }).first()).toBeVisible()
  await page.screenshot({ path: info.outputPath('journal-loopwood-desktop.png'), fullPage: true })
  await page.getByRole('tab', { name: 'Recursive Depths' }).click()
  await expect(trialButton(page, 'Advanced Linear Recursion')).toContainText('Session incomplete')
  await expect(notes(page).getByText('Needs more practice', { exact: true })).toBeVisible()
  await expect(notes(page).getByText(/including zero in the base case/)).toBeVisible()
  await expect(notes(page).getByText('Not assessed', { exact: true })).toHaveCount(3)
  await page.setViewportSize({ width: 375, height: 812 })
  await page.reload()
  await expect(notes(page).getByText('Not assessed', { exact: true })).toHaveCount(3)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({ path: info.outputPath('journal-depths-375.png'), fullPage: true })
  await page.getByRole('link', { name: 'View latest report for Advanced Linear Recursion' }).click()
  await expect(page).toHaveURL(/#\/results\/recursion\/recursion\.linear\.advanced$/)
  await expect(page.getByRole('heading', { name: 'Learning report' })).toBeFocused()
  await expect(page.getByRole('region', { name: 'Concept results' }).getByText('Not assessed', { exact: true })).toHaveCount(3)
  await page.getByRole('link', { name: 'My Learning' }).click()
  await expect(trialButton(page, 'Advanced Linear Recursion')).toHaveAttribute('aria-pressed', 'true')
  expect(await page.evaluate((key) => localStorage.getItem(key), progressKey)).toBe(saved)
  const reportTab = await context.newPage()
  await reportTab.goto('./#/results/recursion/recursion.linear.advanced')
  await reportTab.getByRole('button', { name: 'Clear local progress' }).click()
  await reportTab.getByRole('button', { name: 'Clear saved data' }).click()
  await expect(trialButton(page, 'Advanced Linear Recursion')).toContainText('No saved progress')
  await page.reload()
  await expect(notes(page).getByText('Not assessed', { exact: true })).toHaveCount(4)
  await expect(page.getByRole('link', { name: /View latest report/ })).toHaveCount(0)
})

test('E42 does not count help or familiar assessment answers as fresh understanding', async ({ page }) => {
  const run = createSession('loops', 'help-only')
  const oriented = reduceSession(run, { type: 'orient', runId: run.runId })
  const helped = reduceSession(reduceSession(oriented, { type: 'hint' }), { type: 'retry' })
  const report = { ...makeReport(commit(helped)), completed: true,
    assessment: { form: 'A', repeatedPool: true, answers: assessmentForms.loops.A.map(({ correct }) => correct) } }
  await seed(page, [report])
  await page.goto('./#/journal')
  await expect(notes(page).getByText('Not assessed', { exact: true })).toHaveCount(4)
  await expect(notes(page).getByText('Familiar challenges and questions count as practice.')).toBeVisible()
  await notes(page).getByText('Evidence for loop termination', { exact: true }).click()
  await expect(notes(page).getByText('Some gameplay steps used help.')).toBeVisible()
})

test('E42 labels incomplete, corrupt and evicted evidence without inferring an old result', async ({ page }) => {
  const earlier = discovery('loops.for.basic', 'evicted', 0, 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE')
  const run = createSession('loops', 'partial')
  const partial = { ...makeReport(run), previousRunId: earlier.runId, assessment: { form: 'A', repeatedPool: false, answers: [0] } }
  const fillers = Array.from({ length: 19 }, (_, i) => makeReport(createSession('recursion', `other-${i}`)))
  await seed(page, [partial, ...fillers, earlier, { corrupted: true }])
  await page.goto('./#/journal')
  await expect(page.getByRole('status')).toHaveText('Some saved progress could not be read.')
  await expect(trialButton(page, 'Basic For Loops')).toContainText('Assessment incomplete')
  await expect(page.getByText('Some earlier practice from this session is unavailable.')).toBeVisible()
  await expect(notes(page).getByText('Not assessed', { exact: true })).toHaveCount(4)
  await page.getByRole('tab', { name: 'Recursive Depths' }).click()
  await trialButton(page, 'Advanced Linear Recursion').click()
  await expect(trialButton(page, 'Advanced Linear Recursion')).toContainText('No readable progress')
  await expect(notes(page).getByText('Not assessed', { exact: true })).toHaveCount(4)
})

test('E42 keeps trial navigation usable when browser storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Storage unavailable', 'SecurityError') }
  })
  await page.goto('./#/journal')
  await expect(page.getByRole('status')).toHaveText('Saved progress is unavailable in this browser.')
  await expect(notes(page).getByText('Not assessed', { exact: true })).toHaveCount(4)
  await expect(page.getByRole('link', { name: 'Explore trial Basic For Loops' })).toBeVisible()
})
