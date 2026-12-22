import type { Board, Color, Piece, Pos } from './types'

export const N = 8

export const inB = (p: Pos): boolean => p.r >= 0 && p.r < N && p.c >= 0 && p.c < N

export const eq = (a: Pos | null, b: Pos | null): boolean =>
  !!a && !!b && a.r === b.r && a.c === b.c

export const sq = (r: number, c: number): Pos => ({ r, c })

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.map((p) => (p ? { ...p } : null)))
}

export function emptyBoard(): Board {
  return Array.from({ length: N }, () => Array.from({ length: N }, () => null as Piece | null))
}

export function pieceAt(board: Board, p: Pos): Piece | null {
  return inB(p) ? board[p.r][p.c] : null
}

export function findKing(board: Board, color: Color): Pos | null {
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const p = board[r][c]
      if (p && p.color === color && p.type === 'k') return { r, c }
    }
  }
  return null
}

export function allPieces(board: Board): { pos: Pos; piece: Piece }[] {
  const list: { pos: Pos; piece: Piece }[] = []
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) {
      const p = board[r][c]
      if (p) list.push({ pos: { r, c }, piece: p })
    }
  return list
}

export function emptyCells(board: Board): Pos[] {
  const list: Pos[] = []
  for (let r = 0; r < N; r++)
    for (let c = 0; c < N; c++) if (!board[r][c]) list.push({ r, c })
  return list
}

const ROOK_DIRS = [
  { dr: -1, dc: 0 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: 0, dc: 1 },
]
const BISHOP_DIRS = [
  { dr: -1, dc: -1 }, { dr: -1, dc: 1 }, { dr: 1, dc: -1 }, { dr: 1, dc: 1 },
]
const KNIGHT_OFFS = [
  { dr: -2, dc: -1 }, { dr: -2, dc: 1 }, { dr: -1, dc: -2 }, { dr: -1, dc: 2 },
  { dr: 1, dc: -2 }, { dr: 1, dc: 2 }, { dr: 2, dc: -1 }, { dr: 2, dc: 1 },
]
const KING_OFFS = [
  { dr: -1, dc: -1 }, { dr: -1, dc: 0 }, { dr: -1, dc: 1 },
  { dr: 0, dc: -1 }, { dr: 0, dc: 1 },
  { dr: 1, dc: -1 }, { dr: 1, dc: 0 }, { dr: 1, dc: 1 },
]

/** Атакована ли клетка фигурой цвета by. Доп. фигуры (лучник и т.п.) не атакуют. */
export function isSquareAttacked(board: Board, target: Pos, by: Color): boolean {
  // Пешки
  const pawnDir = by === 'w' ? 1 : -1 // атакующая пешка стоит на строке target.r + pawnDir
  for (const dc of [-1, 1]) {
    const p = pieceAt(board, { r: target.r + pawnDir, c: target.c + dc })
    if (p && p.color === by && p.type === 'p') return true
  }
  // Кони
  for (const o of KNIGHT_OFFS) {
    const p = pieceAt(board, { r: target.r + o.dr, c: target.c + o.dc })
    if (p && p.color === by && p.type === 'n') return true
  }
  // Король
  for (const o of KING_OFFS) {
    const p = pieceAt(board, { r: target.r + o.dr, c: target.c + o.dc })
    if (p && p.color === by && p.type === 'k') return true
  }
  // Слоны и ферзи
  for (const d of BISHOP_DIRS) {
    let r = target.r + d.dr, c = target.c + d.dc
    while (r >= 0 && r < N && c >= 0 && c < N) {
      const p = board[r][c]
      if (p) {
        if (p.color === by && (p.type === 'b' || p.type === 'q')) return true
        break
      }
      r += d.dr; c += d.dc
    }
  }
  // Ладьи и ферзи
  for (const d of ROOK_DIRS) {
    let r = target.r + d.dr, c = target.c + d.dc
    while (r >= 0 && r < N && c >= 0 && c < N) {
      const p = board[r][c]
      if (p) {
        if (p.color === by && (p.type === 'r' || p.type === 'q')) return true
        break
      }
      r += d.dr; c += d.dc
    }
  }
  return false
}

export function isKingInCheck(board: Board, color: Color): boolean {
  const k = findKing(board, color)
  if (!k) return false
  return isSquareAttacked(board, k, color === 'w' ? 'b' : 'w')
}

export { ROOK_DIRS, BISHOP_DIRS, KNIGHT_OFFS, KING_OFFS }
