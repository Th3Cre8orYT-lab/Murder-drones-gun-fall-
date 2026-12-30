(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('arena'),ctx=canvas.getContext('2d');
const chars=[
{name:'UZI',weapon:'RAILGUN',desc:'Charged piercing shots. Balanced movement.',skill:'CHARGE BLAST',color:'#b66cff',speed:225,rate:.32,damage:2,hp:4},
{name:'V',weapon:'RAZOR CLAWS',desc:'Fast close-range slashes. High mobility.',skill:'BLOOD RUSH',color:'#ff5578',speed:275,rate:.17,damage:1,hp:4},
{name:'N',weapon:'WING MISSILES',desc:'Homing rockets track nearby enemies.',skill:'MISSILE BARRAGE',color:'#f4d66b',speed:235,rate:.48,damage:2,hp:5},
{name:'J',weapon:'JCJ SIDEARM',desc:'Precise rapid shots. Extra starting health.',skill:'OVERDRIVE',color:'#7ee6ff',speed:220,rate:.22,damage:1,hp:6},
{name:'TESSA',weapon:'STAR BLADE',desc:'Wide sweeping melee attack.',skill:'BLADE SPIN',color:'#e8e8f2',speed:240,rate:.25,damage:2,hp:5},
{name:'CYN',weapon:'SOLVER ORBS',desc:'Homing energy orbs and powerful skill.',skill:'NULL FIELD',color:'#ffcf55',speed:215,rate:.4,damage:2,hp:4},
{name:'THAD',weapon:'SCRAP BLASTER',desc:'Tough survivor with a wide scrap burst.',skill:'SCRAP STORM',color:'#55d6a5',speed:230,rate:.3,damage:2,hp:6},
{name:'DOLL',weapon:'PSI NEEDLES',desc:'Fast shots and a dangerous Solver pulse.',skill:'PSI NOVA',color:'#f06b9b',speed:245,rate:.27,damage:2,hp:4},
{name:'ALICE',weapon:'JUNK CANNON',desc:'Slow but powerful with extra health.',skill:'JUNK ERUPTION',color:'#c4a06a',speed:195,rate:.5,damage:3,hp:7},
{name:'KHAN',weapon:'DOORBREAKER',desc:'Heavily armored and built to endure.',skill:'FORTIFY',color:'#7ca8ff',speed:205,rate:.34,damage:2,hp:8},
{name:'LIZZY',weapon:'GLAMOUR BLASTER',desc:'Quick shots and nimble movement.',skill:'SPOTLIGHT',color:'#ff80c8',speed:260,rate:.2,damage:1,hp:4},
{name:'REBECCA',weapon:'CHAOS CANNON',desc:'Heavy firepower with a risky playstyle.',skill:'MAYHEM',color:'#ff985e',speed:215,rate:.42,damage:3,hp:5},
{name:'NORI',weapon:'ABSOLUTE SOLVER',desc:'A powerful Solver user with high damage.',skill:'SOLVER SURGE',color:'#9b7cff',speed:220,rate:.38,damage:3,hp:5}];
let raf=0,selected=0,run=null,last=0,keys={},aim={x:0,y:0},stick={x:0,y:0},firing=false,paused=false,save=JSON.parse(localStorage.getItem('gunfall-save')||'{}');
save.best=save.best||0;save.scrap=save.scrap||0;save.kills=save.kills||0;save.highWave=save.highWave||0;save.rooms=save.rooms||0;save.chars=save.chars||['UZI','V','N','J'];save.weapons=save.weapons||['RAILGUN','SIDEARM'];save.achievements=save.achievements||[];
$('best').textContent='BEST '+save.best;$('scrap').textContent='SCRAP '+save.scrap;
const unlockInfo={TESSA:'Defeat 50 enemies',CYN:'Reach wave 10',THAD:'Defeat 100 enemies',DOLL:'Reach wave 6',ALICE:'Reach wave 15',KHAN:'Reach wave 20',LIZZY:'Reach wave 8',REBECCA:'Reach wave 12',NORI:'Reach wave 25'};
function roster(){ $('roster').innerHTML=chars.map((c,i)=>{const open=save.chars.includes(c.name);return '<button class="drone '+(i===selected?'selected':'')+'" data-i="'+i+'" '+(!open?'disabled':'')+'><b>'+c.name+(open?'':' 🔒')+'</b><small>'+(open?c.desc:('Unlock: '+(unlockInfo[c.name]||'complete an achievement')))+'</small><em>'+c.weapon+'</em></button>'}).join('');document.querySelectorAll('.drone').forEach(b=>b.onclick=()=>{if(b.disabled)return;selected=+b.dataset.i;roster()})}roster();
const weaponData={RAILGUN:{rate:.32,damage:3,speed:570,shots:1,spread:.03},SIDEARM:{rate:.25,damage:1,speed:530,shots:1,spread:.04},SMG:{rate:.095,damage:1,speed:510,shots:1,spread:.16},BURST:{rate:.38,damage:2,speed:550,shots:3,spread:.19},SHOTGUN:{rate:.72,damage:2,speed:430,shots:7,spread:.72},PLASMA:{rate:.48,damage:4,speed:370,shots:1,spread:.02}};
function refreshArmory(){const el=$('weaponSelect');if(!el)return;const opts=['RAILGUN','SIDEARM','SMG','BURST','SHOTGUN','PLASMA'];el.innerHTML=opts.map(n=>'<option value="'+n+'" '+(n===selectedWeapon?'selected':'')+' '+(!save.weapons.includes(n)?'disabled':'')+'>'+n+(save.weapons.includes(n)?'':' 🔒')+'</option>').join('');$('progressText').textContent='ACHIEVEMENTS · '+save.achievements.length+'/6  |  BEST WAVE '+save.highWave+' | KILLS '+save.kills;$('unlockText').textContent='Unlocks: SMG at wave 3 · Burst at wave 5 · Shotgun at 8 · Plasma at 12 · Tessa at 50 kills · Cyn at wave 10';}
const weaponRarity={RAILGUN:'COMMON',SIDEARM:'COMMON',SMG:'COMMON',BURST:'UNCOMMON',SHOTGUN:'UNCOMMON',PLASMA:'RARE'};
function weaponLevel(name){return run&&run.weaponLevels&&run.weaponLevels[name]||1}
function renderWeaponShop(){const el=$('shopWeaponList');if(!el||!run)return;const prices={RAILGUN:8,SIDEARM:6,SMG:10,BURST:13,SHOTGUN:15,PLASMA:20};el.innerHTML=Object.keys(weaponData).filter(n=>save.weapons.includes(n)).map(n=>'<button data-weaponbuy="'+n+'">'+n+' · '+weaponRarity[n]+'<small>BUY COPY · '+(prices[n]||12)+' SCRAP</small></button>').join('');el.querySelectorAll('[data-weaponbuy]').forEach(b=>b.onclick=()=>buyWeaponCopy(b.dataset.weaponbuy,prices[b.dataset.weaponbuy]||12));const own=$('ownedWeaponList');if(own)own.innerHTML=Object.keys(run.weaponLevels).map(n=>'<button data-equipweapon="'+n+'">EQUIP '+n+' · '+weaponLevel(n)+'★</button>').join('');own&&own.querySelectorAll('[data-equipweapon]').forEach(b=>b.onclick=()=>{run.weapon=b.dataset.equipweapon;$('weapon').textContent=run.weapon;renderWeaponShop()});$('inventoryText').textContent='WEAPON TYPES '+Object.keys(run.weaponLevels).length+'/6 · TWO MATCHING COPIES MERGE';}
function buyWeaponCopy(name,cost){if(!run)return;if(run.scrap<cost){toast('NOT ENOUGH SCRAP');return}if(!run.weaponLevels[name]&&Object.keys(run.weaponLevels).length>=6){toast('6 WEAPON LIMIT');return}run.scrap-=cost;run.weaponCopies[name]=(run.weaponCopies[name]||0)+1;if(run.weaponCopies[name]>=2){run.weaponCopies[name]-=2;run.weaponLevels[name]=(run.weaponLevels[name]||1)+1;toast(name+' UPGRADED TO '+['','COMMON','UNCOMMON','RARE','EPIC','LEGENDARY'][Math.min(5,run.weaponLevels[name])]+'!')}else{run.weaponLevels[name]=run.weaponLevels[name]||1;toast('COPY COLLECTED · NEED ONE MORE TO MERGE')}run.weapon=name;$('weapon').textContent=name;$('shopScrap').textContent='SCRAP '+run.scrap;renderWeaponShop();}
let selectedWeapon='RAILGUN',selectedDifficulty='NORMAL';
const difficultyData={EASY:{hp:.75,speed:.82,count:.8,score:.8},NORMAL:{hp:1,speed:1,count:1,score:1},HARD:{hp:1.35,speed:1.16,count:1.25,score:1.5},BRUTAL:{hp:1.8,speed:1.32,count:1.5,score:2}};
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),1400)}
function resize(){let r=canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,2);canvas.width=Math.floor(r.width*d);canvas.height=Math.floor(r.height*d);ctx.setTransform(d,0,0,d,0,0);if(run){run.w=r.width;run.h=r.height;}}
new ResizeObserver(resize).observe(canvas);
function start(){let c=chars[selected];run={weapon:selectedWeapon,weaponLevels:{[selectedWeapon]:1},weaponCopies:{},difficulty:selectedDifficulty,totalWave:0,shopShown:false,bonusDamage:0,rateBonus:0,speedBonus:0,w:canvas.clientWidth,h:canvas.clientHeight,p:{x:canvas.clientWidth/2,y:canvas.clientHeight/2,r:12,hp:c.hp,max:c.hp,inv:0,cd:0,dash:0,skill:0},en:[],shots:[],eb:[],drops:[],floor:1,room:1,kills:0,scrap:0,score:0,door:false,clock:0,spawn:0,upgrade:0,char:c,gameover:false,fx:[],shake:0};paused=false;$('menu').classList.add('hidden');$('result').classList.add('hidden');$('pause').classList.add('hidden');$('game').classList.remove('hidden');resize();run.w=canvas.clientWidth;run.h=canvas.clientHeight;run.p.x=run.w/2;run.p.y=run.h/2;makeRoom();$('charName').textContent=c.name;$('weapon').textContent=c.weapon;last=performance.now();cancelAnimationFrame(raf);raf=requestAnimationFrame(loop)}
/* Enemy stats: hp, speed, radius, color, seconds between attacks */
const TYPES={
worker:{hp:3,speed:62,r:13,color:'#e87983',cd:1.8},
sentinel:{hp:5,speed:55,r:15,color:'#f1d56c',cd:2},
crawler:{hp:2,speed:80,r:10,color:'#ff9a4d',cd:1.6},
doll:{hp:2,speed:95,r:9,color:'#ff8fd0',cd:2.6},
alice:{hp:7,speed:44,r:16,color:'#7fe0a0',cd:2.4},
solver:{hp:5,speed:40,r:14,color:'#bd65ff',cd:2.4}};
/* Optional art: put PNGs in an assets folder, e.g. assets/uzi.png or assets/crawler.png */
const art={};[...chars.map(c=>c.name.toLowerCase()),...Object.keys(TYPES),'boss'].forEach(n=>{const i=new Image();i.onload=()=>art[n]=i;i.src='assets/'+n+'.png'});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
function makeEnemy(type,x,y,boss){const t=TYPES[type],d=difficultyData[run.difficulty]||difficultyData.NORMAL,scale=(1+(run.totalWave||1)*.13)*d.hp,hp=(boss?30+run.floor*10:t.hp+Math.floor(run.floor/2))*scale;return{type,x,y,r:boss?26:t.r,hp,max:hp,speed:(boss?48:t.speed)*(1+Math.min(.65,(run.totalWave||1)*.025))*d.speed,color:boss?'#ff315f':t.color,cd:1+Math.random(),boss,spin:Math.random()*6,warp:.8,wind:0,lunge:0,flash:0,vx:0,vy:0,side:Math.random()<.5?-1:1,phase:1,volley:0}}
function spawnSpot(){let x,y,i=0;do{x=40+Math.random()*(run.w-80);y=40+Math.random()*(run.h-80)}while(Math.hypot(x-run.p.x,y-run.p.y)<130&&++i<30);return{x,y}}
function spawnWave(){run.shopShown=false;run.wave++;run.totalWave++;const d=difficultyData[run.difficulty]||difficultyData.NORMAL;const boss=run.totalWave%5===0,pool=Object.keys(TYPES).slice(0,clamp(2+Math.floor(run.totalWave/2),2,6)),n=Math.min(32,Math.ceil((4+Math.floor(run.totalWave*1.35))*d.count));
if(boss){const s=spawnSpot();run.en.push(makeEnemy('solver',s.x,s.y,true))}
for(let i=0;i<(boss?Math.ceil(3*d.count):Math.min(n,32));i++){const type=pool[Math.floor(Math.random()*pool.length)],s=spawnSpot();run.en.push(makeEnemy(type,s.x,s.y));if(type==='doll')for(let k=0;k<2;k++)run.en.push(makeEnemy('doll',clamp(s.x+(k?24:-24),20,run.w-20),s.y))}
toast(boss?'BOSS WAVE':'WAVE '+run.wave+'/'+run.waves)}
function makeRoom(){run.en=[];run.eb=[];run.shots=[];run.fx=[];run.door=false;run.wave=0;run.waves=Math.min(12,2+run.room);run.gap=0;$('room').textContent='ROOM '+run.room;spawnWave()}
function burst(x,y,color,n,speed){for(let i=0;i<n;i++){const a=Math.random()*7,v=speed*(.3+Math.random());run.fx.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,life:.25+Math.random()*.3,color,size:2+Math.random()*3})}}
function bullet(e,a,v,size){run.eb.push({x:e.x,y:e.y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:size||4})}
function ring(e,n,v,off){for(let i=0;i<n;i++)bullet(e,off+i*Math.PI*2/n,v)}
function hurt(){const p=run.p;if(p.inv>0)return;p.hp--;p.inv=.85;run.shake=.25;burst(p.x,p.y,'#ff526e',14,160);toast('HIT!')}
function move(e,a,v,dt){e.x+=Math.cos(a)*v*dt;e.y+=Math.sin(a)*v*dt}
function bossThink(e,a,dist,dt){const ratio=e.hp/e.max,phase=ratio>.66?1:ratio>.33?2:3;if(phase!==e.phase){e.phase=phase;e.cd=1;run.shake=.4;burst(e.x,e.y,e.color,40,240);toast('BOSS PHASE '+phase)}
if(dist>150)move(e,a,e.speed,dt);if(e.cd>0)return;e.volley++;
if(phase===1){const spread=run.difficulty==='EASY'?1:run.difficulty==='NORMAL'?2:run.difficulty==='HARD'?3:4;for(let i=-spread;i<=spread;i++)bullet(e,a+i*.2,170,5);e.cd=1.2}
else if(phase===2){ring(e,run.difficulty==='EASY'?6:run.difficulty==='NORMAL'?9:run.difficulty==='HARD'?12:16,135,e.volley*.22);e.cd=1;if(e.volley%4===0&&run.en.length<9)run.newEn.push(makeEnemy('crawler',e.x,e.y))}
else{ring(e,run.difficulty==='EASY'?1:run.difficulty==='NORMAL'?2:run.difficulty==='HARD'?3:4,190,e.volley*.33);e.cd=.13;if(e.volley%24===0){e.cd=1.4;for(let i=-2;i<=2;i++)bullet(e,a+i*.14,230,6)}}}
function think(e,dt){const p=run.p,dx=p.x-e.x,dy=p.y-e.y,dist=Math.hypot(dx,dy),a=Math.atan2(dy,dx);e.spin+=dt;e.flash=Math.max(0,e.flash-dt);
if(e.warp>0){e.warp-=dt;return}e.cd-=dt;
if(e.boss)bossThink(e,a,dist,dt);
else if(e.type==='crawler'){ /* stalks, winds up, then lunges */
 if(e.lunge>0){e.lunge-=dt;e.x+=e.vx*dt;e.y+=e.vy*dt}
 else if(e.wind>0){e.wind-=dt;if(e.wind<=0){e.lunge=.32;e.vx=Math.cos(e.aim)*430;e.vy=Math.sin(e.aim)*430}}
 else{move(e,a,e.speed,dt);if(dist<150&&e.cd<=0){e.wind=.45;e.aim=a;e.cd=TYPES.crawler.cd}}}
else if(e.type==='sentinel'){ /* keeps its distance, strafes, fires spreads */
 move(e,dist<170?a+Math.PI:dist>240?a:a+e.side*Math.PI/2,e.speed,dt);if(e.cd<=0){const spread=run.difficulty==='EASY'?1:run.difficulty==='NORMAL'?2:run.difficulty==='HARD'?2:3;for(let i=-spread;i<=spread;i++)bullet(e,a+i*.2,150);e.cd=TYPES.sentinel.cd}}
else if(e.type==='doll'){ /* weaving swarm */
 move(e,a+Math.sin(e.spin*5)*.9,e.speed,dt);if(e.cd<=0&&dist<220){bullet(e,a,150,3);e.cd=TYPES.doll.cd}}
else if(e.type==='solver'){ /* teleports, then fires a ring */
 move(e,a+e.side*1.2,e.speed,dt);if(e.cd<=0){burst(e.x,e.y,e.color,16,150);const s=spawnSpot();e.x=s.x;e.y=s.y;e.warp=.5;e.cd=TYPES.solver.cd;e.ringDue=true}else if(e.ringDue){ring(e,10,125,e.spin);e.ringDue=false}}
else if(e.type==='alice'){ /* tank that lobs heavy shots */
 move(e,a,e.speed,dt);if(e.cd<=0){const spread=run.difficulty==='EASY'?0:run.difficulty==='NORMAL'?1:run.difficulty==='HARD'?1:2;for(let i=-spread;i<=spread;i++)bullet(e,a+i*.32,115,7);e.cd=TYPES.alice.cd}}
else{if(dist>90)move(e,a,e.speed,dt);if(e.cd<=0&&dist<420){bullet(e,a,155);e.cd=TYPES.worker.cd}}
e.x=clamp(e.x,18,run.w-18);e.y=clamp(e.y,18,run.h-18);
if(Math.hypot(p.x-e.x,p.y-e.y)<e.r+p.r-2)hurt()}
function fire(){if(!run||paused)return;let p=run.p,c=run.char,w=weaponData[run.weapon]||weaponData.RAILGUN;if(p.cd>0)return;p.cd=Math.max(.055,w.rate-(run.rateBonus||0));w={...w,damage:w.damage+(weaponLevel(run.weapon)-1)*2,shots:w.shots+(weaponLevel(run.weapon)>=3?1:0)};let target=run.en.reduce((a,e)=>!a||Math.hypot(e.x-p.x,e.y-p.y)<Math.hypot(a.x-p.x,a.y-p.y)?e:a,null);let dx=aim.x,dy=aim.y;if(Math.hypot(dx,dy)<1&&target){dx=target.x-p.x;dy=target.y-p.y}let m=Math.hypot(dx,dy)||1;dx/=m;dy/=m;let melee=c.name==='V'||c.name==='TESSA';if(melee){run.fx.push({slash:Math.atan2(dy,dx),x:p.x,y:p.y,vx:0,vy:0,life:.14,color:c.color,size:c.name==='V'?58:68});run.en.forEach(e=>{if(Math.hypot(e.x-p.x,e.y-p.y)<(c.name==='V'?62:72)+e.r-14){e.hp-=c.damage*2;e.flash=.1;burst(e.x,e.y,e.color,5,130)}});}else for(let k=0;k<w.shots;k++){const a=Math.atan2(dy,dx)+(k-(w.shots-1)/2)*w.spread;run.shots.push({x:p.x+Math.cos(a)*15,y:p.y+Math.sin(a)*15,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,r:run.weapon==='SHOTGUN'?5:4,damage:w.damage+(run.bonusDamage||0),life:1.4,homing:c.name==='N'||c.name==='CYN',color:c.color})}}
function skill(){if(!run||run.p.skill>0)return;let p=run.p,c=run.char;p.skill=7;if(c.name==='UZI'){for(let a=0;a<Math.PI*2;a+=Math.PI/6)run.shots.push({x:p.x,y:p.y,vx:Math.cos(a)*500,vy:Math.sin(a)*500,r:7,damage:4,life:1.1,color:c.color})}else if(c.name==='V'||c.name==='TESSA'){run.en.forEach(e=>{if(Math.hypot(e.x-p.x,e.y-p.y)<125)e.hp-=8});p.inv=.7}else if(c.name==='N'){for(let i=0;i<8;i++){let e=run.en[i%run.en.length];if(e)run.shots.push({x:p.x,y:p.y,vx:0,vy:0,r:8,damage:4,life:2,homing:true,color:c.color})}}else if(c.name==='J'){p.inv=1.3;p.cd=0;for(let i=0;i<5;i++)fire()}else if(c.name==='THAD'){for(let a=-.8;a<=.8;a+=.16)run.shots.push({x:p.x,y:p.y,vx:Math.cos(a)*460,vy:Math.sin(a)*460,r:6,damage:4,life:1.1,color:c.color})}else if(c.name==='DOLL'){for(let i=0;i<10;i++){const a=i*Math.PI/5;run.shots.push({x:p.x,y:p.y,vx:Math.cos(a)*410,vy:Math.sin(a)*410,r:5,damage:3,life:1.2,color:c.color})}}else if(c.name==='ALICE'){run.en.forEach(e=>{if(Math.hypot(e.x-p.x,e.y-p.y)<190)e.hp-=16});p.inv=.5}else if(c.name==='KHAN'){p.inv=2.2;p.hp=Math.min(p.max,p.hp+1)}else if(c.name==='LIZZY'){run.en.forEach(e=>{if(Math.hypot(e.x-p.x,e.y-p.y)<175)e.hp-=11});p.inv=.8}else if(c.name==='REBECCA'){for(let a=0;a<Math.PI*2;a+=Math.PI/4)run.shots.push({x:p.x,y:p.y,vx:Math.cos(a)*390,vy:Math.sin(a)*390,r:8,damage:5,life:1.2,color:c.color})}else if(c.name==='NORI'){run.en.forEach(e=>{if(Math.hypot(e.x-p.x,e.y-p.y)<210)e.hp-=18});p.inv=.9}else{run.en.forEach(e=>{if(Math.hypot(e.x-p.x,e.y-p.y)<155)e.hp-=10});p.inv=.8}toast(c.skill+'!')}
function dash(){if(!run||run.p.dash>0)return;let p=run.p;p.dash=.85;p.inv=.28;let dx=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0)+stick.x,dy=(keys.s||keys.ArrowDown?1:0)-(keys.w||keys.ArrowUp?1:0)+stick.y,m=Math.hypot(dx,dy)||1;p.x+=dx/m*70;p.y+=dy/m*70}
function openShop(){if(!run)return;paused=true;$('shopWave').textContent='WAVE '+run.totalWave+' CLEARED';$('shopScrap').textContent='SCRAP '+run.scrap;renderWeaponShop();$('shop').classList.remove('hidden');$('shopContinue').textContent=run.wave>=run.waves?'CONTINUE TO NEXT ROOM':'START NEXT WAVE';}
function buyItem(item,cost){if(!run||run.scrap<cost){toast('NOT ENOUGH SCRAP');return}const p=run.p;if(item==='heal'){if(p.hp>=p.max){toast('HEALTH ALREADY FULL');return}p.hp=Math.min(p.max,p.hp+2)}else if(item==='damage'){run.bonusDamage=(run.bonusDamage||0)+1}else if(item==='rapid'){run.rateBonus=(run.rateBonus||0)+.08}else if(item==='speed'){run.speedBonus=(run.speedBonus||0)+22}else if(item==='armor'){p.max+=1;p.hp+=1}run.scrap-=cost;$('shopScrap').textContent='SCRAP '+run.scrap;$('hp').textContent='♥ '.repeat(Math.max(0,p.hp))+'♡ '.repeat(Math.max(0,p.max-p.hp));$('shopScrap').textContent='SCRAP '+run.scrap;toast('PURCHASED!')}
function closeShop(){if(!run)return;$('shop').classList.add('hidden');paused=false;last=performance.now();if(run.wave>=run.waves){run.door=true;run.room++;run.score+=250;$('roomhint').textContent='ROOM CLEAR — WALK TO EXIT';toast('ROOM CLEAR! +250')}else{run.gap=0;spawnWave()}}
function update(dt){if(!run||paused)return;let r=run,p=r.p,c=r.char;r.clock+=dt;p.cd=Math.max(0,p.cd-dt);p.inv=Math.max(0,p.inv-dt);p.dash=Math.max(0,p.dash-dt);p.skill=Math.max(0,p.skill-dt);let dx=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0)+stick.x,dy=(keys.s||keys.ArrowDown?1:0)-(keys.w||keys.ArrowUp?1:0)+stick.y,m=Math.hypot(dx,dy)||1;if(m>1){dx/=m;dy/=m}p.x=Math.max(18,Math.min(r.w-18,p.x+dx*(c.speed+(r.speedBonus||0))*dt));p.y=Math.max(18,Math.min(r.h-18,p.y+dy*(c.speed+(r.speedBonus||0))*dt));if(firing)fire();
r.shake=Math.max(0,r.shake-dt);r.newEn=[];r.en.forEach(e=>think(e,dt));r.en.push(...r.newEn);
r.shots.forEach(s=>{if(s.homing&&r.en.length){let e=r.en.reduce((a,b)=>!a||Math.hypot(b.x-s.x,b.y-s.y)<Math.hypot(a.x-s.x,a.y-s.y)?b:a,null);if(e){let a=Math.atan2(e.y-s.y,e.x-s.x),v=Math.hypot(s.vx,s.vy)||390;s.vx+=(Math.cos(a)*v-s.vx)*Math.min(1,dt*4);s.vy+=(Math.sin(a)*v-s.vy)*Math.min(1,dt*4)}}s.x+=s.vx*dt;s.y+=s.vy*dt;s.life-=dt;r.en.forEach(e=>{if(s.life>0&&e.warp<=0&&Math.hypot(e.x-s.x,e.y-s.y)<e.r+s.r){e.hp-=s.damage;s.life=0;e.flash=.1;burst(s.x,s.y,s.color,4,100)}})});r.shots=r.shots.filter(s=>s.life>0&&s.x>-20&&s.x<r.w+20&&s.y>-20&&s.y<r.h+20);
r.eb.forEach(b=>{b.x+=b.vx*dt;b.y+=b.vy*dt;if(p.inv<=0&&Math.hypot(p.x-b.x,p.y-b.y)<p.r+b.r){hurt();b.x=-100} });r.eb=r.eb.filter(b=>b.x>-20&&b.x<r.w+20&&b.y>-20&&b.y<r.h+20);
r.en=r.en.filter(e=>{if(e.hp<=0){r.kills++;r.score+=e.boss?500:100;burst(e.x,e.y,e.color,e.boss?70:18,e.boss?300:170);r.shake=Math.max(r.shake,e.boss?.5:.08);r.drops.push({x:e.x,y:e.y,r:7,value:e.boss?8+Math.floor(Math.random()*5):1+Math.floor(Math.random()*2)});return false}return true});
r.drops.forEach(d=>{if(Math.hypot(d.x-p.x,d.y-p.y)<25){r.scrap+=d.value||1;d.x=-100;$('shopScrap').textContent='SCRAP '+r.scrap}});r.drops=r.drops.filter(d=>d.x>=0);
r.fx.forEach(f=>{f.x+=f.vx*dt;f.y+=f.vy*dt;f.life-=dt});r.fx=r.fx.filter(f=>f.life>0);if(p.hp<=0){end(false);return}if(r.en.length===0&&!r.shopShown){r.shopShown=true;openShop()}if(r.door&&Math.hypot(p.x-r.w/2,p.y-18)<35){if(r.room>1&&r.room%5===1){r.floor++;r.room=1;toast('FLOOR '+r.floor)}makeRoom()}$('hp').textContent='♥ '.repeat(Math.max(0,p.hp))+'♡ '.repeat(Math.max(0,p.max-p.hp));$('kills').textContent='KILLS '+r.kills;$('floor').textContent='FLOOR '+r.floor;$('roomhint').textContent=r.door?'EXIT UNLOCKED ↑':'WAVE '+r.wave+'/'+r.waves+' · HOSTILES '+r.en.length}
/* Pixel renderer: everything is drawn on a small buffer, then scaled up with hard edges. */
const PX=6,lo=document.createElement('canvas'),g=lo.getContext('2d');
const SPRITES={ /* 1 = body colour, 2 = white, . = empty */
worker:['.1111.','111111','121121','111111','.1111.','.1..1.'],
sentinel:['..1111..','.111111.','11222211','11222211','11111111','.111111.','.11..11.','.1....1.'],
crawler:['1....1','.1111.','112211','.1111.','1....1'],
doll:['.11.','1221','1111','1..1'],
alice:['11....11','11111111','12111121','11111111','11222211','11111111','111..111','111..111'],
solver:['.......11.......','......1111......','......1111......','.......11.......','.......11.......','.......11.......','.....111111.....','....11....11....','...11......11...','...11......11...','....11....11....','.....111111.....','...11..11..11...','..11....11....11.','.11......11....11','11........11....11'],
boss:['1....11....1','11..1111..11','111111111111','.1122112211.','.1122112211.','111111111111','111122221111','.1111111111.','11.111111.11','1...1..1...1'],
player:['.1111.','111111','121121','111111','111111','.1..1.']};
const q=v=>Math.round(v/PX);
function box(x,y,w,h,col){g.fillStyle=col;g.fillRect(q(x),q(y),Math.max(1,q(w)),Math.max(1,q(h)))}
function sprite(name,x,y,cell,col,white){const custom=customSprites[name];if(custom){const h=custom.length,w=custom[0].length,unit=(name==='player'?36:(name==='boss'?54:27))/PX/Math.max(w,h);const ox=q(x)-w*unit/2,oy=q(y)-h*unit/2;custom.forEach((row,j)=>row.forEach((pixel,i)=>{if(pixel&&pixel!=='#00000000'){g.fillStyle=pixel;g.fillRect(ox+i*unit,oy+j*unit,unit,unit)}}));return}const rows=SPRITES[name],ox=q(x)-Math.floor(rows[0].length*cell/2),oy=q(y)-Math.floor(rows.length*cell/2);rows.forEach((row,j)=>{for(let i=0;i<row.length;i++)if(row[i]!=='.'){g.fillStyle=row[i]==='2'&&!white?'#fff':col;g.fillRect(ox+i*cell,oy+j*cell,cell,cell)}})}
function picture(img,x,y,size){g.drawImage(img,q(x-size/2),q(y-size/2),q(size),q(size))}
function drawEnemy(e){const bob=Math.floor(e.spin*4)%2*PX,name=e.boss?'boss':e.type;
if(e.wind>0)for(let d=24;d<150;d+=16)box(e.x+Math.cos(e.aim)*d,e.y+Math.sin(e.aim)*d,6,6,'#ff2b2b');
if(e.warp>0&&Math.floor(e.warp*16)%2)return;
box(e.x-e.r,e.y+e.r,e.r*2,4,'#222');
if(art[name])picture(art[name],e.x,e.y+bob,e.boss?60:e.r*2.25);else sprite(name,e.x,e.y+bob,.75,e.flash>0?'#fff':e.color,e.flash>0);
if(e.hp<e.max||e.boss){box(e.x-e.r,e.y-e.r-12,e.r*2,4,'#400');box(e.x-e.r,e.y-e.r-12,e.r*2*Math.max(0,e.hp/e.max),4,'#f00')}}
function draw(){if(!run)return;const r=run,p=r.p,w=r.w,h=r.h,lw=Math.ceil(w/PX),lh=Math.ceil(h/PX);if(lo.width!==lw||lo.height!==lh){lo.width=lw;lo.height=lh}
g.imageSmoothingEnabled=false;g.setTransform(1,0,0,1,0,0);g.fillStyle='#000';g.fillRect(0,0,lw,lh);if(r.shake>0)g.translate(Math.round((Math.random()-.5)*r.shake*8),Math.round((Math.random()-.5)*r.shake*8));
for(let x=0;x<w;x+=48)for(let y=0;y<h;y+=48){const n=(x/48*7+y/48*13+r.room*31)%11;if((x/48+y/48)%2===0)box(x,y,48,48,'#0d0b1c');if(n===4){box(x+12,y+16,8,4,'#2a2448');box(x+20,y+20,4,12,'#2a2448')}if(n===9){box(x+16,y+24,16,8,'#2a2448');box(x+20,y+16,8,8,'#2a2448')}}
const wall='#5b2a86';box(0,0,w,12,wall);box(0,h-12,w,12,wall);box(0,0,12,h,wall);box(w-12,0,12,h,wall);for(let x=0;x<w;x+=32){box(x,4,4,8,'#000');box(x+16,h-12,4,8,'#000')}
if(r.door){box(w/2-28,0,56,16,Math.floor(r.clock*4)%2?'#0f0':'#0a0');g.fillStyle='#fff';g.font='bold 8px monospace';g.textAlign='center';g.fillText('EXIT',q(w/2),q(16)+8)}
r.drops.forEach(d=>{box(d.x-4,d.y-4,8,8,'#fc0');box(d.x-2,d.y-2,4,4,'#fff')});
r.en.forEach(drawEnemy);
r.shots.forEach(s=>{box(s.x-s.r,s.y-s.r,s.r*2,s.r*2,s.color||'#0ff');box(s.x-s.vx*.025-2,s.y-s.vy*.025-2,4,4,s.color||'#0ff')});
r.eb.forEach(b=>{box(b.x-b.r,b.y-b.r,b.r*2,b.r*2,'#f22');box(b.x-2,b.y-2,4,4,'#fff')});
r.fx.forEach(f=>{if(f.slash!==undefined){for(let a=-1.2;a<=1.2;a+=.2)box(f.x+Math.cos(f.slash+a)*f.size-4,f.y+Math.sin(f.slash+a)*f.size-4,8,8,f.color)}else box(f.x,f.y,f.size+2,f.size+2,f.color)});
if(!(p.inv>0&&Math.floor(r.clock*14)%2)){const name=r.char.name.toLowerCase();if(art[name])picture(art[name],p.x,p.y,36);else sprite('player',p.x,p.y,.75,r.char.color);const a=Math.atan2(aim.y,aim.x);box(p.x+Math.cos(a)*22-2,p.y+Math.sin(a)*22-2,8,8,'#fff')}
ctx.imageSmoothingEnabled=false;ctx.drawImage(lo,0,0,lw*PX,lh*PX);ctx.fillStyle='rgba(0,0,0,.22)';for(let y=0;y<h;y+=4)ctx.fillRect(0,y,w,1)}
function loop(t){if(!run)return;let dt=Math.min(.035,(t-last)/1000);last=t;update(dt);draw();if(run)raf=requestAnimationFrame(loop)}
function end(won){if(!run)return;let r=run;save.best=Math.max(save.best,r.score);save.scrap+=r.scrap;save.kills+=r.kills;save.highWave=Math.max(save.highWave,r.totalWave||0);save.rooms=Math.max(save.rooms,r.room||1);
const unlock=(key,label)=>{if(!save.achievements.includes(key)){save.achievements.push(key);toast('ACHIEVEMENT: '+label)}};
if(save.kills>=50){save.chars.push('TESSA');unlock('tessa','VETERAN — TESSA UNLOCKED')}
if(save.highWave>=10){save.chars.push('CYN');unlock('cyn','SURVIVOR — CYN UNLOCKED')}
if(save.kills>=100){save.chars.push('THAD');unlock('thad','SCRAP HERO — THAD UNLOCKED')}
if(save.highWave>=6){save.chars.push('DOLL');unlock('doll','PSI SURVIVOR — DOLL UNLOCKED')}
if(save.highWave>=15){save.chars.push('ALICE');unlock('alice','WASTELAND — ALICE UNLOCKED')}
if(save.highWave>=20){save.chars.push('KHAN');unlock('khan','DOOR DEFENDER — KHAN UNLOCKED')}
if(save.highWave>=8){save.chars.push('LIZZY');unlock('lizzy','POPULARITY — LIZZY UNLOCKED')}
if(save.highWave>=12){save.chars.push('REBECCA');unlock('rebecca','MAYHEM — REBECCA UNLOCKED')}
if(save.highWave>=25){save.chars.push('NORI');unlock('nori','SOLVER LEGACY — NORI UNLOCKED')}
[['SMG',3],['BURST',5],['SHOTGUN',8],['PLASMA',12]].forEach(([name,wave])=>{if(save.highWave>=wave&&!save.weapons.includes(name)){save.weapons.push(name);unlock(name.toLowerCase(),name+' UNLOCKED')}});
save.chars=[...new Set(save.chars)];localStorage.setItem('gunfall-save',JSON.stringify(save));roster();refreshArmory();localStorage.setItem('gunfall-save',JSON.stringify(save));$('best').textContent='BEST '+save.best;$('scrap').textContent='SCRAP '+save.scrap;$('resultTitle').textContent=won?'FLOOR CLEARED':'DRONE DESTROYED';$('resultText').textContent='Score '+r.score+' · Kills '+r.kills+' · Scrap collected '+r.scrap+' · Reached floor '+r.floor+' · Wave '+r.totalWave;run=null;$('game').classList.add('hidden');$('result').classList.remove('hidden')}

