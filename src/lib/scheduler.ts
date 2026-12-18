import { createEmptyCard, fsrs, generatorParameters, Rating, State, type Card as FsrsCard } from 'ts-fsrs'

/**
 * Scheduling = a 3-step "ladder" followed by FSRS (forgetting-curve model).
 *
 * Every phrase must be recalled successfully 3 times before FSRS takes over:
 *   success 1 -> again in ~10 min (same session / later today)
 *   success 2 -> again tomorrow
 *   success 3 -> handed to FSRS, which schedules expanding intervals.
 * A failure on the ladder restarts it; a failure under FSRS (lapse) sends the
 * phrase back to the ladder start.
 */

export type Grade = 'again' | 'hard' | 'good' | 'easy'

export interface Schedule {
  /** consecutive successful recalls on the ladder (0..3) */
  ladder: number
  due: number // epoch ms
  fsrs?: FsrsCard
  reps: number
  lapses: number
}

export const MIN = 60_000
export const DAY = 24 * 60 * MIN
export const LADDER_GAPS = [10 * MIN, 20 * 60 * MIN] // after success 1, after success 2

const f = fsrs(generatorParameters({ enable_fuzz: false, enable_short_term: false, request_retention: 0.9, maximum_interval: 120 }))

export function newSchedule(now: number): Schedule {
  return { ladder: 0, due: now, reps: 0, lapses: 0 }
}

const RATING = { again: Rating.Again, hard: Rating.Hard, good: Rating.Good, easy: Rating.Easy } as const

export function review(s: Schedule, grade: Grade, now: number): Schedule {
  const date = new Date(now)
  const next: Schedule = { ...s, reps: s.reps + 1 }

  if (s.fsrs) {
    // Already graduated to FSRS.
    if (grade === 'again') {
      return { ...next, ladder: 0, fsrs: undefined, lapses: s.lapses + 1, due: now + 5 * MIN }
    }
    const card = f.next(s.fsrs, date, RATING[grade]).card
    return { ...next, fsrs: card, due: card.due.getTime() }
  }

  // On the ladder.
  if (grade === 'again') return { ...next, ladder: 0, due: now + MIN }
  const ladder = s.ladder + 1
  if (ladder < 3) {
    // 'hard' repeats the same step soon instead of advancing the gap
    const gap = grade === 'hard' ? LADDER_GAPS[0] : LADDER_GAPS[ladder - 1]
    return { ...next, ladder: grade === 'hard' ? s.ladder : ladder, due: now + gap }
  }
  // 3rd successful recall: graduate to FSRS.
  const first = f.next(createEmptyCard(date), date, RATING[grade === 'hard' ? 'good' : grade]).card
  // ensure at least 1 day before the first FSRS review
  const due = Math.max(first.due.getTime(), now + DAY)
  return { ...next, ladder: 3, fsrs: { ...first, due: new Date(due) }, due }
}

/** Probability of recall right now (0..1); null for cards not yet on FSRS. */
export function retrievability(s: Schedule, now: number): number | null {
  if (!s.fsrs || s.fsrs.state === State.New) return null
  return f.get_retrievability(s.fsrs, new Date(now), false) as number
}

export function isLearned(s: Schedule) {
  return s.ladder >= 3
}
