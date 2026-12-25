import type { Question } from './bank'
import type { Result, Row } from './grade'

export type HistoryItem = Result & { date: number; id: string; mode: string; pass: boolean }
export type LocalRow = Row & { date: string }
export type Round = {
  mode: string
  title: string
  items: Question[]
  results: Result[]
  token: string
  date: string
}
export type Board = { date: string; rows: Row[] }
export const fmt = (n: number) => n.toLocaleString('ja-JP')
export const time = (ms: number) => (ms / 1000).toFixed(1) + '秒'
export const percent = (xs: Result[]) =>
  xs.length ? Math.round((xs.filter((x) => x.ok).length / xs.length) * 100) + '%' : '—'

export type Past = (question: Question) => HistoryItem[]
export type Begin = (mode: string, title: string, items: Question[]) => void
export type Navigate = (page: string) => void
