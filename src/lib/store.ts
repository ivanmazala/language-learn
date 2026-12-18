import { useSyncExternalStore } from 'react'
import { SEED, type SeedPhrase } from '../data/seed'
import { newSchedule, type Schedule } from './scheduler'
import { use } from './claude'

/**
 * Content (phrases, default mnemonics) ships with the app; only the learner's
 * progress is persisted: one record per introduced phrase, plus a meta record.
 * Backend: the artifact's per-user private db when available, else localStorage.
 */

export interface Progress { sched: Schedule; userMnemonic?: string; updatedAt: number }
export interface Meta { newPerDay: number; intro: { day: string; n: number }; flags?: string[] }
export interface CardRec extends SeedPhrase { order: number; progress?: Progress; draftMnemonic?: string }

export const DEFAULT_NEW_PER_DAY = 5

interface Backend {
  name: 'cloud' | 'local' | 'memory'
  load(): Promise<{ progress: Record<string, Progress>; meta?: Meta }>
  saveProgress(id: string, p: Progress): Promise<void>
  saveMeta(m: Meta): Promise<void>
}

// ---------- backends ----------

const LS_KEY = 'leer-nederlands-v1'

function localBackend(): Backend {
  let mem: { progress: Record<string, Progress>; meta?: Meta } = { progress: {} }
  let ok = true
  try { mem = JSON.parse(localStorage.getItem(LS_KEY) ?? 'null') ?? mem } catch { ok = false }
  const flush = async () => { try { localStorage.setItem(LS_KEY, JSON.stringify(mem)) } catch { /* not persisted */ } }
  return {
    name: ok ? 'local' : 'memory',
    load: async () => mem,
    saveProgress: async (id, p) => { mem.progress[id] = p; await flush() },
    saveMeta: async (m) => { mem.meta = m; await flush() },
  }
}

const META_ID = '_meta'

async function cloudBackend(): Promise<Backend | null> {
  const [db, user] = await Promise.all([use('db'), use('user')])
  if (!db || !user) return null
  const uid = await user.id().catch(() => null)
  if (!uid) return null
  const col = db.collection('data/users/' + uid)
  // one write at a time per document
  const chains = new Map<string, Promise<void>>()
  const write = (id: string, body: object) => {
    const prev = chains.get(id) ?? Promise.resolve()
    const next = prev.then(() => col.doc(id).set(body)).catch(async (e: { code?: string }) => {
      if (e?.code === 'unavailable') { await new Promise((r) => setTimeout(r, 800 + Math.random() * 800)); return col.doc(id).set(body) }
      throw e
    })
    chains.set(id, next.catch(() => undefined))
    return next
  }
  return {
    name: 'cloud',
    async load() {
      const snap = await Promise.race([
        col.get(),
        new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 10_000)),
      ]) as { docs: { id: string; data(): any }[] }
      const progress: Record<string, Progress> = {}
      let meta: Meta | undefined
      for (const d of snap.docs) {
        if (d.id === META_ID) meta = d.data() as Meta
        else progress[d.id] = d.data() as Progress
      }
      return { progress, meta }
    },
    saveProgress: (id, p) => write(id, p),
    saveMeta: (m) => write(META_ID, m),
  }
}

// ---------- store ----------

type State = { status: 'loading' | 'ready' | 'error'; error?: string; backend?: Backend['name']; cards: CardRec[]; meta: Meta }

let backend: Backend
let state: State = {
  status: 'loading',
  cards: SEED.map((p, i) => ({ ...p, order: i })),
  meta: { newPerDay: DEFAULT_NEW_PER_DAY, intro: { day: '', n: 0 } },
}
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const set = (patch: Partial<State>) => { state = { ...state, ...patch }; emit() }

export function useStore() {
  return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f) }, () => state)
}
export const getState = () => state

export async function init() {
  try {
    backend = (await cloudBackend()) ?? localBackend()
    const { progress, meta } = await backend.load()
    set({
      status: 'ready',
      backend: backend.name,
      cards: state.cards.map((c) => (progress[c.id] ? { ...c, progress: progress[c.id] } : c)),
      meta: meta ?? state.meta,
    })
  } catch (e) {
    set({ status: 'error', error: 'Could not load your progress. Check your connection and reopen the page.' })
    console.error(e)
  }
}

const reportSaveError = (e: unknown) => {
  console.error(e)
  set({ error: 'Last change was not saved. Check your connection.' })
}

function putProgress(id: string, p: Progress) {
  set({ error: undefined, cards: state.cards.map((c) => (c.id === id ? { ...c, progress: p } : c)) })
  backend.saveProgress(id, JSON.parse(JSON.stringify(p))).catch(reportSaveError)
}

function putMeta(m: Meta) {
  set({ meta: m })
  backend.saveMeta(m).catch(reportSaveError)
}

export const dayKey = (now: number) => new Date(now).toLocaleDateString('sv') // YYYY-MM-DD local

export const introducedToday = (now: number) => (state.meta.intro.day === dayKey(now) ? state.meta.intro.n : 0)

export function introduce(card: CardRec, now: number) {
  putProgress(card.id, { sched: { ...newSchedule(now), due: now + 5 * 60_000 }, userMnemonic: card.progress?.userMnemonic ?? card.draftMnemonic, updatedAt: now })
  putMeta({ ...state.meta, intro: { day: dayKey(now), n: introducedToday(now) + 1 } })
}

export function saveReview(card: CardRec, sched: Schedule, now: number) {
  putProgress(card.id, { ...card.progress, sched, updatedAt: now })
}

export function saveMnemonic(card: CardRec, text: string) {
  if (!card.progress) {
    // not introduced yet: keep it locally on the card until introduction persists it
    set({ cards: state.cards.map((c) => (c.id === card.id ? { ...c, draftMnemonic: text } : c)) })
    return
  }
  putProgress(card.id, { ...card.progress, userMnemonic: text, updatedAt: Date.now() })
}

export function toggleFlag(id: string) {
  const f = new Set(state.meta.flags ?? [])
  if (f.has(id)) f.delete(id)
  else f.add(id)
  putMeta({ ...state.meta, flags: [...f] })
}

export function setNewPerDay(n: number) {
  putMeta({ ...state.meta, newPerDay: Math.max(0, Math.min(20, n || 0)) })
}

/** Next card to show: due reviews first, then new phrases within today's cap. */
export function nextCard(now: number, early: boolean): { card: CardRec; isNew: boolean } | null {
  const horizon = early ? now + 10 * 60_000 : now
  const due = state.cards.filter((c) => c.progress && c.progress.sched.due <= horizon)
    .sort((a, b) => a.progress!.sched.due - b.progress!.sched.due)
  if (due.length) return { card: due[0], isNew: false }
  if (introducedToday(now) < state.meta.newPerDay) {
    const fresh = state.cards.find((c) => !c.progress)
    if (fresh) return { card: fresh, isNew: true }
  }
  return null
}
