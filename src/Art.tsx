import { useId } from 'react'
// Ball-and-stick illustrations, projected in screen space. The last column
// selects the material, with the backmost atoms drawn first.
type Ball = [number, number, number, number]
type Model = [Ball[], number[][]]
const models: Model[] = [
  [
    [
      [29, 14, 9, 1],
      [79, 19, 9, 1],
      [60, 62, 11, 1],
      [17, 59, 10, 1],
      [46, 36, 20, 0],
    ],
    [
      [0, 4],
      [1, 4],
      [2, 4],
      [3, 4],
    ],
  ],
  [
    [
      [15, 21, 9, 1],
      [88, 11, 8, 1],
      [61, 64, 9, 1],
      [30, 43, 16, 0],
      [68, 28, 16, 0],
      [13, 63, 8, 1],
      [91, 52, 10, 1],
    ],
    [
      [0, 3],
      [1, 4],
      [2, 4],
      [3, 4],
      [3, 5],
      [4, 6],
    ],
  ],
  [
    [
      [13, 42, 10, 0],
      [30, 15, 10, 0],
      [68, 11, 10, 0],
      [87, 35, 11, 0],
      [69, 62, 12, 0],
      [32, 65, 12, 0],
    ],
    [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 0],
    ],
  ],
  [
    [
      [50, 11, 10, 1],
      [16, 52, 14, 0],
      [84, 54, 14, 0],
      [50, 36, 15, 0],
      [8, 27, 7, 1],
      [92, 30, 7, 1],
      [33, 70, 7, 1],
      [70, 70, 7, 1],
    ],
    [
      [0, 3],
      [1, 3],
      [2, 3],
      [1, 4],
      [2, 5],
      [1, 6],
      [2, 7],
    ],
  ],
  [
    [
      [85, 149, 14, 1],
      [163, 52, 14, 1],
      [317, 32, 16, 1],
      [381, 194, 17, 1],
      [288, 276, 18, 1],
      [119, 236, 17, 1],
      [207, 100, 29, 0],
      [288, 84, 29, 0],
      [347, 135, 34, 2],
      [313, 199, 39, 0],
      [223, 216, 38, 2],
      [167, 165, 34, 0],
      [423, 109, 28, 3],
      [455, 51, 16, 1],
    ],
    [
      [0, 11],
      [1, 6],
      [2, 7],
      [3, 9],
      [4, 10],
      [5, 11],
      [6, 7],
      [7, 8],
      [8, 9],
      [9, 10],
      [10, 11],
      [11, 6],
      [8, 12],
      [12, 13],
    ],
  ],
]
const colors = [
  ['#e4fffe', '#51f8ef', '#08abc9', '#023f7b'],
  ['#fcfcff', '#dceaff', '#97afd1', '#354678'],
  ['#deecff', '#6da2ff', '#355aff', '#14227c'],
  ['#ffedef', '#ff9287', '#f24071', '#831442'],
  ['#f6e6ff', '#d8acff', '#9652fa', '#432080'],
  ['#fff7da', '#ffcf7e', '#ff883c', '#8b3330'],
  ['#dcffec', '#73f8ba', '#12c498', '#025566'],
]
export function Art({ kind = 4 }: { kind?: number }) {
  const id = useId().replace(/:/g, ''),
    [balls, edges] = models[kind],
    big = kind === 4
  const ref = (n: string) => 'url(#' + id + n + ')'
  return (
    <svg
      aria-hidden="true"
      className={big ? 'heroArt' : 'miniArt'}
      viewBox={big ? '0 0 510 310' : '0 0 102 81'}
    >
      <defs>
        {colors.map(([a, b, c, d], i) => (
          <radialGradient id={id + 'm' + i} key={i} cx="33%" cy="24%" r="79%">
            <stop stopColor={a} />
            <stop offset=".23" stopColor={b} />
            <stop offset=".57" stopColor={c} />
            <stop offset=".88" stopColor={d} />
            <stop offset="1" stopColor={b} />
          </radialGradient>
        ))}
        <linearGradient id={id + 'r'} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop stopColor="#7ea3d0" />
          <stop offset=".24" stopColor="white" />
          <stop offset=".43" stopColor="#bddafa" />
          <stop offset=".84" stopColor="#4a6da8" />
          <stop offset="1" stopColor="#aec8ec" />
        </linearGradient>
        <linearGradient id={id + 'g'} x2="0%" y2="100%">
          <stop stopColor="white" stopOpacity=".86" />
          <stop offset="1" stopColor="white" stopOpacity="0" />
        </linearGradient>
      </defs>
      {big && (
        <g fill="none" stroke="#65cfff">
          <ellipse
            cx="260"
            cy="158"
            rx="253"
            ry="77"
            transform="rotate(-20 260 158)"
            opacity=".4"
          />
          <ellipse
            cx="260"
            cy="158"
            rx="236"
            ry="102"
            transform="rotate(18 260 158)"
            opacity=".17"
            strokeDasharray="3 6"
          />
          {Array.from({ length: 49 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 147) % 510}
              cy={(i * i * 37) % 309}
              r={i % 5 === 0 ? 1.8 : 1}
              opacity={0.15 + (i % 6) * 0.11}
              fill="#befaff"
            />
          ))}
          {[
            [67, 66],
            [450, 216],
            [364, 54],
            [112, 185],
          ].map(([x, y]) => (
            <path
              key={x}
              transform={'translate(' + x + ' ' + y + ')'}
              d="M0 -7 Q0 0 6 0 Q0 0 0 7 Q0 0 -6 0 Q0 0 0 -7"
              fill="#fff"
            />
          ))}
        </g>
      )}
      {edges.map(([i, j], k) => {
        const [x, y] = balls[i],
          [a, b] = balls[j],
          w = big ? 14 : 6
        return (
          <rect
            key={k}
            transform={
              'translate(' +
              x +
              ' ' +
              y +
              ') rotate(' +
              (Math.atan2(b - y, a - x) * 180) / Math.PI +
              ')'
            }
            y={-w / 2}
            width={Math.hypot(a - x, b - y)}
            height={w}
            fill={ref('r')}
          />
        )
      })}
      {balls.map(([x, y, r, c], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ')'}>
          <circle r={r} fill={ref('m' + (c || [0, 4, 5, 6, 0][kind]))} />
          <ellipse
            cx={-r * 0.18}
            cy={-r * 0.48}
            rx={r * 0.55}
            ry={r * 0.37}
            fill={ref('g')}
            transform="rotate(-23)"
            opacity=".76"
          />
          <ellipse
            cx={-r * 0.38}
            cy={-r * 0.56}
            rx={r * 0.18}
            ry={r * 0.095}
            transform="rotate(-6)"
            fill="white"
            opacity=".83"
          />
        </g>
      ))}
    </svg>
  )
}
export function Logo() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" fill="none" aria-hidden="true">
      <path
        d="M5 12L18 5L31 12V25L18 32L5 25Z M5 12L18 20L31 12M18 20V32"
        stroke="#5ceada"
        strokeWidth="3"
        strokeLinejoin="round"
      />
      <circle cx="18" cy="5" r="4.5" fill="#f8fbff" />
      <circle cx="6" cy="25" r="4.5" fill="#6d8dff" />
      <circle cx="30" cy="25" r="4.5" fill="#51ebdb" />
    </svg>
  )
}
