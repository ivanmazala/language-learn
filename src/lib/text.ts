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
  if (!t.length) return 0
  // heard may hold several alternatives separated by " | "; pool their words (lenient on purpose)
  const h = norm(heard.replace(/\|/g, ' '))
  return t.filter((w) => h.some((x) => lev(w, x) <= Math.max(1, Math.floor(w.length / 3)))).length / t.length
}

/** Best single alternative, for display. */
export const firstGuess = (heard: string) => heard.split(' | ')[0]

/** Word-by-word spelling check of a typed answer. */
export function checkTyped(target: string, typed: string): { word: string; ok: boolean }[] {
  const tw = target.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean)
  const key = (w: string) => w.toLowerCase().replace(/[.,!?']/g, '')
  const yw = typed.replace(/[.,!?]/g, '').split(/\s+/).filter(Boolean).map(key)
  // LCS alignment so one missing word does not mark everything after it wrong
  const n = tw.length, m = yw.length
  const d = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0))
  for (let i = n - 1; i >= 0; i--)
    for (let j = m - 1; j >= 0; j--)
      d[i][j] = key(tw[i]) === yw[j] ? d[i + 1][j + 1] + 1 : Math.max(d[i + 1][j], d[i][j + 1])
  const out: { word: string; ok: boolean }[] = []
  let i = 0, j = 0
  while (i < n) {
    if (j < m && key(tw[i]) === yw[j]) { out.push({ word: tw[i], ok: true }); i++; j++ }
    else if (j < m && d[i][j + 1] >= d[i + 1][j]) j++
    else { out.push({ word: tw[i], ok: false }); i++ }
  }
  return out
}
