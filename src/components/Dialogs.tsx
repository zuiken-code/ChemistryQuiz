import type { ReactNode } from 'react'
import { I } from './Icon'
import { bank, fields, type Question } from '../bank'
import { summary } from '../grade'
import { percent, time, type HistoryItem } from '../quiz'
import { Answer } from './editor/Diagram'
import { FieldArt } from './FieldArt'

export function Dialog({ children, onClose }: { children: ReactNode; onClose: () => void }) {
  return (
    <div className="shade" onClick={onClose}>
      <section
        role="dialog"
        aria-modal="true"
        className="dialog"
        onClick={(e) => e.stopPropagation()}
      >
        <button className="x" aria-label="閉じる" onClick={onClose}>
          <I n="close" />
        </button>
        {children}
      </section>
    </div>
  )
}

export function FieldOptions({
  field,
  onChoose,
}: {
  field: number
  onChoose: (count: number) => void
}) {
  const total = bank.filter((question) => question.field === field).length
  const counts = [5, 10].filter((count) => count < total).concat(total)
  return (
    <>
      <FieldArt kind={field} />
      <h2>{fields[field]}</h2>
      <p>
        ランダム出題。コンボとタイムで得点が決まります。共有ランキングは全分野チャレンジで参加できます。
      </p>
      {counts.map((count) => (
        <button
          key={count}
          className={count === Math.min(10, total) ? 'primary wide' : 'wide'}
          onClick={() => onChoose(count)}
        >
          {count === total ? '全' : ''}
          {count}問に挑戦 <I n="right" size={17} />
        </button>
      ))}
    </>
  )
}

type DetailProps = { question: Question; results: HistoryItem[]; onPractice: () => void }

export function QuestionDetail({ question, results, onPractice }: DetailProps) {
  const latest = results.at(-1)
  return (
    <>
      <h2>{question.name}</h2>
      <Answer g={question} />
      <p>
        {question.alias}　正答率 {percent(results)}　解答 {results.length} 回
      </p>
      {latest && (
        <p>
          平均 {time(summary(results, '').ms / results.length)}　最終学習{' '}
          {new Date(latest.date).toLocaleDateString('ja-JP')}
        </p>
      )}
      <button className="primary wide" onClick={onPractice}>
        この問題を練習
      </button>
    </>
  )
}

type SettingsProps = {
  name: string
  motion: boolean
  onName: (name: string) => void
  onMotion: (enabled: boolean) => void
}

export function ProfileSettings({ name, motion, onName, onMotion }: SettingsProps) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const nick = String(new FormData(e.currentTarget).get('nick')).trim() || 'ゲスト'
        onName(nick)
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
        <input type="checkbox" checked={motion} onChange={() => onMotion(!motion)} />
        正解時の演出
      </label>
      <button className="primary wide">保存する</button>
    </form>
  )
}

export function ExitPrompt({ onClose, onExit }: { onClose: () => void; onExit: () => void }) {
  return (
    <>
      <h2>ここで終了する？</h2>
      <p>解答済みの学習記録は残ります。途中のスコアは登録されません。</p>
      <div className="actions">
        <button onClick={onClose}>続ける</button>
        <button className="primary" onClick={onExit}>
          終了する
        </button>
      </div>
    </>
  )
}

export function OfflinePrompt({ onStart }: { onStart: () => void }) {
  return (
    <>
      <h2>サーバーに接続できません</h2>
      <p>端末内だけのスコアでプレイできます。</p>
      <button className="primary wide" onClick={onStart}>
        端末内で開始
      </button>
    </>
  )
}
