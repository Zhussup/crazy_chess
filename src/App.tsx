import React, { useEffect, useMemo, useState } from 'react'
import { useGame, tripleDestinations, playerLabel } from './state/store'
import { Board } from './ui/Board'
import { Hand } from './ui/Hand'
import { PlayerPlate, SidePanel } from './ui/Hud'
import { BilliardModal } from './ui/BilliardModal'
import { GraveyardPicker, GameOverBanner, PromotionPicker } from './ui/Modals'
import { CARD_DEFS } from './cards/registry'
import { legalMovesFrom } from './engine/moves'
import { createGame } from './engine/game'
import type { Pos } from './engine/types'

const SAVE_KEY = 'crazy-chess-save-v1'

export function App() {
  const { state, dispatch } = useGame()
  const { game } = state
  const [view3d, setView3d] = useState(true)
  const color = game.sides[game.turn]
  const orientation = game.sides.P1 === 'w' ? 'w' : 'b'
  const sel = state.selection

  const selected: Pos | null =
    sel?.kind === 'board' ? sel.from : sel?.kind === 'triple' ? sel.current : null

  const { moves, targets, hint } = useMemo(() => {
    if (!sel) {
      return {
        moves: [] as Pos[],
        targets: [] as Pos[],
        hint: state.blockUid
          ? 'Блок активирован: сделай обычный ход.'
          : 'Клик по своей фигуре — ход, или выбери карту в руке.',
      }
    }
    if (sel.kind === 'board') {
      const ms = legalMovesFrom(game, color, sel.from)
      return {
        moves: ms.map((m) => m.to),
        targets: [] as Pos[],
        hint: 'Выбери клетку для хода. Esc — отмена.',
      }
    }
    if (sel.kind === 'promo') {
      return { moves: [], targets: [], hint: 'Выбери фигуру для превращения.' }
    }
    if (sel.kind === 'card') {
      const def = CARD_DEFS[sel.cardId]
      const t = def.targets(game, sel.step, sel.picks) ?? []
      return {
        moves: [] as Pos[],
        targets: t,
        hint: `«${def.name}», шаг ${sel.step + 1} из ${def.steps.length}: выбери цель на доске.`,
      }
    }
    if (!sel.from || !sel.current) {
      const own: Pos[] = []
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          const p = game.board[r][c]
          if (p && p.color === color && legalMovesFrom(game, color, { r, c }).length > 0) {
            own.push({ r, c })
          }
        }
      return {
        moves: [] as Pos[],
        targets: own,
        hint: '«Три хода»: выбери фигуру, которая сделает серию.',
      }
    }
    return {
      moves: tripleDestinations(sel.preview, color, sel.current).map((m) => m.to),
      targets: [] as Pos[],
      hint: `«Три хода»: сделано ${sel.picks.length - 1} из 3. Кликай дальше или нажми «Готово».`,
    }
  }, [game, sel, color, state.blockUid])

  useEffect(() => {
    if (!state.toast) return
    const timer = window.setTimeout(() => dispatch({ type: 'CLEAR_TOAST' }), 3500)
    return () => window.clearTimeout(timer)
  }, [state.toast, dispatch])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dispatch({ type: 'CANCEL' })
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [dispatch])

  useEffect(() => {
    const isDemo = import.meta.env.DEV && new URLSearchParams(window.location.search).has('demo')
    if (isDemo) return
    try {
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(game))
    } catch {
      /* приватный режим — не критично */
    }
  }, [game])

  const newGame = () => dispatch({ type: 'NEW_GAME', game: createGame() })
  const triple = sel?.kind === 'triple' ? sel : null
  const turnColor = game.sides[game.turn]

  let statusText = ''
  if (game.status === 'checkmate') statusText = `Мат! Победил ${game.winner ? playerLabel(game.winner) : ''}`
  else if (game.status === 'stalemate') statusText = 'Пат — ничья'
  else if (game.status === 'draw') statusText = 'Ничья: недостаточно материала'

  return (
    <div className={`app ${view3d ? 'view-3d' : 'view-2d'}`}>
      <header className="topbar">
        <div className="brand">
          <span className="brand-mark">♞</span>
          <div>
            <h1>Безумные шахматы</h1>
            <p className="brand-sub">карточный шахматный хаос · hot-seat</p>
          </div>
        </div>

        <div className="topbar-center">
          <div className="turn-pill">
            <span className={`side-dot ${turnColor}`} />
            <span>Ход: {playerLabel(game.turn)}</span>
            <span className="ply">полуход {game.plyCount}</span>
          </div>
          {statusText && <div className="status-pill over">{statusText}</div>}
        </div>

        <div className="topbar-actions">
          <div className="segmented" role="group" aria-label="Режим отображения">
            <button type="button" className={!view3d ? 'on' : ''} onClick={() => setView3d(false)}>
              2D
            </button>
            <button type="button" className={view3d ? 'on' : ''} onClick={() => setView3d(true)}>
              3D
            </button>
          </div>
          <button type="button" className="btn-primary" onClick={newGame}>
            Новая партия
          </button>
        </div>
      </header>

      <main className="stage">
        <section className="board-area">
          <PlayerPlate player="P2" game={game} active={game.turn === 'P2'} />

          <div className={`board-frame ${view3d ? 'mode-3d' : 'mode-2d'}`}>
            <div className="board-3d">
              <Board
                game={game}
                orientation={orientation}
                selected={selected}
                moveSquares={moves}
                targetSquares={targets}
                lastMove={state.lastMove}
                onSquare={(pos) => dispatch({ type: 'BOARD_CLICK', pos })}
              />
            </div>
          </div>

          <PlayerPlate player="P1" game={game} active={game.turn === 'P1'} />

          <div className="hint-bar">
            <span className="hint-icon">✦</span>
            <span className="hint-text">{hint}</span>
            <div className="hint-actions">
              {triple && triple.picks.length >= 2 && (
                <button type="button" className="btn-gold" onClick={() => dispatch({ type: 'TRIPLE_FINISH' })}>
                  Готово ({triple.picks.length - 1}/3)
                </button>
              )}
              {sel && (
                <button type="button" className="btn-ghost" onClick={() => dispatch({ type: 'CANCEL' })}>
                  Отмена
                </button>
              )}
            </div>
          </div>
        </section>

        <SidePanel game={game} />
      </main>

      <div className="hands-dock">
        {(['P2', 'P1'] as const).map((pid) => (
          <Hand
            key={pid}
            player={pid}
            game={game}
            active={game.turn === pid}
            blockUid={state.blockUid}
            activeCardUid={sel?.kind === 'card' || sel?.kind === 'triple' ? sel.uid : null}
            onSelect={(uid) => dispatch({ type: 'SELECT_CARD', uid })}
          />
        ))}
      </div>

      {sel?.kind === 'promo' && (
        <PromotionPicker
          options={sel.options}
          onPick={(p) => dispatch({ type: 'PROMOTE', promo: p })}
          onCancel={() => dispatch({ type: 'CANCEL' })}
        />
      )}

      {state.modal?.kind === 'billiard' && (
        <BilliardModal
          game={game}
          start={state.modal.start}
          onConfirm={(angle, power) =>
            dispatch({ type: 'BILLIARD_CONFIRM', shot: { angle, power } })
          }
          onCancel={() => dispatch({ type: 'CANCEL' })}
        />
      )}

      {state.modal?.kind === 'deadPiece' && (
        <GraveyardPicker
          pieces={game.graveyard[color]}
          onPick={(id) => dispatch({ type: 'PICK_DEAD', pieceId: id })}
          onCancel={() => dispatch({ type: 'CANCEL' })}
        />
      )}

      {game.status !== 'playing' && (
        <GameOverBanner status={game.status} winner={game.winner} onNew={newGame} />
      )}

      {state.toast && <div className="toast">{state.toast}</div>}
    </div>
  )
}

export { SAVE_KEY }
