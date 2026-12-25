import type { Graph, Point } from '../../bank.ts'
import { carboxylDisplay, carboxylLabel, labelWidth } from './carboxyl.ts'
import {
  span,
  benzeneRadius,
  distance,
  withinRing,
  aromaticRings,
  addBenzene,
  updateHydrogens,
} from './rings.ts'

export type View = Point & { z: number }
type CanvasSize = { width: number; height: number }

export function area(g: Graph, step: number) {
  const { hidden } = carboxylDisplay(g)
  const visible = g.atoms.filter((_, index) => !hidden.has(index))
  const xs = visible.map((a) => a.x * step),
    ys = visible.map((a) => a.y * step)
  if (!xs.length) return { x: 0, y: 0, w: 160, h: 100 }
  const w = Math.max(...xs) - Math.min(...xs),
    h = Math.max(...ys) - Math.min(...ys)
  return { x: Math.min(...xs) + w / 2, y: Math.min(...ys) + h / 2, w: w + 102, h: h + 88 }
}

export function fitView(graph: Graph, { width, height }: CanvasSize, maxZoom = 1.2): View {
  const { x, y, w, h } = area(graph, 1)
  return { x, y, z: Math.min(maxZoom, width / w, height / h) }
}

// 描画の端が外に出るときだけ視点を調整し、普段のズームと位置は保つ。
export function keepInView(graph: Graph, { width, height }: CanvasSize, view: View): View {
  const { x, y, w, h } = area(graph, 1)
  if (!graph.atoms.length || !width || !height) return view
  const fits =
    (Math.abs(x - view.x) * 2 + w) * view.z <= width &&
    (Math.abs(y - view.y) * 2 + h) * view.z <= height
  return fits ? view : fitView(graph, { width, height }, view.z)
}

function offset(p: Point, x: number, y: number) {
  return { x: p.x + x, y: p.y + y }
}

function snappedAngle(start: Point, end: Point) {
  const step = Math.PI / 12
  return Math.round(Math.atan2(end.y - start.y, end.x - start.x) / step) * step
}

export function near(g: Graph, p: Point, threshold: number) {
  return g.atoms.findIndex((a) => distance(p, a) < threshold)
}

export function visibleAtomAt(
  graph: Graph,
  point: Point,
  threshold: number,
  { groups, hidden } = carboxylDisplay(graph),
) {
  return graph.atoms.findIndex((atom, index) => {
    if (hidden.has(index)) return false
    if (distance(point, atom) < threshold) return true
    return (
      groups.has(index) &&
      Math.abs(point.x - atom.x) <= labelWidth(carboxylLabel(atom.t)) / 2 &&
      Math.abs(point.y - atom.y) <= 15
    )
  })
}

export function hit(g: Graph, p: Point) {
  const { hidden } = carboxylDisplay(g)
  return g.edges.findIndex(([a, b]) => {
    if (hidden.has(a) || hidden.has(b)) return false
    const u = g.atoms[a],
      v = g.atoms[b],
      l = distance(u, v)
    const t = ((p.x - u.x) * (v.x - u.x) + (p.y - u.y) * (v.y - u.y)) / (l * l)
    return t > 0 && t < 1 && distance(p, offset(u, (v.x - u.x) * t, (v.y - u.y) * t)) < 13
  })
}

function connect(g: Graph, i: number, j: number, n: number, cycle = false) {
  if (i === j) return
  const old = g.edges.find(([a, b]) => (a === i && b === j) || (a === j && b === i))
  if (!old) g.edges.push([i, j, n])
  else if (cycle) old[2] = (old[2] % 3) + 1
}

function removeAtoms(graph: Graph, removed: Set<number>) {
  const ids = new Map<number, number>()
  graph.atoms = graph.atoms.filter((_, index) => {
    if (removed.has(index)) return false
    ids.set(index, ids.size)
    return true
  })
  graph.edges = graph.edges
    .filter(([a, b]) => ids.has(a) && ids.has(b))
    .map(([a, b, n]) => [ids.get(a)!, ids.get(b)!, n])
}

// 縮合環の共有辺も含め、省略記号を一つの部品として扱う。
function selectedAtoms(rings: number[][], selected: number[] | undefined, atom: number) {
  if (!selected) return new Set(atom >= 0 ? [atom] : [])
  const group = new Set(selected)
  // Set の反復中に加えた頂点からも、続きの環をたどる。
  for (const id of group) {
    for (const ring of rings) {
      if (ring.includes(id)) ring.forEach((vertex) => group.add(vertex))
    }
  }
  return group
}

function addHexagon(graph: Graph, p: Point, tile: string, reserved: Set<number>) {
  const ids: number[] = []
  const carboxyl = carboxylDisplay(graph)
  for (let k = 0; k < 6; k++) {
    const angle = ((k + 0.5) * Math.PI) / 3
    const pt = offset(p, Math.cos(angle) * span, Math.sin(angle) * span)
    const at = visibleAtomAt(graph, pt, 31, carboxyl)
    if (reserved.has(at)) return false
    ids.push(at < 0 ? graph.atoms.push({ ...pt, t: tile }) - 1 : at)
  }
  ids.forEach((a, k) => connect(graph, a, ids[(k + 1) % 6], 1))
  return true
}

