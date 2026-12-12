import { readFile } from 'node:fs/promises'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { assessmentForms } from '../src/content/assessmentForms'
import { loops } from '../src/content/loops'
import { recursion } from '../src/content/recursion'
import { buildProgram } from '../src/engine/generate'
import { signature } from '../src/engine/signature'
import type { Program, Step, Topic } from '../src/engine/types'
import type { LearningReport } from '../src/learning/mastery'

const action = (page: Page, name: string) => page.getByRole('button', { name, exact: true }).click()
const entryFor = (topic: Topic) => buildProgram(topic === 'loops' ? loops.entry : recursion.entry)

async function playTrace(page: Page, program: Program, interrupt?: (step: Step) => Promise<boolean | void>) {
  for (const step of program.steps) {
    if (await interrupt?.(step)) continue
    const choice = step.decision.options.find(({ id }) => id === step.decision.expectedChoiceId)!
    await action(page, choice.label)
  }
}

async function readPractice(page: Page, topic: Topic) {
  const source = (await page.locator('.line-text').allTextContents()).join('\n')
  if (topic === 'loops') {
    const match = /sum = (-?\d+);\s*for \(int i = (-?\d+); i <= (-?\d+); i\+\+\)/.exec(source)
    if (!match) throw new Error(`Expected an equivalent loop, got ${source}`)
    return buildProgram({ ...loops.entry, start: Number(match[2]), bound: Number(match[3]), initialSum: Number(match[1]) })
  }
  const call = /Trace f\((\d+)\)/.exec(source)
  if (!call) throw new Error(`Expected an equivalent recursion trace, got ${source}`)
  return buildProgram({ ...recursion.entry, n: Number(call[1]) })
}

async function openWorld(page: Page, topic: Topic) {
  await page.goto(`./#/play/${topic}`)
  await action(page, 'Read the sign')
  await expect(page.getByText('Challenge 1 of 2')).toBeVisible()
}

async function completeTransfer(page: Page, topic: Topic, failFirst = false) {
  const first = page.getByRole('heading', { name: 'Transfer check 1 of 3' })
  await expect(first).toBeVisible()
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Help' })).toHaveCount(0)
  const choiceOne = await page.locator('.answer-choice span').allTextContents()
  const bank = assessmentForms[topic][choiceOne.some((choice) => choice.trim() === assessmentForms[topic].A[0].answers[0]) ? 'A' : 'B']
  for (const [index, item] of bank.entries()) {
    await expect(page.getByRole('heading', { name: `Transfer check ${index + 1} of 3` })).toBeVisible()
    await expect(page.getByText('Expected answer', { exact: true })).toHaveCount(0)
    await page.getByRole('radio', { name: item.answers[failFirst && index === 0 ? 1 : item.correct], exact: true }).check()
    await action(page, index === 2 ? 'Submit and view report' : 'Submit and continue')
  }
  await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
  await expect(page.getByText(failFirst ? '2 / 3 correct' : '3 / 3 correct')).toBeVisible()
  await expect(page.getByText('2 / 2 challenges complete')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Session summary' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Concept results' }).getByRole('listitem')).toHaveCount(4)
  await expect(page.getByRole('link', { name: 'Play again' })).toHaveAttribute('href', `#/play/${topic}`)
  await expect(page.getByRole('link', { name: 'Choose another world' })).toHaveAttribute('href', '#/topics')
  await expect(page.getByText(/next focus|recommended next practice|learning pathway/i)).toHaveCount(0)
}

const conceptResults = (page: Page) => page.getByRole('region', { name: 'Concept results' })
const conceptRow = (page: Page, name: string | RegExp) => conceptResults(page).getByRole('listitem')
  .filter({ has: page.getByText(name, { exact: true }) })

async function report(page: Page): Promise<LearningReport> {
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1') ?? '{}').reports?.[0]?.completed)).toBe(true)
  return page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1')!).reports[0])
}

