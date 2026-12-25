import type { Graph, Point } from '../../bank.ts'

export const span = 78
export const benzeneRadius = 52
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)

export function center(graph: Graph, ring: number[]) {
  const points = ring.map((i) => graph.atoms[i])
  return {
    x: points.reduce((sum, p) => sum + p.x, 0) / ring.length,
    y: points.reduce((sum, p) => sum + p.y, 0) / ring.length,
  }
}

export function withinRing(graph: Graph, ring: number[], point: Point) {
  const mid = center(graph, ring)
  const radius = distance(graph.atoms[ring[0]], mid)
  return distance(mid, point) < radius * 0.83
}

// 描画だけを省略する。採点に渡す原子・結合はこれまでと同じ形式で保持する。
export function aromaticRings(graph: Graph) {
  const neighbors = graph.atoms.map(() => [] as number[])
  const double = new Map<number, number>()
  const carbon = (i: number) => ['CH', 'C'].includes(graph.atoms[i].t)
  for (const [a, b, order] of graph.edges) {
    if (!carbon(a) || !carbon(b) || order > 2) continue
    neighbors[a].push(b)
    neighbors[b].push(a)
    if (order === 2) {
      double.set(a, b)
      double.set(b, a)
    }
  }
  const cycles: number[][] = []
  function visit(path: number[]) {
    const first = path[0]
    const last = path[path.length - 1]
    if (path.length === 6) {
      if (neighbors[last].includes(first) && path[1] < last) cycles.push(path)
      return
    }
    for (const next of neighbors[last]) {
      if (next > first && !path.includes(next) && double.has(next) && neighbors[next].length <= 3)
        visit([...path, next])
    }
  }
  for (const first of double.keys()) visit([first])
  // 縮合環では共有頂点の二重結合が隣の環にある場合もある。
  return cycles.filter((ring) =>
    ring.every((i) => cycles.some((other) => other.includes(i) && other.includes(double.get(i)!))),
  )
}

export function updateHydrogens(graph: Graph, rings: number[][]) {
  for (const i of new Set(rings.flat())) {
    const degree = graph.edges.filter(([a, b]) => a === i || b === i).length
    graph.atoms[i].t = degree > 2 ? 'C' : 'CH'
  }
}

export function addBenzene(graph: Graph, point: Point, rings: number[][], angle = Math.PI / 6) {
  let origin = point
  let radius = benzeneRadius
  let shared: number[] = []
  // 辺をタップするか隣に置くと、2頂点を共有する環を作る。
  for (const ring of rings) {
    const mid = center(graph, ring)
    for (const [index, a] of ring.entries()) {
      const b = ring[(index + 1) % 6]
      const edge = center(graph, [a, b])
      const target = { x: 2 * edge.x - mid.x, y: 2 * edge.y - mid.y }
      if (distance(point, target) > 28 && distance(point, edge) > 18) continue
      if (graph.atoms[a].t !== 'CH' || graph.atoms[b].t !== 'CH') return
      origin = target
      // 頂点の登録順によらず、新しい環を時計回りに描く。
      const u = graph.atoms[a]
      const v = graph.atoms[b]
      radius = distance(u, v)
      const cross = (u.x - target.x) * (v.y - target.y) - (u.y - target.y) * (v.x - target.x)
      shared = cross > 0 ? [a, b] : [b, a]
      const first = graph.atoms[shared[0]]
      angle = Math.atan2(first.y - origin.y, first.x - origin.x)
    }
  }
  const points = Array.from({ length: 6 }, (_, k) => ({
    x: origin.x + radius * Math.cos(angle + (k * Math.PI) / 3),
    y: origin.y + radius * Math.sin(angle + (k * Math.PI) / 3),
    t: 'CH',
  })).slice(shared.length)
  if (points.some((p) => graph.atoms.some((a) => distance(p, a) < 36))) return
  const ids = [...shared, ...points.map((p) => graph.atoms.push(p) - 1)]
  for (let k = shared.length ? 1 : 0; k < 6; k++) {
    graph.edges.push([ids[k], ids[(k + 1) % 6], k % 2 === 0 ? 2 : 1])
  }
  updateHydrogens(graph, [ids])
  return ids[0]
}
