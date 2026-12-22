import {$} from './base.js'
import {chapters,num,config as cfg,ranks,save} from './story.js'
import {net,leave,connect,send,onlineOrigin} from './link.js'
const panel=$('panel'),dialog=$('dialog')
let notify,start,exit
const picker=()=>'<label>Difficulty<select id="difficulty">'+ranks.map((rank,i)=>'<option '+(i===cfg.difficulty?'selected':'')+' value="'+i+'">'+rank+'</option>').join('')+'</select></label>'
function listen(){if($('difficulty'))$('difficulty').onchange=e=>{cfg.difficulty=Number(e.target.value);save()}}
export function closePanel(){dialog.hidden=true;panel.replaceChildren()}
function show(head,html){
 $('dhead').textContent=head;panel.innerHTML=html;dialog.hidden=false;dialog.firstElementChild.scrollTop=0
}
function campaign(){
 let book=chapters.map((c,i)=>'<button class="chapter '+(i===cfg.chapter?'sel':'')+'" data-level="'+i+'" '+(i>cfg.cleared?'disabled':'')+'><span>'+num(i+1)+' / '+(cfg.best[i]?Math.round(cfg.best[i])+'s • CLEAR':i>cfg.cleared?'LOCKED':c.zone)+'</span><b>'+c.title+'</b></button>').join('')
 show('The Pelagos campaign','<h2>Chapters</h2><div id="chapterGrid">'+book+'</div><p id="synopsis"></p>'+picker()+'<div class="row"><button class="btn" id="go"></button><button id="fresh" class="ghost">Start over</button></div>')
 function choose(i){
  cfg.chapter=i;save()
  panel.querySelectorAll('.chapter').forEach(x=>x.classList.toggle('sel',+x.dataset.level===i))
  $('synopsis').textContent=chapters[i].lead
  let back=cfg.resume?.i===i
  $('go').textContent=back?'Resume chapter':'Start chapter';$('fresh').hidden=!back
 }
 for(let b of panel.querySelectorAll('.chapter'))b.onclick=()=>choose(+b.dataset.level)
 choose(cfg.chapter);listen()
 $('go').onclick=()=>{closePanel();start(cfg.chapter,true)}
 $('fresh').onclick=()=>{closePanel();start(cfg.chapter,false)}
}
export function rooms(error=''){
 show('Online multiplayer','<h2>Squad link</h2><p>Play the campaign with up to three friends or race to five tags in a versus match.</p><label>Call sign<input id="alias" autocomplete="off" maxlength="14" placeholder="Pilot"></label><div class="row"><button class="btn" id="create">Create room</button></div><div class="row"><input id="code" autocapitalize="characters" maxlength="7" placeholder="Room code" style="text-transform:uppercase;width:50%"><button class="ghost" id="join">Join room</button></div><div id="roomError" role="status"></div>')
 $('alias').value=cfg.alias||'';$('roomError').textContent=error
 let share=/^#squad=([A-HJ-NP-Z2-9]{7})$/.exec(location.hash)
 if(share)$('code').value=share[1]
 const open=host=>{
  let code=host?Array.from(crypto.getRandomValues(new Uint8Array(7)),n=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[n%32]).join(''):$('code').value.toUpperCase().trim()
  if(!/^[A-HJ-NP-Z2-9]{7}$/.test(code)){$('roomError').textContent='Enter the seven characters from your invite.';return}
  cfg.alias=$('alias').value.trim();save();$('roomError').textContent='Connecting…';$('create').disabled=$('join').disabled=true
  try{connect(cfg.alias,code,host,notify)}catch{leave();rooms('Connection failed. Try opening the game online.')}
 }
 $('create').onclick=()=>open(true);$('join').onclick=()=>open(false)
}
export function lobby(){
 const guest=net.guest
 show('Multiplayer / '+net.list.length+' of 4','<div class="dialogrow"><div id="roomCode">'+net.code+'</div><button class="ghost" id="copy">Copy invite</button></div><p id="waiting">Share this room code or invite link with your squad.</p><div id="roster"></div>'+(guest?'<p id="missionInfo">Waiting for the leader…</p>':'<label>Mode<select id="gameType"><option value="0">Campaign co-op</option><option value="1">Versus · First to five</option></select></label><label>Map<select id="matchMap">'+chapters.map((c,i)=>'<option value="'+i+'">'+num(i+1)+' / '+c.title+'</option>').join('')+'</select></label>'+picker())+'<div class="row"><button class="ghost" id="drop">Leave</button>'+(guest?'':'<button class="btn" id="launch">Start mission</button>')+'</div>')
 $('copy').onclick=async()=>{
  let url=onlineOrigin()+'/#squad='+net.code
  try{if(window.webkit?.messageHandlers?.invite)window.webkit.messageHandlers.invite.postMessage(url);else await navigator.clipboard.writeText(url);$('copy').textContent='Copied'}catch{$('waiting').textContent=url}
 }
 $('drop').onclick=()=>{leave();closePanel();exit()}
 if(!guest){
  $('gameType').value=net.duel?'1':'0';$('matchMap').value=String(net.map??cfg.chapter);$('difficulty').value=String(net.difficulty??cfg.difficulty)
  function sync(){
   net.duel=$('gameType').value==='1';net.map=+$('matchMap').value;net.difficulty=+$('difficulty').value
   $('difficulty').parentElement.hidden=net.duel
   $('launch').disabled=net.list.length<2;$('launch').textContent=net.list.length<2?'Waiting for pilots':net.duel?'Play versus':'Start co-op'
   send('load',{level:net.map,duel:net.duel})
  }
  for(let name of ['difficulty','matchMap','gameType'])$(name).onchange=sync
  $('launch').onclick=()=>{if(net.list.length>=2){sync();closePanel();start(net.map,false)}}
  sync()
 }
 net.list.forEach(({slot,name})=>{let r=document.createElement('div');r.textContent=name+(net.slot===slot?' (you)':'');let a=document.createElement('small');a.textContent=slot?'Pilot '+(slot+1):'Leader';r.append(a);$('roster').append(r)})
}
export function panels(begin,callback,home){
 notify=callback;start=begin;exit=home
 $('online').onclick=()=>net.on?lobby():rooms()
 $('chapters').onclick=campaign
 $('panelExit').onclick=()=>{leave();closePanel();exit()}
 if(location.hash.startsWith('#squad='))rooms()
}
