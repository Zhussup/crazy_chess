import React, { useEffect, useMemo, useRef, useState } from 'react'
import { simulateBilliard } from '../cards/billiardSim'
import { isImmune } from '../cards/helpers'
import { canPlayCard } from '../cards/registry'
import type { GameState, Pos } from '../engine/types'
import { GLYPHS, EXTRA_TYPES } from './glyphs'
import { alpha, type Theme } from './theme'

interface Props {
  game: GameState
  start: Pos
  theme: Theme
  orientation: 'w' | 'b'
  onConfirm: (angle: number, power: number) => void
  onCancel: () => void
}

const CELL = 56
const SIZE = CELL * 8

export function BilliardModal({ game, start, theme, orientation, onConfirm, onCancel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [angleDeg, setAngleDeg] = useState(0)
  const [power, setPower] = useState(7)

  const angle = (angleDeg * Math.PI) / 180
  const flip = orientation === 'b'

  const sim = useMemo(
    () => simulateBilliard(game.board, start, angle, power, (p) => isImmune(game, p)),
    [game, start, angle, power],
  )

  const valid = useMemo(
    () => canPlayCard(game, 'billiard', [start, { angle, power }], Math.random),
    [game, start, angle, power],
  )

  useEffect(() => {
    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const sx = (c: number) => (flip ? 7 - c : c) * CELL
    const sy = (r: number) => (flip ? 7 - r : r) * CELL
    const px = (x: number) => (flip ? 8 - x : x) * CELL
    const py = (y: number) => (flip ? 8 - y : y) * CELL

    ctx.clearRect(0, 0, SIZE, SIZE)
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? theme.boardLight : theme.boardDark
        ctx.fillRect(sx(c), sy(r), CELL, CELL)
      }
    // Что будет сбито — штриховка
    ctx.strokeStyle = alpha(theme.accent, 0.8)
    ctx.lineWidth = 2
    for (const kill of sim.kills) {
      const x = sx(kill.c), y = sy(kill.r)
      ctx.strokeRect(x + 2, y + 2, CELL - 4, CELL - 4)
      ctx.beginPath()
      ctx.moveTo(x + 6, y + 6)
      ctx.lineTo(x + CELL - 6, y + CELL - 6)
      ctx.moveTo(x + CELL - 6, y + 6)
      ctx.lineTo(x + 6, y + CELL - 6)
      ctx.stroke()
    }
    // Фигуры
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = game.board[r][c]
        if (!p) continue
        const extra = EXTRA_TYPES.includes(p.type)
        ctx.font = extra ? '700 24px system-ui, sans-serif' : '40px serif'
        ctx.lineWidth = 2
        ctx.strokeStyle = p.color === 'w' ? theme.pieceDark : theme.pieceLight
        ctx.fillStyle = p.color === 'w' ? theme.pieceLight : theme.pieceDark
        ctx.strokeText(GLYPHS[p.type], sx(c) + CELL / 2, sy(r) + CELL / 2 + 2)
        ctx.fillText(GLYPHS[p.type], sx(c) + CELL / 2, sy(r) + CELL / 2 + 2)
      }
    // Траектория
    ctx.strokeStyle = theme.accent
    ctx.lineWidth = 2
    ctx.setLineDash([6, 5])
    ctx.beginPath()
    sim.path.forEach((pt, i) => {
      if (i === 0) ctx.moveTo(px(pt.x), py(pt.y))
      else ctx.lineTo(px(pt.x), py(pt.y))
    })
    ctx.stroke()
    ctx.setLineDash([])
    // Шар
    ctx.beginPath()
    ctx.arc(sx(start.c) + CELL / 2, sy(start.r) + CELL / 2, 12, 0, Math.PI * 2)
    ctx.fillStyle = theme.bg
    ctx.fill()
    ctx.strokeStyle = theme.fg
    ctx.lineWidth = 3
    ctx.stroke()
  }, [game, start, sim, theme, flip])

  return (
    <div className="modal-backdrop">
      <div className="modal billiard-modal">
        <h2>Бильярд</h2>
        <p className="muted">
          Шар на {String.fromCharCode(97 + start.c)}{8 - start.r}. Пунктир — траектория, перечёркнутые клетки — что будет сбито.
        </p>
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="billiard-canvas" />
        <label className="slider-row">
          <span>Угол <b>{angleDeg}°</b></span>
          <input type="range" min={0} max={359} value={angleDeg} onChange={(e) => setAngleDeg(Number(e.target.value))} />
        </label>
        <label className="slider-row">
          <span>Сила <b>{power}</b></span>
          <input type="range" min={1} max={12} value={power} onChange={(e) => setPower(Number(e.target.value))} />
        </label>
        <div className="modal-actions">
          <span className={valid ? 'note' : 'note warn'}>
            {valid ? `Собьёт фигур: ${sim.kills.length}` : 'Такой удар оставит твоего короля под шахом'}
          </span>
          <button type="button" className="btn btn-quiet" onClick={onCancel}>Отмена</button>
          <button type="button" className="btn btn-primary" disabled={!valid} onClick={() => onConfirm(angle, power)}>
            Ударить
          </button>
        </div>
      </div>
    </div>
  )
}
