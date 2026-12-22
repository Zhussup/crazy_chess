import { allPieces, emptyBoard, isKingInCheck } from './board'
import { applyMoveInPlace, capturePiece } from './apply'
import { legalMoves } from './moves'
import { computeStatus } from './status'
import { otherColor, otherPlayer } from './types'
import type {
  Board, CardInstance, GameState, Move, Piece, PieceType, PlayerId, Snapshot,
} from './types'
import { CARD_DEFS, anyPlayableCard, drawCard } from '../cards/registry'
import { CardFizzle } from '../cards/types'
import { DIRS8, chebyshev, isImmune } from '../cards/helpers'

export class GameError extends Error {}

export type Action =
  | { type: 'move'; move: Move; blockUid?: string }
  | { type: 'card'; uid: string; picks: any[] }

const HOME_BACK: PieceType[] = ['r', 'n', 'b', 'q', 'k', 'b', 'n', 'r']

function initialBoard(): Board {
  const board = emptyBoard()
  for (let c = 0; c < 8; c++) {
    board[0][c] = { id: `b_${HOME_BACK[c]}${c}`, color: 'b', type: HOME_BACK[c] }
    board[1][c] = { id: `b_p${c}`, color: 'b', type: 'p' }
    board[6][c] = { id: `w_p${c}`, color: 'w', type: 'p' }
    board[7][c] = { id: `w_${HOME_BACK[c]}${c}`, color: 'w', type: HOME_BACK[c] }
  }
  return board
}

export function snapshot(state: GameState): Snapshot {
  const { history: _h, ...rest } = state
  return structuredClone(rest)
}

function withHistory(state: GameState, history: Snapshot[]): GameState {
  return { ...structuredClone(state), history }
}

export function cloneGame(state: GameState): GameState {
  const { history, ...rest } = state
  return { ...structuredClone(rest), history: [...history] }
}

export function createGame(): GameState {
  const state: GameState = {
    board: initialBoard(),
    sides: { P1: 'w', P2: 'b' },
    turn: 'P1',
    hands: { P1: [], P2: [] },
    castling: { w: { k: true, q: true }, b: { k: true, q: true } },
    enPassant: null,
    effects: [],
    plyCount: 0,
    ownMoveCount: { P1: 0, P2: 0 },
    reverseUsed: false,
    minecraftHud: false,
    status: 'playing',
    graveyard: { w: [], b: [] },
    history: [],
    log: [{ ply: 0, text: 'Партия началась. Первые два полухода — обычные шахматы.' }],
  }
  state.history.push(snapshot(state))
  return state
}

export const currentColor = (s: GameState) => s.sides[s.turn]

function sameMove(a: Move, b: Move): boolean {
  return (
    a.from.r === b.from.r && a.from.c === b.from.c &&
    a.to.r === b.to.r && a.to.c === b.to.c &&
    (a.promo ?? 'q') === (b.promo ?? 'q') &&
    (a.castle ?? '') === (b.castle ?? '')
  )
}

function pieceName(t: PieceType): string {
  const names: Record<string, string> = {
    p: 'пешка', n: 'конь', b: 'слон', r: 'ладья', q: 'ферзь', k: 'король',
    archer: 'лучница', creeper: 'крипер', tower: 'башня', soldier: 'солдатик', cube: 'куб',
  }
  return names[t] ?? t
}

function describeMove(move: Move): string {
  const files = 'abcdefgh'
  const sq = (r: number, c: number) => `${files[c]}${8 - r}`
  const promo = move.promo && move.promo !== 'q' ? `=${pieceName(move.promo)}` : ''
  const castle = move.castle ? (move.castle === 'k' ? '0-0' : '0-0-0') : ''
  if (castle) return `Рокировка ${castle}`
  return `${sq(move.from.r, move.from.c)}→${sq(move.to.r, move.to.c)}${promo}`
}

function tickTowers(state: GameState, color: 'w' | 'b'): void {
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = state.board[r][c]
      if (!p || p.type !== 'tower' || p.color !== color) continue
      const left = (p.towerTurns ?? 1) - 1
      if (left <= 0) {
        state.board[r][c] = null
        state.log.push({ ply: state.plyCount, text: 'Башня рассыпалась' })
      } else {
        state.board[r][c] = { ...p, towerTurns: left }
      }
    }
}

function tickHeat(state: GameState, color: 'w' | 'b'): void {
  state.effects = state.effects.filter((e) => {
    if (e.kind !== 'heat' || e.side !== color) return true
    e.turnsLeft -= 1
    return e.turnsLeft > 0
  })
}

function walkCubes(state: GameState, rng: () => number): void {
  const cubes = allPieces(state.board).filter(({ piece }) => piece.type === 'cube')
  for (const { pos, piece } of cubes) {
    const opts = DIRS8
      .map((d) => ({ r: pos.r + d.dr, c: pos.c + d.dc }))
      .filter((p) => p.r >= 0 && p.r < 8 && p.c >= 0 && p.c < 8 && !state.board[p.r][p.c])
    if (!opts.length) continue
    const dest = opts[Math.floor(rng() * opts.length)]
    state.board[pos.r][pos.c] = null
    state.board[dest.r][dest.c] = { ...piece, moved: true }
  }
}

