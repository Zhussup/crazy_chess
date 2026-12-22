import { describe, expect, it } from 'vitest'
import { applyAction } from '../src/engine/game'
import { isKingInCheck } from '../src/engine/board'
import { CARD_DEFS } from '../src/cards/registry'
import { simulateBilliard } from '../src/cards/billiardSim'
import { baseState, give, lcg, put, sq } from './helpers'
import type { Board, GameState, Piece, Pos } from '../src/engine/types'

function withKings(s: GameState): GameState {
  put(s, 7, 4, 'w', 'k') // e1
  put(s, 0, 4, 'b', 'k') // e8
  put(s, 7, 0, 'w', 'r') // a1
  put(s, 0, 0, 'b', 'r') // a8
  return s
}

describe('карты', () => {
  it('бомба никогда не убивает короля и ферзя', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const s = withKings(baseState())
      put(s, 0, 3, 'b', 'q')
      put(s, 1, 1, 'b', 'p')
      put(s, 1, 2, 'b', 'p')
      put(s, 0, 1, 'b', 'n')
      s.turn = 'P1'
      const uid = give(s, 'P1', 'bomb')
      const s2 = applyAction(s, { type: 'card', uid, picks: [] }, lcg(seed))
      expect(s2.board[0][4]?.type).toBe('k')
      expect(s2.board[0][3]?.type).toBe('q')
      expect(s2.graveyard.b.length).toBeGreaterThanOrEqual(1)
      expect(s2.graveyard.b.length).toBeLessThanOrEqual(2)
      expect(s2.graveyard.b.every((p) => p.type === 'p' || p.type === 'n' || p.type === 'b')).toBe(true)
      expect(s2.graveyard.w).toHaveLength(0)
    }
  })

  it('портал не трогает королей, не ставит шах, не кидает пешки на край', () => {
    const s = withKings(baseState())
    put(s, 7, 1, 'w', 'n')
    put(s, 1, 0, 'w', 'p')
    s.turn = 'P1'
    const def = CARD_DEFS.portal
    const knightDests = def.targets(s, 1, [{ r: 7, c: 1 }]) as Pos[]
    expect(knightDests.some((p) => p.r === 0 && p.c === 4)).toBe(false)
    expect(knightDests.some((p) => p.r === 7 && p.c === 4)).toBe(false)
    const pawnDests = def.targets(s, 1, [{ r: 1, c: 0 }]) as Pos[]
    expect(pawnDests.some((p) => p.r === 0)).toBe(false)
    expect(pawnDests.some((p) => p.r === 7)).toBe(false)
    // Портал ладьи на e2 дал бы шах чёрному королю — запрещено
    expect(def.canPlay(s, [{ r: 7, c: 0 }, { r: 6, c: 4 }], lcg(1))).toBe(false)
    // Обмен ферзями/фигурами без шаха разрешён
    expect(def.canPlay(s, [{ r: 7, c: 0 }, { r: 5, c: 0 }], lcg(1))).toBe(true)
  })

  it('портал не трогает фигуры в зоне башни', () => {
    const s = withKings(baseState())
    put(s, 6, 4, 'w', 'tower', { towerTurns: 4 })
    put(s, 6, 3, 'w', 'n')
    s.turn = 'P1'
    const sources = CARD_DEFS.portal.targets(s, 0, []) as Pos[]
    expect(sources.some((p) => p.r === 6 && p.c === 3)).toBe(false)
  })

  it('динозавр ест пешек и одного слона', () => {
    const s = withKings(baseState())
    put(s, 1, 3, 'b', 'p')
    put(s, 2, 3, 'b', 'p')
    put(s, 3, 3, 'b', 'b')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'dinosaur')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 0, c: 3 }] }, lcg(3))
    expect(s2.graveyard.b).toHaveLength(3)
    expect(s2.board[1][3]).toBeNull()
    expect(s2.board[3][3]).toBeNull()
  })

  it('динозавр останавливается перед ладьёй', () => {
    const s = withKings(baseState())
    put(s, 1, 3, 'b', 'p')
    put(s, 2, 3, 'b', 'r')
    put(s, 3, 3, 'b', 'p')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'dinosaur')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 0, c: 3 }] }, lcg(3))
    expect(s2.graveyard.b).toHaveLength(1)
    expect(s2.board[2][3]?.type).toBe('r')
    expect(s2.board[3][3]?.type).toBe('p')
  })

  it('эль примо убивает пешку и расталкивает остальных', () => {
    const s = withKings(baseState())
    put(s, 2, 2, 'b', 'p')
    put(s, 3, 3, 'w', 'n')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'elPrimo')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 2, c: 2 }] }, lcg(4))
    expect(s2.graveyard.b.map((p) => p.type)).toEqual(['p'])
    const knightInside =
      s2.board[2][2]?.type === 'n' || s2.board[2][3]?.type === 'n' ||
      s2.board[3][2]?.type === 'n' || s2.board[3][3]?.type === 'n'
    expect(knightInside).toBe(false)
  })

  it('лучница стреляет на 3 клетки и остаётся на доске', () => {
    const s = withKings(baseState())
    put(s, 5, 3, 'b', 'p')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'archer')
    const s2 = applyAction(s, {
      type: 'card', uid, picks: [{ r: 5, c: 0 }, { r: 5, c: 1 }],
    }, lcg(5))
    expect(s2.board[5][3]).toBeNull()
    expect(s2.board[5][0]?.type).toBe('archer')
    expect(s2.graveyard.b).toHaveLength(1)
  })

  it('лук стреляет по прямой через всю доску', () => {
    const s = withKings(baseState())
    put(s, 7, 3, 'b', 'n')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'bow')
    const s2 = applyAction(s, {
      type: 'card', uid, picks: [{ r: 7, c: 0 }, { r: 7, c: 1 }],
    }, lcg(6))
    expect(s2.board[7][3]).toBeNull()
    expect(s2.graveyard.b.map((p) => p.type)).toEqual(['n'])
  })

  it('три хода: фигура делает 3 подсхода', () => {
    const s = withKings(baseState())
    put(s, 7, 6, 'w', 'n')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'tripleMove')
    const s2 = applyAction(s, {
      type: 'card', uid,
      picks: [{ r: 7, c: 6 }, { r: 5, c: 5 }, { r: 3, c: 6 }, { r: 1, c: 7 }],
    }, lcg(7))
    expect(s2.board[1][7]?.type).toBe('n')
    expect(s2.board[7][6]).toBeNull()
  })

  it('воскрешение возвращает фигуру на свою половину', () => {
    const s = withKings(baseState())
    s.graveyard.w.push({ id: 'dead_pawn', color: 'w', type: 'p' })
    s.turn = 'P1'
    const uid = give(s, 'P1', 'resurrection')
    const s2 = applyAction(s, { type: 'card', uid, picks: ['dead_pawn', { r: 6, c: 0 }] }, lcg(8))
    expect(s2.board[6][0]?.type).toBe('p')
    expect(s2.graveyard.w).toHaveLength(0)
  })

  it('житель обменивает только равные фигуры', () => {
    const s = withKings(baseState())
    put(s, 7, 1, 'w', 'n')
    put(s, 0, 3, 'b', 'b')
    put(s, 0, 1, 'b', 'n')
    s.turn = 'P1'
    const def = CARD_DEFS.villager
    const targets = def.targets(s, 1, [{ r: 7, c: 1 }]) as Pos[]
    expect(targets.some((p) => p.r === 0 && p.c === 3)).toBe(true)
    // ладья на a8 (ценность 5) не обменивается на коня (3)
    expect(targets.some((p) => p.r === 0 && p.c === 0)).toBe(false)
    const uid = give(s, 'P1', 'villager')
    const s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 7, c: 1 }, { r: 0, c: 3 }] }, lcg(9))
    expect(s2.board[7][1]?.type).toBe('b')
    expect(s2.board[0][3]?.type).toBe('n')
  })

  it('торнадо раскидывает пешки, не загоняя королей под шах', () => {
    const s = withKings(baseState())
    for (let c = 0; c < 8; c++) {
      put(s, 6, c, 'w', 'p')
      put(s, 1, c, 'b', 'p')
    }
    s.turn = 'P1'
    const uid = give(s, 'P1', 'tornado')
    const s2 = applyAction(s, { type: 'card', uid, picks: [] }, lcg(10))
    let pawns = 0
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = s2.board[r][c]
        if (p?.type === 'p') {
          pawns++
          expect(r === 0 || r === 7).toBe(false)
        }
      }
    expect(pawns).toBe(16)
    expect(isKingInCheck(s2.board, 'w')).toBe(false)
    expect(isKingInCheck(s2.board, 'b')).toBe(false)
  })

  it('башня защищает фигуры от бомбы', () => {
    const s = withKings(baseState())
    put(s, 6, 4, 'b', 'tower', { towerTurns: 4 })
    put(s, 6, 3, 'b', 'p')
    s.turn = 'P1'
    // Единственная цель бомбы — защищённая башней пешка
    expect(CARD_DEFS.bomb.canPlay(s, [], lcg(11))).toBe(false)
  })

  it('жара плавит солдатиков и замедляет соперника', () => {
    const s = withKings(baseState())
    put(s, 4, 0, 'w', 'soldier')
    put(s, 4, 7, 'b', 'soldier')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'heat')
    const s2 = applyAction(s, { type: 'card', uid, picks: [] }, lcg(12))
    expect(s2.board[4][0]).toBeNull()
    expect(s2.board[4][7]).toBeNull()
    const heat = s2.effects.find((e) => e.kind === 'heat')
    expect(heat).toBeTruthy()
    expect(heat && heat.kind === 'heat' && heat.side).toBe('b')
  })

  it('крипер взрывается через 2 полухода', () => {
    const s = withKings(baseState())
    put(s, 4, 3, 'b', 'p')
    put(s, 0, 3, 'b', 'q')
    s.turn = 'P1'
    const uid = give(s, 'P1', 'creeper')
    let s2 = applyAction(s, { type: 'card', uid, picks: [{ r: 4, c: 4 }] }, lcg(13))
    expect(s2.board[4][4]?.type).toBe('creeper')
    // Ход чёрных: фитиль догорает
    s2 = applyAction(s2, { type: 'move', move: { from: sq(0, 0), to: sq(1, 0) } }, lcg(13))
    expect(s2.board[4][4]).toBeNull()
    expect(s2.board[4][3]).toBeNull()
    expect(s2.board[0][3]?.type).toBe('q')
  })

  it('куб появляется и бегает', () => {
    const s = withKings(baseState())
    s.turn = 'P1'
    const uid = give(s, 'P1', 'cube')
    const s2 = applyAction(s, { type: 'card', uid, picks: [] }, lcg(14))
    const cube = s2.board.flat().find((p) => p?.type === 'cube')
    expect(cube).toBeTruthy()
    const s3 = applyAction(s2, { type: 'move', move: { from: sq(0, 0), to: sq(1, 0) } }, lcg(14))
    const cube2 = s3.board.flat().filter((p) => p?.type === 'cube')
    expect(cube2).toHaveLength(1)
  })

  it('симуляция бильярда: сбивает пешку и останавливается о тяжёлую', () => {
    const board: Board = Array.from({ length: 8 }, () =>
      Array.from({ length: 8 }, () => null as Piece | null),
    )
    board[4][7] = { id: 'b_p', color: 'b', type: 'p' }
    board[6][6] = { id: 'b_r', color: 'b', type: 'r' }
    const shot = simulateBilliard(board, { r: 4, c: 4 }, 0, 6, () => false)
    expect(shot.kills.some((k) => k.r === 4 && k.c === 7)).toBe(true)
  })
})
