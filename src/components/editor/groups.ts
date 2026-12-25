import type { Graph, Point } from '../../bank.ts'

type Branch = { atom: string; order: number; angle: number; branches?: Branch[] }
type Group = { text: string; root: string; branches: Branch[]; ion?: string; closed?: boolean }
type GroupTool = Group & { name: string }

const oxo: Branch = { atom: 'O', order: 2, angle: -60 }
const hydroxyl: Branch = { atom: 'OH', order: 1, angle: 60 }
const methyl: Branch = { atom: 'CH3', order: 1, angle: 0 }
const ethyl: Branch = { atom: 'CH2', order: 1, angle: 0, branches: [methyl] }
const anion: Branch = { atom: 'O-', order: 1, angle: 60 }
const sulfonyl: Branch[] = [
  { ...oxo, angle: -65 },
  { ...oxo, angle: 65 },
]

export const groupTools: Record<string, GroupTool> = {
  carboxyl: { name: 'カルボキシ基', text: 'COOH', root: 'C', branches: [oxo, hydroxyl] },
  nitro: { name: 'ニトロ基', text: 'NO₂', root: 'N+', branches: [oxo, anion] },
  sulfo: {
    name: 'スルホ基',
    text: 'SO₃H',
    root: 'S',
    branches: [...sulfonyl, { ...hydroxyl, angle: 0 }],
  },
  cyano: { name: 'シアノ基', text: 'CN', root: 'C', branches: [{ atom: 'N', order: 3, angle: 0 }] },
  formyl: { name: 'ホルミル基', text: 'CHO', root: 'CH', branches: [{ ...oxo, angle: 0 }] },
  ethyl: { name: 'エチル基', text: 'C₂H₅', root: 'CH2', branches: [methyl] },
  hydroxymethyl: {
    name: 'ヒドロキシメチル基',
    text: 'CH₂OH',
    root: 'CH2',
    branches: [{ ...hydroxyl, angle: 0 }],
  },
  sodiumSulfonate: {
    name: 'スルホン酸ナトリウム',
    text: 'SO₃Na',
    root: 'S',
    branches: [...sulfonyl, { ...anion, angle: 0 }],
    ion: 'Na+',
  },
  ammoniumChloride: {
    name: '塩酸塩',
    text: 'NH₃Cl',
    root: 'NH3+',
    branches: [],
    ion: 'Cl-',
  },
  sodiumMethoxide: {
    name: 'ナトリウムメトキシド',
    text: 'CH₃ONa',
    root: 'O-',
    branches: [methyl],
    ion: 'Na+',
    closed: true,
  },
  sodiumEthoxide: {
    name: 'ナトリウムエトキシド',
    text: 'C₂H₅ONa',
    root: 'O-',
    branches: [ethyl],
    ion: 'Na+',
    closed: true,
  },
}

const chlorine: Branch = { atom: 'Cl', order: 1, angle: 0 }
const displayOnly: Group[] = [
  { ...groupTools.carboxyl, text: 'HCOOH', root: 'CH', closed: true },
  { ...groupTools.formyl, text: 'HCHO', root: 'CH2', closed: true },
  { text: 'CH₃OH', root: 'CH3', branches: [hydroxyl], closed: true },
  { text: 'C₂H₅OH', root: 'CH2', branches: [methyl, hydroxyl], closed: true },
  { text: 'CH₂Cl₂', root: 'CH2', branches: Array(2).fill(chlorine), closed: true },
  { text: 'CHCl₃', root: 'CH', branches: Array(3).fill(chlorine), closed: true },
  { text: 'CCl₄', root: 'C', branches: Array(4).fill(chlorine), closed: true },
  { ...groupTools.sodiumSulfonate, text: 'SO₃⁻', ion: undefined },
]
// 塩や完成した分子を先に照合し、同じ原子を部分構造と二重に表示しない。
const toolGroups = Object.values(groupTools)
const patterns = [
  ...toolGroups.filter((group) => group.ion),
  ...displayOnly,
  ...toolGroups.filter((group) => !group.ion),
]

type Bond = { atom: number; order: number }
type DisplayGroup = { text: string; members: number[]; point?: Point }
type Match = { root: number; members: number[]; pattern: Group }

