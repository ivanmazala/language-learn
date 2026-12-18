import { useEffect, useRef, useState } from 'react'
import {
  getState, init, introduce, introducedToday, nextCard, saveMnemonic, saveReview, setNewPerDay, useStore,
  type CardRec,
} from './lib/store'
import { MIN, retrievability, review, type Grade } from './lib/scheduler'
import { canListen, hasVoice, similarity, speak, startListening } from './lib/speech'

type Mode = 'home' | 'study' | 'deck'

export default function App() {
  const st = useStore()
  const [mode, setMode] = useState<Mode>('home')
  useEffect(() => { init() }, [])
  return (
    <main>
      <header>
        <h1 onClick={() => setMode('home')}>Leer Nederlands</h1>
        <nav>
          <button className={mode === 'home' ? 'on' : ''} onClick={() => setMode('home')}>Today</button>
          <button className={mode === 'deck' ? 'on' : ''} onClick={() => setMode('deck')}>Phrases</button>
        </nav>
      </header>
      {st.error && <p className="warn">{st.error}</p>}
      {st.status === 'loading' && <p className="center">Loading your progress…</p>}
      {st.status === 'ready' && mode === 'home' && <Home start={() => setMode('study')} />}
      {st.status === 'ready' && mode === 'study' && <Study done={() => setMode('home')} />}
      {st.status === 'ready' && mode === 'deck' && <Deck />}
    </main>
  )
}

function Home({ start }: { start: () => void }) {
  const st = useStore()
  const [voice, setVoice] = useState(true)
  useEffect(() => {
    const t = setTimeout(() => setVoice(hasVoice()), 2000)
    return () => clearTimeout(t)
  }, [])
  const now = Date.now()
  const intro = st.cards.filter((c) => c.progress)
  const due = intro.filter((c) => c.progress!.sched.due <= now).length
  const soon = intro.filter((c) => c.progress!.sched.due > now && c.progress!.sched.due <= now + 10 * MIN).length
  const learned = intro.filter((c) => c.progress!.sched.ladder >= 3).length
  const rets = intro.map((c) => retrievability(c.progress!.sched, now)).filter((x): x is number => x != null)
  const avg = rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : null
  const unseen = st.cards.length - intro.length
  const newLeft = Math.min(Math.max(st.meta.newPerDay - introducedToday(now), 0), unseen)
  const todo = due + newLeft
  return (
    <section>
      <div className="stats">
        <Stat n={due} label="reviews due" />
        <Stat n={newLeft} label="new today" />
        <Stat n={`${learned}/${st.cards.length}`} label="in long-term" />
        <Stat n={avg == null ? '–' : `${Math.round(avg * 100)}%`} label="avg. recall" />
      </div>
      <button className="primary" onClick={start} disabled={todo + soon === 0}>
        {todo > 0 ? `Start (${todo})` : soon > 0 ? `Review ${soon} early` : 'All done for today 🎉'}
      </button>
      <label className="row">
        New phrases per day
        <input id="perday" type="number" min={0} max={20} value={st.meta.newPerDay} onChange={(e) => setNewPerDay(Number(e.target.value))} />
      </label>
      <p className="hint">
        Every phrase is recalled <b>3 times</b> (in ~10 min, next day, and again) before the forgetting-curve scheduler
        (FSRS) takes over with growing intervals. At 5 new phrases/day, 500 phrases take ~100 days.
      </p>
      <p className="hint">Progress is saved {st.backend === 'cloud' ? 'to your private Claude storage' : st.backend === 'local' ? 'in this browser on this device' : 'only until you close the page (storage unavailable)'}.</p>
      {!voice && <p className="warn">No Dutch voice found. In Android Settings → General management → Text-to-speech, install Dutch (Nederlands).</p>}
    </section>
  )
}

const Stat = ({ n, label }: { n: number | string; label: string }) => (
  <div className="stat"><b>{n}</b><span>{label}</span></div>
)

