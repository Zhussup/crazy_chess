import { allPieces, emptyCells } from '../engine/board'
import type { GameState } from '../engine/types'
import { CardFizzle, MAX_REROLLS, type CardDef } from './types'
import { bothKingsSafe, isImmune, shuffle } from './helpers'

const tornado: CardDef = {
  id: 'tornado',
  name: 'Торнадо',
  icon: '🌪️',
  text: 'Раскидывает все пешки (обеих сторон) по случайным пустым клеткам. На крайние горизонтали пешки не попадают. Если король оказался под шахом — раскладка генерируется заново.',
  timing: 'insteadOfMove',
  steps: ['none'],
  targets: () => null,
  canPlay: (s) => allPieces(s.board).some(({ piece, pos }) => piece.type === 'p' && !isImmune(s, pos)),
  apply: (s, _picks, rng) => {
    for (let attempt = 0; attempt < MAX_REROLLS; attempt++) {
      const c = structuredClone(s)
      const pawns = allPieces(c.board).filter(({ piece, pos }) => piece.type === 'p' && !isImmune(c, pos))
      if (!pawns.length) break
      const pawnPieces = pawns.map(({ piece }) => piece)
      for (const { pos } of pawns) c.board[pos.r][pos.c] = null
      const free = emptyCells(c.board).filter((p) => p.r !== 0 && p.r !== 7)
      if (free.length < pawnPieces.length) continue
      const order = shuffle(rng, free)
      pawnPieces.forEach((pc, i) => {
        const dest = order[i]
        c.board[dest.r][dest.c] = { ...pc, moved: true }
      })
      if (bothKingsSafe(c)) return c
    }
    throw new CardFizzle('Торнадо не смогло найти безопасную раскладку')
  },
  seemsPlayable: (s) => allPieces(s.board).some(({ piece, pos }) => piece.type === 'p' && !isImmune(s, pos)),
}

export default tornado
export type { GameState }