for (const topic of ['loops', 'recursion'] as const) {
  test(`E19 / E11: clean ${topic} run plays a fresh parallel and independent transfer`, async ({ page }, info) => {
    const entry = entryFor(topic)
    await openWorld(page, topic)
    await playTrace(page, entry)
    await expect(page.getByText('Challenge 2 uses the same rules with a fresh trace.')).toBeVisible()
    await action(page, 'Start practice')
    await expect(page.getByText('Challenge 2 of 2')).toBeVisible()
    const practice = await readPractice(page, topic)
    expect(signature(practice.config)).not.toBe(signature(entry.config))
    await playTrace(page, practice)
    await expect(page).toHaveURL(/#\/transfer\//)
    if (topic === 'recursion') {
      await page.setViewportSize({ width: 375, height: 812 })
      await expect(page.getByRole('heading', { name: 'Transfer check 1 of 3' })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
      await page.screenshot({ path: info.outputPath('transfer-narrow.png'), fullPage: true })
    }
    await completeTransfer(page, topic, topic === 'recursion')
    const saved = await report(page)
    expect(saved.rooms.map(({ reason }) => reason)).toEqual(['initial', 'parallel'])
    expect(saved.events.filter(({ kind }) => kind === 'variant_started')).toHaveLength(2)
    expect(saved.patterns).toEqual([])
    if (topic === 'recursion') {
      const base = conceptRow(page, 'Base cases')
      await expect(base).toHaveCount(1)
      await expect(base.getByText('Needs more practice', { exact: true })).toBeVisible()
      await expect(base.getByText('Missed on the assessment.')).toBeVisible()
      await expect(conceptResults(page).getByText('Understanding demonstrated', { exact: true })).toHaveCount(3)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
      await expect(page.getByText('Expected answer').first()).toBeHidden()
      await page.locator('.report-review summary').first().focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('.report-review details').first().getByText('Expected answer')).toBeVisible()
    } else {
      await expect(conceptResults(page).getByText('Understanding demonstrated', { exact: true })).toHaveCount(4)
    }
    await page.screenshot({ path: info.outputPath(`report-${topic}.png`), fullPage: true })
    if (topic === 'loops') {
      await page.reload()
      await expect(page.getByText('3 / 3 correct')).toBeVisible()
      const download = page.waitForEvent('download')
      await action(page, 'Export my progress')
      const exported = JSON.parse(await readFile(await (await download).path(), 'utf8'))
      expect(exported.runId).toBe(saved.runId)
      expect(exported.transfer).toHaveLength(3)
      expect(exported.events.some(({ kind }: { kind: string }) => kind === 'transfer_submitted')).toBe(true)
      await action(page, 'Clear local progress')
      await expect(page.getByRole('dialog', { name: 'Clear local progress?' })).toBeVisible()
      await action(page, 'Clear saved data')
      await expect(page.getByRole('heading', { name: 'Choose a world' })).toBeVisible()
      expect(await page.evaluate(() => localStorage.getItem('mindtrace:v1'))).toBeNull()
    }
  })
}

test('assisted-only gameplay and a previously seen assessment leave a concept unassessed', async ({ page }, info) => {
  await page.addInitScript(() => {
    if (!localStorage.getItem('mindtrace:v1')) {
      localStorage.setItem('mindtrace:v1', JSON.stringify({ schemaVersion: 1, seen: { loops: ['A', 'B'] } }))
    }
  })
  await openWorld(page, 'loops')
  const useHelpOnUpdates = async ({ decision }: Step) => {
    if (decision.skill !== 'L_UPDATE') return
    await action(page, 'Help')
    await action(page, 'Show the current step with help')
    await action(page, 'Return to the room')
  }
  await playTrace(page, entryFor('loops'), useHelpOnUpdates)
  await action(page, 'Start practice')
  await playTrace(page, await readPractice(page, 'loops'), useHelpOnUpdates)
  await expect(page.getByText(/Practice assessment, previously seen question pool/)).toBeVisible()
  await completeTransfer(page, 'loops')
  await expect(page.getByRole('heading', { name: 'Practice assessment results' })).toBeVisible()
  await expect(page.getByText('Practice score from a previously seen question pool.')).toBeVisible()
  const saved = await report(page)
  expect(saved.assessment?.repeatedPool).toBe(true)
  expect(saved.evidence.some(({ kind }) => kind === 'transfer_pass')).toBe(false)
  const counter = conceptRow(page, 'Counter updates')
  await expect(counter.getByText('Not assessed', { exact: true })).toBeVisible()
  await expect(counter.getByText('Some gameplay steps used help.')).toBeVisible()
  await expect(counter.getByText('Needs more practice')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('report-unassessed.png'), fullPage: true })
})

const targeted = [
  { topic: 'loops', skill: 'loop boundaries', tag: 'L_BOUND.INCLUSIVE_AS_EXCLUSIVE', confirm: 'False', practiceError: 'hint' },
  { topic: 'loops', skill: 'accumulation', tag: 'L_ACCUM.OVERWRITE', confirm: 'Replace sum with i' },
  { topic: 'recursion', skill: 'base cases', tag: 'R_BASE.MISSED', confirm: 'True' },
  { topic: 'recursion', skill: 'return expressions', tag: 'R_RETURN.IGNORE_CHILD', confirm: 'Local n alone', practiceError: 'retry' },
] as const

