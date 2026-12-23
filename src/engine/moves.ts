import {
  isKingInCheck, isSquareAttacked, pieceAt, findKing,
  ROOK_DIRS, BISHOP_DIRS, KNIGHT_OFFS, KING_OFFS, inB, cloneBoard,
} from './board'
import type { Board, Color, GameState, Move, Piece, Pos } from './types'

/** Ограничение скорости от «Жары»: не дальше 2 клеток за ход. */
export function heatLimit(state: GameState, color: Color): number {
  const heat = state.effects.find((e) => e.kind === 'heat' && e.side === color)
  return heat ? 2 : 8
}

/** Id фигур, которые сейчас не могут ходить (Гаишник). */
export function frozenIds(state: GameState): Set<string> {
  const ids = new Set<string>()
  for (const e of state.effects) if (e.kind === 'frozen') ids.add(e.pieceId)
  return ids
}

/** Симуляция хода только на доске (для проверки шаха). */
export function simulateMoveOnBoard(state: GameState, move: Move): Board {
  const b = cloneBoard(state.board)
  const piece = b[move.from.r][move.from.c]
  if (!piece) return b
  b[move.from.r][move.from.c] = null
  if (move.enPassant) {
    b[move.from.r][move.to.c] = null
  }
  const moved: Piece = { ...piece }
  if (move.promo && piece.type === 'p') moved.type = move.promo
  b[move.to.r][move.to.c] = moved
  if (move.castle) {
    const homeRow = piece.color === 'w' ? 7 : 0
    if (move.castle === 'k') {
      const rook = b[homeRow][7]
      b[homeRow][7] = null
      if (rook) b[homeRow][5] = { ...rook }
    } else {
      const rook = b[homeRow][0]
      b[homeRow][0] = null
      if (rook) b[homeRow][3] = { ...rook }
    }
  }
  return b
}

export function moveLeavesKingSafe(state: GameState, move: Move, color: Color): boolean {
  const b = simulateMoveOnBoard(state, move)
  return !isKingInCheck(b, color)
}

function pushRay(
  out: Move[], board: Board, from: Pos, color: Color, dirs: { dr: number; dc: number }[], maxDist: number,
) {
  for (const d of dirs) {
    let r = from.r + d.dr
    let c = from.c + d.dc
    let dist = 1
    while (dist <= maxDist && r >= 0 && r < 8 && c >= 0 && c < 8) {
      const target = board[r][c]
      if (!target) {
        out.push({ from, to: { r, c } })
      } else {
        if (target.color !== color) out.push({ from, to: { r, c } })
        break
      }
      r += d.dr
      c += d.dc
      dist++
    }
  }
}

