import { emptyCells } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { isImmune, ownColor, removalOk, removeAt } from './helpers'
import { simulateBilliard, type BilliardShot } from './billiardSim'

function resolveShot(state: GameState, start: Pos, shot: BilliardShot): Pos[] {
  const result = simulateBilliard(state.board, start, shot.angle, shot.power, (p) => isImmune(state, p))
  return result.kills
}

const billiard: CardDef = {
  id: 'billiard',
  name: 'Бильярд',
  icon: '🎱',
  text: 'Поставь шар на пустую клетку, выбери угол и силу. Шар катится, рикошетит от краёв и от тяжёлых фигур (ладья, ферзь, король), сбивает пешек и лёгкие фигуры. Короля и ферзя не сбить.',
  timing: 'insteadOfMove',
  steps: ['emptyCell', 'billiard'],
  targets: (s, step) => (step === 0 ? emptyCells(s.board) : null),
  canPlay: (s, picks) => {
    const start = picks[0] as Pos | undefined
    const shot = picks[1] as BilliardShot | undefined
    if (!start || !shot || typeof shot.angle !== 'number' || typeof shot.power !== 'number') return false
    if (s.board[start.r]?.[start.c]) return false
    const c = structuredClone(s)
    for (const kill of resolveShot(c, start, shot)) removeAt(c, kill)
    return removalOk(c, ownColor(s))
  },
  apply: (s, picks) => {
    const start = picks[0] as Pos
    const shot = picks[1] as BilliardShot
    for (const kill of resolveShot(s, start, shot)) removeAt(s, kill)
    return s
  },
  seemsPlayable: (s) => emptyCells(s.board).length > 0,
}

export default billiard
export type { BilliardShot }
