import { describe, expect, it } from 'vitest'
import { applyAction, createGame } from '../src/engine/game'
import { legalMoves } from '../src/engine/moves'
import { emptyBoard, isKingInCheck } from '../src/engine/board'
import { computeStatus, insufficientMaterial } from '../src/engine/status'
import type { GameState, PieceType } from '../src/engine/types'
import { baseState, give, lcg, put, sq } from './helpers'

describe('базовые шахматы', () => {
  it('старт: 20 ходов у белых', () => {
    expect(legalMoves(createGame(), 'w')).toHaveLength(20)
  })

  it('дурацкий мат', () => {
    let s = createGame()
    s = applyAction(s, { type: 'move', move: { from: sq(6, 5), to: sq(5, 5) } }) // f3
    s = applyAction(s, { type: 'move', move: { from: sq(1, 4), to: sq(3, 4) } }) // e5
    s = applyAction(s, { type: 'move', move: { from: sq(6, 6), to: sq(4, 6) } }) // g4
    s = applyAction(s, { type: 'move', move: { from: sq(0, 3), to: sq(4, 7) } }) // Qh4#
    expect(s.status).toBe('checkmate')
    expect(s.winner).toBe('P2')
  })

  it('рокировка', () => {
    const s = baseState()
    put(s, 7, 4, 'w', 'k')
    put(s, 7, 7, 'w', 'r')
    put(s, 7, 0, 'w', 'r')
    put(s, 0, 4, 'b', 'k')
    put(s, 0, 7, 'b', 'r')
    s.castling = { w: { k: true, q: true }, b: { k: false, q: false } }
    const castle = legalMoves(s, 'w').find((m) => m.castle === 'k')
    expect(castle).toBeTruthy()
    const s2 = applyAction(s, { type: 'move', move: castle! })
    expect(s2.board[7][6]?.type).toBe('k')
    expect(s2.board[7][5]?.type).toBe('r')
    expect(s2.board[7][7]).toBeNull()
  })

  it('взятие на проходе', () => {
    const s = baseState()
    put(s, 7, 4, 'w', 'k')
    put(s, 0, 4, 'b', 'k')
    put(s, 3, 4, 'w', 'p') // e5
    put(s, 1, 3, 'b', 'p') // d7
    s.turn = 'P2'
    let s2 = applyAction(s, { type: 'move', move: { from: sq(1, 3), to: sq(3, 3) } })
    expect(s2.enPassant).toEqual({ r: 2, c: 3 })
    const ep = legalMoves(s2, 'w').find((m) => m.enPassant)
    expect(ep).toBeTruthy()
    s2 = applyAction(s2, { type: 'move', move: ep! })
    expect(s2.board[3][3]).toBeNull()
    expect(s2.board[2][3]?.type).toBe('p')
  })

  it('превращение', () => {
    const s = baseState()
    put(s, 7, 4, 'w', 'k')
    put(s, 0, 4, 'b', 'k')
    put(s, 1, 0, 'w', 'p') // a7
    s.turn = 'P1'
    const promo = legalMoves(s, 'w').find((m) => m.promo === 'q' && m.to.r === 0 && m.to.c === 0)
    expect(promo).toBeTruthy()
    // rng 0.3 → исход «обычное превращение»
    const s2 = applyAction(s, { type: 'move', move: promo! }, () => 0.3)
    expect(s2.board[0][0]?.type).toBe('q')
  })

  it('пат', () => {
    const s = baseState()
    put(s, 0, 0, 'b', 'k') // a8
    put(s, 2, 1, 'w', 'q') // b6
    put(s, 7, 4, 'w', 'k')
    s.turn = 'P2'
    expect(computeStatus(s, false)).toBe('stalemate')
  })

  it('недостаточно материала', () => {
    const s = baseState()
    put(s, 0, 0, 'b', 'k')
    put(s, 7, 4, 'w', 'k')
    put(s, 7, 2, 'w', 'b')
    s.turn = 'P1'
    expect(insufficientMaterial(s)).toBe(true)
    expect(computeStatus(s, false)).toBe('draw')
    give(s, 'P2', 'resurrection')
    expect(insufficientMaterial(s)).toBe(false)
    expect(computeStatus(s, false)).toBe('playing')
  })

  it('мат не засчитывается, если есть играбельная карта', () => {
    const s = baseState()
    put(s, 0, 0, 'b', 'k') // a8
    put(s, 1, 0, 'w', 'r') // a7
    put(s, 2, 1, 'w', 'q') // b6
    put(s, 7, 4, 'w', 'k')
    s.turn = 'P2'
    expect(isKingInCheck(s.board, 'b')).toBe(true)
    expect(computeStatus(s, false)).toBe('checkmate')
    give(s, 'P2', 'portal')
    expect(computeStatus(s, true)).toBe('playing')
  })

  it('жара ограничивает дальность хода', () => {
    const s = baseState()
    put(s, 7, 4, 'w', 'k')
    put(s, 0, 4, 'b', 'k')
    put(s, 7, 0, 'w', 'r') // a1
    const free = legalMoves(s, 'w').length
    s.effects.push({ kind: 'heat', side: 'w', turnsLeft: 2 })
    const slowed = legalMoves(s, 'w').length
    expect(slowed).toBeLessThan(free)
    // ладья может сходить максимум на 2 клетки
    const rookMoves = legalMoves(s, 'w').filter((m) => m.from.r === 7 && m.from.c === 0)
    expect(rookMoves).toHaveLength(4)
  })
})