function Study({ done }: { done: () => void }) {
  const [cur, setCur] = useState(() => nextCard(Date.now(), false))
  const [shown, setShown] = useState(false)
  const [count, setCount] = useState(0)
  const load = (early = false) => { setShown(false); setCur(nextCard(Date.now(), early)) }

  if (cur === null) {
    return (
      <section className="center">
        <h2>Session finished ✅</h2>
        <p>{count} cards done. Come back later today for the 10-minute repeats, and tomorrow for the next ones.</p>
        <button className="primary" onClick={() => load(true)}>Review items due in the next 10 min</button>
        <button onClick={done}>Back</button>
      </section>
    )
  }
  const card = getState().cards.find((c) => c.id === cur.card.id)!
  const { isNew } = cur

  const grade = (g: Grade) => {
    const now = Date.now()
    saveReview(card, review(card.progress!.sched, g, now), now)
    setCount((c) => c + 1)
    load()
  }
  const gotIt = () => {
    introduce(card, Date.now())
    setCount((c) => c + 1)
    load()
  }

  return (
    <section className="card">
      <div className="topic">{card.topic} {isNew ? '· NEW' : `· step ${Math.min(card.progress!.sched.ladder, 3)}/3`}</div>
      {isNew ? (
        <>
          <h2 className="nl">{card.nl}</h2>
          <p className="en">{card.en}</p>
          <div className="row left">
            <button onClick={() => speak(card.nl)}>🔊 Listen</button>
            <button onClick={() => speak(card.nl, true)}>🐢 Slow</button>
          </div>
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
          <div className="row left">
            <button onClick={() => speak(card.nl)}>🔊 Again</button>
            <button onClick={() => speak(card.nl, true)}>🐢 Slow</button>
          </div>
          <Speak key={card.id} target={card.nl} />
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
  const [heard, setHeard] = useState('')
  const [msg, setMsg] = useState('')
  const [on, setOn] = useState(false)
  const stopRef = useRef<() => void>(() => undefined)
  const [avail, setAvail] = useState(canListen())
  useEffect(() => { const t = setTimeout(() => setAvail(canListen()), 1500); return () => clearTimeout(t) }, [])
  if (!avail) return null

  const click = () => {
    if (on) { stopRef.current(); return }
    setHeard(''); setMsg('Listening… say the phrase, then tap Stop.')
    // startListening must run synchronously inside the click
    const l = startListening(setHeard)
    stopRef.current = l.stop
    setOn(true)
    l.done.then((t) => {
      if (!t) { setMsg('Nothing heard, try again.'); return }
      const sc = Math.round(similarity(target, t) * 100)
      setMsg(`${sc >= 80 ? '✅' : '🔁'} ${sc}% of the words recognised`)
    }).catch((e) => setMsg((e as Error).message)).finally(() => setOn(false))
  }
  return (
    <div className="speakbox">
      <button onClick={click}>{on ? '⏹ Stop' : '🎤 Speak'}</button>
      {heard && <p className="hint">Heard: “{heard}”</p>}
      {msg && <p className="hint">{msg}</p>}
    </div>
  )
}

function Mnemonic({ card }: { card: CardRec }) {
  const current = card.progress?.userMnemonic ?? card.draftMnemonic ?? card.mnemonic
  const [edit, setEdit] = useState(false)
  const [val, setVal] = useState(current)
  useEffect(() => { setVal(current); setEdit(false) }, [card.id, current])
  return (
    <div className="mnemonic">
      {edit ? (
        <>
          <textarea id={'mn-' + card.id} value={val} onChange={(e) => setVal(e.target.value)} rows={3} />
          <button onClick={() => { saveMnemonic(card, val); setEdit(false) }}>Save</button>
          <button onClick={() => { setVal(current); setEdit(false) }}>Cancel</button>
        </>
      ) : (
        <>💡 {current} <button className="link" onClick={() => setEdit(true)}>edit</button></>
      )}
    </div>
  )
}

function Deck() {
  const st = useStore()
  const [open, setOpen] = useState<string | null>(null)
  return (
    <section>
      <ul className="deck">
        {st.cards.map((c) => (
          <li key={c.id}>
            <div className="row" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <b>{c.nl}</b>
              <span className="badge">{c.progress ? (c.progress.sched.ladder >= 3 ? 'long-term' : `step ${c.progress.sched.ladder}/3`) : 'new'}</span>
            </div>
            <div className="en" onClick={() => setOpen(open === c.id ? null : c.id)}>{c.en}</div>
            {open === c.id && <><button onClick={() => speak(c.nl)}>🔊</button><Mnemonic card={c} /></>}
          </li>
        ))}
      </ul>
    </section>
  )
}
