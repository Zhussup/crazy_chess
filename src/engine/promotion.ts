// Превращение пешки — случайное событие с четырьмя исходами.

import { isKingInCheck } from './board'
import { capturePiece } from './apply'
import type { Color, GameState, Move, Pos } from './types'
import { simulateBilliard } from '../cards/billiardSim'
import { isImmune, makePiece } from '../cards/helpers'

export type PromotionOutcome = 'throwback' | 'normal' | 'swarm' | 'billiard'

/** Порядок важен: исход = OUTCOMES[floor(rng() * 4)]. */
export const PROMOTION_OUTCOMES: PromotionOutcome[] = ['throwback', 'normal', 'swarm', 'billiard']

export const SWARM_SIZE = 5

const pawnStartRow = (color: Color) => (color === 'w' ? 6 : 1)
const isEdgeRow = (r: number) => r === 0 || r === 7

function throwback(state: GameState, dest: Pos, color: Color): string | null {
  const piece = state.board[dest.r][dest.c]
  if (!piece) return null
  const row = pawnStartRow(color)
  const free: Pos[] = []
  for (let c = 0; c < 8; c++) if (!state.board[row][c]) free.push({ r: row, c })
  if (!free.length) return null
  free.sort((a, b) => Math.abs(a.c - dest.c) - Math.abs(b.c - dest.c))
  const home = free[0]
  state.board[dest.r][dest.c] = null
  state.board[home.r][home.c] = { ...piece, type: 'p', moved: true }
  return 'Превращение: пешку отбросило обратно на старт'
}

function swarm(state: GameState, dest: Pos, color: Color): string | null {
  if (!state.board[dest.r][dest.c]) return null
  state.board[dest.r][dest.c] = null
  const free: Pos[] = []
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      if (isEdgeRow(r) || state.board[r][c]) continue
      free.push({ r, c })
    }
  free.sort((a, b) => {
    const da = Math.max(Math.abs(a.r - dest.r), Math.abs(a.c - dest.c))
    const db = Math.max(Math.abs(b.r - dest.r), Math.abs(b.c - dest.c))
    if (da !== db) return da - db
    return Math.abs(a.r - dest.r) + Math.abs(a.c - dest.c) - (Math.abs(b.r - dest.r) + Math.abs(b.c - dest.c))
  })
  const spots = free.slice(0, SWARM_SIZE)
  if (!spots.length) return null
  for (const p of spots) state.board[p.r][p.c] = makePiece(color, 'p', { moved: true })
  return `Превращение: пешка рассыпалась на ${spots.length} пешек`
}

function billiard(state: GameState, dest: Pos, rng: () => number): string | null {
  if (!state.board[dest.r][dest.c]) return null
  // Пешка становится шаром и уходит с доски
  state.board[dest.r][dest.c] = null
  const angle = rng() * Math.PI * 2
  const power = 4 + rng() * 8
  const shot = simulateBilliard(state.board, dest, angle, power, (p) => isImmune(state, p))
  for (const k of shot.kills) capturePiece(state, k)
  return `Превращение: БИЛЬЯРД! Сбито фигур: ${shot.kills.length}`
}

/**
 * Применяет случайный исход к уже сыгранному ходу-превращению (на доске стоит
 * превращённая фигура). Мутирует state. Возвращает исход и запись для журнала.
 */
export function resolvePromotion(
  state: GameState,
  move: Move,
  rng: () => number,
): { outcome: PromotionOutcome; text: string } {
  const piece = state.board[move.to.r][move.to.c]
  const names: Record<string, string> = { q: 'ферзь', r: 'ладья', b: 'слон', n: 'конь' }
  const normalText = `Превращение: ${names[move.promo ?? 'q'] ?? 'фигура'}`
  if (!piece || !move.promo) return { outcome: 'normal', text: normalText }
  const color = piece.color

  const first = PROMOTION_OUTCOMES[Math.min(3, Math.floor(rng() * 4))]
  const order = [first, ...PROMOTION_OUTCOMES.filter((o) => o !== first)]

  for (const outcome of order) {
    if (outcome === 'normal') return { outcome, text: normalText }
    // Бильярд случаен — даём несколько попыток найти удар, после которого король цел
    const attempts = outcome === 'billiard' ? 6 : 1
    for (let i = 0; i < attempts; i++) {
      // История огромная и исходу не нужна — клонируем без неё
      const trial: GameState = { ...structuredClone({ ...state, history: [] }), history: state.history }
      const text =
        outcome === 'throwback' ? throwback(trial, move.to, color)
          : outcome === 'swarm' ? swarm(trial, move.to, color)
            : billiard(trial, move.to, rng)
      if (!text || isKingInCheck(trial.board, color)) continue
      Object.assign(state, trial)
      return { outcome, text }
    }
  }
  return { outcome: 'normal', text: normalText }
}
