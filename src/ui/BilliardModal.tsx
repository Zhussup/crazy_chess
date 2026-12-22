import React, { useEffect, useMemo, useRef, useState } from 'react'
import { simulateBilliard } from '../cards/billiardSim'
import { isImmune } from '../cards/helpers'
import { canPlayCard } from '../cards/registry'
import type { GameState, Pos } from '../engine/types'
import { GLYPHS, EXTRA_TYPES } from './glyphs'

interface Props {
  game: GameState
  start: Pos
  onConfirm: (angle: number, power: number) => void
  onCancel: () => void
}

const CELL = 56
const SIZE = CELL * 8

export function BilliardModal({ game, start, onConfirm, onCancel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const [angleDeg, setAngleDeg] = useState(0)
  const [power, setPower] = useState(7)

  const angle = (angleDeg * Math.PI) / 180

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
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, SIZE, SIZE)
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        ctx.fillStyle = (r + c) % 2 === 0 ? '#e9d3ae' : '#b58863'
        ctx.fillRect(c * CELL, r * CELL, CELL, CELL)
      }
    // Путь шара
    ctx.strokeStyle = 'rgba(255, 230, 120, 0.85)'
    ctx.lineWidth = 3
    ctx.beginPath()
    sim.path.forEach((pt, i) => {
      const x = pt.x * CELL, y = pt.y * CELL
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
    // Сбитые фигуры
    for (const kill of sim.kills) {
      ctx.fillStyle = 'rgba(220, 40, 40, 0.45)'
      ctx.fillRect(kill.c * CELL, kill.r * CELL, CELL, CELL)
    }
    // Фигуры
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (let r = 0; r < 8; r++)
      for (let c = 0; c < 8; c++) {
        const p = game.board[r][c]
        if (!p) continue
        ctx.font = `${EXTRA_TYPES.includes(p.type) ? 30 : 40}px serif`
        ctx.fillStyle = p.color === 'w' ? '#faf6ec' : '#1b1b1b'
        ctx.fillText(GLYPHS[p.type], c * CELL + CELL / 2, r * CELL + CELL / 2 + 2)
      }
    // Шар
    ctx.beginPath()
    ctx.arc((start.c + 0.5) * CELL, (start.r + 0.5) * CELL, 13, 0, Math.PI * 2)
    ctx.fillStyle = '#f4f4f4'
    ctx.fill()
    ctx.strokeStyle = '#222'
    ctx.lineWidth = 2
    ctx.stroke()
  }, [game, start, sim])

  return (
    <div className="modal-backdrop">
      <div className="modal billiard-modal">
        <h2>Бильярд</h2>
        <p className="muted">
          Шар начинает в {String.fromCharCode(97 + start.c)}
          {8 - start.r}. Задай угол и силу удара — жёлтая линия показывает траекторию,
          красные клетки — что будет сбито.
        </p>
        <canvas ref={canvasRef} width={SIZE} height={SIZE} className="billiard-canvas" />
        <label className="slider-row">
          <span>Угол: {angleDeg}°</span>
          <input
            type="range" min={0} max={359} value={angleDeg}
            onChange={(e) => setAngleDeg(Number(e.target.value))}
          />
        </label>
        <label className="slider-row">
          <span>Сила: {power}</span>
          <input
            type="range" min={1} max={12} value={power}
            onChange={(e) => setPower(Number(e.target.value))}
          />
        </label>
        <div className="modal-actions">
          <span className={valid ? 'ok-text' : 'warn-text'}>
            {valid ? `Собьёт фигур: ${sim.kills.length}` : 'Такой удар оставит твоего короля под шахом'}
          </span>
          <button type="button" className="ghost" onClick={onCancel}>Отмена</button>
          <button type="button" disabled={!valid} onClick={() => onConfirm(angle, power)}>
            Ударить
          </button>
        </div>
      </div>
    </div>
  )
}
