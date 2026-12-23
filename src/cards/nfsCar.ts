import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { enemyColor, isImmune, makePiece, ownColor, removalOk, removeAt, samePos } from './helpers'

/** Кого машина сбивает: вражеская мелочь. Остальное — препятствие. */
const ROADKILL = new Set(['p', 'n', 'b', 'soldier', 'cube', 'archer'])
export const CAR_MAX_HITS = 2

interface Run {
  kills: Pos[]
  park: Pos | null
}

function simulateRun(s: GameState, entry: Pos): Run {
  const enemy = enemyColor(s)
  const dc = entry.c === 0 ? 1 : -1
  const kills: Pos[] = []
  let park: Pos | null = null
  for (let c = entry.c; c >= 0 && c < 8; c += dc) {
    const pos = { r: entry.r, c }
    const piece = s.board[pos.r][pos.c]
    if (!piece) {
      park = pos
      continue
    }
    const edible = piece.color === enemy && ROADKILL.has(piece.type) && !isImmune(s, pos)
    if (!edible) break
    kills.push(pos)
    park = pos
    if (kills.length >= CAR_MAX_HITS) break
  }
  return { kills, park }
}

function entries(s: GameState): Pos[] {
  const list: Pos[] = []
  for (let r = 0; r < 8; r++)
    for (const c of [0, 7]) {
      if (simulateRun(s, { r, c }).park) list.push({ r, c })
    }
  return list
}

function drive(s: GameState, entry: Pos): void {
  const run = simulateRun(s, entry)
  for (const k of run.kills) removeAt(s, k)
  if (run.park) {
    s.board[run.park.r][run.park.c] = makePiece(ownColor(s), 'car', { moved: true })
  }
}

const nfsCar: CardDef = {
  id: 'nfsCar',
  name: 'BMW M3 GTR',
  icon: 'M3',
  text: 'Машина из Need for Speed влетает с края в выбранную горизонталь и мчится через всю доску. Сбивает до 2 вражеских пешек и лёгких фигур, перед остальными тормозит и паркуется. Стоит на доске, пока её не съедят или не эвакуирует гаишник.',
  timing: 'insteadOfMove',
  steps: ['sideEntry'],
  targets: (s) => entries(s),
  canPlay: (s, picks) => {
    const entry = picks[0] as Pos | undefined
    if (!entry || !entries(s).some((p) => samePos(p, entry))) return false
    const c = structuredClone(s)
    drive(c, entry)
    return removalOk(c, ownColor(s))
  },
  apply: (s, picks) => {
    drive(s, picks[0] as Pos)
    return s
  },
  seemsPlayable: (s) => entries(s).length > 0,
}

export default nfsCar
