import { allPieces } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import { CardFizzle, MAX_REROLLS, type CardDef } from './types'
import { enemyColor, isImmune, ownColor, ownKingSafe, pick, removeAt, shuffle } from './helpers'

function enemyPawns(state: GameState, color: 'w' | 'b'): Pos[] {
  return allPieces(state.board)
    .filter(({ piece, pos }) => piece.color === color && piece.type === 'p' && !isImmune(state, pos))
    .map(({ pos }) => pos)
}

function enemyMinors(state: GameState, color: 'w' | 'b'): Pos[] {
  return allPieces(state.board)
    .filter(({ piece, pos }) =>
      piece.color === color && (piece.type === 'n' || piece.type === 'b') && !isImmune(state, pos))
    .map(({ pos }) => pos)
}

const bomb: CardDef = {
  id: 'bomb',
  name: 'Бомба',
  icon: '💣',
  text: 'Случайно убивает 2 вражеские пешки или 1 лёгкую фигуру (коня/слона). Короля и ферзя не трогает.',
  timing: 'insteadOfMove',
  steps: ['none'],
  targets: () => null,
  canPlay: (s) => {
    const e = enemyColor(s)
    return enemyPawns(s, e).length > 0 || enemyMinors(s, e).length > 0
  },
  apply: (s, _picks, rng) => {
    const color = ownColor(s)
    for (let attempt = 0; attempt < MAX_REROLLS; attempt++) {
      const c = structuredClone(s)
      const pawns = enemyPawns(c, enemyColor(c))
      const minors = enemyMinors(c, enemyColor(c))
      if (!pawns.length && !minors.length) break
      let mode: 'pawns' | 'minor'
      if (!minors.length) mode = 'pawns'
      else if (!pawns.length) mode = 'minor'
      else mode = pawns.length >= 2 && rng() < 0.5 ? 'pawns' : 'minor'
      if (mode === 'minor') {
        removeAt(c, pick(rng, minors))
      } else {
        const order = shuffle(rng, pawns)
        removeAt(c, order[0])
        if (order[1]) removeAt(c, order[1])
      }
      if (ownKingSafe(c, color)) return c
    }
    throw new CardFizzle('Бомба не смогла разрешиться безопасно')
  },
  seemsPlayable: (s) => {
    const e = enemyColor(s)
    return enemyPawns(s, e).length > 0 || enemyMinors(s, e).length > 0
  },
}

export default bomb
