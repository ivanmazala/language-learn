export function speak(text: string, rate = 0.85) {
  if (!('speechSynthesis' in window)) return
  speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'nl-NL'
  const v = speechSynthesis.getVoices().find((x) => x.lang.toLowerCase().startsWith('nl'))
  if (v) u.voice = v
  u.rate = rate
  speechSynthesis.speak(u)
}

export const hasDutchVoice = () =>
  'speechSynthesis' in window && speechSynthesis.getVoices().some((v) => v.lang.toLowerCase().startsWith('nl'))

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

/** Fraction of target words (0..1) that were heard, with fuzzy matching. */
export function similarity(target: string, heard: string) {
  const t = norm(target)
  const h = norm(heard)
  if (!t.length) return 0
  let hit = 0
  for (const w of t) {
    const ok = h.some((x) => lev(w, x) <= Math.floor(w.length / 4))
    if (ok) hit++
  }
  return hit / t.length
}

type SR = { new (): { lang: string; interimResults: boolean; maxAlternatives: number; start(): void; stop(): void; onresult: ((e: any) => void) | null; onerror: ((e: any) => void) | null; onend: (() => void) | null } }
const SRImpl: SR | undefined = (window as any).SpeechRecognition ?? (window as any).webkitSpeechRecognition

export const canListen = !!SRImpl

export function listen(): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!SRImpl) return reject(new Error('Speech recognition is not supported in this browser'))
    const r = new SRImpl()
    r.lang = 'nl-NL'
    r.interimResults = false
    r.maxAlternatives = 3
    let got = ''
    r.onresult = (e) => {
      got = Array.from(e.results[0] as ArrayLike<{ transcript: string }>).map((a) => a.transcript).join(' | ')
    }
    r.onerror = (e) => reject(new Error(e.error ?? 'speech error'))
    r.onend = () => resolve(got)
    r.start()
  })
}
