import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { empty, type Graph, type Point } from '../../bank'
import { I } from '../Icon'
import { Dialog } from '../Dialogs'
import { DrawingHelp } from './DrawingHelp'
import { Diagram } from './Diagram'
import { EditorTools, type Palette } from './EditorTools'
import { distance, aromaticRings, withinRing } from './rings'
import { changed, fitView, hit, keepInView, visibleAtomAt, type View } from './drawing'
import { groupTools } from './groups'

const blankView: View = { x: 0, y: 0, z: 1 }
type Drag = { p: Point; i: number; j: number; v: View }
type Props = { onSend: (g: Graph | null) => void; busy: boolean }
export function Editor({ onSend, busy }: Props) {
  const [history, setHistory] = useState([empty()])
  const [pos, setPos] = useState(0)
  const g = history[pos]
  const [tile, setTile] = useState('CH3')
  const [tool, setTool] = useState('pen')
  const [bond, setBond] = useState(1)
  const [view, setView] = useState(blankView)
  const [extra, more] = useState<Palette>(null)
  const [preview, setPreview] = useState<Graph | null>(null)
  const [sheet, setSheet] = useState('')
  const group = Object.hasOwn(groupTools, tool) ? groupTools[tool] : undefined
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null),
    touches = useRef(new Map<number, Point>()),
    pinch = useRef(0)

  useEffect(() => {
    const canvas = svg.current
    if (!canvas) return
    let size = canvas.getBoundingClientRect()
    const observer = new ResizeObserver(() => {
      const next = canvas.getBoundingClientRect()
      if (next.width === size.width && next.height === size.height) return
      size = next
      setView((current) => keepInView(g, next, current))
    })
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [g])

  function showGraph(graph: Graph) {
    const canvas = svg.current?.getBoundingClientRect()
    if (canvas) setView((current) => keepInView(graph, canvas, current))
  }

  // ドラッグ中はプレビューだけ更新し、指を離した時点で履歴に追加する。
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
    if (next.atoms.length > g.atoms.length) showGraph(next)
  }

  function zoom(k: number) {
    setView((v) => ({ ...v, z: Math.max(Math.min(0.1, v.z), Math.min(2.8, v.z * k)) }))
  }

  function fit() {
    const canvas = svg.current?.getBoundingClientRect()
    if (canvas?.width && canvas.height) setView(fitView(g, canvas))
  }

  function redo() {
    const next = pos + 1
    setPos(next)
    showGraph(history[next])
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
      i = visibleAtomAt(g, p, 24)
    drag.current = { p, i, j: i < 0 ? hit(g, p) : -1, v: view }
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
    const movingRing = tool === 'move' && aromaticRings(g).some((ring) => withinRing(g, ring, d.p))
    if (
      !movingRing &&
      d.i < 0 &&
      d.j < 0 &&
      (tool === 'move' || tool === 'pen') &&
      distance(d.p, p) > 8
    ) {
      setView({ ...view, x: view.x + d.p.x - p.x, y: view.y + d.p.y - p.y })
      return
    }
    setPreview(changed(g, d, p, tool, tile, bond))
  }

  function end(e: PointerEvent) {
    touches.current.delete(e.pointerId)
    const d = drag.current
    if (d && e.type === 'pointerup' && d.v.x === view.x && d.v.y === view.y) {
      commit(changed(g, d, point(e), tool, tile, bond))
      if (tool === 'hex' || tool === 'benzene') {
        setTool('pen')
        setBond(1)
      }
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
  return (
    <div className="editor">
      <div className="board">
        <div className="boardTop">
          {btn('undo', '元に戻す', () => setPos(pos - 1), !pos)}
          <button
            aria-label="やり直す"
            title="やり直す"
            disabled={pos === history.length - 1}
            onClick={redo}
          >
            <I n="redo" size={18} />
          </button>
          {btn('trash', '全消去', () => setSheet('clear'), !g.atoms.length)}
          <span style={{ flex: 1 }} />
          {btn('minus', '縮小', () => zoom(0.8))}
          <button aria-label="全体を表示" title="全体を表示" onClick={fit}>
            <I n="fit" size={18} />
          </button>
          {btn('add', '拡大', () => zoom(1.25))}
          {btn('help', '描き方', () => setSheet('help'))}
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
            {{
              benzene: 'タップでベンゼン環を置く',
              hex: 'タップで六角形を配置',
              pen: 'タップして最初の原子を置く',
            }[tool] ?? (group ? 'タップで' + group.text + 'を置く' : '下のパレットから原子を選択')}
          </span>
        )}
        <small>
          {{
            pen: aromaticRings(g).length
              ? '環の頂点から外にドラッグして置換基を追加'
              : '原子からドラッグで結合 ・ 線をタップで次数変更',
            move: '原子や背景をドラッグして移動',
            erase: '原子または結合をタップして消去',
            benzene: 'タップで配置 ・ 原子からドラッグで接続 ・ 辺をタップで縮合',
            hex: '選択中の原子で六角形を配置 ・ 全辺は単結合',
          }[tool] ??
            (group?.closed
              ? '空白をタップで配置'
              : '空白をタップで配置 ・ 原子や頂点からドラッグで接続')}
        </small>
      </div>
      <EditorTools
        tile={tile}
        tool={tool}
        bond={bond}
        extra={extra}
        setTile={setTile}
        setTool={setTool}
        setBond={setBond}
        more={more}
      />
      <div className="actions">
        <button disabled={busy} onClick={() => setSheet('pass')}>
          パス
        </button>
        <button className="primary" disabled={!g.atoms.length || busy} onClick={() => onSend(g)}>
          {busy ? '採点中…' : '解答する'} <I n="check" />
        </button>
      </div>
      {sheet && (
        <Dialog onClose={() => setSheet('')}>
          {sheet === 'help' ? (
            <DrawingHelp onClose={() => setSheet('')} />
          ) : (
            <>
              <h2>{sheet === 'pass' ? 'パスして答えを見る？' : 'すべて消去する？'}</h2>
              {sheet === 'pass' && <p>この問題は不正解として記録します。</p>}
              <div className="actions">
                <button onClick={() => setSheet('')}>戻る</button>
                <button
                  className="primary"
                  onClick={() => {
                    setSheet('')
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
        </Dialog>
      )}
    </div>
  )
}