function matchGroup(graph: Graph, bonds: Bond[][], root: number, pattern: Group) {
  function match(
    atom: number,
    parent: number,
    branches: Branch[],
    external: boolean,
  ): number[] | null {
    const neighbors = bonds[atom].filter((bond) => bond.atom !== parent)
    if (neighbors.length < branches.length || neighbors.length > branches.length + Number(external))
      return null
    const used = new Set<number>()
    const members: number[] = []
    for (const branch of branches) {
      let found = false
      for (const bond of neighbors) {
        if (used.has(bond.atom) || bond.order !== branch.order) continue
        const type = graph.atoms[bond.atom].t
        let nested: number[] | null = null
        if (type === branch.atom) {
          nested = match(bond.atom, atom, branch.branches ?? [], false)
        } else if (branch.atom === 'OH' && type === 'O') {
          const others = bonds[bond.atom].filter((edge) => edge.atom !== atom)
          const hydrogen = others[0]
          if (
            others.length === 1 &&
            hydrogen.order === 1 &&
            graph.atoms[hydrogen.atom].t === 'H' &&
            bonds[hydrogen.atom].length === 1
          ) {
            nested = [hydrogen.atom]
          }
        }
        if (!nested) continue
        used.add(bond.atom)
        members.push(bond.atom, ...nested)
        found = true
        break
      }
      if (!found) return null
    }
    if (neighbors.some((bond) => !used.has(bond.atom) && bond.order !== 1)) return null
    return members
  }

  return match(root, -1, pattern.branches, !pattern.closed)
}

export function groupsForDisplay(graph: Graph) {
  const bonds = graph.atoms.map(() => [] as Bond[])
  for (const [a, b, order] of graph.edges) {
    bonds[a].push({ atom: b, order })
    bonds[b].push({ atom: a, order })
  }

  const groups = new Map<number, DisplayGroup>()
  const anchors = new Map<number, number>()
  function add(root: number, group: DisplayGroup) {
    groups.set(root, group)
    group.members.forEach((atom) => anchors.set(atom, root))
  }

  const matches: Match[] = []
  for (const pattern of patterns) {
    for (const [root, { t }] of graph.atoms.entries()) {
      if (t !== pattern.root) continue
      const members = matchGroup(graph, bonds, root, pattern)
      if (members) matches.push({ root, members, pattern })
    }
  }
  for (const { root, members, pattern } of matches) {
    if ([root, ...members].some((atom) => anchors.has(atom) || groups.has(atom))) continue
    const components = [...members]
    if (pattern.ion) {
      // 対イオンの組み合わせが一意の場合に限って、塩をひとつの式で表示する。
      const ions = graph.atoms.flatMap(({ t }, atom) =>
        t === pattern.ion && !bonds[atom].length ? [atom] : [],
      )
      if (
        ions.length !== 1 ||
        anchors.has(ions[0]) ||
        matches.some((other) => other.root !== root && other.pattern.ion === pattern.ion)
      )
        continue
      components.push(ions[0])
    }
    add(root, { text: pattern.text, members: components })
  }

  // プリントで (CH₂)₄ / (CH₂)₆ と書かれた、両端に結合のある直鎖をまとめる。
  const isMethylene = (atom: number) =>
    graph.atoms[atom].t === 'CH2' &&
    bonds[atom].length === 2 &&
    bonds[atom].every(({ order }) => order === 1)
  for (const [start, neighbors] of bonds.entries()) {
    if (!isMethylene(start) || groups.has(start) || anchors.has(start)) continue
    const attachment = neighbors.find(({ atom }) => !isMethylene(atom))
    if (!attachment) continue
    const chain = [start]
    let previous = attachment.atom
    let current = start
    for (;;) {
      const next = bonds[current].find(({ atom }) => atom !== previous)!.atom
      if (!isMethylene(next)) {
        if (next === attachment.atom) chain.length = 0
        break
      }
      chain.push(next)
      previous = current
      current = next
    }
    if (chain.length !== 4 && chain.length !== 6) continue
    if (chain.some((atom) => groups.has(atom) || anchors.has(atom))) continue
    const first = graph.atoms[start]
    const last = graph.atoms[current]
    const point = { x: (first.x + last.x) / 2, y: (first.y + last.y) / 2 }
    add(start, { text: chain.length === 4 ? '(CH₂)₄' : '(CH₂)₆', members: chain.slice(1), point })
  }

  return { groups, anchors }
}

// 入力時も省略形を保存せず、原子と結合に展開して既存の採点に渡す。
export function addGroup(
  graph: Graph,
  point: Point,
  angle: number,
  group: GroupTool,
  attached: number,
) {
  function offset(origin: Point, direction: number, length: number) {
    return {
      x: origin.x + Math.cos(direction) * length,
      y: origin.y + Math.sin(direction) * length,
    }
  }

  function append(parent: number, branches: Branch[]) {
    for (const branch of branches) {
      const next = offset(graph.atoms[parent], angle + (branch.angle * Math.PI) / 180, 56)
      const index = graph.atoms.push({ ...next, t: branch.atom }) - 1
      graph.edges.push([parent, index, branch.order])
      if (branch.branches) append(index, branch.branches)
    }
  }

  const root = graph.atoms.push({ ...point, t: group.root }) - 1
  append(root, group.branches)
  if (attached >= 0 && !group.closed) graph.edges.push([attached, root, 1])
  if (group.ion) graph.atoms.push({ ...offset(point, angle + Math.PI / 2, 80), t: group.ion })
}

export const labelWidth = (text: string) => text.length * 13 + 10