// COOH は炭素を接続点とする従来の原子グラフに展開する。
function addCarboxyl(graph: Graph, point: Point, angle: number, attachment: number) {
  const branchLength = 56
  const oxoAngle = angle - Math.PI / 3
  const hydroxylAngle = angle + Math.PI / 3
  const oxo = offset(point, branchLength * Math.cos(oxoAngle), branchLength * Math.sin(oxoAngle))
  const hydroxyl = offset(
    point,
    branchLength * Math.cos(hydroxylAngle),
    branchLength * Math.sin(hydroxylAngle),
  )
  if ([point, oxo, hydroxyl].some((p) => near(graph, p, 32) >= 0)) return

  const root = graph.atoms.push({ ...point, t: 'C' }) - 1
  graph.atoms.push({ ...oxo, t: 'O' }, { ...hydroxyl, t: 'OH' })
  graph.edges.push([root, root + 1, 2], [root, root + 2, 1])
  if (attachment >= 0) graph.edges.push([attachment, root, 1])
}

type DragStart = { p: Point; i: number; j: number }

export function changed(
  graph: Graph,
  drag: DragStart,
  p: Point,
  tool: string,
  tile: string,
  bond: number,
) {
  const next: Graph = structuredClone(graph)
  const { i: atom, j: edge } = drag
  const travel = distance(drag.p, p)
  const rings = aromaticRings(graph)
  const carboxyl = carboxylDisplay(graph)
  const groupMembers = carboxyl.groups.get(atom)
  const vertices = new Set(rings.flat())
  const selected = rings.find((ring) => {
    if (atom >= 0) return ring.includes(atom)
    if (edge >= 0) {
      const [a, b] = graph.edges[edge]
      return ring.includes(a) && ring.includes(b)
    }
    return withinRing(graph, ring, drag.p)
  })
  if (tool === 'benzene') {
    if (atom >= 0 && travel > 20) {
      const start = graph.atoms[atom]
      const angle = snappedAngle(start, p)
      const reach = span + benzeneRadius
      const mid = offset(start, reach * Math.cos(angle), reach * Math.sin(angle))
      const first = addBenzene(next, mid, [], angle + Math.PI)
      if (first !== undefined) {
        next.edges.push([atom, first, 1])
        updateHydrogens(next, aromaticRings(next))
      }
    } else addBenzene(next, p, rings)
    return next
  }

  if (tool === 'move') {
    const group = selectedAtoms(rings, selected, atom)
    groupMembers?.forEach((id) => group.add(id))
    for (const id of group) {
      const target = offset(graph.atoms[id], p.x - drag.p.x, p.y - drag.p.y)
      if (graph.atoms.some((a, index) => !group.has(index) && distance(a, target) < 41))
        return graph
      Object.assign(next.atoms[id], target)
    }
    return next
  }

  if (tool === 'carboxyl') {
    if (atom >= 0 && travel > 20) {
      const start = graph.atoms[atom]
      const angle = snappedAngle(start, p)
      const root = offset(start, span * Math.cos(angle), span * Math.sin(angle))
      addCarboxyl(next, root, angle, atom)
    } else if (atom < 0 && edge < 0 && !selected && travel < 16) {
      addCarboxyl(next, p, 0, -1)
    }
  } else if (tool === 'erase') {
    const group = selectedAtoms(rings, selected, atom)
    groupMembers?.forEach((id) => group.add(id))
    if (group.size) removeAtoms(next, group)
    else if (edge >= 0) next.edges.splice(edge, 1)
  } else if (tool === 'hex') {
    if (!addHexagon(next, p, tile, vertices)) return graph
  } else if (atom >= 0 && travel > 20) {
    const start = graph.atoms[atom]
    const angle = snappedAngle(start, p)
    const snap = offset(start, span * Math.cos(angle), span * Math.sin(angle))
    const target = visibleAtomAt(graph, p, 30, carboxyl)
    const match = target >= 0 ? target : visibleAtomAt(graph, snap, 35, carboxyl)
    if (rings.some((ring) => ring.includes(atom) && ring.includes(match))) return graph
    const end = match >= 0 ? match : next.atoms.push({ ...snap, t: tile }) - 1
    connect(next, atom, end, bond, target >= 0)
  } else if (selected || groupMembers) return graph
  else if (atom >= 0) next.atoms[atom].t = tile
  else if (edge >= 0) next.edges[edge][2] = (graph.edges[edge][2] % 3) + 1
  else if (travel < 16 && near(graph, p, 38) < 0) next.atoms.push({ ...p, t: tile })

  // 置換基の着脱に合わせて、環の頂点に隠れている水素数を更新する。
  updateHydrogens(next, aromaticRings(next))
  return next
}
