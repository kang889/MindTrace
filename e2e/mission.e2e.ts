import { expect, test } from './fixtures'
import type { Locator, Page } from '@playwright/test'

const viewports = [
  { width: 1440, height: 900 }, { width: 375, height: 812 },
  { width: 320, height: 640 }, { width: 812, height: 375 },
]
const banner = (page: Page) => page.locator('.objective')
const choices = (page: Page) => page.getByRole('region', { name: 'Room controls' })
const action = (page: Page, name: string) => choices(page).getByRole('button', { name, exact: true })

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('mindtrace:v1', JSON.stringify({
      schemaVersion: 1, tutorialSeen: true, audio: { music: false, effects: false },
    }))
  })
})

async function openCustom(page: Page, source: string) {
  await page.goto('./?mission-layout=custom#/quests')
  await page.getByRole('textbox', { name: 'C++ code' }).fill(source)
  await page.getByRole('button', { name: 'Analyse code' }).click()
  await page.getByRole('button', { name: 'Play your code', exact: true }).click()
  await expect(action(page, 'Read the sign')).toBeVisible()
}

async function checkBanner(page: Page, mission: Locator, width: number) {
  const heading = mission.getByRole('heading', { level: 2 })
  await expect(mission.getByText('Current Mission', { exact: true })).toBeVisible()
  await expect(heading).toBeVisible()
  await expect(mission.locator('img')).toHaveJSProperty('complete', true)
  expect(await mission.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect(mission.locator('.mission-glow')).toHaveCSS('animation-name', 'none')
  await expect(heading).toHaveCSS('font-size', width <= 760 ? '19px' : '24px')
  await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
  const layout = await mission.evaluate((region) => {
    const panel = region.parentElement!.querySelector('.play-grid')!
    const background = getComputedStyle(region).backgroundColor
    function luminance(rgb: string) {
      return rgb.match(/\d+/g)!.slice(0, 3).map(Number).map((value) => {
        const channel = value / 255
        return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4
      }).reduce((sum, value, index) => sum + value * [0.2126, 0.7152, 0.0722][index], 0)
    }
    const text = [...region.querySelectorAll('.mission-label, h2, .mission-description, .objective-progress, .challenge-count')]
    const light = luminance(background)
    return {
      contrast: Math.min(...text.map((element) => {
        const foreground = luminance(getComputedStyle(element).color)
        return (Math.max(foreground, light) + 0.05) / (Math.min(foreground, light) + 0.05)
      })),
      contained: text.every((element) => element.scrollWidth <= element.clientWidth + 1),
      inFlow: region.getBoundingClientRect().bottom <= panel.getBoundingClientRect().top,
    }
  })
  expect(layout.contrast).toBeGreaterThanOrEqual(4.5)
  expect(layout.contained).toBe(true)
  expect(layout.inFlow).toBe(true)
}

test('E98 Current Mission is readable at all four viewports in every world and an exact quest', async ({ page }, info) => {
  for (const topic of ['loops', 'recursion', 'arrays', 'memory']) {
    await page.setViewportSize(viewports[0])
    await page.goto('./?mission-layout=' + topic + '#/play/' + topic)
    const mission = banner(page)
    await expect(mission).toHaveAccessibleName('Read the sign to begin.')
    await expect(mission.locator('.objective-progress')).toHaveText('Orientation')
    await action(page, 'Read the sign').click()
    if (topic === 'loops') await expect(mission).toHaveAccessibleName('Which gate does the condition open?')
    await expect(mission.locator('.objective-progress')).toContainText(/Step 1 of \d+/)
    await expect(mission.locator('.challenge-count')).toHaveText('Challenge 1 of 2')
    await expect(page.locator('canvas')).toBeVisible()
    for (const viewport of viewports) {
      await page.setViewportSize(viewport)
      await checkBanner(page, mission, viewport.width)
      if (topic === 'loops' && [1440, 375].includes(viewport.width)
        || topic === 'recursion' && viewport.width === 812
        || topic === 'arrays' && viewport.width === 320
        || topic === 'memory' && viewport.width === 1440) {
        await page.screenshot({ path: info.outputPath('mission-' + topic + '-' + viewport.width + '.png'), fullPage: true })
      }
    }
  }

  const name = 'accumulated_total_from_selected_chests'
  await openCustom(page, 'int ' + name + ' = 1;')
  await action(page, 'Read the sign').click()
  await action(page, 'Continue').click()
  const mission = banner(page)
  await expect(mission).toHaveAccessibleName('What is the starting value of ' + name + '?')
  await expect(mission.locator('.mission-source')).toContainText(name)
  for (const viewport of viewports) {
    await page.setViewportSize(viewport)
    await checkBanner(page, mission, viewport.width)
    if (viewport.width === 320) {
      expect(await mission.getByRole('heading').evaluate((heading) => heading.getBoundingClientRect().height
        / parseFloat(getComputedStyle(heading).lineHeight))).toBeGreaterThan(1)
      await page.screenshot({ path: info.outputPath('mission-custom-320.png'), fullPage: true })
    }
  }
})

test('E99 mission emphasis and announcements follow semantic steps through retries and repeated text', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await page.addInitScript(() => {
    document.addEventListener('animationstart', (event) => {
      if (event.animationName !== 'mission-arrival') return
      const data = document.documentElement.dataset
      data.missionArrivals = String(Number(data.missionArrivals ?? 0) + 1)
    })
  })
  const arrivals = () => page.evaluate(() => Number(document.documentElement.dataset.missionArrivals ?? 0))
  await openCustom(page, 'int total = 1;\ntotal += 3;\ntotal += 4;')
  const mission = banner(page)
  const live = mission.locator('.mission-announcement')
  await expect(live).toHaveAttribute('aria-live', 'polite')
  await expect(live).toHaveAttribute('aria-atomic', 'true')
  await expect(live).toHaveText('Read the sign to begin')
  await expect.poll(arrivals).toBe(1)
  await expect(mission.locator('.mission-glow')).toHaveCSS('animation-duration', '0.5s')
  await expect(mission.locator('.mission-glow')).toHaveCSS('animation-iteration-count', '1')
  await action(page, 'Read the sign').click()
  await expect.poll(arrivals).toBe(2)
  await action(page, 'Continue').click()
  await expect.poll(arrivals).toBe(3)
  await action(page, '1').click()
  await expect.poll(arrivals).toBe(4)
  await expect(live).toHaveText('What value is stored in total?')
  const spoken = await live.locator('span').elementHandle()
  const glow = await mission.locator('.mission-glow').elementHandle()

  await page.setViewportSize({ width: 375, height: 812 })
  await page.getByRole('button', { name: 'Move right', exact: true }).click()
  await page.getByRole('button', { name: 'Help', exact: true }).click()
  await page.getByRole('button', { name: 'Back to room', exact: true }).click()
  await page.getByRole('button', { name: 'Pause', exact: true }).click()
  await page.getByRole('button', { name: 'Resume', exact: true }).click()
  await action(page, '1').click()
  await expect(choices(page).getByText(/next answer is 4/)).toBeVisible()
  await action(page, 'Retry step').click()
  await expect.poll(arrivals).toBe(4)
  expect(await spoken?.evaluate((node) => node.isConnected)).toBe(true)
  expect(await glow?.evaluate((node) => node.isConnected)).toBe(true)

  await action(page, '4').click()
  await expect.poll(arrivals).toBe(5)
  await expect(live).toHaveText('What value is stored in total?')
  expect(await spoken?.evaluate((node) => node.isConnected)).toBe(false)
  await expect(mission.locator('.mission-source')).toHaveText('total += 4')
  expect(await glow?.evaluate((node) => node.isConnected)).toBe(false)
  await expect(mission.locator('.mission-glow')).toHaveCSS('opacity', '0')
  await action(page, '8').click()
  await expect(page.getByRole('heading', { name: 'Custom Quest complete' })).toBeVisible()
  await expect(mission).toHaveCount(0)
})
