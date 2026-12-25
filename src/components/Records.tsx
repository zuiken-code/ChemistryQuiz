import { I } from './Icon'
import { bank, fields, type Question } from '../bank'
import { percent, type HistoryItem, type Past } from '../quiz'

type Props = {
  history: HistoryItem[]
  learned: number
  filter: number
  select: (field: number) => void
  past: Past
  onDetail: (question: Question) => void
}

export function Records({ history, learned, filter, select, past, onDetail }: Props) {
  const fieldQuestions = bank.filter((x) => x.field === filter)
  const tried = fieldQuestions.filter((x) => past(x).length)
  return (
    <main className="panel">
      <h1>学習記録</h1>
      <div className="numbers">
        <div>
          学習済み<b>{learned} / 105</b>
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
        <button key={a.id} className="row" onClick={() => onDetail(a)}>
          {a.name}
          <span>
            {past(a).length ? percent(past(a)) + ' ・ ' + past(a).length + '回' : '未学習'}
            <I n="right" size={15} />
          </span>
        </button>
      ))}
    </main>
  )
}
