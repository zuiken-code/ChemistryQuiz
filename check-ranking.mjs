import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ranking } from './ranking.ts'
import { daily } from './src/grade.ts'

// A separate Wrangler dev instance exercises the same contract against SQLite.
const worker = process.argv[2] ? new URL(process.argv[2]) : null
if (worker && (worker.protocol !== 'http:' || worker.hostname !== '127.0.0.1')) {
  throw Error('Use a local Wrangler endpoint on 127.0.0.1.')
}
const cwd = process.cwd()
const dir = worker ? null : mkdtempSync(join(tmpdir(), 'bond-test-'))
const server = worker ? null : createServer((req, res) => ranking(req, res, () => res.end()))
if (server) {
  process.chdir(dir)
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
}
const origin = worker ? worker.origin : 'http://127.0.0.1:' + server.address().port
const url = origin + '/quiz-api/'
let cookie = '',
  date = ''
async function post(route, body = {}, status = 200) {
  const res = await fetch(url + route, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(body),
  })
  assert.equal(res.status, status)
  if (res.headers.has('Set-Cookie')) cookie = res.headers.get('Set-Cookie').split(';')[0]
  return res.json()
}
async function run(hits) {
  const result = await post('start', { name: 'Test' })
  date = result.date
  const token = result.token
  await post('answer', { token, index: 1 }, 400)
  for (const [index, q] of daily(date).entries()) {
    if (index) await post('next', { token, index })
    const body = {
      token,
      index,
      id: q.id,
      graph: index < hits ? { atoms: q.atoms, edges: q.edges } : { atoms: [], edges: [] },
      points: 999999,
    }
    const [a, retry] = await Promise.all([post('answer', body), post('answer', body)])
    assert.equal(a.ok, index < hits)
    assert(a.points <= 2400)
    assert.deepEqual(a, retry)
  }
}
try {
  if (worker) {
    const home = await fetch(origin)
    assert.equal(home.status, 200)
    assert.match(await home.text(), /BOND/)
  }
  await run(10)
  await run(1)
  let rows = (await post('board', { date })).rows
  assert.equal(rows.length, 1)
  assert.equal(rows[0].combo, 10)
  cookie = ''
  await run(5)
  rows = (await post('board', { date })).rows
  assert.deepEqual(
    rows.map((r) => [r.hits, r.mine]),
    [
      [10, false],
      [5, true],
    ],
  )
  console.log(`OK (${worker ? 'Worker' : 'Vite'}): concurrent retries, two players, best score, server grading and ranking`)
} finally {
  if (server) {
    server.close()
    process.chdir(cwd)
    rmSync(dir, { recursive: true, force: true })
  }
}
