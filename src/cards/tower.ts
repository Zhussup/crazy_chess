import { findKing } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { makePiece, ownColor, placementKeepsKingSafe } from './helpers'

function nearKingCells(state: GameState): Pos[] {
  const king = findKing(state.board, ownColor(state))
  if (!king) return []
  const list: Pos[] = []
  for (let dr = -1; dr <= 1; dr++)
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue
      const p = { r: king.r + dr, c: king.c + dc }
      if (p.r < 0 || p.r > 7 || p.c < 0 || p.c > 7) continue
      if (!state.board[p.r][p.c] && placementKeepsKingSafe(state, p, 'tower')) list.push(p)
    }
  return list
}

const tower: CardDef = {
  id: 'tower',
  name: 'Башня',
  icon: '🏰',
  text: 'Ставится рядом со своим королём на 4 хода. Пока стоит, фигуры своего цвета в зоне 3×3 неуязвимы для карт, а обменивать их нельзя. Сама башня не ходит, но её можно съесть обычным ходом.',
  timing: 'insteadOfMove',
  steps: ['nearOwnKing'],
  targets: (s) => nearKingCells(s),
  canPlay: (s, picks) => {
    const cell = picks[0] as Pos | undefined
    if (!cell) return false
    return nearKingCells(s).some((p) => p.r === cell.r && p.c === cell.c)
  },
  apply: (s, picks) => {
    const cell = picks[0] as Pos
    s.board[cell.r][cell.c] = makePiece(ownColor(s), 'tower', { towerTurns: 4, moved: true })
    return s
  },
  seemsPlayable: (s) => nearKingCells(s).length > 0,
}

export default tower
