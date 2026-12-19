// Patch carries presence, reliable actions and snapshots, and replaceable poses.
// The street belongs to its creator even if Patch moves the lobby's host flag.
import { packet, read } from './room.js'

const protocol = 'lemons-1'
const partBytes = 9600
const maxBytes = 245760
export function patchRoom(sdk, code) {
  const hosting = !code
  const peers = new Map()
  const pending = new Map()
  const joinId = crypto.randomUUID()
  let wire, owner, stopped = false, incoming, serial = 0
  const queue = []
  let allowance = 20, updated = performance.now(), timer

  function close(reason) {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    queue.length = 0
    pending.clear()
    try { wire?.leave() } catch {}
    if (reason) room.onclose?.(reason)
  }

  // Pace catch-up for a heavily excavated hill. Never lose a purchase to
  // Patch's 30-message/s limit. Motion goes over the separate stream.
  function flush() {
    clearTimeout(timer)
    if (stopped || !wire || wire.status === 'reconnecting') return
    const now = performance.now()
    allowance = Math.min(20, allowance + (now-updated)*0.024)
    updated = now
    while (queue.length && allowance >= 1) {
      const {body,to} = queue.shift()
      if (to && hosting && !peers.has(to) && !body.refused) continue
      try { wire.send(body, to ? { to } : undefined) }
      catch (e) { close(e.code || 'lost'); return }
      allowance--
    }
    if (queue.length) timer = setTimeout(flush, 45)
  }
  function post(body,to) {
    if (stopped) return false
    queue.push({body,to})
    flush()
    return !stopped
  }
  function send(to,bytes,reliable = true) {
    if (stopped || !wire || bytes.byteLength > maxBytes) return false
    if (!reliable && bytes.byteLength <= 1024) {
      try { return wire.stream(bytes) } catch { return false }
    }
    const address = to === 1 ? owner : to
    if (bytes.byteLength < 15000) {
      const value = read(bytes)
      if (!hosting && value?.t === 'action') pending.set(value.i, value)
      return post({lemon:value},address)
    }
    if (!hosting) return false
    const id = ++serial, count = Math.ceil(bytes.length / partBytes)
    for (let n=0;n<count;n++) {
      const chunk = bytes.subarray(n*partBytes,(n+1)*partBytes)
      if (!post({id,n,count,part:btoa(String.fromCharCode(...chunk))},address)) return false
    }
    return true
  }
  const room = {
    send, sendAll:(bytes,r)=>send(null,bytes,r),
    invite:()=>wire.invite(), close:()=>close(),
    time:()=>wire.now(),
    kick:(to,reason)=>{peers.delete(to);post({refused:reason || 'full'},to)}
  }

  function receive(data,from) {
    if (stopped || !from || !data || typeof data !== 'object') return
    if (hosting) {
      if (typeof data.hello === 'string' && data.hello.length === 36) {
        if (!wire.players.some(p=>p.id===from)) return
        if (peers.get(from) === data.hello) { room.onresync?.(from); return }
        if (peers.has(from)) room.onleave?.(from)
        peers.set(from,data.hello)
        room.onpeer?.(from)
        return
      }
      if (!peers.has(from) || !data.lemon) return
      const bytes = packet(data.lemon)
      if (bytes.length <= 2400) room.onmessage?.(from,bytes,true)
      return
    }
    if (from !== owner) return
    if (data.refused) return close(data.refused)
    let value = data.lemon
    if (typeof data.part === 'string') {
      const {id,n,count,part} = data
      if (!Number.isInteger(count) || count < 1 || count>Math.ceil(maxBytes/partBytes)) return
      if (n===0) incoming={id,count,parts:[]}
      if (!incoming || id!==incoming.id || n!==incoming.parts.length || count!==incoming.count) return
      try { incoming.parts.push(atob(part)) } catch { incoming=null; return }
      if (n+1<count) return
      value=read(Uint8Array.from(incoming.parts.join(''),c=>c.charCodeAt(0)))
      incoming=null
    }
    if (!value) return
    if (value.t==='state') {
      const ack = value.team?.find(p=>p.id===wire.me.id)?.seq
      if (Number.isInteger(ack)) for(const i of pending.keys()) if (i<=ack) pending.delete(i)
    }
    room.onmessage?.(1,packet(value),true)
  }
  function greet() {
    post({hello:joinId},owner)
    // The street accepts each sequence number once, including after a reconnect.
    for (const value of pending.values()) post({lemon:value},owner)
  }
  async function open() {
    wire = hosting ? await sdk.rooms.create({max:4,listed:false,keep:0}) : await sdk.rooms.join(code)
    if (stopped) { wire.leave(); return }
    owner = hosting ? wire.me.id : wire.data?.owner
    if (hosting) wire.setData({game:protocol, owner})
    else if (!owner || wire.data?.game!==protocol || !wire.players.some(p=>p.id===owner) || owner===wire.me.id)
      return close('host_left')
    wire.on('message',receive)
    wire.on('stream',(bytes,from)=>{
      if (stopped || !from || bytes.length>1024 || (hosting && !peers.has(from))) return
      const m=read(bytes)
      if (m?.t==='pose') room.onpose?.(from===owner ? 1 : from,m.p)
    })
    wire.on('leave',({id})=>{
      if (!hosting && id===owner) return close('host_left')
      if (hosting && peers.delete(id)) room.onleave?.(id)
    })
    wire.on('close',e=>close(e?.code || 'lost'))
    wire.on('status',status=>{
      if (stopped) return
      if (status==='reconnecting') { queue.length=0; incoming=null; return }
      if (status!=='connected') return
      if (hosting) { for(const id of peers.keys())room.onresync?.(id) }
      else greet()
      flush()
    })
    wire.on('player',p=>{
      if(!hosting && p.id===owner && p.connected && pending.size) greet()
    })
    wire.on('error',err=>{if(err?.code) close(err.code)})
    room.onopen?.(wire.code,hosting?1:wire.me.id)
    if (!hosting) greet()
  }
  open().catch(e=>close(e?.code || 'room_unreachable'))
  return room
}
