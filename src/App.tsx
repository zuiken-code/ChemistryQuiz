import { useEffect, useState, useRef } from 'react'
import { bank, unique, fields, empty, type Question, type Graph } from './bank'
import { daily, day, grade, score, summary, compare, type Result, type Row } from './grade'
import { I } from './Icon'
import { Art, Logo } from './Art'
import { Answer, Editor } from './Editor'
import './App.css'

type HistoryItem = Result & { date: number; id: string; mode: string; pass: boolean }
type LocalRow = Row & { date: string }
type Round = {
  mode: string
  title: string
  items: Question[]
  results: Result[]
  token: string
  date: string
}
type Board = { date: string; rows: Row[] }
const fmt = (n: number) => n.toLocaleString('ja-JP')
const time = (ms: number) => (ms / 1000).toFixed(1) + '秒'
const percent = (xs: Result[]) =>
  xs.length ? Math.round((xs.filter((x) => x.ok).length / xs.length) * 100) + '%' : '—'
const nav = [
  ['home', 'ホーム'],
  ['trophy', 'ランキング'],
  ['chart', '学習記録'],
]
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
function Timer({ start }: { start: number }) {
  const [ms, tick] = useState(0)
  useEffect(() => {
    const t = setInterval(() => tick(performance.now() - start), 100)
    return () => clearInterval(t)
  }, [start])
  return (
    <span>
      <I n="timer" size={16} />
      {time(ms)}
    </span>
  )
}
function Burst({ combo }: { combo: number }) {
  return (
    <div className="burst" aria-hidden="true">
      {Array.from({ length: combo >= 3 ? 40 : 20 }, (_, i) => (
        <b
          key={i}
          style={{
            left: ((i * 47) % 100) + '%',
            background: ['#67f9d9', '#94a5ff', '#ffca78', '#ff93b6'][i % 4],
            animationDelay: ((i * 13) % 29) / 100 + 's',
          }}
        />
      ))}
    </div>
  )
}
export default function App() {
  const [page, go] = useState('home'),
    [modal, pop] = useState('')
  const [name, setName] = useState(() => read('name', 'ゲスト')),
    [motion, motionSet] = useState(() => read('motion', true))
  const [history, save] = useState<HistoryItem[]>(() => read('history', [])),
    [bests, records] = useState<LocalRow[]>(() => read('bests', []))
  const [round, play] = useState<Round | null>(null),
    [submitted, submission] = useState<Graph | null>(null)
  const [start, setStart] = useState(0),
    [busy, setBusy] = useState(false),
    [err, error] = useState(''),
    [warning, warn] = useState('')
  const [board, setBoard] = useState<Board | null>(null),
    [filter, select] = useState(0),
    [detail, show] = useState<Question | null>(null)
  const [pending, hold] = useState(-1),
    [local, setLocal] = useState(staticOnly)
  const lock = useRef(false)
  function store(key: string, data: unknown) {
    try {
      localStorage.setItem('bond1.' + key, JSON.stringify(data))
    } catch {
      warn('端末に保存できません。今回の記録は画面を閉じると失われます。')
    }
  }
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
  const index = round ? round.results.length - Number(page === 'feedback') : 0
  const q = round?.items[index],
    last = round?.results.at(-1)
  const practice = round?.mode === 'review'
  const stats = summary(round?.results || [], name)
  const best = bests.filter((x) => x.date === day()).sort(compare)[0]
  const current = page === 'play' || page === 'feedback'
  function navigate(to: string) {
    error('')
    pop('')
    show(null)
    go(to)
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
    play({ mode, title, items, results: [], token, date })
    submission(null)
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
      pop('offline')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  function choose(i: number) {
    hold(i)
    pop('field')
  }
  function fieldPlay(count: number) {
    const pool = bank.filter((a) => a.field === pending)
    begin('field', fields[pending], random(pool, count))
  }
  async function send(g: Graph | null) {
    if (!q || !round || lock.current || page !== 'play') return
    lock.current = true
    setBusy(true)
    error('')
    try {
      const graph = g || empty()
      const r = round.token
        ? await api<Result>('answer', { token: round.token, id: q.id, index, graph })
        : score(grade(q, graph), last?.combo || 0, Math.round(performance.now() - start), q.limit)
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
      save(entries)
      store('history', entries)
      const results = round.results.concat(r)
      if (round.mode === 'daily' && results.length === round.items.length) {
        const data = [...bests, { ...summary(results, name), date: round.date }]
        store('bests', data)
        records(data)
      }
      submission(g)
      play({ ...round, results })
      navigate('feedback')
    } catch {
      error(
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
      submission(null)
    } catch {
      error('次の問題に接続できません。もう一度お試しください。')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }
  const fieldQuestions = bank.filter((x) => x.field === filter)
  const tried = fieldQuestions.filter((x) => past(x).length)
  const review = () => begin('review', '苦手問題', weak.slice(0, 10))
  const date = board?.date || day()
  return (
    <div className={motion ? 'app' : 'app still'}>
      {!current && (
        <header>
          <div className="bar">
            <button className="brand" onClick={() => navigate('home')}>
              <Logo />
              BOND
            </button>
            <nav>
              {nav.map(([n, s]) => (
                <button
                  key={n}
                  className={page === n ? 'active' : ''}
                  onClick={() => (n === 'trophy' ? leaderboard() : navigate(n))}
                >
                  <I n={n} size={18} />
                  {s}
                </button>
              ))}
            </nav>
            <button
              className="profile"
              aria-label="プロフィール設定"
              onClick={() => pop('settings')}
            >
              <i>
                <I n="person" size={17} />
              </i>
              <span>{name}</span>
              <I n="settings" size={17} />
            </button>
          </div>
        </header>
      )}
      {warning && <p className="warning">{warning}</p>}
      {page === 'home' && (
        <main className="home">
          <section className="hero">
            <Art />
            <div className="heroText">
              <div className="eyebrow">
                <I n="bolt" size={16} /> DAILY CHALLENGE
              </div>
              <h1>全分野チャレンジ</h1>
              <p>全105種類から、今日の10問に挑戦。</p>
              <button disabled={busy} className="primary launch" onClick={() => dailyGame()}>
                <I n="play" size={18} />
                {busy ? '準備中…' : 'ゲームスタート'}
              </button>
              <div className="best">
                <I n="trophy" size={16} />
                今日のベスト <strong>{best ? fmt(best.total) : '—'}</strong> pt
              </div>
            </div>
          </section>
          <div className="sectionHead">
            <h2>分野別モード</h2>
            <button onClick={() => navigate('chart')}>
              学習記録 <I n="right" size={16} />
            </button>
          </div>
          <div className="fields">
            {fields.map((s, i) => {
              const pool = bank.filter((a) => a.field === i),
                done = pool.filter((a) => past(a).some((r) => r.ok)).length
              return (
                <button key={i} className={'card c' + i} onClick={() => choose(i)}>
                  <Art kind={i} />
                  <span className="chev">
                    <I n="right" size={17} />
                  </span>
                  <h3>{s}</h3>
                  <div className="count">
                    正解済み{' '}
                    <b>
                      {done} <em>/ {pool.length}</em>
                    </b>
                  </div>
                  <div className="track">
                    <div style={{ width: (done / pool.length) * 100 + '%' }} />
                  </div>
                </button>
              )
            })}
          </div>
          <button className="review" onClick={() => navigate('review')}>
            <i>
              <I n="repeat" size={24} />
            </i>
            <div>
              <h3>苦手問題モード</h3>
              <p>間違えた問題を時間制限なしで復習</p>
            </div>
            <strong>{weak.length} 問</strong>
            <I n="right" />
          </button>
        </main>
      )}
      {page === 'review' && (
        <main className="panel">
          <h1>苦手問題モード</h1>
          <p>2回連続で正解すると復習リストから外れます。復習はスコアとランキングに影響しません。</p>
          {weak.length ? (
            <>
              <button className="primary wide" onClick={review}>
                {Math.min(10, weak.length)}問を復習する <I n="play" size={16} />
              </button>
              {weak.map((a) => (
                <button className="row" key={a.id} onClick={() => begin('review', '苦手問題', [a])}>
                  {a.name}
                  <span>
                    {past(a).at(-1)?.ok ? 'あと1回' : '要復習'}
                    <I n="right" size={16} />
                  </span>
                </button>
              ))}
            </>
          ) : (
            <div className="empty">
              <I n="check" size={36} />
              今は復習する問題がありません。
              <button onClick={() => navigate('home')}>ホームへ戻る</button>
            </div>
          )}
        </main>
      )}
      {page === 'chart' && (
        <main className="panel">
          <h1>学習記録</h1>
          <div className="numbers">
            <div>
              学習済み<b>{byName.size} / 105</b>
            </div>
            <div>
              解答数<b>{history.length}</b>
            </div>
            <div>
              正答率<b>{percent(history)}</b>
            </div>
          </div>
          <div className="tabs">
            {fields.map((s, i) => (
              <button key={i} className={filter === i ? 'sel' : ''} onClick={() => select(i)}>
                {s}
              </button>
            ))}
          </div>
          <p>
            学習済み {tried.length} / {fieldQuestions.length}　 正答率{' '}
            {percent(fieldQuestions.flatMap(past))}
          </p>
          {fieldQuestions.map((a) => (
            <button
              key={a.id}
              className="row"
              onClick={() => {
                show(a)
                pop('detail')
              }}
            >
              {a.name}
              <span>
                {past(a).length ? percent(past(a)) + ' ・ ' + past(a).length + '回' : '未学習'}
                <I n="right" size={15} />
              </span>
            </button>
          ))}
        </main>
      )}
      {page === 'trophy' && (
        <main className="panel">
          <h1>ランキング</h1>
          <p>{date.replaceAll('-', ' / ')}　全分野チャレンジ</p>
          <p>
            {local
              ? 'この端末の記録を表示中。共有には開発サーバーへの接続が必要です。'
              : '同じサーバーでの1人1日1ベスト。毎日0時（日本時間）に更新。'}
          </p>
          {!board ? (
            <p>読み込み中…</p>
          ) : !board.rows.length ? (
            <div className="empty">
              <I n="trophy" size={36} />
              まだ記録がありません。<button onClick={() => dailyGame()}>今日の10問に挑戦</button>
            </div>
          ) : (
            board.rows.map((a, i) => (
              <div key={i} className={'row rank ' + (a.mine ? 'mine' : '')}>
                <b>{board.rows.findIndex((x) => compare(a, x) === 0) + 1}</b>
                <div>
                  {a.name}
                  {a.mine ? '（自分）' : ''}
                  <small>
                    {a.hits}/10正解 · {a.combo}コンボ · {time(a.ms)}
                  </small>
                </div>
                <strong>{fmt(a.total)} pt</strong>
              </div>
            ))
          )}
          <button className="wide" onClick={() => leaderboard()}>
            更新する
          </button>
        </main>
      )}
      {current && round && q && (
        <main className="game">
          <div className="gameTop">
            <button aria-label="ゲームを終了" disabled={busy} onClick={() => pop('exit')}>
              <I n="close" />
            </button>
            <b>{round.title}</b>
            <span>
              {index + 1} / {round.items.length}
            </span>
          </div>
          <div className="track">
            <div style={{ width: (100 * (index + 1)) / round.items.length + '%' }} />
          </div>
          {!practice && (
            <div className="meters">
              <b>{fmt(stats.total)} pt</b>
              <strong>
                <I n="bolt" size={15} />
                {last?.combo || 0} COMBO
              </strong>
              {page === 'play' ? (
                <Timer key={index} start={start} />
              ) : (
                <span>{time(last!.ms)}</span>
              )}
            </div>
          )}
          <h1>{q.name}</h1>
          {err && <p className="warning">{err}</p>}
          {page === 'play' ? (
            <Editor key={index} busy={busy} onSend={send} />
          ) : (
            last && (
              <>
                <section className={'feedback ' + (last.ok ? 'ok' : 'wrong')}>
                  {last.ok && motion && <Burst combo={last.combo} />}
                  <h2>
                    {last.ok
                      ? last.combo >= 3
                        ? last.combo + ' COMBO！'
                        : '正解！'
                      : submitted
                        ? '不正解'
                        : 'パス'}{' '}
                    {last.ok && !practice && <strong>+{fmt(last.points)} pt</strong>}
                  </h2>
                  <p>正解の構造式 {q.alias && '（' + q.alias + '）'}</p>
                  <Answer g={q} />
                  {!last.ok && submitted && (
                    <>
                      <p>あなたの解答</p>
                      <Answer g={submitted} drawn />
                    </>
                  )}
                  {q.stereo && (
                    <p>
                      二重結合の両端の置換基が{q.stereo === 'cis' ? '同じ側' : '反対側'}にあります。
                    </p>
                  )}
                </section>
                <button disabled={busy} className="primary wide" onClick={advance}>
                  {index + 1 === round.items.length ? '結果を見る' : '次の問題'} <I n="next" />
                </button>
              </>
            )
          )}
        </main>
      )}
      {page === 'finish' && round && (
        <main className="panel finish">
          <div className="eyebrow">{round.title}</div>
          <h1>
            {practice
              ? stats.hits + ' / ' + round.items.length + ' 正解'
              : fmt(stats.total) + ' pt'}
          </h1>
          <div className="numbers">
            <div>
              正答率<b>{percent(round.results)}</b>
            </div>
            <div>
              正解数
              <b>
                {stats.hits} / {round.items.length}
              </b>
            </div>
            {!practice && (
              <div>
                最大コンボ<b>{stats.combo}</b>
              </div>
            )}
          </div>
          {!practice && <p>解答時間　{time(stats.ms)}</p>}
          {round.mode === 'daily' && (
            <>
              <p>
                {round.token
                  ? '記録を送信しました。'
                  : '端末内の記録です。共有ランキングには送信していません。'}
              </p>
              <button className="wide" onClick={() => leaderboard(round.date)}>
                ランキングを見る <I n="trophy" />
              </button>
            </>
          )}
          <div className="actions">
            <button onClick={() => navigate('home')}>ホーム</button>
            <button
              className="primary"
              onClick={() =>
                round.mode === 'daily' ? dailyGame() : begin(round.mode, round.title, round.items)
              }
            >
              もう一度 <I n="repeat" size={18} />
            </button>
          </div>
          {weak.length > 0 && (
            <button className="wide" onClick={() => navigate('review')}>
              苦手問題を復習する（{weak.length}問）
            </button>
          )}
          {round.items.map((a, i) => (
            <button
              key={i}
              className="row"
              onClick={() => {
                show(a)
                pop('detail')
              }}
            >
              <I n={round.results[i].ok ? 'check' : 'close'} />
              {a.name}
              <span>
                {practice ? '' : round.results[i].points + ' pt'}
                <I n="right" size={16} />
              </span>
            </button>
          ))}
        </main>
      )}
      {modal && (
        <div className="shade" onClick={() => pop('')}>
          <section
            role="dialog"
            aria-modal="true"
            className="dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <button className="x" aria-label="閉じる" onClick={() => pop('')}>
              <I n="close" />
            </button>
            {modal === 'field' && (
              <>
                <Art kind={pending} />
                <h2>{fields[pending]}</h2>
                <p>
                  ランダム出題。コンボとタイムで得点が決まります。共有ランキングは全分野チャレンジで参加できます。
                </p>
                {[5, 10, bank.filter((a) => a.field === pending).length].map(
                  (n, i, a) =>
                    n <= a[2] &&
                    a.lastIndexOf(n) === i && (
                      <button
                        className={i === 1 || pending === 3 ? 'primary wide' : 'wide'}
                        key={n}
                        onClick={() => fieldPlay(n)}
                      >
                        {i === 2 ? '全' : ''}
                        {n}問に挑戦 <I n="right" size={17} />
                      </button>
                    ),
                )}
              </>
            )}
            {modal === 'detail' && detail && (
              <>
                <h2>{detail.name}</h2>
                <Answer g={detail} />
                <p>
                  {detail.alias}　正答率 {percent(past(detail))}　解答 {past(detail).length} 回
                </p>
                {past(detail).length > 0 && (
                  <p>
                    平均 {time(summary(past(detail), '').ms / past(detail).length)}　最終学習{' '}
                    {new Date(past(detail).at(-1)!.date).toLocaleDateString('ja-JP')}
                  </p>
                )}
                <button
                  className="primary wide"
                  onClick={() => begin('review', '個別練習', [detail])}
                >
                  この問題を練習
                </button>
              </>
            )}
            {modal === 'settings' && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const nick = String(new FormData(e.currentTarget).get('nick')).trim() || 'ゲスト'
                  setName(nick)
                  store('name', nick)
                  pop('')
                }}
              >
                <h2>プロフィール設定</h2>
                <p>
                  全分野チャレンジを完走すると、ニックネームと成績が同じサーバーのランキングに表示されます。学習履歴はこのブラウザに保存します。
                </p>
                <label>
                  ニックネーム
                  <input name="nick" maxLength={12} defaultValue={name} />
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={motion}
                    onChange={() => {
                      store('motion', !motion)
                      motionSet(!motion)
                    }}
                  />
                  正解時の演出
                </label>
                <button className="primary wide">保存する</button>
              </form>
            )}
            {modal === 'exit' && (
              <>
                <h2>ここで終了する？</h2>
                <p>解答済みの学習記録は残ります。途中のスコアは登録されません。</p>
                <div className="actions">
                  <button onClick={() => pop('')}>続ける</button>
                  <button className="primary" onClick={() => navigate('home')}>
                    終了する
                  </button>
                </div>
              </>
            )}
            {modal === 'offline' && (
              <>
                <h2>サーバーに接続できません</h2>
                <p>端末内だけのスコアでプレイできます。</p>
                <button className="primary wide" onClick={() => dailyGame(true)}>
                  端末内で開始
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
