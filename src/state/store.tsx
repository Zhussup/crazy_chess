import React, { createContext, useContext, useReducer } from 'react'
import { applyAction, currentColor, GameError, type Action } from '../engine/game'
import { applyMoveInPlace } from '../engine/apply'
import { isKingInCheck } from '../engine/board'
import { legalMovesFrom } from '../engine/moves'
import { otherColor } from '../engine/types'
import type { CardId, GameState, Move, PieceType, Pos, PlayerId } from '../engine/types'
import { CARD_DEFS } from '../cards/registry'
import type { BilliardShot } from '../cards/billiard'

export interface SelectionPiece {
  kind: 'board'
  from: Pos
}

export interface SelectionPromo {
  kind: 'promo'
  from: Pos
  to: Pos
  options: Move[]
}

export interface SelectionCard {
  kind: 'card'
  uid: string
  cardId: CardId
  step: number
  picks: any[]
}

export interface SelectionTriple {
  kind: 'triple'
  uid: string
  from: Pos | null
  picks: Pos[]
  preview: GameState
  current: Pos | null
}

export type Selection =
  | null
  | SelectionPiece
  | SelectionPromo
  | SelectionCard
  | SelectionTriple

export type Modal =
  | null
  | { kind: 'billiard'; uid: string; cardId: CardId; start: Pos }
  | { kind: 'deadPiece'; uid: string; cardId: CardId }

export interface UiState {
  game: GameState
  selection: Selection
  blockUid: string | null
  modal: Modal
  toast: string | null
  lastMove: { from: Pos; to: Pos } | null
}

export type UiAction =
  | { type: 'BOARD_CLICK'; pos: Pos }
  | { type: 'SELECT_CARD'; uid: string }
  | { type: 'PROMOTE'; promo: PieceType }
  | { type: 'APPLY_CARD'; uid: string; picks: any[] }
  | { type: 'TRIPLE_FINISH' }
  | { type: 'BILLIARD_CONFIRM'; shot: BilliardShot }
  | { type: 'PICK_DEAD'; pieceId: string }
  | { type: 'CANCEL' }
  | { type: 'CLEAR_TOAST' }
  | { type: 'SET_TOAST'; message: string }
  | { type: 'TTT_MARK'; cell: number }
  | { type: 'SERVER_STATE'; game: GameState; lastMove: { from: Pos; to: Pos } | null }
  | { type: 'NEW_GAME'; game: GameState }

const samePos = (a: Pos, b: Pos) => a.r === b.r && a.c === b.c

function run(game: GameState, action: Action): { game?: GameState; error?: string } {
  try {
    return { game: applyAction(game, action) }
  } catch (e) {
    if (e instanceof GameError || e instanceof Error) return { error: e.message }
    return { error: 'Неизвестная ошибка' }
  }
}

function withResult(state: UiState, game?: GameState, error?: string, lastMove?: { from: Pos; to: Pos }): UiState {
  if (error) return { ...state, toast: error }
  if (!game) return state
  return {
    ...state,
    game,
    selection: null,
    blockUid: null,
    modal: null,
    toast: null,
    lastMove: lastMove ?? state.lastMove,
  }
}

function myColor(game: GameState) {
  return currentColor(game)
}

/** Легальные ходы подсостоянием для карты «Три хода»: без шаха чужому королю. */
export function tripleDestinations(preview: GameState, color: 'w' | 'b', from: Pos): Move[] {
  const enemy = otherColor(color)
  const seen = new Set<string>()
  const out: Move[] = []
  for (const move of legalMovesFrom(preview, color, from)) {
    const key = `${move.to.r},${move.to.c}`
    if (seen.has(key)) continue
    const test = structuredClone(preview)
    applyMoveInPlace(test, move)
    if (isKingInCheck(test.board, enemy)) continue
    seen.add(key)
    out.push(move)
  }
  return out
}

export function initialUiState(game: GameState): UiState {
  return { game, selection: null, blockUid: null, modal: null, toast: null, lastMove: null }
}

