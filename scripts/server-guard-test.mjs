import WebSocket from 'ws'

const url = process.env.WS_URL || 'ws://localhost:8787/ws'
const wait = (ms) => new Promise((r) => setTimeout(r, ms))

function client(name) {
  const ws = new WebSocket(url)
  const messages = []
  const opened = new Promise((resolve) => {
    if (ws.readyState === WebSocket.OPEN) resolve()
    else ws.on('open', resolve)
  })
  ws.on('message', (raw) => {
    const m = JSON.parse(String(raw))
    messages.push(m)
    console.log(name, '<-', m.t, m.message ?? m.code ?? '')
  })
  ws.on('error', (e) => console.log(name, 'error:', e.message))
  return { ws, messages, opened, send: (m) => ws.send(JSON.stringify(m)) }
}

const host = client('host')
const guest = client('guest')
await Promise.all([host.opened, guest.opened])
console.log('both connected')

const state1 = { turn: 'P1', plyCount: 0, marker: 'initial' }
host.send({ t: 'create', clientId: 'guard-host', state: state1 })
await wait(300)
const code = host.messages.find((m) => m.t === 'room')?.code
if (!code) throw new Error('нет комнаты')

guest.send({ t: 'join', code, clientId: 'guard-guest' })
await wait(300)

// Гость пытается сходить в ход хоста — сервер должен отклонить и прислать актуальное состояние
guest.send({ t: 'state', state: { turn: 'P2', plyCount: 1, marker: 'cheat' } })
await wait(400)
const rejected = guest.messages.some((m) => m.t === 'error' && /соперник/i.test(m.message))
const resynced = guest.messages.some((m) => m.t === 'state' && m.state?.marker === 'initial')
if (!rejected) throw new Error('сервер не отклонил чужой ход')
if (!resynced) throw new Error('сервер не прислал актуальное состояние')
console.log('server guard: out-of-turn move rejected, state resynced')

// Хост делает легальный ход — обновление доходит до гостя
host.send({ t: 'state', state: { turn: 'P2', plyCount: 1, marker: 'real-move' }, lastMove: null })
await wait(300)
const delivered = guest.messages.some((m) => m.t === 'state' && m.state?.marker === 'real-move')
if (!delivered) throw new Error('ход хоста не дошёл до гостя')
console.log('server relay: ok')
host.ws.close()
guest.ws.close()
