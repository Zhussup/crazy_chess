import { isKingInCheck } from '../engine/board'
import { otherColor } from '../engine/types'
import type { GameState } from '../engine/types'
import type { CardDef } from './types'
import { enemyColor } from './helpers'

const reverse: CardDef = {
  id: 'reverse',
  name: 'Uno Reverse',
  icon: '🔄',
  text: 'Меняетесь сторонами: ты начинаешь играть фигурами соперника, доска переворачивается. Карты остаются у своих владельцев. Выпадает не больше одного раза за партию.',
  timing: 'insteadOfMove',
  steps: ['none'],
  targets: () => null,
  canPlay: (s) => !s.reverseUsed && !isKingInCheck(s.board, enemyColor(s)),
  apply: (s) => {
    // Цвета всех фигур на доске меняются
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = s.board[r][c]
        if (p) s.board[r][c] = { ...p, color: otherColor(p.color) }
      }
    // Игроки меняются сторонами
    s.sides = { P1: s.sides.P2, P2: s.sides.P1 }
    // Права рокировки и эффекты — за цветами
    s.castling = { w: s.castling.b, b: s.castling.w }
    s.effects = s.effects.map((e) => ({ ...e, side: otherColor(e.side) }))
    s.graveyard = { w: s.graveyard.b, b: s.graveyard.w }
    s.enPassant = null
    s.reverseUsed = true
    return s as GameState
  },
  seemsPlayable: (s) => !s.reverseUsed,
}

export default reverse
