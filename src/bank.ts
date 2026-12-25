export type Point = { x: number; y: number }
export type Atom = Point & { t: string }
export type Edge = [number, number, number]
export type Graph = { atoms: Atom[]; edges: Edge[] }
export type Question = Graph & {
  id: string
  name: string
  alias: string
  field: number
  stereo: string
  aromatic: number[]
  limit: number
}
export const fields = ['炭化水素', '脂肪族化合物', '芳香族化合物', '大事な化合物']
export const tiles = [
  'C',
  'CH',
  'CH2',
  'CH3',
  'CH4',
  'H',
  'O',
  'OH',
  'N',
  'NH',
  'NH2',
  'Cl',
  'Br',
  'S',
  'N+',
  'O-',
  'Na+',
  'K+',
  'Cl-',
  'NH3+',
]
export const empty = (): Graph => ({ atoms: [], edges: [] })
export const label = (t: string) =>
  t.replace(/[0-4+-]/g, (c) => (c === '+' ? '⁺' : c === '-' ? '⁻' : '₀₁₂₃₄'[+c]))
export const bank: Question[] = []
let q!: Question
let field = 0
function start(name: string, alias = '', stereo = '') {
  q = {
    ...empty(),
    name,
    alias,
    field,
    stereo,
    id: field + '-' + bank.filter((a) => a.field === field).length,
    aromatic: [],
    limit: 0,
  }
  bank.push(q)
}
function add(t: string, x: number, y: number) {
  return q.atoms.push({ t, x, y }) - 1
}
function link(a: number, b: number, n = 1) {
  q.edges.push([a, b, n])
}
// Spaces separate atoms. A prefix describes the bond to the previous atom.
// Branch directions are given in degrees in drawing coordinates.
function chain(path: string, at = -1, angle = 0) {
  const r = (angle * Math.PI) / 180
  for (const token of path.split(' ')) {
    const t = token.replace(/^[=#.]/, '')
    const prev = q.atoms[at]
    const i = add(t, prev ? prev.x + Math.cos(r) : 0, prev ? prev.y + Math.sin(r) : 0)
    if (prev && !token.startsWith('.')) link(at, i, token[0] === '=' ? 2 : token[0] === '#' ? 3 : 1)
    at = i
  }
  return at
}
function simple(name: string, path: string, branches: [number, string, number][] = [], alias = '') {
  start(name, alias)
  chain(path)
  for (const [i, s, d] of branches) chain(s, i, d)
}
function ring(n: number, t: string) {
  for (let i = 0; i < n; i++) {
    const a = (2 * Math.PI * i) / n
    const radius = 0.5 / Math.sin(Math.PI / n)
    add(t, Math.cos(a) * radius, Math.sin(a) * radius)
    link(i, (i + 1) % n)
  }
}
function pair(name: string, side: string, group: string) {
  start(name, '', side)
  chain('CH =CH')
  chain(group, 0, -140)
  chain(group, 1, side === 'cis' ? -40 : 40)
  if (group === 'C OH') {
    chain('=O', 2, 130)
    chain('=O', 4, side === 'cis' ? 50 : -50)
  }
}
// IMG_4734, in printed order
simple('メタン', 'CH4')
simple('エチレン', 'CH2 =CH2', [], 'エテン')
simple('プロペン', 'CH3 CH =CH2', [], 'プロピレン')
simple('アセチレン', 'CH #CH', [], 'エチン')
simple('プロピン', 'CH3 C #CH')
simple('1-ブテン', 'CH2 =CH CH2 CH3')
pair('シス-2-ブテン', 'cis', 'CH3')
pair('トランス-2-ブテン', 'trans', 'CH3')
simple('1,3-ブタジエン', 'CH2 =CH CH =CH2')
simple('クロロメタン', 'CH3 Cl')
simple('ジクロロメタン', 'Cl CH2 Cl')
simple('クロロホルム', 'Cl CH Cl', [[1, 'Cl', 90]])
simple('四塩化炭素', 'Cl C Cl', [
  [1, 'Cl', 90],
  [1, 'Cl', -90],
])
start('シクロヘキサン')
ring(6, 'CH2')
simple('塩化ビニル', 'CH2 =CH Cl')
simple('酢酸ビニル', 'CH2 =CH O C CH3', [[3, '=O', 90]])
simple('アクリロニトリル', 'CH2 =CH C #N')
simple('ビニルアルコール', 'CH2 =CH OH')
start('シクロヘキセン')
ring(6, 'CH2')
q.atoms[0].t = q.atoms[1].t = 'CH'
q.edges[0][2] = 2
// IMG_4735
field = 1
simple('メタノール', 'CH3 OH')
simple('エタノール', 'CH3 CH2 OH')
simple('1-プロパノール', 'CH3 CH2 CH2 OH')
simple('エチレングリコール', 'OH CH2 CH2 OH')
simple('グリセリン', 'OH CH2 CH CH2 OH', [[2, 'OH', 90]])
simple('ナトリウムメトキシド', 'CH3 O- .Na+')
simple('ナトリウムエトキシド', 'CH3 CH2 O- .Na+')
simple('2-プロパノール', 'CH3 CH CH3', [[1, 'OH', 90]])
simple('ジメチルエーテル', 'CH3 O CH3')
simple('ジエチルエーテル', 'CH3 CH2 O CH2 CH3')
simple('エチルメチルエーテル', 'CH3 CH2 O CH3')
simple('2-メチル-1-プロパノール', 'CH3 CH CH2 OH', [[1, 'CH3', -90]])
simple('2-メチル-2-プロパノール', 'CH3 C CH3', [
  [1, 'CH3', -90],
  [1, 'OH', 90],
])
simple('1-ブタノール', 'CH3 CH2 CH2 CH2 OH')
simple('2-ブタノール', 'CH3 CH2 CH CH3', [[2, 'OH', 90]])
simple('ホルムアルデヒド', 'CH2 =O')
simple('アセトアルデヒド', 'CH3 CH =O')
simple('プロピオンアルデヒド', 'CH3 CH2 CH =O')
simple('アセトン', 'CH3 C CH3', [[1, '=O', -90]])
simple('エチルメチルケトン', 'CH3 CH2 C CH3', [[2, '=O', -90]])
simple('ギ酸', 'CH OH', [[0, '=O', 90]])
simple('酢酸', 'CH3 C OH', [[1, '=O', 90]])
simple('プロピオン酸', 'CH3 CH2 C OH', [[2, '=O', 90]])
simple('酪酸', 'CH3 CH2 CH2 C OH', [[3, '=O', 90]])
function acrylic() {
  simple('アクリル酸', 'CH2 =CH C OH', [[2, '=O', 90]])
}
acrylic()
simple('アジピン酸', 'OH C CH2 CH2 CH2 CH2 C OH', [
  [1, '=O', -90],
  [6, '=O', -90],
])
pair('マレイン酸', 'cis', 'C OH')
pair('フマル酸', 'trans', 'C OH')
simple('シュウ酸', 'OH C C OH', [
  [1, '=O', -90],
  [2, '=O', 90],
])
simple('乳酸', 'CH3 CH C OH', [
  [1, 'OH', -90],
  [2, '=O', 90],
])
simple('無水酢酸', 'CH3 C O C CH3', [
  [1, '=O', 90],
  [3, '=O', 90],
])
start('無水マレイン酸')
ring(5, 'C')
q.atoms[0].t = 'O'
q.atoms[2].t = q.atoms[3].t = 'CH'
q.edges[2][2] = 2
chain('=O', 1, 72)
chain('=O', 4, -72)
simple('酒石酸', 'OH C CH CH C OH', [
  [1, '=O', -90],
  [2, 'OH', 90],
  [3, 'OH', 90],
  [4, '=O', -90],
])
simple('ギ酸メチル', 'CH O CH3', [[0, '=O', 90]])
simple('ギ酸エチル', 'CH O CH2 CH3', [[0, '=O', 90]])
simple('酢酸メチル', 'CH3 C O CH3', [[1, '=O', 90]])
simple('酢酸エチル', 'CH3 C O CH2 CH3', [[1, '=O', 90]])
start('ニトログリセリン')
chain('CH2 CH CH2')
function nitro(i: number, d: number) {
  const n = chain('N+', i, d)
  chain('=O', n, d - 54)
  chain('O-', n, d + 54)
}
for (const [i, d] of [
  [0, 180],
  [1, 90],
  [2, 0],
])
  nitro(chain('O', i, d), d)
simple('アジピン酸ジクロリド', 'Cl C CH2 CH2 CH2 CH2 C Cl', [
  [1, '=O', -90],
  [6, '=O', -90],
])
simple('ヘキサメチレンジアミン', 'NH2 CH2 CH2 CH2 CH2 CH2 CH2 NH2')
// IMG_4736, then the upper part of IMG_4737
field = 2
function benz(x = 0) {
  const offset = q.atoms.length
  for (let j = 0; j < 6; j++) {
    const a = (j * Math.PI) / 3
    q.aromatic.push(add('CH', x + Math.cos(a), Math.sin(a)))
    link(offset + j, offset + ((j + 1) % 6), j % 2 === 0 ? 2 : 1)
  }
}
function ar(name: string, subs: Record<number, string> = {}, alias = '') {
  start(name, alias)
  benz()
  for (const [k, s] of Object.entries(subs)) {
    const i = +k,
      d = i * 60
    q.atoms[i].t = 'C'
    if (s === 'nitro') {
      nitro(i, d)
      continue
    }
    const index = q.atoms.length
    chain(s, i, d)
    if (s.startsWith('C ') && s !== 'C O OH') chain('=O', index, d + (i === 0 ? -90 : 90))
    if (s.startsWith('S ')) {
      chain('=O', index, d + 90)
      chain('=O', index, d - 90)
    }
  }
}
function fused(name: string, count: number, oh = -1) {
  start(name)
  // Pointy-top rings share their vertical side. Alternate around the perimeter.
  const points: number[][] = []
  for (let k = 0; k < count; k++) {
    const base = 2 * k
    for (const [dx, dy] of [
      [-1, -1],
      [0, -2],
      [1, -1],
      [1, 1],
      [0, 2],
      [-1, 1],
    ]) {
      if (!points.some(([x, y]) => x === base + dx && y === dy)) points.push([base + dx, dy])
    }
  }
  for (const [x, y] of points)
    q.aromatic.push(
      add(x % 2 !== 0 && x > 0 && x < 2 * count - 1 ? 'C' : 'CH', (x * Math.sqrt(3)) / 2, y / 2),
    )
  const boundary = points
    .map((_, i) => i)
    .sort((i, j) => {
      const [x, y] = points[i],
        [u, v] = points[j]
      return Math.sign(y) - Math.sign(v) || (x - u) * -Math.sign(y)
    })
  boundary.forEach((i, j) => link(i, boundary[(j + 1) % points.length], j % 2 === 0 ? 2 : 1))
  for (let i = 1; i < 2 * count - 1; i += 2)
    link(
      points.findIndex(([x, y]) => x === i && y === -1),
      points.findIndex(([x, y]) => x === i && y === 1),
    )
  if (oh >= 0) {
    q.atoms[oh].t = 'C'
    chain('OH', oh, oh === 1 ? -90 : -150)
  }
}
ar('ベンゼン')
ar('トルエン', { 0: 'CH3' })
ar('エチルベンゼン', { 0: 'CH2 CH3' })
ar('o-キシレン', { 0: 'CH3', 1: 'CH3' }, 'オルトキシレン')
ar('ベンジルアルコール', { 0: 'CH2 OH' })
ar('メチルフェニルエーテル', { 0: 'O CH3' })
ar('スチレン', { 0: 'CH =CH2' })
ar('クメン', { 0: 'CH CH3' })
chain('CH3', 6, -90)
fused('ナフタレン', 2)
fused('アントラセン', 3)
ar('クロロベンゼン', { 0: 'Cl' })
ar('ベンゼンスルホン酸', { 0: 'S OH' })
ar('ニトロベンゼン', { 0: 'nitro' })
ar('2,4,6-トリニトロトルエン', { 0: 'CH3', 1: 'nitro', 3: 'nitro', 5: 'nitro' })
ar('ピクリン酸', { 0: 'OH', 1: 'nitro', 3: 'nitro', 5: 'nitro' })
ar('2,4,6-トリブロモフェノール', { 0: 'OH', 1: 'Br', 3: 'Br', 5: 'Br' })
ar('安息香酸', { 0: 'C OH' })
ar('安息香酸カリウム', { 0: 'C O- .K+' })
ar('フタル酸', { 0: 'C OH', 1: 'C OH' })
ar('イソフタル酸', { 0: 'C OH', 2: 'C OH' })
ar('テレフタル酸', { 0: 'C OH', 3: 'C OH' })
ar('無水フタル酸')
q.atoms[0].t = q.atoms[1].t = 'C'
add('C', 2, 0)
add('O', 2.15, 0.98)
add('C', 1.29, 1.5)
link(0, 6)
link(6, 7)
link(7, 8)
link(8, 1)
chain('=O', 6, -55)
chain('=O', 8, 85)
ar('フェノール', { 0: 'OH' })
ar('o-クレゾール', { 0: 'OH', 1: 'CH3' })
fused('1-ナフトール', 2, 1)
fused('2-ナフトール', 2, 0)
ar('ベンゼンスルホン酸ナトリウム', { 0: 'S O- .Na+' })
ar('クメンヒドロペルオキシド', { 0: 'C O OH' })
chain('CH3', 6, -90)
chain('CH3', 6, 90)
ar('酢酸フェニル', { 0: 'O C CH3' })
chain('=O', 7, -90)
ar('サリチル酸', { 0: 'C OH', 1: 'OH' })
ar('サリチル酸ナトリウム', { 0: 'C O- .Na+', 1: 'OH' })
ar('サリチル酸メチル', { 0: 'C O CH3', 1: 'OH' })
ar('アセチルサリチル酸', { 0: 'C OH', 1: 'O C CH3' })
chain('=O', 10, 150)
ar('安息香酸エチル', { 0: 'C O CH2 CH3' })
ar('アニリン', { 0: 'NH2' })
ar('アニリン塩酸塩', { 0: 'NH3+ .Cl-' })
ar('アセトアニリド', { 0: 'NH C CH3' })
chain('=O', 7, -90)
ar('アセトフェノン', { 0: 'C CH3' })
ar('塩化ベンゼンジアゾニウム', { 0: 'N+ #N .Cl-' })
ar('p-ヒドロキシアゾベンゼン', { 0: 'N =N' }, 'p-フェニルアゾフェノール')
benz(5)
q.atoms[11].t = q.atoms[8].t = 'C'
link(7, 11)
chain('OH', 8)
ar('ヒドロキノン', { 0: 'OH', 3: 'OH' })
ar('p-フェニレンジアミン', { 0: 'NH2', 3: 'NH2' })
ar('p-ジビニルベンゼン', { 0: 'CH =CH2', 3: 'CH =CH2' })
// IMG_4737, 大事な化合物. Reuse the acrylic acid structure in IMG_4735.
field = 3
simple('尿素', 'NH2 C NH2', [[1, '=O', 90]])
ar('アセトアミノフェン', { 0: 'NH C CH3', 3: 'OH' })
chain('=O', 7, -90)
acrylic()
simple('メタクリル酸メチル', 'CH2 =C C O CH3', [
  [1, 'CH3', -90],
  [2, '=O', 90],
])
for (const item of bank)
  item.limit = 12 + item.atoms.length * 6 + item.edges.filter((e) => e[2] > 1).length * 3
export const unique = bank.filter((v, i) => bank.findIndex((w) => w.name === v.name) === i)
