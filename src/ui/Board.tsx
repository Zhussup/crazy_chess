import React, { useMemo } from 'react'
import { Chessboard, defaultPieces } from 'react-chessboard'
import type { PositionDataType } from 'react-chessboard'
import { findKing, isKingInCheck } from '../engine/board'
import type { GameState, PieceType, Pos } from '../engine/types'
import { extraPieces } from './pieces'

const FILES = 'abcdefgh'
const PIECE_CODE: Record<PieceType, string> = {
  p: 'P', n: 'N', b: 'B', r: 'R', q: 'Q', k: 'K',
  archer: 'AR', creeper: 'CR', tower: 'TW', soldier: 'SO', cube: 'CU',
}

const pieces = { ...defaultPieces, ...extraPieces }

export function posToSquare(p: Pos): string {
  return `${FILES[p.c]}${8 - p.r}`
}

export function squareToPos(square: string): Pos {
  return { r: 8 - Number(square[1]), c: FILES.indexOf(square[0]) }
}

export function boardToPosition(game: GameState): PositionDataType {
  const position: PositionDataType = {}
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = game.board[r][c]
      if (p) position[posToSquare({ r, c })] = { pieceType: `${p.color}${PIECE_CODE[p.type]}` }
    }
  return position
}

interface Props {
  game: GameState
  orientation: 'w' | 'b'
  selected: Pos | null
  moveSquares: Pos[]
  targetSquares: Pos[]
  lastMove: { from: Pos; to: Pos } | null
  onSquare: (p: Pos) => void
}export function Board({
  game, orientation, selected, moveSquares, targetSquares, lastMove, onSquare,
}: Props) {
  const position = useMemo(() => boardToPosition(game), [game.board])

  const squareStyles = useMemo(() => {
    const bg: Record<string, string[]> = {}
    const sh: Record<string, string[]> = {}
    const push = (rec: Record<string, string[]>, sq: string, value: string) => {
      rec[sq] = [...(rec[sq] ?? []), value]
    }
    const addBg = (sq: string, v: string) => push(bg, sq, v)
    const addShadow = (sq: string, v: string) => push(sh, sq, v)

    if (lastMove) {
      for (const p of [lastMove.from, lastMove.to]) {
        addBg(posToSquare(p), 'linear-gradient(rgba(255,205,110,.16), rgba(255,205,110,.16))')
      }
    }
    for (const p of moveSquares) {
      const occupied = !!game.board[p.r][p.c]
      if (occupied) {
        addShadow(posToSquare(p), 'inset 0 0 0 4px rgba(52,190,110,.9)')
        addBg(posToSquare(p), 'radial-gradient(circle at 50% 50%, rgba(52,190,110,.18), transparent 70%)')
      } else {
        addBg(
          posToSquare(p),
          'radial-gradient(circle at 50% 50%, rgba(30,120,66,.72) 0 17%, rgba(30,120,66,.32) 18% 24%, transparent 25%)',
        )
      }
    }
    for (const p of targetSquares) {
      addBg(posToSquare(p), 'linear-gradient(rgba(100,210,255,.28), rgba(100,210,255,.28))')
      addShadow(posToSquare(p), 'inset 0 0 0 2px rgba(120,220,255,.85)')
    }
    if (selected) {
      addShadow(posToSquare(selected), 'inset 0 0 0 3px rgba(255,205,100,.95)')
      addBg(posToSquare(selected), 'radial-gradient(circle at 50% 50%, rgba(255,205,100,.22), transparent 72%)')
    }
    const color = game.sides[game.turn]
    const king = findKing(game.board, color)
    if (king && isKingInCheck(game.board, color)) {
      addBg(posToSquare(king), 'radial-gradient(circle at 50% 50%, rgba(255,60,60,.55), rgba(255,60,60,.15) 60%, transparent 75%)')
      addShadow(posToSquare(king), 'inset 0 0 0 3px rgba(255,70,70,.9)')
    }
    // Зона башни
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = game.board[r][c]
        if (p?.type !== 'tower' || (p.towerTurns ?? 0) <= 0) continue
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr, cc = c + dc
            if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue
            if (game.board[rr][cc]?.type === 'tower') continue
            addBg(posToSquare({ r: rr, c: cc }), 'linear-gradient(rgba(120,255,190,.09), rgba(120,255,190,.09))')
          }
      }

    const styles: Record<string, React.CSSProperties> = {}
    const keys = new Set([...Object.keys(bg), ...Object.keys(sh)])
    for (const sq of keys) {
      styles[sq] = {
        ...(bg[sq] ? { backgroundImage: bg[sq].join(', ') } : {}),
        ...(sh[sq] ? { boxShadow: sh[sq].join(', ') } : {}),
      }
    }
    return styles
  }, [game, selected, moveSquares, targetSquares, lastMove])

  const badges: {
    key: string
    left: number
    top: number
    kind: 'fuse' | 'tower'
    value: number
  }[] = []
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = game.board[r][c]
      if (!p) continue
      const displayCol = orientation === 'w' ? c : 7 - c
      const displayRow = orientation === 'w' ? r : 7 - r
      if (p.type === 'creeper') {
        badges.push({
          key: `c${r}-${c}`, left: displayCol * 12.5, top: displayRow * 12.5,
          kind: 'fuse', value: p.fuse ?? 0,
        })
      } else if (p.type === 'tower') {
        badges.push({
          key: `t${r}-${c}`, left: displayCol * 12.5, top: displayRow * 12.5,
          kind: 'tower', value: p.towerTurns ?? 0,
        })
      }
    }

  return (
    <div className="board-root">
      <div className="board-stack">
        <Chessboard
          options={{
            id: 'crazy-chess',
            position,
            boardOrientation: orientation === 'w' ? 'white' : 'black',
            pieces,
            squareStyles,
            onSquareClick: ({ square }) => {
              if (square) onSquare(squareToPos(square))
            },
            allowDragging: false,
            allowDrawingArrows: false,
            showNotation: true,
            animationDurationInMs: 140,
            boardStyle: { width: '100%', borderRadius: '14px', overflow: 'hidden' },
            darkSquareStyle: { backgroundColor: '#a3744a' },
            lightSquareStyle: { backgroundColor: '#e9d6b2' },
            darkSquareNotationStyle: {
              color: 'rgba(255,240,214,.55)', fontSize: '11px', fontWeight: 600,
            },
            lightSquareNotationStyle: {
              color: 'rgba(72,44,20,.55)', fontSize: '11px', fontWeight: 600,
            },
            squareStyle: { transition: 'box-shadow .12s ease' },
          }}
        />
        {badges.length > 0 && (
          <div className="badge-layer" aria-hidden="true">
            {badges.map((b) => (
              <div
                key={b.key}
                className="badge-cell"
                style={{ left: `${b.left}%`, top: `${b.top}%` }}
              >
                <span className={`piece-badge ${b.kind === 'fuse' ? 'fuse' : 'tower'}`}>
                  {b.value}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
