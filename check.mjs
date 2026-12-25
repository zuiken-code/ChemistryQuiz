import assert from 'node:assert/strict'
import { bank, unique } from './src/bank.ts'
import { grade, score, daily, day } from './src/grade.ts'
const val = {
  C: 4,
  CH: 3,
  CH2: 2,
  CH3: 1,
  CH4: 0,
  O: 2,
  OH: 1,
  N: 3,
  NH: 2,
  NH2: 1,
  Cl: 1,
  Br: 1,
  S: 6,
  'N+': 4,
  'O-': 1,
  'Na+': 0,
  'K+': 0,
  'Cl-': 0,
  'NH3+': 1,
}
assert.deepEqual(
  [0, 1, 2, 3].map((f) => bank.filter((x) => x.field === f).length),
  [19, 40, 43, 4],
)
assert.equal(unique.length, 105)
for (const q of bank) {
  for (const [i, a] of q.atoms.entries()) {
    assert.equal(
      q.edges.reduce((s, [u, v, n]) => s + ([u, v].includes(i) ? n : 0), 0),
      val[a.t],
      q.name + ' ' + a.t,
    )
    q.atoms.forEach((b, j) => {
      if (i !== j) assert(Math.hypot(b.x - a.x, b.y - a.y) > 0.6, q.name + ' collision')
    })
  }
  for (const [i, j] of q.edges)
    assert(Math.hypot(q.atoms[i].x - q.atoms[j].x, q.atoms[i].y - q.atoms[j].y) < 1.3, q.name)
  const rev = (i) => q.atoms.length - 1 - i
  const flipped = {
    atoms: q.atoms.map(({ t, x, y }) => ({ t, x: y * 60, y: x * 60 })).reverse(),
    edges: q.edges.map(([a, b, n]) => [rev(b), rev(a), n]),
  }
  assert(grade(q, flipped), q.name)
  assert(!grade(q, { ...flipped, atoms: [...flipped.atoms, { x: 0, y: 0, t: 'H' }] }))
  for (const r of unique) assert.equal(grade(q, r), q.name === r.name, q.name + ' / ' + r.name)
}
const benz = unique.find((q) => q.name === 'ベンゼン')
assert(grade(benz, { ...benz, edges: benz.edges.map(([a, b, n]) => [a, b, 3 - n]) }))
assert(
  grade(bank[0], {
    atoms: ['C', 'H', 'H', 'H', 'H'].map((t, x) => ({ x, y: 0, t })),
    edges: [1, 2, 3, 4].map((i) => [0, i, 1]),
  }),
)
assert.equal(score(true, 4, 10000, 30).points, 1733)
assert.equal(score(false, 4, 100, 30).combo, 0)
assert.equal(new Set(daily(day())).size, 10)
console.log(
  'OK: 106 entries, 11130 pair checks, stereo, H, aromaticity, layout, scoring and daily set',
)
