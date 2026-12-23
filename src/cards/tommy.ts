import { allPieces } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { bothKingsSafe, enemyColor, isImmune, ownColor, promoRowOf, samePos } from './helpers'

const BUYABLE = new Set(['p', 'n', 'b', 'soldier', 'cube', 'archer'])

function tommyTargets(s: GameState): Pos[] {
  const me = ownColor(s)
  const enemy = enemyColor(s)
  const promo = promoRowOf(me)
  return allPieces(s.board)
    .filter(({ piece, pos }) => {
      if (piece.color !== enemy || !BUYABLE.has(piece.type)) return false
      if (isImmune(s, pos)) return false
      // Перекупленная пешка не должна оказаться в шаге от превращения
      if (piece.type === 'p' && Math.abs(pos.r - promo) <= 1) return false
      return true
    })
    .map(({ pos }) => pos)
}

function convert(s: GameState, pos: Pos): void {
  const piece = s.board[pos.r][pos.c]
  if (!piece) return
  s.board[pos.r][pos.c] = { ...piece, color: ownColor(s), moved: true }
}

const tommy: CardDef = {
  id: 'tommy',
  name: 'Томми Версетти',
  icon: 'T',
  text: 'Перекупает вражескую пешку, коня или слона (а также солдатика, куба, лучницу) — фигура переходит на твою сторону. Нельзя, если после сделки кто-то под шахом.',
  timing: 'insteadOfMove',
  steps: ['enemyPiece'],
  targets: (s) => tommyTargets(s),
  canPlay: (s, picks) => {
    const target = picks[0] as Pos | undefined
    if (!target || !tommyTargets(s).some((p) => samePos(p, target))) return false
    const c = structuredClone(s)
    convert(c, target)
    return bothKingsSafe(c)
  },
  apply: (s, picks) => {
    convert(s, picks[0] as Pos)
    return s
  },
  seemsPlayable: (s) => tommyTargets(s).length > 0,
}

export default tommy
