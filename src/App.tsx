import { useEffect, useRef, useState } from 'react'
import {
  getState, init, introduce, introducedToday, nextCard, saveMnemonic, saveReview, setNewPerDay, toggleFlag, useStore,
  type CardRec,
} from './lib/store'
import { MIN, retrievability, review, type Grade } from './lib/scheduler'
import { canListen, checkTyped, firstGuess, hasVoice, similarity, speak, startListening } from './lib/speech'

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
  const [typed, setTyped] = useState('')
  const [count, setCount] = useState(0)
  const load = (early = false) => { setShown(false); setTyped(''); setCur(nextCard(Date.now(), early)) }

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
      <div className="row">
        <div className="topic">{card.topic} {isNew ? '· NEW' : `· step ${Math.min(card.progress!.sched.ladder, 3)}/3`}</div>
        <Flag id={card.id} />
      </div>
      {isNew ? (
        <>
          <h2 className="nl">{card.nl}</h2>
          <p className="en">{card.en}</p>
          <div className="row left">
            <button onClick={() => speak(card.nl)}>🔊 Listen</button>
            <button onClick={() => speak(card.nl, true)}>🐢 Slow</button>
          </div>
          <Hooks card={card} />
          <p className="hint">Say it out loud 3 times, picture the image, then continue.</p>
          <button className="primary" onClick={gotIt}>Got it →</button>
        </>
      ) : !shown ? (
        <>
          <p className="prompt">Say it, or type it, in Dutch:</p>
          <h2 className="en big">{card.en}</h2>
          <input id="typed" className="typed" value={typed} onChange={(e) => setTyped(e.target.value)}
            placeholder="Type the Dutch (optional)" autoComplete="off" autoCapitalize="off" spellCheck={false}
            lang="nl" onKeyDown={(e) => { if (e.key === 'Enter') { setShown(true); speak(card.nl) } }} />
          <button className="primary" onClick={() => { setShown(true); speak(card.nl) }}>Show answer</button>
        </>
      ) : (
        <>
          {typed.trim() ? <TypedResult target={card.nl} typed={typed} /> : <h2 className="nl">{card.nl}</h2>}
          <p className="en">{card.en}</p>
          <div className="row left">
            <button onClick={() => speak(card.nl)}>🔊 Again</button>
            <button onClick={() => speak(card.nl, true)}>🐢 Slow</button>
          </div>
          <Speak key={card.id} target={card.nl} />
          <Hooks card={card} />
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
      setMsg(`${sc >= 70 ? '✅' : '🔁'} ${sc}% of the words recognised. A rough guide only: compare with the audio and grade yourself.`)
    }).catch((e) => setMsg((e as Error).message)).finally(() => setOn(false))
  }
  return (
    <div className="speakbox">
      <button onClick={click}>{on ? '⏹ Stop' : '🎤 Speak'}</button>
      {heard && <p className="hint">Heard: “{firstGuess(heard)}”</p>}
      {msg && <p className="hint">{msg}</p>}
    </div>
  )
}

function TypedResult({ target, typed }: { target: string; typed: string }) {
  const res = checkTyped(target, typed)
  const all = res.every((w) => w.ok)
  return (
    <div>
      <h2 className="nl">{res.map((w, i) => <span key={i} className={w.ok ? 'ok' : 'bad'}>{w.word} </span>)}</h2>
      <p className="hint">{all ? '✅ Spelled correctly' : <>You typed: “{typed}”. Red words were missing or misspelled.</>}</p>
    </div>
  )
}

function Flag({ id }: { id: string }) {
  const st = useStore()
  const on = st.meta.flags?.includes(id)
  return (
    <button className={'flag' + (on ? ' on' : '')} onClick={() => toggleFlag(id)} aria-pressed={on} title="Flag a mistake in this phrase">
      ⚑{on ? ' flagged' : ''}
    </button>
  )
}

function Hooks({ card }: { card: CardRec }) {
  const own = card.progress?.userMnemonic ?? card.draftMnemonic ?? ''
  const [edit, setEdit] = useState(false)
  const [val, setVal] = useState(own)
  useEffect(() => { setVal(own); setEdit(false) }, [card.id, own])
  return (
    <div className="mnemonic">
      {card.lit && <div><span className="lbl">Literally</span> {card.lit}</div>}
      {card.tip && <div><span className="lbl">Tip</span> {card.tip}</div>}
      {edit ? (
        <div>
          <textarea id={'mn-' + card.id} value={val} onChange={(e) => setVal(e.target.value)} rows={3}
            placeholder="Your own picture, story or link to a word you know" />
          <button onClick={() => { saveMnemonic(card, val.trim()); setEdit(false) }}>Save</button>
          <button onClick={() => { setVal(own); setEdit(false) }}>Cancel</button>
        </div>
      ) : own ? (
        <div><span className="lbl">My hook</span> {own} <button className="link" onClick={() => setEdit(true)}>edit</button></div>
      ) : (
        <button className="link" onClick={() => setEdit(true)}>+ add my own hook</button>
      )}
    </div>
  )
}

function Deck() {
  const st = useStore()
  const [open, setOpen] = useState<string | null>(null)
  const [q, setQ] = useState('')
  const [onlyFlagged, setOnlyFlagged] = useState(false)
  const [copied, setCopied] = useState('')
  const flags = new Set(st.meta.flags ?? [])
  const needle = q.trim().toLowerCase()
  const list = st.cards.filter((c) =>
    (!onlyFlagged || flags.has(c.id)) &&
    (!needle || c.nl.toLowerCase().includes(needle) || c.en.toLowerCase().includes(needle)))
  const copy = () => {
    const text = st.cards.filter((c) => flags.has(c.id)).map((c) => `${c.id}: ${c.nl} = ${c.en}`).join('\n')
    navigator.clipboard.writeText(text).then(() => setCopied('Copied. Paste it in the chat with Claude.'), () => setCopied(text))
  }
  return (
    <section>
      <input id="search" className="typed" value={q} onChange={(e) => setQ(e.target.value)} placeholder={`Search ${st.cards.length} phrases`} />
      <div className="row">
        <label><input id="onlyflagged" type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} /> Only flagged ({flags.size})</label>
        {flags.size > 0 && <button onClick={copy}>Copy flagged list</button>}
      </div>
      {copied && <p className="hint pre">{copied}</p>}
      <ul className="deck">
        {list.map((c, i) => (
          <li key={c.id}>
            {(i === 0 || list[i - 1].topic !== c.topic) && !needle && <h3>{c.topic}</h3>}
            <div className="row" onClick={() => setOpen(open === c.id ? null : c.id)}>
              <b>{c.nl}</b>
              <span className="badge">{c.progress ? (c.progress.sched.ladder >= 3 ? 'long-term' : `step ${c.progress.sched.ladder}/3`) : 'new'}</span>
            </div>
            <div className="en" onClick={() => setOpen(open === c.id ? null : c.id)}>{c.en}</div>
            {open === c.id && (
              <>
                <div className="row left"><button onClick={() => speak(c.nl)}>🔊</button><Flag id={c.id} /></div>
                <Hooks card={c} />
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
