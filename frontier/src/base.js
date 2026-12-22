import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
export {T}
export const $=s=>document.getElementById(s),v=(...p)=>new T.Vector3(...p), C=c=>new T.Color(c),pi=Math.PI, tau=pi*2, clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t,sm=(a,b,x)=>{let t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
let seed=73341
export function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
export const r=(a,b)=>mix(a,b,rand()),pick=a=>a[Math.floor(rand()*a.length)]
const tile=Float32Array.from({length:65536},()=>rand()*2-1)
export function noise(x,y){
 let i=Math.floor(x),j=Math.floor(y),a=sm(0,1,x-i),b=sm(0,1,y-j),m=(i&255)+256*(j&255),n=(m+256)&65535
 return mix(mix(tile[m],tile[(m+1)&65535],a),mix(tile[n],tile[(n+1)&65535],a),b)
}
export function fb(x,y,k=5){let h=0,a=0.58;for(let i=0;i<k;i++){h+=a*noise(x,y);let t=x;x=y*1.37+x*1.53+35;y=y*1.53-t*1.37;a*=.51}return h}
export const tex={},geo={},clock={value:0},sun=v(.85,.64,-.235).normalize(),scene=new T.Scene(),cam=new T.PerspectiveCamera(66,1,.045,2000),hands=new T.Scene(),eye=new T.PerspectiveCamera(70,1,.045,2000)
export async function load(progress=()=>{}){
 const loader=new T.TextureLoader(),names=Object.keys(files).filter(n=>n!=='wild.bin'&&!n.endsWith('.json'));let done=0
 await Promise.all(names.map(async name=>{
   let id=name.split('.')[0]
   if(name.endsWith('.bin')){
     const resp=await fetch(files[name]);if(!resp.ok)throw new Error('Terrain data unavailable')
     const words=new Uint16Array(await resp.arrayBuffer());let cursor=0
     geo[id]=files[id+'.json'].map(([n,count,scale])=>{
       let g=new T.BufferGeometry(),pos=new Float32Array(n*3),no=new Float32Array(n*3),uv=new Float32Array(n*2)
       for(let i=0;i<n;i++,cursor+=8){
        for(let j=0;j<3;j++){
         pos[i*3+j]=words[cursor+j]/65535-.5;no[i*3+j]=(words[cursor+j+3]/32767-1)*scale[j]
        }
        uv[2*i]=words[cursor+6]/16384-1;uv[2*i+1]=words[cursor+7]/16384-1
       }
       g.setAttribute('position',new T.BufferAttribute(pos,3));g.setAttribute('normal',new T.BufferAttribute(no,3));g.normalizeNormals()
       g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(new T.BufferAttribute(words.subarray(cursor,cursor+count),1));cursor+=count;return g
     })
   }else{
    const t=await loader.loadAsync(files[name]);if(!id.endsWith('N'))t.colorSpace=T.SRGBColorSpace
    t.wrapT=t.wrapS=T.RepeatWrapping;t.anisotropy=4;if(id.startsWith('moss'))t.flipY=false;tex[id]=t
   }
   progress(++done/names.length)
 }))
}
let upgrading=false
export async function enhance(){
 if(upgrading||!upgrades.sky)return
 upgrading=true
 const queue=['sky','pebbles','grass','moss','pebblesN','mossN','cliff','cliffN','grassN','sand','sandN']
 const next=async()=>{
  while(queue.length){
   let id=queue.shift()
   try{
    const image=new Image();image.decoding='async';image.fetchPriority='low';image.src=upgrades[id];await image.decode()
    await new Promise(done=>requestAnimationFrame(done))
    const t=tex[id];t.source=new T.Source(image);t.anisotropy=8;t.needsUpdate=true
   }catch{}
  }
 }
 await Promise.all([next(),next()])
}
export function paint(w,h,fn,linear=false){
 let canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;let ctx=canvas.getContext('2d');fn(ctx,w,h);let map=new T.CanvasTexture(canvas)
 if(!linear)map.colorSpace=T.SRGBColorSpace
 map.anisotropy=4;map.wrapS=map.wrapT=T.RepeatWrapping;return map
}
export const mat=(color,roughness=.68,metalness=.05,opts={})=>new T.MeshStandardMaterial({color,metalness,roughness,...opts})
export const lit=(hex,k=1)=>new T.MeshBasicMaterial({color:C(hex).multiplyScalar(k)})
export function at(parent,o,x=0,y=0,z=0){o.position.set(x,y,z);parent.add(o);return o}
export const group=(p,...xyz)=>at(p,new T.Group(),...xyz)
export function mesh(p,g,m,x,y,z,shadow=true){let o=at(p,new T.Mesh(g,m),x,y,z);o.receiveShadow=true;o.castShadow=shadow;return o}
const cube=new T.BoxGeometry()
export function box(p,m,x,y,z,w,h,d,bevel=0,seg=1){
 let o=mesh(p,bevel?new RoundedBoxGeometry(w,h,d,seg,bevel):cube,m,x,y,z);if(!bevel)o.scale.set(w,h,d);return o
}
export function rod(p,m,x,y,z,r,h,n=12,rt=r){return mesh(p,new T.CylinderGeometry(rt,r,h,n),m,x,y,z)}
export function line(p,m,a,b,r,n=8,rt=r){
 let o=rod(p,m,0,0,0,r,a.distanceTo(b),n,rt);o.position.lerpVectors(a,b,.5);o.quaternion.setFromUnitVectors(v(0,1,0),b.clone().sub(a).normalize());return o
}
export function plane(p,m,x,y,z,w,h){return mesh(p,new T.PlaneGeometry(w,h),m,x,y,z,false)}
export function decal(p,map,x,y,z,w,h,side=0){
 let m=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1})
 let q=plane(p,m,x,y,z,w,h);q.rotation.y=side;return q
}
export function batch(root,shadow=true){
 root.updateWorldMatrix(true,true);let inv=root.matrixWorld.clone().invert(),acc=new Map(),orig=[]
 root.traverse(obj=>{
  if(!obj.isMesh || obj.isInstancedMesh || obj.material.transparent)return
  let g=obj.geometry.index?obj.geometry.toNonIndexed():obj.geometry.clone()
  g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld));g.clearGroups()
  if(!acc.has(obj.material))acc.set(obj.material,[]);acc.get(obj.material).push(g);orig.push(obj)
 })
 for(let o of orig)o.removeFromParent()
 for(let [m,geos] of acc)mesh(root,mergeGeometries(geos),m,0,0,0,shadow&&!m.isMeshBasicMaterial)
 return root
}
let glow
export function flare(p,color,x,y,z,w,h=w,strength=1){
 if(!glow)glow=paint(128,128,ctx=>{
  let g=ctx.createRadialGradient(64,64,0,64,64,64)
  for(let [i,a] of [[0,1],[.1,.58],[.25,.21],[.55,.05],[1,0]])g.addColorStop(i,'rgba(255,255,255,'+a+')')
  ctx.fillStyle=g;ctx.fillRect(0,0,128,128)
 })
 let m=new T.SpriteMaterial({map:glow,depthWrite:false,transparent:true,blending:T.AdditiveBlending,color:C(color).multiplyScalar(strength),fog:false})
 let o=at(p,new T.Sprite(m),x,y,z);o.scale.set(w,h,1);return o
}
export const solids=[]
export function obstacle(x,z,w,d,h=8,y=-2){solids.push({x,z,w:w/2,d:d/2,h,y,box:new T.Box3(v(x-w/2,y,z-d/2),v(x+w/2,h,z+d/2))})}
