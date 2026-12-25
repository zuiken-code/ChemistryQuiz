import { bank, fields } from '../bank'
import { fmt, type Past, type LocalRow } from '../quiz'
import { I } from './Icon'
import { FieldArt } from './FieldArt'
import './Home.css'

type Props = {
  busy: boolean
  best?: LocalRow
  past: Past
  weakCount: number
  onStart: () => void
  onChoose: (field: number) => void
  onReview: () => void
}

export function Home({ busy, best, past, weakCount, onStart, onChoose, onReview }: Props) {
  return (
    <main className="home">
      <section className="hero">
        <div className="heroText">
          <h1 aria-label="有機化学 構造式クイズ">
            <span className="subject">有機化学</span>
            <span className="title">
              {Array.from('構造式クイズ', (letter, index) => (
                <span key={letter} className={index > 2 ? 'pink' : ''}>
                  {letter}
                </span>
              ))}
            </span>
          </h1>
          <p>
            全分野チャレンジ<span>今日の10問</span>
          </p>
          <button disabled={busy} className="primary launch" onClick={onStart}>
            <I n="play" size={24} />
            {busy ? '準備中…' : 'ゲームスタート'}
          </button>
          <div className="best">
            <I n="trophy" size={19} />
            今日のベスト <strong>{best ? fmt(best.total) : '—'}</strong> pt
          </div>
        </div>
      </section>
      <section className="modes">
        <h2>分野別モード</h2>
        <div className="fields">
          {fields.map((field, index) => {
            const pool = bank.filter((question) => question.field === index)
            const done = pool.filter((question) =>
              past(question).some((answer) => answer.ok),
            ).length
            return (
              <button key={field} className={'card c' + index} onClick={() => onChoose(index)}>
                <FieldArt kind={index} />
                <span className="fieldLabel">{field}</span>
                <span className="count">
                  正解済み {done} / {pool.length}
                </span>
                <span className="track">
                  <span style={{ width: (done / pool.length) * 100 + '%' }} />
                </span>
                <I n="right" size={17} />
              </button>
            )
          })}
        </div>
        <button className="review" onClick={onReview}>
          <I n="repeat" /> 苦手問題モード <strong>{weakCount} 問</strong>
          <I n="right" size={17} />
        </button>
      </section>
    </main>
  )
}
