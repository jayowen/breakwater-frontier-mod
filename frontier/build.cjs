const fs=require('fs'),crypto=require('crypto'),esbuild=require('esbuild')
const base='./dist/',read=f=>fs.readFileSync(f),write=(f,v)=>fs.writeFileSync(base+f,v),paths={},full={}
fs.mkdirSync(base+'media',{recursive:true})
function save(name,content){
 let path='media/'+crypto.createHash('sha256').update(content).digest('hex').slice(0,14)+'-'+name
 if(!fs.existsSync(base+path))write(path,content)
 return path
}
for(let name of fs.readdirSync('packed')){
 if(name.endsWith('.json')){paths[name]=JSON.parse(read('packed/'+name));continue}
 const url=save(name,read('packed/'+name))
 if(name.startsWith('hi-'))full[name.slice(3).split('.')[0]]=url
 else paths[name]=url
}
const script=esbuild.buildSync({entryPoints:['src/main.js'],bundle:true,write:false,minify:true,legalComments:'inline',target:'es2021',banner:{js:'const files='+JSON.stringify(paths)+',upgrades='+JSON.stringify(full)+';'}}).outputFiles[0].contents
const js=save('breakwater.js',script)
const face=[['Barlow','barlow-condensed',800],['Space','space-grotesk',600]].map(([family,id,w])=>'@font-face{font-family:'+family+';src:url(data:font/woff2;base64,'+read('../node_modules/@fontsource/'+id+'/files/'+id+'-latin-'+w+'-normal.woff2').toString('base64')+');font-weight:100 1000;font-display:swap}').join('\n')
let html=read('src/shell.html').toString().replace('/*EXTRA*/',()=>read('src/extra.css')).replace('/*FONTS*/',()=>face).replace('<script>/*GAME*/</script>','<script src="'+js+'" defer></script>')
html=html.replace('</head>',Object.entries(paths).filter(([n])=>n.endsWith('webp')).map(([,url])=>'<link rel="preload" as="image" crossorigin href="'+url+'">').join('')+'<link rel="preload" as="fetch" crossorigin href="'+paths['moss.bin']+'"></head>')
const webFiles=['icon-180.png','icon-192.png','icon-512.png','app.webmanifest']
for(const f of webFiles)write(f,read('web/'+f))
const online=html.replace('<link rel="icon" href="data:,">','<meta name="theme-color" content="#061317"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="manifest" href="/app.webmanifest"><link rel="apple-touch-icon" href="/icon-180.png"><link rel="icon" href="/icon-192.png">').replace('</body>',`<script>if("serviceWorker" in navigator)addEventListener("load",()=>navigator.serviceWorker.register("/offline.js").catch(()=>{}))</script></body>`)
write('index.html',online)
const template=read('web/worker-template.js').toString()
const revision=crypto.createHash('sha256').update(online).update(template).update(read('web/app.webmanifest')).digest('hex').slice(0,15)
const core=['',js,...Object.values(paths).filter(n=>typeof n==='string'),...webFiles].map(f=>'/'+f)
const extra=Object.values(full).map(f=>'/'+f)
write('offline.js','const CACHE="breakwater-'+revision+'",CORE='+JSON.stringify(core)+',EXTRA='+JSON.stringify(extra)+';\n'+template)
write('credits.txt',read('src/credits.txt'))
write('_headers','/media/*\n  Cache-Control: public, max-age=31536000, immutable\n/\n  Cache-Control: no-cache\n/offline.js\n  Cache-Control: no-cache\n/*\n  Referrer-Policy: no-referrer\n  X-Content-Type-Options: nosniff\n')
let keep=new Set([...Object.values(paths),...Object.values(full),js])
for(let f of fs.readdirSync(base+'media'))if(/^[a-f0-9]{14}-/.test(f)&&!keep.has('media/'+f))fs.unlinkSync(base+'media/'+f)
let bytes=x=>Object.values(x).reduce((n,f)=>n+(typeof f==='string'?fs.statSync(base+f).size:0),0)
console.log({initial:bytes(paths)+Buffer.byteLength(online)+script.length,upgrade:bytes(full),js:script.length})
const embedded={}
for(const [name,url] of Object.entries(paths)){
 let id=name.split('.')[0]
 if(typeof url!=='string'){embedded[name]=url;continue}
 let src=name.endsWith('.bin')?url:full[id]||url
 embedded[name]='data:'+(name.endsWith('bin')?'application/octet-stream':'image/webp')+';base64,'+read(base+src).toString('base64')
}
let text=Buffer.from(script).toString()
let idx=text.indexOf('\n')
let offline='const files='+JSON.stringify(embedded)+',upgrades={};\n'+text.slice(idx+1)
let app=html.replace(/<link rel="preload"[^>]*>/g,'').replace(/<script src="media\/[^"]+" defer><\/script>/,()=>'<script>'+offline.replaceAll('</script','<\\/script')+'</script>')
fs.writeFileSync('ios/Breakwater/Game.html',app)
