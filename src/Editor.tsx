import { useRef, useState, type PointerEvent } from 'react'
import { empty, label, tiles, type Graph, type Point, type Edge } from './bank'
import { I } from './Icon'

const span = 78
function area(g: Graph, step: number) {
  const xs = g.atoms.map((a) => a.x * step),
    ys = g.atoms.map((a) => a.y * step)
  if (!xs.length) return { x: 0, y: 0, w: 160, h: 100 }
  const w = Math.max(...xs) - Math.min(...xs),
    h = Math.max(...ys) - Math.min(...ys)
  return { x: Math.min(...xs) + w / 2, y: Math.min(...ys) + h / 2, w: w + 102, h: h + 88 }
}
function Diagram({ g, step = 1 }: { g: Graph; step?: number }) {
  return (
    <>
      {g.edges.map(([i, j, n], k) => {
        const a = g.atoms[i],
          b = g.atoms[j],
          angle = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI
        const len = Math.hypot(b.y - a.y, b.x - a.x) * step
        return (
          <g
            key={k}
            transform={'translate(' + a.x * step + ' ' + a.y * step + ') rotate(' + angle + ')'}
          >
            {Array.from({ length: n }, (_, l) => (
              <line
                key={l}
                x1="0"
                x2={len}
                y1={(l - (n - 1) / 2) * 6}
                y2={(l - (n - 1) / 2) * 6}
                stroke="currentColor"
                strokeWidth="2.7"
              />
            ))}
          </g>
        )
      })}
      {g.atoms.map(({ t, x, y }, i) => {
        const w = label(t).length * 13 + 10
        const hue = (
          { O: '#ff8a88', N: '#8bb6ff', S: '#ffce65', B: '#f6aa81' } as Record<string, string>
        )[t[0]]
        return (
          <g key={i} transform={'translate(' + x * step + ' ' + y * step + ')'}>
            <rect x={-w / 2} y="-15" width={w} height={30} rx="10" fill="var(--board)" />
            <text
              fill={t === 'Cl' || t === 'Cl-' ? '#70e7a9' : hue || 'currentColor'}
              y={7}
              textAnchor="middle"
              fontSize="22"
              fontWeight="650"
              fontFamily="Arial,sans-serif"
            >
              {label(t)}
            </text>
          </g>
        )
      })}
    </>
  )
}
export function Answer({ g, drawn = false }: { g: Graph; drawn?: boolean }) {
  const step = drawn ? 1 : span,
    { x, y, w, h } = area(g, step)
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
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y)
function offset(p: Point, x: number, y: number) {
  return { x: p.x + x, y: p.y + y }
}
function near(g: Graph, p: Point, threshold: number) {
  return g.atoms.findIndex((a) => distance(p, a) < threshold)
}
function hit(g: Graph, p: Point) {
  return g.edges.findIndex(([a, b]) => {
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
const blankView = { x: 0, y: 0, z: 1 }
type View = typeof blankView
type Drag = { p: Point; i: number; j: number; v: View }
type Props = { onSend: (g: Graph | null) => void; busy: boolean }
export function Editor({ onSend, busy }: Props) {
  const [history, setHistory] = useState([empty()]),
    [pos, setPos] = useState(0)
  const g = history[pos]
  const [tile, setTile] = useState('CH3'),
    [tool, setTool] = useState('pen'),
    [bond, setBond] = useState(1)
  const [view, setView] = useState(blankView),
    [extra, more] = useState(false)
  const [preview, setPreview] = useState<Graph | null>(null)
  const [sheet, show] = useState('')
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null),
    touches = useRef(new Map<number, Point>()),
    pinch = useRef(0)
  function commit(next: Graph) {
    if (
      next.atoms.length > 80 ||
      next.edges.length > 96 ||
      JSON.stringify(next) === JSON.stringify(g)
    )
      return
    const past = history.slice(Math.max(0, pos - 69), pos + 1)
    setHistory([...past, next])
    setPos(past.length)
  }
  function zoom(k: number) {
    setView((v) => ({ ...v, z: Math.max(0.25, Math.min(2.8, v.z * k)) }))
  }
  function fit() {
    const { x, y, w, h } = area(g, 1),
      r = svg.current!.getBoundingClientRect()
    setView({ x, y, z: Math.min(1.2, r.width / w, r.height / h) })
  }
  function point(e: PointerEvent) {
    const r = svg.current!.getBoundingClientRect()
    return {
      x: view.x + (e.clientX - r.left - r.width / 2) / view.z,
      y: view.y + (e.clientY - r.top - r.height / 2) / view.z,
    }
  }
  function fingerDistance() {
    const [a, b] = touches.current.values()
    return distance(a, b)
  }
  function down(e: PointerEvent<SVGSVGElement>) {
    if (busy || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (touches.current.size > 1) {
      drag.current = null
      setPreview(null)
      pinch.current = fingerDistance()
      return
    }
    const p = point(e),
      i = near(g, p, 24)
    drag.current = { p, i, j: i < 0 ? hit(g, p) : -1, v: view }
  }
  function changed(d: Drag, p: Point) {
    const h = structuredClone(g),
      { i, j } = d,
      travel = distance(d.p, p)
    if (tool === 'erase') {
      if (i >= 0) {
        h.atoms.splice(i, 1)
        h.edges = h.edges
          .filter(([a, b]) => a !== i && b !== i)
          .map(([a, b, n]) => [a > i ? a - 1 : a, b > i ? b - 1 : b, n] as Edge)
      } else if (j >= 0) h.edges.splice(j, 1)
    } else if (tool === 'move') {
      if (i >= 0 && !g.atoms.some((a, k) => k !== i && distance(a, p) < 41))
        Object.assign(h.atoms[i], p)
    } else if (tool === 'hex') {
      const ids: number[] = []
      for (let k = 0; k < 6; k++) {
        const angle = ((k + 0.5) * Math.PI) / 3,
          pt = offset(p, Math.cos(angle) * span, Math.sin(angle) * span)
        const at = near(h, pt, 31)
        ids.push(at < 0 ? h.atoms.push({ ...pt, t: tile }) - 1 : at)
      }
      ids.forEach((a, k) => connect(h, a, ids[(k + 1) % 6], 1))
    } else if (i >= 0 && travel > 20) {
      const a = g.atoms[i],
        target = near(g, p, 30)
      if (target >= 0) connect(h, i, target, bond, true)
      else {
        const step = Math.PI / 12,
          angle = Math.round(Math.atan2(p.y - a.y, p.x - a.x) / step) * step
        const pt = offset(a, span * Math.cos(angle), span * Math.sin(angle))
        const match = near(h, pt, 35)
        connect(h, i, match >= 0 ? match : h.atoms.push({ ...pt, t: tile }) - 1, bond)
      }
    } else if (i >= 0) h.atoms[i].t = tile
    else if (j >= 0) h.edges[j][2] = (g.edges[j][2] % 3) + 1
    else if (travel < 16 && near(g, p, 38) < 0) h.atoms.push({ ...p, t: tile })
    return h
  }
  function move(e: PointerEvent) {
    if (!touches.current.has(e.pointerId)) return
    touches.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (touches.current.size > 1) {
      const len = fingerDistance()
      if (pinch.current > 0) zoom(len / pinch.current)
      pinch.current = len
      return
    }
    const d = drag.current
    if (!d) return
    const p = point(e)
    if (d.i < 0 && d.j < 0 && (tool === 'move' || tool === 'pen') && distance(d.p, p) > 8) {
      setView({ ...view, x: view.x + d.p.x - p.x, y: view.y + d.p.y - p.y })
      return
    }
    setPreview(changed(d, p))
  }
  function end(e: PointerEvent) {
    touches.current.delete(e.pointerId)
    const d = drag.current
    if (d && e.type === 'pointerup' && d.v.x === view.x && d.v.y === view.y) {
      commit(changed(d, point(e)))
      if (tool === 'hex') setTool('pen')
    }
    drag.current = null
    setPreview(null)
  }
  function btn(n: string, title: string, fn: () => void, disabled = false) {
    return (
      <button
        key={n}
        title={title}
        aria-label={title}
        className={tool === n ? 'sel' : ''}
        onClick={fn}
        disabled={disabled}
      >
        <I n={n} size={18} />
      </button>
    )
  }
  function atom(t: string) {
    return (
      <button
        key={t}
        className={tile === t && ['pen', 'hex'].includes(tool) ? 'sel' : ''}
        onClick={() => {
          setTile(t)
          setTool('pen')
          more(false)
        }}
      >
        {label(t)}
      </button>
    )
  }
  return (
    <div className="editor">
      <div className="board">
        <div className="boardTop">
          {btn('undo', '元に戻す', () => setPos(pos - 1), !pos)}
          {btn('redo', 'やり直す', () => setPos(pos + 1), pos === history.length - 1)}
          {btn('trash', '全消去', () => show('clear'), !g.atoms.length)}
          <span style={{ flex: 1 }} />
          {btn('minus', '縮小', () => zoom(0.8))}
          <button aria-label="全体を表示" title="全体を表示" onClick={fit}>
            <I n="fit" size={18} />
          </button>
          {btn('add', '拡大', () => zoom(1.25))}
          {btn('help', '描き方', () => show('help'))}
        </div>
        <svg
          ref={svg}
          aria-label="構造式の解答欄"
          className="draw"
          onPointerDown={down}
          onPointerMove={move}
          onPointerCancel={end}
          onPointerUp={end}
        >
          <svg x="50%" y="50%" overflow="visible">
            <g transform={'scale(' + view.z + ') translate(' + -view.x + ' ' + -view.y + ')'}>
              <Diagram g={preview || g} />
            </g>
          </svg>
        </svg>
        {!g.atoms.length && !preview && (
          <span className="prompt">
            {tool === 'hex'
              ? 'タップで六角形を配置'
              : tool === 'pen'
                ? 'タップして最初の原子を置く'
                : '下のパレットから原子を選択'}
          </span>
        )}
        <small>
          {
            {
              pen: '原子からドラッグで結合 ・ 線をタップで次数変更',
              move: '原子や背景をドラッグして移動',
              erase: '原子または結合をタップして消去',
              hex: '選択中の原子で六角形を配置 ・ 全辺は単結合',
            }[tool]
          }
        </small>
      </div>
      <div className="tools">
        <div className="atoms">
          {[
            'C',
            'CH',
            'CH2',
            'CH3',
            'O',
            'OH',
            ...(!['C', 'CH', 'CH2', 'CH3', 'O', 'OH'].includes(tile) ? [tile] : []),
          ].map(atom)}
          <button aria-label="その他の原子" onClick={() => more(!extra)}>
            •••
          </button>
        </div>
        {extra && (
          <div className="extra">
            {tiles.filter((t) => !['C', 'CH', 'CH2', 'CH3', 'O', 'OH'].includes(t)).map(atom)}
          </div>
        )}
        <div className="opts">
          {['―', '＝', '≡'].map((s, k) => (
            <button
              key={k}
              aria-label={['単結合', '二重結合', '三重結合'][k]}
              className={tool === 'pen' && bond === k + 1 ? 'sel' : ''}
              onClick={() => {
                setBond(k + 1)
                setTool('pen')
              }}
            >
              {s}
            </button>
          ))}
          <i />
          {['hex', 'move', 'erase'].map((t, i) =>
            btn(t, ['六角形', '移動', '消しゴム'][i], () => setTool(tool === t ? 'pen' : t)),
          )}
        </div>
      </div>
      <div className="actions">
        <button disabled={busy} onClick={() => show('pass')}>
          パス
        </button>
        <button className="primary" disabled={!g.atoms.length || busy} onClick={() => onSend(g)}>
          {busy ? '採点中…' : '解答する'} <I n="check" />
        </button>
      </div>
      {sheet && (
        <div className="shade">
          <section className="dialog">
            {sheet === 'help' ? (
              <>
                <h2>構造式の描き方</h2>
                <p>
                  ① 下の原子を選び、空白をタップ。水素数は CH₃ や OH
                  のように自分で指定します。残りの原子とイオンは「•••」にあります。
                </p>
                <p>
                  ②
                  次の原子を選び、置いた原子からドラッグ。原子をタップすると置換、線をタップすると単・二重・三重の順に切り替わります。
                </p>
                <p>
                  ③
                  六角形は選択中の原子を6個配置。既存の頂点に重ねると共有できます。閉環は原子から原子へドラッグします。
                </p>
                <p>
                  イオンは電荷を付け、対イオンを離して配置。シス・トランスは二重結合の両側の配置で判定します。背景ドラッグで移動、ピンチで拡大できます。
                </p>
                <button className="primary" onClick={() => show('')}>
                  戻る
                </button>
              </>
            ) : (
              <>
                <h2>{sheet === 'pass' ? 'パスして答えを見る？' : 'すべて消去する？'}</h2>
                {sheet === 'pass' && <p>この問題は不正解として記録します。</p>}
                <div className="actions">
                  <button onClick={() => show('')}>戻る</button>
                  <button
                    className="primary"
                    onClick={() => {
                      show('')
                      if (sheet === 'pass') onSend(null)
                      else {
                        commit(empty())
                        setView(blankView)
                      }
                    }}
                  >
                    {sheet === 'pass' ? 'パスする' : '消去する'}
                  </button>
                </div>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  )
}
