import { label, type Graph, type Question } from '../../bank'
import { groupsForDisplay, labelWidth } from './groups'
import { area } from './drawing'
import { aromaticRings, benzeneRadius, center, distance, span } from './rings'

export function Diagram({ g, step = 1 }: { g: Graph; step?: number }) {
  const rings = aromaticRings(g)
  const ringAtoms = new Set(rings.flat())
  const { groups, anchors } = groupsForDisplay(g)
  return (
    <>
      {rings.map((ring) => {
        const mid = center(g, ring)
        const radius = Math.min(...ring.map((i) => distance(g.atoms[i], mid)))
        return (
          <circle
            key={ring.join('-')}
            cx={mid.x * step}
            cy={mid.y * step}
            r={radius * step * 0.54}
            stroke="currentColor"
            strokeWidth={3}
            fill="none"
          />
        )
      })}
      {g.edges.map(([i, j, n], k) => {
        const start = anchors.get(i) ?? i
        const end = anchors.get(j) ?? j
        if (start === end) return null
        const order = rings.some((ring) => ring.includes(i) && ring.includes(j)) ? 1 : n
        const a = groups.get(start)?.point ?? g.atoms[start],
          b = groups.get(end)?.point ?? g.atoms[end],
          angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
        const len = Math.hypot(b.y - a.y, b.x - a.x) * step
        return (
          <g
            key={k}
            transform={'translate(' + a.x * step + ' ' + a.y * step + ') rotate(' + angle + ')'}
          >
            {Array.from({ length: order }, (_, l) => (
              <line
                key={l}
                x1="0"
                x2={len}
                y1={(l - (order - 1) / 2) * 6}
                y2={(l - (order - 1) / 2) * 6}
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
              />
            ))}
          </g>
        )
      })}
      {g.atoms.map(({ t, x, y }, i) => {
        if (ringAtoms.has(i) || anchors.has(i)) return null
        const group = groups.get(i)
        const point = group?.point ?? { x, y }
        const text = group?.text ?? label(t)
        const w = labelWidth(text)
        const hue = (
          { O: '#df425a', N: '#2662b5', S: '#ad6700', B: '#b14b2d' } as Record<string, string>
        )[t[0]]
        return (
          <g key={i} transform={'translate(' + point.x * step + ' ' + point.y * step + ')'}>
            <rect x={-w / 2} y="-15" width={w} height={30} rx="10" fill="var(--board)" />
            <text
              fill={t === 'Cl' || t === 'Cl-' ? '#00825c' : hue || 'currentColor'}
              y={7}
              textAnchor="middle"
              fontSize="22"
              fontWeight="650"
              fontFamily="Arial,sans-serif"
            >
              {text}
            </text>
          </g>
        )
      })}
    </>
  )
}
export function Answer({ g, drawn = false }: { g: Graph | Question; drawn?: boolean }) {
  const hasBenzene = 'aromatic' in g && g.aromatic.length > 0
  const step = drawn ? 1 : hasBenzene ? benzeneRadius : span
  const { x, y, w, h } = area(g, step)
  return (
    <svg
      className="answer"
      viewBox={[
        x - Math.max(220, w) / 2,
        y - Math.max(155, h) / 2,
        Math.max(220, w),
        Math.max(155, h),
      ].join(' ')}
    >
      <Diagram g={g} step={step} />
    </svg>
  )
}
