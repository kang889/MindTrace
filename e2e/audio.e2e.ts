import { beginAdventure, expect, test } from './fixtures'
import type { Page } from '@playwright/test'
import { createSession, makeReport } from '../src/session/controller'
import { progressKey } from '../src/storage/progress'

test.use({ launchOptions: { args: ['--autoplay-policy=no-user-gesture-required'] } })

type Probe = { loops: number; peaks: number; ramps: number[] }
const probe = (page: Page) => page.evaluate(() => (window as unknown as { audioProbe: Probe }).audioProbe)
const requests = (page: Page) => {
  const audio: string[] = []
  page.on('request', (request) => { if (request.url().match(/\/assets\/audio\/[^/]+\.mp3$/)) audio.push(request.url()) })
  return audio
}

test('A01–A04 lazy audio follows menu, both worlds, focus, repair and keyboard play', async ({ page, baseURL }) => {
  await page.addInitScript(() => {
    const probe: Probe = { loops: 0, peaks: 0, ramps: [] }
    Object.assign(window, { audioProbe: probe })
    const looping = new WeakSet<AudioBufferSourceNode>()
    const start = AudioBufferSourceNode.prototype.start
    const stop = AudioBufferSourceNode.prototype.stop
    const ramp = AudioParam.prototype.linearRampToValueAtTime
    AudioBufferSourceNode.prototype.start = function (...args) {
      start.apply(this, args)
      if (this.loop) {
        looping.add(this)
        probe.loops++
        probe.peaks = Math.max(probe.peaks, probe.loops)
      }
    }
    AudioBufferSourceNode.prototype.stop = function (...args) {
      stop.apply(this, args)
      if (looping.delete(this)) probe.loops--
    }
    AudioParam.prototype.linearRampToValueAtTime = function (value, time) {
      probe.ramps.push(value)
      return ramp.call(this, value, time)
    }
  })
  const audio = requests(page)
  await page.goto('./')
  await expect.poll(async () => (await probe(page)).loops).toBe(1)
  await expect.poll(async () => (await probe(page)).ramps.at(-1)).toBeCloseTo(0.30)
  expect(audio).toEqual([new URL('assets/audio/menu.mp3', baseURL).href])
  await page.getByText('Audio settings', { exact: true }).click()
  const music = page.getByRole('checkbox', { name: 'Music', exact: true })
  const effects = page.getByRole('checkbox', { name: 'Sound effects', exact: true })
  await expect(music).toBeChecked()
  await expect(effects).toBeChecked()
  await effects.uncheck()
  await expect(music).toBeChecked()
  await page.getByRole('slider', { name: 'Music volume' }).press('ArrowLeft')
  await expect.poll(async () => (await probe(page)).ramps.at(-1)).toBeCloseTo(0.297)
  await effects.check()
  await page.getByRole('slider', { name: 'Sound effects volume' }).press('ArrowLeft')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Choose a concept to practise' })).toBeVisible()
  await expect.poll(async () => (await probe(page)).ramps.at(-1)).toBeCloseTo(0.297)
  await page.getByText('Audio settings', { exact: true }).click()
  await expect(music).toBeChecked()
  await expect(effects).toBeChecked()
  await expect(page.getByRole('slider', { name: 'Sound effects volume' })).toHaveValue('99')

  // Switch focus while the first soundtrack request is still in flight.
  await page.route('**/assets/audio/loops.mp3', async (route) => {
    await page.evaluate(() => {
      window.dispatchEvent(new Event('blur'))
      window.dispatchEvent(new Event('focus'))
    })
    await route.continue()
  }, { times: 1 })
  await page.getByRole('link', { name: 'Enter Loopwood Forest' }).click()
  await page.getByRole('link', { name: 'Start Basic For Loops' }).click()
  // The first-run guide uses the quiet pause policy; the world track waits for Begin Adventure.
  const guide = page.getByRole('dialog', { name: 'Adventurer’s Guide' })
  await page.removeLocatorHandler(beginAdventure(page))
  await expect(guide).toBeVisible()
  await expect.poll(async () => (await probe(page)).loops).toBe(0)
  expect(audio.some((path) => path.endsWith('/loops.mp3'))).toBe(false)
  await guide.getByRole('button', { name: 'Begin Adventure', exact: true }).click()
  await expect.poll(async () => (await probe(page)).ramps.at(-1)).toBeCloseTo(0.1485)
  const ramps = (await probe(page)).ramps.length
  await expect(page.locator('.game-frame')).toBeFocused()
  await page.keyboard.press('d')
  await page.keyboard.press('e')
  await expect.poll(() => audio.some((path) => path.endsWith('/interact.mp3'))).toBe(true)
  await page.getByRole('button', { name: 'Exit loop', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Check your reasoning' })).toBeFocused()
  await expect.poll(async () => (await probe(page)).ramps.at(-1)).toBe(0)
  expect((await probe(page)).ramps).toHaveLength(ramps + 1)
  await expect.poll(() => audio.filter((path) => path.endsWith('/corrective.mp3')).length).toBe(1)
  await expect.poll(async () => (await probe(page)).loops).toBe(0)
  await page.getByRole('button', { name: 'Skip to explanation' }).click()
  await page.getByRole('button', { name: 'Try again' }).click()
  await expect(page.locator('.game-frame')).toBeFocused()
  await expect.poll(async () => (await probe(page)).loops).toBe(1)
  await page.evaluate(() => window.dispatchEvent(new Event('blur')))
  await expect.poll(async () => (await probe(page)).loops).toBe(0)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect.poll(async () => (await probe(page)).loops).toBe(1)
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(async () => (await probe(page)).loops).toBe(0)
  await page.evaluate(() => {
    Reflect.deleteProperty(document, 'hidden')
    document.dispatchEvent(new Event('visibilitychange'))
  })
  await expect.poll(async () => (await probe(page)).loops).toBe(1)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog', { name: 'Game paused' })).toBeVisible()
  await expect.poll(async () => (await probe(page)).loops).toBe(0)
  await page.keyboard.press('Escape')
  await expect(page.locator('.game-frame')).toBeFocused()
  await expect.poll(async () => (await probe(page)).loops).toBe(1)
  expect(audio.filter((path) => path.endsWith('/loops.mp3'))).toHaveLength(1)
  expect((await probe(page)).peaks).toBe(1)

  await page.goto('./#/play/recursion')
  await expect(page.locator('.game-frame')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect.poll(() => audio.some((path) => path.endsWith('/recursion.mp3'))).toBe(true)
  await expect.poll(async () => (await probe(page)).ramps.at(-1)).toBeCloseTo(0.1485)
})

test('A03 legacy sound preferences migrate and unavailable audio leaves keyboard play usable', async ({ page }) => {
  const failures: Error[] = []
  page.on('pageerror', (error) => failures.push(error))
  await page.addInitScript(() => {
    if (!localStorage.getItem('mindtrace:v1')) localStorage.setItem('mindtrace:v1', JSON.stringify({ schemaVersion: 1, sound: true }))
  })
  await page.route('**/assets/audio/*.mp3', (route) => route.fulfill({ status: 404 }))
  const missing = page.waitForResponse((response) => response.url().endsWith('/menu.mp3') && response.status() === 404)
  await page.goto('./')
  await missing
  await page.getByText('Audio settings', { exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Sound effects', exact: true })).toBeChecked()
  await expect(page.getByRole('checkbox', { name: 'Music', exact: true })).toBeChecked()
  await page.getByRole('link', { name: 'Enter Recursive Depths' }).click()
  await page.getByRole('link', { name: 'Start Basic Recursion' }).click()
  await expect(page.locator('.game-frame')).toBeFocused()
  await page.keyboard.press('d')
  await page.keyboard.press('Space')
  await expect(page.getByText('Challenge 1 of 2')).toBeVisible()
  expect(failures).toEqual([])
})

test('E82 keeps a modern mute and zero volumes through reload, then resets to both on when cleared', async ({ page }) => {
  const report = makeReport(createSession('loops', 'saved-audio-run'))
  const quest = { version: 1, id: 'audio-quest', title: 'Audio quest', language: 'cpp', fidelity: 'concept-practice', partial: false,
    stages: [{ id: 'audio-stage', trialId: 'loops.for.basic', runIds: [report.runId],
      spans: [{ startByte: 0, endByte: 4, startLine: 1, endLine: 1 }] }] }
  await page.goto('./')
  await page.evaluate(({ key, report, quest }) => localStorage.setItem(key, JSON.stringify({ schemaVersion: 1, sound: true,
    reports: [report], quests: [quest], audio: { music: false, effects: false, musicVolume: 0, effectsVolume: 0 } })),
  { key: progressKey, report, quest })
  await page.reload()
  const audioSettings = page.getByText('Audio settings', { exact: true })
  const music = page.getByRole('checkbox', { name: 'Music', exact: true })
  const effects = page.getByRole('checkbox', { name: 'Sound effects', exact: true })
  await audioSettings.click()
  await expect(music).not.toBeChecked()
  await expect(effects).not.toBeChecked()
  await expect(page.getByRole('slider', { name: 'Music volume', exact: true })).toHaveValue('0')
  await expect(page.getByRole('slider', { name: 'Sound effects volume', exact: true })).toHaveValue('0')
  await music.check()
  await expect(effects).not.toBeChecked()
  expect(await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), progressKey)).toMatchObject({
    sound: false, audio: { music: true, effects: false, musicVolume: 0, effectsVolume: 0 },
    reports: [{ runId: report.runId }], quests: [{ id: quest.id }],
  })
  await page.goto('./#/results/loops')
  await page.getByText('Progress tools', { exact: true }).click()
  await page.getByRole('button', { name: 'Clear local progress' }).click()
  await page.getByRole('button', { name: 'Clear saved data' }).click()
  await audioSettings.click()
  await expect(music).toBeChecked()
  await expect(effects).toBeChecked()
  await expect(page.getByRole('slider', { name: 'Sound effects volume', exact: true })).toHaveValue('100')
})

test('A03 autoplay blocked before a gesture resumes on the first click and saved mute survives reload', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'AudioContext', { value: undefined, configurable: true })
    Object.defineProperty(window, 'webkitAudioContext', { value: undefined, configurable: true })
    const attempts = { denied: 0, played: 0 }
    Object.assign(window, { attempts })
    let allowed = false
    document.addEventListener('click', () => { allowed = true }, { capture: true })
    const play = HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play = function () {
      if (allowed) return play.call(this).then(() => { if (this.src.endsWith('/menu.mp3')) attempts.played++ })
      if (this.src.endsWith('/menu.mp3')) attempts.denied++
      return Promise.reject(new DOMException('Playback requires a gesture', 'NotAllowedError'))
    }
  })
  const attempts = () => page.evaluate(() => (window as unknown as { attempts: { denied: number; played: number } }).attempts)
  const errors: Error[] = []
  page.on('pageerror', (error) => errors.push(error))
  await page.goto('./')
  await expect.poll(async () => (await attempts()).denied).toBe(1)
  await page.getByText('Audio settings', { exact: true }).click()
  await expect.poll(async () => (await attempts()).played).toBe(1)
  await page.getByRole('checkbox', { name: 'Music', exact: true }).uncheck()
  const audio = requests(page)
  await page.reload()
  await page.getByText('Audio settings', { exact: true }).click()
  await expect(page.getByRole('checkbox', { name: 'Music', exact: true })).not.toBeChecked()
  expect(audio).toEqual([])
  expect(errors).toEqual([])
})
