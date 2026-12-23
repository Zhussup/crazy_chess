import React from 'react'
import type { CardId } from '../engine/types'

// Монохромные эмблемы карт: рисуются currentColor, «бумага» — цвет фона темы.
// Так арт перекрашивается вместе с темой.

const F = 'currentColor'

function Pixel({ cells, size = 10, x0 = 0, y0 = 0 }: { cells: string[]; size?: number; x0?: number; y0?: number }) {
  return (
    <g fill={F} stroke="none">
      {cells.flatMap((row, r) =>
        row.split('').map((ch, c) =>
          ch === '#' ? <rect key={`${r}-${c}`} x={x0 + c * size} y={y0 + r * size} width={size} height={size} /> : null,
        ),
      )}
    </g>
  )
}

const EMBLEMS: Record<CardId, () => React.ReactNode> = {
  bomb: () => (
    <>
      <circle cx="46" cy="58" r="24" fill={F} />
      <path d="M58 38 L68 28" />
      <path d="M74 18 v8 M70 22 h8 M80 14 l-4 4 M80 30 l-4 -4" strokeWidth="3" />
    </>
  ),
  elPrimo: () => (
    <>
      <path d="M24 30 L50 18 L76 30 L72 70 L50 84 L28 70 Z" />
      <path d="M34 42 L46 46 L44 54 L32 50 Z" fill={F} />
      <path d="M66 42 L54 46 L56 54 L68 50 Z" fill={F} />
      <path d="M40 68 H60" />
      <path d="M50 18 V32" strokeWidth="3" />
    </>
  ),
  dinosaur: () => (
    <path
      d="M14 70 L30 62 L36 44 L52 36 L66 36 L74 26 L88 26 L88 38 L78 40 L74 48 L66 50 L64 66 L56 82 M44 64 L40 82 M64 50 L72 56"
      strokeLinejoin="miter"
    />
  ),
  billiard: () => (
    <>
      <circle cx="50" cy="50" r="30" fill={F} />
      <circle cx="50" cy="50" r="13" className="paper" stroke="none" />
      <text x="50" y="56" textAnchor="middle" fontSize="17" fontWeight="800" fill={F} stroke="none" fontFamily="inherit">8</text>
    </>
  ),
  archer: () => (
    <>
      <path d="M34 16 Q74 50 34 84" />
      <path d="M34 16 V84" strokeWidth="1.5" />
      <path d="M22 50 H86 M86 50 l-10 -7 M86 50 l-10 7" />
    </>
  ),
  bow: () => (
    <>
      <circle cx="58" cy="50" r="28" />
      <circle cx="58" cy="50" r="16" />
      <circle cx="58" cy="50" r="5" fill={F} />
      <path d="M12 88 L58 50" />
      <path d="M12 88 l4 -12 M12 88 l12 -4" />
    </>
  ),
  tower: () => (
    <>
      <path d="M28 86 V34 H36 V22 H46 V34 H54 V22 H64 V34 H72 V86 Z" />
      <path d="M44 86 V66 H56 V86" fill={F} />
      <path d="M28 46 H72" />
    </>
  ),
  creeper: () => (
    <>
      <rect x="20" y="20" width="60" height="60" />
      <Pixel x0={26} y0={30} size={8} cells={['##..##', '##..##', '..##..', '.####.', '.#..#.']} />
    </>
  ),
  soldier: () => (
    <>
      <path d="M50 14 L78 24 V48 C78 66 66 78 50 88 C34 78 22 66 22 48 V24 Z" />
      <path d="M50 28 V72 M34 46 H66" strokeWidth="6" />
    </>
  ),
  heat: () => (
    <>
      <circle cx="50" cy="50" r="16" fill={F} />
      {Array.from({ length: 12 }).map((_, i) => {
        const a = (i * Math.PI) / 6
        return (
          <line
            key={i}
            x1={50 + Math.cos(a) * 24} y1={50 + Math.sin(a) * 24}
            x2={50 + Math.cos(a) * 34} y2={50 + Math.sin(a) * 34}
          />
        )
      })}
    </>
  ),
  tornado: () => (
    <path d="M14 22 H86 M22 36 H78 M32 50 H70 M40 64 H62 M46 78 H56" strokeWidth="6" />
  ),
  portal: () => (
    <>
      <ellipse cx="50" cy="50" rx="30" ry="38" />
      <ellipse cx="50" cy="50" rx="19" ry="25" />
      <ellipse cx="50" cy="50" rx="8" ry="11" fill={F} />
    </>
  ),
  tripleMove: () => (
    <path d="M14 26 L36 50 L14 74 M38 26 L60 50 L38 74 M62 26 L84 50 L62 74" strokeWidth="6" />
  ),
  block: () => (
    <>
      <circle cx="50" cy="50" r="32" strokeWidth="6" />
      <path d="M28 72 L72 28" strokeWidth="6" />
    </>
  ),
  reverse: () => (
    <>
      <path d="M22 40 H72 M72 40 l-12 -12 M72 40 l-12 12" strokeWidth="5" />
      <path d="M78 64 H28 M28 64 l12 -12 M28 64 l12 12" strokeWidth="5" />
    </>
  ),
  rewind: () => (
    <>
      <path d="M50 26 L18 50 L50 74 Z" fill={F} />
      <path d="M82 26 L50 50 L82 74 Z" fill={F} />
    </>
  ),
  resurrection: () => (
    <>
      <path d="M50 30 V88 M32 48 H68" strokeWidth="6" />
      <circle cx="50" cy="22" r="8" />
      <path d="M20 16 l6 6 M80 16 l-6 6 M14 34 h8 M86 34 h-8" strokeWidth="3" />
    </>
  ),
  villager: () => (
    <>
      <path d="M50 14 V86 M30 86 H70 M18 30 H82" />
      <path d="M18 30 L8 58 H28 Z M82 30 L72 58 H92 Z" />
    </>
  ),
  cube: () => (
    <>
      <rect x="18" y="18" width="64" height="64" />
      <rect x="30" y="30" width="40" height="40" />
      <rect x="36" y="38" width="9" height="9" fill={F} />
      <rect x="55" y="38" width="9" height="9" fill={F} />
      <rect x="36" y="55" width="28" height="6" fill={F} />
    </>
  ),
  minecraft: () => (
    <Pixel x0={15} y0={20} size={10} cells={['.##.##.', '#######', '#######', '.#####.', '..###..', '...#...']} />
  ),
  tictactoe: () => (
    <>
      <path d="M38 14 V86 M62 14 V86 M14 38 H86 M14 62 H86" />
      <path d="M18 18 L34 34 M34 18 L18 34" strokeWidth="5" />
      <circle cx="50" cy="50" r="8" strokeWidth="5" />
      <path d="M66 66 L82 82 M82 66 L66 82" strokeWidth="5" />
    </>
  ),
  hogRider: () => (
    <>
      <rect x="20" y="20" width="44" height="22" fill={F} />
      <path d="M42 42 L80 86" strokeWidth="7" />
      <path d="M14 70 H30 M10 80 H24" strokeWidth="3" />
    </>
  ),
  tommy: () => (
    <>
      <path d="M50 88 C52 66 52 50 48 34" strokeWidth="5" />
      <path d="M48 34 C38 24 24 24 14 32 M48 34 C40 18 26 12 18 14 M48 34 C58 20 72 16 84 22 M48 34 C62 28 78 30 88 40 M48 34 C50 22 58 12 64 10" />
      <path d="M20 88 H80" />
      <circle cx="80" cy="64" r="8" />
    </>
  ),
  verstappen: () => (
    <>
      <path d="M22 12 V90" strokeWidth="5" />
      <rect x="24" y="14" width="56" height="40" />
      <g fill={F} stroke="none">
        {[0, 1, 2, 3].map((r) =>
          [0, 1, 2, 3, 4, 5, 6].map((c) =>
            (r + c) % 2 === 0 ? <rect key={`${r}-${c}`} x={24 + c * 8} y={14 + r * 10} width="8" height="10" /> : null,
          ),
        )}
      </g>
      <text x="60" y="82" textAnchor="middle" fontSize="26" fontWeight="900" fill={F} stroke="none" fontFamily="inherit">1</text>
    </>
  ),
  nfsCar: () => (
    <>
      <path d="M8 64 V54 L24 50 L36 36 H66 L78 50 L92 52 V64 Z" />
      <path d="M40 40 H62 L70 50 H34 Z" fill={F} />
      <circle cx="28" cy="66" r="9" className="paper" />
      <circle cx="72" cy="66" r="9" className="paper" />
      <path d="M2 44 H14 M0 54 H8" strokeWidth="3" />
    </>
  ),
  gai: () => (
    <>
      <g transform="rotate(-35 50 50)">
        <rect x="14" y="44" width="72" height="12" />
        {[0, 1, 2, 3, 4, 5].map((i) =>
          i % 2 === 0 ? <rect key={i} x={14 + i * 12} y="44" width="12" height="12" fill={F} stroke="none" /> : null,
        )}
      </g>
      <path d="M70 76 h16 M70 84 h10" strokeWidth="3" />
    </>
  ),
}

export function CardArt({ cardId }: { cardId: CardId }) {
  const draw = EMBLEMS[cardId]
  return (
    <svg viewBox="0 0 100 100" className="card-art-svg" aria-hidden="true">
      <g fill="none" stroke={F} strokeWidth="4" strokeLinecap="square" strokeLinejoin="miter">
        {draw ? draw() : null}
      </g>
    </svg>
  )
}

export const CARD_ART_IDS = Object.keys(EMBLEMS) as CardId[]
