import { devices, expect, test } from '@playwright/test'
import type { Browser, BrowserType, Page } from '@playwright/test'
import { loops } from '../src/content/loops'
import { buildProgram } from '../src/engine/generate'
import type { Program } from '../src/engine/types'

// Each browser keeps its normal autoplay policy: no --autoplay-policy flag.
// Chromium enforces it, but Playwright's page.evaluate and locator queries grant user activation,
// so nothing touches the page before the first touchscreen tap; probes report over the console instead.
// Playwright's WebKit does not enforce autoplay, so `gate` adds WebKit's restriction: media and
// AudioContext.resume() reject with NotAllowedError until a trusted touchend, click or keydown.
const targets = [
  { name: 'iPhone 13 WebKit', type: 'webkit', device: devices['iPhone 13'], gate: true },
  { name: 'Pixel 7 Chromium', type: 'chromium', device: devices['Pixel 7'], gate: false },
] as const

// Input: whether to add WebKit's gesture gate | Action: counts audible soundtrack sources, logging changes | Output: none
function probe(gate: boolean) {
  const music = /\/(menu|loops|recursion)\.mp3$/
  const contexts = new Map<BaseAudioContext, number>()
  const media = new Set<HTMLMediaElement>()
  let reported = -1
  let activated = false
  const report = () => {
    let audible = [...media].filter((node) => !node.paused && music.test(node.src)).length
    for (const [context, loops] of contexts) if (context.state === 'running') audible += loops
    if (audible !== reported) console.log(`[audible] ${reported = audible}`)
  }
  const denied = () => Promise.reject(new DOMException('Playback requires a user gesture', 'NotAllowedError'))
  for (const type of ['touchend', 'click', 'keydown']) {
    window.addEventListener(type, (event) => { if (event.isTrusted) activated = true }, true)
  }
  Object.assign(window, { audioContexts: contexts })
  // Playwright's WebKit does not surface media requests, so report soundtrack loads from the page.
  const loaded = (url: string | URL) => {
    const name = /\/assets\/audio\/([^/]+)\.mp3$/.exec(String(url))?.[1]
    if (name) console.log(`[load] ${name}`)
  }
  const open = XMLHttpRequest.prototype.open as (this: XMLHttpRequest, ...args: unknown[]) => void
  XMLHttpRequest.prototype.open = function (this: XMLHttpRequest, ...args: unknown[]) {
    loaded(args[1] as string)
    return open.apply(this, args)
  } as typeof XMLHttpRequest.prototype.open
  const load = HTMLMediaElement.prototype.load
  HTMLMediaElement.prototype.load = function () {
    loaded(this.src)
    return load.call(this)
  }

  const play = HTMLMediaElement.prototype.play
  HTMLMediaElement.prototype.play = function () {
    if (gate && !activated) return denied()
    media.add(this)
    // Howler unloads HTML5 sounds by swapping src, which pauses without a 'pause' event.
    for (const type of ['playing', 'pause', 'ended', 'emptied', 'abort']) this.addEventListener(type, report)
    return play.call(this)
  }
  if (window.AudioContext) {
    const Native = window.AudioContext
    window.AudioContext = class extends Native {
      constructor(...args: ConstructorParameters<typeof AudioContext>) {
        super(...args)
        contexts.set(this, 0)
        this.addEventListener('statechange', report)
        if (gate) void this.suspend()
      }
      resume() { return gate && !activated ? denied() : super.resume() }
    }
    const start = AudioBufferSourceNode.prototype.start
    const stop = AudioBufferSourceNode.prototype.stop
    const looping = new WeakSet<AudioBufferSourceNode>()
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      if (!this.loop) return
      looping.add(this)
      contexts.set(this.context, (contexts.get(this.context) ?? 0) + 1)
      report()
    }
    AudioBufferSourceNode.prototype.stop = function (...args) {
      stop.apply(this, args)
      if (!looping.delete(this)) return
      contexts.set(this.context, (contexts.get(this.context) ?? 1) - 1)
      report()
    }
  }
}

type Session = {
  browser: Browser; page: Page; audible: () => number; peak: () => number; requests: string[]; firstTap: () => Promise<void>
}
// Input: browser type and device | Action: opens a probed mobile page | Output: session with audible-music readings
async function open(browserType: BrowserType, target: typeof targets[number], baseURL?: string): Promise<Session> {
  const browser = await browserType.launch()
  const context = await browser.newContext({ ...target.device, baseURL, reducedMotion: 'reduce' })
  // Measure the tap target in a throwaway page; user activation is per document, so the tested page stays unactivated.
  const scratch = await context.newPage()
  await scratch.goto('./')
  const box = (await scratch.getByRole('heading', { name: 'MindTrace', exact: true }).boundingBox())!
  await scratch.close()
  const page = await context.newPage()
  let audible = 0
  let peak = 0
  const requests: string[] = []
  page.on('domcontentloaded', () => { audible = 0 })
  page.on('console', (message) => {
    const match = /^\[(audible|load)\] (\w+)$/.exec(message.text())
    if (match?.[1] === 'audible') peak = Math.max(peak, audible = Number(match[2]))
    else if (match) requests.push(match[2])
  })
  await page.addInitScript(probe, target.gate)
  const firstTap = () => page.touchscreen.tap(box.x + 20, box.y + box.height / 2)
  return { browser, page, audible: () => audible, peak: () => peak, requests, firstTap }
}

// Input: session and page load | Action: proves the menu track stays silent without a gesture, then taps once | Output: none
async function startMenu({ page, audible, firstTap, requests }: Session, load = () => page.goto('./')) {
  requests.length = 0
  await load()
  await expect.poll(() => requests).toContain('menu')
  await page.waitForTimeout(1500)
  expect(audible()).toBe(0)
  await firstTap()
  await expect.poll(audible).toBe(1)
}

