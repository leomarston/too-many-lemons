// Reliable room traffic only. Motion and transient effects will use a separate
// unreliable channel. Identity is supplied by the transport, never the payload.
import { version } from './session.js'
const encoder = new TextEncoder(),
  decoder = new TextDecoder()
export function packet(data) {
  return encoder.encode(JSON.stringify(data))
}
export function read(bytes) {
  try {
    return JSON.parse(decoder.decode(bytes))
  } catch {
    return null
  }
}
export function bindHost(room, session) {
  function broadcast() {
    room.sendAll(packet({ state: session.snapshot() }), true)
  }
  function handle(id, command) {
    const ok = session.request(id, command)
    if (id !== 1) room.send(id, packet({ ack: command.seq, ok, version }), true)
    if (ok) broadcast()
    return ok
  }
  room.onpeer = (id) => {
    if (!session.join(id)) return room.kick(id, 'full')
    broadcast()
  }
  room.onleave = (id) => {
    if (session.leave(id)) broadcast()
  }
  room.onmessage = (id, bytes, reliable) => {
    if (!reliable || bytes.length > 256) return
    const msg = read(bytes)
    if (msg && Number.isSafeInteger(msg.seq)) handle(id, msg)
  }
  return {
    command: (msg) => handle(1, msg),
    broadcast,
    tick() {
      const changed = session.tick()
      if (changed) broadcast()
      return changed
    },
  }
}
