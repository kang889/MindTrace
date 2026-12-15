import { expect, test } from './fixtures'
import type { Page } from '@playwright/test'
import { worlds } from '../src/content/worlds'
import { assessmentForms } from '../src/content/assessmentForms'
import { trials } from '../src/engine/concepts/registry'
import type { Session } from '../src/session/controller'
import { createSession, getStep, makeReport, reduceSession } from '../src/session/controller'
import { progressKey } from '../src/storage/progress'

const notes = (page: Page) => page.getByRole('region', { name: 'Field notes' })
const statusGroup = (page: Page, label: string, count: number) =>
  notes(page).getByRole('region', { name: `${label} (${count})`, exact: true })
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

test('E42 explores all sixteen trials by keyboard and starts the selected trial from mobile', async ({ page }, info) => {
  await page.goto('./#/topics')
  const journal = page.getByRole('link', { name: 'My Learning Adventurer’s Journal' })
  await expect(journal).toBeInViewport()
  await page.screenshot({ path: info.outputPath('menu-learning-desktop.png'), fullPage: true })
  for (const { topic: world, name: title, concept } of Object.values(worlds)) {
    await page.getByRole('link', { name: `Enter ${title}` }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(new RegExp(`#/trials/${world}$`))
    await expect(page.getByRole('heading', { name: concept, level: 1, exact: true })).toBeFocused()
    await page.goBack()
  }
  await journal.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Adventurer’s Journal' })).toBeFocused()
  expect(await page.evaluate(async () => (await document.fonts.load('16px Silkscreen')).some((font) => font.status === 'loaded'))).toBe(true)
  const chapters = Object.values(worlds)
  for (const [index, { topic: world, name, folder }] of chapters.entries()) {
    const tab = page.getByRole('tab', { name })
    if (index > 0) {
      await page.getByRole('tab', { name: chapters[index - 1].name }).focus()
      await page.keyboard.press('ArrowRight')
      await expect(tab).toBeFocused()
    }
    await expect(tab).toHaveAttribute('aria-selected', 'true')
    const image = page.getByRole('tabpanel', { name }).locator('img')
    await expect(image).toHaveJSProperty('naturalWidth', 320)
    await expect(image).toHaveAttribute('src', new RegExp(`/assets/${folder}/preview.png$`))
    await expect(page.getByRole('list', { name: 'Trial index' }).getByRole('button')).toHaveCount({ loops: 6, recursion: 4, arrays: 3, memory: 3 }[world])
    for (const trial of trials.filter((trial) => trial.world === world)) {
      const button = trialButton(page, trial.title)
      await button.focus()
      await page.keyboard.press('Space')
      await expect(button).toHaveAttribute('aria-pressed', 'true')
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(1)
      await expect(statusGroup(page, 'Not assessed', trial.skills.length).getByRole('listitem')).toHaveCount(trial.skills.length)
      await expect(notes(page).locator('.journal-status i')).toHaveCount(1)
      await expect(page.getByRole('link', { name: /View session report/ })).toHaveCount(0)
    }
  }
  await page.getByRole('tab', { name: 'Recursive Depths' }).click()
  await trialButton(page, 'Branching Recursion').click()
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
  await page.goto('./#/topics')
  await expect(page.getByRole('link', { name: 'Latest learning report' })).toHaveCount(0)
  await page.setViewportSize({ width: 375, height: 812 })
  await expect(page.getByRole('link', { name: 'My Learning Adventurer’s Journal' })).toBeInViewport()
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({ path: info.outputPath('menu-learning-375.png'), fullPage: true })
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.goto('./#/journal?world=loops&trial=recursion.linear.advanced')
  await expect(trialButton(page, 'Basic For Loops')).toContainText('Assessment complete')
  await expect(trialButton(page, 'Basic For Loops')).toHaveAttribute('aria-pressed', 'true')
  await expect(notes(page).getByRole('region').first()).toContainText('Accumulation')
  const demonstrated = notes(page).getByRole('region', { name: /^Understanding demonstrated \(\d+\)$/ })
  await expect(demonstrated).toBeVisible()
  const demonstratedCount = await demonstrated.getByRole('heading', { level: 5 }).count()
  await expect(demonstrated).toHaveAccessibleName(`Understanding demonstrated (${demonstratedCount})`)
  const evidence = demonstrated.locator('summary').first()
  const evidenceList = evidence.locator('..').getByRole('list', { includeHidden: true })
  await expect(evidenceList).toBeHidden()
  await evidence.focus()
  await page.keyboard.press('Enter')
  await expect(evidenceList).toBeVisible()
  await page.keyboard.press('Enter')
  await page.screenshot({ path: info.outputPath('journal-loopwood-desktop.png'), fullPage: true })
  await page.getByRole('tab', { name: 'Recursive Depths' }).click()
  await expect(trialButton(page, 'Advanced Linear Recursion')).toContainText('Session incomplete')
  await expect(statusGroup(page, 'Needs more practice', 1).getByRole('heading', { level: 5 })).toHaveCount(1)
  await expect(notes(page).getByText(/including zero in the base case/)).toBeVisible()
  await expect(notes(page).getByText('What to practise:')).toHaveCount(1)
  await expect(notes(page).getByText(/A condition such as n <= 1 is true for values below 1 as well, including 0\./)).toBeVisible()
  const unchecked = statusGroup(page, 'Not assessed', 3).getByRole('listitem')
  await expect(unchecked).toHaveCount(3)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(1280)
  await page.screenshot({ path: info.outputPath('journal-depths-desktop.png'), fullPage: true })
  await page.setViewportSize({ width: 375, height: 812 })
  await page.reload()
  await expect(unchecked).toHaveCount(3)
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({ path: info.outputPath('journal-depths-375.png'), fullPage: true })
  const sessionReport = page.getByRole('link', { name: 'View session report for Advanced Linear Recursion' })
  await sessionReport.click()
  await expect(page).toHaveURL(/#\/results\/recursion\/recursion\.linear\.advanced\?from=journal$/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Learning report' })).toBeFocused()
  await expect(page.getByRole('heading', { name: 'Assessment not started' })).toBeVisible()
  await expect(page.getByText(/0\s*\/\s*3 submitted/)).toHaveCount(0)
  const actions = page.getByRole('navigation', { name: 'Session actions' })
  await expect(actions.getByRole('link', { name: 'My Learning' })).toBeVisible()
  await expect(actions.getByRole('link', { name: 'Play again' })).toBeVisible()
  await expect(page.getByText('No completed challenges to show yet.')).toBeHidden()
  const gameplay = page.getByText('Gameplay details', { exact: true }).locator('..')
  await gameplay.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('No completed challenges to show yet.')).toBeVisible()
  await page.screenshot({ path: info.outputPath('report-not-started-375.png'), fullPage: true })
  const reportConcepts = page.getByRole('region', { name: 'Concept results' })
  await expect(reportConcepts.getByRole('region', { name: 'Not assessed (3)' }).getByRole('listitem')).toHaveCount(3)
  await expect(reportConcepts.getByText('We haven’t tested this concept enough yet.')).toHaveCount(3)
  await expect(reportConcepts.locator('.concept-definition')).toHaveCount(4)
  await page.getByRole('link', { name: 'Back to My Learning', exact: true }).click()
  await expect(sessionReport).toBeFocused()
  await expect(trialButton(page, 'Advanced Linear Recursion')).toHaveAttribute('aria-pressed', 'true')
  await trialButton(page, 'Basic Recursion').click()
  await page.getByRole('link', { name: 'View session report for Basic Recursion', exact: true }).click()
  await expect(page.getByText('1 of 2 challenges complete.')).toBeVisible()
  await page.getByText('Gameplay details', { exact: true }).click()
  const discoveryRoom = sharedSkill.rooms[0]
  await expect(page.getByText(`${discoveryRoom.independentCorrect} / ${discoveryRoom.independentAttempts} correct on the first try without help`,
    { exact: true })).toBeVisible()
  await page.goBack()
  await expect(trialButton(page, 'Basic Recursion')).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('link', { name: 'View session report for Basic Recursion', exact: true }).click()
  await actions.getByRole('link', { name: 'My Learning' }).click()
  await expect(trialButton(page, 'Basic Recursion')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByRole('link', { name: 'View session report for Basic Recursion', exact: true })).toBeFocused()
  await trialButton(page, 'Advanced Linear Recursion').click()
  expect(await page.evaluate((key) => localStorage.getItem(key), progressKey)).toBe(saved)
  const reportTab = await context.newPage()
  await reportTab.goto('./#/results/recursion/recursion.linear.advanced')
  await expect(reportTab.getByRole('link', { name: 'Worlds', exact: true })).toBeVisible()
  await reportTab.getByRole('link', { name: 'Choose another trial' }).click()
  await expect(reportTab).toHaveURL(/#\/trials\/recursion$/)
  await reportTab.goBack()
  await reportTab.getByRole('link', { name: 'Play again', exact: true }).click()
  await expect(reportTab).toHaveURL(/#\/play\/recursion\/recursion\.linear\.advanced$/)
  await expect(reportTab.getByRole('button', { name: 'Read the sign' })).toBeVisible()
  await reportTab.goBack()
  await reportTab.getByText('Progress tools', { exact: true }).click()
  await reportTab.getByRole('button', { name: 'Clear local progress' }).click()
  await reportTab.getByRole('button', { name: 'Clear saved data' }).click()
  await expect(trialButton(page, 'Advanced Linear Recursion')).toContainText('No saved progress')
  await page.reload()
  await expect(statusGroup(page, 'Not assessed', 4).getByRole('listitem')).toHaveCount(4)
  await expect(page.getByRole('link', { name: /View session report/ })).toHaveCount(0)
})

test('E42 does not count help or familiar assessment answers as fresh understanding', async ({ page }) => {
  const run = createSession('loops', 'help-only')
  const oriented = reduceSession(run, { type: 'orient', runId: run.runId })
  const helped = reduceSession(reduceSession(oriented, { type: 'hint' }), { type: 'retry' })
  const report = { ...makeReport(commit(helped)), completed: true,
    assessment: { form: 'A', repeatedPool: true, answers: assessmentForms.loops.A.map(({ correct }) => correct) } }
  await seed(page, [report])
  await page.goto('./#/journal')
  await expect(statusGroup(page, 'Not assessed', 4).getByRole('listitem')).toHaveCount(4)
  await expect(notes(page).getByText('Challenges and questions you’ve seen before count as practice.')).toBeVisible()
  await expect(statusGroup(page, 'Not assessed', 4).getByText('We need more evidence to assess understanding.')).toBeVisible()
  await expect(notes(page).getByText('We need more evidence to assess understanding.')).toHaveCount(1)
  await expect(notes(page).getByText('We haven’t tested this concept enough yet.')).toHaveCount(0)
  await expect(notes(page).getByText(/^What to practise:/)).toHaveCount(0)
  await notes(page).locator('summary[aria-label="How we know about loop termination"]').click()
  await expect(notes(page).getByText('You used hints or guided steps during the game.')).toBeVisible()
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
  await expect(statusGroup(page, 'Not assessed', 4).getByRole('listitem')).toHaveCount(4)
  await page.getByRole('link', { name: 'View session report for Basic For Loops' }).click()
  await expect(page.getByRole('heading', { name: 'Assessment incomplete' })).toBeVisible()
  await expect(page.getByText('1 of 3 submitted')).toBeVisible()
  await expect(page.getByText('Expected answer', { exact: true })).toHaveCount(0)
  await page.getByRole('link', { name: 'Back to My Learning', exact: true }).click()
  await page.getByRole('tab', { name: 'Recursive Depths' }).click()
  await trialButton(page, 'Advanced Linear Recursion').click()
  await expect(trialButton(page, 'Advanced Linear Recursion')).toContainText('Saved progress unavailable')
  await expect(statusGroup(page, 'Not assessed', 4).getByRole('listitem')).toHaveCount(4)
})

test('E42 keeps trial navigation usable when browser storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Storage unavailable', 'SecurityError') }
  })
  await page.goto('./#/journal')
  await expect(page.getByRole('status')).toHaveText('Saved progress is unavailable in this browser.')
  await expect(statusGroup(page, 'Not assessed', 4).getByRole('listitem')).toHaveCount(4)
  await expect(page.getByRole('link', { name: 'Explore trial Basic For Loops' })).toBeVisible()
})
