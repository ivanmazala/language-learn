import Dexie, { type Table } from 'dexie'
import { SEED } from '../data/seed'
import { newSchedule, type Schedule } from './scheduler'

export interface CardRec {
  id: string
  topic: string
  nl: string
  en: string
  mnemonic: string
  userMnemonic?: string
  verified: boolean
  order: number
  /** null until the phrase has been introduced */
  sched: Schedule | null
  due: number // mirrors sched.due, Infinity-like for unintroduced cards
}

export interface LogRec {
  id?: number
  cardId: string
  at: number
  grade: string
}

export interface MetaRec {
  key: string
  value: unknown
}

class AppDB extends Dexie {
  cards!: Table<CardRec, string>
  log!: Table<LogRec, number>
  meta!: Table<MetaRec, string>
  constructor() {
    super('leer-nederlands')
    this.version(1).stores({ cards: 'id, due, order, topic', log: '++id, cardId, at', meta: 'key' })
  }
}

export const db = new AppDB()

export const NOT_INTRODUCED = Number.MAX_SAFE_INTEGER

export async function seedIfEmpty() {
  if ((await db.cards.count()) > 0) return
  await db.cards.bulkAdd(
    SEED.map((p, i) => ({ ...p, verified: true, order: i, sched: null, due: NOT_INTRODUCED })),
  )
}

export const DEFAULT_NEW_PER_DAY = 5

export async function getMeta<T>(key: string, fallback: T): Promise<T> {
  const r = await db.meta.get(key)
  return (r?.value as T) ?? fallback
}
export const setMeta = (key: string, value: unknown) => db.meta.put({ key, value })

const dayKey = (now: number) => new Date(now).toLocaleDateString('sv') // YYYY-MM-DD local

export async function newIntroducedToday(now: number): Promise<number> {
  const rec = await getMeta<{ day: string; n: number }>('intro', { day: '', n: 0 })
  return rec.day === dayKey(now) ? rec.n : 0
}

export async function introduce(card: CardRec, now: number) {
  const s: Schedule = { ...newSchedule(now), due: now + 5 * 60_000 }
  await db.cards.update(card.id, { sched: s, due: s.due })
  const n = (await newIntroducedToday(now)) + 1
  await setMeta('intro', { day: dayKey(now), n })
}

export async function saveReview(card: CardRec, sched: Schedule, grade: string, now: number) {
  await db.cards.update(card.id, { sched, due: sched.due })
  await db.log.add({ cardId: card.id, at: now, grade })
}
