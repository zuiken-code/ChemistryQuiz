import assert from 'node:assert/strict'
import { aromaticRings, addBenzene, center } from './src/components/editor/rings.ts'
import { groupsForDisplay } from './src/components/editor/groups.ts'
import { area, changed, hit, keepInView, visibleAtomAt } from './src/components/editor/drawing.ts'
import { bank, unique, empty } from './src/bank.ts'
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
  assert.deepEqual(new Set(aromaticRings(q).flat()), new Set(q.aromatic), q.name)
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
// 頂点の作成順が逆になる辺でも、置換基と縮合環を正しく扱えること。
for (let i = 0; i < 6; i++) {
  const graph = empty()
  addBenzene(graph, { x: 0, y: 0 }, [])
  assert(grade(benz, graph))
  const p = graph.atoms[i]
  const phenol = changed(graph, { p, i, j: -1 }, { x: p.x * 2, y: p.y * 2 }, 'pen', 'OH', 1)
  assert(
    grade(
      unique.find((q) => q.name === 'フェノール'),
      phenol,
    ),
  )
  const benzoicAcid = changed(
    graph,
    { p, i, j: -1 },
    { x: p.x * 2, y: p.y * 2 },
    'carboxyl',
    'CH3',
    1,
  )
  assert(
    grade(
      unique.find((q) => q.name === '安息香酸'),
      benzoicAcid,
    ),
  )
  const edge = center(graph, [i, (i + 1) % 6])
  addBenzene(graph, edge, aromaticRings(graph))
  assert(
    grade(
      unique.find((q) => q.name === 'ナフタレン'),
      graph,
    ),
  )
  addBenzene(graph, { x: edge.x * 4, y: edge.y * 4 }, aromaticRings(graph))
  assert(
    grade(
      unique.find((q) => q.name === 'アントラセン'),
      graph,
    ),
  )
}
const origin = { x: 0, y: 0 }
const carboxyl = changed(empty(), { p: origin, i: -1, j: -1 }, origin, 'carboxyl', 'CH3', 1)
const carboxylGroup = groupsForDisplay(carboxyl)
assert.deepEqual(carboxylGroup.groups.get(0)?.members, [1, 2])
assert.equal(visibleAtomAt(carboxyl, carboxyl.atoms[1], 24), -1)
assert.equal(hit(carboxyl, center(carboxyl, [0, 1])), -1)
const aceticAcid = changed(carboxyl, { p: origin, i: 0, j: -1 }, { x: -78, y: 0 }, 'pen', 'CH3', 1)
assert(
  grade(
    unique.find((q) => q.name === '酢酸'),
    aceticAcid,
  ),
)
const removed = changed(aceticAcid, { p: origin, i: 0, j: -1 }, origin, 'erase', 'CH3', 1)
assert.deepEqual(removed, { atoms: [aceticAcid.atoms[3]], edges: [] })

for (const [name, expected] of [
  ['ギ酸', ['HCOOH']],
  ['テレフタル酸', ['COOH', 'COOH']],
  ['エチルベンゼン', ['C₂H₅']],
  ['安息香酸カリウム', []],
  ['サリチル酸ナトリウム', []],
  ['ベンゼンスルホン酸ナトリウム', ['SO₃Na']],
  ['アニリン塩酸塩', ['NH₃Cl']],
  ['ナトリウムエトキシド', ['C₂H₅ONa']],
  ['ニトロベンゼン', ['NO₂']],
  ['ベンゼンスルホン酸', ['SO₃H']],
  ['アクリロニトリル', ['CN']],
  ['アジピン酸', ['(CH₂)₄', 'COOH', 'COOH']],
  ['ヘキサメチレンジアミン', ['(CH₂)₆']],
  ['メタクリル酸メチル', []],
]) {
  const question = unique.find((q) => q.name === name)
  const groups = groupsForDisplay(question).groups
  assert.deepEqual([...groups.values()].map(({ text }) => text).sort(), expected.sort(), name)
}

for (const [tool, name] of [
  ['nitro', 'ニトロベンゼン'],
  ['sulfo', 'ベンゼンスルホン酸'],
  ['sodiumSulfonate', 'ベンゼンスルホン酸ナトリウム'],
  ['ammoniumChloride', 'アニリン塩酸塩'],
]) {
  const ring = empty()
  addBenzene(ring, origin, [])
  const p = ring.atoms[0]
  const graph = changed(ring, { p, i: 0, j: -1 }, { x: p.x * 2, y: p.y * 2 }, tool, 'CH3', 1)
  assert(
    grade(
      unique.find((q) => q.name === name),
      graph,
    ),
    name,
  )
}

const azoPhenol = unique.find((q) => q.alias === 'p-フェニルアゾフェノール')
const firstRing = empty()
addBenzene(firstRing, origin, [])
function extendAzo(graph, i, tool, tile, order) {
  const p = graph.atoms[i]
  const target = { x: p.x + 67.55, y: p.y + 39 }
  return changed(graph, { p, i, j: -1 }, target, tool, tile, order)
}
const firstNitrogen = extendAzo(firstRing, 0, 'pen', 'N', 1)
const azoGroup = extendAzo(firstNitrogen, 6, 'pen', 'N', 2)
const secondRing = extendAzo(azoGroup, 7, 'benzene', 'N', 2)
const largeGraph = extendAzo(secondRing, 11, 'pen', 'OH', 1)
assert(grade(azoPhenol, largeGraph))
const narrowCanvas = { width: 290, height: 235 }
const fitted = keepInView(largeGraph, narrowCanvas, { ...origin, z: 1 })
const bounds = area(largeGraph, 1)
assert(fitted.z < 1)
assert(fitted.z * bounds.w <= narrowCanvas.width + 0.001)
assert(fitted.z * bounds.h <= narrowCanvas.height + 0.001)
assert.deepEqual({ x: fitted.x, y: fitted.y }, { x: bounds.x, y: bounds.y })
assert.equal(score(true, 4, 10000, 30).points, 1733)
assert.equal(score(false, 4, 100, 30).combo, 0)
assert.equal(new Set(daily(day())).size, 10)
console.log(
  'OK: 106 entries, 11130 pair checks, stereo, H, aromaticity, layout, scoring and daily set',
)
