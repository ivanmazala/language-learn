import { useCallback, useEffect, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  DEFAULT_NEW_PER_DAY, NOT_INTRODUCED, db, getMeta, introduce, newIntroducedToday, saveReview, seedIfEmpty, setMeta,
  type CardRec,
} from './lib/db'
import { review, retrievability, type Grade, MIN } from './lib/scheduler'
import { canListen, hasDutchVoice, listen, similarity, speak } from './lib/speech'

type Mode = 'home' | 'study' | 'deck'

export default function App() {
  const [ready, setReady] = useState(false)
  const [mode, setMode] = useState<Mode>('home')
  useEffect(() => { seedIfEmpty().then(() => setReady(true)) }, [])
  if (!ready) return <p className="center">Loading…</p>
  return (
    <main>
      <header>
        <h1 onClick={() => setMode('home')}>🇳🇱 Leer Nederlands</h1>
        <nav>
          <button className={mode === 'home' ? 'on' : ''} onClick={() => setMode('home')}>Today</button>
          <button className={mode === 'deck' ? 'on' : ''} onClick={() => setMode('deck')}>Phrases</button>
        </nav>
      </header>
      {mode === 'home' && <Home start={() => setMode('study')} />}
      {mode === 'study' && <Study done={() => setMode('home')} />}
      {mode === 'deck' && <Deck />}
    </main>
  )
}

function useStats() {
  return useLiveQuery(async () => {
    const now = Date.now()
    const all = await db.cards.toArray()
    const intro = all.filter((c) => c.sched)
    const due = intro.filter((c) => c.due <= now).length
    const soon = intro.filter((c) => c.due > now && c.due <= now + 10 * MIN).length
    const learned = intro.filter((c) => c.sched!.ladder >= 3).length
    const rets = intro.map((c) => retrievability(c.sched!, now)).filter((x): x is number => x != null)
    const avg = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : null
    const cap = await getMeta('newPerDay', DEFAULT_NEW_PER_DAY)
    const introduced = await newIntroducedToday(now)
    const unseen = all.length - intro.length
    return { total: all.length, due, soon, learned, avg, newLeft: Math.min(Math.max(cap - introduced, 0), unseen), cap, unseen }
  }, [], null)
}

