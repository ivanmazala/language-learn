import { describe, expect, it } from 'vitest'
import { DAY, MIN, newSchedule, review } from './scheduler'

describe('ladder', () => {
  it('requires 3 successful recalls before FSRS, with growing gaps', () => {
    let t = 0
    let s = newSchedule(t)
    s = review(s, 'good', t)
    expect(s.ladder).toBe(1)
    expect(s.due - t).toBe(10 * MIN)
    t = s.due
    s = review(s, 'good', t)
    expect(s.ladder).toBe(2)
    expect(s.fsrs).toBeUndefined()
    expect(s.due - t).toBeGreaterThanOrEqual(12 * 60 * MIN)
    t = s.due
    s = review(s, 'good', t)
    expect(s.ladder).toBe(3)
    expect(s.fsrs).toBeDefined()
    expect(s.due - t).toBeGreaterThanOrEqual(DAY)
  })

  it('restarts the ladder on a miss', () => {
    let s = newSchedule(0)
    s = review(s, 'good', 0)
    s = review(s, 'again', s.due)
    expect(s.ladder).toBe(0)
  })

  it('intervals expand under FSRS and lapses return to the ladder', () => {
    let t = 0
    let s = newSchedule(t)
    for (let i = 0; i < 3; i++) { s = review(s, 'good', t); t = s.due }
    s = review(s, 'good', t)
    const gap1 = s.due - t
    t = s.due
    s = review(s, 'good', t)
    expect(s.due - t).toBeGreaterThan(gap1)
    t = s.due
    s = review(s, 'again', t)
    expect(s.ladder).toBe(0)
    expect(s.lapses).toBe(1)
  })
})
