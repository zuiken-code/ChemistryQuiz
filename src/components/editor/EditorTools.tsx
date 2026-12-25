import { label, tiles } from '../../bank'
import { I } from '../Icon'
import { groupTools } from './groups'

export type Palette = 'atoms' | 'groups' | null

type Props = {
  tile: string
  tool: string
  bond: number
  extra: Palette
  setTile: (tile: string) => void
  setTool: (tool: string) => void
  setBond: (order: number) => void
  more: (open: Palette) => void
}

const common = ['C', 'CH', 'CH2', 'CH3', 'O', 'OH']
const quickGroups = ['carboxyl', 'nitro', 'sulfo']

export function EditorTools({ tile, tool, bond, extra, setTile, setTool, setBond, more }: Props) {
  function atom(t: string) {
    return (
      <button
        key={t}
        className={tile === t && ['pen', 'hex'].includes(tool) ? 'sel' : ''}
        onClick={() => {
          setTile(t)
          setTool('pen')
          more(null)
        }}
      >
        {label(t)}
      </button>
    )
  }

  function groupButton(id: string) {
    const group = groupTools[id]
    return (
      <button
        key={id}
        title={group.name}
        aria-label={group.name + '（' + group.text + '）'}
        aria-pressed={tool === id}
        className={tool === id ? 'group-tool sel' : 'group-tool'}
        onClick={() => {
          setTool(tool === id ? 'pen' : id)
          more(null)
        }}
      >
        {group.text}
      </button>
    )
  }

  const visible = common.includes(tile) ? common : [...common, tile]
  return (
    <div className="tools">
      <div className="atoms">
        {visible.map(atom)}
        <button
          aria-label="その他の原子"
          aria-expanded={extra === 'atoms'}
          onClick={() => more(extra === 'atoms' ? null : 'atoms')}
        >
          •••
        </button>
      </div>
      {extra === 'atoms' && (
        <div className="extra">{tiles.filter((t) => !common.includes(t)).map(atom)}</div>
      )}
      {extra === 'groups' && (
        <div className="extra group-extra">
          {Object.keys(groupTools)
            .filter((id) => !quickGroups.includes(id))
            .map(groupButton)}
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
              more(null)
            }}
          >
            <I n={id} size={id === 'benzene' ? 25 : 21} />
          </button>
        ))}
      </div>
      <div className="groups">
        {quickGroups.map(groupButton)}
        <button
          className="group-tool"
          aria-expanded={extra === 'groups'}
          onClick={() => more(extra === 'groups' ? null : 'groups')}
        >
          ほかの官能基
        </button>
      </div>
    </div>
  )
}
