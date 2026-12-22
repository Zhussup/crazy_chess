import { emptyCells } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { bothKingsSafe, ownColor, ownHalfOf, samePos } from './helpers'

const resurrection: CardDef = {
  id: 'resurrection',
  name: 'Воскрешение',
  icon: '✨',
  text: 'Возвращает одну свою павшую фигуру (включая ферзя) на пустую клетку своей половины. Нельзя ставить шах ни одному королю.',
  timing: 'insteadOfMove',
  steps: ['deadPiece', 'ownHalfEmpty'],
  targets: (s, step) => {
    if (step === 0) return null
    return emptyOwnHalf(s)
  },
  canPlay: (s, picks) => {
    const pieceId = picks[0] as string | undefined
    const cell = picks[1] as Pos | undefined
    if (!pieceId || !cell) return false
    const color = ownColor(s)
    if (!s.graveyard[color].some((p) => p.id === pieceId)) return false
    if (!emptyOwnHalf(s).some((p) => samePos(p, cell))) return false
    const c = structuredClone(s)
    const idx = c.graveyard[color].findIndex((p) => p.id === pieceId)
    const [piece] = c.graveyard[color].splice(idx, 1)
    c.board[cell.r][cell.c] = { ...piece, moved: true }
    return bothKingsSafe(c)
  },
  apply: (s, picks) => {
    const pieceId = picks[0] as string
    const cell = picks[1] as Pos
    const color = ownColor(s)
    const idx = s.graveyard[color].findIndex((p) => p.id === pieceId)
    if (idx < 0) return s
    const [piece] = s.graveyard[color].splice(idx, 1)
    s.board[cell.r][cell.c] = { ...piece, moved: true }
    return s
  },
  seemsPlayable: (s) => {
    const color = ownColor(s)
    return s.graveyard[color].length > 0 && emptyOwnHalf(s).length > 0
  },
}

function emptyOwnHalf(s: GameState): Pos[] {
  const color = ownColor(s)
  return emptyCells(s.board).filter((p) => ownHalfOf(s, color, p))
}

export default resurrection
