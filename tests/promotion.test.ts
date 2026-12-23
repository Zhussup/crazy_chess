import { describe, expect, it } from 'vitest'
import { applyAction } from '../src/engine/game'
import { isKingInCheck } from '../src/engine/board'
import type { GameState } from '../src/engine/types'
import { baseState, put, sq } from './helpers'

/** Белая пешка a7 готова превратиться на a8. */
function ready(): GameState {
  const s = baseState()
  put(s, 7, 7, 'w', 'k') // h1
  put(s, 0, 7, 'b', 'k') // h8
  put(s, 1, 0, 'w', 'p') // a7
  s.turn = 'P1'
  return s
}

const promote = (s: GameState, roll: number) =>
  applyAction(s, { type: 'move', move: { from: sq(1, 0), to: sq(0, 0), promo: 'q' } }, () => roll)

const count = (s: GameState, color: 'w' | 'b', type: string) =>
  s.board.flat().filter((p) => p?.color === color && p.type === type).length

describe('случайное превращение пешки', () => {
  it('откат: пешка улетает на свою стартовую горизонталь', () => {
    const s2 = promote(ready(), 0.0)
    expect(s2.board[0][0]).toBeNull()
    expect(s2.board[6][0]?.type).toBe('p')
    expect(s2.board[6][0]?.color).toBe('w')
    expect(s2.log.some((e) => e.text.includes('обратно'))).toBe(true)
  })

  it('откат: если клетка занята — ближайшая свободная на той же горизонтали', () => {
    const s = ready()
    put(s, 6, 0, 'w', 'n')
    const s2 = promote(s, 0.0)
    expect(s2.board[6][1]?.type).toBe('p')
  })

  it('обычное: появляется выбранная фигура', () => {
    const s2 = promote(ready(), 0.3)
    expect(s2.board[0][0]?.type).toBe('q')
  })

  it('рой: пять пешек вокруг, ни одной на крайних горизонталях', () => {
    const s2 = promote(ready(), 0.6)
    expect(s2.board[0][0]).toBeNull()
    expect(count(s2, 'w', 'p')).toBe(5)
    for (const r of [0, 7]) {
      expect(s2.board[r].some((p) => p?.type === 'p')).toBe(false)
    }
    // ближайшие клетки: вторая горизонталь сверху
    expect(s2.board[1][0]?.type).toBe('p')
    expect(s2.board[1][1]?.type).toBe('p')
  })

  it('бильярд: пешка становится шаром и сбивает лёгкие фигуры', () => {
    const s = ready()
    // Шар из a8; при rng 0.9 угол ≈ 324° — летит вправо-вверх и отражается от верхнего края
    for (let c = 1; c < 7; c++) put(s, 1, c, 'b', 'p')
    for (let c = 1; c < 7; c++) put(s, 0, c, 'b', 'n')
    const s2 = promote(s, 0.9)
    expect(s2.board[0][0]).toBeNull()
    expect(s2.log.some((e) => e.text.includes('БИЛЬЯРД'))).toBe(true)
    expect(s2.graveyard.b.length).toBeGreaterThan(0)
  })

  it('исход, оставляющий короля под шахом, заменяется другим', () => {
    // Какой бы исход ни выпал, итоговая позиция не может оставить своего короля под шахом.
    const s = baseState()
    put(s, 7, 0, 'w', 'k') // a1
    put(s, 0, 7, 'b', 'k') // h8
    put(s, 1, 1, 'w', 'p') // b7
    put(s, 0, 0, 'b', 'r') // a8
    put(s, 0, 2, 'b', 'n') // c8 — взятие с превращением
    put(s, 6, 0, 'w', 'p') // a2 закрывает короля от ладьи
    s.turn = 'P1'
    for (const roll of [0.0, 0.3, 0.6, 0.9]) {
      const s2 = applyAction(s, { type: 'move', move: { from: sq(1, 1), to: sq(0, 2), promo: 'q' } }, () => roll)
      expect(isKingInCheck(s2.board, 'w')).toBe(false)
    }
  })
})
