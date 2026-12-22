import bank from './impactBank.js'
import {recordings} from './footfalls.js'

// Mix the impact at its location, outside the generic effects delay.
export function impactMixer(ctx,master,verb){
 const clips={},grains=recordings(ctx)
 for(const [id,[rate,str]] of Object.entries(bank)){
  const data=new DataView(Uint8Array.from(atob(str),c=>c.charCodeAt(0)).buffer)
  const b=ctx.createBuffer(1,data.byteLength/2,rate),out=b.getChannelData(0)
  for(let i=0;i<out.length;i++)out[i]=data.getInt16(i*2,true)/32768
  clips[id]=b
 }
 const choose=(first,count)=>grains[first+Math.floor(Math.random()*count)]
 let lastBlast=-10
 return (material,pan,distance)=>{
  const big=material==='largeBlast',boom=big||material==='boom'
  const t=ctx.currentTime,far=1/(1+distance*(boom?.018:.032))
  const crowded=boom&&t-lastBlast<.24
  if(boom)lastBlast=t
  const start=t+(boom?.018:.038)+Math.min(.19,distance/345)
  const rate=(.93+Math.random()*.14)*(big?.8:1)
  function layer(id,gain,pitch,offset=0,cut=10500,side=pan){
   const s=ctx.createBufferSource(),g=ctx.createGain(),pos=ctx.createStereoPanner(),f=ctx.createBiquadFilter()
   s.buffer=typeof id==='string'?clips[id]:id
   s.playbackRate.value=rate*pitch
   f.frequency.value=Math.min(cut,1600+9300*far)
   f.Q.value=.57
   pos.pan.value=Math.max(-1,Math.min(1,side))
   const at=start+offset
   g.gain.setValueAtTime(gain*far*(crowded?.65:1),at)
   if(typeof id!=='string')g.gain.setTargetAtTime(0,at+.065,.032)
   s.connect(f).connect(g).connect(pos).connect(master)
   if(!offset){
    const room=ctx.createGain()
    room.gain.value=boom?.42:.18
    pos.connect(room).connect(verb)
   }
   s.start(at)
  }
  if(boom){
   layer('detonation',big?1.07:.87,1.04)
   layer('blast',big?.88:.6,.98,.026,4300)
   layer('roll',big?1.32:.91,big?.94:1.34,.057,1250,pan*.57)
   for(let i=0;i<(big?7:4);i++){
    const side=pan+(Math.random()-.5)*.92
    layer(['tick','chip','chink'][i%3],.24/(1+i*.22),.61+Math.random()*.74,.14+i*.112+Math.random()*.095,6900,side)
   }
   return
  }
  switch(material){
   case 'metal':
    layer('clang',.44,1.14);layer(Math.random()<.5?'chink':'tick',.49,1.18,.013);break
   case 'wood':
    layer('thump',.76,.86);layer('split',.77,1.54,.003,5800);break
   case 'stone':
    layer('chip',.78,1.12);layer(choose(6,6),.46,1.53,.013);layer('chip',.21,1.58,.085+Math.random()*.046);break
   case 'grass':
    layer('thump',.52,1.14,0,930);layer(choose(0,6),.6,.97,.004,2700);break
   case 'sand':
    layer(choose(0,6),.8,1.41);layer('chip',.32,.82,.009,3100);break
   case 'snow':
    layer(choose(12,8),.75,1.26);layer('thump',.39,.74,.011,710);break
   case 'ice':
    layer('tick',.67,1.52);layer('chink',.48,1.68,.039);layer(choose(12,8),.4,1.34,.016);break
   case 'water':
    layer('splash',1.34,1.48);layer('thump',.31,1.31,0,860);break
  }
 }
}
