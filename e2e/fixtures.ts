import { test as base } from '@playwright/test'
import type { Page } from '@playwright/test'

export { expect } from '@playwright/test'

// Gameplay regressions begin after the first-run Adventurer's Guide. onboarding.e2e.ts tests the guide
// itself with the plain Playwright test, so these suites dismiss it whenever it blocks an action or assertion.
// Input: page | Action: locates the first-run guide's primary button | Output: locator
export const beginAdventure = (page: Page) =>
  page.getByRole('dialog', { name: 'Adventurer’s Guide' }).getByRole('button', { name: 'Begin Adventure', exact: true })

export const test = base.extend({
  page: async ({ page }, use) => {
    await page.addLocatorHandler(beginAdventure(page), (button) => button.click())
    await use(page)
  },
})
