import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { emptyCells } from '../engine/board'
import { makePiece, ownColor, placementKeepsKingSafe, placementPlayable } from './helpers'

const creeper: CardDef = {
  id: 'creeper',
  name: 'Крипер',
  icon: '💥',
  text: 'Ставится на любую пустую клетку. Через 2 полухода взрывается и уничтожает всё в 8 соседних клетках — обе стороны, кроме королей и ферзей. Фигуры в зоне Башни выживают.',
  timing: 'insteadOfMove',
  steps: ['emptyCell'],
  targets: (s) => emptyCells(s.board),
  canPlay: (s, picks) => {
    const cell = picks[0] as Pos | undefined
    return !!cell && !s.board[cell.r][cell.c] && placementKeepsKingSafe(s, cell, 'creeper')
  },
  apply: (s, picks) => {
    const cell = picks[0] as Pos
    s.board[cell.r][cell.c] = makePiece(ownColor(s), 'creeper', { fuse: 2, moved: true })
    return s
  },
  seemsPlayable: (s) => placementPlayable(s, 'creeper'),
}

export default creeper
export type { GameState }
