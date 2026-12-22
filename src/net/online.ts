import type { GameState, PlayerId, Pos } from '../engine/types'

export type LastMove = { from: Pos; to: Pos } | null

export interface NetRoomInfo {
  status: 'host' | 'guest'
  code: string
  player: PlayerId
  players: { P1: boolean; P2: boolean }
}

export interface NetHandlers {
  onRoom: (info: NetRoomInfo, state: GameState | null, lastMove: LastMove) => void
  onState: (state: GameState, lastMove: LastMove) => void
  onPresence: (players: { P1: boolean; P2: boolean }) => void
  onError: (message: string) => void
  onClose: () => void
}

const CLIENT_ID_KEY = 'crazy-chess-client-id'

export function getClientId(): string {
  try {
    const saved = window.localStorage.getItem(CLIENT_ID_KEY)
    if (saved) return saved
    const id =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? crypto.randomUUID()
        : `anon-${Math.random().toString(36).slice(2)}-${Date.now()}`
    window.localStorage.setItem(CLIENT_ID_KEY, id)
    return id
  } catch {
    return `anon-${Math.random().toString(36).slice(2)}`
  }
}

export class NetClient {
  private ws: WebSocket | null = null
  private queue: string[] = []
  private clientId = getClientId()

  constructor(private handlers: NetHandlers) {}

  isOpen(): boolean {
    return this.ws?.readyState === WebSocket.OPEN
  }

  connect(): Promise<void> {
    if (this.isOpen()) return Promise.resolve()
    return new Promise((resolve, reject) => {
      const proto = window.location.protocol === 'https:' ? 'wss' : 'ws'
      const ws = new WebSocket(`${proto}://${window.location.host}/ws`)
      let settled = false
      const timeout = window.setTimeout(() => {
        if (settled) return
        settled = true
        try { ws.close() } catch { /* ignore */ }
        reject(new Error('Сервер онлайн-игры не отвечает. Запущен ли npm run server?'))
      }, 6000)

      ws.onopen = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timeout)
        this.ws = ws
        for (const item of this.queue) ws.send(item)
        this.queue = []
        resolve()
      }
      ws.onmessage = (event) => this.handle(event.data)
      ws.onerror = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timeout)
        reject(new Error('Не удалось подключиться к серверу онлайн-игры'))
      }
      ws.onclose = () => {
        const wasOpen = this.ws === ws
        this.ws = null
        if (wasOpen) this.handlers.onClose()
      }
    })
  }

  create(state: GameState): void {
    this.send({ t: 'create', clientId: this.clientId, state })
  }

  join(code: string): void {
    this.send({ t: 'join', code, clientId: this.clientId })
  }

  pushState(state: GameState, lastMove: LastMove): void {
    this.send({ t: 'state', state, lastMove })
  }

  reset(state: GameState): void {
    this.send({ t: 'reset', state })
  }

  close(): void {
    const ws = this.ws
    this.ws = null
    if (ws) {
      try { ws.close() } catch { /* ignore */ }
    }
  }

  private send(payload: unknown): void {
    const text = JSON.stringify(payload)
    if (this.isOpen()) this.ws!.send(text)
    else this.queue.push(text)
  }

  private handle(raw: unknown): void {
    let msg: any
    try {
      msg = JSON.parse(String(raw))
    } catch {
      return
    }
    switch (msg?.t) {
      case 'room':
        this.handlers.onRoom(
          {
            status: msg.player === 'P1' ? 'host' : 'guest',
            code: msg.code,
            player: msg.player,
            players: msg.players ?? { P1: true, P2: false },
          },
          msg.state ?? null,
          msg.lastMove ?? null,
        )
        break
      case 'state':
        if (msg.state) this.handlers.onState(msg.state, msg.lastMove ?? null)
        break
      case 'presence':
        this.handlers.onPresence(msg.players ?? { P1: false, P2: false })
        break
      case 'error':
        this.handlers.onError(String(msg.message ?? 'Ошибка онлайн-игры'))
        break
      default:
        break
    }
  }
}
