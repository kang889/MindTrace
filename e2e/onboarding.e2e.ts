import { devices, expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { createSession, makeReport } from '../src/session/controller'
import { progressKey } from '../src/storage/progress'

// E60–E61: the first-run Adventurer's Guide. These tests use the plain Playwright fixture, so nothing
// dismisses the guide automatically.
const guide = (page: Page) => page.getByRole('dialog', { name: 'Adventurer’s Guide' })
const begin = (page: Page) => guide(page).getByRole('button', { name: 'Begin Adventure', exact: true })
const near = (page: Page) => page.locator('.prop-label-near')
const stored = (page: Page) => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), progressKey)

// Input: page and optional saved data | Action: seeds storage once per tab | Output: none
async function seed(page: Page, data: Record<string, unknown>) {
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem('guide-seeded')) {
      localStorage.setItem(key, value)
      sessionStorage.setItem('guide-seeded', 'yes')
    }
  }, { key: progressKey, value: JSON.stringify({ schemaVersion: 1, ...data }) })
}

// Input: page | Action: asserts the room is mounted and still at the unscored sign | Output: none
async function stillOrienting(page: Page) {
  await expect(page.locator('.game-frame canvas')).toHaveCount(1)
  await expect(page.locator('#objective-title')).toHaveText('Read the sign to begin.')
  await expect(page.locator('.objective-progress')).toHaveText('Orientation')
  await expect(near(page)).toHaveCount(0)
}

// Input: locator | Action: tries a real pointer click | Output: resolves when the guide intercepted it
const intercepted = (target: ReturnType<Page['locator']>) => expect(target.click({ timeout: 1000 })).rejects.toThrow()

