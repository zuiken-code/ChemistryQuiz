import { DurableObject } from 'cloudflare:workers'
import { runRanking, serveRanking, sessionLifetime, type RankingStore, type Session } from './ranking-api.ts'
import { compare, type Row } from './src/grade.ts'

type Env = {
  ASSETS: Fetcher
  RANKING: DurableObjectNamespace<ChemistryRanking>
}

export class ChemistryRanking extends DurableObject<Env> {
  private storage = this.ctx.storage
  private sql = this.storage.sql

  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env)
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, last INTEGER NOT NULL, state TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS sessions_last ON sessions (last);
      CREATE TABLE IF NOT EXISTS scores (
        date TEXT NOT NULL, user_id TEXT NOT NULL, score TEXT NOT NULL, PRIMARY KEY (date, user_id)
      );
    `)
  }

  private store: RankingStore = {
    getSession: (token) => {
      const row = this.sql.exec<{ state: string }>('SELECT state FROM sessions WHERE token = ?', token).toArray()[0]
      return row && JSON.parse(row.state) as Session
    },
    saveSession: (token, session) => {
      this.sql.exec('INSERT OR REPLACE INTO sessions VALUES (?, ?, ?)', token, session.last, JSON.stringify(session))
    },
    pruneSessions: (expiredBefore) => {
      this.sql.exec('DELETE FROM sessions WHERE last <= ?', expiredBefore)
      return this.sql.exec<{ total: number }>('SELECT COUNT(*) AS total FROM sessions').one().total
    },
    getBoard: (date) => this.sql.exec<{ user_id: string; score: string }>(
      'SELECT user_id, score FROM scores WHERE date = ?', date,
    ).toArray().map(({ user_id, score }) => [user_id, JSON.parse(score) as Row]),
    saveBest: (date, user, row) => {
      const previous = this.sql.exec<{ score: string }>(
        'SELECT score FROM scores WHERE date = ? AND user_id = ?', date, user,
      ).toArray()[0]
      if (previous && compare(row, JSON.parse(previous.score) as Row) >= 0) return
      this.sql.exec('INSERT OR REPLACE INTO scores VALUES (?, ?, ?)', date, user, JSON.stringify(row))
    },
  }

  async run(call: Parameters<typeof runRanking>[0]) {
    // A retried final answer must see both the saved result and leaderboard entry.
    const result = this.storage.transactionSync(() => runRanking(call, this.store))
    if (call.path === '/quiz-api/start' && result.status === 200 && await this.storage.getAlarm() === null) {
      await this.scheduleExpiry()
    }
    return result
  }

  private async scheduleExpiry() {
    const { oldest } = this.sql.exec<{ oldest: number | null }>('SELECT MIN(last) AS oldest FROM sessions').one()
    if (oldest !== null) await this.storage.setAlarm(Math.max(Date.now(), oldest + sessionLifetime))
  }

  async alarm() {
    this.sql.exec('DELETE FROM sessions WHERE last <= ?', Date.now() - sessionLifetime)
    await this.scheduleExpiry()
  }
}

export default {
  fetch(request, env) {
    if (!new URL(request.url).pathname.startsWith('/quiz-api/')) return env.ASSETS.fetch(request)
    return serveRanking(request, (call) => env.RANKING.getByName('chemistryquiz').run(call))
  },
} satisfies ExportedHandler<Env>
