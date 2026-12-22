import React from 'react'
import type { PieceRenderObject } from 'react-chessboard'

interface Palette {
  fill: string
  stroke: string
}

const W: Palette = { fill: '#f4efe2', stroke: '#26221c' }
const B: Palette = { fill: '#1d1f26', stroke: '#d9d3c6' }

function Svg({
  children, fill, stroke, style,
}: {
  children: React.ReactNode
  fill: string
  stroke: string
  style?: React.CSSProperties
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 45 45"
      width="100%"
      height="100%"
      style={style}
    >
      <g
        fill={fill}
        stroke={stroke}
        strokeWidth={1.4}
        strokeLinejoin="round"
        strokeLinecap="round"
      >
        {children}
      </g>
    </svg>
  )
}

function Archer({ c, style }: { c: Palette; style?: React.CSSProperties }) {
  return (
    <Svg {...c} style={style}>
      <circle cx="22.5" cy="11.5" r="4.6" />
      <path d="M14 19.5 Q22.5 15 31 19.5 L32.5 34 Q22.5 39 12.5 34 Z" />
      <path d="M33 13 Q39.5 22 33 31" fill="none" strokeWidth={2.2} />
      <line x1="33" y1="13" x2="33" y2="31" strokeWidth={1} />
      <path d="M19 22 L36 22" strokeWidth={1.4} fill="none" />
      <path d="M36 22 l-4 -2.4 M36 22 l-4 2.4" fill="none" strokeWidth={1.4} />
      <path d="M14 34 h9 v4 h-9 z" opacity={0.35} stroke="none" />
    </Svg>
  )
}

function Creeper({ c, style }: { c: Palette; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 45 45" width="100%" height="100%" style={style}>
      <g stroke={c.stroke} strokeWidth={1.4}>
        <rect x="9" y="9" width="27" height="27" rx="2.5" fill="#5cb544" />
        <rect x="14" y="15" width="6.5" height="6.5" fill={c.stroke} stroke="none" />
        <rect x="24.5" y="15" width="6.5" height="6.5" fill={c.stroke} stroke="none" />
        <path
          d="M17.5 24.5 h10 v3.5 h-3.5 v4 h-3 v-4 h-3.5 z"
          fill={c.stroke}
          stroke="none"
        />
      </g>
    </svg>
  )
}

function Tower({ c, style }: { c: Palette; style?: React.CSSProperties }) {
  return (
    <Svg {...c} style={style}>
      <path d="M13 36 V18 h3.5 v-5 h4 v5 h3 v-5 h4 v5 h3 v-5 h4 v5 h3 v-5 h4 v5 H32 v18 Z" />
      <path d="M19.5 36 v-6.5 a3 3 0 0 1 6 0 V36" fill={c.stroke} stroke="none" opacity={0.85} />
      <path d="M22.5 21.5 l4 1.4 v3.6 c0 2.4-1.8 3.8-4 4.8 -2.2-1-4-2.4-4-4.8 v-3.6 z" fill="none" strokeWidth={1.2} />
    </Svg>
  )
}

function Soldier({ c, style }: { c: Palette; style?: React.CSSProperties }) {
  return (
    <Svg {...c} style={style}>
      <path d="M22.5 6.5 c-5.5 0-8.5 3.2-8.5 7.2 v7.3 c0 7 3.8 12 8.5 15.5 4.7-3.5 8.5-8.5 8.5-15.5 v-7.3 c0-4-3-7.2-8.5-7.2z" />
      <path d="M22.5 13 v14 M16 19.5 h13" strokeWidth={2.2} fill="none" />
      <circle cx="22.5" cy="20" r="2.4" fill={c.stroke} stroke="none" />
    </Svg>
  )
}

function Cube({ c, style }: { c: Palette; style?: React.CSSProperties }) {
  return (
    <Svg {...c} style={style}>
      <path d="M22.5 7 L36 15 V31 L22.5 39 L9 31 V15 Z" />
      <path d="M9 15 L22.5 23 L36 15 M22.5 23 V39" fill="none" strokeWidth={1.3} />
      <rect x="16.5" y="24.5" width="4" height="4" fill={c.stroke} stroke="none" />
      <rect x="24.5" y="24.5" width="4" height="4" fill={c.stroke} stroke="none" />
    </Svg>
  )
}

type Render = (props?: { fill?: string; square?: string; svgStyle?: React.CSSProperties }) => React.JSX.Element

const wrap = (F: typeof Archer, c: Palette): Render => (props) => (
  <F c={c} style={props?.svgStyle} />
)

export const extraPieces: PieceRenderObject = {
  wAR: wrap(Archer, W),
  bAR: wrap(Archer, B),
  wCR: wrap(Creeper, W),
  bCR: wrap(Creeper, B),
  wTW: wrap(Tower, W),
  bTW: wrap(Tower, B),
  wSO: wrap(Soldier, W),
  bSO: wrap(Soldier, B),
  wCU: wrap(Cube, W),
  bCU: wrap(Cube, B),
}
