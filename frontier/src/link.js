import {T,scene,group,box,rod,mat,lit,flare,v,pi,mesh} from './base.js'
export const net={slot:0,code:'',list:[],ws:null,duel:false,started:false,peers:[],get on(){return !!this.ws},get guest(){return this.on&&this.slot>0}}
export const server='https://your-server.example.com'
export const onlineOrigin=()=>/^https?:/.test(location.protocol)?location.origin:server
const palette=[0x62f6ff,0xffbe42,0xb899ff,0x99ff68]
export function suit(slot){
 const root=group(scene),body=group(root)
 const accent=mat(palette[slot],.34,.38),carbon=mat(0x202c35,.55,.48),plate=mat(0x617481,.46,.57),visor=lit(palette[slot],2)
 box(body,carbon,0,1.13,0,.55,.62,.381,.11)
 box(body,accent,0,1.29,0,.615,.29,.43,.075)
 box(body,plate,0,1.18,.2,.46,.51,.2,.055)
 for(let i=0;i<3;i++)box(body,visor,-.103+i*.102,1.24,.306,.054,.177,.021)
 box(body,plate,0,1.7,0,.454,.446,.452,.139,2)
 box(body,carbon,0,1.69,-.166,.489,.237,.229,.096)
 box(body,visor,0,1.71,-.249,.405,.102,.099,.039)
 const legs=[]
 for(let s of [-1,1]){
  let arm=group(body,s*.388,1.33,0);arm.rotation.x=1
  box(arm,carbon,0,-.281,0,.199,.652,.216,.082)
  box(arm,accent,0,0,0,.256,.271,.29,.064)
  box(arm,plate,0,-.45,0,.24,.24,.26,.048)
  const foot=group(root,.158*s,.85,0)
  box(foot,carbon,0,-.38,0,.251,.81,.255,.077)
  box(foot,plate,0,-.8,-.04,.274,.173,.41,.04)
  box(foot,accent,0,-.438,-.112,.234,.218,.122,.049);legs.push(foot)
 }
 box(body,plate,.27,1.163,-.66,.222,.217,.88,.046)
 box(body,visor,.27,1.182,-1.116,.104,.074,.039,.012)
 let muzzle=flare(body,0x46ddff,.27,1.18,-1.16,.97)
 root.visible=false
 return {root,body,legs,muzzle}
}
export function createAvatars(){net.peers=palette.map((_,slot)=>({...suit(slot),slot,hp:100,pos:v(),yaw:0,pitch:0,kick:0,step:0,waiting:0,score:0,safe:0,dash:0}))}
export function showPeers(dt,play){
 for(let q of net.peers){
  const on=play&&!q.pickup&&!q.ride&&net.on&&q.hp>0&&q.slot!==net.slot&&net.list.some(m=>m.slot===q.slot)
  if(!on){q.root.visible=false;continue}
  if(!q.root.visible||q.root.position.distanceToSquared(q.pos)>42)q.root.position.copy(q.pos)
  q.root.visible=true
  const moved=q.root.position.distanceTo(q.pos)
  q.root.position.lerp(q.pos,Math.min(1,dt*17));q.root.rotation.y=q.yaw
  if(!net.duel&&q.root.position.distanceToSquared(net.peers[net.slot].pos)<1.13)q.root.visible=false
  q.step+=Math.min(.32,moved*.21)
  q.legs.forEach((leg,i)=>leg.rotation.x=Math.sin(q.step)*Math.min(.61,moved*2.2)*(i?1:-1))
  q.muzzle.visible=q.kick>.3;q.kick*=.76
 }
}
export function send(k,body={}){
 if(net.ws?.readyState===1&&net.ws.bufferedAmount<128*1024)net.ws.send(JSON.stringify({k,...body}))
}
export function leave(){
 let ws=net.ws;net.ws=null;ws?.close();net.slot=0;net.code='';net.list=[];net.map=net.difficulty=null;net.duel=net.started=false
 net.peers.forEach(q=>q.root.visible=false)
}
export function connect(name,code,create,callback){
 leave();net.code=code
 const ws=new WebSocket(onlineOrigin().replace(/^http/,'ws')+'/room/'+code+'?create='+(create?'yes':'no')+'&name='+encodeURIComponent(name))
 net.ws=ws
 const timer=setTimeout(()=>{if(net.ws===ws&&ws.readyState!==1){leave();callback({k:'error',msg:'No connection. Check your network.'})}},10500)
 ws.onopen=()=>clearTimeout(timer)
 ws.onmessage=e=>{
  if(net.ws!==ws)return
  let m;try{m=JSON.parse(e.data)}catch{return}
  if(m.k==='hello')net.slot=m.slot
  if(m.k==='roster')net.list=m.list
  if(m.k==='error')leave()
  callback(m)
 }
 ws.onclose=e=>{clearTimeout(timer);if(net.ws===ws){leave();callback({k:'error',msg:e.code===4001?'The leader closed this room.':'Room disconnected. Check your network and reconnect.'})}}
}
