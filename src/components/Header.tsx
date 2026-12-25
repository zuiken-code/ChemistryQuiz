import { I } from './Icon'
import type { Navigate } from '../quiz'
import { Flask } from './FieldArt'

type Props = {
  page: string
  name: string
  navigate: Navigate
  leaderboard: () => void
  settings: () => void
}

export function Header({ page, name, navigate, leaderboard, settings }: Props) {
  return (
    <header className={page === 'home' ? 'over-lab' : ''}>
      <div className="bar">
        <button className="brand" aria-label="BOND ホーム" onClick={() => navigate('home')}>
          <Flask /> BOND
        </button>
        <nav>
          <button
            aria-label="ランキング"
            className={page === 'trophy' ? 'active' : ''}
            onClick={leaderboard}
          >
            <I n="trophy" size={21} />
            <span>ランキング</span>
          </button>
          <button
            aria-label="学習記録"
            className={page === 'chart' ? 'active' : ''}
            onClick={() => navigate('chart')}
          >
            <I n="book" size={21} />
            <span>学習記録</span>
          </button>
          <button aria-label="プロフィール設定" title={name} onClick={settings}>
            <I n="settings" size={21} />
            <span>{name}</span>
          </button>
        </nav>
      </div>
    </header>
  )
}
