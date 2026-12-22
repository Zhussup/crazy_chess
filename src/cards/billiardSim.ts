import { pieceAt } from '../engine/board'
import type { Board, Pos } from '../engine/types'

export interface BilliardShot {
  angle: number
  power: number
}

export interface BilliardResult {
  kills: Pos[]
  path: { x: number; y: number }[]
}

const KNOCKABLE = new Set(['p', 'n', 'b', 'soldier', 'cube', 'archer', 'creeper'])

/**
 * Чистая симуляция бильярдного шара.
 * Координаты: клетка (r,c) — единичный квадрат; центр шара (c+0.5, r+0.5).
 * Поле 8×8. Тяжёлые фигуры (ладья, ферзь, король, башня) — борта: шар отражается.
 */
export function simulateBilliard(
  board: Board,
  start: Pos,
  angle: number,
  power: number,
  immune: (pos: Pos) => boolean,
): BilliardResult {
  const kills: Pos[] = []
  const path: { x: number; y: number }[] = []
  const removed = new Set<string>()
  const step = 0.04
  const budget = Math.max(1, Math.min(12, power))
  let traveled = 0
  let x = start.c + 0.5
  let y = start.r + 0.5
  let vx = Math.cos(angle)
  let vy = Math.sin(angle)

  for (let i = 0; i < 5000 && traveled < budget; i++) {
    const prevX = x
    const prevY = y
    x += vx * step
    y += vy * step
    traveled += step
    path.push({ x, y })

    if (x < 0) { x = -x; vx = Math.abs(vx) }
    if (x > 8) { x = 16 - x; vx = -Math.abs(vx) }
    if (y < 0) { y = -y; vy = Math.abs(vy) }
    if (y > 8) { y = 16 - y; vy = -Math.abs(vy) }

    const c = Math.min(7, Math.max(0, Math.floor(x)))
    const r = Math.min(7, Math.max(0, Math.floor(y)))
    const pos = { r, c }
    const piece = pieceAt(board, pos)
    if (!piece) continue
    const key = `${r},${c}`
    if (removed.has(key)) continue

    if (KNOCKABLE.has(piece.type) && !immune(pos)) {
      kills.push(pos)
      removed.add(key)
      continue
    }

    // Борт: откат и отражение
    x = prevX
    y = prevY
    const pc = Math.min(7, Math.max(0, Math.floor(prevX)))
    const pr = Math.min(7, Math.max(0, Math.floor(prevY)))
    if (pc !== c) vx = -vx
    if (pr !== r) vy = -vy
    if (pc === c && pr === r) { vx = -vx; vy = -vy }
  }

  return { kills, path }
}
