import { isKingInCheck, pieceAt } from '../engine/board'
import { applyMoveInPlace } from '../engine/apply'
import { legalMovesFrom } from '../engine/moves'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { enemyColor, ownColor, samePos } from './helpers'

/** picks: [from, dest1, dest2?, dest3?] */
function validateChain(state: GameState, picks: any[]): boolean {
  const origin = picks[0] as Pos | undefined
  const dests = picks.slice(1).filter((p): p is Pos => !!p)
  if (!origin || dests.length < 1 || dests.length > 3) return false
  const piece = pieceAt(state.board, origin)
  if (!piece || piece.color !== ownColor(state)) return false
  const work = structuredClone(state)
  let current = origin
  for (const dest of dests) {
    const move = legalMovesFrom(work, ownColor(work), current).find((m) => samePos(m.to, dest))
    if (!move) return false
    applyMoveInPlace(work, move)
    if (isKingInCheck(work.board, enemyColor(work))) return false
    current = dest
  }
  return true
}

const tripleMove: CardDef = {
  id: 'tripleMove',
  name: 'Три хода',
  icon: '⏩',
  text: 'Одна твоя фигура делает до 3 ходов подряд. Каждый шаг — законный шахматный ход. Нельзя ставить шах ни на одном шаге. Ходы выбираешь кликами, «Готово» завершает серию раньше.',
  timing: 'insteadOfMove',
  steps: ['triple'],
  targets: (s, step, picks) => {
    if (step !== 0) return []
    const color = ownColor(s)
    const list: Pos[] = []
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = s.board[r][c]
        if (!p || p.color !== color) continue
        if (legalMovesFrom(s, color, { r, c }).length > 0) list.push({ r, c })
      }
    return list
  },
  canPlay: (s, picks) => validateChain(s, picks),
  apply: (s, picks) => {
    const dests = (picks.slice(1) as Pos[]).filter(Boolean)
    let current = picks[0] as Pos
    for (const dest of dests) {
      const move = legalMovesFrom(s, ownColor(s), current).find((m) => samePos(m.to, dest))
      if (!move) break
      applyMoveInPlace(s, move)
      current = dest
    }
    return s
  },
  seemsPlayable: () => true,
}

export default tripleMove
