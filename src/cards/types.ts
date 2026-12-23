import type { CardId, GameState, Pos } from '../engine/types'

export type TargetKind =
  | 'none'
  | 'emptyCell'
  | 'anyCell'
  | 'ownHalfEmpty'
  | 'nearOwnKing'
  | 'zone2x2'
  | 'edgeEntry'
  | 'dir8'
  | 'ownPiece'
  | 'enemySameValue'
  | 'deadPiece'
  | 'billiard'
  | 'triple'
  | 'enemyPiece'
  | 'enemyBuilding'
  | 'forwardCell'
  | 'sideEntry'

export type CardTiming = 'insteadOfMove' | 'withMove'

export interface CardDef {
  id: CardId
  name: string
  text: string
  icon: string
  timing: CardTiming
  steps: TargetKind[]
  /**
   * Клетки-цели для шага выбора (для подсветки).
   * null — шаг проходит не через доску (модалка/случайный выбор).
   */
  targets(state: GameState, step: number, picks: any[]): Pos[] | null
  /** Полная проверка допустимости с учётом выбранных целей. */
  canPlay(state: GameState, picks: any[], rng: () => number): boolean
  /** Применить карту (состояние уже клонировано). */
  apply(state: GameState, picks: any[], rng: () => number): GameState
  /** Грубая проверка «есть ли чем сыграть» для детекта мата/пата. */
  seemsPlayable(state: GameState): boolean
}

/** Случайный эффект не смог разрешиться в допустимую позицию. */
export class CardFizzle extends Error {}

/** Количество попыток переролла случайных карт. */
export const MAX_REROLLS = 20
