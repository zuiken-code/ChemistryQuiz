import { I } from './Icon'
import { compare, day } from '../grade'
import { fmt, time, type Board } from '../quiz'

type Props = {
  board: Board | null
  local: boolean
  leaderboard: () => void
  dailyGame: () => void
}

export function Leaderboard({ board, local, leaderboard, dailyGame }: Props) {
  const date = board?.date || day()
  return (
    <main className="panel">
      <h1>ランキング</h1>
      <p>{date.replaceAll('-', ' / ')}　全分野チャレンジ</p>
      <p>
        {local
          ? 'この端末に保存された記録を表示しています。'
          : '1人につきその日の自己ベストを掲載。毎日0時（日本時間）に更新。'}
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
  )
}
