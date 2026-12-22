export const sites=[
 [0,884,'Wreck Beach'],[3,805,'Lifeboat Seven'],[-92,664,'Cedar Pass'],[-263,543,'Beacon House'],[-460,423,'Haul Road'],[-701,302,'Westport'],[-643,87,'Dry Dock'],[-461,-50,'Skyhook'],
 [-275,-262,'Storm Ridge'],[-537,-398,'North Array'],[-172,-519,'South Array'],[14,-655,'Signal Vault'],[229,-748,'Icefall'],[438,-531,'Glacier Nine'],[672,-334,'Flight Deck'],[721,-46,'East Dam'],[540,145,'Intake'],[323,104,'Reactor Hall'],[158,274,'Spillway'],[307,489,'Launch Field'],[563,620,'Horizon Gate'],[321,752,'Kestrel']
]
export const roads=sites.slice(1).map((_,i)=>[i,i+1]).concat([[1,3],[2,4],[4,6],[6,8],[8,10],[9,11],[11,13],[13,15],[15,17],[16,18],[18,20],[19,21],[3,18],[7,17],[1,19]])
export const caches=[[-248,775,'Recorder 01 • The first distress call came from inland.'],[-428,249,'Recorder 02 • The dock crew hid the launch keys.'],[-397,-535,'Recorder 03 • The all-clear was a recording.'],[130,-425,'Recorder 04 • Someone left a light on in the ice.'],[768,251,'Recorder 05 • The dam was built over a second vault.'],[44,526,'Recorder 06 • Every passenger has a seat.']]
const go=(i,goal,text='',time=0)=>({type:'reach',site:i,x:sites[i][0],z:sites[i][1],goal,text,time})
const fight=(goal,types,text='')=>({type:'fight',goal,types,text})
const hold=(i,goal,types,duration)=>({...go(i,goal,'Stay in the light until the signal locks.'),type:'hold',types,duration})
const cut=(i,goal)=>({...go(i,goal,'Find the red power cells around the site.'),type:'break',targets:[[-12,-9],[14,2],[2,14]].map(([x,z])=>[x+sites[i][0],z+sites[i][1],0])})
const route=(i,j)=>({...go(i,'Link both arrays in either order','Follow the coast or cut across the ridge.'),other:j})
export const chapters=[
 {title:'Landfall',zone:'Wreck Beach',from:0,lead:'A ferry with 86 passengers is trapped at the tide gates. Reach Lifeboat Seven on the beach and rescue Scout Vale.',end:'Kestrel is still afloat.',steps:[
 go(1,'Reach the downed lifeboat','Follow the blue arrows to Lifeboat Seven.'),fight('Rescue Scout Vale','sts','A scout is pinned under the wing.'),go(2,'Take the scout through Cedar Pass','Scout Vale is with you. Take the rover or follow the old trail.'),go(3,'Enter the beacon house'),hold(3,'Call the ferry','ts',8)]},
 {title:'The salvage road',zone:'Westport',from:3,lead:'Kestrel has 86 passengers aboard. Find the launch key at the western shipyard.',end:'The launch key is intact.',steps:[
 go(4,'Find the wreck on Haul Road','Kestrel needs a launch key. Westport has a spare.'),go(5,'Drive down to Westport'),cut(5,'Release the cargo locks'),go(6,'Search the dry dock'),fight('Break the dock patrol','thss'),go(7,'Deliver the key to Skyhook')]},
 {title:'False beacon',zone:'Storm Ridge',from:7,lead:'Two transmitters are sending a false all-clear. Reach the ridge and trace the signal.',end:'The decoy is silent.',steps:[
 go(8,'Climb to Storm Ridge','The beacon is leading the ferry onto the rocks.'),route(9,10),go(11,'Infiltrate the signal vault'),cut(11,'Silence the decoy'),fight('Defeat the relay warden','bts')]},
 {title:'Under the ice',zone:'Glacier Nine',from:11,lead:'A distress call is coming from an ice field. Get the missing engineer out.',end:'The engineer has a plan.',steps:[
 go(12,'Find the engineer at Icefall','A capsule is transmitting from the ice.'),hold(12,'Thaw the escape pod','hsts',10),go(13,'Evacuate to Glacier Nine','The battery is dying. Get her to shelter.',100),go(14,'Board the rescue pad'),fight('Cover the evacuation','btt')]},
 {title:'Pressure hull',zone:'East Dam',from:14,lead:'Fly to the dam and restart its cooling system. The tide gates are on emergency power.',end:'The gates are moving.',steps:[
 go(15,'Reach the eastern dam','Skiff online. Use V to fly over the ridge.'),go(16,'Restart the cooling intake'),cut(16,'Vent the pressure cells'),go(17,'Go inside the reactor hall'),hold(17,'Bring the pumps online','htts',12),{...go(17,'Leave by the south door','Use the lit opening facing the water.'),z:128},go(18,'Escape through the spillway','Cooling restored. Reach the spillway before lockdown.',85)]},
 {title:'Open water',zone:'Horizon Gate',from:18,lead:'The command carrier is tracking the ferry. Draw it away and light a path to sea.',end:'Kestrel clears the gate with all 86 passengers. Vale leaves a light burning at the coast station.',steps:[
 go(19,'Reach the southern launch field','One last carrier between us and open water.'),fight('Clear the launch field','hsts'),go(20,'Cross to Horizon Gate'),cut(20,'Drop the carrier shield'),fight('Destroy the command core','xtth'),go(21,'Guide Kestrel to open water','The channel is clear. Meet the ferry at the south pier.'),{...go(21,'See Kestrel off','Follow the landing lights to the water.'),x:310,z:778}]}
]
export const num=n=>String(n).padStart(2,'0')
export const ranks=['Explorer','Pilot','Veteran']
export const mobile=matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>1
export const config={logs:[],chapter:0,difficulty:mobile?0:1,cleared:0,best:[],resume:null,volume:.82,music:.5,quality:mobile?1:2}
try{const info=JSON.parse(localStorage.getItem('pelagos.frontier.v1')||'{}');Object.assign(config,info)}catch{}
config.chapter=Math.min(config.chapter,config.cleared,chapters.length-1)
export function save(){try{localStorage.setItem('pelagos.frontier.v1',JSON.stringify(config))}catch{}}
