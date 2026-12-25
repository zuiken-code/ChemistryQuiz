import { I } from './Icon'
import { useEffect, useState } from 'react'
import type { Graph } from '../bank'
import { summary } from '../grade'
import { fmt, time, type Round } from '../quiz'
import { Answer } from './editor/Diagram'
import { Editor } from './editor/Editor'
import './Game.css'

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

type Props = {
  round: Round
  index: number
  playing: boolean
  busy: boolean
  motion: boolean
  err: string
  submitted: Graph | null
  start: number
  send: (graph: Graph | null) => void
  advance: () => void
  onExit: () => void
}

export function Game({
  round,
  index,
  playing,
  busy,
  motion,
  err,
  submitted,
  start,
  send,
  advance,
  onExit,
}: Props) {
  const q = round.items[index]
  const last = round.results.at(-1)
  const practice = round.mode === 'review'
  const stats = summary(round.results, '')
  return (
    <main className="game">
      <div className="gameTop">
        <button aria-label="ゲームを終了" disabled={busy} onClick={onExit}>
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
          {playing ? <Timer key={index} start={start} /> : <span>{time(last!.ms)}</span>}
        </div>
      )}
      <h1>{q.name}</h1>
      {err && <p className="warning">{err}</p>}
      {playing ? (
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
  )
}
