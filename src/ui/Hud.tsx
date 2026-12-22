import React from 'react'
import { findKing, isKingInCheck } from '../engine/board'
import { material } from '../engine/types'
import type { GameState, PlayerId } from '../engine/types'
import { GLYPHS } from './glyphs'
import { playerLabel } from '../state/store'

export function PlayerPlate({
  player, game, active,
}: {
  player: PlayerId
  game: GameState
  active: boolean
}) {
  const color = game.sides[player]
  const points = material(game.board, color)
  const hearts = Math.max(0, Math.min(10, Math.round((points / 39) * 10)))
  return (
    <div className={`player-plate ${active ? 'active' : ''} ${color}`}>
      <span className={`plate-avatar ${color}`}>{color === 'w' ? '♔' : '♚'}</span>
      <div className="plate-meta">
        <span className="plate-name">{playerLabel(player)}</span>
        <span className="plate-side">
          {color === 'w' ? 'белые' : 'чёрные'}
          {active ? ' · ходит' : ''}
        </span>
      </div>
      <div className="plate-material" title={`Материал: ${points}`}>
        {game.minecraftHud ? (
          <span className="hearts">
            {'♥'.repeat(hearts)}
            <span className="hearts-empty">{'♡'.repeat(10 - hearts)}</span>
          </span>
        ) : (
          <>
            <span className="coin">◆</span>
            <span className="points">{points}</span>
          </>
        )}
      </div>
    </div>
  )
}

export function SidePanel({ game }: { game: GameState }) {
  const turnColor = game.sides[game.turn]
  const inCheck = isKingInCheck(game.board, turnColor) && !!findKing(game.board, turnColor)

  let status = 'Партия идёт'
  if (game.status === 'checkmate') {
    status = `Мат! Победил ${game.winner ? playerLabel(game.winner) : ''}`
  } else if (game.status === 'stalemate') {
    status = 'Пат — ничья'
  } else if (game.status === 'draw') {
    status = 'Ничья: недостаточно материала'
  } else if (inCheck) {
    status = 'Шах!'
  }

  const heats = game.effects.filter((e) => e.kind === 'heat')
  const blocks = game.effects.filter((e) => e.kind === 'block')
  const towers: { left: number }[] = []
  for (const row of game.board)
    for (const p of row) {
      if (p?.type === 'tower' && (p.towerTurns ?? 0) > 0) towers.push({ left: p.towerTurns ?? 0 })
    }

  return (
    <div className="side-panels">
      <section className="panel status-panel">
        <div className="panel-head">
          <h3>Статус</h3>
          <span className={`status-badge ${game.status !== 'playing' ? 'over' : inCheck ? 'check' : ''}`}>
            {status}
          </span>
        </div>
        <div className="panel-body status-lines">
          <div className="status-line">
            <span>Ход</span>
            <strong>{playerLabel(game.turn)} · {turnColor === 'w' ? 'белые' : 'чёрные'}</strong>
          </div>
          <div className="status-line">
            <span>Полуход</span>
            <strong>{game.plyCount}</strong>
          </div>
          <div className="status-line">
            <span>Режим</span>
            <strong>{game.minecraftHud ? 'Майнкрафт' : 'Классический HUD'}</strong>
          </div>
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><h3>Эффекты</h3></div>
        <div className="panel-body effects-list">
          {heats.length === 0 && blocks.length === 0 && towers.length === 0 && (
            <span className="muted-text">Активных эффектов нет</span>
          )}
          {heats.map((e, i) => (
            <span key={`h${i}`} className="effect-chip heat">
              🔥 Жара · {e.kind === 'heat' ? e.turnsLeft : 0} ход.
            </span>
          ))}
          {blocks.map((e, i) => (
            <span key={`b${i}`} className="effect-chip block">🚫 Блок · пропуск хода</span>
          ))}
          {towers.map((t, i) => (
            <span key={`t${i}`} className="effect-chip tower">🏰 Башня · {t.left} ход.</span>
          ))}
        </div>
      </section>

      <section className="panel">
        <div className="panel-head"><h3>Потери</h3></div>
        <div className="panel-body captured-list">
          {(['P1', 'P2'] as const).map((pid) => {
            const color = game.sides[pid]
            const dead = game.graveyard[color]
            return (
              <div className="captured-row" key={pid}>
                <span className="captured-label">{playerLabel(pid)}</span>
                <span className="captured-pieces">
                  {dead.length === 0
                    ? <span className="muted-text">—</span>
                    : dead.map((p, i) => (
                        <span key={`${p.id}-${i}`} className={`captured-piece ${p.color}`}>
                          {GLYPHS[p.type]}
                        </span>
                      ))}
                </span>
              </div>
            )
          })}
        </div>
      </section>

      <section className="panel log-panel">
        <div className="panel-head"><h3>Журнал</h3></div>
        <div className="panel-body">
          <ol className="log-list">
            {game.log.slice(-16).reverse().map((entry, i) => (
              <li key={`${entry.ply}-${i}`}>
                <span className="log-ply">{entry.ply}</span>
                <span>{entry.text}</span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="panel help-panel">
        <div className="panel-head"><h3>Подсказки</h3></div>
        <div className="panel-body help-list">
          <span>Клик по своей фигуре — ход.</span>
          <span>Клик по карте — активация, затем выбери цель на доске.</span>
          <span>«Блок» играется вместе со следующим ходом.</span>
          <span>Esc отменяет выбор.</span>
        </div>
      </section>
    </div>
  )
}
