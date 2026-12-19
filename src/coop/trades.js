import {setMotor,industrialLoad,total,addons,scoopLimit,processor,prepare,setupDelivery,byId,catalogue,capacity,scoopSize,collector,has,checkout,buy,tune,draw,unload,retrieveLoad,processLoad,pressTransfer,hopperLimit,dispatch,outputRoom} from '../progression.js'

export const personalKeys=['hands','cups','load','cargo','parked','container','lastHand','buried']
export const inventory=s=>Object.fromEntries(personalKeys.map(k=>[k,s[k]??(k==='lastHand'?false:0)]).map(([k,v])=>[k,k==='parked'&&!v?null:v]))
export const holding=p=>p.hands+p.cups+p.load+p.cargo
export function emptyBag(){
 const p={hands:0,cups:0}
 prepare(p);setupDelivery(p)
 return inventory(p)
}
// Restore a departing worker's supplies without ever advancing the sales counter.
// Unprocessed overflow rejoins the hill. A remaining juice batch can be collected
// at the juicer (or the tank in an industrial street).
export function reclaim(s,p){
 if(p.lastHand)return
 const n=Math.min(Math.max(0,6-s.stored),p.hands)
 s.stored+=n
 if(p.load&&has(s,'pail')){
   s.docked ||= processor(s)==='giant'?'engine':processor(s)
   s.intake+=p.load
 }
 const cups=p.cups+p.cargo
 if(!cups)return
 if(has(s,'pipe'))s.tank+=cups
 else if(has(s,'twist')){
   s.source ||= 'twist'
   s.drink+=cups
 }else{
   // Nobody owns a pitcher yet. Leave spare cups on the stand.
   s.waiting=(s.waiting||0)+cups
 }
}
export function pass(from,to){
 if(from.lastHand||to.lastHand||to.cargo||to.hands+to.cups>=2)return false
 const k=from.cups?'cups':'hands'
 if(!from[k])return false
 from[k]--;to[k]++
 return true
}
// Re-run each requested operation against the live host world. No guest supplies
// balances, prices, equipment capacities or a replacement for the saved world.
export function trade(s,op,k,n,remaining){
 const free=2-s.hands-s.cups
 const valid=id=>typeof id==='string'&&Object.hasOwn(byId,id)&&has(s,id)
 switch(op){
 case 'motor':return setMotor(s,k,n)
 case 'buy':return Number.isInteger(k)&&k>=0&&k<catalogue.length&&buy(s,catalogue[k])
 case 'tune':return Number.isInteger(k)&&k>=0&&k<addons.length&&n===s.mods[k]&&tune(s,k)
 case 'waiting':
  if(!s.waiting||free<=0)return false
  s.waiting--;s.cups++;return true
 case 'garage':s.doorOpen=!!k;return true
 case 'last':
  if(s.sold!==total-1||remaining!==1||holding(s))return false
  s.lastHand=true;s.hands++;return true
 case 'stock':
  if(!Number.isInteger(k)||k<1||k>free||s.stored<k)return false
  s.stored-=k;s.hands+=k;return true
 case 'cup':
  if(!s.hands||s.cups>=2)return false
  s.hands--;s.cups++;return true
 case 'sale':
  if(k==='tank'&&has(s,'tanker'))return false
  return checkout(s,k,n)
 case 'switchPress':{
  const route=valid(k)&&pressTransfer(s,k)
  if(!route)return false
  Object.assign(s,route)
  return true
 }
 case 'tip':return valid(k)&&!!unload(s,k)
 case 'draw':return !!draw(s)
 case 'recover':return !!retrieveLoad(s)
 case 'process':{
  if(!valid(k)||!['twist','chop','lever','mill','engine','vat','giant','digger','roller'].includes(k))return false
  if(k==='digger'){
    const q=Math.max(0,Math.min(industrialLoad(s),remaining-1,hopperLimit(s)-s.hopper))
    s.hopper+=q;return q>0
  }
  if(k==='roller'&&s.spread)return false
  const q=processLoad(s,k)
  if(q&&k==='roller')s.rows=Array.from({length:8},(_,i)=>Math.floor((i+1)*q/8)-Math.floor(i*q/8))
  return q>0
 }
 case 'scoop':
 case 'take':{
  const bucket=op==='scoop'
  const cap=capacity(s)
  if(bucket?!collector(s)||s.load>=cap:free<=0)return false
  if(!k&&remaining<=1)return false
  const limit = bucket && !k ? scoopSize(s) : 1
  if(!Number.isInteger(n)||n<1||n>limit||(bucket&&n+s.load>cap)||(!k&&remaining<=n))return false
  s[bucket?'load':'hands']+=n
  if(!k)s.plucked+=n
  return true
 }
 case 'load':
  if(s.scoop||remaining<=1||!has(s,'loader'))return false
  s.scoop=Math.min(scoopLimit(s),remaining-1);return true
 case 'dump':{
  if(!has(s,'loader')||!s.scoop)return false
  const q=Math.min(s.scoop,hopperLimit(s)-s.hopper)
  s.scoop-=q;s.hopper+=q;return q>0
 }
 case 'roll':{
  if(!has(s,'roller')||!Number.isInteger(k)||!s.rows[k])return false
  const q=Math.min(s.rows[k],outputRoom(s))
  if(!q)return false
  s.spread-=q;s.rows[k]-=q;dispatch(s,q,'roller');return true
 }
 case 'park':
  if(s.parked||s.lastHand||!(s.cargo||s.cups)||!k||![k.x,k.y,k.z,k.yaw].every(Number.isFinite))return false
  if(s.cups){s.cargo=s.cups;s.cups=0;s.container='cups'}
  s.parked=k;return true
 case 'retrieve':
  if(!s.parked||s.hands||s.cups)return false
  if(s.container==='cups'){s.cups=s.cargo;s.cargo=0;s.container=''}
  s.parked=null;return true
 case 'throw':
  if(!s.hands||s.lastHand)return false
  s.hands--;return true
 default:return false
 }
}
