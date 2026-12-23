import React from 'react'
import { defaultPieces } from 'react-chessboard'
import type { PieceRenderObject } from 'react-chessboard'
import type { Piece, PieceType } from '../engine/types'
import type { Theme } from './theme'

type Render = PieceRenderObject[string]

interface Ink {
  fill: string
  stroke: string
}

function Svg({ ink, children, style }: { ink: Ink; children: React.ReactNode; style?: React.CSSProperties }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 45 45" width="100%" height="100%" style={style}>
      <g fill={ink.fill} stroke={ink.stroke} strokeWidth={1.5} strokeLinejoin="miter" strokeLinecap="square">
        {children}
      </g>
    </svg>
  )
}

const Archer = ({ ink, style }: { ink: Ink; style?: React.CSSProperties }) => (
  <Svg ink={ink} style={style}>
    <circle cx="20" cy="11" r="4.5" />
    <path d="M12 38 L14 18 H26 L28 38 Z" />
    <path d="M32 10 Q40 22 32 34" fill="none" />
    <path d="M32 10 V34" fill="none" strokeWidth={0.8} />
    <path d="M18 22 H38 M38 22 l-4 -3 M38 22 l-4 3" fill="none" />
  </Svg>
)

const Creeper = ({ ink, style }: { ink: Ink; style?: React.CSSProperties }) => (
  <Svg ink={ink} style={style}>
    <rect x="9" y="9" width="27" height="27" />
    <g fill={ink.stroke} stroke="none">
      <rect x="14" y="15" width="6" height="6" />
      <rect x="25" y="15" width="6" height="6" />
      <path d="M18 24 h9 v9 h-3 v-3 h-3 v3 h-3 z" />
    </g>
  </Svg>
)

const Tower = ({ ink, style }: { ink: Ink; style?: React.CSSProperties }) => (
  <Svg ink={ink} style={style}>
    <path d="M12 38 V16 h4 v-5 h4 v5 h5 v-5 h4 v5 h4 V38 Z" />
    <path d="M19 38 v-8 h7 v8" fill={ink.stroke} stroke="none" />
    <path d="M15 22 H30" fill="none" />
  </Svg>
)

const Soldier = ({ ink, style }: { ink: Ink; style?: React.CSSProperties }) => (
  <Svg ink={ink} style={style}>
    <path d="M22.5 7 L34 11 V21 C34 29 29 34 22.5 38 C16 34 11 29 11 21 V11 Z" />
    <path d="M22.5 13 V31 M15 20 H30" fill="none" strokeWidth={2.4} />
  </Svg>
)

const Cube = ({ ink, style }: { ink: Ink; style?: React.CSSProperties }) => (
  <Svg ink={ink} style={style}>
    <rect x="10" y="10" width="25" height="25" />
    <rect x="15" y="15" width="15" height="15" fill="none" />
    <g fill={ink.stroke} stroke="none">
      <rect x="17" y="18" width="4" height="4" />
      <rect x="24" y="18" width="4" height="4" />
      <rect x="17" y="25" width="11" height="2.5" />
    </g>
  </Svg>
)

const Car = ({ ink, style }: { ink: Ink; style?: React.CSSProperties }) => (
  <Svg ink={ink} style={style}>
    <path d="M5 29 V24 L12 22 L17 15 H30 L35 22 L40 23 V29 Z" />
    <path d="M19 17 H28 L32 22 H15 Z" fill={ink.stroke} stroke="none" />
    <circle cx="13" cy="30" r="4" />
    <circle cx="32" cy="30" r="4" />
    <path d="M23 22 V29" fill="none" strokeWidth={0.8} />
  </Svg>
)

const EXTRA: Record<string, typeof Archer> = {
  AR: Archer, CR: Creeper, TW: Tower, SO: Soldier, CU: Cube, CA: Car,
}

export const PIECE_CODE: Record<PieceType, string> = {
  p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K',
  archer: 'AR', creeper: 'CR', tower: 'TW', soldier: 'SO', cube: 'CU', car: 'CA',
}

export function pieceKey(piece: Pick<Piece, 'color' | 'type'>): string {
  return `${piece.color}${PIECE_CODE[piece.type]}`
}

/** Набор фигур для react-chessboard под текущую тему. */
export function makePieceSet(theme: Theme): PieceRenderObject {
  const set: PieceRenderObject = {}
  for (const [key, render] of Object.entries(defaultPieces)) {
    const fill = key.startsWith('w') ? theme.pieceLight : theme.pieceDark
    set[key] = ((props) => render({ ...props, fill })) as Render
  }
  const inkW: Ink = { fill: theme.pieceLight, stroke: theme.pieceDark }
  const inkB: Ink = { fill: theme.pieceDark, stroke: theme.pieceLight }
  for (const [code, Comp] of Object.entries(EXTRA)) {
    set[`w${code}`] = ((props) => <Comp ink={inkW} style={props?.svgStyle} />) as Render
    set[`b${code}`] = ((props) => <Comp ink={inkB} style={props?.svgStyle} />) as Render
  }
  return set
}

/** Маленькая фигура для списков (потери, модалки). */
export function PieceIcon({
  piece, set, size = 22,
}: {
  piece: Pick<Piece, 'color' | 'type'>
  set: PieceRenderObject
  size?: number
}) {
  const render = set[pieceKey(piece)]
  return (
    <span className="piece-icon" style={{ width: size, height: size }}>
      {render ? render() : null}
    </span>
  )
}
