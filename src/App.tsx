import { useState, useRef } from 'react'
import { bank, unique, fields, empty, type Question, type Graph } from './bank'
import { daily, day, grade, score, summary, compare, type Result } from './grade'
import type { Round, HistoryItem, LocalRow, Board } from './quiz'
import { Header } from './components/Header'
import { Home } from './components/Home'
import { Review } from './components/Review'
import { Records } from './components/Records'
import { Leaderboard } from './components/Leaderboard'
import { Game } from './components/Game'
import { Results } from './components/Results'
import {
  Dialog,
  FieldOptions,
  QuestionDetail,
  ProfileSettings,
  ExitPrompt,
  OfflinePrompt,
} from './components/Dialogs'
import './App.css'

const staticOnly = location.protocol === 'file:'
function random(pool: Question[], count: number) {
  const a = pool.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a.slice(0, count)
}

function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem('bond1.' + key) || 'null') ?? fallback
  } catch {
    return fallback
  }
}

async function api<T>(path: string, data: object = {}): Promise<T> {
  const r = await fetch('/quiz-api/' + path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(8500),
  })
  if (!r.ok) throw Error(String(r.status))
  return r.json()
}

export default function App() {
  const [page, setPage] = useState('home')
  const [modal, setModal] = useState('')
  const [name, setName] = useState(() => read('name', 'ゲスト'))
  const [motion, setMotion] = useState(() => read('motion', true))
  const [history, setHistory] = useState<HistoryItem[]>(() => read('history', []))
  const [bests, setBests] = useState<LocalRow[]>(() => read('bests', []))
  const [round, setRound] = useState<Round | null>(null)
  const [submitted, setSubmitted] = useState<Graph | null>(null)
  const [start, setStart] = useState(0)
  const [busy, setBusy] = useState(false)
  const [err, setError] = useState('')
  const [warning, setWarning] = useState('')
  const [board, setBoard] = useState<Board | null>(null)
  const [filter, setFilter] = useState(0)
  const [detail, setDetail] = useState<Question | null>(null)
  const [pending, setPending] = useState(-1)
  const [local, setLocal] = useState(staticOnly)
  const lock = useRef(false)
  function store(key: string, data: unknown) {
    try {
      localStorage.setItem('bond1.' + key, JSON.stringify(data))
    } catch {
      setWarning('端末に保存できません。今回の記録は画面を閉じると失われます。')
    }
  }
  // 別の分野にも登場する同名の化合物は、学習履歴を共有する。
  const byName = new Map<string, HistoryItem[]>()
  for (const item of history) {
    const q = bank.find((a) => a.id === item.id)
    if (q) byName.set(q.name, [...(byName.get(q.name) || []), item])
  }
  const past = (q: Question) => byName.get(q.name) || []
  const weak = unique
    .filter((q) => {
      const a = past(q)
      return a.some((x) => !x.ok) && a.slice(-2).some((x) => !x.ok)
    })
    .sort((a, b) => Number(past(a).at(-1)?.ok) - Number(past(b).at(-1)?.ok))
  // 採点直後は結果が1件増えているので、表示する問題をひとつ戻す。
  const index = round ? round.results.length - Number(page === 'feedback') : 0
  const q = round?.items[index]
  const practice = round?.mode === 'review'
  const best = bests.filter((x) => x.date === day()).sort(compare)[0]
  const current = page === 'play' || page === 'feedback'
  function navigate(to: string) {
    setError('')
    setModal('')
    setDetail(null)
    setPage(to)
    window.scrollTo(0, 0)
  }

  async function leaderboard(date = day()) {
    navigate('trophy')
    setBoard(null)
    if (staticOnly) {
      setBoard({ date, rows: bests.filter((r) => r.date === date).sort(compare) })
      return
    }
    try {
      setBoard(await api<Board>('board', { date }))
      setLocal(false)
    } catch {
      setLocal(true)
      setBoard({ date, rows: bests.filter((r) => r.date === date).sort(compare) })
    }
  }

  function begin(mode: string, title: string, items: Question[], token = '', date = day()) {
    setRound({ mode, title, items, results: [], token, date })
    setSubmitted(null)
    navigate('play')
    setStart(performance.now())
  }

  async function dailyGame(offline = false) {
    if (lock.current) return
    if (staticOnly || offline) {
      begin('daily', '全分野チャレンジ', daily(day()))
      return
    }
    lock.current = true
    setBusy(true)
    try {
      const data = await api<{ token: string; date: string }>('start', { name })
      begin('daily', '全分野チャレンジ', daily(data.date), data.token, data.date)
    } catch {
      setModal('offline')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function choose(i: number) {
    setPending(i)
    setModal('field')
  }

  function fieldPlay(count: number) {
    const pool = bank.filter((a) => a.field === pending)
    begin('field', fields[pending], random(pool, count))
  }

  async function send(g: Graph | null) {
    if (!q || !round || lock.current || page !== 'play') return
    lock.current = true
    setBusy(true)
    setError('')
    try {
      const graph = g || empty()
      // 全分野チャレンジはサーバーで、端末内プレイと練習はブラウザで採点する。
      const r = round.token
        ? await api<Result>('answer', { token: round.token, id: q.id, index, graph })
        : score(
            grade(q, graph),
            round.results.at(-1)?.combo || 0,
            Math.round(performance.now() - start),
            q.limit,
          )
      if (practice) {
        r.points = 0
        r.combo = 0
      }
      const entries = history.concat({
        ...r,
        date: Date.now(),
        mode: round.mode,
        id: q.id,
        pass: !g,
      })
      setHistory(entries)
      store('history', entries)
      const results = round.results.concat(r)
      if (round.mode === 'daily' && results.length === round.items.length) {
        const data = [...bests, { ...summary(results, name), date: round.date }]
        store('bests', data)
        setBests(data)
      }
      setSubmitted(g)
      setRound({ ...round, results })
      navigate('feedback')
    } catch {
      setError(
        '採点に接続できません。入力は残っています。再度解答するか、終了してやり直してください。',
      )
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  async function advance() {
    if (!round || lock.current) return
    if (round.results.length === round.items.length) {
      navigate('finish')
      return
    }
    lock.current = true
    setBusy(true)
    try {
      if (round.token) await api('next', { token: round.token, index: round.results.length })
      navigate('play')
      setStart(performance.now())
      setSubmitted(null)
    } catch {
      setError('次の問題に接続できません。もう一度お試しください。')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  function onDetail(question: Question) {
    setDetail(question)
    setModal('detail')
  }
  return (
    <div className={motion ? 'app' : 'app still'}>
      {!current && (
        <Header
          page={page}
          name={name}
          navigate={navigate}
          leaderboard={() => leaderboard()}
          settings={() => setModal('settings')}
        />
      )}
      {warning && <p className="warning">{warning}</p>}
      {page === 'home' && (
        <Home
          busy={busy}
          best={best}
          past={past}
          weakCount={weak.length}
          onStart={() => dailyGame()}
          onChoose={choose}
          onReview={() => navigate('review')}
        />
      )}
      {page === 'review' && <Review weak={weak} past={past} navigate={navigate} begin={begin} />}
      {page === 'chart' && (
        <Records
          history={history}
          learned={byName.size}
          filter={filter}
          select={setFilter}
          past={past}
          onDetail={onDetail}
        />
      )}
      {page === 'trophy' && (
        <Leaderboard
          board={board}
          local={local}
          leaderboard={() => leaderboard()}
          dailyGame={() => dailyGame()}
        />
      )}
      {current && round && q && (
        <Game
          round={round}
          index={index}
          playing={page === 'play'}
          busy={busy}
          motion={motion}
          err={err}
          submitted={submitted}
          start={start}
          send={send}
          advance={advance}
          onExit={() => setModal('exit')}
        />
      )}
      {page === 'finish' && round && (
        <Results
          round={round}
          weakCount={weak.length}
          navigate={navigate}
          leaderboard={leaderboard}
          onDetail={onDetail}
          onRetry={() =>
            round.mode === 'daily' ? dailyGame() : begin(round.mode, round.title, round.items)
          }
        />
      )}
      {modal && (
        <Dialog onClose={() => setModal('')}>
          {modal === 'field' && <FieldOptions field={pending} onChoose={fieldPlay} />}
          {modal === 'detail' && detail && (
            <QuestionDetail
              question={detail}
              results={past(detail)}
              onPractice={() => begin('review', '個別練習', [detail])}
            />
          )}
          {modal === 'settings' && (
            <ProfileSettings
              name={name}
              motion={motion}
              onName={(nick) => {
                setName(nick)
                store('name', nick)
                setModal('')
              }}
              onMotion={(enabled) => {
                setMotion(enabled)
                store('motion', enabled)
              }}
            />
          )}
          {modal === 'exit' && (
            <ExitPrompt onClose={() => setModal('')} onExit={() => navigate('home')} />
          )}
          {modal === 'offline' && <OfflinePrompt onStart={() => dailyGame(true)} />}
        </Dialog>
      )}
    </div>
  )
}
