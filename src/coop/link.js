import { patchRoom } from './patch-room.js'
const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
const joinKey = 'billion-lemons:next-room'
export const local = location.protocol === 'file:'
export const multiplayer = local ? !!window.BroadcastChannel : !!window.patch?.rooms

// Load guests into a clean world before any save, equipment or terrain is read.
// Preserve the original URL, including Patch's test player on localhost.
export function changeRoom(code) {
  try {
    sessionStorage.setItem(joinKey,code || '-')
  } catch {
    if(code) return false
  }
  location.reload()
  return true
}
export async function launchRoom() {
  if(!multiplayer) return ''
  let code
  try {
    code = sessionStorage.getItem(joinKey)
    sessionStorage.removeItem(joinKey)
  } catch {}
  if(code==='-')return ''
  if(!code && !local) {
    try {
      const launch=await Promise.race([window.patch.getLaunch(),new Promise(r=>setTimeout(r,3500))])
      code=launch?.room
    } catch {}
  }
  return typeof code === 'string' && /^[a-z0-9]{6}$/i.test(code) ? code.toUpperCase() : ''
}
export function connect(code) {
  if (!local) return patchRoom(window.patch, code)
  const host = !code
  code ||= Array.from(crypto.getRandomValues(new Uint8Array(6)),x=>alphabet[x%alphabet.length]).join('')
  const channel = new BroadcastChannel('lemons-patch-tabs-'+code)
  let id = host ? 1 : crypto.getRandomValues(new Uint32Array(1))[0]+2
  const seen=new Map()
  let closed=false
  function post(to,type,data,reliable=true) {
    if(closed)return false
    channel.postMessage({id,to,type,data,reliable})
    return true
  }
  function close(reason) {
    if(closed)return
    post(0,'leave')
    closed=true
    clearInterval(heartbeat)
    channel.close()
    if(reason)room.onclose?.(reason)
  }
  const room={
    send:(to,data,r)=>post(to,'packet',data,r),
    sendAll:(data,r)=>post(0,'packet',data,r),
    close:()=>close(),
    kick:to=>{seen.delete(to);post(to,'kick')},
    lock:()=>{},
  }
  channel.onmessage=({data:{id:from,to,type,data,reliable}})=>{
    if((to&&to!==id)||(!host&&from!==1))return
    if(type==='kick')return close('full')
    if(type==='leave'){
      if(!host)return close('host_left')
      if(seen.delete(from))room.onleave?.(from)
      return
    }
    if(host&&type==='hello'&&!seen.has(from)){
      if(seen.size>=3)return room.kick(from)
      seen.set(from,Date.now())
      post(from,'welcome')
      room.onpeer?.(from,'tab')
    }else if(!host&&type==='welcome'){
      seen.set(1,Date.now())
      room.onopen?.(code,id)
    }else if(seen.has(from)){
      seen.set(from,Date.now())
      if(type==='packet')room.onmessage?.(from,data,reliable)
    }
  }
  const heartbeat=setInterval(()=>{
    post(0,'pulse')
    for(const [peer,t] of seen)if(Date.now()-t>18000){
      if(!host)return close('host_left')
      seen.delete(peer);room.onleave?.(peer)
    }
  },2500)
  queueMicrotask(()=>host?room.onopen?.(code,id):post(1,'hello'))
  return room
}