export function uiReducer(state: UiState, action: UiAction): UiState {
  const { game } = state
  switch (action.type) {
    case 'NEW_GAME':
      return initialUiState(action.game)
    case 'CLEAR_TOAST':
      return { ...state, toast: null }
    case 'SET_TOAST':
      return { ...state, toast: action.message }
    case 'SERVER_STATE':
      return {
        ...state,
        game: action.game,
        selection: null,
        blockUid: null,
        modal: null,
        toast: null,
        lastMove: action.lastMove,
      }
    case 'CANCEL':
      return { ...state, selection: null, blockUid: null, modal: null }
    case 'PROMOTE': {
      const sel = state.selection
      if (sel?.kind !== 'promo') return state
      const move = sel.options.find((m) => m.promo === action.promo)
      if (!move) return state
      const res = run(game, {
        type: 'move',
        move: { ...move, promo: action.promo },
        blockUid: state.blockUid ?? undefined,
      })
      const next = withResult(state, res.game, res.error, { from: sel.from, to: sel.to })
      // Показать, что выпало на кубике превращения
      const outcome = res.game?.log.slice(game.log.length).find((e) => e.text.startsWith('Превращение'))
      return outcome ? { ...next, toast: outcome.text } : next
    }
    case 'TTT_MARK': {
      const res = run(game, { type: 'ttt', cell: action.cell })
      const next = withResult(state, res.game, res.error)
      const result = res.game?.log.slice(game.log.length).find((e) => e.text.startsWith('Крестики-нолики'))
      return result ? { ...next, toast: result.text } : next
    }
    case 'APPLY_CARD': {
      const res = run(game, { type: 'card', uid: action.uid, picks: action.picks })
      return withResult(state, res.game, res.error)
    }
    case 'BILLIARD_CONFIRM': {
      const modal = state.modal
      if (modal?.kind !== 'billiard') return state
      const res = run(game, {
        type: 'card', uid: modal.uid, picks: [modal.start, action.shot],
      })
      return withResult(state, res.game, res.error)
    }
    case 'PICK_DEAD': {
      const modal = state.modal
      if (modal?.kind !== 'deadPiece') return state
      return {
        ...state,
        modal: null,
        selection: { kind: 'card', uid: modal.uid, cardId: modal.cardId, step: 1, picks: [action.pieceId] },
      }
    }
    case 'SELECT_CARD': {
      if (game.status !== 'playing') return state
      const me = game.turn
      const inst = game.hands[me].find((c) => c.uid === action.uid)
      if (!inst) return state
      if (state.selection?.kind === 'card' && state.selection.uid === action.uid) {
        return { ...state, selection: null }
      }
      if (state.selection?.kind === 'triple' && state.selection.uid === action.uid) {
        return { ...state, selection: null }
      }
      const def = CARD_DEFS[inst.cardId]
      if (def.timing === 'withMove') {
        return {
          ...state,
          selection: null,
          blockUid: state.blockUid === action.uid ? null : action.uid,
        }
      }
      if (inst.cardId === 'minecraft') {
        const res = run(game, { type: 'card', uid: action.uid, picks: [] })
        return withResult(state, res.game, res.error)
      }
      if (inst.cardId === 'tripleMove') {
        return {
          ...state,
          blockUid: null,
          selection: {
            kind: 'triple',
            uid: action.uid,
            from: null,
            picks: [],
            preview: structuredClone(game),
            current: null,
          },
        }
      }
      if (inst.cardId === 'resurrection') {
        return { ...state, selection: null, modal: { kind: 'deadPiece', uid: action.uid, cardId: inst.cardId } }
      }
      if (def.steps.length === 1 && def.steps[0] === 'none') {
        const res = run(game, { type: 'card', uid: action.uid, picks: [] })
        return withResult(state, res.game, res.error)
      }
      return {
        ...state,
        blockUid: null,
        selection: { kind: 'card', uid: action.uid, cardId: inst.cardId, step: 0, picks: [] },
      }
    }
    case 'BOARD_CLICK': {
      if (game.status !== 'playing') return state
      if (state.modal) return state
      const pos = action.pos
      const color = myColor(game)
      const sel = state.selection

      if (!sel || sel.kind === 'board') {
        const piece = game.board[pos.r][pos.c]
        if (piece && piece.color === color) {
          if (sel?.kind === 'board' && samePos(sel.from, pos)) {
            return { ...state, selection: null }
          }
          return { ...state, selection: { kind: 'board', from: pos } }
        }
        if (sel?.kind === 'board') {
          const candidates = legalMovesFrom(game, color, sel.from).filter((m) => samePos(m.to, pos))
          if (!candidates.length) return { ...state, selection: null }
          if (candidates.some((m) => m.promo)) {
            return { ...state, selection: { kind: 'promo', from: sel.from, to: pos, options: candidates } }
          }
          const move = candidates[0]
          const res = run(game, {
            type: 'move', move, blockUid: state.blockUid ?? undefined,
          })
          return withResult(state, res.game, res.error, { from: move.from, to: move.to })
        }
        return { ...state, selection: null }
      }

      if (sel.kind === 'promo') return state

      if (sel.kind === 'card') {
        const def = CARD_DEFS[sel.cardId]
        const targets = def.targets(game, sel.step, sel.picks) ?? []
        if (!targets.some((t) => samePos(t, pos))) return state
        const picks = [...sel.picks, pos]
        if (sel.cardId === 'billiard' && sel.step === 0) {
          return { ...state, selection: null, modal: { kind: 'billiard', uid: sel.uid, cardId: sel.cardId, start: pos } }
        }
        if (picks.length >= def.steps.length) {
          const res = run(game, { type: 'card', uid: sel.uid, picks })
          return withResult(state, res.game, res.error)
        }
        return { ...state, selection: { ...sel, step: sel.step + 1, picks } }
      }

      if (sel.kind === 'triple') {
        if (!sel.from || !sel.current) {
          const piece = game.board[pos.r][pos.c]
          if (!piece || piece.color !== color) return state
          if (!legalMovesFrom(game, color, pos).length) return state
          return {
            ...state,
            selection: {
              ...sel,
              from: pos,
              current: pos,
              picks: [pos],
              preview: structuredClone(game),
            },
          }
        }
        const dests = tripleDestinations(sel.preview, color, sel.current)
        if (!dests.some((m) => samePos(m.to, pos))) return state
        const move = dests.find((m) => samePos(m.to, pos))!
        const preview = structuredClone(sel.preview)
        applyMoveInPlace(preview, move)
        const picks = [...sel.picks, pos]
        if (picks.length >= 4) {
          const res = run(game, { type: 'card', uid: sel.uid, picks })
          return withResult(state, res.game, res.error)
        }
        return { ...state, selection: { ...sel, preview, picks, current: pos } }
      }

      return state
    }
    case 'TRIPLE_FINISH': {
      const sel = state.selection
      if (sel?.kind !== 'triple') return state
      if (sel.picks.length < 2) {
        return { ...state, selection: null }
      }
      const res = run(game, { type: 'card', uid: sel.uid, picks: sel.picks })
      return withResult(state, res.game, res.error)
    }
    default:
      return state
  }
}

interface Ctx {
  state: UiState
  dispatch: React.Dispatch<UiAction>
}

const GameCtx = createContext<Ctx | null>(null)

export function GameProvider({ initial, children }: { initial: UiState; children: React.ReactNode }) {
  const [state, dispatch] = useReducer(uiReducer, initial)
  return <GameCtx.Provider value={{ state, dispatch }}>{children}</GameCtx.Provider>
}

export function useGame(): Ctx {
  const ctx = useContext(GameCtx)
  if (!ctx) throw new Error('GameProvider отсутствует')
  return ctx
}

export function playerColorName(color: 'w' | 'b'): string {
  return color === 'w' ? 'белые' : 'чёрные'
}

export function playerLabel(p: PlayerId): string {
  return p === 'P1' ? 'Игрок 1' : 'Игрок 2'
}
