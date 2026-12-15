import { expect, test } from './fixtures'
import { trialPath, trialPicker } from '../src/app/trialPaths'
import { worlds } from '../src/content/worlds'
import { trials } from '../src/engine/concepts/registry'

test('E79 opens every registered trial from concept-first navigation and keeps the homepage readable', async ({ page }, info) => {
  test.setTimeout(60_000)
  await page.goto('./')
  const start = page.getByRole('button', { name: 'Start learning', exact: true })
  const heading = page.getByRole('heading', { name: 'Choose a concept to practise' })
  const chooser = page.getByRole('region', { name: 'Choose a concept to practise' })
  await expect(page.getByText('Adaptive C++ learning adventure', { exact: true })).toBeVisible()
  await expect(page.getByText('Play the logic. Understand the code.', { exact: true })).toBeVisible()
  await expect(page.getByText('Discover your mistakes, tackle personalised challenges, and test your understanding.', { exact: true })).toBeVisible()
  const cycle = page.getByRole('region', { name: 'How MindTrace works' })
  await expect(cycle.getByRole('listitem')).toHaveText([
    /^Discover/, /^Practise/, /^Assessment/,
  ])
  await expect(cycle.locator('p')).toHaveText(['Identify learning gaps', 'Challenges based on your mistakes', 'Solve unseen code'])
  await expect(cycle.locator('.topics-stage-arrow[aria-hidden="true"]')).toHaveCount(2)
  await expect(cycle.locator('[aria-current]')).toHaveCount(0)
  await expect(chooser.getByText(`${trials.length} trials`, { exact: true })).toBeVisible()
  await expect(page.getByText(/Learner evaluation is pending/)).toBeHidden()
  await expect(page.getByText('Music', { exact: true })).toBeHidden()
  const quest = page.getByRole('region', { name: 'Personal Quests' })
  const questLink = quest.getByRole('link', { name: 'Create a quest', exact: true })
  await expect(quest.locator('p')).toHaveText([
    'Turn your code into a learning adventure.', 'Paste or upload your C++ code to find relevant trials.',
  ])
  await expect(questLink).toHaveText('Create a quest →')
  await expect(questLink).toHaveAttribute('href', '#/quests')

  for (const [name, width, height] of [['desktop', 1440, 900], ['375', 375, 812], ['320', 320, 640], ['landscape', 812, 375]] as const) {
    await page.setViewportSize({ width, height })
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await expect(start).toBeInViewport()
    expect((await start.boundingBox())!.height).toBeGreaterThanOrEqual(44)
    const questBounds = (await quest.boundingBox())!
    const linkBounds = (await questLink.boundingBox())!
    expect(linkBounds.height).toBeGreaterThanOrEqual(44)
    expect(linkBounds.x + linkBounds.width).toBeLessThanOrEqual(questBounds.x + questBounds.width)
    expect(linkBounds.y + linkBounds.height).toBeLessThanOrEqual(questBounds.y + questBounds.height)
    if (name === 'desktop') {
      expect(questBounds.height).toBeGreaterThanOrEqual(90)
      expect(questBounds.height).toBeLessThanOrEqual(110)
      await expect(questLink).toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
      const cycleHeight = (await cycle.boundingBox())!.height
      expect(cycleHeight).toBeGreaterThanOrEqual(100)
      expect(cycleHeight).toBeLessThanOrEqual(120)
      await expect(chooser.getByRole('link').first()).toBeInViewport({ ratio: .5 })
      const gold = await start.evaluate((button) => getComputedStyle(button).backgroundColor)
      await expect(cycle.getByText('Practise', { exact: true })).toHaveCSS('color', gold)
    }
    await page.screenshot({ path: info.outputPath(`positioning-home-${name}.png`), fullPage: true })
    if (width === 320) {
      const settings = page.getByText('Audio settings', { exact: true })
      await settings.focus()
      await page.keyboard.press('Enter')
      await expect(page.getByRole('checkbox', { name: 'Music', exact: true })).toBeChecked()
      await expect(page.getByRole('checkbox', { name: 'Sound effects', exact: true })).toBeChecked()
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await page.keyboard.press('Enter')
      await expect(page.getByRole('checkbox', { name: 'Music', exact: true })).toBeHidden()
    }
  }
  await page.setViewportSize({ width: 1440, height: 900 })
  const chooserBox = (await chooser.boundingBox())!
  const questBox = (await quest.boundingBox())!
  expect(questBox.y).toBeGreaterThanOrEqual(chooserBox.y + chooserBox.height)
  expect(questBox.width).toBe(chooserBox.width)
  const contrast = await start.evaluate((button) => {
    const style = getComputedStyle(button)
    const luminance = (colour: string) => colour.match(/\d+/g)!.slice(0, 3).map(Number).map((value) => {
      const channel = value / 255
      return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
    }).reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0)
    const values = [luminance(style.color), luminance(style.backgroundColor)].sort((a, b) => b - a)
    return (values[0] + 0.05) / (values[1] + 0.05)
  })
  expect(contrast).toBeGreaterThanOrEqual(4.5)
  await start.focus()
  await page.keyboard.press('Enter')
  await expect(heading).toBeFocused()
  await expect(heading).toHaveCSS('outline-style', 'solid')
  await page.keyboard.press('Tab')
  await expect(chooser.getByRole('link').first()).toBeFocused()

  for (const world of Object.values(worlds)) {
    const trialList = trials.filter((trial) => trial.world === world.topic)
    const link = chooser.getByRole('link', { name: `${world.concept} · Enter ${world.name}`, exact: true })
    await expect(link).toHaveAttribute('href', '#' + trialPicker(world.topic))
    await expect(link.getByRole('heading', { name: world.concept })).toBeVisible()
    await expect(link).toContainText(`${world.name} · ${trialList.length} trials`)
    await expect(link).toHaveAccessibleDescription(`${trialList.length} trials`)
    await expect(link.getByText(world.description, { exact: true })).toHaveCount(0)
    await link.click()
    await expect(page.getByRole('heading', { name: world.concept, level: 1 })).toBeFocused()
    await expect(page.getByText(world.description, { exact: true })).toBeVisible()
    if (world.topic === 'arrays') {
      await page.setViewportSize({ width: 320, height: 640 })
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(320)
      await page.screenshot({ path: info.outputPath('positioning-trials-320.png'), fullPage: true })
      await page.setViewportSize({ width: 1280, height: 820 })
    }
    for (const trial of trialList) {
      const entry = page.getByRole('link', { name: `Start ${trial.title}`, exact: true })
      await expect(entry).toHaveAttribute('href', '#' + trialPath('play', world.topic, trial.id))
      await entry.click()
      await expect(page.getByRole('button', { name: 'Read the sign', exact: true })).toBeVisible()
      await page.getByRole('link', { name: 'Trials', exact: true }).click()
    }
    await page.getByRole('link', { name: 'Worlds', exact: true }).click()
  }
})

