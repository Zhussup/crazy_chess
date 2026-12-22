import React, { useState } from 'react'
import type { PlayerId } from '../engine/types'
import { playerLabel } from '../state/store'

export interface NetInfo {
  status: 'off' | 'connecting' | 'host' | 'guest'
  code?: string
  myPlayer?: PlayerId
  players?: { P1: boolean; P2: boolean }
  error?: string
}

interface Props {
  info: NetInfo
  initialCode?: string
  onCreate: () => void
  onJoin: (code: string) => void
  onLeave: () => void
  onCopyLink: () => void
}

export function OnlinePanel({ info, initialCode, onCreate, onJoin, onLeave, onCopyLink }: Props) {
  const [code, setCode] = useState(initialCode ?? '')

  if (info.status === 'host' || info.status === 'guest') {
    const opponentOnline = info.players
      ? info.myPlayer === 'P1'
        ? info.players.P2
        : info.players.P1
      : false
    return (
      <section className="panel online-panel">
        <div className="panel-head">
          <h3>Онлайн</h3>
          <span className={`online-badge ${opponentOnline ? 'live' : ''}`}>
            {opponentOnline ? 'соперник в игре' : 'ждём соперника'}
          </span>
        </div>
        <div className="panel-body online-body">
          <div className="room-row">
            <span className="room-label">Комната</span>
            <span className="room-code">{info.code}</span>
            <button type="button" className="btn-ghost btn-small" onClick={onCopyLink}>
              Ссылка
            </button>
          </div>
          <div className="room-hint">
            Ты — {info.myPlayer ? playerLabel(info.myPlayer) : ''}. Передай другу код или ссылку —
            он откроет игру и введёт код.
          </div>
          <button type="button" className="btn-ghost btn-small leave" onClick={onLeave}>
            Выйти из комнаты
          </button>
        </div>
      </section>
    )
  }

  return (
    <section className="panel online-panel">
      <div className="panel-head">
        <h3>Онлайн</h3>
        {info.status === 'connecting' && <span className="online-badge">подключение…</span>}
      </div>
      <div className="panel-body online-body">
        <button type="button" className="btn-primary btn-small" onClick={onCreate}>
          Создать комнату
        </button>
        <div className="join-row">
          <input
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase().slice(0, 4))}
            placeholder="КОД"
            aria-label="Код комнаты"
          />
          <button
            type="button"
            className="btn-ghost btn-small"
            disabled={code.trim().length < 4}
            onClick={() => onJoin(code.trim())}
          >
            Войти
          </button>
        </div>
        {info.error && <div className="online-error">{info.error}</div>}
        <div className="room-hint">
          Друг открывает эту же игру и вводит код. Для игры по сети подними сервер
          (<code>npm run dev:all</code>) или собери и запусти <code>npm start</code>; для игры
          через интернет — общий сервер или туннель.
        </div>
      </div>
    </section>
  )
}
