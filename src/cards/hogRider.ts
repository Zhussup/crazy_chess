import { allPieces } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { enemyColor, isImmune, ownColor, ownEdgeRow, removalOk, removeAt, samePos } from './helpers'

/** Насколько далеко от своего края скачет Хог райдер (в рядах). */
export const HOG_REACH = 4

/** Вражеские «постройки» в зоне досягаемости: ладьи и Башни. */
function hogTargets(s: GameState): Pos[] {
  const edge = ownEdgeRow(s, ownColor(s))
  const enemy = enemyColor(s)
  return allPieces(s.board)
    .filter(({ piece, pos }) =>
      piece.color === enemy &&
      (piece.type === 'r' || piece.type === 'tower') &&
      Math.abs(pos.r - edge) <= HOG_REACH &&
      !isImmune(s, pos))
    .map(({ pos }) => pos)
}

const hogRider: CardDef = {
  id: 'hogRider',
  name: 'Хог райдер',
  icon: 'H',
  text: 'Скачет от твоего края на 5 рядов, перепрыгивая всех, и сносит вражескую «постройку» — ладью или Башню. Бьёт только постройки.',
  timing: 'insteadOfMove',
  steps: ['enemyBuilding'],
  targets: (s) => hogTargets(s),
  canPlay: (s, picks) => {
    const target = picks[0] as Pos | undefined
    if (!target || !hogTargets(s).some((p) => samePos(p, target))) return false
    const c = structuredClone(s)
    removeAt(c, target)
    return removalOk(c, ownColor(s))
  },
  apply: (s, picks) => {
    removeAt(s, picks[0] as Pos)
    s.log.push({ ply: s.plyCount + 1, text: 'HOG RIDAAAH!' })
    return s
  },
  seemsPlayable: (s) => hogTargets(s).length > 0,
}

export default hogRider
