import { describe, expect, it } from 'vitest'
import { applyAction, createGame } from '../src/engine/game'
import { legalMoves } from '../src/engine/moves'
import { computeStatus } from '../src/engine/status'
import { anyPlayableCard, CARD_DEFS } from '../src/cards/registry'
import type { GameState, Pos } from '../src/engine/types'
import { baseState, give, lcg, put, sq } from './helpers'

function withKings(s: GameState): GameState {
  put(s, 7, 4, 'w', 'k')
  put(s, 0, 4, 'b', 'k')
  return s
}

const has = (list: Pos[] | null, r: number, c: number) => !!list?.some((p) => p.r === r && p.c === c)

describe('крестики-нолики', () => {
  it('карта запускает мини-игру, ход остаётся у сыгравшего', () => {
    const s = withKings(baseState())
    s.turn = 'P1'
    const uid = give(s, 'P1', 'tictactoe')
    const s2 = applyAction(s, { type: 'card', uid, picks: [] }, lcg(1))
    expect(s2.minigame?.xPlayer).toBe('P1')
    expect(s2.turn).toBe('P1')
    expect(s2.status).toBe('playing')
  })

  it('во время мини-игры шахматы и карты заблокированы', () => {
    const s = withKings(baseState())
    put(s, 6, 0, 'w', 'p')
    s.minigame = { kind: 'tictactoe', cells: Array(9).fill(null), xPlayer: 'P1' }
    expect(() => applyAction(s, { type: 'move', move: { from: sq(6, 0), to: sq(5, 0) } })).toThrow()
  })

  it('победитель берёт 2 карты, проигравший сбрасывает одну', () => {
    let s = withKings(baseState())
    s.turn = 'P1'
    give(s, 'P2', 'bomb')
    give(s, 'P2', 'portal')
    const uid = give(s, 'P1', 'tictactoe')
    s = applyAction(s, { type: 'card', uid, picks: [] }, lcg(2))
    // X: 0, 1, 2 — верхний ряд; O: 3, 4
    s = applyAction(s, { type: 'ttt', cell: 0 }, lcg(2))
    expect(s.turn).toBe('P2')
    s = applyAction(s, { type: 'ttt', cell: 3 }, lcg(2))
    s = applyAction(s, { type: 'ttt', cell: 1 }, lcg(2))
    s = applyAction(s, { type: 'ttt', cell: 4 }, lcg(2))
    s = applyAction(s, { type: 'ttt', cell: 2 }, lcg(2))
    expect(s.minigame).toBeNull()
    expect(s.hands.P1).toHaveLength(2)
    expect(s.hands.P2).toHaveLength(1)
    // Последний знак поставил P1 — шахматный ход переходит к P2
    expect(s.turn).toBe('P2')
  })

  it('нельзя ставить в занятую клетку', () => {
    const s = withKings(baseState())
    s.minigame = { kind: 'tictactoe', cells: ['X', null, null, null, null, null, null, null, null], xPlayer: 'P1' }
    s.turn = 'P2'
    expect(() => applyAction(s, { type: 'ttt', cell: 0 })).toThrow()
  })
})

describe('Хог райдер', () => {
  it('сносит ладью в зоне досягаемости и не достаёт дальнюю', () => {
    const s = withKings(baseState())
    put(s, 4, 2, 'b', 'r') // 4-й ряд от края белых — достаёт
    put(s, 0, 0, 'b', 'r') // свой край чёрных — далеко
    put(s, 5, 6, 'b', 'n') // конь — не постройка
    s.turn = 'P1'
    const targets = CARD_DEFS.hogRider.targets(s, 0, [])
    expect(has(targets, 4, 2)).toBe(true)
    expect(has(targets, 0, 0)).toBe(false)
    expect(has(targets, 5, 6)).toBe(false)
    const uid = give(s, 'P1', 'hogRider')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 4, c: 2 }] }, lcg(3))
    expect(s2.board[4][2]).toBeNull()
    expect(s2.graveyard.b.map((p) => p.type)).toEqual(['r'])
  })
})

describe('Томми Версетти', () => {
  it('перекупает коня, но не ферзя и не пешку у превращения', () => {
    const s = withKings(baseState())
    put(s, 3, 3, 'b', 'n')
    put(s, 2, 2, 'b', 'q')
    put(s, 1, 6, 'b', 'p') // для белых — в шаге от 8-й горизонтали
    s.turn = 'P1'
    const targets = CARD_DEFS.tommy.targets(s, 0, [])
    expect(has(targets, 3, 3)).toBe(true)
    expect(has(targets, 2, 2)).toBe(false)
    expect(has(targets, 1, 6)).toBe(false)
    const uid = give(s, 'P1', 'tommy')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 3, c: 3 }] }, lcg(4))
    expect(s2.board[3][3]?.color).toBe('w')
  })

  it('нельзя перекупить фигуру, если она тут же даст шах', () => {
    const s = withKings(baseState())
    put(s, 2, 3, 'b', 'n') // конь d6 после перекупки бьёт e8
    s.turn = 'P1'
    expect(CARD_DEFS.tommy.canPlay(s, [{ r: 2, c: 3 }], lcg(5))).toBe(false)
  })
})

