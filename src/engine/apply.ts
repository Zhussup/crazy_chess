import type { GameState, Move, Piece, Pos } from './types'

export function homeRow(color: 'w' | 'b'): number {
  return color === 'w' ? 7 : 0
}

/** Убрать фигуру с доски в кладбище (без учёта правил). */
export function capturePiece(state: GameState, pos: Pos): Piece | null {
  const piece = state.board[pos.r][pos.c]
  if (!piece) return null
  state.board[pos.r][pos.c] = null
  state.graveyard[piece.color].push({ ...piece })
  syncCastling(state)
  return piece
}

/** Поставить фигуру на доску (перезаписывает клетку). */
export function placePiece(state: GameState, pos: Pos, piece: Piece): void {
  state.board[pos.r][pos.c] = { ...piece }
  syncCastling(state)
}

/** Переместить фигуру (с пометкой moved). */
export function relocatePiece(state: GameState, from: Pos, to: Pos): void {
  const piece = state.board[from.r][from.c]
  if (!piece) return
  state.board[from.r][from.c] = null
  state.board[to.r][to.c] = { ...piece, moved: true }
  syncCastling(state)
}

/** Поменять две фигуры местами. */
export function swapPieces(state: GameState, a: Pos, b: Pos): void {
  const pa = state.board[a.r][a.c]
  const pb = state.board[b.r][b.c]
  state.board[a.r][a.c] = pb ? { ...pb, moved: true } : null
  state.board[b.r][b.c] = pa ? { ...pa, moved: true } : null
  syncCastling(state)
}

/** Пересчитать права рокировки по фактическому положению короля и ладей. */
export function syncCastling(state: GameState): void {
  for (const color of ['w', 'b'] as const) {
    const row = homeRow(color)
    const king = state.board[row][4]
    const kingOk = !!king && king.type === 'k' && king.color === color && !king.moved
    const kRook = state.board[row][7]
    const qRook = state.board[row][0]
    state.castling[color] = {
      k: kingOk && !!kRook && kRook.type === 'r' && kRook.color === color && !kRook.moved,
      q: kingOk && !!qRook && qRook.type === 'r' && qRook.color === color && !qRook.moved,
    }
  }
}

/** Применить ход к состоянию (мутация). */
export function applyMoveInPlace(state: GameState, move: Move): void {
  const piece = state.board[move.from.r][move.from.c]
  if (!piece) return

  // Взятие на проходе
  if (move.enPassant) {
    const captured = state.board[move.from.r][move.to.c]
    if (captured) {
      state.board[move.from.r][move.to.c] = null
      state.graveyard[captured.color].push({ ...captured })
    }
  }

  const target = state.board[move.to.r][move.to.c]
  if (target) state.graveyard[target.color].push({ ...target })

  state.board[move.from.r][move.from.c] = null
  const moved: Piece = { ...piece, moved: true }
  if (move.promo && piece.type === 'p') moved.type = move.promo
  state.board[move.to.r][move.to.c] = moved

  // Ладья при рокировке
  if (move.castle) {
    const row = homeRow(piece.color)
    if (move.castle === 'k') {
      const rook = state.board[row][7]
      state.board[row][7] = null
      if (rook) state.board[row][5] = { ...rook, moved: true }
    } else {
      const rook = state.board[row][0]
      state.board[row][0] = null
      if (rook) state.board[row][3] = { ...rook, moved: true }
    }
  }

  // Взятие на проходе доступно только сразу после двойного хода пешки
  state.enPassant = null
  if (piece.type === 'p' && Math.abs(move.to.r - move.from.r) === 2) {
    state.enPassant = { r: (move.to.r + move.from.r) / 2, c: move.to.c }
  }

  syncCastling(state)
}
