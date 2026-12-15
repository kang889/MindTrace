import { readFile } from 'node:fs/promises'
import { expect, test } from './fixtures'
import type { Page } from '@playwright/test'
import { assessmentSignatures, productAssessmentBank } from '../src/content/assessmentForms'
import { loops } from '../src/content/loops'
import { recursion } from '../src/content/recursion'
import { buildProgram } from '../src/engine/generate'
import { signature } from '../src/engine/signature'
import type { LegacyTopic } from '../src/content/assessmentForms'
import type { Program, Step, Topic } from '../src/engine/types'
import type { LearningReport } from '../src/learning/mastery'
import { skillNames } from '../src/learning/misconceptions'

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
  await expect(page.locator('.line-text').first()).toBeVisible()
  const source = (await page.locator('.line-text').allTextContents()).join('\n')
  if (topic === 'loops') {
    const match = /sum = (-?\d+);\s*for \(int i = (-?\d+); i <= (-?\d+); i\+\+\)/.exec(source)
    if (!match) throw new Error(`Expected an equivalent loop, got ${source}`)
    return buildProgram({ ...loops.entry, start: Number(match[2]), bound: Number(match[3]), initialSum: Number(match[1]) })
  }
  const call = /Trace f\((\d+)\)/.exec(source)
  const base = /if \(n == (0|1)\) return (\d+);/.exec(source)
  if (!call || !base) throw new Error(`Expected an equivalent recursion trace, got ${source}`)
  return buildProgram({ ...recursion.entry, n: Number(call[1]), base: base[1] === '1' ? 1 : 0, baseValue: Number(base[2]) })
}

async function openWorld(page: Page, topic: Topic) {
  await page.goto(`./#/play/${topic}`)
  await action(page, 'Read the sign')
  await expect(page.getByText('Challenge 1 of 2')).toBeVisible()
}

async function completeTransfer(page: Page, topic: LegacyTopic, failFirst = false) {
  const first = page.getByRole('heading', { name: 'Final assessment 1 of 3' })
  await expect(first).toBeVisible()
  await expect(page.locator('[aria-current="step"] > span:last-child')).toHaveText('Assessment')
  await expect(page.locator('canvas')).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Help' })).toHaveCount(0)
  for (let index = 0; index < 3; index++) {
    await expect(page.getByRole('heading', { name: `Final assessment ${index + 1} of 3` })).toBeVisible()
    await expect(page.getByText('Expected answer', { exact: true })).toHaveCount(0)
    const code = (await page.locator('.line-text').allTextContents()).map((line) => line.trim()).join('\n')
    const item = productAssessmentBank[topic].find(({ code: itemCode }) => itemCode.map((line) => line.trim()).join('\n') === code)
    if (!item) throw new Error(`Unrecognised assessment item: ${code}`)
    await page.getByRole('radio', { name: item.answers[failFirst && index === 0 ? 1 : item.correct], exact: true }).check()
    await action(page, index === 2 ? 'Submit and view report' : 'Submit and continue')
  }
  await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
  await expect(page.getByText(failFirst ? '2 / 3 correct' : '3 / 3 correct')).toBeVisible()
  await expect(page.getByText('2 of 2 challenges complete.')).toBeVisible()
  await expect(page.getByRole('region', { name: 'Session summary' })).toBeVisible()
  await expect(page.getByRole('region', { name: 'Concept results' }).getByRole('listitem')).toHaveCount(4)
  await expect(page.getByRole('link', { name: 'Play again' })).toHaveAttribute('href', `#/play/${topic}`)
  await expect(page.getByRole('link', { name: 'Choose another world' })).toHaveAttribute('href', '#/topics')
  await expect(page.getByText(/next focus|recommended next practice|learning pathway/i)).toHaveCount(0)
}

