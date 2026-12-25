// 分野のイラストは同じ輪郭とハイライトで描く。
function Face() {
  return (
    <g strokeWidth="2.6" stroke="#653e36" fill="#653e36">
      <circle cx="32" cy="51" r="1.4" />
      <circle cx="48" cy="51" r="1.4" />
      <path d="M37 54q3 4 6 0" fill="none" />
      <path d="M26 55h3m22 0h3" stroke="#f58e92" strokeWidth="4" />
    </g>
  )
}

export function Flask() {
  return (
    <svg
      className="miniArt"
      viewBox="0 0 80 80"
      aria-hidden="true"
      stroke="#603c31"
      strokeWidth="4"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M30 18h20v16l16 26q5 11-8 11H22Q9 71 14 60l16-26Z" fill="#edffff" />
      <path d="M30 40Q38 44 50 40l13 22q2 5-5 5H22q-7 0-5-5Z" fill="#43dfc5" stroke="none" />
      <rect x="26" y="13" width="28" height="9" rx="4" fill="#a2f6f1" />
      <path d="m23 57 5-8" stroke="white" />
      <circle cx="38" cy="5" r="3" strokeWidth="2" fill="#fed656" />
      <circle cx="56" cy="7" r="4" strokeWidth="2" fill="#ff8dac" />
      <Face />
    </svg>
  )
}

export function FieldArt({ kind }: { kind: number }) {
  if (kind === 1) return <Flask />
  return (
    <svg
      className="miniArt"
      aria-hidden="true"
      viewBox="0 0 80 80"
      stroke="#603c31"
      strokeWidth="4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {kind === 0 && (
        <>
          <path d="M16 19 64 60M15 61 61 14" strokeWidth="9" />
          <path d="M16 19 64 60M15 61 61 14" strokeWidth="3" stroke="white" />
          {[
            [16, 19],
            [64, 60],
            [15, 61],
            [61, 14],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="10" fill="#fffdf2" />
          ))}
          <circle cx="40" cy="40" r="21" fill="#61c8ff" />
          <path d="M27 34q3-6 10-7" stroke="white" strokeWidth="5" fill="none" />
          <g transform="translate(0 -9)">
            <Face />
          </g>
        </>
      )}
      {kind === 2 && (
        <>
          <path
            d="M40 6 69 23V57L40 74 11 57V23Z M40 22 25 31V49L40 58 55 49V31Z"
            fillRule="evenodd"
            fill="#c8a0ff"
          />
          <path d="M18 33v-6l13-8" fill="none" stroke="white" strokeWidth="4" />
          <path d="M63 7q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10Z" fill="#ffe457" strokeWidth="3" />
        </>
      )}
      {kind === 3 && (
        <>
          <path
            d="M33 13Q40 1 47 13l7 14 15 2Q82 32 72 42L60 53l2 15Q63 78 52 72L40 65 25 73Q16 77 17 66l3-14L8 41Q-1 31 12 29l15-2Z"
            fill="#ffcf42"
          />
          <path d="m34 30 6-12" stroke="white" strokeWidth="5" />
          <g transform="translate(0 -8)">
            <Face />
          </g>
        </>
      )}
    </svg>
  )
}
