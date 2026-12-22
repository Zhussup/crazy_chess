import React from 'react'
import type { Move, Piece, PieceType } from '../engine/types'
import { GLYPHS } from './glyphs'
import { playerLabel } from '../state/store'

const PROMO_NAMES: Record<string, string> = {
  q: 'Ферзь', r: 'Ладья', b: 'Слон', n: 'Конь',
}

export function PromotionPicker({
  options, onPick, onCancel,
}: {
  options: Move[]
  onPick: (p: PieceType) => void
  onCancel: () => void
}) {
  const types = Array.from(new Set(options.map((m) => m.promo!)))
  return (
    <div className="modal-backdrop">
      <div className="modal small">
        <h2>Превращение</h2>
        <div className="promo-grid">
          {types.map((t) => (
            <button key={t} type="button" className="promo-btn" onClick={() => onPick(t)}>
              <span>{GLYPHS[t]}</span>
              <span>{PROMO_NAMES[t]}</span>
            </button>
          ))}
        </div>
        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onCancel}>Отмена</button>
        </div>
      </div>
    </div>
  )
}

export function GraveyardPicker({
  pieces, onPick, onCancel,
}: {
  pieces: Piece[]
  onPick: (pieceId: string) => void
  onCancel: () => void
}) {
  return (
    <div className="modal-backdrop">
      <div className="modal">
        <h2>Воскрешение</h2>
        <p className="muted">Выбери павшую фигуру, которую вернёшь на доску.</p>
        <div className="dead-grid">
          {pieces.map((p) => (
            <button key={p.id} type="button" className="dead-btn" onClick={() => onPick(p.id)}>
              <span className={`dead-glyph ${p.color}`}>{GLYPHS[p.type]}</span>
            </button>
          ))}
        </div>
        <div className="modal-actions">
          <button type="button" className="ghost" onClick={onCancel}>Отмена</button>
        </div>
      </div>
    </div>
  )
}

export function GameOverBanner({
  status, winner, onNew,
}: {
  status: 'checkmate' | 'stalemate' | 'draw'
  winner?: 'P1' | 'P2'
  onNew: () => void
}) {
  let title = 'Ничья'
  if (status === 'checkmate') title = `Мат! Победил ${winner ? playerLabel(winner) : ''}`
  if (status === 'stalemate') title = 'Пат — ничья'
  if (status === 'draw') title = 'Ничья: недостаточно материала'
  return (
    <div className="modal-backdrop">
      <div className="modal small game-over">
        <h2>{title}</h2>
        <button type="button" onClick={onNew}>Новая партия</button>
      </div>
    </div>
  )
}
