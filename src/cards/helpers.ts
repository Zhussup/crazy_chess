import { allPieces, emptyCells, inB, isKingInCheck, pieceAt } from '../engine/board'
import { capturePiece } from '../engine/apply'
import { TRADE_VALUES } from '../engine/types'
import type { Board, Color, GameState, Piece, PieceType, Pos } from '../engine/types'

let seq = 0

export function uid(prefix = 'id'): string {
  seq += 1
  return `${prefix}${seq}`
}

export function makePiece(color: Color, type: PieceType, extra: Partial<Piece> = {}): Piece {
  return { id: uid(type), color, type, ...extra }
}

export const ownColor = (s: GameState): Color => s.sides[s.turn]
export const enemyColor = (s: GameState): Color => (ownColor(s) === 'w' ? 'b' : 'w')

export const chebyshev = (a: Pos, b: Pos): number =>
  Math.max(Math.abs(a.r - b.r), Math.abs(a.c - b.c))

/** Активные башни (пока стоит таймер). */
export function activeTowers(state: GameState): { pos: Pos; piece: Piece }[] {
  return allPieces(state.board)
    .filter(({ piece }) => piece.type === 'tower' && (piece.towerTurns ?? 0) > 0)
    .map(({ pos, piece }) => ({ pos, piece }))
}

/** Защищена ли фигура картой Башни (зона действия 3×3 своего цвета). */
export function isImmune(state: GameState, pos: Pos): boolean {
  const piece = pieceAt(state.board, pos)
  if (!piece) return false
  for (const tower of activeTowers(state)) {
    if (tower.piece.color !== piece.color) continue
    if (chebyshev(tower.pos, pos) <= 1) return true
  }
  return false
}

export function ownKingSafe(state: GameState, color: Color): boolean {
  return !isKingInCheck(state.board, color)
}

export function bothKingsSafe(state: GameState): boolean {
  return ownKingSafe(state, 'w') && ownKingSafe(state, 'b')
}

/** Удаление фигур: свой король должен быть в безопасности, чужой шах разрешён. */
export function removalOk(state: GameState, mover: Color): boolean {
  return ownKingSafe(state, mover)
}

/** Перемещение/обмен: ни один король не под шахом. */
export function relocationOk(state: GameState): boolean {
  return bothKingsSafe(state)
}

export function removeAt(state: GameState, pos: Pos): Piece | null {
  if (!inB(pos) || !pieceAt(state.board, pos)) return null
  return capturePiece(state, pos)
}

export function isTradeValue(type: PieceType): boolean {
  return TRADE_VALUES[type] !== undefined
}

export function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)]
}

export function shuffle<T>(rng: () => number, arr: T[]): T[] {
  const a = [...arr]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export function cloneState(state: GameState): GameState {
  return structuredClone(state)
}

export function emptyCellsWhere(board: Board, pred: (p: Pos) => boolean): Pos[] {
  return emptyCells(board).filter(pred)
}

/** Проверка: постановка фигуры на клетку не оставляет своего короля под шахом. */
export function placementKeepsKingSafe(state: GameState, cell: Pos, type: PieceType): boolean {
  const color = ownColor(state)
  const c = structuredClone(state)
  c.board[cell.r][cell.c] = { id: 'probe', color, type, moved: true }
  return !isKingInCheck(c.board, color)
}

/** Есть ли хоть одна клетка, куда можно поставить фигуру без шаха себе. */
export function placementPlayable(state: GameState, type: PieceType): boolean {
  const color = ownColor(state)
  const empties = emptyCells(state.board)
  if (!empties.length) return false
  if (!isKingInCheck(state.board, color)) return true
  return empties.some((p) => placementKeepsKingSafe(state, p, type))
}

/** Половина доски игрока относительно его короля (корректно после Reverse). */
export function ownHalfOf(state: GameState, color: Color, p: Pos): boolean {
  const king = allPieces(state.board).find(({ piece }) => piece.type === 'k' && piece.color === color)
  if (!king) return ownHalf(color, p)
  return king.pos.r >= 4 ? p.r >= 4 : p.r <= 3
}

/** Ряд «своего края» доски: определяется по положению своего короля (верно после Reverse). */
export function ownEdgeRow(state: GameState, color: Color): number {
  const king = allPieces(state.board).find(({ piece }) => piece.type === 'k' && piece.color === color)
  if (!king) return color === 'w' ? 7 : 0
  return king.pos.r >= 4 ? 7 : 0
}

/** Направление «вперёд» (к сопернику) по строкам: -1 или +1. */
export function forwardDir(state: GameState, color: Color): number {
  return ownEdgeRow(state, color) === 7 ? -1 : 1
}

/** Ряд превращения пешек цвета color (по правилам — фиксирован цветом). */
export function promoRowOf(color: Color): number {
  return color === 'w' ? 0 : 7
}

export function ownHalf(color: Color, p: Pos): boolean {
  return color === 'w' ? p.r >= 4 : p.r <= 3
}

export function promoRank(r: number): boolean {
  return r === 0 || r === 7
}

/** Направления в 8 сторон как смещения. */
export const DIRS8 = [
  { dr: -1, dc: 0 }, { dr: 1, dc: 0 }, { dr: 0, dc: -1 }, { dr: 0, dc: 1 },
  { dr: -1, dc: -1 }, { dr: -1, dc: 1 }, { dr: 1, dc: -1 }, { dr: 1, dc: 1 },
]

export function normDir(from: Pos, to: Pos): { dr: number; dc: number } | null {
  const dr = Math.sign(to.r - from.r)
  const dc = Math.sign(to.c - from.c)
  if (dr === 0 && dc === 0) return null
  if (dr !== 0 && dc !== 0 && Math.abs(to.r - from.r) !== Math.abs(to.c - from.c)) return null
  return { dr, dc }
}

export function samePos(a: Pos, b: Pos): boolean {
  return a.r === b.r && a.c === b.c
}
