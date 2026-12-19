// Business changes travel reliably. Avatar poses can be discarded between frames.
import { scene, table, stand } from '../core.js'
import { touchDevice } from '../touch.js'
import { bench } from '../workshop.js'
import { docks, location as station } from '../equipment.js'
import { catalogue, total, duration, has, powered, manualRate, dragLimit } from '../progression.js'
import { watchBites, syncBite, bites, dig } from '../hill.js'
import { loose, spawn, remove, slopeCollider } from '../physics.js'
import { crewMember } from './crew.js'
import { drawLook, startingLook, validGear, readGear } from './looks.js'
import { wearSleeves } from '../character.js'
import { drop } from '../distribution.js'
import { connect, changeRoom, local } from './link.js'
import { lobby } from './lobby.js'
import { packet, read } from './room.js'
import { inventory, emptyBag, holding, reclaim, pass, trade, personalKeys } from './trades.js'
const finite=Number.isFinite
const dist=(p,q)=>Math.hypot(p.x-q.x,p.z-q.z)
const validPos=p=>p&&[p.x,p.y,p.z].every(n=>finite(n)&&Math.abs(n)<500)
const optional=['source','lastHand','finished','celebrated','dispatch','scoop','spread','doorOpen','waiting']
const now=()=>performance.now()
const digit=x=>Math.round(x*1000)/1000
function xyz(v){return {x:digit(v.x),y:digit(v.y),z:digit(v.z)}}

