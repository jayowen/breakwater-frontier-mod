import {DurableObject} from 'cloudflare:workers'
export default {
 async fetch(request,env){
  const url=new URL(request.url)
  if(!url.pathname.startsWith('/room/'))return env.ASSETS.fetch(request)
  const code=url.pathname.slice(6)
  if(!/^[A-HJ-NP-Z2-9]{7}$/.test(code))return new Response('Invalid code',{status:400})
  if(request.headers.get('Upgrade')?.toLowerCase()!=='websocket')return new Response('Use the game lobby',{status:426})
  if(request.headers.get('Origin')!==url.origin)return new Response('Open this room from Breakwater.',{status:403})
  return env.ROOMS.get(env.ROOMS.idFromName(code)).fetch(request)
 }
}
const valid=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max
const allowed=new Set(['pilot','shot','world','begin','result','impact','hold','play','menu','flash','ready','load','tree'])
export class Squad extends DurableObject{
 constructor(ctx,env){super(ctx,env);this.limits=new Map()}
 fetch(request){
  const [client,ws]=Object.values(new WebSocketPair())
  const options=new URL(request.url).searchParams
  const members=this.ctx.getWebSockets().filter(s=>s.readyState===1)
  const host=members.find(s=>s.deserializeAttachment().slot===0)
  const create=options.get('create')==='yes'
  const fail=msg=>{ws.accept();ws.send(JSON.stringify({k:'error',msg}));ws.close(4000,'Not available');return new Response(null,{status:101,webSocket:client})}
  if(!create&&!host)return fail('Room not found. Check your code.')
  if(create&&members.length)return fail('Room in use. Create a new room.')
  if(members.length>=4)return fail('This squad is full.')
  if(host&&host.deserializeAttachment().running)return fail('Mission in progress. Join after this round.')
  let slot=[0,1,2,3].find(n=>members.every(x=>x.deserializeAttachment().slot!==n))
  const meta={slot,name:(options.get('name')||'').replace(/[^0-9a-zA-Z _-]/g,'').trim().slice(0,14)||'Pilot '+(slot+1),running:false}
  this.ctx.acceptWebSocket(ws);ws.serializeAttachment(meta)
  ws.send(JSON.stringify({k:'hello',slot}))
  this.roster()
  return new Response(null,{status:101,webSocket:client})
 }
 roster(exclude){
  const live=this.ctx.getWebSockets().filter(s=>s!==exclude&&s.readyState===1)
  const list=live.map(s=>s.deserializeAttachment()).sort((a,b)=>a.slot-b.slot).map(({slot,name})=>({slot,name}))
  for(let s of live)try{s.send(JSON.stringify({k:'roster',list}))}catch{}
 }
 webSocketMessage(ws,raw){
  if(typeof raw!=='string'||raw.length>12000)return ws.close(1009,'Packet too large')
  const m=ws.deserializeAttachment()
  if(!m)return
  let now=Date.now(),limit=this.limits.get(m.slot)||[now,0]
  if(now-limit[0]>=1000)limit=[now,0]
  this.limits.set(m.slot,limit);if(++limit[1]>80)return
  let val;try{val=JSON.parse(raw)}catch{return}
  if(!val||!allowed.has(val.k))return
  if(m.slot!==0){
   if(val.k==='pilot'||val.k==='shot'){
    if(!Array.isArray(val.pose)||![8,14].includes(val.pose.length)||!val.pose.every(n=>valid(n,-1e5,1e5))||Math.abs(val.pose[0])>1150||Math.abs(val.pose[2])>1150||!valid(val.pose[1],-20,400))return
    val={k:val.k,pose:val.pose}
   }else if(val.k==='tree'){
    if(!Number.isInteger(val.id)||!valid(val.id,0,60000)||!valid(val.angle,-5,5)||!valid(val.force,0,75))return
    val={k:'tree',id:val.id,angle:val.angle,force:val.force}
   }else if(val.k==='ready')val={k:'ready'}
   else return
  }else if(val.k==='begin'||val.k==='result'||val.k==='menu'){
   m.running=val.k==='begin';ws.serializeAttachment(m)
  }
  val.from=m.slot
  let payload=JSON.stringify(val)
  for(let peer of this.ctx.getWebSockets()){
   if(ws===peer||peer.readyState!==1)continue
   if(m.slot&&peer.deserializeAttachment().slot!==0)continue
   try{peer.send(payload)}catch{}
  }
 }
 drop(ws){
  let m=ws.deserializeAttachment()
  if(!m)return
  this.limits.delete(m.slot)
  if(m.slot===0){
   for(let x of this.ctx.getWebSockets())if(x!==ws)try{x.close(4001,'Leader left')}catch{}
  }else this.roster(ws)
 }
 webSocketClose(ws,code){this.drop(ws);try{ws.close(1000,'Goodbye')}catch{}}
 webSocketError(ws){try{ws.close(1011,'Connection lost')}catch{};this.drop(ws)}
}
