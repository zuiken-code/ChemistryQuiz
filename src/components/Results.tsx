import { I } from './Icon'
import type { Question } from '../bank'
import { summary } from '../grade'
import { fmt, time, percent, type Round, type Navigate } from '../quiz'

type Props = {
  round: Round
  weakCount: number
  navigate: Navigate
  leaderboard: (date: string) => void
  onRetry: () => void
  onDetail: (question: Question) => void
}

export function Results({ round, weakCount, navigate, leaderboard, onRetry, onDetail }: Props) {
  const stats = summary(round.results, '')
  const practice = round.mode === 'review'
  return (
    <main className="panel finish">
      <div className="eyebrow">{round.title}</div>
      <h1>
        {practice ? stats.hits + ' / ' + round.items.length + ' 正解' : fmt(stats.total) + ' pt'}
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
        <button className="primary" onClick={onRetry}>
          もう一度 <I n="repeat" size={18} />
        </button>
      </div>
      {weakCount > 0 && (
        <button className="wide" onClick={() => navigate('review')}>
          苦手問題を復習する（{weakCount}問）
        </button>
      )}
      {round.items.map((a, i) => (
        <button key={i} className="row" onClick={() => onDetail(a)}>
          <I n={round.results[i].ok ? 'check' : 'close'} />
          {a.name}
          <span>
            {practice ? '' : round.results[i].points + ' pt'}
            <I n="right" size={16} />
          </span>
        </button>
      ))}
    </main>
  )
}