test('E60 shows the guide once per browser across worlds, routes, restart and reload', async ({ page }, info) => {
  await page.goto('./')
  await page.getByRole('link', { name: 'Enter Loopwood Forest' }).click()
  await page.getByRole('link', { name: 'Start Basic For Loops' }).click()
  await expect(guide(page)).toBeVisible()
  await expect(guide(page)).toHaveCount(1)
  await expect(page.getByRole('heading', { name: 'Adventurer’s Guide' })).toBeFocused()
  for (const text of ['Read the code and choose what happens next.', 'Discover', 'Practise', 'Assessment',
    'Read the sign in your room. The Read the sign button does the same.', 'Reopen this guide anytime through Help.']) {
    await expect(guide(page).getByText(text, { exact: false }).first()).toBeVisible()
  }
  await expect(guide(page).getByText(/\d+\s*\/\s*\d+ correct|Expected answer/)).toHaveCount(0)
  await stillOrienting(page)
  await page.screenshot({ path: info.outputPath('guide-desktop.png') })
  // Rendering the guide never persists dismissal; other room writes keep the default false.
  expect((await stored(page)).tutorialSeen).not.toBe(true)

  await begin(page).click()
  await expect(guide(page)).toHaveCount(0)
  await expect(page.locator('.game-frame')).toBeFocused()
  await stillOrienting(page)
  expect((await stored(page)).tutorialSeen).toBe(true)

  // Help reopens the same guide without the first-run footer or a hint while orienting.
  await page.getByRole('button', { name: 'Help', exact: true }).click()
  await expect(guide(page)).toBeVisible()
  await expect(guide(page).getByText('First task:')).toBeVisible()
  await expect(guide(page).getByText('Reopen this guide anytime through Help.')).toHaveCount(0)
  await expect(guide(page).getByRole('button', { name: 'Show the current step with help' })).toHaveCount(0)
  await guide(page).getByRole('button', { name: 'Back to room', exact: true }).click()
  await expect(page.locator('.game-frame')).toBeFocused()
  await stillOrienting(page)

  await page.getByRole('button', { name: 'Read the sign', exact: true }).click()
  await expect(page.getByText(/Step 1 of \d+/)).toBeVisible()
  const revision = await page.getByText(/Step 1 of \d+/).textContent()
  await page.getByRole('button', { name: 'Help', exact: true }).click()
  await expect(guide(page).getByText('First task:')).toHaveCount(0)
  await expect(guide(page).getByRole('button', { name: 'Show the current step with help' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(guide(page)).toHaveCount(0)
  await expect(page.getByText(revision!)).toBeVisible()
  await expect(page.getByRole('region', { name: 'Room controls' })).toBeVisible()

  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Restart', exact: true }).click()
  await page.getByRole('button', { name: 'Restart challenge', exact: true }).click()
  await expect(page.locator('#objective-title')).toHaveText('Read the sign to begin.')
  await expect(guide(page)).toHaveCount(0)

  await page.goto('./#/play/recursion')
  await expect(page.locator('.game-frame')).toBeFocused()
  await expect(guide(page)).toHaveCount(0)
  await page.goto('./#/play/loops/loops.while')
  await expect(page.locator('.game-frame')).toBeFocused()
  await page.reload()
  await expect(page.locator('.game-frame')).toBeFocused()
  await expect(guide(page)).toHaveCount(0)
})

test('E60 Escape dismisses the guide, a direct route and Personal Quest show it once, and clearing progress resets it', async ({ page }) => {
  const report = { ...makeReport(createSession('loops', 'saved-run')) }
  const quest = { version: 1, id: 'guide-quest', title: 'Guide quest', language: 'cpp', fidelity: 'concept-practice', partial: false,
    stages: [{ id: 'stage-1', trialId: 'recursion.basic', runIds: [], spans: [{ startByte: 0, endByte: 4, startLine: 1, endLine: 1 }] }] }
  const audio = { music: false, effects: true, musicVolume: 0.5, effectsVolume: 0.7 }
  await seed(page, { reports: [report], quests: [quest], audio, exposed: { recursion: ['kept-signature'] } })
  await page.goto('./#/play/recursion?quest=guide-quest&stage=stage-1')
  await expect(guide(page)).toBeVisible()
  await expect(page.getByText('Guide quest · Return to quest')).toBeAttached()
  await page.keyboard.press('Escape')
  await expect(guide(page)).toHaveCount(0)
  const saved = await stored(page)
  expect(saved).toMatchObject({ tutorialSeen: true, audio, quests: [{ id: 'guide-quest' }] })
  expect(saved.reports.map(({ runId }: { runId: string }) => runId)).toContain('saved-run')
  expect(saved.exposed.recursion).toContain('kept-signature')

  await page.goto('./#/results/loops')
  await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
  await page.getByText('Progress tools', { exact: true }).click()
  await page.getByRole('button', { name: 'Clear local progress' }).click()
  await page.getByRole('button', { name: 'Clear saved data' }).click()
  await expect(page.getByRole('heading', { name: 'Choose a concept to practise' })).toBeVisible()
  await page.goto('./#/play/loops')
  await expect(guide(page)).toBeVisible()
})

test('E60 legacy, malformed and blocked storage keep play usable', async ({ page }) => {
  await seed(page, { sound: true, tutorialSeen: 'yes' })
  await page.goto('./#/play/loops')
  await expect(guide(page)).toBeVisible()
  await begin(page).click()
  expect((await stored(page))).toMatchObject({ sound: true, tutorialSeen: true })

  const blocked = await page.context().newPage()
  await blocked.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new DOMException('Storage unavailable', 'SecurityError') }
    Storage.prototype.setItem = () => { throw new DOMException('Storage unavailable', 'SecurityError') }
  })
  await blocked.goto('./#/play/loops')
  await expect(guide(blocked)).toBeVisible()
  await begin(blocked).click()
  await expect(blocked.locator('.game-frame')).toBeFocused()
  // Dismissal is remembered for this app lifetime even though it could not be saved.
  await blocked.getByRole('link', { name: 'Trials' }).click()
  await blocked.getByRole('link', { name: 'Start While Loops' }).click()
  await expect(blocked.locator('.game-frame')).toBeFocused()
  await expect(guide(blocked)).toHaveCount(0)
  await blocked.keyboard.press('d')
  await blocked.keyboard.press('e')
  await expect(blocked.getByText(/Step 1 of \d+/)).toBeVisible()
})

test('E60 another tab’s latest report survives the guide dismissal write', async ({ page, context }) => {
  await page.goto('./#/play/loops')
  await expect(guide(page)).toBeVisible()
  const other = await context.newPage()
  await other.goto('./#/topics')
  const report = makeReport(createSession('recursion', 'other-tab'))
  await other.evaluate(({ key, value }) => localStorage.setItem(key, value), { key: progressKey, value: JSON.stringify({ schemaVersion: 1, reports: [report] }) })
  await begin(page).click()
  expect(await stored(page)).toMatchObject({ tutorialSeen: true, reports: [{ runId: 'other-tab' }] })
})

