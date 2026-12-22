import { inB, pieceAt } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import {
  enemyColor, isImmune, makePiece, normDir, ownColor, ownHalfOf, removalOk, removeAt,
} from './helpers'

function shotFrom(state: GameState, from: Pos, dir: { dr: number; dc: number }): void {
  for (let dist = 1; dist <= 3; dist++) {
    const pos = { r: from.r + dir.dr * dist, c: from.c + dir.dc * dist }
    if (!inB(pos)) break
    const piece = pieceAt(state.board, pos)
    if (!piece) continue
    if (piece.color === enemyColor(state) && piece.type !== 'k' && !isImmune(state, pos)) {
      removeAt(state, pos)
    }
    break
  }
}

const archer: CardDef = {
  id: 'archer',
  name: 'Лучница',
  icon: '🏹',
  text: 'Ставится на пустую клетку своей половины и стреляет в выбранную сторону на 3 клетки. Первую фигуру на линии убивает (даже ферзя). Потом остаётся на доске.',
  timing: 'insteadOfMove',
  steps: ['ownHalfEmpty', 'dir8'],
  targets: (s, step, picks) => {
    if (step === 0) {
      return emptyOwnHalf(s, ownColor(s))
    }
    const from = picks[0] as Pos | undefined
    if (!from) return []
    const list: Pos[] = []
    for (const dr of [-1, 0, 1])
      for (const dc of [-1, 0, 1]) {
        if (!dr && !dc) continue
        const p = { r: from.r + dr, c: from.c + dc }
        if (inB(p)) list.push(p)
      }
    return list
  },
  canPlay: (s, picks) => {
    const cell = picks[0] as Pos | undefined
    const dirCell = picks[1] as Pos | undefined
    if (!cell || !dirCell) return false
    if (s.board[cell.r]?.[cell.c]) return false
    if (!ownHalfOf(s, ownColor(s), cell)) return false
    const dir = normDir(cell, dirCell)
    if (!dir) return false
    const c = structuredClone(s)
    shotFrom(c, cell, dir)
    return removalOk(c, ownColor(s))
  },
  apply: (s, picks) => {
    const cell = picks[0] as Pos
    const dir = normDir(cell, picks[1] as Pos)!
    const piece = makePiece(ownColor(s), 'archer', { moved: true })
    s.board[cell.r][cell.c] = piece
    shotFrom(s, cell, dir)
    return s
  },
  seemsPlayable: (s) => emptyOwnHalf(s, ownColor(s)).length > 0,
}

function emptyOwnHalf(state: GameState, color: 'w' | 'b'): Pos[] {
  const list: Pos[] = []
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      if (state.board[r][c]) continue
      if (ownHalfOf(state, color, { r, c })) list.push({ r, c })
    }
  return list
}

export default archer
