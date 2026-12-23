import React, { useMemo } from 'react'
import { Chessboard } from 'react-chessboard'
import type { PositionDataType } from 'react-chessboard'
import { findKing, isKingInCheck } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import { makePieceSet, pieceKey } from './pieces'
import { alpha, contrastOn, type Theme } from './theme'

const FILES = 'abcdefgh'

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
      if (p) position[posToSquare({ r, c })] = { pieceType: pieceKey(p) }
    }
  return position
}

export interface BoardBadge {
  pos: Pos
  text: string
}

/** Счётчики на фигурах: фитиль крипера, срок башни, «стоп» гаишника. */
export function boardBadges(game: GameState): BoardBadge[] {
  const frozen = new Map<string, number>()
  for (const e of game.effects) if (e.kind === 'frozen') frozen.set(e.pieceId, e.turnsLeft)
  const list: BoardBadge[] = []
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = game.board[r][c]
      if (!p) continue
      if (p.type === 'creeper') list.push({ pos: { r, c }, text: String(p.fuse ?? 0) })
      else if (p.type === 'tower') list.push({ pos: { r, c }, text: String(p.towerTurns ?? 0) })
      const f = frozen.get(p.id)
      if (f) list.push({ pos: { r, c }, text: `стоп ${f}` })
    }
  return list
}

export interface BoardProps {
  game: GameState
  orientation: 'w' | 'b'
  selected: Pos | null
  moveSquares: Pos[]
  targetSquares: Pos[]
  lastMove: { from: Pos; to: Pos } | null
  onSquare: (p: Pos) => void
  theme: Theme
}

export function Board({
  game, orientation, selected, moveSquares, targetSquares, lastMove, onSquare, theme,
}: BoardProps) {
  const position = useMemo(() => boardToPosition(game), [game.board])
  const pieces = useMemo(() => makePieceSet(theme), [theme])

  const squareStyles = useMemo(() => {
    const bg: Record<string, string[]> = {}
    const sh: Record<string, string[]> = {}
    const add = (rec: Record<string, string[]>, p: Pos, v: string) => {
      const sq = posToSquare(p)
      rec[sq] = [...(rec[sq] ?? []), v]
    }
    const tint = (a: number) => `linear-gradient(${alpha(theme.accent, a)}, ${alpha(theme.accent, a)})`

    // Зона башни — штриховка
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = game.board[r][c]
        if (p?.type !== 'tower' || (p.towerTurns ?? 0) <= 0) continue
        for (let dr = -1; dr <= 1; dr++)
          for (let dc = -1; dc <= 1; dc++) {
            const rr = r + dr, cc = c + dc
            if (rr < 0 || rr > 7 || cc < 0 || cc > 7) continue
            add(bg, { r: rr, c: cc },
              `repeating-linear-gradient(45deg, ${alpha(theme.accent, 0.14)} 0 2px, transparent 2px 9px)`)
          }
      }
    if (lastMove) {
      add(bg, lastMove.from, tint(0.12))
      add(bg, lastMove.to, tint(0.18))
    }
    for (const p of moveSquares) {
      if (game.board[p.r][p.c]) {
        add(sh, p, `inset 0 0 0 4px ${alpha(theme.accent, 0.85)}`)
      } else {
        add(bg, p, `radial-gradient(circle at 50% 50%, ${alpha(theme.accent, 0.7)} 0 13%, transparent 14%)`)
      }
    }
    for (const p of targetSquares) {
      add(bg, p, tint(0.22))
      add(sh, p, `inset 0 0 0 2px ${alpha(theme.accent, 0.9)}`)
    }
    if (selected) add(sh, selected, `inset 0 0 0 4px ${theme.accent}`)
    const color = game.sides[game.turn]
    const king = findKing(game.board, color)
    if (king && isKingInCheck(game.board, color)) {
      add(bg, king, `repeating-linear-gradient(-45deg, ${alpha(theme.accent, 0.45)} 0 3px, transparent 3px 7px)`)
      add(sh, king, `inset 0 0 0 4px ${theme.accent}`)
    }

    const styles: Record<string, React.CSSProperties> = {}
    for (const sq of new Set([...Object.keys(bg), ...Object.keys(sh)])) {
      styles[sq] = {
        ...(bg[sq] ? { backgroundImage: bg[sq].join(', ') } : {}),
        ...(sh[sq] ? { boxShadow: sh[sq].join(', ') } : {}),
      }
    }
    return styles
  }, [game, selected, moveSquares, targetSquares, lastMove, theme])

  const badges = boardBadges(game)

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
            animationDurationInMs: 120,
            boardStyle: { width: '100%', borderRadius: 0, overflow: 'hidden' },
            darkSquareStyle: { backgroundColor: theme.boardDark },
            lightSquareStyle: { backgroundColor: theme.boardLight },
            darkSquareNotationStyle: {
              color: alpha(contrastOn(theme.boardDark), 0.6), fontSize: '10px', fontWeight: 600,
            },
            lightSquareNotationStyle: {
              color: alpha(contrastOn(theme.boardLight), 0.6), fontSize: '10px', fontWeight: 600,
            },
          }}
        />
        {badges.length > 0 && (
          <div className="badge-layer" aria-hidden="true">
            {badges.map((b, i) => {
              const col = orientation === 'w' ? b.pos.c : 7 - b.pos.c
              const row = orientation === 'w' ? b.pos.r : 7 - b.pos.r
              return (
                <div
                  key={`${b.pos.r}-${b.pos.c}-${i}`}
                  className="badge-cell"
                  style={{ left: `${col * 12.5}%`, top: `${row * 12.5}%` }}
                >
                  <span className="piece-badge">{b.text}</span>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
