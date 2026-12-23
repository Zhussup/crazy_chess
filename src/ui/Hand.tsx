import React from 'react'
import { CARD_DEFS, CARD_LIST } from '../cards/registry'
import type { CardInstance, GameState, PlayerId } from '../engine/types'
import { playerLabel } from '../state/store'
import { CardArt } from './cardArt'

const CARD_NUMBER = new Map(CARD_LIST.map((d, i) => [d.id, String(i + 1).padStart(2, '0')]))

export function cardEnabled(game: GameState, inst: CardInstance): boolean {
  if (game.minigame) return false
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
  /** Скрыть лицо карт (карты соперника в онлайне) */
  hidden?: boolean
  label?: string
  blockUid: string | null
  activeCardUid: string | null
  onSelect: (uid: string) => void
}

export function Hand({
  player, game, active, hidden = false, label, blockUid, activeCardUid, onSelect,
}: HandProps) {
  const hand = game.hands[player]
  return (
    <section className={`hand ${active ? 'is-active' : ''}`} aria-label={`Карты: ${playerLabel(player)}`}>
      <header className="hand-head">
        <span className="hand-title">{label ?? playerLabel(player)}</span>
        <span className="hand-count">{hand.length}/6</span>
      </header>
      <div className="cards-row">
        {hand.length === 0 && <div className="empty-hand">Карт нет. Они выпадают с третьего хода, раз в два хода.</div>}
        {hand.map((inst) => {
          if (hidden) {
            return <div key={inst.uid} className="card card-back" aria-label="Карта соперника" />
          }
          const def = CARD_DEFS[inst.cardId]
          const enabled = active && cardEnabled(game, inst)
          const armed = blockUid === inst.uid
          const chosen = activeCardUid === inst.uid
          return (
            <button
              key={inst.uid}
              type="button"
              className={[
                'card',
                !active ? 'is-idle' : enabled ? '' : 'is-disabled',
                armed || chosen ? 'is-selected' : '',
              ].join(' ')}
              onClick={() => enabled && onSelect(inst.uid)}
              title={def.text}
            >
              <span className="card-top">
                <span className="card-no">{CARD_NUMBER.get(def.id)}</span>
                <span className="card-tag">{def.timing === 'withMove' ? '+ход' : armed ? 'готово' : ''}</span>
              </span>
              <span className="card-art"><CardArt cardId={def.id} /></span>
              <span className="card-name">{def.name}</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
