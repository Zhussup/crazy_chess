import { createGame, snapshot } from '../src/engine/game'
import { emptyBoard } from '../src/engine/board'
import type { CardId, GameState, PieceType } from '../src/engine/types'

export function baseState(): GameState {
  const s = createGame()
  s.board = emptyBoard()
  s.hands = { P1: [], P2: [] }
  s.castling = { w: { k: false, q: false }, b: { k: false, q: false } }
  s.graveyard = { w: [], b: [] }
  s.effects = []
  s.history = [snapshot(s)]
  s.status = 'playing'
  return s
}

export function put(
  s: GameState,
  r: number,
  c: number,
  color: 'w' | 'b',
  type: PieceType,
  extra: Record<string, unknown> = {},
): void {
  s.board[r][c] = { id: `${color}_${type}_${r}_${c}`, color, type, ...extra }
}

export function give(s: GameState, player: 'P1' | 'P2', cardId: CardId): string {
  const uid = `t_${cardId}_${Math.random().toString(36).slice(2)}`
  s.hands[player].push({ uid, cardId })
  return uid
}

export function lcg(seed: number): () => number {
  let x = seed >>> 0
  return () => {
    x = (x * 1664525 + 1013904223) >>> 0
    return x / 4294967296
  }
}

export const sq = (r: number, c: number) => ({ r, c })
