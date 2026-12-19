import { local, multiplayer, changeRoom } from './link.js'
import { touchDevice } from '../touch.js'
import css from './lobby.css'
const $=id=>document.getElementById(id)
export function lobby(demo, guest, startRoom, leave, invite) {
  document.head.appendChild(document.createElement('style')).textContent=css
  const dialog=document.createElement('dialog')
  dialog.id='crewLobby'
  dialog.innerHTML=`<button id="crewBack" aria-label="Close">×</button>
  <div id="crewActions">
  <h2>Play together</h2>
  <p>${local?'Open this file in another tab of this browser to play together here. For online play, open the game on Patch.':'Up to four players share a street, upgrades and cash. The host saves progress and keeps the room open.'}</p>
  <button id="hostRoom">Host a room</button>
  <div id="guestRoom"><input id="roomCode" aria-label="Six-character room code" placeholder="Code" maxlength="6" autocomplete="off" spellcheck="false" required pattern="[A-Za-z0-9]{6}"><button id="joinRoom" type="button">Join</button></div>
  </div>
  <section id="roomStatus" hidden><h2 id="roomHeading"></h2><p id="roomDetail"></p>
  <button id="enterRoom">Join the street</button><button id="copyRoom" hidden>Copy invite link</button><button id="leaveRoom">Leave room</button></section>`
  document.body.append(dialog)
  const badge=document.createElement('div')
  badge.id='crewBadge';badge.hidden=true
  document.body.append(badge)
  let connected=false,waiting=false,entered=false
  let badgeUntil=0
  function show(heading,detail,enter=false,pending=false){
    waiting=pending
    $('crewActions').hidden=true
    $('roomStatus').hidden=false
    $('roomHeading').textContent=heading
    $('roomDetail').textContent=detail
    $('enterRoom').hidden=!enter
    $('copyRoom').hidden=!enter||local
    $('leaveRoom').textContent=pending?'Cancel':connected?(guest?'Leave room':'Close room'):'Back to title'
    $('crewBack').hidden=waiting||!connected||!entered
    if(!dialog.open)dialog.showModal()
  }
  function wait(){show('Connecting…','Getting the stand ready.',false,true)}
  $('hostRoom').onclick=()=>{wait();startRoom('')}
  $('joinRoom').onclick=()=>{
    if(!$('roomCode').reportValidity())return
    if(!changeRoom($('roomCode').value.toUpperCase()))show('Cannot join','Allow session storage to join a room.')
  }
  $('roomCode').onkeydown=e=>{
    if(e.key==='Enter'){e.preventDefault();$('joinRoom').click()}
  }
  $('copyRoom').onclick=async()=>{
    try{
      const {copied,link}=await invite()
      if(!copied&&!link)throw Error('No link')
      if(!copied){
        try{await navigator.clipboard.writeText(link)}
        catch{ $('roomDetail').textContent=link;return }
      }
      $('copyRoom').textContent='Link copied'
      setTimeout(()=>{ $('copyRoom').textContent='Copy invite link' },2000)
    }catch{$('roomDetail').textContent='Share the room code above to invite a friend.'}
  }
  $('roomCode').oninput=e=>{e.target.value=e.target.value.toUpperCase().replace(/[^A-Z0-9]/g,'')}
  $('crewBack').onclick=()=>dialog.close()
  dialog.oncancel=e=>{if(waiting||$('crewActions').hidden&&(!connected||!entered))e.preventDefault()}
  $('leaveRoom').onclick=leave
  $('friends').hidden=demo||!multiplayer
  $('friends').onclick=$('roomMenu').onclick=()=>dialog.showModal()
  if(guest){wait();startRoom(guest)}
  return {
    show,dialog,
    live(code,enter){
      connected=true
      $('roomMenu').hidden=false
      $('home').hidden=true
      $('reset').hidden=true
      $('importStreet').disabled=true
      $('erase').disabled=true
      $('enterRoom').onclick=()=>{
        if(!entered)badgeUntil=performance.now()+75000
        entered=true
        $('crewBack').hidden=false
        $('enterRoom').textContent='Resume'
        dialog.close()
        enter()
      }
      $('enterRoom').textContent=guest?'Join the street':'Play as host'
      show('Room '+code,(guest?'Your own save stays separate. ':'Share this code with friends. ')+(touchDevice?'Stand close and tap Pass to share a lemon or cup.':'Stand close and press X to pass a lemon or a cup. Press B to wave.'),true)
    },
    fail(text){ connected=false;badge.hidden=true;show('Room closed',text) },
    hud(text,visible){
      const left=badgeUntil-performance.now()
      const show=visible && connected && entered && left > -1000
      if (badge.hidden !== !show) badge.hidden = !show
      if(!show)return
      if(badge.textContent!==text)badge.textContent=text
      badge.classList.toggle('expired',left<=0)
    },
  }
}
