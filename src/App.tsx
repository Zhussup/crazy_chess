import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useGame, tripleDestinations, playerLabel } from './state/store'
import { Board } from './ui/Board'
import { Hand } from './ui/Hand'
import { PlayerBar, SidePanel } from './ui/Hud'
import { BilliardModal } from './ui/BilliardModal'
import { GraveyardPicker, GameOverBanner, PromotionPicker } from './ui/Modals'
import { OnlinePanel, type NetInfo } from './ui/OnlinePanel'
import { ThemePanel } from './ui/ThemePanel'
import { TicTacToe } from './ui/TicTacToe'
import { makePieceSet } from './ui/pieces'
import { applyTheme, loadTheme, saveTheme, type Theme } from './ui/theme'
import { supportsWebGL } from './ui/webgl'
import { CARD_DEFS } from './cards/registry'
import { legalMovesFrom } from './engine/moves'
import { createGame } from './engine/game'
import { otherPlayer } from './engine/types'
import { NetClient } from './net/online'
import type { GameState, PlayerId, Pos } from './engine/types'

const Board3D = React.lazy(() => import('./ui/Board3D').then((m) => ({ default: m.Board3D })))

const SAVE_KEY = 'crazy-chess-save-v1'

export function App() {
  const { state, dispatch } = useGame()
  const { game } = state
  const sel = state.selection
  const color = game.sides[game.turn]

  const [view3d, setView3d] = useState<boolean>(() => supportsWebGL())
  const [theme, setTheme] = useState<Theme>(() => loadTheme())
  const [themeOpen, setThemeOpen] = useState(false)
  const pieceSet = useMemo(() => makePieceSet(theme), [theme])

  useEffect(() => {
    applyTheme(theme)
    saveTheme(theme)
  }, [theme])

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

  const online = netInfo.status === 'host' || netInfo.status === 'guest'
  // Чьими глазами смотрим: в онлайне — своими, за одним экраном — Игрока 1
  const viewer: PlayerId = online && netInfo.myPlayer ? netInfo.myPlayer : 'P1'
  const opponent = otherPlayer(viewer)
  const orientation = game.sides[viewer]
  const myTurn = !online || game.turn === netInfo.myPlayer

  const selected: Pos | null =
    sel?.kind === 'board' ? sel.from : sel?.kind === 'triple' ? sel.current : null

  const { moves, targets, hint } = useMemo(() => {
    if (!sel) {
      return {
        moves: [] as Pos[],
        targets: [] as Pos[],
        hint: state.blockUid
          ? 'Блок готов: сделай обычный ход.'
          : 'Выбери свою фигуру или карту.',
      }
    }
    if (sel.kind === 'board') {
      return {
        moves: legalMovesFrom(game, color, sel.from).map((m) => m.to),
        targets: [] as Pos[],
        hint: 'Куда ходим? Esc — отмена.',
      }
    }
    if (sel.kind === 'promo') return { moves: [], targets: [], hint: 'Превращение: выбери фигуру.' }
    if (sel.kind === 'card') {
      const def = CARD_DEFS[sel.cardId]
      return {
        moves: [] as Pos[],
        targets: def.targets(game, sel.step, sel.picks) ?? [],
        hint: `${def.name} — шаг ${sel.step + 1} из ${def.steps.length}: выбери цель.`,
      }
    }
    if (!sel.from || !sel.current) {
      const own: Pos[] = []
      for (let r = 0; r < 8; r++)
        for (let c = 0; c < 8; c++) {
          const p = game.board[r][c]
          if (p && p.color === color && legalMovesFrom(game, color, { r, c }).length) own.push({ r, c })
        }
      return { moves: [] as Pos[], targets: own, hint: 'Три хода: выбери фигуру.' }
    }
    return {
      moves: tripleDestinations(sel.preview, color, sel.current).map((m) => m.to),
      targets: [] as Pos[],
      hint: `Три хода: сделано ${sel.picks.length - 1} из 3.`,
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
        setNetInfo({ status: info.status, code: info.code, myPlayer: info.player, players: info.players })
        if (received) {
          lastReceivedRef.current = received
          dispatch({ type: 'SERVER_STATE', game: received, lastMove })
        }
        dispatch({ type: 'SET_TOAST', message: `Комната ${info.code}. Ты — ${playerLabel(info.player)}.` })
      },
      onState: (received, lastMove) => {
        lastReceivedRef.current = received
        dispatch({ type: 'SERVER_STATE', game: received, lastMove })
      },
      onPresence: (players) => setNetInfo((prev) => (prev.status === 'off' ? prev : { ...prev, players })),
      onError: (message) => {
        setNetInfo((prev) => ({ ...prev, error: message, status: prev.status === 'connecting' ? 'off' : prev.status }))
        dispatch({ type: 'SET_TOAST', message })
      },
      onClose: () => {
        netRef.current = null
        setNetInfo((prev) => (prev.status === 'off' ? prev : { ...prev, status: 'off', error: 'Соединение потеряно' }))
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

  // Каждое новое локальное состояние уходит сопернику
  useEffect(() => {
    if (!online) return
    if (game === lastReceivedRef.current) return
    netRef.current?.pushState(game, state.lastMove)
  }, [game, state.lastMove, online])

  const notifyNotYourTurn = useCallback(
    () => dispatch({ type: 'SET_TOAST', message: 'Сейчас ход соперника' }),
    [dispatch],
  )
  const onSquare = useCallback(
    (pos: Pos) => {
      if (game.minigame) return
      if (!myTurn) return notifyNotYourTurn()
      dispatch({ type: 'BOARD_CLICK', pos })
    },
    [dispatch, myTurn, notifyNotYourTurn, game.minigame],
  )
  const selectCard = (uid: string) => {
    if (!myTurn) return notifyNotYourTurn()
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
  let statusText = ''
  if (game.status === 'checkmate') statusText = `Мат. Победил ${game.winner ? playerLabel(game.winner) : ''}`
  else if (game.status === 'stalemate') statusText = 'Пат'
  else if (game.status === 'draw') statusText = 'Ничья'

  const boardProps = {
    game, orientation, selected, moveSquares: moves, targetSquares: targets,
    lastMove: state.lastMove, onSquare, theme,
  }

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <span className="brand-name">Безумные шахматы</span>
          <span className="brand-sub">{online ? `комната ${netInfo.code}` : 'за одним экраном'}</span>
        </div>
        <div className="turn-pill" aria-live="polite">
          <span className={`swatch ${color}`} aria-hidden="true" />
          <span>Ход: {playerLabel(game.turn)}</span>
          <span className="ply">полуход {game.plyCount}</span>
          {statusText && <span className="turn-status">{statusText}</span>}
        </div>
        <nav className="topbar-actions">
          <div className="segmented" role="group" aria-label="Вид доски">
            <button type="button" className={!view3d ? 'is-on' : ''} onClick={() => setView3d(false)}>2D</button>
            <button type="button" className={view3d ? 'is-on' : ''} onClick={() => setView3d(true)}>3D</button>
          </div>
          <button type="button" className={`btn ${themeOpen ? 'is-on' : ''}`} onClick={() => setThemeOpen((v) => !v)}>
            Цвета
          </button>
          <button type="button" className="btn btn-primary" onClick={newGame}>Новая партия</button>
        </nav>
      </header>

      <main className="layout">
        <section className="board-column">
          <PlayerBar player={opponent} game={game} active={game.turn === opponent} />
          <div className="board-frame">
            {view3d ? (
              <Suspense fallback={<div className="board3d-loading">Загрузка 3D…</div>}>
                <Board3D {...boardProps} />
              </Suspense>
            ) : (
              <Board {...boardProps} />
            )}
            {game.minigame && (
              <TicTacToe
                game={game}
                canAct={myTurn}
                onMark={(cell) => dispatch({ type: 'TTT_MARK', cell })}
              />
            )}
          </div>
          <PlayerBar player={viewer} game={game} active={game.turn === viewer} you={online} />

          <div className="hint-bar">
            <span className="hint-text">
              {game.minigame ? 'Идут крестики-нолики.' : online && !myTurn ? 'Ход соперника.' : hint}
            </span>
            <span className="hint-actions">
              {triple && triple.picks.length >= 2 && (
                <button type="button" className="btn btn-primary" onClick={() => dispatch({ type: 'TRIPLE_FINISH' })}>
                  Готово {triple.picks.length - 1}/3
                </button>
              )}
              {sel && (
                <button type="button" className="btn" onClick={() => dispatch({ type: 'CANCEL' })}>Отмена</button>
              )}
            </span>
          </div>

          <div className="hands">
            {([opponent, viewer] as PlayerId[]).map((pid) => (
              <Hand
                key={pid}
                player={pid}
                game={game}
                active={game.turn === pid && myTurn}
                hidden={online && pid !== viewer}
                label={online ? (pid === viewer ? 'Твои карты' : 'Карты соперника') : undefined}
                blockUid={state.blockUid}
                activeCardUid={sel?.kind === 'card' || sel?.kind === 'triple' ? sel.uid : null}
                onSelect={selectCard}
              />
            ))}
          </div>
        </section>

        <aside className="sidebar">
          {themeOpen && <ThemePanel theme={theme} onChange={setTheme} onClose={() => setThemeOpen(false)} />}
          <OnlinePanel
            info={netInfo}
            initialCode={initialRoom}
            onCreate={createRoom}
            onJoin={joinRoom}
            onLeave={leaveRoom}
            onCopyLink={copyLink}
          />
          <SidePanel game={game} pieceSet={pieceSet} />
        </aside>
      </main>

      {sel?.kind === 'promo' && (
        <PromotionPicker
          options={sel.options}
          color={color}
          pieceSet={pieceSet}
          onPick={(p) => dispatch({ type: 'PROMOTE', promo: p })}
          onCancel={() => dispatch({ type: 'CANCEL' })}
        />
      )}
      {state.modal?.kind === 'billiard' && (
        <BilliardModal
          game={game}
          start={state.modal.start}
          theme={theme}
          orientation={orientation}
          onConfirm={(angle, power) => dispatch({ type: 'BILLIARD_CONFIRM', shot: { angle, power } })}
          onCancel={() => dispatch({ type: 'CANCEL' })}
        />
      )}
      {state.modal?.kind === 'deadPiece' && (
        <GraveyardPicker
          pieces={game.graveyard[color]}
          pieceSet={pieceSet}
          onPick={(id) => dispatch({ type: 'PICK_DEAD', pieceId: id })}
          onCancel={() => dispatch({ type: 'CANCEL' })}
        />
      )}
      {game.status !== 'playing' && <GameOverBanner status={game.status} winner={game.winner} onNew={newGame} />}
      {state.toast && <div className="toast" role="status">{state.toast}</div>}
    </div>
  )
}

export { SAVE_KEY }
