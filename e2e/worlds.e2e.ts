import { expect, test } from './fixtures'
import type { Page } from '@playwright/test'

const action = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const game = (page: Page) => page.getByLabel('Game room. Move with arrows or WASD. Interact with E or Space.', { exact: true })

async function approachNorthGate(page: Page, label: string, eastSteps = 9) {
  for (const [key, count] of [['ArrowUp', 5], ['ArrowRight', eastSteps]] as const) {
    for (let step = 0; step < count; step++) {
      await page.keyboard.press(key)
      // One key press per 115 ms tile interpolation.
      await page.waitForTimeout(175)
    }
  }
  await expect(page.locator('.prop-label-near')).toHaveText(label)
}

async function keyAction(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).focus()
  await page.keyboard.press('Enter')
}

async function enter(page: Page, name: string) {
  await page.goto('./')
  await page.getByRole('link', { name: `Enter ${name}` }).click()
  await page.getByRole('link', { name: name === 'Loopwood Forest' ? 'Start Basic For Loops' : 'Start Basic Recursion' }).click()
  await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('.prop-label')).toHaveText('Read the sign')
  await expect(game(page)).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.prop-label-near')).toHaveText('Read the sign')
  await page.keyboard.press('e')
  await expect(page.getByText('Step 1 of', { exact: false })).toBeVisible()
}

test('world selection renders the two licensed room previews', async ({ page }, info) => {
  await page.goto('./')
  await expect(page.getByRole('heading', { name: 'Choose a concept to practise' })).toBeVisible()
  await expect.poll(() => page.locator('.world-art').evaluateAll((art) => art.every((item) =>
    item instanceof HTMLImageElement && item.complete && item.naturalWidth === 320))).toBe(true)
  await page.screenshot({ path: info.outputPath('worlds.png'), fullPage: true })
  await page.goto('./#/play/pointers')
  await expect(page).toHaveURL(/#\/topics$/)
  await expect(page.getByRole('status')).toHaveText('That world is unavailable. Choose one of the worlds below.')
})

test('Loopwood plays through a boundary repair and finishes with sum 6', async ({ page }, info) => {
  const errors: string[] = []
  page.on('pageerror', (error) => errors.push(error.message))
  await enter(page, 'Loopwood Forest')
  await page.screenshot({ path: info.outputPath('loopwood.png'), fullPage: true })
  const canvas = page.locator('canvas')
  const box = await canvas.boundingBox()
  if (!box) throw new Error('Room canvas did not render')
  await canvas.click({ position: { x: box.width * 14.5 / 20, y: box.height * 4.5 / 12 } })
  await expect(page.getByRole('status')).toHaveText('Move next to this object.')
  await expect(page.getByText('Step 1 of 10')).toBeVisible()
  await approachNorthGate(page, 'Run body')
  await page.keyboard.press('e')
  await action(page, 'sum = 1')
  await action(page, 'i = 2')
  await action(page, 'Run body')
  await action(page, 'sum = 3')
  await action(page, 'i = 3')
  await action(page, 'Exit loop')
  await expect(page.getByRole('heading', { name: 'Check your reasoning' })).toBeFocused()
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('e')
  await page.keyboard.press('Space')
  await expect(page.getByText('Is 3 <= 3 true?', { exact: true })).toBeVisible()
  await expect(page.locator('.variables dd')).toHaveText(['3', '3', '2'])
  await action(page, 'False')
  await expect(page.getByText('3 <= 3 → body', { exact: true })).toBeVisible()
  await page.screenshot({ path: info.outputPath('loopwood-repair.png'), fullPage: true })
  await action(page, 'Try again')
  await expect(game(page)).toBeFocused()
  await page.keyboard.press('a')
  await expect(page.locator('.prop-label-near')).toHaveCount(0)
  await page.keyboard.press('d')
  await expect(page.locator('.prop-label-near')).toHaveText('Run body')
  await action(page, 'Run body')
  await action(page, 'sum = 6')
  await action(page, 'i = 4')
  await action(page, 'Exit loop')
  await expect(page.getByRole('heading', { name: 'Discovery checkpoint' })).toBeFocused()
  await expect(page.locator('.checkpoint-scene strong')).toHaveText('6')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('e')
  await expect(page.getByRole('heading', { name: 'Discovery checkpoint' })).toBeFocused()
  await expect(page.locator('canvas')).toHaveCount(0)
  await page.getByRole('button', { name: /^Start (personalised practice|Challenge 2)$/ }).click()
  await expect(game(page)).toBeFocused()
  await approachNorthGate(page, 'Run body', 10)
  expect(errors).toEqual([])
})

test('Recursive Depths repairs a skipped caller and ignored return value', async ({ page }, info) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await enter(page, 'Recursive Depths')
  await approachNorthGate(page, 'Descend')
  await page.keyboard.press('Space')
  for (const label of ['f(2)', 'Descend', 'f(1)', 'Descend', 'f(0)', 'Base altar', 'Return 0']) {
    await keyAction(page, label)
  }
  await expect(page.locator('.frames li code')).toHaveText(['f(3)', 'f(2)', 'f(1)', 'f(0)'])
  await page.screenshot({ path: info.outputPath('recursion.png'), fullPage: true })
  await keyAction(page, 'f(3)')
  await keyAction(page, 'An older waiting caller')
  await expect(page.getByText('f(0) → f(1) carries 0', { exact: true })).toBeVisible()
  await keyAction(page, 'Try again')
  await keyAction(page, 'f(1)')
  await keyAction(page, 'Return 1')
  await keyAction(page, 'f(2)')
  await keyAction(page, 'Return 2')
  await keyAction(page, 'Local n alone')
  await expect(page.getByText('2 + 1 → 3', { exact: true })).toBeVisible()
  await keyAction(page, 'Try again')
  await keyAction(page, 'Return 3')
  await keyAction(page, 'Return 6')
  await expect(page.getByRole('heading', { name: 'Discovery checkpoint' })).toBeFocused()
  await expect(page.locator('.checkpoint-scene strong')).toHaveText('6')
})

