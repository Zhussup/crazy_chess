import type { GameState, TttMark } from '../engine/types'
import type { CardDef } from './types'

export const TTT_LINES: [number, number, number][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
]

/** Победитель мини-игры, 'draw' при заполненном поле, null — игра идёт. */
export function tttResult(cells: (TttMark | null)[]): TttMark | 'draw' | null {
  for (const [a, b, c] of TTT_LINES) {
    const v = cells[a]
    if (v && v === cells[b] && v === cells[c]) return v
  }
  return cells.every(Boolean) ? 'draw' : null
}

const tictactoe: CardDef = {
  id: 'tictactoe',
  name: 'Крестики-нолики',
  icon: '#',
  text: 'Запускает партию в крестики-нолики. Ты — крестики и ходишь первым, дальше по очереди. Победитель берёт 2 карты, проигравший сбрасывает одну случайную. Ничья — ничего. Пока идёт мини-игра, шахматы стоят.',
  timing: 'insteadOfMove',
  steps: ['none'],
  targets: () => null,
  canPlay: (s: GameState) => !s.minigame,
  apply: (s) => {
    s.minigame = { kind: 'tictactoe', cells: Array(9).fill(null), xPlayer: s.turn }
    return s
  },
  seemsPlayable: (s) => !s.minigame,
}

export default tictactoe
