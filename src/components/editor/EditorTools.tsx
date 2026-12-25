import { label, tiles } from '../../bank'
import { I } from '../Icon'

type Props = {
  tile: string
  tool: string
  bond: number
  extra: boolean
  setTile: (tile: string) => void
  setTool: (tool: string) => void
  setBond: (order: number) => void
  more: (open: boolean) => void
}

const common = ['C', 'CH', 'CH2', 'CH3', 'O', 'OH']

export function EditorTools({ tile, tool, bond, extra, setTile, setTool, setBond, more }: Props) {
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

  const visible = common.includes(tile) ? common : [...common, tile]
  return (
    <div className="tools">
      <div className="atoms">
        {visible.map(atom)}
        <button aria-label="その他の原子" onClick={() => more(!extra)}>
          •••
        </button>
      </div>
      {extra && <div className="extra">{tiles.filter((t) => !common.includes(t)).map(atom)}</div>}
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
        <button
          title="カルボキシ基"
          aria-label="カルボキシ基（COOH）"
          aria-pressed={tool === 'carboxyl'}
          className={tool === 'carboxyl' ? 'group-tool sel' : 'group-tool'}
          onClick={() => {
            setTool(tool === 'carboxyl' ? 'pen' : 'carboxyl')
            more(false)
          }}
        >
          COOH
        </button>
        {[
          ['benzene', 'ベンゼン環'],
          ['hex', '六角形'],
          ['move', '移動'],
          ['erase', '消しゴム'],
        ].map(([id, title]) => (
          <button
            key={id}
            title={title}
            aria-label={title}
            aria-pressed={tool === id}
            className={tool === id ? 'sel' : ''}
            onClick={() => {
              setTool(tool === id ? 'pen' : id)
              more(false)
            }}
          >
            <I n={id} size={id === 'benzene' ? 25 : 21} />
          </button>
        ))}
      </div>
    </div>
  )
}
