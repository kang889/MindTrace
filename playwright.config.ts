import { defineConfig } from '@playwright/test'

const port = process.env.MINDTRACE_TEST_PORT || '4173'
const baseURL = `http://127.0.0.1:${port}${process.env.MINDTRACE_BASE || '/MindTrace/'}`

export default defineConfig({
  testDir: 'e2e',
  testMatch: '*.e2e.ts',
  workers: 1,
  use: {
    baseURL,
    viewport: { width: 1280, height: 720 },
    channel: process.env.MINDTRACE_BROWSER || undefined,
    contextOptions: { reducedMotion: 'reduce' },
  },
  webServer: {
    command: `node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
  },
})
