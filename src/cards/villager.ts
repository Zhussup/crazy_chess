import { allPieces, isKingInCheck } from '../engine/board'
import { swapPieces } from '../engine/apply'
import { TRADE_VALUES } from '../engine/types'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { isImmune, ownColor, samePos } from './helpers'

function tradeValue(p: { type: string }): number | undefined {
  return TRADE_VALUES[p.type as keyof typeof TRADE_VALUES]
}

function ownTargets(s: GameState): Pos[] {
  return allPieces(s.board)
    .filter(({ piece, pos }) =>
      piece.color === ownColor(s) && tradeValue(piece) !== undefined && !isImmune(s, pos))
    .map(({ pos }) => pos)
}

function enemyTargets(s: GameState, from: Pos): Pos[] {
  const own = s.board[from.r]?.[from.c]
  if (!own) return []
  const value = tradeValue(own)
  const enemy = ownColor(s) === 'w' ? 'b' : 'w'
  return allPieces(s.board)
    .filter(({ piece, pos }) => {
      if (piece.color !== enemy) return false
      if (tradeValue(piece) === undefined || tradeValue(piece) !== value) return false
      if (isImmune(s, pos)) return false
      if (piece.type === 'p' && (pos.r === 0 || pos.r === 7)) return false
      return true
    })
    .map(({ pos }) => pos)
}

const villager: CardDef = {
  id: 'villager',
  name: 'Житель',
  icon: '🧑‍🌾',
  text: 'Обменивает твою и чужую фигуру одинаковой ценности (пешка 1, конь/слон 3, ладья 5). Ферзь не продаётся. После обмена никто не под шахом.',
  timing: 'insteadOfMove',
  steps: ['ownPiece', 'enemySameValue'],
  targets: (s, step, picks) => {
    if (step === 0) return ownTargets(s)
    const from = picks[0] as Pos | undefined
    return from ? enemyTargets(s, from) : []
  },
  canPlay: (s, picks) => {
    const from = picks[0] as Pos | undefined
    const to = picks[1] as Pos | undefined
    if (!from || !to) return false
    if (!ownTargets(s).some((p) => samePos(p, from))) return false
    if (!enemyTargets(s, from).some((p) => samePos(p, to))) return false
    const c = structuredClone(s)
    swapPieces(c, from, to)
    return !isKingInCheck(c.board, 'w') && !isKingInCheck(c.board, 'b')
  },
  apply: (s, picks) => {
    swapPieces(s, picks[0] as Pos, picks[1] as Pos)
    return s
  },
  seemsPlayable: (s) => ownTargets(s).length > 0,
}

export default villager