function Home({ start }: { start: () => void }) {
  const st = useStats()
  const [voice, setVoice] = useState(true)
  useEffect(() => {
    const check = () => setVoice(hasDutchVoice())
    check()
    speechSynthesis.addEventListener?.('voiceschanged', check)
    return () => speechSynthesis.removeEventListener?.('voiceschanged', check)
  }, [])
  if (!st) return null
  const todo = st.due + st.newLeft
  return (
    <section>
      <div className="stats">
        <Stat n={st.due} label="reviews due" />
        <Stat n={st.newLeft} label="new today" />
        <Stat n={`${st.learned}/${st.total}`} label="in long-term" />
        <Stat n={st.avg == null ? '–' : `${Math.round(st.avg * 100)}%`} label="avg. recall" />
      </div>
      <button className="primary" onClick={start} disabled={todo + st.soon === 0}>
        {todo > 0 ? `Start (${todo})` : st.soon > 0 ? `Review ${st.soon} early` : 'All done for today 🎉'}
      </button>
      <label className="row">
        New phrases per day
        <input type="number" min={0} max={20} value={st.cap} onChange={(e) => setMeta('newPerDay', Number(e.target.value))} />
      </label>
      <p className="hint">
        Every phrase is recalled <b>3 times</b> (in ~10 min, next day, and again) before the forgetting-curve scheduler
        (FSRS) takes over with growing intervals. At 5 new phrases/day, 500 phrases take ~100 days.
      </p>
      {!voice && <p className="warn">No Dutch voice found. In Android Settings → General management → Text-to-speech, install Dutch (Nederlands).</p>}
      {!canListen && <p className="warn">Speech recognition isn't available in this browser; use Chrome on Android.</p>}
    </section>
  )
}

const Stat = ({ n, label }: { n: number | string; label: string }) => (
  <div className="stat"><b>{n}</b><span>{label}</span></div>
)

/** Builds the next card to show: due reviews first, then new phrases within the daily cap. */
async function nextCard(early: boolean): Promise<{ card: CardRec; isNew: boolean } | null> {
  const now = Date.now()
  const horizon = early ? now + 10 * MIN : now
  const due = await db.cards.where('due').belowOrEqual(horizon).filter((c) => !!c.sched).sortBy('due')
  if (due.length) return { card: due[0], isNew: false }
  const cap = await getMeta('newPerDay', DEFAULT_NEW_PER_DAY)
  if ((await newIntroducedToday(now)) < cap) {
    const fresh = await db.cards.where('due').equals(NOT_INTRODUCED).sortBy('order')
    if (fresh.length) return { card: fresh[0], isNew: true }
  }
  return null
}

function Study({ done }: { done: () => void }) {
  const [cur, setCur] = useState<{ card: CardRec; isNew: boolean } | null | undefined>(undefined)
  const [shown, setShown] = useState(false)
  const [early, setEarly] = useState(false)
  const [count, setCount] = useState(0)

  const load = useCallback(async (e = early) => {
    setShown(false)
    setCur(await nextCard(e))
  }, [early])
  useEffect(() => { load() }, [])  // eslint-disable-line react-hooks/exhaustive-deps

  if (cur === undefined) return <p className="center">…</p>
  if (cur === null) {
    return (
      <section className="center">
        <h2>Session finished ✅</h2>
        <p>{count} cards done. Come back later today for the 10-minute repeats, and tomorrow for the next ones.</p>
        <button className="primary" onClick={() => { setEarly(true); load(true) }}>Review items due in the next 10 min</button>
        <button onClick={done}>Back</button>
      </section>
    )
  }
  const { card, isNew } = cur

  const grade = async (g: Grade) => {
    const now = Date.now()
    await saveReview(card, review(card.sched!, g, now), g, now)
    setCount((c) => c + 1)
    load()
  }
  const gotIt = async () => {
    await introduce(card, Date.now())
    setCount((c) => c + 1)
    load()
  }

  return (
    <section className="card">
      <div className="topic">{card.topic} {isNew ? '· NEW' : `· step ${Math.min(card.sched!.ladder, 3)}/3`}</div>
      {isNew ? (
        <>
          <h2 className="nl">{card.nl}</h2>
          <p className="en">{card.en}</p>
          <button onClick={() => speak(card.nl)}>🔊 Listen</button>
          <Mnemonic card={card} />
          <p className="hint">Say it out loud 3 times, picture the image, then continue.</p>
          <button className="primary" onClick={gotIt}>Got it →</button>
        </>
      ) : !shown ? (
        <>
          <p className="prompt">Say this in Dutch:</p>
          <h2 className="en big">{card.en}</h2>
          <button className="primary" onClick={() => { setShown(true); speak(card.nl) }}>Show answer</button>
        </>
      ) : (
        <>
          <h2 className="nl">{card.nl}</h2>
          <p className="en">{card.en}</p>
          <div className="row">
            <button onClick={() => speak(card.nl)}>🔊 Again</button>
            <Speak target={card.nl} />
          </div>
          <Mnemonic card={card} />
          <div className="grades">
            <button className="again" onClick={() => grade('again')}>Again</button>
            <button onClick={() => grade('hard')}>Hard</button>
            <button className="good" onClick={() => grade('good')}>Good</button>
            <button onClick={() => grade('easy')}>Easy</button>
          </div>
        </>
      )}
    </section>
  )
}

function Speak({ target }: { target: string }) {
  const [res, setRes] = useState<string>('')
  const [busy, setBusy] = useState(false)
  if (!canListen) return null
  const go = async () => {
    setBusy(true); setRes('Listening…')
    try {
      const heard = await listen()
      const sc = Math.round(similarity(target, heard) * 100)
      setRes(heard ? `${sc >= 80 ? '✅' : '🔁'} ${sc}% — heard: “${heard.split(' | ')[0]}”` : 'Nothing heard, try again')
    } catch (e) { setRes(String((e as Error).message)) }
    setBusy(false)
  }
  return <><button disabled={busy} onClick={go}>🎤 Speak</button><p className="hint grow">{res}</p></>
}

function Mnemonic({ card }: { card: CardRec }) {
  const [edit, setEdit] = useState(false)
  const [val, setVal] = useState(card.userMnemonic ?? card.mnemonic)
  useEffect(() => { setVal(card.userMnemonic ?? card.mnemonic); setEdit(false) }, [card.id, card.userMnemonic, card.mnemonic])
  return (
    <div className="mnemonic">
      {edit ? (
        <>
          <textarea value={val} onChange={(e) => setVal(e.target.value)} rows={3} />
          <button onClick={async () => { await db.cards.update(card.id, { userMnemonic: val }); setEdit(false) }}>Save</button>
        </>
      ) : (
        <>💡 {val} <button className="link" onClick={() => setEdit(true)}>edit</button></>
      )}
    </div>
  )
}

function Deck() {
  const cards = useLiveQuery(() => db.cards.orderBy('order').toArray(), [], [])
  const [open, setOpen] = useState<string | null>(null)
  return (
    <section>
      <ul className="deck">
        {cards.map((c) => (
          <li key={c.id} onClick={() => setOpen(open === c.id ? null : c.id)}>
            <div className="row"><b>{c.nl}</b><span className="badge">{c.sched ? (c.sched.ladder >= 3 ? 'long-term' : `step ${c.sched.ladder}/3`) : 'new'}</span></div>
            <div className="en">{c.en}</div>
            {open === c.id && <Mnemonic card={c} />}
          </li>
        ))}
      </ul>
    </section>
  )
}
