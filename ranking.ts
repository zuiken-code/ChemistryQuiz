import { randomUUID } from 'node:crypto'
import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs'
import type { Connect } from 'vite'
import {
  daily,
  day,
  grade,
  valid,
  score,
  summary,
  compare,
  type Row,
  type Result,
} from './src/grade.ts'
type Session = {
  date: string
  user: string
  name: string
  results: Result[]
  start: number
  last: number
}
const sessions = new Map<string, Session>()
function board(date: string) {
  const file = '.quiz.local/v1-' + date + '.json'
  const rows: Record<string, Row> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  return { rows, file }
}
function publish(s: Session) {
  const { rows, file } = board(s.date),
    r = summary(s.results, s.name)
  if (!rows[s.user] || compare(r, rows[s.user]) < 0) {
    rows[s.user] = r
    mkdirSync('.quiz.local', { recursive: true })
    writeFileSync(file + '.tmp', JSON.stringify(rows))
    renameSync(file + '.tmp', file)
  }
}
// Small same-origin leaderboard for the development and preview servers.
export const ranking: Connect.NextHandleFunction = async (req, res, next) => {
  if (!req.url?.startsWith('/quiz-api/')) return next()
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  function send(data: unknown, status = 200) {
    res.statusCode = status
    res.end(JSON.stringify(data))
  }
  try {
    if (
      req.method !== 'POST' ||
      req.headers['content-type'] !== 'application/json' ||
      req.headers['sec-fetch-site'] === 'cross-site'
    )
      return send({}, 403)
    let raw = ''
    req.setEncoding('utf8')
    for await (const chunk of req) {
      raw += chunk
      if (raw.length > 30000) return send({}, 413)
    }
    const data = JSON.parse(raw)
    const date = day(),
      now = Date.now()
    let user = req.headers.cookie?.match(/(?:^|; *)bondid=([0-9a-f-]{36})(?:;|$)/)?.[1]
    if (!user) {
      user = randomUUID()
      res.setHeader(
        'Set-Cookie',
        'bondid=' + user + '; Path=/; SameSite=Strict; HttpOnly; Max-Age=31536000',
      )
    }
    for (const [id, s] of sessions) if (now - s.last > 3600000) sessions.delete(id)
    if (req.url === '/quiz-api/board') {
      const target = data.date && /^\d{4}-\d\d-\d\d$/.test(data.date) ? data.date : date
      const rows = board(target).rows
      return send({
        date: target,
        rows: Object.entries(rows)
          .map(([k, v]) => ({ ...v, mine: k === user }))
          .sort(compare),
      })
    }
    if (req.url === '/quiz-api/start') {
      const token = randomUUID()
      if (sessions.size > 3000) return send({}, 429)
      const name =
        String(data.name || '')
          .trim()
          .split('')
          .filter((c) => c.charCodeAt(0) >= 32)
          .join('')
          .slice(0, 12) || 'ゲスト'
      sessions.set(token, { date, user, name, results: [], start: now, last: now })
      return send({ token, date })
    }
    const s = sessions.get(data.token)
    if (!s || s.user !== user) return send({}, 409)
    const i = s.results.length
    if (req.url === '/quiz-api/next' && data.index === i && i < 10) {
      if (!s.start) s.start = now
      s.last = now
      return send({ ready: true })
    }
    if (req.url !== '/quiz-api/answer') return send({}, 404)
    if (data.index === i - 1 && i > 0) return send(s.results[i - 1])
    const q = daily(s.date)[i]
    if (!q || !s.start || i !== data.index || q.id !== data.id || !valid(data.graph))
      return send({}, 400)
    const r = score(
      grade(q, data.graph),
      s.results.at(-1)?.combo || 0,
      Math.max(0, now - s.start),
      q.limit,
    )
    if (i === 9) publish({ ...s, results: s.results.concat(r) })
    s.results.push(r)
    s.start = 0
    s.last = now
    send(r)
  } catch {
    send({}, 500)
  }
}
