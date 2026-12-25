const paths: Record<string, string> = {
  home: 'M3 10 12 3 21 10V21H15V14H9V21H3Z',
  trophy: 'M7 3H17V9A5 5 0 0 1 7 9Z M7 5H3Q3 12 8 12M17 5H21Q21 12 16 12M12 14V20M8 21H16',
  chart: 'M4 20V12H7V20ZM11 20V4H14V20ZM18 20V9H21V20Z',
  settings: 'M4 6H20M4 12H20M4 18H20M8 4V8M15 10V14M10 16V20',
  play: 'M6 4L20 12L6 20Z',
  right: 'M9 6L15 12L9 18',
  left: 'M15 6L9 12L15 18',
  back: 'M20 12H4M11 5L4 12L11 19',
  next: 'M4 12H20M13 5L20 12L13 19',
  close: 'M6 6L18 18M6 18L18 6',
  add: 'M12 5V19M5 12H19',
  minus: 'M5 12H19',
  check: 'M4 12L10 18L20 6',
  undo: 'M3 11L9 5M3 11L9 17M3 11H15Q21 11 21 19',
  redo: 'M21 11L15 5M21 11L15 17M21 11H9Q3 11 3 19',
  trash: 'M3 6H21M9 6V3H15V6M6 6L7 21H17L18 6M10 10V17M14 10V17',
  move: 'M12 2V22M2 12H22M8 6L12 2L16 6M8 18L12 22L16 18M6 8L2 12L6 16M18 8L22 12L18 16',
  erase: 'M8 20L3 15Q2 14 3 13L13 3Q14 2 15 3L21 9Q22 10 21 11L12 20ZM7 9L15 17M8 20H22',
  benzene: 'M12 2L21 7V17L12 22L3 17V7Z M17 12A5 5 0 1 1 7 12A5 5 0 1 1 17 12Z',
  hex: 'M12 2L21 7V17L12 22L3 17V7Z',
  fit: 'M3 9V3H9M15 3H21V9M21 15V21H15M9 21H3V15',
  timer: 'M9 2H15M12 5A8 8 0 1 0 12.01 5M12 9V14L15 15M18 7L20 5',
  help: 'M12 2A10 10 0 1 0 12.01 2M9 9A3 3 0 1 1 13 12Q12 12.5 12 14M12 17V17.2',
  repeat: 'M3 10A9 9 0 1 1 5 18M3 4V10H9',
  bolt: 'M14 2L4 14H11L10 22L20 9H13Z',
  book: 'M12 6Q7 3 2 5V19Q7 17 12 20Q17 17 22 19V5Q17 3 12 6V20',
  person: 'M12 3A4 4 0 1 0 12.01 3M4 21A8 7 0 0 1 20 21',
  star: 'M12 2L15 9L22 10L17 15L18 22L12 18L6 22L7 15L2 10L9 9Z',
}
export function I({ n, size = 20 }: { n: string; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={n === 'play' || n === 'bolt' ? 'currentColor' : 'none'}
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={paths[n]} />
    </svg>
  )
}
