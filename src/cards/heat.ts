import { allPieces } from '../engine/board'
import { capturePiece } from '../engine/apply'
import type { GameState } from '../engine/types'
import type { CardDef } from './types'
import { enemyColor, isImmune } from './helpers'

const heat: CardDef = {
  id: 'heat',
  name: 'Жара',
  icon: '🔥',
  text: 'Плавит всех солдатиков на доске. На 2 хода соперника его фигуры не могут проходить больше 2 клеток за ход.',
  timing: 'insteadOfMove',
  steps: ['none'],
  targets: () => null,
  canPlay: () => true,
  apply: (s) => {
    const soldiers = allPieces(s.board)
      .filter(({ piece, pos }) => piece.type === 'soldier' && !isImmune(s, pos))
      .map(({ pos }) => pos)
    for (const pos of soldiers) capturePiece(s, pos)
    s.effects.push({ kind: 'heat', side: enemyColor(s), turnsLeft: 2 })
    return s
  },
  seemsPlayable: () => true,
}

export default heat
export type { GameState }