const conceptResults = (page: Page) => page.getByRole('region', { name: 'Concept results' })
const reportGroup = (page: Page, status: string) => conceptResults(page).getByRole('region', { name: new RegExp(`^${status} \\(`) })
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
    await expect(page.getByRole('heading', { name: 'Discovery checkpoint' })).toBeFocused()
    await expect(page.locator('[aria-current="step"] > span:last-child')).toHaveText('Discover')
    await expect(page.getByText(/Parallel practice gives you a fresh example that uses the same rules/)).toBeVisible()
    await expect(page.getByText(/No mistake or use of help was recorded/)).toBeVisible()
    await action(page, 'Start Challenge 2')
    await expect(page.getByText('Challenge 2 of 2')).toBeVisible()
    const practice = await readPractice(page, topic)
    expect(signature(practice.config)).not.toBe(signature(entry.config))
    await playTrace(page, practice)
    await expect(page.getByRole('heading', { name: 'Practice checkpoint' })).toBeFocused()
    await expect(page.locator('[aria-current="step"] > span:last-child')).toHaveText('Practise')
    await expect(page.getByText(/practice decisions correctly on your first try/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Practise again' })).toBeVisible()
    await expect(page).toHaveURL(/#\/play\//)
    await action(page, 'Start final assessment')
    await expect(page).toHaveURL(/#\/transfer\//)
    if (topic === 'recursion') {
      await page.setViewportSize({ width: 375, height: 812 })
      await expect(page.getByRole('heading', { name: 'Final assessment 1 of 3' })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
      await page.screenshot({ path: info.outputPath('transfer-narrow.png'), fullPage: true })
    }
    await completeTransfer(page, topic, topic === 'recursion')
    const saved = await report(page)
    expect(saved.rooms.map(({ reason }) => reason)).toEqual(['initial', 'parallel'])
    expect(saved.events.filter(({ kind }) => kind === 'variant_started')).toHaveLength(2)
    if (topic === 'recursion') {
      if (!saved.assessment || !('items' in saved.assessment)) throw new Error('Missing manifest')
      const missed = conceptRow(page, skillNames[saved.assessment.items[0].primary])
      await expect(missed).toHaveCount(1)
      await expect(reportGroup(page, 'Needs more practice').getByRole('heading', { name: skillNames[saved.assessment.items[0].primary] })).toBeVisible()
      await expect(missed.getByText('You got a question about this concept wrong in the final assessment.')).toBeVisible()
      await expect(missed.getByText(/^What to practise:/)).toBeVisible()
      await expect(reportGroup(page, 'Understanding demonstrated').getByRole('listitem')).toHaveCount(3)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
      await expect(page.getByText('Expected answer').first()).toBeHidden()
      const review = page.locator('.report-disclosure > summary').filter({ hasText: 'Detailed answer review' })
      await expect(page.locator('.report-review summary').first()).toBeHidden()
      await review.focus()
      await page.keyboard.press('Enter')
      await page.locator('.report-review summary').first().focus()
      await page.keyboard.press('Enter')
      await expect(page.locator('.report-review details').first().getByText('Expected answer')).toBeVisible()
    } else {
      await expect(reportGroup(page, 'Understanding demonstrated').getByRole('listitem')).toHaveCount(4)
    }
    await page.screenshot({ path: info.outputPath(`report-${topic}.png`), fullPage: true })
    if (topic === 'loops') {
      await page.reload()
      await expect(page.getByText('3 / 3 correct')).toBeVisible()
      await expect(page.getByRole('button', { name: 'Export my progress' })).toHaveCount(0)
      await page.getByText('Progress tools', { exact: true }).click()
      const download = page.waitForEvent('download')
      await action(page, 'Export my progress')
      const exported = JSON.parse(await readFile(await (await download).path(), 'utf8'))
      expect(exported.runId).toBe(saved.runId)
      expect(exported.transfer).toHaveLength(3)
      expect(exported.events.some(({ kind }: { kind: string }) => kind === 'transfer_submitted')).toBe(true)
      await action(page, 'Clear local progress')
      await expect(page.getByRole('dialog', { name: 'Clear local progress?' })).toBeVisible()
      await action(page, 'Clear saved data')
      await expect(page.getByRole('heading', { name: 'Choose a concept to practise' })).toBeVisible()
      expect(await page.evaluate(() => localStorage.getItem('mindtrace:v1'))).toBeNull()
    }
  })
}

test('assisted-only gameplay and a previously seen assessment leave a concept unassessed', async ({ page }, info) => {
  await page.addInitScript((signatures) => {
    if (!localStorage.getItem('mindtrace:v1')) {
      localStorage.setItem('mindtrace:v1', JSON.stringify({ schemaVersion: 1, assessmentExposed: { loops: signatures } }))
    }
  }, productAssessmentBank.loops.map(({ signature }) => signature))
  await openWorld(page, 'loops')
  const useHelpOnUpdates = async ({ decision }: Step) => {
    if (decision.skill !== 'L_UPDATE') return
    await action(page, 'Help')
    await action(page, 'Show the current step with help')
    await action(page, 'Return to the room')
  }
  await playTrace(page, entryFor('loops'), useHelpOnUpdates)
  await action(page, 'Start personalised practice')
  await playTrace(page, await readPractice(page, 'loops'), useHelpOnUpdates)
  await action(page, 'Start final assessment')
  await expect(page.getByText('This question is familiar and counts as practice.')).toBeVisible()
  await completeTransfer(page, 'loops')
  await expect(page.getByRole('heading', { name: 'Practice assessment results' })).toBeVisible()
  await expect(page.getByText('All three questions were previously seen.')).toBeVisible()
  const saved = await report(page)
  expect(saved.assessment && 'items' in saved.assessment && saved.assessment.items.every(({ fresh }) => !fresh)).toBe(true)
  expect(saved.evidence.some(({ kind }) => kind === 'transfer_pass')).toBe(false)
  const counter = conceptRow(page, 'Counter updates')
  await expect(reportGroup(page, 'Not assessed').getByRole('heading', { name: 'Counter updates' })).toBeVisible()
  await expect(counter.getByText('We haven’t tested this concept enough yet.')).toBeVisible()
  await counter.getByText('How we know', { exact: true }).click()
  await expect(counter.getByText('You used hints or guided steps during the game.')).toBeVisible()
  await expect(reportGroup(page, 'Needs more practice').getByRole('heading', { name: 'Counter updates' })).toHaveCount(0)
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
      await expect(page.getByRole('figure', { name: 'Correct operation preview' })).toHaveCount(0)
      await action(page, scenario.confirm)
      await expect(page.getByRole('heading', { name: 'Incorrect reasoning answer' })).toBeFocused()
      await expect(page.locator('.reasoning-answer strong').first()).toHaveText(scenario.confirm)
      await expect(page.locator('.prop-label-preview')).toHaveCount(1)
      await expect(page.getByRole('region', { name: 'Room controls' })).toHaveCount(0)
      await expect(page.getByRole('figure', { name: 'Correct operation preview' })).toContainText(step.decision.preview)
      await expect(page.getByRole('button', { name: 'Try again' })).toBeInViewport()
      if (error) await page.screenshot({ path: info.outputPath(`repair-${topic}.png`), fullPage: true })
      await action(page, 'Try again')
    })
    expect(missed).toBe(true)
    const observations = page.getByRole('region', { name: 'Mistakes, help and gaps' })
    await expect(observations.getByText('Incorrect choice · Used help')).toBeVisible()
    await observations.getByText('See your choice').focus()
    await page.keyboard.press('Enter')
    await expect(observations.getByText(/you chose.*The code needed/)).toBeVisible()
    const handoff = page.getByRole('region', { name: 'Your next challenge' })
    await expect(handoff.getByText(/Your reasoning answer showed this difficulty in Challenge 1/)).toBeVisible()
    if (tag === 'L_ACCUM.OVERWRITE') {
      await page.setViewportSize({ width: 375, height: 812 })
      await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
      await page.screenshot({ path: info.outputPath('feedback-discovery-375.png'), fullPage: true })
      await page.setViewportSize({ width: 1280, height: 720 })
    }
    await page.screenshot({ path: info.outputPath(`practice-${skill.replaceAll(' ', '-')}.png`), fullPage: true })
    await action(page, 'Start personalised practice')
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
    await expect(page.getByRole('heading', { name: new RegExp(`^${skill}$`, 'i') })).toBeVisible()
    await expect(page.getByText(error ? /completed a step with help/ : /got each of those decisions right/)).toBeVisible()
    await expect(page.getByRole('region', { name: 'How you did in both challenges' }).getByText('Challenge 1')).toBeVisible()
    await expect(page.getByRole('region', { name: 'How you did in both challenges' }).getByText('Challenge 2')).toBeVisible()
    await page.screenshot({ path: info.outputPath(`checkpoint-${skill.replaceAll(' ', '-')}.png`), fullPage: true })
    await action(page, 'Start final assessment')
    await completeTransfer(page, topic)
    const saved = await report(page)
    expect(saved.rooms[1].target?.mistakeTag).toBe(tag)
    expect(saved.rooms[1].signature).not.toBe(saved.rooms[0].signature)
    expect(saved.rooms[1].opportunities?.length).toBeGreaterThan(0)
    expect(saved.evidence.some(({ kind, mistakeTag }) => kind === 'repair_pass' && mistakeTag === tag)).toBe(!error)
    expect(saved.assessment && 'items' in saved.assessment && saved.assessment.items[0].tags.includes(tag)).toBe(true)
    const target = conceptRow(page, new RegExp(`^${skill}$`, 'i'))
    await expect(target).toHaveCount(1)
    await expect(reportGroup(page, 'Understanding demonstrated').getByRole('heading', { name: new RegExp(`^${skill}$`, 'i') })).toBeVisible()
    await expect(target.getByText(/You answered (a|\d) new questions? about this concept correctly, without help\./)).toBeVisible()
    await expect(target.getByText(/^What to practise:/)).toHaveCount(0)
    // History is secondary evidence inside the expandable "How we know" section.
    const history = target.locator('.concept-details')
    await expect(history.getByText(/corrected an earlier mistake/)).toBeHidden()
    await history.locator('summary').focus()
    await page.keyboard.press('Enter')
    if (error) {
      await expect(history.getByText(/You corrected an earlier mistake about .+ on a new assessment question\./)).toBeVisible()
      await page.screenshot({ path: info.outputPath(`report-with-assistance-${topic}.png`), fullPage: true })
    } else {
      await expect(history.getByText(/You corrected an earlier mistake about .+ in a new challenge without help\./)).toBeVisible()
    }
  })
}

