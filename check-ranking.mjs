import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync, unlinkSync, rmdirSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ranking } from './ranking.ts'
import { daily } from './src/grade.ts'
const cwd = process.cwd()
const dir = mkdtempSync(join(tmpdir(), 'bond-test-'))
process.chdir(dir)
const server = createServer((req, res) => ranking(req, res, () => res.end()))
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const url = 'http://127.0.0.1:' + server.address().port + '/quiz-api/'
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
    const a = await post('answer', body)
    assert.equal(a.ok, index < hits)
    assert(a.points <= 2400)
    assert.deepEqual(a, await post('answer', body))
  }
}
try {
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
  console.log('OK: duplicate submissions, two players, best score, server grading and ranking')
  unlinkSync(join(dir, '.quiz.local', 'v1-' + date + '.json'))
  rmdirSync(join(dir, '.quiz.local'))
  rmdirSyncAfter()
} finally {
  server.close()
  process.chdir(cwd)
}
function rmdirSyncAfter() {
  process.chdir(cwd)
  rmdirSync(dir)
}