describe('Макс Ферстаппен', () => {
  it('фигура обгоняет вперёд сквозь всех на пустую клетку', () => {
    const s = withKings(baseState())
    put(s, 7, 0, 'w', 'r')
    put(s, 6, 0, 'w', 'p')
    put(s, 4, 0, 'b', 'p')
    s.turn = 'P1'
    const cells = CARD_DEFS.verstappen.targets(s, 1, [{ r: 7, c: 0 }])
    expect(has(cells, 5, 0)).toBe(true)
    expect(has(cells, 3, 0)).toBe(true) // за чёрной пешкой
    expect(has(cells, 6, 0)).toBe(false) // занято
    const uid = give(s, 'P1', 'verstappen')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 7, c: 0 }, { r: 3, c: 0 }] }, lcg(6))
    expect(s2.board[3][0]?.type).toBe('r')
    expect(s2.board[7][0]).toBeNull()
  })

  it('обгон не может закончиться шахом', () => {
    const s = withKings(baseState())
    put(s, 7, 4 - 1, 'w', 'r') // d1, вертикаль d
    put(s, 0, 3, 'b', 'p') // чтобы на d8 было занято нельзя — проверяем d-вертикаль
    s.turn = 'P1'
    put(s, 7, 5, 'w', 'q') // f1: обгон на f7 → шах королю e8
    expect(CARD_DEFS.verstappen.canPlay(s, [{ r: 7, c: 5 }, { r: 1, c: 5 }], lcg(7))).toBe(false)
  })
})

describe('BMW M3 GTR', () => {
  it('сбивает до двух и паркуется перед ладьёй', () => {
    const s = withKings(baseState())
    put(s, 4, 1, 'b', 'p')
    put(s, 4, 3, 'b', 'n')
    put(s, 4, 5, 'b', 'p') // третий — уже не достанется
    s.turn = 'P1'
    const uid = give(s, 'P1', 'nfsCar')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 4, c: 0 }] }, lcg(8))
    expect(s2.graveyard.b).toHaveLength(2)
    expect(s2.board[4][3]?.type).toBe('car')
    expect(s2.board[4][5]?.type).toBe('p')
  })

  it('тормозит перед тяжёлой фигурой', () => {
    const s = withKings(baseState())
    put(s, 3, 3, 'b', 'r')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'nfsCar')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 3, c: 0 }] }, lcg(9))
    expect(s2.board[3][2]?.type).toBe('car')
    expect(s2.board[3][3]?.type).toBe('r')
    expect(s2.graveyard.b).toHaveLength(0)
  })
})

describe('Гаишник', () => {
  it('замораживает фигуру на 2 хода соперника и эвакуирует машины', () => {
    let s = withKings(baseState())
    put(s, 0, 0, 'b', 'r')
    put(s, 1, 7, 'b', 'p')
    put(s, 5, 5, 'w', 'car')
    put(s, 6, 0, 'w', 'p')
    put(s, 6, 1, 'w', 'p')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'gai')
    s = applyAction(s, { type: 'card', uid, picks: [{ r: 0, c: 0 }] }, lcg(10))
    expect(s.board[5][5]).toBeNull()
    const rookMoves = () => legalMoves(s, 'b').filter((m) => m.from.r === 0 && m.from.c === 0)
    expect(rookMoves()).toHaveLength(0)
    s = applyAction(s, { type: 'move', move: { from: sq(1, 7), to: sq(2, 7) } }, lcg(10))
    s = applyAction(s, { type: 'move', move: { from: sq(6, 0), to: sq(5, 0) } }, lcg(10))
    expect(rookMoves()).toHaveLength(0) // второй ход соперника — всё ещё стоит
    s = applyAction(s, { type: 'move', move: { from: sq(2, 7), to: sq(3, 7) } }, lcg(10))
    s = applyAction(s, { type: 'move', move: { from: sq(6, 1), to: sq(5, 1) } }, lcg(10))
    expect(rookMoves().length).toBeGreaterThan(0)
  })

  it('короля тормозить нельзя', () => {
    const s = withKings(baseState())
    s.turn = 'P1'
    expect(has(CARD_DEFS.gai.targets(s, 0, []), 0, 4)).toBe(false)
  })
})

describe('мат и карты', () => {
  it('«Жара» в руке не спасает от мата', () => {
    const s = baseState()
    put(s, 0, 0, 'b', 'k')
    put(s, 1, 0, 'w', 'q')
    put(s, 2, 1, 'w', 'k')
    s.turn = 'P2'
    give(s, 'P2', 'heat')
    expect(anyPlayableCard(s, 'P2')).toBe(false)
    expect(computeStatus(s, () => anyPlayableCard(s, 'P2'))).toBe('checkmate')
  })

  it('«Лук», который снимает атакующего ферзя, спасает', () => {
    const s = baseState()
    put(s, 0, 0, 'b', 'k')
    put(s, 1, 1, 'w', 'q')
    put(s, 2, 2, 'w', 'k')
    put(s, 4, 1, 'b', 'r') // ладья b4 может выстрелить вверх по b-вертикали в ферзя b7
    s.turn = 'P2'
    give(s, 'P2', 'bow')
    expect(anyPlayableCard(s, 'P2')).toBe(true)
  })

  it('новые карты попадают в колоду', () => {
    const s = createGame()
    expect(Object.keys(CARD_DEFS)).toHaveLength(26)
    expect(s.minigame).toBeNull()
  })
})