for (const topic of ['loops', 'recursion'] as const) {
  test(`E25–E30: ${topic} verifies two weaknesses and exposes only the assessment item displayed`, async ({ page }, info) => {
    const targets = targeted.filter((scenario) => scenario.topic === topic)
    const mistakes = new Set<string>()
    await openWorld(page, topic)
    await playTrace(page, entryFor(topic), async ({ decision }) => {
      const target = targets.find(({ tag }) => !mistakes.has(tag) && decision.options.some(({ mistakeTag }) => mistakeTag === tag))
      if (!target) return
      const wrong = decision.options.find(({ mistakeTag }) => mistakeTag === target.tag)!
      const check = decision.check!
      mistakes.add(target.tag)
      await action(page, wrong.label)
      await action(page, check.options.find((label, index) => label === target.confirm && index !== check.correct)
        ?? check.options[check.correct === 0 ? 1 : 0])
      await action(page, 'Try again')
    })
    expect(mistakes.size).toBe(2)
    await expect(page.getByRole('region', { name: 'Mistakes, help and gaps' }).getByRole('listitem')).toHaveCount(2)
    await action(page, 'Start personalised practice')
    await playTrace(page, await readPractice(page, topic))
    await expect(page.getByText('Verified without help')).toBeVisible()
    await expect(page.getByText('Still needs a check')).toHaveCount(0)
    await page.setViewportSize({ width: 375, height: 812 })
    await page.screenshot({ path: info.outputPath(`v2-verified-${topic}-narrow.png`), fullPage: true })
    await action(page, 'Start final assessment')
    await expect(page.getByRole('heading', { name: 'Final assessment 1 of 3' })).toBeVisible()
    await expect.poll(() => page.evaluate((world) => JSON.parse(localStorage.getItem('mindtrace:v1') ?? '{}').assessmentExposed?.[world]?.length, topic)).toBe(1)
    await page.getByRole('link', { name: 'Worlds' }).click()
    await action(page, 'Leave assessment')
    await expect(page.getByRole('heading', { name: 'Choose a concept to practise' })).toBeVisible()
    const stored: { reports: LearningReport[]; assessmentExposed: Record<Topic, string[]> } = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('mindtrace:v1')!))
    const [saved] = stored.reports
    expect(saved.completed).toBe(false)
    expect(saved.evidence.filter(({ kind }) => kind === 'repair_pass').map(({ mistakeTag }) => mistakeTag)).toEqual(targets.map(({ tag }) => tag))
    if (!saved.assessment || !('items' in saved.assessment)) throw new Error('Missing frozen assessment')
    expect(saved.assessment.answers).toEqual([])
    expect(saved.assessment.items[0].tags).toContain(targets[0].tag)
    expect(stored.assessmentExposed[topic]).toEqual([saved.assessment.items[0].signature])
    expect(saved.events.filter(({ kind }) => kind === 'assessment_item_displayed').map(({ payload }) => payload.signature))
      .toEqual(stored.assessmentExposed[topic])
  })

  test(`optional ${topic} replays preserve each cycle and adapt to the latest discovery`, async ({ page }, info) => {
    const targets = targeted.filter((scenario) => scenario.topic === topic)
    const signatures = new Set<string>()
    await openWorld(page, topic)
    for (const [index, target] of [...targets, undefined].entries()) {
      if (index) {
        await action(page, 'Practise again')
        await expect(page.locator('.game-frame')).toBeFocused()
        await page.keyboard.press('d')
        await expect(page.locator('.prop-label-near')).toHaveText('Read the sign')
        await page.keyboard.press('e')
      }
      const entry = await readPractice(page, topic)
      signatures.add(signature(entry.config))
      let missed = false
      await playTrace(page, entry, async (step) => {
        const wrong = step.decision.options.find(({ mistakeTag }) => mistakeTag && mistakeTag === target?.tag)
        if (!target || !wrong || missed) return
        missed = true
        await action(page, wrong.label)
        // The base-case check needs the answer opposite to the live condition.
        const check = step.decision.check!
        await action(page, check.options.find((_, choice) => choice !== check.correct && check.options[choice] === target.confirm)
          ?? check.options[check.correct === 0 ? 1 : 0])
        await action(page, 'Try again')
      })
      expect(missed).toBe(Boolean(target))
      await page.getByRole('button', { name: /^Start (personalised practice|Challenge 2)$/ }).click()
      const practice = await readPractice(page, topic)
      signatures.add(signature(practice.config))
      let neededHelp = false
      await playTrace(page, practice, async ({ decision }) => {
        if (index !== 1 || !target || neededHelp || !decision.options.some(({ mistakeTag }) => mistakeTag === target.tag)) return
        neededHelp = true
        await action(page, 'Help')
        await action(page, 'Show the current step with help')
        await action(page, 'Return to the room')
      })
      await expect(page.getByRole('heading', { name: 'Practice checkpoint' })).toBeVisible()
      if (target) await expect(page.getByRole('heading', { name: new RegExp(`^${target.skill}$`, 'i') })).toBeVisible()
      if (index === 1) {
        expect(neededHelp).toBe(true)
        await expect(page.getByText(/completed a step with help/)).toBeVisible()
      }
      await expect(page.getByRole('radio')).toHaveCount(0)
      await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1') ?? '{}').reports?.length)).toBe(index + 1)
      expect(await page.evaluate((world) => JSON.parse(localStorage.getItem('mindtrace:v1') ?? '{}').assessmentExposed?.[world], topic)).toBeUndefined()
    }
    expect(signatures.size).toBe(6)
    expect([...signatures].some((identity) => assessmentSignatures.has(identity))).toBe(false)

    await page.setViewportSize({ width: 375, height: 812 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(375)
    await page.screenshot({ path: info.outputPath(`checkpoint-replay-${topic}-narrow.png`), fullPage: true })
    await action(page, 'Start final assessment')
    await completeTransfer(page, topic)
    await report(page)
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Learning report' })).toBeVisible()
    const completed: LearningReport[] = await page.evaluate(() => JSON.parse(localStorage.getItem('mindtrace:v1')!).reports)
    const [last, second, first] = completed
    expect(new Set(completed.map(({ runId }) => runId)).size).toBe(3)
    expect([last.previousRunId, second.previousRunId]).toEqual([second.runId, first.runId])
    expect([first.rooms[1].target?.mistakeTag, second.rooms[1].target?.mistakeTag]).toEqual(targets.map(({ tag }) => tag))
    expect(last.rooms[1].reason).toBe('parallel')
    expect(last.patterns.filter(({ status }) => status === 'open')).toEqual([])
    expect(second.rooms[1].assistedSteps).toBe(1)
    expect(second.evidence.some(({ kind }) => kind === 'repair_pass')).toBe(false)
    expect([first, second].every((cycle) => cycle.evidence.some(({ kind }) => kind === 'supported')
      && !cycle.assessment && cycle.events.at(-1)?.kind === 'cycle_replayed')).toBe(true)
    for (const cycle of completed) expect(cycle.events.filter(({ kind }) => kind === 'variant_started')).toHaveLength(2)
    await page.getByText('Progress tools', { exact: true }).click()
    const download = page.waitForEvent('download')
    await action(page, 'Export my progress')
    const exported = JSON.parse(await readFile(await (await download).path(), 'utf8'))
    expect(exported.previousPracticeCycles.map(({ runId }: LearningReport) => runId)).toEqual([first.runId, second.runId])
    expect(exported.evidenceSummary.includedRunIds).toEqual([first.runId, second.runId, last.runId])
    expect(exported.evidenceSummary.exposedAssessmentSignatures).toHaveLength(3)
  })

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
