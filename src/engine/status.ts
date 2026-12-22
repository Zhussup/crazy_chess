import { isKingInCheck } from './board'
import { hasAnyLegalMove } from './moves'
import type { Color, GameState, GameStatus, PieceType } from './types'

/** Недостаточно материала: ни у кого не осталось матующего потенциала. */
export function insufficientMaterial(state: GameState): boolean {
  const hasStrong: Record<Color, boolean> = { w: false, b: false }
  let minors = 0
  let extraPieces = 0
  for (const row of state.board) {
    for (const pc of row) {
      if (!pc) continue
      if (pc.type === 'p' || pc.type === 'r' || pc.type === 'q') hasStrong[pc.color] = true
      if (pc.type === 'n' || pc.type === 'b') minors++
      if (pc.type === 'archer' || pc.type === 'tower' || pc.type === 'creeper' || pc.type === 'soldier' || pc.type === 'cube') extraPieces++
    }
  }
  if (hasStrong.w || hasStrong.b) return false
  if (minors > 1) return false
  // Спасение материала картами
  for (const pid of ['P1', 'P2'] as const) {
    for (const c of state.hands[pid]) {
      if (c.cardId === 'resurrection' || c.cardId === 'villager') return false
    }
  }
  void extraPieces
  return true
}

/**
 * Статус позиции. playableCards — есть ли у игрока на ходу хотя бы одна
 * играбельная карта (иначе позиция без ходов считается матом/патом).
 */
export function computeStatus(state: GameState, playableCards: boolean): GameStatus {
  if (insufficientMaterial(state)) return 'draw'
  const color = state.sides[state.turn]
  if (hasAnyLegalMove(state, color)) return 'playing'
  if (playableCards) return 'playing'
  if (isKingInCheck(state.board, color)) return 'checkmate'
  return 'stalemate'
}

export function isPromotionType(t: PieceType): boolean {
  return t === 'q' || t === 'r' || t === 'b' || t === 'n'
}
