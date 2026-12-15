import { expect, test } from './fixtures'
import { exampleIds, questExamples } from '../src/quests/examples'

test('E91 E92 creator fits narrow screens and launches all three examples without losing a draft', async ({ page, baseURL }, info) => {
  const wasm: string[] = []
  page.on('response', (response) => { if (response.ok() && response.url().endsWith('.wasm')) wasm.push(response.url()) })
  await page.goto('./#/quests')
  await expect(page.getByText('Turn your C++ code into a playable adventure.')).toBeVisible()
  const editor = page.getByRole('textbox', { name: 'C++ code' })
  await editor.fill('int preservedDraft = 12;')
  for (const [width, height] of [[1440, 900], [375, 812], [320, 640], [812, 375]]) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(editor).toBeVisible()
    await page.screenshot({ path: info.outputPath('quest-creator-' + width + '.png'), fullPage: true })
  }
  for (const id of exampleIds) {
    const { title } = questExamples[id]
    const start = Date.now()
    const before = wasm.length
    await page.getByRole('button', { name: 'Play ' + title, exact: true }).click()
    await expect(page).toHaveURL(/#\/play\/custom-quest$/)
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.locator('canvas')).toBeVisible()
    expect(wasm.slice(before).every((url) => url.startsWith(baseURL!))).toBe(true)
    info.annotations.push({ type: 'example launch', description: title + ': ' + (Date.now() - start) + ' ms' })
    await page.getByRole('link', { name: /Personal Quests/ }).click()
    await page.getByRole('button', { name: 'Leave quest', exact: true }).click()
    await expect(editor).toHaveValue('int preservedDraft = 12;')
  }
  expect(wasm.length).toBeGreaterThanOrEqual(2)
  const view = page.getByLabel('View code for The Hidden Treasure')
  await view.focus()
  await page.keyboard.press('Enter')
  await expect(page.locator('.quest-example-code[open] pre')).toHaveText(questExamples.treasure.source)
  const edit = page.getByRole('button', { name: 'Edit in creator' })
  page.once('dialog', (dialog) => dialog.dismiss())
  await edit.click()
  await expect(editor).toHaveValue('int preservedDraft = 12;')
  page.once('dialog', (dialog) => dialog.accept())
  await edit.click()
  await expect(editor).toHaveValue(questExamples.treasure.source)
  await expect(editor).toBeFocused()
  await page.getByRole('button', { name: 'Analyse code' }).click()
  await expect(page.getByRole('button', { name: 'Play your code', exact: true })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Practise concepts' })).toBeVisible()
})

test('E95 distinguishes unsupported C++, undefined execution, limits and invalid syntax', async ({ page }) => {
  await page.goto('./#/quests')
  const editor = page.getByRole('textbox', { name: 'C++ code' })
  const preview = page.getByRole('region', { name: 'Play your code' })
  const analyse = page.getByRole('button', { name: 'Analyse code' })
  for (const [source, title] of [
    ['int f(int* p){return *p;}\nint main(){return 0;}', 'Pointer parameters are outside exact play'],
    ['int a[2]={1,2};\nint n=a[2];', 'This operation has no defined result'],
    ['int n=0;\nwhile(n<7) ++n;', 'This code exceeds the exact-play limit'],
  ]) {
    await editor.fill(source)
    await analyse.click()
    await expect(preview).toContainText(title)
    await expect(preview).toContainText(/line [12]/)
    await expect(page.getByRole('button', { name: 'Play your code', exact: true })).toHaveCount(0)
  }
  await expect(page.getByRole('checkbox', { name: 'While Loops' })).toBeVisible()
  await editor.fill('int done=0;\nint broken = ;')
  await analyse.click()
  await expect(page.getByRole('status')).toContainText(/syntax.*line 2/i)
  await expect(editor).toHaveAttribute('aria-invalid', 'true')
  await expect(page.getByRole('button', { name: 'Play The Hidden Treasure' })).toBeEnabled()
})
