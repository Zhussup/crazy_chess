import React from 'react'
import type { PieceRenderObject } from 'react-chessboard'
import { findKing, isKingInCheck } from '../engine/board'
import { material } from '../engine/types'
import type { GameState, PlayerId } from '../engine/types'
import { playerLabel } from '../state/store'
import { PieceIcon } from './pieces'

export function PlayerBar({
  player, game, active, you,
}: {
  player: PlayerId
  game: GameState
  active: boolean
  you?: boolean
}) {
  const color = game.sides[player]
  const points = material(game.board, color)
  const hearts = Math.max(0, Math.min(10, Math.round((points / 39) * 10)))
  return (
    <div className={`player-bar ${active ? 'is-active' : ''}`}>
      <span className={`swatch ${color}`} aria-hidden="true" />
      <span className="player-name">
        {playerLabel(player)}
        {you && <span className="player-you">ты</span>}
      </span>
      <span className="player-side">{color === 'w' ? 'белые' : 'чёрные'}</span>
      {active && <span className="player-turn">ходит</span>}
      <span className="player-material" title={`Материал: ${points}`}>
        {game.minecraftHud
          ? <span className="hearts">{'♥'.repeat(hearts)}<span className="hearts-empty">{'♡'.repeat(10 - hearts)}</span></span>
          : points}
      </span>
    </div>
  )
}

export function SidePanel({ game, pieceSet }: { game: GameState; pieceSet: PieceRenderObject }) {
  const turnColor = game.sides[game.turn]
  const inCheck = isKingInCheck(game.board, turnColor) && !!findKing(game.board, turnColor)

  let status = 'Идёт партия'
  if (game.status === 'checkmate') status = `Мат. Победил ${game.winner ? playerLabel(game.winner) : ''}`
  else if (game.status === 'stalemate') status = 'Пат. Ничья'
  else if (game.status === 'draw') status = 'Ничья: мало материала'
  else if (game.minigame) status = 'Крестики-нолики'
  else if (inCheck) status = 'Шах'

  const effects: string[] = []
  for (const e of game.effects) {
    if (e.kind === 'heat') effects.push(`Жара — ${e.side === 'w' ? 'белые' : 'чёрные'}, ещё ${e.turnsLeft} х.`)
    if (e.kind === 'block') effects.push(`Блок — ${e.side === 'w' ? 'белые' : 'чёрные'} пропускают ход`)
    if (e.kind === 'frozen') effects.push(`Гаишник — фигура стоит ещё ${e.turnsLeft} х.`)
  }
  for (const row of game.board)
    for (const p of row) {
      if (p?.type === 'tower' && (p.towerTurns ?? 0) > 0) effects.push(`Башня — ещё ${p.towerTurns} х.`)
      if (p?.type === 'creeper') effects.push(`Крипер — взрыв через ${p.fuse ?? 0}`)
    }

  return (
    <div className="side-panels">
      <section className="panel">
        <h3>Статус</h3>
        <dl className="kv">
          <dt>Состояние</dt>
          <dd className={inCheck || game.status !== 'playing' ? 'strong' : ''}>{status}</dd>
          <dt>Ход</dt>
          <dd>{playerLabel(game.turn)}, {turnColor === 'w' ? 'белые' : 'чёрные'}</dd>
          <dt>Полуход</dt>
          <dd>{game.plyCount}</dd>
        </dl>
      </section>

      <section className="panel">
        <h3>Эффекты</h3>
        {effects.length === 0
          ? <p className="muted">Нет</p>
          : <ul className="plain-list">{effects.map((t, i) => <li key={i}>{t}</li>)}</ul>}
      </section>

      <section className="panel">
        <h3>Потери</h3>
        {(['P1', 'P2'] as const).map((pid) => {
          const dead = game.graveyard[game.sides[pid]]
          return (
            <div className="captured-row" key={pid}>
              <span className="captured-label">{playerLabel(pid)}</span>
              <span className="captured-pieces">
                {dead.length === 0
                  ? <span className="muted">—</span>
                  : dead.map((p, i) => <PieceIcon key={`${p.id}-${i}`} piece={p} set={pieceSet} size={20} />)}
              </span>
            </div>
          )
        })}
      </section>

      <section className="panel">
        <h3>Журнал</h3>
        <ol className="log-list">
          {game.log.slice(-18).reverse().map((entry, i) => (
            <li key={`${entry.ply}-${i}`}>
              <span className="log-ply">{entry.ply}</span>
              <span>{entry.text}</span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
