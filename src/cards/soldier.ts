import { emptyCells } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { makePiece, ownColor, placementKeepsKingSafe, placementPlayable } from './helpers'

const soldier: CardDef = {
  id: 'soldier',
  name: 'Солдатик',
  icon: '🛡️',
  text: 'Просто занимает пустую клетку. Ничего не делает, ходить не умеет. Съедается любой фигурой.',
  timing: 'insteadOfMove',
  steps: ['emptyCell'],
  targets: (s) => emptyCells(s.board),
  canPlay: (s, picks) => {
    const cell = picks[0] as Pos | undefined
    return !!cell && !s.board[cell.r][cell.c] && placementKeepsKingSafe(s, cell, 'soldier')
  },
  apply: (s, picks) => {
    const cell = picks[0] as Pos
    s.board[cell.r][cell.c] = makePiece(ownColor(s), 'soldier', { moved: true })
    return s
  },
  seemsPlayable: (s) => placementPlayable(s, 'soldier'),
}

export default soldier
export type { GameState }