export function teamwork({state:s,opt,debug,demo,code,context,refresh,save,start,pause}){
 const guest=!!code
 const players=new Map(),actors=new Map(),claims=new Map()
 let ui,room,id=0,label='',live=false,closed=false,joined=false,seq=0,lastUpdate=0,wave=0,timeout
 let nextId=1,dirty=false,prevGear,dirtyAt=0
 let race=0,deadline=0,winner=0,nextClock=0
 const terrainChanges=new Map()
 const recentPicks=[]
 const me=()=>players.get(id)
 const bag=p=>p.id===id?s:p.bag
 function exit(){
   closed=true
   save()
   room?.close()
   changeRoom('')
 }
 function fail(reason){
   if(closed)return
   closed=true
   clearTimeout(timeout)
   if(!guest&&live)for(const pid of [...players.keys()])if(pid!==id)removePeer(pid)
   live=false
   pause()
   room?.close()
   const messages={
     host_left:'The host left. Your own save is unchanged.',
     room_needs_update:'Your friend has a different game version. Reload the game and try again.',
     lost:'Connection lost. Rejoin with the room code if the host is still playing.',
     room_unreachable:'Could not reach Patch. Check your connection and try again.',
     finished:'This street has already finished its final delivery.',
   }
   ui.fail(messages[reason]||(['full','room_full','full_room'].includes(reason)?'That room is full.':'Room unavailable. Check the six-character code and try again.'))
 }
 // Allow a fully upgraded guest to drag at maximum speed. Use the
 // same bound for a partial motor stroke and subsequent full strokes.
 const minStroke = k => Math.min(duration[k] * 300, 940 / (manualRate(s,k) * dragLimit))
 function send(pid,msg,reliable=true){return room.send(pid,packet(msg),reliable)}
 function all(msg,reliable=true){room.sendAll(packet(msg),reliable)}
 function add(pid,style,gear){
   players.set(pid,{id:pid,style,gear:readGear(gear,startingLook(style)),bag:emptyBag(),seq:0,pose:null,lastOp:0})
 }
 function outfit(){
   opt.roomStyle=me().style
   opt.outfit=readGear(opt.outfit,me().gear)
   wearSleeves(opt.roomStyle,opt.outfit.shirt)
 }
 function enter(){
   clearTimeout(timeout);live=true
   outfit()
   ui.live(label,()=>{joined=true;start()})
 }
 function open(pin){
   clearTimeout(timeout)
   timeout=setTimeout(()=>fail('timeout'),22000)
   try{room=connect(pin,debug)}catch{return fail('socket')}
   room.onclose=fail
   room.onopen=(name,pid)=>{
     id=pid;label=name
     if(!guest){
       add(1,drawLook([]),opt.outfit)
       enter()
     }
   }
   room.onresync=pid=>{
     for(let offset=0;offset<bites.length;offset+=96)send(pid,{t:'terrain',b:bites.slice(offset,offset+96),offset})
     broadcast()
   }
   room.onpeer=pid=>{
     if(guest)return
     if(winner)return room.kick(pid,'finished')
     if(players.size>=4)return room.kick(pid,'full')
     add(pid,drawLook(players.values()))
     room.onresync(pid)
   }
   room.onpose=(pid,v)=>{
     if(pid!==id&&players.has(pid))acceptPose(players.get(pid),v)
   }
   room.onleave=removePeer
   room.onmessage=(pid,bytes,reliable)=>{
     if(closed||!bytes||bytes.length>245760||(!guest&&bytes.length>2400))return
     const m=read(bytes)
     if(!m||typeof m!=='object')return
     if(guest){
       if(pid!==1)return
       if(m.t==='terrain')terrain(m.b,m.offset)
       if(m.t==='patch')for(const [index,b] of m.b)terrain([b],index)
       if(m.t==='state')sync(m)
       if(m.t==='crew')for(const [other,pose] of m.p)if(other!==id&&players.has(other))acceptPose(players.get(other),pose)
       if(m.t==='timer')clock(m)
       if(m.t==='drops'&&seq===me()?.seq)settleDrops(m.d)
     }else{
       const p=players.get(pid)
       if(!p)return
       if(m.t==='pose')acceptPose(p,m.p)
       if(m.t==='dress'&&validGear(m.g)){p.gear=readGear(m.g);dirty=true}
       if(m.t==='action'&&reliable&&m.i===p.seq+1){
         p.seq=m.i
         acceptPose(p,m.p)
         const ok=perform(p,m.op,m.k,m.n,m.at)
         if(ok&&m.op!=='claim'&&m.op!=='free')refresh('network')
         broadcast(ok?0:pid)
       }
     }
   }
   window.addEventListener('pagehide',()=>{closed=true;room.close()},{once:true})
   watchBites((x,z,a)=>{
     if(!live)return
     if(guest){request('bite',[x,z,a]);return false}
   },(index,b)=>{if(live&&!guest)terrainChanges.set(index,b)})
 }
 function removePeer(pid){
   if(guest||pid===1)return
   const p=players.get(pid)
   if(!p)return
   reclaim(s,p.bag)
   release(pid)
   forget(pid)
   refresh('network');dirty=true
 }
 function forget(pid){
   players.delete(pid)
   actors.get(pid)?.root.removeFromParent()
   actors.delete(pid)
 }
 function terrain(list,offset=0){
   for(let j=0;j<list.length;j++){
     const change=syncBite(j+offset,list[j])
     if(change)slopeCollider(change)
   }
 }
 function drops(){
   return loose.filter(f=>f.owned).map(f=>[f.netId??=nextId++,xyz(f.body.translation()),xyz(f.body.linvel())])
 }
 function settleDrops(d){
   for(const f of [...loose])if(f.owned&&!d.some(([key])=>key===f.netId))remove(f)
   for(const [key,at,vel] of d){
     const f=loose.find(f=>f.netId===key)
     if(!f){
       if(spawn(at,vel,true))loose.at(-1).netId=key
     }else if(dist(f.body.translation(),at)>.12||Math.abs(f.body.translation().y-at.y)>.14){
       f.body.setTranslation(at,true);f.body.setLinvel(vel,true)
     }
   }
 }
 function broadcast(denied=0){
   if(guest||!live||closed)return
   dirty=false
   const team=[...players.values()].map(p=>({id:p.id,style:p.style,gear:p.gear,bag:inventory(bag(p)),seq:p.seq}))
   const world={...s}
   for(const k of [...personalKeys,'spin','dispatch','finalRun'])delete world[k]
   all({t:'state',world,team,locks:[...claims],denied,d:drops(),race,ms:deadline-now(),winner})
 }
 function sync(msg){
   const mine=msg.team.find(p=>p.id===id)
   if(!mine)return
   for(const pid of players.keys())if(!msg.team.some(p=>p.id===pid))forget(pid)
   for(const p of msg.team){
     if(!players.has(p.id))add(p.id,p.style,p.gear)
     Object.assign(players.get(p.id),p)
   }
   claims.clear()
   for(const [k,pid] of msg.locks)claims.set(k,pid)
   if(mine.seq<seq)return
   const {plant,shop,tool}=context()
   const old=s.tier,oldCash=s.wallet,oldMods=s.mods.join()
   const drive=plant.driving&&plant.operator
   const keep=drive&&claims.get(drive)===id&&s[drive]
   if(msg.denied===id){
     tool.stop();plant.cancelJob()
     plant.say('Already taken · try again')
   }
   for(const k of optional)if(!Object.hasOwn(msg.world,k))delete s[k]
   Object.assign(s,msg.world,mine.bag)
   if(keep)s[drive]=keep
   if(s.tier!==old)for(const item of catalogue)if(has(s,item.id))plant.install(item,!joined)
   for(const car of ['loader','roller'])if(s[car]&&drive!==car)placeCar(car,s[car])
   settleDrops(msg.d)
   if(!live)enter()
   refresh('network')
   if(shop.open&&(oldMods!==s.mods.join()||s.wallet!==oldCash||s.tier!==old||msg.denied===id))shop.sync(s.tier!==old)
   clock(msg)
 }
 function placeCar(car,v){
    const {plant}=context(),obj=plant.objects.get(car)
    if(!obj)return
    const changed=dist(obj.root.position,v)>.002||obj.root.rotation.y!==v.angle
    obj.root.rotation.y=v.angle
    if(changed)plant.park(car)
 }
 function release(pid){
   for(const [key,owner] of claims)if(owner===pid)claims.delete(key)
 }
 function claim(key,pid){
   if(claims.has(key)&&claims.get(key)!==pid)return false
   release(pid);claims.set(key,pid);dirty=true;return true
 }
 function canSwitchPress(pid=id){
   return !live || ![s.docked,s.source].some(k=>k && claims.has(k) && claims.get(k)!==pid)
 }
 function near(p,key){
   const point=key==='board'?table:key==='counter'?stand:key==='shop'?bench:
     ['loader','roller'].includes(key)?s[key]:Object.hasOwn(docks,key)?station(key):null
   return point&&p.pose&&dist(p.pose,point)<(key==='shop'?3.3:3.75)
 }
 // Two players can reach the same visible rind on the same frame.
 function recordPick(pid,at) {
   const t=now()
   while(recentPicks.length&&t-recentPicks[0].time>310)recentPicks.shift()
   if(!validPos(at)||recentPicks.some(q=>q.pid!==pid&&Math.hypot(at.x-q.x,at.y-q.y,at.z-q.z)<.08))return false
   recentPicks.push({...xyz(at),pid,time:t})
   return true
 }
 function perform(p,op,k,n,spot){
   const {plant}=context(),pid=p.id,at=p.pose
   if(!at)return false
   if(op==='motor'&&(!['engine','giant'].includes(k)||!near(p,k)||(claims.has(k)&&claims.get(k)!==pid)))return false
   if(op==='waiting'&&!near(p,'counter'))return false
   if(op==='win')return win(pid)
   if(op==='free'){release(pid);return true}
   if(s.finished)return false
   if(op==='claim'){
     if(typeof k!=='string'||!near(p,k)||!claim(k,pid))return false
     // A teammate can take over a stroke that is already partway down.
     const credit = s.motorOn && powered(s,k) ? s.motorPhase * minStroke(k) : 0
     p.lastOp=now()-credit
     return true
   }
   if(op==='pass')return handoff(p,players.get(k))
   if(op==='bite'){
     if(!Array.isArray(k)||k.length!==3||!k.every(finite)||k[2]<=0||k[2]>.22||Math.abs(k[0])>26||k[1]>0||k[1]<-40)return false
     if(Math.hypot(at.x-k[0],at.z-k[1])>5&&claims.get('digger')!==pid)return false
     const change=dig(...k)
     if(change)slopeCollider(change)
     return true
   }
   if(['buy','tune'].includes(op)&&!near(p,'shop'))return false
   if(op==='garage'&&(Math.abs(at.x-16)>4||Math.abs(at.z-9)>4))return false
   if(['stock','cup'].includes(op)&&(!near(p,'board')||claims.get('board')!==pid))return false
   if(op==='sale'&&(!near(p,'counter')||claims.get('counter')!==pid))return false
   if(op==='last'&&Math.hypot(at.x-.65,at.z+7.76)>3)return false
   if(op==='process'||op==='tip'||op==='draw'||op==='recover'||op==='switchPress'){
     if(typeof k!=='string'||!near(p,k)||(k!=='vat'&&claims.get(k)!==pid))return false
     if(op==='switchPress'&&!canSwitchPress(pid))return false
     if((op==='draw'&&k!==s.source)||(op==='recover'&&k!==s.docked))return false
     if(op==='process'&&Object.hasOwn(duration,k)){
       if(now()-p.lastOp<minStroke(k))return false
       p.lastOp=now()
     }
   }
   if((op==='dump'||op==='load')&&claims.get('loader')!==pid)return false
   if(op==='roll'&&claims.get('roller')!==pid)return false
   if(op==='park'&&(!validPos(k)||!finite(k.yaw)||dist(at,k)>3))return false
   if(op==='retrieve'&&(!p.bag.parked||dist(at,p.bag.parked)>2.6))return false
   if(op==='throw'&&(!validPos(k)||!validPos(n)||dist(at,k)>3||Math.hypot(n.x,n.y,n.z)>36))return false
   const pick=op==='take'||op==='scoop'
   const fruit=pick&&k&&loose.find(f=>f.netId===k&&f.owned)
   if(pick&&(k?(!fruit||dist(at,fruit.body.translation())>4):at.z>-3))return false
   const tx={...s,...p.bag,mods:[...s.mods],rows:[...s.rows],pipeline:[...s.pipeline]}
   if(!trade(tx,op,k,n,plant.supply()))return false
   if(pick&&!k&&(!validPos(spot)||dist(at,spot)>4.5||!recordPick(pid,spot)))return false
   if(op==='throw'&&!spawn(k,n,true))return false
   if(fruit)remove(fruit)
   if(op==='sale'&&tx.lastHand&&tx.sold===total){tx.finished=true;tx.lastHand=false}
   p.bag=inventory(tx)
   for(const key of personalKeys)delete tx[key]
   const old=s.tier
   Object.assign(s,tx)
   if(old<s.tier)plant.install(catalogue[k])
   if(op==='sale')context().guests.collect(n,true)
   if(context().shop.open && ['buy','tune','sale'].includes(op))context().shop.sync(op==='buy')
   return true
 }
 function getPose(){
   const {pos,yaw,pitch,active,plant,tool,final,grounded,vel,busy}=context()
   const r=final?.inside&&final.progress.runner
   const car=plant.driving&&plant.operator
   const moving=r?Math.abs(r.v):Math.hypot(vel.x,vel.z)
   const mode=(!active&&!r)?'idle':now()<wave?'wave':!(r?r.ground:grounded)?'jump':moving>5?'run':moving>.34?'walk':'idle'
   return {
     ...(r?{x:digit(r.x),y:digit(r.y+drop(r.s)),z:digit(-r.s)}:xyz(pos)),
     yaw:r?Math.PI:digit(yaw+Math.PI),pitch:digit(pitch),mode,ready:joined,
     run:!!r,desk:final?.mode==='desk',busy:busy||!active,car:car||'',angle:car?s[car].angle:0,
     action:tool.working?'board':plant.operator,amount:digit(plant.amount||tool.progress||0),
   }
 }
 function acceptPose(p,v){
   if(!validPos(v)||![v.yaw,v.pitch,v.amount,v.angle].every(finite)||typeof v.action!=='string')return
   p.pose=v
   if(v.car&&s[v.car]&&['loader','roller'].includes(v.car)&&claims.get(v.car)===p.id&&Math.abs(v.x)<10&&Math.abs(v.z)<10){
      Object.assign(s[v.car],{x:v.x,z:v.z,angle:v.angle})
      placeCar(v.car,s[v.car])
   }
 }
 function handoff(from,to){
   if(!from||!to||to===from||!from.pose||!to.pose||!to.pose.ready||to.pose.busy||from.pose.busy||dist(from.pose,to.pose)>3)return false
   if(!pass(bag(from),bag(to)))return false
   dirty=true
   return true
 }
 function nearest(){
   const {pos}=context()
   let near,d=2.65
   for(const p of players.values()){
     if(p.id===id||!p.pose?.ready||p.pose.busy)continue
     const gap=dist(pos,p.pose)
     if(gap<d){near=p;d=gap}
   }
   return near
 }
 function request(op,k,n,at){
   if(!live||!guest)return
   if(!send(1,{t:'action',op,k,n,at:at&&xyz(at),i:++seq,p:getPose()}))fail('socket')
 }
 function reserve(action){
   if(!live)return true
   const k=action==='cut'?'board':action==='fill'?(s.source||s.docked):action==='sell'||action==='deliver'?'counter':action
   if(!['board','counter','loader','roller',...Object.keys(duration)].includes(k))return true
   if(claims.has(k)&&claims.get(k)!==id){
     context().plant.say('In use by a teammate')
     return false
   }
   if(claims.get(k)!==id){
     claim(k,id)
     if(guest)request('claim',k)
   }
   return true
 }
 function commit(op,k,n,at){
   if(!live||op==='network')return
   if(!guest){dirty=true;return}
   if(op==='sale'&&!k){k='cups';n=s.sold-context().game.lastSold}
   if(op)request(op,k,n,at)
 }
 function poseRemote(p,dt,t){
   const v=p.pose
   const {final,pos}=context()
   let a=actors.get(p.id)
   if(!v?.ready||!!final?.inside!==!!v.run||v.car||final?.running&&!final.inside){
     if(a)a.root.visible=false
     return
   }
   if(!a){
     a=crewMember(p.style,p.gear)
     a.root.name='Teammate '+p.id
     a.root.position.copy(v)
     a.root.rotation.y=v.yaw
     actors.set(p.id,a)
   }
   const parent=v.run?final.stageScene:scene
   const root=a.root
   if(root.parent!==parent){parent.add(root);root.position.copy(v)}
   const look=JSON.stringify(p.gear)
   if(look!==a.look){a.dress(p.gear);a.look=look}
   const blend=dist(root.position,v)>3?1:1-Math.exp(-dt*16)
   root.position.lerp(v,blend)
   const diff=v.yaw-root.rotation.y
   root.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*blend
   const gap=dist(root.position,v.run?{x:final.progress.runner.x,z:-final.progress.runner.s}:pos)
   root.visible=gap>.58&&gap<55
   if(!root.visible||(gap>16&&t-a.last<65))return
   a.last=t
   const b=p.bag
   const items=[0,1].map(i=>i<b.cups?'cup':i<b.cups+b.hands?'fruit':null)
   a.pose(t*.001+p.style*.23,{motion:v.mode,pitch:v.pitch*.33,items})
 }
 function clock(m){
   if(!guest||m.race<race)return
   if(m.race){
     const refresh=m.race>race
     race=m.race;deadline=now()+m.ms
     if(refresh)context().final?.syncRace(race>1)
   }
   if(m.winner&&!winner){winner=m.winner;context().final?.teamWin()}
 }
 function announce(){
   if(!guest)all({t:'timer',race,ms:deadline-now(),winner})
 }
 function win(pid){
   if(!race||winner||now()>deadline)return false
   if(pid!==id&&(!players.get(pid)?.pose?.desk||players.get(pid).pose.z> -324))return false
   winner=pid
   announce()
   context().final.teamWin()
   return true
 }
 function tick(dt){
   if(!live)return
   const c=context(),t=now()
   const held=[...claims].find(([,pid])=>pid===id)?.[0]
   if(held&&!c.busy){
      release(id);dirty=true
      if(guest)request('free')
   }
   for(const p of players.values())if(p.id!==id)poseRemote(p,dt,t)
   // A player can be inside the garage menu when a teammate serves the
   // billionth cup. Catch up even if the race began before this scene loaded.
   if(guest&&c.final?.running&&winner)c.final.teamWin()
   else if(guest&&c.final?.running&&race&&['renew','ready'].includes(c.final.mode))c.final.syncRace(false)
   if(t-lastUpdate<65)return
   lastUpdate=t
   const gear=JSON.stringify(opt.outfit)
   if(gear!==prevGear){
     prevGear=gear;me().gear=readGear(opt.outfit)
     if(guest)send(1,{t:'dress',g:me().gear})
     else dirty=true
   }
   me().pose=getPose()
   if(guest)send(1,{t:'pose',p:me().pose},false)
   else{
     if(local)all({t:'crew',p:[...players.values()].map(p=>[p.id,p.pose])},false)
     else all({t:'pose',p:me().pose},false)
     if(terrainChanges.size){
       all({t:'patch',b:[...terrainChanges]})
       terrainChanges.clear()
     }
     if(dirty)broadcast()
     if(t>dirtyAt){
       dirtyAt=t+210
       if(loose.some(f=>f.owned))all({t:'drops',d:drops()},false)
     }
     if(race&&!winner&&t>nextClock){
       nextClock=t+400
       if(t>=deadline){race++;deadline=t+90000;c.final.syncRace(true)}
       announce()
     }
   }
   const prompt=!touchDevice&&!c.busy&&(s.hands||s.cups)&&!s.lastHand&&nearest()?' · X Pass':''
   ui.hud(label+'  ·  '+players.size+'/4'+prompt,c.active&&!c.final?.running&&!c.shop.open&&!c.plant.ended)
 }
 return {
   setup(){ui=lobby(demo,code,open,exit,()=>room.invite())},
   get guest(){return guest},get live(){return live},get label(){return label},get count(){return players.size},
   get dialog(){return ui?.dialog.open},get race(){return race},
   get reserved(){let n=0;for(const p of players.values())if(p.id!==id)n+=holding(p.bag);return n},
   get remaining(){return Math.max(0,(deadline-now())*.001)},
   get players(){return players},get actors(){return actors},
   saveBags(){return [...players.values()].filter(p=>p.id!==id&&holding(p.bag)).map(p=>p.bag)},
   canSwitchPress,
   occupied(key){return live && claims.has(key)},
   activity(key){
     if(!live)return
     const pid=claims.get(key)
     if(pid&&pid!==id)return players.get(pid)?.pose
   },
   get canPass(){return live && !s.lastHand && (s.hands||s.cups) && !context().busy && !!nearest()},
   carry(){
     if(!live||context().busy)return
     const p=nearest()
     if(p){
       if(guest)return request('pass',p.id)
       me().pose=getPose()
       if(handoff(me(),p))return refresh('network')
     }
     context().plant.say('Stand beside a teammate with a free hand')
   },
   wave(){wave=now()+1700},
   launch(){
      if(!live)return true
      if(guest)return !!race
      if(!race){race=1;deadline=now()+90000;announce()}
      return true
   },
   cancel(){if(!live)return true;if(guest)request('win');else win(id);return false},
   canPick:at=>!live||guest||recordPick(id,at),exit,tick,reserve,commit,request
 }
}
