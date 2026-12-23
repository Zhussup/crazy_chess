import type { PieceType } from '../engine/types'

/** Текстовые обозначения фигур (для canvas бильярда). */
export const GLYPHS: Record<PieceType, string> = {
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
  archer: 'A', creeper: 'C', tower: 'T', soldier: 'S', cube: '■', car: 'M',
}

export const EXTRA_TYPES: PieceType[] = ['archer', 'creeper', 'tower', 'soldier', 'cube', 'car']

export const PIECE_NAMES: Record<PieceType, string> = {
  p: 'Пешка', n: 'Конь', b: 'Слон', r: 'Ладья', q: 'Ферзь', k: 'Король',
  archer: 'Лучница', creeper: 'Крипер', tower: 'Башня', soldier: 'Солдатик', cube: 'Куб', car: 'Машина',
}
