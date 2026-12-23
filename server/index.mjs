// Игровой сервер: WebSocket-комнаты + раздача собранного фронтенда.
// Клиенты считают состояние локально, сервер хранит и пересылает его
// второму игроку. Этого достаточно для теста с другом.

import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import express from 'express'
import { WebSocketServer } from 'ws'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const ROOT = path.resolve(__dirname, '..')
const DIST = path.join(ROOT, 'dist')
const PORT = Number(process.env.PORT || 8787)

const app = express()
if (fs.existsSync(DIST)) {
  app.use(express.static(DIST))
  app.get('*', (req, res) => {
    res.sendFile(path.join(DIST, 'index.html'))
  })
} else {
  app.get('*', (_req, res) => {
    res
      .type('text/plain')
      .send('Фронтенд ещё не собран. Запустите npm run dev:all или npm run build.')
  })
}

const server = http.createServer(app)
const wss = new WebSocketServer({ server, path: '/ws' })

/** @type {Map<string, Room>} */
const rooms = new Map()
/** @type {Map<import('ws').WebSocket, { code: string, clientId: string, player: 'P1'|'P2' }>} */
const clients = new Map()

function makeCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
  for (;;) {
    const code = Array.from({ length: 4 }, () => chars[Math.floor(Math.random() * chars.length)]).join('')
    if (!rooms.has(code)) return code
  }
}

function send(ws, msg) {
  if (ws.readyState === ws.OPEN) ws.send(JSON.stringify(msg))
}

function presence(room) {
  return { P1: !!room.sockets.P1, P2: !!room.sockets.P2 }
}

function broadcast(room, msg, except) {
  for (const p of ['P1', 'P2']) {
    const ws = room.sockets[p]
    if (ws && ws !== except) send(ws, msg)
  }
}

function detach(ws) {
  const info = clients.get(ws)
  if (!info) return
  clients.delete(ws)
  const room = rooms.get(info.code)
  if (!room) return
  if (room.sockets[info.player] === ws) room.sockets[info.player] = null
  room.updatedAt = Date.now()
  broadcast(room, { t: 'presence', players: presence(room) })
}

wss.on('connection', (ws) => {
  ws.isAlive = true
  ws.on('pong', () => { ws.isAlive = true })

  ws.on('message', (raw) => {
    let msg
    try {
      msg = JSON.parse(String(raw))
    } catch {
      return
    }
    if (!msg || typeof msg.t !== 'string') return

    if (msg.t === 'create') {
      const clientId = String(msg.clientId || '')
      if (!clientId) return send(ws, { t: 'error', message: 'Нет идентификатора клиента' })
      if (clients.has(ws)) detach(ws)
      const code = makeCode()
      const room = {
        code,
        players: { P1: clientId, P2: null },
        sockets: { P1: ws, P2: null },
        state: msg.state ?? null,
        lastMove: msg.lastMove ?? null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      }
      rooms.set(code, room)
      clients.set(ws, { code, clientId, player: 'P1' })
      send(ws, {
        t: 'room', code, player: 'P1',
        state: room.state, lastMove: room.lastMove, players: presence(room),
      })
      return
    }

    if (msg.t === 'join') {
      const code = String(msg.code || '').toUpperCase().trim()
      const clientId = String(msg.clientId || '')
      const room = rooms.get(code)
      if (!room) return send(ws, { t: 'error', message: 'Комната не найдена' })
      if (!clientId) return send(ws, { t: 'error', message: 'Нет идентификатора клиента' })

      let player
      if (room.players.P1 === clientId) player = 'P1'
      else if (room.players.P2 === clientId) player = 'P2'
      else if (!room.players.P1) { room.players.P1 = clientId; player = 'P1' }
      else if (!room.players.P2) { room.players.P2 = clientId; player = 'P2' }
      else return send(ws, { t: 'error', message: 'Комната заполнена — нужен другой код' })

      const old = room.sockets[player]
      if (old && old !== ws) {
        clients.delete(old)
        try { old.close() } catch { /* ignore */ }
      }
      room.sockets[player] = ws
      clients.set(ws, { code, clientId, player })
      room.updatedAt = Date.now()
      send(ws, {
        t: 'room', code, player,
        state: room.state, lastMove: room.lastMove, players: presence(room),
      })
      broadcast(room, { t: 'presence', players: presence(room) }, ws)
      return
    }

    const info = clients.get(ws)
    const room = info && rooms.get(info.code)
    if (!info || !room) return

    if (msg.t === 'state') {
      // Ходить может только тот, чей сейчас ход по сохранённому состоянию
      if (room.state?.turn && room.state.turn !== info.player) {
        send(ws, { t: 'error', message: 'Сейчас ход соперника' })
        if (room.state) {
          send(ws, { t: 'state', state: room.state, lastMove: room.lastMove })
        }
        return
      }
      if (!msg.state || typeof msg.state !== 'object') return
      room.state = msg.state
      room.lastMove = msg.lastMove ?? null
      room.updatedAt = Date.now()
      broadcast(room, { t: 'state', state: room.state, lastMove: room.lastMove }, ws)
      return
    }

    if (msg.t === 'reset') {
      room.state = msg.state ?? null
      room.lastMove = null
      room.updatedAt = Date.now()
      broadcast(room, { t: 'state', state: room.state, lastMove: null }, ws)
      return
    }

    if (msg.t === 'leave') {
      detach(ws)
    }
  })

  ws.on('close', () => detach(ws))
})

// Пинг, чтобы мёртвые соединения отваливались
setInterval(() => {
  for (const ws of wss.clients) {
    if (!ws.isAlive) {
      ws.terminate()
      continue
    }
    ws.isAlive = false
    try { ws.ping() } catch { /* ignore */ }
  }
}, 30000)

// Уборка пустых комнат
setInterval(() => {
  const now = Date.now()
  for (const [code, room] of rooms) {
    const empty = !room.sockets.P1 && !room.sockets.P2
    if (empty && now - room.updatedAt > 6 * 60 * 60 * 1000) rooms.delete(code)
  }
}, 10 * 60 * 1000)

server.listen(PORT, () => {
  console.log(`Crazy Chess server: http://localhost:${PORT} (WebSocket: /ws)`)
})