describe('управление партией', () => {
  it('каденс выдачи карт: после 3-го своего хода', () => {
    let s = createGame()
    expect(s.hands.P1).toHaveLength(0)
    s = applyAction(s, { type: 'move', move: { from: sq(6, 4), to: sq(4, 4) } }) // e4
    s = applyAction(s, { type: 'move', move: { from: sq(1, 4), to: sq(3, 4) } }) // e5
    s = applyAction(s, { type: 'move', move: { from: sq(7, 6), to: sq(5, 5) } }) // Nf3
    expect(s.hands.P1).toHaveLength(0)
    s = applyAction(s, { type: 'move', move: { from: sq(0, 6), to: sq(2, 5) } }) // Nf6
    s = applyAction(s, { type: 'move', move: { from: sq(7, 5), to: sq(4, 2) } }) // Bc4
    expect(s.hands.P1).toHaveLength(1) // 3-й ход белых
    expect(s.hands.P2).toHaveLength(0)
  })

  it('блок пропускает ход соперника', () => {
    const s = baseState()
    put(s, 7, 4, 'w', 'k')
    put(s, 0, 0, 'b', 'k')
    put(s, 7, 0, 'w', 'r')
    put(s, 0, 7, 'b', 'r')
    put(s, 6, 0, 'w', 'p')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'block')
    const s2 = applyAction(s, {
      type: 'move',
      move: { from: sq(6, 0), to: sq(5, 0) },
      blockUid: uid,
    })
    expect(s2.turn).toBe('P1')
    expect(s2.effects.find((e) => e.kind === 'block')).toBeUndefined()
    expect(s2.hands.P1).toHaveLength(0)
  })

  it('reverse меняет стороны, карты остаются у игроков', () => {
    const s = baseState()
    put(s, 7, 4, 'w', 'k')
    put(s, 0, 4, 'b', 'k')
    put(s, 7, 0, 'w', 'r')
    put(s, 0, 7, 'b', 'r')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'reverse')
    give(s, 'P2', 'bomb')
    const s2 = applyAction(s, { type: 'card', uid, picks: [] }, lcg(1))
    expect(s2.sides.P1).toBe('b')
    expect(s2.sides.P2).toBe('w')
    expect(s2.turn).toBe('P2')
    expect(s2.hands.P1.map((c) => c.cardId)).toEqual([])
    expect(s2.hands.P2.map((c) => c.cardId)).toEqual(['bomb'])
    expect(s2.reverseUsed).toBe(true)
    expect(s2.board[7][4]?.color).toBe('b')
  })

  it('откат возвращает на 2 полухода и сгорает', () => {
    let s = createGame()
    s = applyAction(s, { type: 'move', move: { from: sq(6, 4), to: sq(4, 4) } })
    s = applyAction(s, { type: 'move', move: { from: sq(1, 4), to: sq(3, 4) } })
    s = applyAction(s, { type: 'move', move: { from: sq(7, 6), to: sq(5, 5) } })
    s = applyAction(s, { type: 'move', move: { from: sq(0, 6), to: sq(2, 5) } })
    const uid = give(s, 'P1', 'rewind')
    const s2 = applyAction(s, { type: 'card', uid, picks: [] }, lcg(2))
    expect(s2.plyCount).toBe(2)
    expect(s2.board[4][4]?.type).toBe('p')
    expect(s2.board[6][4]).toBeNull()
    expect(s2.board[7][6]?.type).toBe('n')
    expect(s2.hands.P1.some((c) => c.cardId === 'rewind')).toBe(false)
    expect(s2.turn).toBe('P1')
  })
})
