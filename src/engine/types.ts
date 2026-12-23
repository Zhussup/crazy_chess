// Базовые типы игры. Чистый модуль без зависимостей от React.

export type Color = 'w' | 'b'
export type PlayerId = 'P1' | 'P2'

export type PieceType =
  | 'p' | 'n' | 'b' | 'r' | 'q' | 'k'
  | 'archer' | 'creeper' | 'tower' | 'soldier' | 'cube' | 'car'

export interface Piece {
  id: string
  color: Color
  type: PieceType
  /** Двигалась ли фигура (для прав рокировки) */
  moved?: boolean
  /** Фитиль крипера (полуходы до взрыва) */
  fuse?: number
  /** Сколько ходов башня ещё стоит */
  towerTurns?: number
}

export interface Pos { r: number; c: number }

export type Board = (Piece | null)[][]

export type CardId =
  | 'bomb' | 'elPrimo' | 'dinosaur' | 'billiard' | 'archer' | 'bow'
  | 'tower' | 'creeper' | 'soldier' | 'heat' | 'tornado' | 'portal'
  | 'tripleMove' | 'block' | 'reverse' | 'rewind' | 'resurrection'
  | 'villager' | 'cube' | 'minecraft'
  | 'tictactoe' | 'hogRider' | 'tommy' | 'verstappen' | 'nfsCar' | 'gai'

export interface CardInstance {
  uid: string
  cardId: CardId
}

export type Effect =
  | { kind: 'heat'; side: Color; turnsLeft: number }
  | { kind: 'block'; side: Color }
  /** Гаишник: фигура не ходит, пока side не сделает turnsLeft ходов */
  | { kind: 'frozen'; side: Color; pieceId: string; turnsLeft: number }

export type TttMark = 'X' | 'O'

/** Мини-игра «Крестики-нолики»: идёт поверх партии, ходы по очереди. */
export interface Minigame {
  kind: 'tictactoe'
  cells: (TttMark | null)[]
  /** Кто играет крестиками (тот, кто сыграл карту) */
  xPlayer: PlayerId
}

export interface LogEntry {
  ply: number
  text: string
}

export interface Move {
  from: Pos
  to: Pos
  promo?: PieceType
  castle?: 'k' | 'q'
  enPassant?: boolean
}

export type GameStatus = 'playing' | 'checkmate' | 'stalemate' | 'draw'

export interface GameState {
  board: Board
  /** Какой цвет у какого игрока. Reverse меняет местами. */
  sides: Record<PlayerId, Color>
  turn: PlayerId
  /** Карты привязаны к игроку, а не к цвету. */
  hands: Record<PlayerId, CardInstance[]>
  castling: Record<Color, { k: boolean; q: boolean }>
  enPassant: Pos | null
  effects: Effect[]
  plyCount: number
  /** Сколько собственных действий сделал каждый игрок */
  ownMoveCount: Record<PlayerId, number>
  reverseUsed: boolean
  minecraftHud: boolean
  /** Активная мини-игра; пока она идёт, шахматные ходы и карты недоступны */
  minigame?: Minigame | null
  status: GameStatus
  winner?: PlayerId
  /** Павшие фигуры по цвету */
  graveyard: Record<Color, Piece[]>
  history: Snapshot[]
  log: LogEntry[]
}

export type Snapshot = Omit<GameState, 'history'>

export const PIECE_VALUES: Record<PieceType, number> = {
  p: 1, n: 3, b: 3, r: 5, q: 9, k: 0,
  archer: 3, creeper: 1, tower: 3, soldier: 1, cube: 1, car: 3,
}

/** Ценности для обмена Жителем (ферзь не продаётся). */
export const TRADE_VALUES: Partial<Record<PieceType, number>> = {
  p: 1, n: 3, b: 3, r: 5,
}

export const START_MATERIAL = 39

export function otherColor(c: Color): Color {
  return c === 'w' ? 'b' : 'w'
}

export function otherPlayer(p: PlayerId): PlayerId {
  return p === 'P1' ? 'P2' : 'P1'
}

export function material(board: Board, color: Color): number {
  let sum = 0
  for (const row of board) for (const pc of row) {
    if (pc && pc.color === color) sum += PIECE_VALUES[pc.type]
  }
  return sum
}
