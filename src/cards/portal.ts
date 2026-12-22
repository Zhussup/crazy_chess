import { inB, pieceAt } from '../engine/board'
import { relocatePiece, swapPieces } from '../engine/apply'
import type { GameState, Piece, Pos } from '../engine/types'
import type { CardDef } from './types'
import { bothKingsSafe, isImmune, ownColor, samePos } from './helpers'

function portalSources(state: GameState): Pos[] {
  const color = ownColor(state)
  const list: Pos[] = []
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c]
      if (!p || p.color !== color || p.type === 'k') continue
      if (p.type === 'tower') continue
      if (isImmune(state, { r, c })) continue
      list.push({ r, c })
    }
  return list
}

function portalDestinations(state: GameState, from: Pos): Pos[] {
  const piece = pieceAt(state.board, from)
  if (!piece) return []
  const list: Pos[] = []
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const to = { r, c }
      if (samePos(from, to)) continue
      const target = state.board[r][c]
      if (target && target.type === 'k') continue
      if (target && isImmune(state, to)) continue
      if (target && target.type === 'tower') continue
      // Пешки не попадают на 1-ю/8-ю горизонтали — ни своя, ни чужая при обмене
      if (piece.type === 'p' && (r === 0 || r === 7)) continue
      if (target && target.type === 'p' && (from.r === 0 || from.r === 7)) continue
      list.push(to)
    }
  return list
}

function applyPortal(state: GameState, from: Pos, to: Pos): void {
  if (state.board[to.r][to.c]) swapPieces(state, from, to)
  else relocatePiece(state, from, to)
}

const portal: CardDef = {
  id: 'portal',
  name: 'Портал',
  icon: '🌀',
  text: 'Перенеси свою фигуру на любую клетку. Если там кто-то стоит — поменяйтесь местами (кроме королей и фигур в зоне Башни). Никто не погибает. После обмена ни один король не должен быть под шахом.',
  timing: 'insteadOfMove',
  steps: ['ownPiece', 'anyCell'],
  targets: (s, step, picks) => {
    if (step === 0) return portalSources(s)
    const from = picks[0] as Pos | undefined
    return from ? portalDestinations(s, from) : []
  },
  canPlay: (s, picks) => {
    const from = picks[0] as Pos | undefined
    const to = picks[1] as Pos | undefined
    if (!from || !to) return false
    if (!portalSources(s).some((p) => samePos(p, from))) return false
    if (!portalDestinations(s, from).some((p) => samePos(p, to))) return false
    const c = structuredClone(s)
    applyPortal(c, from, to)
    return bothKingsSafe(c)
  },
  apply: (s, picks) => {
    applyPortal(s, picks[0] as Pos, picks[1] as Pos)
    return s
  },
  seemsPlayable: (s) => portalSources(s).length > 0,
}

export type { Piece }
export default portal