export function pseudoMoves(state: GameState, color: Color): Move[] {
  const board = state.board
  const out: Move[] = []
  const maxRay = heatLimit(state, color)
  const frozen = frozenIds(state)

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c]
      if (!piece || piece.color !== color) continue
      if (frozen.has(piece.id)) continue
      const from = { r, c }

      if (piece.type === 'p') {
        const dir = color === 'w' ? -1 : 1
        const startRow = color === 'w' ? 6 : 1
        const promoRow = color === 'w' ? 0 : 7
        const one = { r: r + dir, c }
        if (inB(one) && !board[one.r][one.c]) {
          if (one.r === promoRow) {
            for (const pr of ['q', 'r', 'b', 'n'] as const)
              out.push({ from, to: one, promo: pr })
          } else {
            out.push({ from, to: one })
            const two = { r: r + 2 * dir, c }
            if (r === startRow && !board[two.r][two.c]) out.push({ from, to: two })
          }
        }
        for (const dc of [-1, 1]) {
          const cap = { r: r + dir, c: c + dc }
          if (!inB(cap)) continue
          const target = board[cap.r][cap.c]
          if (target && target.color !== color) {
            if (cap.r === promoRow) {
              for (const pr of ['q', 'r', 'b', 'n'] as const)
                out.push({ from, to: cap, promo: pr })
            } else {
              out.push({ from, to: cap })
            }
          } else if (state.enPassant && state.enPassant.r === cap.r && state.enPassant.c === cap.c) {
            out.push({ from, to: cap, enPassant: true })
          }
        }
      } else if (piece.type === 'n') {
        for (const o of KNIGHT_OFFS) {
          const to = { r: r + o.dr, c: c + o.dc }
          if (!inB(to)) continue
          const t = board[to.r][to.c]
          if (!t || t.color !== color) out.push({ from, to })
        }
      } else if (piece.type === 'b') {
        pushRay(out, board, from, color, BISHOP_DIRS, maxRay)
      } else if (piece.type === 'r') {
        pushRay(out, board, from, color, ROOK_DIRS, maxRay)
      } else if (piece.type === 'q') {
        pushRay(out, board, from, color, [...ROOK_DIRS, ...BISHOP_DIRS], maxRay)
      } else if (piece.type === 'k') {
        for (const o of KING_OFFS) {
          const to = { r: r + o.dr, c: c + o.dc }
          if (!inB(to)) continue
          const t = board[to.r][to.c]
          if (!t || t.color !== color) out.push({ from, to })
        }
        // Рокировка
        const homeRow = color === 'w' ? 7 : 0
        if (r === homeRow && c === 4 && !isKingInCheck(board, color)) {
          const rights = state.castling[color]
          if (rights.k) {
            const rook = board[homeRow][7]
            if (
              rook && rook.type === 'r' && rook.color === color && !frozen.has(rook.id) &&
              !board[homeRow][5] && !board[homeRow][6] &&
              !isSquareAttacked(board, { r: homeRow, c: 5 }, color === 'w' ? 'b' : 'w') &&
              !isSquareAttacked(board, { r: homeRow, c: 6 }, color === 'w' ? 'b' : 'w')
            ) {
              out.push({ from, to: { r: homeRow, c: 6 }, castle: 'k' })
            }
          }
          if (rights.q) {
            const rook = board[homeRow][0]
            if (
              rook && rook.type === 'r' && rook.color === color && !frozen.has(rook.id) &&
              !board[homeRow][3] && !board[homeRow][2] && !board[homeRow][1] &&
              !isSquareAttacked(board, { r: homeRow, c: 3 }, color === 'w' ? 'b' : 'w') &&
              !isSquareAttacked(board, { r: homeRow, c: 2 }, color === 'w' ? 'b' : 'w')
            ) {
              out.push({ from, to: { r: homeRow, c: 2 }, castle: 'q' })
            }
          }
        }
      }
      // Доп. фигуры (archer, creeper, tower, soldier, cube) не ходят сами
    }
  }
  return out
}

export function legalMoves(state: GameState, color: Color): Move[] {
  return pseudoMoves(state, color).filter((m) => moveLeavesKingSafe(state, m, color))
}

export function legalMovesFrom(state: GameState, color: Color, from: Pos): Move[] {
  return legalMoves(state, color).filter((m) => m.from.r === from.r && m.from.c === from.c)
}

/** Есть ли у цвета хоть один легальный ход. */
export function hasAnyLegalMove(state: GameState, color: Color): boolean {
  return legalMoves(state, color).length > 0
}

export function kingPos(board: Board, color: Color): Pos | null {
  return findKing(board, color)
}

/** Проверка, что ход существует в списке легальных (учитывая promo). */
export function isLegalMove(state: GameState, move: Move, color: Color): boolean {
  return legalMoves(state, color).some(
    (m) =>
      m.from.r === move.from.r && m.from.c === move.from.c &&
      m.to.r === move.to.r && m.to.c === move.to.c &&
      (m.promo ?? 'q') === (move.promo ?? 'q') &&
      !!m.castle === !!move.castle && (m.castle ?? '') === (move.castle ?? ''),
  )
}
