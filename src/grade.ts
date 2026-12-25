import { empty, tiles, unique, type Graph, type Question } from './bank.ts'

export function valid(g: Graph) {
  if (
    !g ||
    !Array.isArray(g.atoms) ||
    !Array.isArray(g.edges) ||
    g.atoms.length > 80 ||
    g.edges.length > 96
  )
    return false
  if (
    !g.atoms.every(
      (a) =>
        a &&
        tiles.includes(a.t) &&
        Number.isFinite(a.x) &&
        Number.isFinite(a.y) &&
        Math.max(Math.abs(a.x), Math.abs(a.y)) < 1e6,
    )
  )
    return false
  const seen = new Set<string>()
  for (const edge of g.edges) {
    if (!Array.isArray(edge) || edge.length !== 3) return false
    const [a, b, n] = edge,
      key = Math.min(a, b) + '/' + Math.max(a, b)
    if (
      !Number.isInteger(a) ||
      !Number.isInteger(b) ||
      !g.atoms[a] ||
      !g.atoms[b] ||
      a === b ||
      seen.has(key) ||
      ![1, 2, 3].includes(n)
    )
      return false
    seen.add(key)
  }
  return true
}
function foldH(g: Graph) {
  const h = empty(),
    map: number[] = []
  g.atoms.forEach((a, i) => {
    if (a.t !== 'H') map[i] = h.atoms.push({ ...a }) - 1
  })
  for (const [a, b, n] of g.edges) {
    if (map[a] != null && map[b] != null) {
      h.edges.push([map[a], map[b], n])
      continue
    }
    const i = map[a] == null ? a : b,
      j = i === a ? b : a
    if (map[j] == null || n !== 1 || g.edges.filter(([x, y]) => x === i || y === i).length !== 1)
      return null
    const p = h.atoms[map[j]],
      m = /^([CON])(?:H([1-4]?))?(\+?)$/.exec(p.t)
    if (!m) return null
    const count = m[2] === undefined ? 1 : Number(m[2] || 1) + 1
    p.t = m[1] + 'H' + (count === 1 ? '' : count) + m[3]
  }
  if (g.atoms.some((a, i) => a.t === 'H' && !g.edges.some(([x, y]) => x === i || y === i)))
    return null
  return h
}
function matrix(g: Graph) {
  const mat = g.atoms.map(() => g.atoms.map(() => 0))
  for (const [a, b, n] of g.edges) mat[a][b] = mat[b][a] = n
  return mat
}
// The four geometric isomers in the sheets use a common C=C core at 0,1.
function geometry(g: Graph, map: number[]) {
  const [a, b, c] = map.map((i) => g.atoms[i]),
    d = g.atoms[map[map.length === 4 ? 3 : 4]]
  const cross = (k: typeof a) => (b.x - a.x) * (k.y - a.y) - (b.y - a.y) * (k.x - a.x)
  const value = cross(c) * cross(d)
  return Math.abs(value) < 1e-7 ? 'flat' : value > 0 ? 'cis' : 'trans'
}
export function grade(q: Question, input: Graph) {
  if (!valid(input)) return false
  const g = foldH(input)
  if (!g || q.atoms.length !== g.atoms.length || q.edges.length !== g.edges.length) return false
  const ref = matrix(q),
    ans = matrix(g)
  const signature = (t: string, row: number[]) => t + ':' + row.filter(Boolean).sort().join()
  const keys = g.atoms.map((a, i) => signature(a.t, ans[i]))
  const choices = q.atoms.map((a, i) =>
    keys.flatMap((k, j) => (k === signature(a.t, ref[i]) ? [j] : [])),
  )
  if (choices.some((list) => !list.length)) return false
  const map: number[] = q.atoms.map(() => -1)
  const ar = new Set(q.aromatic)
  function match(depth: number): boolean {
    if (depth === map.length) return !q.stereo || q.stereo === geometry(g!, map)
    let i = -1,
      best = Infinity
    for (const [k, c] of choices.entries())
      if (map[k] < 0) {
        const cost = c.length - 100 * ref[k].filter((v, l) => v && map[l] >= 0).length
        if (cost < best) {
          best = cost
          i = k
        }
      }
    outer: for (const j of choices[i]) {
      if (map.includes(j)) continue
      for (let k = 0; k < map.length; k++)
        if (map[k] >= 0) {
          const r = ref[i][k],
            v = ans[j][map[k]]
          if (r !== v && !(ar.has(i) && ar.has(k) && r > 0 && v > 0 && v <= 2)) continue outer
        }
      map[i] = j
      if (match(depth + 1)) return true
      map[i] = -1
    }
    return false
  }
  return match(0)
}
export type Result = { ok: boolean; combo: number; points: number; ms: number }
export function score(ok: boolean, prev: number, ms: number, limit: number): Result {
  const combo = ok ? prev + 1 : 0
  return {
    ok,
    combo,
    ms,
    points: ok
      ? 1000 + Math.min(prev, 10) * 100 + Math.round(500 * Math.max(0, 1 - ms / (limit * 1000)))
      : 0,
  }
}
export function day() {
  return new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10)
}
export function daily(date: string) {
  let seed = Number(date.replaceAll('-', ''))
  const pool = unique.slice()
  return Array.from({ length: 10 }, () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return pool.splice(Math.floor((seed / 4294967296) * pool.length), 1)[0]
  })
}
export type Row = {
  name: string
  total: number
  hits: number
  combo: number
  ms: number
  mine?: boolean
}
export function compare(a: Row, b: Row) {
  return b.total - a.total || b.hits - a.hits || a.ms - b.ms
}
export function summary(results: Result[], name: string): Row {
  return {
    name,
    total: results.reduce((s, r) => s + r.points, 0),
    hits: results.filter((r) => r.ok).length,
    combo: Math.max(0, ...results.map((r) => r.combo)),
    ms: results.reduce((s, r) => s + r.ms, 0),
  }
}