test('E61 the open guide blocks keyboard, pointer, queued movement and action buttons', async ({ page }) => {
  await page.goto('./#/play/loops')
  await expect(guide(page)).toBeVisible()
  await expect(page.locator('.game-frame canvas')).toHaveCount(1)
  const before = await stored(page)

  await page.keyboard.down('d')
  for (const key of ['ArrowRight', 'e', 'E', ' ', 'Enter', 'w']) await page.keyboard.press(key)
  await page.waitForTimeout(300)
  // Real pointer input cannot reach the inert page behind the modal.
  await intercepted(page.locator('button[aria-label="Move right"]'))
  for (const name of ['Read the sign', 'Help', 'Pause']) await intercepted(page.locator('main button', { hasText: name }).first())
  await intercepted(page.locator('.game-frame'))
  // Script-dispatched clicks reach React but the paused room still rejects movement and commits.
  await page.locator('button[aria-label="Move right"]').dispatchEvent('click')
  await page.locator('.action-panel button', { hasText: 'Read the sign' }).dispatchEvent('click')
  await page.waitForTimeout(300)
  await expect(guide(page)).toHaveCount(1)
  await expect(page.getByRole('dialog')).toHaveCount(1)
  await stillOrienting(page)

  // Native modal containment: Tab reaches only the guide or the browser's own chrome (reported as body), never the page.
  const contained = () => page.evaluate(() => {
    const active = document.activeElement
    return !active || active === document.body || !!active.closest('dialog')
  })
  const visitedGuide: boolean[] = []
  for (let index = 0; index < 4; index++) {
    await page.keyboard.press('Tab')
    expect(await contained()).toBe(true)
    visitedGuide.push(await page.evaluate(() => !!document.activeElement?.closest('dialog')))
  }
  expect(visitedGuide).toContain(true)
  await page.keyboard.press('Shift+Tab')
  expect(await contained()).toBe(true)
  expect(await stored(page)).toEqual(before)

  await begin(page).focus()
  await page.keyboard.press('Enter')
  await expect(guide(page)).toHaveCount(0)
  await page.keyboard.up('d')
  await expect(page.locator('.game-frame')).toBeFocused()
  await page.waitForTimeout(300)
  await stillOrienting(page)
  await page.keyboard.press('d')
  await expect(near(page)).toHaveText('Read the sign')
  await page.keyboard.press('e')
  await expect(page.getByText(/Step 1 of \d+/)).toBeVisible()
})

test('E61 Space activates Begin Adventure and the guide survives a room art failure', async ({ page }) => {
  await page.route('**/assets/loopwood/room.png', (route) => route.fulfill({ status: 404 }))
  await page.goto('./#/play/loops')
  await expect(guide(page)).toBeVisible()
  await expect(page.locator('.game-message [role="alert"]')).toHaveText(/room art could not load/)
  await begin(page).focus()
  await page.keyboard.press('Space')
  await expect(guide(page)).toHaveCount(0)
  await page.getByRole('button', { name: 'Read the sign', exact: true }).click()
  await expect(page.getByText(/Step 1 of \d+/)).toBeVisible()
})

for (const [name, viewport] of [
  ['desktop', { width: 1280, height: 720 }], ['375', { width: 375, height: 812 }], ['320', { width: 320, height: 568 }],
  ['landscape', { width: 812, height: 375 }], ['landscape-320', { width: 568, height: 320 }],
] as const) {
  test(`E61 guide layout at ${name} keeps the room behind it and Begin Adventure reachable`, async ({ page }, info) => {
    await page.setViewportSize(viewport)
    await page.goto('./#/play/recursion')
    await expect(guide(page)).toBeVisible()
    await expect(page.locator('.game-frame canvas')).toHaveCount(1)
    await expect(begin(page)).toBeInViewport()
    const box = (await guide(page).boundingBox())!
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
    expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
    expect((await begin(page).boundingBox())!.height).toBeGreaterThanOrEqual(44)
    expect(await guide(page).evaluate((dialog) => dialog.scrollWidth <= dialog.clientWidth)).toBe(true)
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width)
    await page.screenshot({ path: info.outputPath(`guide-${name}.png`) })
    await begin(page).click()
    await expect(guide(page)).toHaveCount(0)
  })
}

test.describe('touch', () => {
  // defaultBrowserType cannot be set inside a describe group, so pass only the emulation fields.
  const { viewport, userAgent, deviceScaleFactor, isMobile, hasTouch } = devices['Pixel 7']
  test.use({ viewport, userAgent, deviceScaleFactor, isMobile, hasTouch })
  test('E61 touch taps dismiss the guide and on-screen arrows then move', async ({ page }) => {
    await page.goto('./#/play/loops')
    await expect(guide(page)).toBeVisible()
    await expect(page.locator('button[aria-label="Move right"]').tap({ timeout: 1000 })).rejects.toThrow()
    await expect(begin(page)).toBeInViewport()
    await begin(page).tap()
    await expect(guide(page)).toHaveCount(0)
    await expect(near(page)).toHaveCount(0)
    await page.getByRole('button', { name: 'Move right' }).tap()
    await expect(near(page)).toHaveText('Read the sign')
  })
})