const spriteNames=[...chars.map(c=>c.name.toLowerCase()),...Object.keys(TYPES),'boss'];
let customSprites=JSON.parse(localStorage.getItem('gunfall-sprites')||'{}'),editGrid=[],editTool='pen',editSize=16,painting=false;
const pc=$('pixelCanvas'),pg=pc.getContext('2d');
function defaultGrid(name,size){
 const character=chars.find(c=>c.name.toLowerCase()===name);
 const a=Array.from({length:16},()=>Array(16).fill(''));
 const rect=(x,y,w,h,c)=>{for(let yy=Math.max(0,y);yy<Math.min(16,y+h);yy++)for(let xx=Math.max(0,x);xx<Math.min(16,x+w);xx++)a[yy][xx]=c};
 const pixel=(x,y,c)=>{if(x>=0&&x<16&&y>=0&&y<16)a[y][x]=c};
 if(!character){
  const rows=SPRITES[name]||SPRITES.player;
  rows.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=='.')a[Math.floor(y*16/rows.length)][Math.floor(x*16/row.length)]=v==='2'?'#ffffff':'#b66cff'}));
 }else{
  const C=character.color, dark='#111827',metal='#aebdca',white='#f4f7fb';
  const palettes={
   UZI:{hair:'#7136a8',accent:'#d8a5ff',eye:'#d58aff'},
   V:{hair:'#f2d34f',accent:'#ffec91',eye:'#ffdf58'},
   N:{hair:'#dce7ee',accent:'#ffffff',eye:'#ffe36b'},
   J:{hair:'#17212c',accent:'#ec4b68',eye:'#ff6684'},
   TESSA:{hair:'#e5e9ef',accent:'#8eeaff',eye:'#8eeaff'},
   CYN:{hair:'#17131f',accent:'#ffcf55',eye:'#ffcf55'},
   THAD:{hair:'#c9d5df',accent:'#75e0ba',eye:'#7ce7c5'},
   DOLL:{hair:'#5c203d',accent:'#f15b83',eye:'#ff5d83'},
   ALICE:{hair:'#8b5e34',accent:'#d6a66d',eye:'#e7b779'},
   KHAN:{hair:'#657b9d',accent:'#8bb8ff',eye:'#8bb8ff'},
   LIZZY:{hair:'#f2a6ca',accent:'#ff8bcf',eye:'#ff8bcf'},
   REBECCA:{hair:'#d66b3f',accent:'#ff9b62',eye:'#ffbd82'},
   NORI:{hair:'#30264e',accent:'#b89aff',eye:'#c5a8ff'}
  };
  const p=palettes[character.name]||{hair:C,accent:C,eye:C};
  // Distinct silhouette: wings, arms, torso, legs, then a framed face.
  if(['UZI','V','N','J','CYN'].includes(character.name)){
   rect(0,5,3,5,dark);rect(1,4,2,7,metal);rect(13,4,2,7,dark);rect(13,5,2,5,metal);
   if(character.name==='V'||character.name==='N'){rect(0,2,2,4,p.accent);rect(14,2,2,4,p.accent);pixel(0,1,white);pixel(15,1,white)}
   if(character.name==='CYN'){pixel(0,3,p.accent);pixel(15,3,p.accent);pixel(1,2,p.accent);pixel(14,2,p.accent)}
  }else{rect(1,7,3,3,dark);rect(12,7,3,3,dark);rect(2,8,2,2,metal);rect(12,8,2,2,metal)}
  rect(5,10,2,4,dark);rect(9,10,2,4,dark);rect(5,11,1,2,metal);rect(10,11,1,2,metal);
  rect(4,8,8,5,dark);rect(5,9,6,3,C);rect(6,12,4,1,p.accent);rect(7,9,2,2,p.accent);
  // Face plate and bright eyes.
  rect(3,3,10,6,dark);rect(4,4,8,4,metal);rect(5,5,6,2,white);
  rect(5,5,2,2,p.eye);rect(9,5,2,2,p.eye);pixel(6,5,white);pixel(10,5,white);
  // Character-specific hair, headgear and signature details.
  if(character.name==='UZI'){rect(2,1,12,3,p.hair);rect(2,3,2,5,p.hair);rect(12,3,2,4,p.hair);rect(3,0,8,2,dark);rect(4,1,7,1,p.accent);pixel(13,6,dark)}
  if(character.name==='V'){rect(3,0,10,3,p.hair);rect(2,2,2,5,p.hair);rect(12,2,2,5,p.hair);rect(4,0,8,1,p.accent);rect(12,6,2,3,p.accent)}
  if(character.name==='N'){rect(3,0,10,3,p.hair);rect(2,2,2,4,p.hair);rect(12,2,2,4,p.hair);rect(5,0,6,1,p.accent);pixel(13,5,p.accent)}
  if(character.name==='J'){rect(3,0,10,3,dark);rect(4,1,8,1,p.accent);rect(12,2,3,7,p.hair);rect(13,7,2,2,dark);pixel(4,3,p.accent)}
  if(character.name==='TESSA'){rect(2,1,12,3,p.hair);rect(3,0,10,2,white);rect(2,4,2,4,metal);rect(12,4,2,4,metal);rect(6,1,4,1,p.accent)}
  if(character.name==='CYN'){rect(3,0,10,3,dark);rect(4,1,8,2,p.accent);rect(2,3,2,5,dark);rect(12,3,2,5,dark);pixel(7,0,white);pixel(8,0,white)}
  if(character.name==='THAD'){rect(4,1,8,2,p.hair);rect(3,3,2,3,dark);rect(11,3,2,3,dark);rect(6,1,4,1,p.accent)}
  if(character.name==='DOLL'){rect(3,0,10,3,p.hair);rect(2,2,2,5,p.hair);rect(12,2,2,5,p.hair);rect(5,5,2,2,p.accent);rect(9,5,2,2,p.accent)}
  if(character.name==='ALICE'){rect(2,1,12,2,p.hair);rect(4,0,8,2,p.accent);rect(3,3,2,4,p.hair);rect(11,3,2,4,p.hair);pixel(7,1,dark)}
  if(character.name==='KHAN'){rect(3,1,10,3,p.hair);rect(2,3,2,4,p.hair);rect(12,3,2,4,p.hair);rect(5,2,6,1,p.accent)}
  if(character.name==='LIZZY'){rect(3,0,10,3,p.hair);rect(2,2,2,5,p.hair);rect(12,2,2,5,p.hair);rect(5,1,6,1,white);pixel(3,2,p.accent)}
  if(character.name==='REBECCA'){rect(3,0,10,3,p.hair);rect(2,2,2,5,p.hair);rect(12,2,2,5,p.hair);rect(4,1,2,2,p.accent);pixel(11,1,white)}
  if(character.name==='NORI'){rect(3,0,10,3,p.hair);rect(2,2,2,5,p.hair);rect(12,2,2,5,p.hair);rect(6,0,4,2,p.accent);pixel(7,1,white)}
 }
 return Array.from({length:size},(_,y)=>Array.from({length:size},(_,x)=>a[Math.floor(y*16/size)][Math.floor(x*16/size)]));
}
function loadGrid(){const name=$('spriteTarget').value;editGrid=(customSprites[name]||defaultGrid(name,editSize)).map(r=>r.slice());drawEditor()}
function drawEditor(){const s=pc.width/editSize;pg.clearRect(0,0,pc.width,pc.height);for(let y=0;y<editSize;y++)for(let x=0;x<editSize;x++){pg.fillStyle=editGrid[y][x]||((x+y)%2?'#252b35':'#1b2029');pg.fillRect(x*s,y*s,s,s);pg.strokeStyle='#343e4b';pg.lineWidth=1;pg.strokeRect(x*s,y*s,s,s)}}
function paintAt(e){const b=pc.getBoundingClientRect(),x=Math.floor((e.clientX-b.left)/b.width*editSize),y=Math.floor((e.clientY-b.top)/b.height*editSize);if(x<0||y<0||x>=editSize||y>=editSize)return;const color=$('pixelColor').value;if(editTool==='pick'){if(editGrid[y][x])$('pixelColor').value=editGrid[y][x];return}if(editTool==='fill'){const old=editGrid[y][x];if(old===color)return;const stack=[[x,y]],seen=new Set();while(stack.length){const [a,b]=stack.pop(),key=a+','+b;if(a<0||b<0||a>=editSize||b>=editSize||seen.has(key)||editGrid[b][a]!==old)continue;seen.add(key);editGrid[b][a]=color;stack.push([a+1,b],[a-1,b],[a,b+1],[a,b-1])}}else editGrid[y][x]=editTool==='erase'?'':color;drawEditor()}
const paletteColors=['#000000','#242424','#555555','#888888','#bbbbbb','#ffffff','#7f1d1d','#dc2626','#f87171','#fca5a5','#7c2d12','#ea580c','#fb923c','#fdba74','#854d0e','#ca8a04','#facc15','#fde68a','#365314','#65a30d','#84cc16','#bef264','#14532d','#16a34a','#4ade80','#bbf7d0','#064e3b','#0f766e','#2dd4bf','#99f6e4','#164e63','#0891b2','#22d3ee','#a5f3fc','#1e3a8a','#2563eb','#60a5fa','#bfdbfe','#312e81','#6366f1','#a5b4fc','#ddd6fe','#581c87','#9333ea','#c084fc','#e9d5ff','#831843','#db2777','#f472b6','#fbcfe8','#4c1d95','#a21caf','#e879f9','#f5d0fe','#78350f','#a16207','#d6d3d1','#fef3c7'];
function buildPalette(){const root=$('colorPalette');root.innerHTML=paletteColors.map((color,i)=>'<button type="button" class="palette-swatch" data-color="'+color+'" title="'+color+'" aria-label="Choose '+color+'" style="--swatch:'+color+'"></button>').join('');root.querySelectorAll('.palette-swatch').forEach(b=>b.onclick=()=>{$('pixelColor').value=b.dataset.color;root.querySelectorAll('.palette-swatch').forEach(x=>x.classList.toggle('chosen',x===b))});}
buildPalette();
$('pixelColor').addEventListener('input',()=>{$('colorPalette').querySelectorAll('.palette-swatch').forEach(b=>b.classList.toggle('chosen',b.dataset.color.toLowerCase()===$('pixelColor').value.toLowerCase()))});
$('spriteTarget').innerHTML=spriteNames.map(n=>'<option value="'+n+'">'+n.toUpperCase()+'</option>').join('');
$('spriteTarget').onchange=loadGrid;$('pixelSize').onchange=e=>{editSize=+e.target.value;loadGrid()};
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>{editTool=b.dataset.tool;document.querySelectorAll('[data-tool]').forEach(x=>x.classList.toggle('active',x===b))});
pc.onpointerdown=e=>{painting=true;pc.setPointerCapture(e.pointerId);paintAt(e)};pc.onpointermove=e=>{if(painting&&editTool!=='fill'&&editTool!=='pick')paintAt(e)};pc.onpointerup=pc.onpointercancel=()=>painting=false;
$('clearSprite').onclick=()=>{editGrid=Array.from({length:editSize},()=>Array(editSize).fill(''));drawEditor()};
$('resetSprite').onclick=()=>{delete customSprites[$('spriteTarget').value];loadGrid();toast('DEFAULT SPRITE RESTORED')};
$('saveSprite').onclick=()=>{customSprites[$('spriteTarget').value]=editGrid.map(r=>r.slice());localStorage.setItem('gunfall-sprites',JSON.stringify(customSprites));toast('SPRITE SAVED!')};
$('openEditor').onclick=()=>{$('menu').classList.add('hidden');$('editor').classList.remove('hidden');loadGrid()};
$('editorBack').onclick=()=>{$('editor').classList.add('hidden');$('menu').classList.remove('hidden')};

