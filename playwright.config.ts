import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173/MindTrace/',
    viewport: { width: 1280, height: 720 },
    channel: process.env.MINDTRACE_BROWSER || undefined,
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --strictPort',
    url: 'http://127.0.0.1:4173/MindTrace/',
    reuseExistingServer: !process.env.CI,
  },
})
