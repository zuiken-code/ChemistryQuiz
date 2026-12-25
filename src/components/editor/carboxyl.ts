import type { Graph } from '../../bank.ts'

// 末端の C(=O)–OH を検出し、SVG で隠す頂点をまとめる。
export function carboxylDisplay(graph: Graph) {
  const bonds = graph.atoms.map(() => [] as { atom: number; order: number }[])
  for (const [a, b, order] of graph.edges) {
    bonds[a].push({ atom: b, order })
    bonds[b].push({ atom: a, order })
  }

  const groups = new Map<number, number[]>()
  const hidden = new Set<number>()
  for (const [carbon, { t }] of graph.atoms.entries()) {
    if (t !== 'C' && t !== 'CH') continue
    const neighbors = bonds[carbon]
    if (neighbors.length < 2 || neighbors.length > (t === 'CH' ? 2 : 3)) continue
    if (neighbors.filter(({ order }) => order !== 1).length !== 1) continue
    const oxo = neighbors.find(
      ({ atom, order }) => order === 2 && graph.atoms[atom].t === 'O' && bonds[atom].length === 1,
    )
    if (!oxo) continue

    for (const { atom: oxygen, order } of neighbors) {
      if (order !== 1) continue
      const oxygenType = graph.atoms[oxygen].t
      const oxygenBonds = bonds[oxygen]
      let members: number[]
      if (oxygenType === 'OH' && oxygenBonds.length === 1) {
        members = [oxo.atom, oxygen]
      } else if (oxygenType === 'O' && oxygenBonds.length === 2) {
        const hydrogen = oxygenBonds.find(
          ({ atom, order }) =>
            order === 1 && graph.atoms[atom].t === 'H' && bonds[atom].length === 1,
        )
        if (!hydrogen) continue
        members = [oxo.atom, oxygen, hydrogen.atom]
      } else continue
      groups.set(carbon, members)
      members.forEach((atom) => hidden.add(atom))
      break
    }
  }
  return { groups, hidden }
}

export const carboxylLabel = (carbon: string) => (carbon === 'CH' ? 'HCOOH' : 'COOH')
export const labelWidth = (text: string) => text.length * 13 + 10
