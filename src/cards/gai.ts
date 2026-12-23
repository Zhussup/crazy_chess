import { allPieces } from '../engine/board'
import { capturePiece } from '../engine/apply'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { enemyColor, isImmune, ownColor, removalOk, samePos } from './helpers'

export const GAI_TURNS = 2
const STOPPABLE = new Set(['p', 'n', 'b', 'r', 'q'])

function gaiTargets(s: GameState): Pos[] {
  const enemy = enemyColor(s)
  const frozen = new Set(
    s.effects.filter((e) => e.kind === 'frozen').map((e) => (e.kind === 'frozen' ? e.pieceId : '')),
  )
  return allPieces(s.board)
    .filter(({ piece, pos }) =>
      piece.color === enemy &&
      STOPPABLE.has(piece.type) &&
      !frozen.has(piece.id) &&
      !isImmune(s, pos))
    .map(({ pos }) => pos)
}

function stop(s: GameState, target: Pos): void {
  const piece = s.board[target.r][target.c]
  if (!piece) return
  s.effects.push({ kind: 'frozen', side: piece.color, pieceId: piece.id, turnsLeft: GAI_TURNS })
  // Эвакуатор: все машины уезжают на штрафстоянку
  const cars = allPieces(s.board).filter(({ piece: p, pos }) => p.type === 'car' && !isImmune(s, pos))
  for (const { pos } of cars) capturePiece(s, pos)
}

const gai: CardDef = {
  id: 'gai',
  name: 'Гаишник',
  icon: 'ДПС',
  text: 'Тормозит вражескую фигуру (не короля): она не ходит 2 хода соперника. Заодно эвакуирует с доски все машины — и свои, и чужие.',
  timing: 'insteadOfMove',
  steps: ['enemyPiece'],
  targets: (s) => gaiTargets(s),
  canPlay: (s, picks) => {
    const target = picks[0] as Pos | undefined
    if (!target || !gaiTargets(s).some((p) => samePos(p, target))) return false
    const c = structuredClone(s)
    stop(c, target)
    return removalOk(c, ownColor(s))
  },
  apply: (s, picks) => {
    stop(s, picks[0] as Pos)
    return s
  },
  seemsPlayable: (s) => gaiTargets(s).length > 0,
}

export default gai
