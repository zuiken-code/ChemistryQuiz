import { compare, daily, day, grade, score, summary, valid, type Result, type Row } from './src/grade.ts'
import type { Graph } from './src/bank.ts'

export const sessionLifetime = 60 * 60 * 1000

export type Session = {
  date: string
  user: string
  name: string
  results: Result[]
  start: number
  last: number
}

export type RankingStore = {
  getSession(token: string): Session | undefined
  saveSession(token: string, session: Session): void
  pruneSessions(expiredBefore: number): number
  getBoard(date: string): [string, Row][]
  saveBest(date: string, user: string, row: Row): void
}

type RankingCall = { path: string; data: Record<string, unknown>; user: string }
type RankingResult = { status: number; body: object }

export function runRanking({ path, data, user }: RankingCall, store: RankingStore): RankingResult {
  const date = day(),
    now = Date.now()
  if (path === '/quiz-api/board') {
    const target = typeof data.date === 'string' && /^\d{4}-\d\d-\d\d$/.test(data.date) ? data.date : date
    const rows = store.getBoard(target).map(([id, row]) => ({ ...row, mine: id === user })).sort(compare)
    return { status: 200, body: { date: target, rows } }
  }
  if (path === '/quiz-api/start') {
    if (store.pruneSessions(now - sessionLifetime) >= 3000) return { status: 429, body: {} }
    const token = crypto.randomUUID()
    const name = String(data.name || '').trim().split('')
      .filter((c) => c.charCodeAt(0) >= 32).join('').slice(0, 12) || 'ゲスト'
    store.saveSession(token, { date, user, name, results: [], start: now, last: now })
    return { status: 200, body: { token, date } }
  }
  if (path !== '/quiz-api/next' && path !== '/quiz-api/answer') return { status: 404, body: {} }

  const token = data.token
  const session = typeof token === 'string' ? store.getSession(token) : undefined
  if (!session || typeof token !== 'string' || session.user !== user || session.last <= now - sessionLifetime)
    return { status: 409, body: {} }
  const index = session.results.length
  if (path === '/quiz-api/next') {
    if (data.index !== index || index >= 10) return { status: 404, body: {} }
    session.start ||= now
    session.last = now
    store.saveSession(token, session)
    return { status: 200, body: { ready: true } }
  }
  if (index > 0 && data.index === index - 1) return { status: 200, body: session.results[index - 1] }
  const question = daily(session.date)[index]
  const graph = data.graph as Graph
  if (!question || !session.start || data.index !== index || data.id !== question.id || !valid(graph))
    return { status: 400, body: {} }
  const result = score(
    grade(question, graph),
    session.results.at(-1)?.combo || 0,
    Math.max(0, now - session.start),
    question.limit,
  )
  const results = session.results.concat(result)
  if (results.length === 10) store.saveBest(session.date, user, summary(results, session.name))
  store.saveSession(token, { ...session, results, start: 0, last: now })
  return { status: 200, body: result }
}

export async function serveRanking(
  request: Request,
  dispatch: (call: RankingCall) => RankingResult | Promise<RankingResult>,
) {
  const headers = new Headers({ 'Cache-Control': 'no-store' })
  const send = ({ status, body }: RankingResult) => Response.json(body, { status, headers })
  if (
    request.method !== 'POST' ||
    request.headers.get('Content-Type')?.split(';', 1)[0].trim() !== 'application/json' ||
    request.headers.get('Sec-Fetch-Site') === 'cross-site'
  ) return send({ status: 403, body: {} })

  const maxBytes = 30_000
  if (Number(request.headers.get('Content-Length')) > maxBytes) return send({ status: 413, body: {} })
  const reader = request.body?.getReader()
  if (!reader) return send({ status: 400, body: {} })
  const decoder = new TextDecoder()
  let raw = '', bytes = 0
  let data: Record<string, unknown>
  try {
    for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
      bytes += chunk.value.byteLength
      if (bytes > maxBytes) return send({ status: 413, body: {} })
      raw += decoder.decode(chunk.value, { stream: true })
    }
    data = JSON.parse(raw + decoder.decode())
    if (!data || typeof data !== 'object' || Array.isArray(data)) return send({ status: 400, body: {} })
  } catch {
    return send({ status: 400, body: {} })
  } finally {
    reader.releaseLock()
  }

  const url = new URL(request.url)
  let user = request.headers.get('Cookie')?.match(/(?:^|;\s*)bondid=([0-9a-f-]{36})(?:;|$)/)?.[1]
  if (!user) {
    user = crypto.randomUUID()
    const secure = url.protocol === 'https:' ? '; Secure' : ''
    headers.set('Set-Cookie', `bondid=${user}; Path=/; SameSite=Strict; HttpOnly; Max-Age=31536000${secure}`)
  }
  try {
    return send(await dispatch({ path: url.pathname, data, user }))
  } catch (error) {
    console.error('Ranking request failed', error)
    return send({ status: 500, body: {} })
  }
}
