import {listen,decodeWild,landscapeBus} from './soundscape.js'
let landscape,lastMix=-1
async function startLandscape(){
 const bus=landscapeBus(ctx,master)
 landscape=bus
 const response=await fetch(files['wild.bin'])
 if(!response.ok)throw Error('Missing environment audio')
 await decodeWild(await response.arrayBuffer(),bus.add)
}
import {impactMixer} from './impacts.js'
let impacts
export function contactSound(material,pan,distance){
 if(!ctx||muted||locked||!material)return
 impacts??=impactMixer(ctx,master,verb)
 impacts(material,pan,distance)
}
import {pulseAudio} from './pulse.js'
let pulse
import {driveBank,roverAudio} from './drivetrain.js'
import {surfaceAt} from './earth.js'
import {boots} from './footfalls.js'
let playBoot
export function footstep(surface,force=1){
 if(ctx&&!muted&&!locked)playBoot?.(surface,force)
}
let ctx,master,fx,verb,bus,noise,muted=false,lastBeat=-1,score=.58,level=.82,locked=false
const rand=(a,b)=>a+(b-a)*Math.random()
const gain=(to,value=1)=>{let g=ctx.createGain();g.gain.value=value;g.connect(to);return g}
function setVolume(){
 if(!ctx)return
 let t=ctx.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(muted||locked?0:level*.64,t,.019)
}
export function toggle(){muted=!muted;setVolume();return muted}
export function mixAudio(g,m){level=g;score=m;setVolume();if(bus)bus.gain.setTargetAtTime(score,ctx.currentTime,.05)}
export function enable(){
 locked=false
 if(ctx){setVolume();ctx.resume()?.catch(()=>{});return}
 try{
  ctx=new AudioContext({latencyHint:'interactive'})
  let comp=ctx.createDynamicsCompressor()
  comp.threshold.value=-17;comp.knee.value=10;comp.ratio.value=5;comp.attack.value=.002;comp.release.value=.13;comp.connect(ctx.destination)
  master=gain(comp,0);fx=gain(master);bus=gain(master,score)
  playBoot=boots(ctx,master)
  let convolution=ctx.createConvolver();verb=gain(convolution,.22)
  let impulse=ctx.createBuffer(2,Math.round(ctx.sampleRate*1.6),ctx.sampleRate)
  for(let ch=0;ch<2;ch++){
   let channel=impulse.getChannelData(ch)
   for(let i=0;i<channel.length;i++)channel[i]=i<.027*ctx.sampleRate?0:rand(-1,1)*(1-i/channel.length)**4
  }
  convolution.buffer=impulse;convolution.connect(master);fx.connect(verb)
  let echo=ctx.createDelay(.6),filter=ctx.createBiquadFilter();echo.delayTime.value=.156;filter.frequency.value=1420
  fx.connect(echo);echo.connect(filter);filter.connect(gain(master,.084));filter.connect(gain(echo,.22))
  noise=ctx.createBuffer(2,ctx.sampleRate*4,ctx.sampleRate)
  for(let j=0;j<2;j++){let a=noise.getChannelData(j);for(let i=0;i<a.length;i++)a[i]=rand(-1,1)}
  startLandscape().catch(e=>console.warn('Environment audio',e))
  setVolume()
 }catch{ctx=null}
}
function tone(start,end,time,vol,type='sine',at=0,pan=0,dest=fx,attack=.004){
 if(!ctx||muted||!dest)return
 let t=ctx.currentTime+at,g=ctx.createGain(),s=ctx.createStereoPanner(),src,f
 s.pan.value=Math.max(-1,Math.min(1,pan))
 let noisy=type==='band'||type==='noise'
 if(noisy){
  src=ctx.createBufferSource();src.buffer=noise;let l=ctx.createBiquadFilter();l.type=type==='band'?'bandpass':'lowpass';l.Q.value=type==='band'?1.18:.72;src.connect(l).connect(g);f=l.frequency
 }else{src=ctx.createOscillator();src.type=type;src.connect(g);f=src.frequency}
 f.setValueAtTime(start,t);f.exponentialRampToValueAtTime(end,t+time)
 g.gain.setValueAtTime(.00001,t);g.gain.linearRampToValueAtTime(vol,t+attack);g.gain.exponentialRampToValueAtTime(.00002,t+time)
 g.connect(s).connect(dest);if(noisy)src.start(t,rand(0,1.26));else src.start(t);src.stop(t+time+.042)
}
export function ambience(t,playing,zone,danger,p,yaw){
 if(!ctx||muted||!playing||!p)return
 const now=ctx.currentTime
 if(now-lastMix>=.095){
  lastMix=now
  const state=listen(p,yaw,zone,t)
  landscape?.mix(state)
  verb.gain.setTargetAtTime(.155+state.plant[0]*1.32,now,.35)
 }
 let beat=Math.floor(t*(danger>2?3.7:3.2))
 if(lastBeat===beat)return;lastBeat=beat
 const root=[55,49,65.4,58.27,43.65,55][zone]*[1,.7937,.6674,.8909][(beat>>4)%4]
 if(beat%8===0){
  for(let [j,ratio] of [1,1.5,2,3.003].entries())tone(root*ratio,root*ratio*1.003,2.68,.108/(1+.46*j),'sine',.026*j,j%2?.43:-.47,bus,.21)
 }
 if(danger>0&&beat%4===0){tone(119,38,.46,.21,'sine',0,0,bus);tone(521,49,.42,.23,'noise',0,0,bus)}
 if(beat%4===2&&danger>0)tone(root*2,root*1.96,.3,.083,'triangle',0,-.11,bus)
 if(beat%8===6||beat%16===1){
  let f=root*[6,8,9,5.34][(beat>>3)%4];tone(f,f,1.85,.037,'sine',0,.46,bus,.036)
  tone(f*1.504,f*1.498,1.28,.022,'triangle',.128,-.32,bus,.028)
 }
}
export function sound(k,pan=0,distance=0){
 if(!ctx||muted)return
 const energy=1/(1+distance*.033),pitch=rand(.931,1.075)
 const n=(a,b,d,g,type='sine',dt=0,p=pan)=>tone(a*pitch,b*pitch,d,g*energy,type,dt,p)
 switch(k){
 case 'fire':case 'ally':case 'bolt':case 'heavy':
 case 'release':case 'move':case 'lock':case 'close':
  pulse??=pulseAudio(ctx,master,verb)
  pulse(k,pan,distance)
  if(k==='bolt'||k==='heavy')n(1380,155,.21,.085,'triangle')
  break
 case 'hurt':n(1250,170,.56,.86,'noise');n(243,36,.71,.59,'triangle');n(960,220,.245,.16,'sine',.033);break
 case 'low':for(let t of [0,.18])n(414,370,.16,.19,'triangle',t);break
 case 'shield':n(310,1350,.73,.106);n(1300,4710,.89,.084,'band');break
 case 'hit':n(1740,910,.08,.047);break
 case 'crack':
  n(649,86,.28,.78,'noise');n(136,43,.184,.19)
  for(let j=0;j<6;j++)n(rand(1700,5900),rand(180,780),rand(.046,.16),.31,'band',j*.026+rand(0,.009))
  n(742,121,.58,.24,'band',.11);break
 case 'timber':
  n(453,63,.58,.83,'noise');n(95,39,.29,.17);n(3140,420,.61,.23,'band',.053);break
 case 'summon':n(844,867,.094,.12);n(1270,1265,.14,.09,'sine',.099);break
 case 'brakes':n(198,62,.48,.55,'noise');n(2250,530,.49,.18,'band');break
 case 'hiss':n(2700,720,.54,.18,'band');n(320,519,.38,.035,'triangle');break
 case 'vault':n(820,210,.31,.22,'noise');n(1940,430,.18,.098,'band',.07);break
 case 'push':n(1380,420,.137,.147,'band');n(290,130,.164,.201,'noise');break
 case 'lid':n(470,193,.338,.044,'triangle');n(920,430,.23,.21,'band');break
 case 'seat':n(240,62,.23,.69,'noise');n(1250,810,.16,.17,'band',.036);break
 case 'latch':n(345,70,.27,.77,'noise');n(2160,944,.11,.28,'band',.023);n(780,410,.106,.17,'noise',.098);break
 case 'jump':n(181,361,.36,.14);n(660,210,.42,.52,'noise');break
 case 'dash':n(154,961,.26,.22,'triangle');n(6200,84,.8,.64,'band');n(179,43,.65,.49,'sine',.055);break
 case 'lost':n(289,33,2.13,.42,'triangle');n(402,52,2,.53,'noise');break
 case 'scan':case 'win':case 'start':{
  let notes=k==='win'?[146.83,220,329.63,440,587.33,659.25,880]:k==='scan'?[659.25,987.77,1318.51]:[220,329.63,440]
  notes.forEach((f,i)=>{let t=i*(k==='win'?.147:.085);tone(f,f,k==='win'?2.2:.65,.22,'sine',t);tone(f*1.5,f*1.5,.86,.043,'triangle',t+.012,.19)})
  break
 }
 }
}
export function hush(delay=0){if(ctx){locked=true;master.gain.setTargetAtTime(0,ctx.currentTime+delay,.17)}}
let engine,rover,bank
export function motor(ride,speed,proximity=1,rig){
 if(!ctx)return
 if(ride===1){
  bank??=driveBank(ctx)
  rover??=roverAudio(ctx,master,bank)
  const {x,z,yaw,incline=0,throttle=.24,turn=0}=rig
  const load=Math.max(0,throttle+incline*Math.sign(speed)*1.6)
  rover.update(speed,proximity,load,turn,side=>surfaceAt(x+side*1.23*Math.cos(yaw),z-side*1.23*Math.sin(yaw),0))
  ride=0
 }else if(rover){rover.stop();rover=null}

 if(!ctx||!fx||(!ride&&!engine))return
 if(!engine){
  const mix=gain(fx,0),tones=[]
  for(let type of ['triangle','sine','sine']){
   let tone=ctx.createOscillator();tone.type=type;tone.connect(mix);tone.start();tones.push(tone)
  }
  engine={mix,tones,last:-1}
 }
 const t=ctx.currentTime,k=Math.min(1,Math.abs(speed)/65)
 if(engine.last===ride&&(!ride||t-engine.at<.065))return
 engine.last=ride;engine.at=t
 engine.mix.gain.setTargetAtTime(ride?(.035+.02*k)*proximity:0,t,.085)
 const f=88+k*72
 engine.tones.forEach((o,i)=>o.frequency.setTargetAtTime(f*[1,1.04,3.02][i],t,.12))
}