$('shopContinue').onclick=closeShop;document.querySelectorAll('[data-buy]').forEach(b=>b.onclick=()=>buyItem(b.dataset.buy,+b.dataset.cost));$('start').onclick=start;if($('weaponSelect')){$('weaponSelect').onchange=e=>{if(save.weapons.includes(e.target.value))selectedWeapon=e.target.value;refreshArmory()};refreshArmory();}if($('difficultySelect')){$('difficultySelect').value=selectedDifficulty;$('difficultySelect').onchange=e=>{selectedDifficulty=e.target.value;}}$('again').onclick=start;$('home').onclick=()=>{$('result').classList.add('hidden');$('menu').classList.remove('hidden')};$('how').onclick=()=>toast('Move: WASD / joystick · Aim: mouse · Fire: click / FIRE · Dash: SHIFT · Skill: E');$('resume').onclick=()=>{$('pause').classList.add('hidden');paused=false;last=performance.now()};$('quit').onclick=()=>{if(run){run=null;$('pause').classList.add('hidden');$('game').classList.add('hidden');$('menu').classList.remove('hidden')}};window.addEventListener('keydown',e=>{keys[e.key]=true;if(e.key===' '){e.preventDefault();fire()}if(e.key.toLowerCase()==='e')skill();if(e.key==='Shift')dash();if(e.key==='Escape'&&run){paused=!paused;$('pause').classList.toggle('hidden',!paused)}});window.addEventListener('keyup',e=>keys[e.key]=false);
canvas.addEventListener('pointermove',e=>{let r=canvas.getBoundingClientRect();if(run){aim.x=e.clientX-r.left-run.p.x;aim.y=e.clientY-r.top-run.p.y}});canvas.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'){firing=true;fire()}});window.addEventListener('pointerup',()=>firing=false);
$('fireBtn').onpointerdown=e=>{e.preventDefault();firing=true;fire()};$('fireBtn').onpointerup=()=>firing=false;$('fireBtn').onpointercancel=()=>firing=false;$('dashBtn').onclick=dash;$('specialBtn').onclick=skill;
let stickEl=$('stick'),nub=$('nub');function moveStick(e){let b=stickEl.getBoundingClientRect(),x=e.clientX-(b.left+b.width/2),y=e.clientY-(b.top+b.height/2),m=Math.min(1,Math.hypot(x,y)/42),a=Math.atan2(y,x);stick.x=Math.cos(a)*m;stick.y=Math.sin(a)*m;nub.style.transform='translate('+stick.x*34+'px,'+stick.y*34+'px)'}stickEl.onpointerdown=e=>{stickEl.setPointerCapture(e.pointerId);moveStick(e)};stickEl.onpointermove=e=>{if(e.buttons)moveStick(e)};stickEl.onpointerup=stickEl.onpointercancel=()=>{stick.x=stick.y=0;nub.style.transform=''};
})();