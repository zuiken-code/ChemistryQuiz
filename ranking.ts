import { readFileSync, writeFileSync, renameSync, existsSync, mkdirSync } from 'node:fs'
import { Readable } from 'node:stream'
import type { Connect } from 'vite'
import { compare, type Row } from './src/grade.ts'
import { runRanking, serveRanking, type RankingStore, type Session } from './ranking-api.ts'

const sessions = new Map<string, Session>()

function board(date: string) {
  const file = '.quiz.local/v1-' + date + '.json'
  const rows: Record<string, Row> = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
  return { rows, file }
}

const localStore: RankingStore = {
  getSession: (token) => sessions.get(token),
  saveSession: (token, session) => { sessions.set(token, session) },
  pruneSessions(expiredBefore) {
    for (const [id, session] of sessions) if (session.last <= expiredBefore) sessions.delete(id)
    return sessions.size
  },
  getBoard: (date) => Object.entries(board(date).rows),
  saveBest(date, user, row) {
    const { rows, file } = board(date)
    if (rows[user] && compare(row, rows[user]) >= 0) return
    rows[user] = row
    mkdirSync('.quiz.local', { recursive: true })
    writeFileSync(file + '.tmp', JSON.stringify(rows))
    renameSync(file + '.tmp', file)
  },
}

export const ranking: Connect.NextHandleFunction = async (req, res, next) => {
  if (!req.url?.startsWith('/quiz-api/')) return next()
  const headers = new Headers()
  for (const [name, value] of Object.entries(req.headers)) {
    if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join('; ') : value)
  }
  const init: RequestInit & { duplex?: 'half' } = { method: req.method, headers }
  if (req.method === 'POST') {
    init.body = Readable.toWeb(req) as RequestInit['body']
    init.duplex = 'half'
  }
  const request = new Request('http://localhost' + req.url, init)
  const response = await serveRanking(request, (call) => runRanking(call, localStore))
  res.statusCode = response.status
  for (const [name, value] of response.headers) res.setHeader(name, value)
  res.end(await response.text())
}
