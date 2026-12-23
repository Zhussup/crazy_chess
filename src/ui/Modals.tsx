import React from 'react'
import type { PieceRenderObject } from 'react-chessboard'
import type { Color, Move, Piece, PieceType } from '../engine/types'
import { playerLabel } from '../state/store'
import { PieceIcon } from './pieces'
import { PIECE_NAMES } from './glyphs'

export function PromotionPicker({
  options, color, pieceSet, onPick, onCancel,
}: {
  options: Move[]
  color: Color
  pieceSet: PieceRenderObject
  onPick: (p: PieceType) => void
  onCancel: () => void
}) {
  const types = Array.from(new Set(options.map((m) => m.promo!)))
  return (
    <div className="modal-backdrop">
      <div className="modal modal-small">
        <h2>Превращение</h2>
        <p className="muted">
          Кубик решит, что будет: пешку отбросит на старт, обычное превращение, рой из пяти пешек
          или бильярд. Выбери фигуру на случай обычного превращения.
        </p>
        <div className="promo-grid">
          {types.map((t) => (
            <button key={t} type="button" className="promo-btn" onClick={() => onPick(t)}>
              <PieceIcon piece={{ color, type: t }} set={pieceSet} size={44} />
              <span>{PIECE_NAMES[t]}</span>
            </button>
          ))}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-quiet" onClick={onCancel}>Отмена</button>
        </div>
      </div>
    </div>
  )
}

export function GraveyardPicker({
  pieces, pieceSet, onPick, onCancel,
}: {
  pieces: Piece[]
  pieceSet: PieceRenderObject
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
            <button key={p.id} type="button" className="dead-btn" onClick={() => onPick(p.id)} title={PIECE_NAMES[p.type]}>
              <PieceIcon piece={p} set={pieceSet} size={40} />
            </button>
          ))}
        </div>
        <div className="modal-actions">
          <button type="button" className="btn btn-quiet" onClick={onCancel}>Отмена</button>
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
  if (status === 'checkmate') title = `Мат. Победил ${winner ? playerLabel(winner) : ''}`
  if (status === 'stalemate') title = 'Пат. Ничья'
  if (status === 'draw') title = 'Ничья: недостаточно материала'
  return (
    <div className="modal-backdrop">
      <div className="modal modal-small game-over">
        <h2>{title}</h2>
        <button type="button" className="btn btn-primary" onClick={onNew}>Новая партия</button>
      </div>
    </div>
  )
}
