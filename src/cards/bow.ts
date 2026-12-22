import { inB, pieceAt } from '../engine/board'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import {
  DIRS8, enemyColor, isImmune, normDir, ownColor, removalOk, removeAt,
} from './helpers'

function hasPieceLine(state: GameState, from: Pos, dir: { dr: number; dc: number }): boolean {
  let r = from.r + dir.dr
  let c = from.c + dir.dc
  while (r >= 0 && r < 8 && c >= 0 && c < 8) {
    if (state.board[r][c]) return true
    r += dir.dr
    c += dir.dc
  }
  return false
}

function shoot(state: GameState, from: Pos, dir: { dr: number; dc: number }): void {
  let r = from.r + dir.dr
  let c = from.c + dir.dc
  while (r >= 0 && r < 8 && c >= 0 && c < 8) {
    const piece = state.board[r][c]
    if (piece) {
      const pos = { r, c }
      if (piece.color === enemyColor(state) && piece.type !== 'k' && !isImmune(state, pos)) {
        removeAt(state, pos)
      }
      return
    }
    r += dir.dr
    c += dir.dc
  }
}

const bow: CardDef = {
  id: 'bow',
  name: 'Лук',
  icon: '🎯',
  text: 'Выбери свою фигуру и направление: один выстрел по прямой до первой фигуры. Убивает врага (даже ферзя), своего не трогает.',
  timing: 'insteadOfMove',
  steps: ['ownPiece', 'dir8'],
  targets: (s, step, picks) => {
    if (step === 0) {
      const list: Pos[] = []
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          const p = s.board[r][c]
          if (p && p.color === ownColor(s) && p.type !== 'k') list.push({ r, c })
        }
      return list
    }
    const from = picks[0] as Pos | undefined
    if (!from) return []
    const list: Pos[] = []
    for (const d of DIRS8) {
      const target = { r: from.r + d.dr, c: from.c + d.dc }
      if (inB(target) && hasPieceLine(s, from, d)) list.push(target)
    }
    return list
  },
  canPlay: (s, picks) => {
    const from = picks[0] as Pos | undefined
    const dirCell = picks[1] as Pos | undefined
    if (!from || !dirCell) return false
    const piece = pieceAt(s.board, from)
    if (!piece || piece.color !== ownColor(s) || piece.type === 'k') return false
    const dir = normDir(from, dirCell)
    if (!dir) return false
    const c = structuredClone(s)
    shoot(c, from, dir)
    return removalOk(c, ownColor(s))
  },
  apply: (s, picks) => {
    const from = picks[0] as Pos
    const dir = normDir(from, picks[1] as Pos)!
    shoot(s, from, dir)
    return s
  },
  seemsPlayable: (s) => {
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = s.board[r][c]
        if (p && p.color === ownColor(s) && p.type !== 'k') return true
      }
    return false
  },
}

export default bow
