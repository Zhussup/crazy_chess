import React from 'react'
import type { GameState } from '../engine/types'
import { otherPlayer } from '../engine/types'
import { playerLabel } from '../state/store'
import { TTT_LINES } from '../cards/tictactoe'

function Mark({ mark }: { mark: 'X' | 'O' }) {
  return (
    <svg viewBox="0 0 100 100" className="ttt-mark" aria-label={mark === 'X' ? 'крестик' : 'нолик'}>
      {mark === 'X'
        ? <path d="M22 22 L78 78 M78 22 L22 78" stroke="currentColor" strokeWidth="10" fill="none" strokeLinecap="square" />
        : <circle cx="50" cy="50" r="28" stroke="currentColor" strokeWidth="10" fill="none" />}
    </svg>
  )
}

export function TicTacToe({
  game, canAct, onMark,
}: {
  game: GameState
  /** Может ли этот экран ставить знак прямо сейчас */
  canAct: boolean
  onMark: (cell: number) => void
}) {
  const mg = game.minigame
  if (!mg) return null
  const oPlayer = otherPlayer(mg.xPlayer)
  const turnMark = game.turn === mg.xPlayer ? 'X' : 'O'
  // Подсветка «двух в ряд», чтобы было видно угрозы
  const threats = new Set<number>()
  for (const line of TTT_LINES) {
    const marks = line.map((i) => mg.cells[i])
    const empty = line.filter((i) => !mg.cells[i])
    if (empty.length === 1 && marks.filter(Boolean).length === 2 && marks.filter(Boolean)[0] === marks.filter(Boolean)[1]) {
      threats.add(empty[0])
    }
  }

  return (
    <div className="ttt-overlay" role="dialog" aria-label="Крестики-нолики">
      <div className="ttt">
        <header className="ttt-head">
          <h2>Крестики-нолики</h2>
          <p>
            X — {playerLabel(mg.xPlayer)} · O — {playerLabel(oPlayer)}
          </p>
          <p className="ttt-turn">
            Ставит {turnMark}: {playerLabel(game.turn)}{canAct ? '' : ' — ждём'}
          </p>
        </header>
        <div className="ttt-grid">
          {mg.cells.map((cell, i) => (
            <button
              key={i}
              type="button"
              className={`ttt-cell ${!cell && threats.has(i) ? 'is-threat' : ''}`}
              disabled={!!cell || !canAct}
              onClick={() => onMark(i)}
              aria-label={`Клетка ${i + 1}`}
            >
              {cell && <Mark mark={cell} />}
            </button>
          ))}
        </div>
        <p className="muted ttt-note">Победитель берёт 2 карты, проигравший сбрасывает одну.</p>
      </div>
    </div>
  )
}
