import { emptyCells } from '../engine/board'
import type { GameState } from '../engine/types'
import { CardFizzle, type CardDef } from './types'
import {
  makePiece, ownColor, pick, placementKeepsKingSafe, placementPlayable,
} from './helpers'

const cube: CardDef = {
  id: 'cube',
  name: 'Куб из Geometry Dash',
  icon: '🟦',
  text: 'Появляется на случайной клетке и каждый полуход переступает на соседнюю клетку. Ничего не делает, просто бегает. Съедается как пешка.',
  timing: 'insteadOfMove',
  steps: ['none'],
  targets: () => null,
  canPlay: (s) => placementPlayable(s, 'cube'),
  apply: (s, _picks, rng) => {
    const free = emptyCells(s.board).filter((p) => placementKeepsKingSafe(s, p, 'cube'))
    if (!free.length) throw new CardFizzle('Нет места, куда куб не оставит короля под шахом')
    const cell = pick(rng, free)
    s.board[cell.r][cell.c] = makePiece(ownColor(s), 'cube', { moved: true })
    return s
  },
  seemsPlayable: (s) => placementPlayable(s, 'cube'),
}

export default cube
export type { GameState }
