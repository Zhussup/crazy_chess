import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useGame, tripleDestinations, playerLabel } from './state/store'
import { Board } from './ui/Board'
import { Hand } from './ui/Hand'
import { PlayerPlate, SidePanel } from './ui/Hud'
import { BilliardModal } from './ui/BilliardModal'
import { GraveyardPicker, GameOverBanner, PromotionPicker } from './ui/Modals'
import { OnlinePanel, type NetInfo } from './ui/OnlinePanel'
import { supportsWebGL } from './ui/webgl'
import { CARD_DEFS } from './cards/registry'
import { legalMovesFrom } from './engine/moves'
import { createGame } from './engine/game'
import { NetClient } from './net/online'
import type { GameState, Pos } from './engine/types'

const Board3D = React.lazy(() =>
  import('./ui/Board3D').then((m) => ({ default: m.Board3D })),
)

const SAVE_KEY = 'crazy-chess-save-v1'

export function App() {
  const { state, dispatch } = useGame()
  const { game } = state
  const [view3d, setView3d] = useState<boolean>(() => supportsWebGL())
  const color = game.sides[game.turn]
  const orientation = game.sides.P1 === 'w' ? 'w' : 'b'
  const sel = state.selection

  const netRef = useRef<NetClient | null>(null)
  const lastReceivedRef = useRef<GameState | null>(null)
  const [netInfo, setNetInfo] = useState<NetInfo>({ status: 'off' })
  const initialRoom = useMemo(() => {
    try {
      return new URLSearchParams(window.location.search).get('room')?.toUpperCase() ?? ''
    } catch {
      return ''
    }
  }, [])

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

  const ensureNet = useCallback(async () => {
    if (netRef.current?.isOpen()) return netRef.current
    const client = new NetClient({
      onRoom: (info, received, lastMove) => {
        setNetInfo({
          status: info.status,
          code: info.code,
          myPlayer: info.player,
          players: info.players,
        })
        if (received) {
          lastReceivedRef.current = received
          dispatch({ type: 'SERVER_STATE', game: received, lastMove })
        }
        dispatch({
          type: 'SET_TOAST',
          message: `Комната ${info.code}. Ты — ${playerLabel(info.player)}.`,
        })
      },
      onState: (received, lastMove) => {
        lastReceivedRef.current = received
        dispatch({ type: 'SERVER_STATE', game: received, lastMove })
      },
      onPresence: (players) =>
        setNetInfo((prev) => (prev.status === 'off' ? prev : { ...prev, players })),
      onError: (message) => {
        setNetInfo((prev) => ({
          ...prev,
          error: message,
          status: prev.status === 'connecting' ? 'off' : prev.status,
        }))
        dispatch({ type: 'SET_TOAST', message })
      },
      onClose: () => {
        netRef.current = null
        setNetInfo((prev) =>
          prev.status === 'off'
            ? prev
            : { ...prev, status: 'off', error: 'Соединение потеряно' },
        )
      },
    })
    await client.connect()
    netRef.current = client
    return client
  }, [dispatch])

  const createRoom = useCallback(async () => {
    setNetInfo({ status: 'connecting' })
    try {
      const net = await ensureNet()
      const fresh = createGame()
      dispatch({ type: 'NEW_GAME', game: fresh })
      net.create(fresh)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Не удалось создать комнату'
      setNetInfo({ status: 'off', error: message })
      dispatch({ type: 'SET_TOAST', message })
    }
  }, [dispatch, ensureNet])

  const joinRoom = useCallback(async (code: string) => {
    setNetInfo({ status: 'connecting' })
    try {
      const net = await ensureNet()
      net.join(code)
    } catch (e) {
      const message = e instanceof Error ? e.message : 'Не удалось подключиться'
      setNetInfo({ status: 'off', error: message })
      dispatch({ type: 'SET_TOAST', message })
    }
  }, [dispatch, ensureNet])

  const leaveRoom = useCallback(() => {
    netRef.current?.close()
    netRef.current = null
    setNetInfo({ status: 'off' })
  }, [])

  const copyLink = useCallback(() => {
    if (!netInfo.code) return
    const link = `${window.location.origin}${window.location.pathname}?room=${netInfo.code}`
    if (navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(link).then(
        () => dispatch({ type: 'SET_TOAST', message: 'Ссылка скопирована' }),
        () => dispatch({ type: 'SET_TOAST', message: link }),
      )
    } else {
      dispatch({ type: 'SET_TOAST', message: link })
    }
  }, [netInfo.code, dispatch])

  // Отправляем сопернику каждое новое локальное состояние партии
  useEffect(() => {
    if (netInfo.status !== 'host' && netInfo.status !== 'guest') return
    if (game === lastReceivedRef.current) return
    netRef.current?.pushState(game, state.lastMove)
  }, [game, state.lastMove, netInfo.status])

  const online = netInfo.status === 'host' || netInfo.status === 'guest'
  const myTurn = !online || game.turn === netInfo.myPlayer
  const notifyNotYourTurn = useCallback(
    () => dispatch({ type: 'SET_TOAST', message: 'Сейчас ход соперника — дождись его' }),
    [dispatch],
  )
  const onSquare = useCallback(
    (pos: Pos) => {
      if (!myTurn) {
        notifyNotYourTurn()
        return
      }
      dispatch({ type: 'BOARD_CLICK', pos })
    },
    [dispatch, myTurn, notifyNotYourTurn],
  )
  const selectCard = (uid: string) => {
    if (!myTurn) {
      notifyNotYourTurn()
      return
    }
    dispatch({ type: 'SELECT_CARD', uid })
  }
  const newGame = () => {
    const fresh = createGame()
    dispatch({ type: 'NEW_GAME', game: fresh })
    if (online) {
      lastReceivedRef.current = fresh
      netRef.current?.reset(fresh)
    }
  }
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
            <p className="brand-sub">карточный шахматный хаос · онлайн и hot-seat</p>
          </div>
        </div>

        <div className="topbar-center">
          <div className="turn-pill">
            <span className={`side-dot ${turnColor}`} />
            <span>Ход: {playerLabel(game.turn)}</span>
            <span className="ply">полуход {game.plyCount}</span>
          </div>
          {netInfo.code && (
            <div className={`room-pill ${netInfo.players?.P1 && netInfo.players?.P2 ? 'live' : ''}`}>
              комната {netInfo.code}
            </div>
          )}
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

          <div className="board-frame">
            {view3d ? (
              <Suspense fallback={<div className="board3d-loading">Собираем 3D-доску…</div>}>
                <Board3D
                  game={game}
                  orientation={orientation}
                  selected={selected}
                  moveSquares={moves}
                  targetSquares={targets}
                  lastMove={state.lastMove}
                  onSquare={onSquare}
                />
              </Suspense>
            ) : (
              <Board
                game={game}
                orientation={orientation}
                selected={selected}
                moveSquares={moves}
                targetSquares={targets}
                lastMove={state.lastMove}
                onSquare={onSquare}
              />
            )}
          </div>

          <PlayerPlate player="P1" game={game} active={game.turn === 'P1'} />

          <div className="hint-bar">
            <span className="hint-icon">✦</span>
            <span className="hint-text">
              {online && !myTurn ? 'Ход соперника — подожди.' : hint}
            </span>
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

        <aside className="sidebar">
          <OnlinePanel
            info={netInfo}
            initialCode={initialRoom}
            onCreate={createRoom}
            onJoin={joinRoom}
            onLeave={leaveRoom}
            onCopyLink={copyLink}
          />
          <SidePanel game={game} />
        </aside>
      </main>

      <div className="hands-dock">
        {(['P2', 'P1'] as const).map((pid) => (
          <Hand
            key={pid}
            player={pid}
            game={game}
            active={game.turn === pid && myTurn}
            blockUid={state.blockUid}
            activeCardUid={sel?.kind === 'card' || sel?.kind === 'triple' ? sel.uid : null}
            onSelect={selectCard}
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
