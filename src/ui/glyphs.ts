import type { PieceType } from '../engine/types'

export const GLYPHS: Record<PieceType, string> = {
  k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟',
  archer: '🏹', creeper: '🧨', tower: '🏰', soldier: '🛡️', cube: '🟦',
}

export const EXTRA_TYPES: PieceType[] = ['archer', 'creeper', 'tower', 'soldier', 'cube']
