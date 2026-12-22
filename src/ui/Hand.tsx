import React from 'react'
import { CARD_DEFS } from '../cards/registry'
import type { CardInstance, GameState, PlayerId } from '../engine/types'
import { playerLabel } from '../state/store'
import { CARD_PALETTE, CardArt } from './cardArt'

export function cardEnabled(game: GameState, inst: CardInstance): boolean {
  const def = CARD_DEFS[inst.cardId]
  if (def.timing === 'withMove') return true
  if (def.steps.length === 1 && def.steps[0] === 'none') {
    return def.canPlay(game, [], Math.random)
  }
  const targets = def.targets(game, 0, [])
  if (targets === null) return def.seemsPlayable(game)
  return targets.length > 0
}

interface HandProps {
  player: PlayerId
  game: GameState
  active: boolean
  blockUid: string | null
  activeCardUid: string | null
  onSelect: (uid: string) => void
}

export function Hand({ player, game, active, blockUid, activeCardUid, onSelect }: HandProps) {
  const hand = game.hands[player]
  const color = game.sides[player]
  return (
    <div className={`hand-shelf ${active ? 'active' : ''}`}>
      <div className="shelf-head">
        <span className={`side-dot ${color}`} />
        <span className="shelf-title">
          {playerLabel(player)}
          <span className="shelf-sub">{color === 'w' ? 'белые' : 'чёрные'}{active ? ' · ходит' : ''}</span>
        </span>
        <span className="shelf-count">{hand.length}/6</span>
      </div>
      <div className="cards-row">
        {hand.length === 0 && <div className="empty-hand">Карт пока нет — они начнут выпадать с третьего хода</div>}
        {hand.map((inst) => {
          const def = CARD_DEFS[inst.cardId]
          const palette = CARD_PALETTE[inst.cardId]
          const enabled = active && cardEnabled(game, inst)
          const armed = blockUid === inst.uid
          const chosen = activeCardUid === inst.uid
          const stateClass = !active ? 'inactive' : enabled ? '' : 'disabled'
          return (
            <button
              key={inst.uid}
              type="button"
              className={[
                'game-card',
                stateClass,
                armed ? 'armed' : '',
                chosen ? 'chosen' : '',
                active ? 'in-hand' : '',
              ].join(' ')}
              style={{
                '--cf': palette.from,
                '--ct': palette.to,
                '--accent': palette.accent,
              } as React.CSSProperties}
              onClick={() => enabled && onSelect(inst.uid)}
              title={def.text}
            >
              <span className="card-3d">
                <span className="card-art">
                  <CardArt cardId={inst.cardId} />
                </span>
                <span className="card-sigil">{def.icon}</span>
                <span className="card-body">
                  <span className="card-title">{def.name}</span>
                  <span className="card-kind">
                    {def.timing === 'withMove' ? '+ ход' : def.steps.length > 1 ? 'выбор цели' : 'действие'}
                  </span>
                </span>
                <span className="card-shine" />
                {armed && <span className="card-badge">готово</span>}
              </span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