// Input: page and program | Action: taps each expected choice | Output: none
async function playTrace(page: Page, program: Program) {
  for (const step of program.steps) {
    const choice = step.decision.options.find(({ id }) => id === step.decision.expectedChoiceId)!
    await page.getByRole('button', { name: choice.label, exact: true }).tap()
  }
}

// Input: page | Action: parses the practice loop shown | Output: its program
async function readPractice(page: Page) {
  await expect(page.locator('.line-text').first()).toBeVisible()
  const source = (await page.locator('.line-text').allTextContents()).join('\n')
  const match = /sum = (-?\d+);\s*for \(int i = (-?\d+); i <= (-?\d+); i\+\+\)/.exec(source)
  if (!match) throw new Error(`Expected an equivalent loop, got ${source}`)
  return buildProgram({ ...loops.entry, start: Number(match[2]), bound: Number(match[3]), initialSum: Number(match[1]) })
}

for (const target of targets) {
  test.describe(target.name, () => {
    test('M01 first touch starts music; worlds, pause, backgrounding and assessment stay in step', async ({ playwright, baseURL }) => {
      test.setTimeout(120_000)
      const session = await open(playwright[target.type], target, baseURL)
      const { page, audible, peak, requests } = session
      try {
        await startMenu(session)
        await page.getByRole('link', { name: 'Enter Loopwood Forest' }).tap()
        await page.getByRole('link', { name: 'Start Basic For Loops' }).tap()
        // First-run guide: the room stays quiet behind the poster, then the world track starts once.
        const guide = page.getByRole('dialog', { name: 'Adventurer’s Guide' })
        await expect(guide).toBeVisible()
        await expect.poll(audible).toBe(0)
        const begin = guide.getByRole('button', { name: 'Begin Adventure', exact: true })
        await expect(begin).toBeInViewport()
        await begin.tap()
        await expect(guide).toHaveCount(0)
        await expect.poll(() => requests.includes('loops')).toBe(true)
        await expect.poll(audible).toBe(1)
        expect(peak()).toBe(1)

        await page.getByRole('button', { name: 'Pause', exact: true }).tap()
        await expect(page.getByRole('dialog', { name: 'Game paused' })).toBeVisible()
        await expect.poll(audible).toBe(0)
        await page.getByRole('button', { name: 'Resume', exact: true }).tap()
        await expect.poll(audible).toBe(1)

        // Backgrounding: the page hides and the platform suspends the AudioContext, as iOS does.
        await page.evaluate(async () => {
          Object.defineProperty(document, 'hidden', { configurable: true, value: true })
          document.dispatchEvent(new Event('visibilitychange'))
          const contexts = (window as unknown as { audioContexts: Map<AudioContext, number> }).audioContexts
          for (const context of contexts.keys()) if (context.state === 'running') await context.suspend()
        })
        await expect.poll(audible).toBe(0)
        await page.evaluate(() => {
          Reflect.deleteProperty(document, 'hidden')
          document.dispatchEvent(new Event('visibilitychange'))
        })
        await expect.poll(audible).toBe(1)
        expect(requests.filter((name) => name === 'loops')).toHaveLength(1)
        expect(peak()).toBe(1)

        await page.getByRole('button', { name: 'Read the sign', exact: true }).tap()
        await playTrace(page, buildProgram(loops.entry))
        await page.getByRole('button', { name: 'Start Challenge 2', exact: true }).tap()
        await playTrace(page, await readPractice(page))
        await page.getByRole('button', { name: 'Start final assessment', exact: true }).tap()
        await expect(page.getByRole('heading', { name: 'Final assessment 1 of 3' })).toBeVisible()
        await expect.poll(audible).toBe(0)
        const heard = requests.length
        await page.getByRole('heading', { name: 'Final assessment 1 of 3' }).tap()
        await page.waitForTimeout(1000)
        expect(audible()).toBe(0)
        expect(requests).toHaveLength(heard)
        expect(peak()).toBe(1)
      } finally {
        await session.browser.close()
      }
    })

    test('M02 saved music and effects preferences survive reloads that need a fresh touch', async ({ playwright, baseURL }) => {
      const session = await open(playwright[target.type], target, baseURL)
      const { page, audible, peak, requests } = session
      const music = page.getByRole('checkbox', { name: 'Music', exact: true })
      const effects = page.getByRole('checkbox', { name: 'Sound effects', exact: true })
      try {
        await startMenu(session)
        await page.getByText('Audio settings', { exact: true }).tap()
        await expect(music).toBeChecked()
        await expect(effects).toBeChecked()
        await effects.tap()
        await expect(effects).not.toBeChecked()

        await startMenu(session, () => page.reload())
        await page.getByText('Audio settings', { exact: true }).tap()
        await expect(music).toBeChecked()
        await expect(effects).not.toBeChecked()
        await effects.tap()
        await expect(effects).toBeChecked()
        await music.tap()
        await expect(music).not.toBeChecked()
        await expect.poll(audible).toBe(0)

        requests.length = 0
        await page.reload()
        await expect(page.getByRole('heading', { name: 'Choose a concept to practise' })).toBeVisible()
        await page.getByText('Audio settings', { exact: true }).tap()
        await expect(music).not.toBeChecked()
        await expect(effects).toBeChecked()
        await page.waitForTimeout(1000)
        expect(audible()).toBe(0)
        expect(requests).toEqual([])
        await music.tap()
        await expect.poll(audible).toBe(1)
        expect(requests).toEqual(['menu'])
        expect(peak()).toBe(1)
      } finally {
        await session.browser.close()
      }
    })
  })
}
