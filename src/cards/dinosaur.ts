import { inB, pieceAt } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { enemyColor, isImmune, ownColor, removalOk, removeAt } from './helpers'

function entryTargets(): Pos[] {
  const list: Pos[] = []
  for (let c = 0; c < 8; c++) {
    if (c !== 0 && c !== 7) {
      list.push({ r: 0, c })
      list.push({ r: 7, c })
    }
  }
  for (let r = 1; r <= 6; r++) {
    list.push({ r, c: 0 })
    list.push({ r, c: 7 })
  }
  return list
}

function inwardDir(entry: Pos): { dr: number; dc: number } {
  if (entry.r === 0) return { dr: 1, dc: 0 }
  if (entry.r === 7) return { dr: -1, dc: 0 }
  if (entry.c === 0) return { dr: 0, dc: 1 }
  return { dr: 0, dc: -1 }
}

function runDino(state: GameState, entry: Pos): void {
  const enemy = enemyColor(state)
  const dir = inwardDir(entry)
  let bishopEaten = false
  for (let i = 0; i < 4; i++) {
    const pos = { r: entry.r + dir.dr * i, c: entry.c + dir.dc * i }
    if (!inB(pos)) break
    const piece = pieceAt(state.board, pos)
    if (!piece) continue
    if (isImmune(state, pos)) break
    if (piece.color === enemy && piece.type === 'p') {
      removeAt(state, pos)
      continue
    }
    if (piece.color === enemy && piece.type === 'b' && !bishopEaten) {
      removeAt(state, pos)
      bishopEaten = true
      continue
    }
    break
  }
}

const dinosaur: CardDef = {
  id: 'dinosaur',
  name: 'Динозавр',
  icon: '🦖',
  text: 'Вбегает с выбранного края и бежит 4 клетки вглубь. Съедает вражеских пешек и максимум одного слона, перед остальными останавливается.',
  timing: 'insteadOfMove',
  steps: ['edgeEntry'],
  targets: () => entryTargets(),
  canPlay: (s, picks) => {
    const entry = picks[0] as Pos | undefined
    if (!entry || !entryTargets().some((p) => p.r === entry.r && p.c === entry.c)) return false
    const c = structuredClone(s)
    runDino(c, entry)
    return removalOk(c, ownColor(s))
  },
  apply: (s, picks) => {
    runDino(s, picks[0] as Pos)
    return s
  },
  seemsPlayable: () => true,
}

export default dinosaur
