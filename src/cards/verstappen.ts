import { relocatePiece } from '../engine/apply'
import type { GameState, Pos } from '../engine/types'
import type { CardDef } from './types'
import { bothKingsSafe, forwardDir, isImmune, ownColor, samePos } from './helpers'

const CANT_DRIVE = new Set(['k', 'tower'])

/** Пустые клетки впереди по вертикали — любая дальность, через любые фигуры. */
function overtakeCells(s: GameState, from: Pos): Pos[] {
  const piece = s.board[from.r]?.[from.c]
  if (!piece) return []
  const dir = forwardDir(s, ownColor(s))
  const cells: Pos[] = []
  for (let r = from.r + dir; r >= 0 && r < 8; r += dir) {
    if (s.board[r][from.c]) continue
    if (piece.type === 'p' && (r === 0 || r === 7)) continue
    cells.push({ r, c: from.c })
  }
  return cells
}

function drivers(s: GameState): Pos[] {
  const me = ownColor(s)
  const list: Pos[] = []
  for (let r = 0; r < 8; r++)
    for (let c = 0; c < 8; c++) {
      const p = s.board[r][c]
      if (!p || p.color !== me || CANT_DRIVE.has(p.type)) continue
      if (isImmune(s, { r, c })) continue
      if (overtakeCells(s, { r, c }).length) list.push({ r, c })
    }
  return list
}

const verstappen: CardDef = {
  id: 'verstappen',
  name: 'Макс Ферстаппен',
  icon: '1',
  text: 'Обгон: твоя фигура (не король) мчится вперёд по своей вертикали, пролетая сквозь всех, на любую пустую клетку. Пешка не финиширует на последней горизонтали. Шах так поставить нельзя.',
  timing: 'insteadOfMove',
  steps: ['ownPiece', 'forwardCell'],
  targets: (s, step, picks) => {
    if (step === 0) return drivers(s)
    const from = picks[0] as Pos | undefined
    return from ? overtakeCells(s, from) : []
  },
  canPlay: (s, picks) => {
    const from = picks[0] as Pos | undefined
    const to = picks[1] as Pos | undefined
    if (!from || !to) return false
    if (!drivers(s).some((p) => samePos(p, from))) return false
    if (!overtakeCells(s, from).some((p) => samePos(p, to))) return false
    const c = structuredClone(s)
    relocatePiece(c, from, to)
    return bothKingsSafe(c)
  },
  apply: (s, picks) => {
    relocatePiece(s, picks[0] as Pos, picks[1] as Pos)
    return s
  },
  seemsPlayable: (s) => drivers(s).length > 0,
}

export default verstappen