for (const scenario of targeted) {
  test(`E20 / E22: ${scenario.topic} targets ${scenario.skill} and reports the observed result`, async ({ page }, info) => {
    const { topic, skill, tag } = scenario
    const error = 'practiceError' in scenario ? scenario.practiceError : undefined
    const entry = entryFor(topic)
    await openWorld(page, topic)
    let missed = false
    await playTrace(page, entry, async (step) => {
      const distractor = step.decision.options.find(({ mistakeTag }) => mistakeTag === tag)
      if (!distractor || missed) return
      missed = true
      await action(page, distractor.label)
      await expect(page.locator('.prop-label-preview')).toHaveCount(0)
      await action(page, scenario.confirm)
      await expect(page.getByRole('heading', { name: 'Incorrect reasoning answer' })).toBeFocused()
      await expect(page.locator('.reasoning-answer strong').first()).toHaveText(scenario.confirm)
      await expect(page.locator('.prop-label-preview')).toHaveCount(1)
      await expect(page.getByRole('region', { name: 'Room controls' })).toHaveCount(0)
      await expect(page.getByText('Preview', { exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: 'Try again' })).toBeInViewport()
      if (error) await page.screenshot({ path: info.outputPath(`repair-${topic}.png`), fullPage: true })
      await action(page, 'Try again')
    })
    expect(missed).toBe(true)
    await expect(page.getByText(`Challenge 2 gives you another way to practise ${skill}.`)).toBeVisible()
    await page.screenshot({ path: info.outputPath(`practice-${skill.replaceAll(' ', '-')}.png`), fullPage: true })
    await action(page, 'Start practice')
    const practice = await readPractice(page, topic)
    let interrupted = false
    await playTrace(page, practice, async (step) => {
      const distractor = step.decision.options.find(({ mistakeTag }) => mistakeTag === tag)
      if (!distractor || !error || interrupted) return
      interrupted = true
      if (error === 'hint') {
        await action(page, 'Help')
        await action(page, 'Show the current step with help')
        await action(page, 'Return to the room')
      } else {
        await action(page, distractor.label)
        await action(page, 'Skip to explanation')
        for (let retry = 0; retry < 2; retry++) {
          await action(page, 'Try again')
          await action(page, distractor.label)
        }
        await action(page, 'Show me the correct step')
        const correct = step.decision.options.find(({ id }) => id === step.decision.expectedChoiceId)!
        await expect(page.getByRole('button', { name: `Apply ${correct.label} with help` })).toBeFocused()
        await action(page, `Apply ${correct.label} with help`)
        return true
      }
    })
    expect(interrupted).toBe(Boolean(error))
    await completeTransfer(page, topic)
    const saved = await report(page)
    expect(saved.rooms[1].target?.mistakeTag).toBe(tag)
    expect(saved.rooms[1].signature).not.toBe(saved.rooms[0].signature)
    expect(saved.rooms[1].opportunities?.length).toBeGreaterThan(0)
    expect(saved.evidence.some(({ kind, mistakeTag }) => kind === 'repair_pass' && mistakeTag === tag)).toBe(!error)
    if (error) expect(saved.patterns.some(({ status, mistakeTag }) => status === 'open' && mistakeTag === tag)).toBe(true)
    const target = conceptRow(page, new RegExp(`^${skill}$`, 'i'))
    await expect(target).toHaveCount(1)
    if (error) {
      await expect(target.getByText('Needs more practice', { exact: true })).toBeVisible()
      await expect(target.getByText(/Correct on the assessment.*Gameplay did not independently verify/)).toBeVisible()
      await expect(target.getByText('Understanding demonstrated', { exact: true })).toHaveCount(0)
      await page.screenshot({ path: info.outputPath(`report-with-assistance-${topic}.png`), fullPage: true })
    } else {
      await expect(target.getByText('Understanding demonstrated', { exact: true })).toBeVisible()
      await expect(target.getByText(/independently corrected an earlier mistake/)).toBeVisible()
    }
  })
}

for (const topic of ['loops', 'recursion'] as const) {
  test(`a correct ${topic} reasoning answer explains and rehearses the original step before resuming`, async ({ page }) => {
    await openWorld(page, topic)
    const choice = topic === 'loops' ? 'Exit loop' : 'Base altar'
    const correctReason = topic === 'loops' ? 'True' : 'False'
    const correctAction = topic === 'loops' ? 'Run body' : 'Descend'
    await action(page, choice)
    await action(page, correctReason)
    const outcome = page.getByRole('heading', { name: 'Correct reasoning answer' })
    await expect(outcome).toBeFocused()
    await expect(page.getByRole('figure', { name: 'Correct operation preview' })).toBeVisible()
    await expect(page.locator('.prop-label-preview')).toHaveText(correctAction)
    await expect(page.getByText(/Step 1 of/)).toBeVisible()
    await page.keyboard.press('e')
    await expect(page.getByText(/Step 1 of/)).toBeVisible()
    await action(page, 'Try again')
    await expect(page.getByText(/Step 1 of/)).toBeVisible()
    await action(page, correctAction)
    await expect(page.getByText(/Step 2 of/)).toBeVisible()
  })
}