test('E81 opens the real quest and Journal routes and discloses technical evidence and credits', async ({ page }) => {
  await page.goto('./')
  const createQuest = page.getByRole('link', { name: 'Create a quest', exact: true })
  await createQuest.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByLabel('C++ code')).toBeVisible()
  await page.goBack()
  await page.getByRole('link', { name: /My Learning/ }).click()
  await expect(page.getByRole('heading', { name: 'Adventurer’s Journal', exact: true })).toBeVisible()
  await page.goBack()
  const about = page.getByText('About MindTrace', { exact: true })
  await about.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText(/Learner evaluation is pending/)).toBeVisible()
  await expect(page.getByText(/without running it/)).toBeVisible()
  await expect(page.getByText(/similar challenge.*fresh practice is unavailable/)).toBeVisible()
  const repository = 'https://github.com/kang889/MindTrace'
  await expect(page.getByRole('link', { name: 'Source repository' })).toHaveAttribute('href', repository)
  for (const [label, title] of [['Technical evaluation', '# Milestone 2 verification'], ['Learning references', '# Adaptive learning implementation references'], ['Asset credits', '# Asset manifest']]) {
    const href = await page.getByRole('link', { name: label, exact: true }).getAttribute('href')
    const document = await page.request.get(new URL(href!, page.url()).href)
    expect(document.ok()).toBe(true)
    expect(await document.text()).toContain(title)
  }
  await expect(page.getByRole('link', { name: 'Art by Pixel-Boy & AAA' })).toBeVisible()
})