function tickCreepers(state: GameState): void {
  const creepers = allPieces(state.board).filter(({ piece }) => piece.type === 'creeper')
  for (const { pos } of creepers) {
    const current = state.board[pos.r][pos.c]
    if (!current || current.type !== 'creeper') continue
    const fuse = (current.fuse ?? 1) - 1
    if (fuse > 0) {
      state.board[pos.r][pos.c] = { ...current, fuse }
      continue
    }
    state.board[pos.r][pos.c] = null
    state.log.push({ ply: state.plyCount, text: 'Крипер взорвался!' })
    const victims = allPieces(state.board).filter(({ pos: vp }) => chebyshev(pos, vp) <= 1)
    for (const v of victims) {
      if (v.piece.type === 'k' || v.piece.type === 'q') continue
      if (isImmune(state, v.pos)) continue
      capturePiece(state, v.pos)
    }
  }
}

function beginTurn(state: GameState, rng: () => number): void {
  walkCubes(state, rng)
  tickCreepers(state)
  // Пропуск хода от «Блока»
  const block = state.effects.find(
    (e) => e.kind === 'block' && e.side === state.sides[state.turn],
  )
  if (block) {
    const skipped = state.turn
    state.effects = state.effects.filter((e) => e !== block)
    state.log.push({
      ply: state.plyCount,
      text: `Игрок ${skipped} пропускает ход (Блок)`,
    })
    state.turn = otherPlayer(skipped)
  }
}

function finalize(state: GameState): GameState {
  const playable = anyPlayableCard(state, state.turn)
  const status = computeStatus(state, playable)
  state.status = status
  if (status === 'checkmate') {
    state.winner = otherPlayer(state.turn)
    state.log.push({ ply: state.plyCount, text: 'Мат!' })
  } else if (status === 'stalemate') {
    state.log.push({ ply: state.plyCount, text: 'Пат — ничья' })
  } else if (status === 'draw') {
    state.log.push({ ply: state.plyCount, text: 'Ничья: недостаточно материала' })
  }
  state.history.push(snapshot(state))
  return state
}

/** Сколько карт в руке (открыто в UI). */
export const HAND_LIMIT = 6

export function applyAction(prev: GameState, action: Action, rng: () => number = Math.random): GameState {
  if (prev.status !== 'playing') throw new GameError('Партия уже окончена')
  let state = cloneGame(prev)
  const me: PlayerId = state.turn
  const myColor = state.sides[me]
  const enemyP = otherPlayer(me)
  const enemyC = otherColor(myColor)
  let toggleTurn = true
  let rewindHappened = false

  if (action.type === 'move') {
    const legal = legalMoves(state, myColor)
    const found = legal.find((m) => sameMove(m, action.move))
    if (!found) throw new GameError('Недопустимый ход')

    let blockCard: CardInstance | undefined
    if (action.blockUid) {
      blockCard = state.hands[me].find((c) => c.uid === action.blockUid && c.cardId === 'block')
      if (!blockCard) throw new GameError('Карта «Блок» не найдена')
      const sim = cloneGame(state)
      applyMoveInPlace(sim, found)
      if (isKingInCheck(sim.board, enemyC)) {
        throw new GameError('Нельзя играть «Блок», если после хода соперник под шахом')
      }
    }

    applyMoveInPlace(state, found)
    state.log.push({ ply: state.plyCount + 1, text: `Ход: ${describeMove(found)}` })
    if (blockCard) {
      state.hands[me] = state.hands[me].filter((c) => c.uid !== blockCard!.uid)
      state.effects.push({ kind: 'block', side: enemyC })
      state.log.push({ ply: state.plyCount + 1, text: 'Сыгран «Блок»' })
    }
  } else {
    const inst = state.hands[me].find((c) => c.uid === action.uid)
    if (!inst) throw new GameError('Карты нет в руке')
    const def = CARD_DEFS[inst.cardId]
    if (def.timing === 'withMove') throw new GameError('«Блок» играется вместе с ходом')
    if (!def.canPlay(state, action.picks, rng)) {
      throw new GameError(`Нельзя сыграть «${def.name}»`)
    }
    state.hands[me] = state.hands[me].filter((c) => c.uid !== inst.uid)
    state.enPassant = null
    state.log.push({ ply: state.plyCount + 1, text: `Игрок ${me} играет «${def.name}»` })
    try {
      state = def.apply(state, action.picks, rng)
    } catch (e) {
      if (e instanceof CardFizzle) throw new GameError(e.message)
      throw e
    }
    // Общая проверка: карта не может оставить короля игрока под шахом
    if (inst.cardId !== 'rewind') {
      const moverColorAfter = state.sides[me]
      if (isKingInCheck(state.board, moverColorAfter)) {
        throw new GameError('Карта оставляет твоего короля под шахом')
      }
    }
    if (inst.cardId === 'rewind') {
      rewindHappened = true
      toggleTurn = false
    }
  }

  if (rewindHappened) {
    return finalize(state)
  }

  // Счётчики и каденс выдачи карт
  state.ownMoveCount[me] += 1
  state.plyCount += 1
  const ownMoves = state.ownMoveCount[me]
  if (ownMoves >= 3 && (ownMoves - 3) % 2 === 0) {
    const drawn = drawCard(state, me, rng, HAND_LIMIT)
    if (drawn) {
      state.log.push({
        ply: state.plyCount,
        text: `Игрок ${me} получает карту «${CARD_DEFS[drawn.cardId].name}»`,
      })
    }
  }

  // Конец хода: таймеры
  tickTowers(state, myColor)
  tickHeat(state, myColor)

  if (toggleTurn) {
    state.turn = enemyP
    beginTurn(state, rng)
  }

  return finalize(state)
}