test('narrow layout keeps controls available and guards leaving a live run', async ({ page }, info) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('./#/play/loops')
  await expect(game(page)).toBeFocused()
  await page.getByRole('button', { name: 'Read the sign', exact: true }).focus()
  await page.keyboard.down('Enter')
  await expect(page.getByText('Step 1 of 10')).toBeVisible()
  await page.keyboard.down('Enter')
  await page.keyboard.up('Enter')
  await expect(page.getByText('Step 1 of 10')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Move right' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
  await page.screenshot({ path: info.outputPath('narrow.png'), fullPage: true })
  await action(page, 'Pause')
  await expect(page.getByRole('dialog', { name: 'Game paused' })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('link', { name: 'Trials' }).click()
  await expect(page.getByRole('dialog', { name: 'Leave this world?' })).toBeVisible()
  await action(page, 'Keep playing')
  await expect(page.getByText('Step 1 of 10')).toBeVisible()
  await action(page, 'Audio')
  await page.getByRole('checkbox', { name: 'Sound effects', exact: true }).check()
  await expect(page.getByRole('checkbox', { name: 'Music', exact: true })).toBeChecked()
  await action(page, 'Back to room')
  await action(page, 'Pause')
  await action(page, 'Restart')
  await action(page, 'Restart challenge')
  await expect(page.getByText('Orientation', { exact: true })).toBeVisible()
  await expect(game(page)).toBeFocused()
  await page.evaluate(() => window.scrollTo(0, 0))
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.prop-label-near')).toHaveText('Read the sign')
  await page.keyboard.press('Space')
  await expect(page.getByText('Step 1 of 10')).toBeVisible()
  expect(await page.evaluate(() => window.scrollY)).toBe(0)
})

test('room shortcuts work after a click and Tab keeps native button activation', async ({ page }) => {
  await page.goto('./#/play/loops')
  await expect(game(page)).toBeFocused()
  await page.keyboard.press('Tab')
  await expect(page.getByRole('button', { name: 'Move up', exact: true })).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByRole('button', { name: 'Read the sign', exact: true })).toBeVisible()
  await page.keyboard.press('ArrowDown')
  await action(page, 'Read the sign')
  await expect(page.getByRole('button', { name: 'Run body', exact: true })).toBeFocused()
  await approachNorthGate(page, 'Run body', 10)
  await page.keyboard.press('Space')
  await expect(page.getByText('Step 2 of 10')).toBeVisible()
  await expect(page.getByText('Step 3 of 10')).toHaveCount(0)
})

test('held movement stops on release, window blur, visibility changes and focus changes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.goto('./#/play/recursion')
  await expect(game(page)).toBeFocused()
  const near = page.locator('.prop-label-near')
  await page.keyboard.press('d')
  await expect(near).toHaveText('Read the sign')

  await page.keyboard.down('ArrowUp')
  await expect(near).toHaveCount(0)
  await page.waitForTimeout(360)
  await page.keyboard.up('ArrowUp')
  await page.waitForTimeout(260)
  let returnSteps = 0
  while (returnSteps < 8 && await near.count() === 0) {
    await page.keyboard.press('ArrowDown')
    returnSteps++
    await page.waitForTimeout(160)
  }
  expect(returnSteps).toBeGreaterThan(1)
  expect(returnSteps).toBeLessThan(8)
  await page.waitForTimeout(260)
  await expect(near).toHaveText('Read the sign')

  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(260)
  await expect(near).toHaveCount(0)
  await page.keyboard.press('ArrowDown')
  await expect(near).toHaveText('Read the sign')

  for (const interrupt of [
    () => page.evaluate(() => window.dispatchEvent(new Event('blur'))),
    () => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))),
    () => page.getByRole('button', { name: 'Help', exact: true }).focus(),
  ]) {
    await page.keyboard.down('w')
    await interrupt()
    await page.waitForTimeout(320)
    await page.keyboard.up('w')
    await page.keyboard.press('s')
    await expect(near).toHaveText('Read the sign')
  }
})

test('pause and help block movement and restore controls when dismissed', async ({ page }) => {
  await page.goto('./#/play/loops')
  await expect(game(page)).toBeFocused()
  const near = page.locator('.prop-label-near')
  for (const dialog of ['Game paused', 'Adventurer’s Guide']) {
    if (dialog === 'Game paused') await page.keyboard.press('Escape')
    else await action(page, 'Help')
    await expect(page.getByRole('dialog', { name: dialog })).toBeVisible()
    await page.keyboard.down('d')
    await page.keyboard.press('e')
    await expect(near).toHaveCount(0)
    if (dialog === 'Game paused') await action(page, 'Resume')
    else await page.keyboard.press('Escape')
    await expect(game(page)).toBeFocused()
    await page.keyboard.down('d')
    await page.keyboard.up('d')
    await expect(near).toHaveCount(0)
    await page.keyboard.press('d')
    await expect(near).toHaveText('Read the sign')
    await page.keyboard.press('a')
    await expect(near).toHaveCount(0)
  }
})
