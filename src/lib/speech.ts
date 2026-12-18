import { use } from './claude'

/* eslint-disable @typescript-eslint/no-explicit-any */
let tts: any = null
let dict: any = null
use('tts').then((t) => { tts = t })
use('dictation').then((d) => {
  dict = d
  if (!d) return
  d.onPartial?.(({ text }: { text: string }) => dictHandlers?.partial(text))
  d.onFinal?.(({ text }: { text: string }) => dictHandlers?.final(text))
  d.onState?.(({ state }: { state: string }) => dictHandlers?.state(state))
})
let dictHandlers: { partial(t: string): void; final(t: string): void; state(s: string): void } | null = null

// ---------- text to speech ----------

function browserSpeak(text: string, rate: number) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'nl-NL'
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith('nl'))
  if (v) u.voice = v
  u.rate = rate
  speechSynthesis.speak(u)
}

/** Call from a click handler. */
export function speak(text: string, slow = false) {
  if (tts) {
    tts.speak(text, { language: 'nl', rate: slow ? 0.7 : 0.85 }).catch((e: { code?: string }) => {
      if (e?.code !== 'viewer_stopped') browserSpeak(text, slow ? 0.6 : 0.85)
    })
  } else browserSpeak(text, slow ? 0.6 : 0.85)
}

export const hasVoice = () =>
  !!tts || ('speechSynthesis' in window && speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith('nl')))

// ---------- speech to text ----------

type SR = new () => { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null }
const SRImpl: SR | undefined = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition

export const canListen = () => !!dict || !!SRImpl

export interface Listening { stop(): Promise<string> }

/**
 * Start listening. MUST be called synchronously from a click (no await before it).
 * Resolves `done` with the transcript when the speaker stops or `stop()` is called.
 */
export function startListening(onPartial: (t: string) => void): { done: Promise<string>; stop(): void } {
  if (dict) {
    let text = ''
    let resolve!: (t: string) => void
    let reject!: (e: unknown) => void
    const done = new Promise<string>((res, rej) => { resolve = res; reject = rej })
    dictHandlers = {
      partial: (t) => onPartial((text + ' ' + t).trim()),
      final: (t) => { text = (text + ' ' + t).trim(); onPartial(text) },
      state: (s) => { if (s === 'idle') { dictHandlers = null; resolve(text) } },
    }
    dict.start().catch((e: { code?: string }) => { dictHandlers = null; reject(new Error(e?.code === 'not_granted' ? 'Microphone not allowed' : 'Could not start the microphone')) })
    return { done, stop: () => { dict.stop().catch(() => undefined) } }
  }
  if (!SRImpl) return { done: Promise.reject(new Error('Speech recognition is not available here')), stop: () => undefined }
  const r = new SRImpl()
  r.lang = 'nl-NL'
  r.interimResults = true
  r.maxAlternatives = 1
  let got = ''
  const done = new Promise<string>((resolve, reject) => {
    r.onresult = (e) => {
      got = Array.from(e.results as ArrayLike<ArrayLike<{ transcript: string }>>).map((x) => x[0].transcript).join(' ')
      onPartial(got)
    }
    r.onerror = (e) => reject(new Error(e.error ?? 'speech error'))
    r.onend = () => resolve(got)
  })
  r.start()
  return { done, stop: () => r.stop() }
}

// ---------- scoring ----------

const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean)

function lev(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1))
  return d[a.length][b.length]
}

/** Fraction of target words (0..1) heard, allowing small spelling differences. */
export function similarity(target: string, heard: string) {
  const t = norm(target)
  const h = norm(heard)
  if (!t.length) return 0
  return t.filter((w) => h.some((x) => lev(w, x) <= Math.floor(w.length / 4))).length / t.length
}
