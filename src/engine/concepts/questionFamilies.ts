import { shuffled, deriveSeed } from '../rng'
import type { LevelConfig, QuestionShape, Skill, TrialId } from '../types'

export type QuestionFamily<C extends LevelConfig> = Readonly<{
  id: string
  trialId: TrialId
  shape?: QuestionShape
  contentVersion: 1
  purpose: 'gameplay'
  entry: boolean
  skills: readonly Skill[]
  generate: (seed: number) => C
}>

export function questionFamilies<C extends LevelConfig>(trialId: TrialId, skills: readonly Skill[],
  base: (seed: number) => C, shapes: readonly QuestionShape[], coverage: Partial<Record<QuestionShape, readonly Skill[]>> = {}) {
  const families: readonly QuestionFamily<C>[] = [undefined, ...shapes].map((shape) => ({
    id: familyId(trialId, shape), trialId, shape, contentVersion: 1, purpose: 'gameplay',
    entry: shape === undefined, skills: shape ? coverage[shape] ?? skills : skills,
    generate: (seed) => shape === undefined ? base(seed) : { ...base(seed), shape },
  }))
  return {
    questionFamilies: families,
    entry: families.find(({ entry }) => entry)!.generate,
    candidates: ({ seed }: { seed: number }) => {
      const streams = families.map((_, index) => shuffled(Array.from({ length: 32 }, (_, i) => i), deriveSeed(seed, index + 1)))
      return Array.from({ length: 32 }, (_, i) => {
        const index = i % families.length
        return families[index].generate(streams[index][Math.floor(i / families.length)])
      })
    },
  }
}

export const familyId = (trialId: TrialId, shape?: QuestionShape) => `${trialId}/${shape ?? 'base'}`

// The exact bounded exposure log also identifies structures, including the unambiguous legacy base signatures.
export function exposureFamily(identity: string) {
  const [world, category, form, ...operands] = identity.split('/')
  if (!category || !form || !operands.length || !/^[a-z0-9-]+$/.test(form) || !/^[a-z][a-z0-9-]*$/.test(category)) return
  return `${world}.${category}/${/^\d+$/.test(form) ? 'base' : form}`
}
