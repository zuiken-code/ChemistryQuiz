import { I } from './Icon'
import type { Question } from '../bank'
import type { Begin, Navigate, Past } from '../quiz'

type Props = { weak: Question[]; past: Past; navigate: Navigate; begin: Begin }

export function Review({ weak, past, navigate, begin }: Props) {
  const review = () => begin('review', '苦手問題', weak.slice(0, 10))
  return (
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
  )
}
