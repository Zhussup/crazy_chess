import { allPieces, emptyCells } from '../engine/board'
import { relocatePiece } from '../engine/apply'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { bothKingsSafe, isImmune, ownColor } from './helpers'

function zoneCells(anchor: Pos): Pos[] {
  const cells: Pos[] = []
  for (let dr = 0; dr < 2; dr++)
    for (let dc = 0; dc < 2; dc++) {
      const p = { r: anchor.r + dr, c: anchor.c + dc }
      if (p.r < 8 && p.c < 8) cells.push(p)
    }
  return cells
}

const inZone = (anchor: Pos, p: Pos): boolean =>
  p.r >= anchor.r && p.r <= anchor.r + 1 && p.c >= anchor.c && p.c <= anchor.c + 1

function anchorOk(p: Pos | undefined): p is Pos {
  return !!p && p.r >= 0 && p.r <= 6 && p.c >= 0 && p.c <= 6
}

const elPrimo: CardDef = {
  id: 'elPrimo',
  name: 'Эль Примо',
  icon: '🤼',
  text: 'Прыгает в выбранную зону 2×2: убивает одну пешку в зоне, остальных фигур расталкивает на ближайшие свободные клетки. Короля не толкает.',
  timing: 'insteadOfMove',
  steps: ['zone2x2'],
  targets: () => {
    const list: Pos[] = []
    for (let r = 0; r <= 6; r++) for (let c = 0; c <= 6; c++) list.push({ r, c })
    return list
  },
  canPlay: (s, picks) => {
    const anchor = picks[0] as Pos | undefined
    if (!anchorOk(anchor)) return false
    const c = structuredClone(s)
    applyElPrimo(c, anchor)
    return bothKingsSafe(c)
  },
  apply: (s, picks) => {
    const anchor = picks[0] as Pos
    applyElPrimo(s, anchor)
    return s
  },
  seemsPlayable: () => true,
}

function applyElPrimo(state: GameState, anchor: Pos): void {
  const cells = zoneCells(anchor)
  // Убить первую пешку в зоне (детерминированно), кроме защищённых башней
  const pawns = allPieces(state.board)
    .filter(({ piece, pos }) =>
      piece.type === 'p' && cells.some((z) => z.r === pos.r && z.c === pos.c) && !isImmune(state, pos))
  if (pawns.length) {
    const target = pawns[0].pos
    state.graveyard[state.board[target.r][target.c]!.color].push({ ...state.board[target.r][target.c]! })
    state.board[target.r][target.c] = null
  }
  // Растолкать остальных (кроме королей и защищённых)
  const pushable = allPieces(state.board)
    .filter(({ piece, pos }) =>
      piece.type !== 'k' && cells.some((z) => z.r === pos.r && z.c === pos.c) && !isImmune(state, pos))
  const free = emptyCells(state.board)
    .filter((p) => !inZone(anchor, p))
    .sort((a, b) => {
      const da = Math.max(Math.abs(a.r - anchor.r), Math.abs(a.c - anchor.c))
      const db = Math.max(Math.abs(b.r - anchor.r), Math.abs(b.c - anchor.c))
      if (da !== db) return da - db
      if (a.r !== b.r) return a.r - b.r
      return a.c - b.c
    })
  for (const { pos, piece } of pushable) {
    let idx = 0
    if (piece.type === 'p') {
      idx = free.findIndex((p) => p.r !== 0 && p.r !== 7)
      if (idx < 0) break
    }
    const [dest] = free.splice(idx, 1)
    if (!dest) break
    relocatePiece(state, pos, dest)
  }
}

export { elPrimo }
export default elPrimo
