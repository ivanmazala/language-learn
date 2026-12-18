import { describe, expect, it } from 'vitest'
import { checkTyped, similarity } from './text'
import { SEED } from '../data/seed'

describe('checkTyped', () => {
  it('accepts a correct answer regardless of case and punctuation', () => {
    expect(checkTyped('Ik begrijp het niet.', 'ik begrijp het niet').every((w) => w.ok)).toBe(true)
  })
  it('marks only the misspelled word', () => {
    const r = checkTyped('Ik begrijp het niet.', 'ik begrijpt het niet')
    expect(r.map((w) => w.ok)).toEqual([true, false, true, true])
  })
  it('marks a missing word without shifting the rest', () => {
    const r = checkTyped('Kunt u mij helpen?', 'kunt mij helpen')
    expect(r.map((w) => w.ok)).toEqual([true, false, true, true])
  })
})

describe('similarity', () => {
  it('pools alternatives and tolerates small recognition errors', () => {
    expect(similarity('Hoe gaat het met u?', 'hoe gaat het met jou | hoe gaat het met u')).toBe(1)
    expect(similarity('Goedemorgen', 'goede morgen')).toBeLessThan(1)
  })
})

describe('deck', () => {
  it('has unique ids and keeps the original starter ids', () => {
    const ids = SEED.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const id of ['g01', 'g08', 'c08', 'p05', 't02', 's04', 'd02', 'm04']) expect(ids).toContain(id)
  })
  it('has a literal translation for every phrase', () => {
    expect(SEED.filter((p) => !p.lit)).toEqual([])
  })
})
