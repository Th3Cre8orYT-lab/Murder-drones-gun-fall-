(()=>{'use strict';
const $=id=>document.getElementById(id),canvas=$('view'),ctx=canvas.getContext('2d');
const map=[
"111111111111111111111111",
"100000000000100000000001",
"102000000000100000000001",
"100001110000100011100001",
"100001000000000010000001",
"100001000000000010000001",
"100001000111100010000001",
"100000000100000000000001",
"111100000100000000111101",
"100000000000000000000001",
"100000111000011100000001",
"100000100000000100000001",
"100000100000000100000001",
"100000100000000100000001",
"100000000000000000000001",
"100011100000000011100001",
"100000000000000000000001",
"100000000000000000000001",
"111111111111111111111111"
];
const W=map[0].length,H=map.length,FOV=Math.PI/2.8;
let game=null,raf=0,last=0,keys={},stick={x:0,y:0},lookTouch=null,runHeld=false;
function resize(){const r=canvas.getBoundingClientRect(),d=Math.min(1.5,devicePixelRatio||1);canvas.width=Math.max(320,Math.floor(r.width*d));canvas.height=Math.max(240,Math.floor(r.height*d))}
window.addEventListener('resize',resize);
function wall(x,y){const ix=Math.floor(x),iy=Math.floor(y);return iy<0||iy>=H||ix<0||ix>=W||map[iy][ix]==='1'}
function fresh(){game={x:2.5,y:2.5,a:0,hp:100,battery:100,stamina:100,cells:0,items:[{x:10.5,y:2.5,got:false},{x:20.5,y:10.5,got:false},{x:3.5,y:16.5,got:false}],enemy:{x:19.5,y:16.5,alert:0,phase:0},time:0,light:true,dead:false,escaped:false,hidden:false,msg:'Find the power cells. Keep your light off if it gets close.',msgTime:5,noise:0,doorUnlocked:false};$('cells').textContent='0 / 3';$('battery').textContent='100%';$('stamina').textContent='100%';$('objective').textContent='FIND 3 POWER CELLS';$('message').textContent=game.msg}
function showMessage(t){if(!game)return;game.msg=t;game.msgTime=2.5;$('message').textContent=t}
function start(){cancelAnimationFrame(raf);$('menu').classList.add('hidden');$('result').classList.add('hidden');$('pause').classList.add('hidden');$('game').classList.remove('hidden');resize();fresh();last=performance.now();raf=requestAnimationFrame(loop);if(innerWidth>700&&canvas.requestPointerLock)canvas.requestPointerLock()}
function finish(win){if(!game)return;game=null;cancelAnimationFrame(raf);if(document.pointerLockElement)document.exitPointerLock();$('game').classList.add('hidden');$('result').classList.remove('hidden');$('resultTitle').textContent=win?'YOU ESCAPED':'SIGNAL TERMINATED';$('resultText').textContent=win?'You restored the door and escaped the outpost. For now.':'The drone found you in the dark.'}
function interact(){if(!game)return;const g=game;let target=null,dist=99;for(const item of g.items)if(!item.got){const d=Math.hypot(item.x-g.x,item.y-g.y);if(d<dist){dist=d;target=item}}if(target&&dist<1.5){target.got=true;g.cells++;$('cells').textContent=g.cells+' / 3';showMessage('POWER CELL RECOVERED');if(g.cells===3){g.doorUnlocked=true;$('objective').textContent='REACH THE EXIT — SOUTHWEST';showMessage('SECURITY DOOR POWERED. GET OUT!')}return}if(g.x<2.5&&g.y>15.5&&g.cells===3){finish(true);return}if(dist<2.5)showMessage('A power cell is nearby.');else showMessage('Nothing to use here.')}
function toggleLight(){if(!game)return;game.light=!game.light;showMessage(game.light?'FLASHLIGHT ON':'FLASHLIGHT OFF')}
function move(dt){const g=game;if(!g)return;g.time+=dt;let f=(keys.w||keys.ArrowUp?1:0)-(keys.s||keys.ArrowDown?1:0)-stick.y,side=(keys.d||keys.ArrowRight?1:0)-(keys.a||keys.ArrowLeft?1:0)+stick.x;let mag=Math.hypot(f,side);if(mag>1){f/=mag;side/=mag}const sprint=(keys.Shift||runHeld)&&g.stamina>0&&mag>.1,speed=sprint?3.35:2.05;if(sprint)g.stamina=Math.max(0,g.stamina-30*dt);else g.stamina=Math.min(100,g.stamina+19*dt);let dx=(Math.cos(g.a)*f+Math.cos(g.a+Math.PI/2)*side)*speed*dt,dy=(Math.sin(g.a)*f+Math.sin(g.a+Math.PI/2)*side)*speed*dt;if(!wall(g.x+dx,g.y))g.x+=dx;if(!wall(g.x,g.y+dy))g.y+=dy;if(mag>.1)g.noise=Math.min(1,g.noise+dt*(sprint?1.2:.18));else g.noise=Math.max(0,g.noise-dt*.5);
if(g.light){g.battery=Math.max(0,g.battery-1.7*dt);if(g.battery===0){g.light=false;showMessage('FLASHLIGHT BATTERY EMPTY')}}else g.battery=Math.min(100,g.battery+.12*dt);
const e=g.enemy,dist=Math.hypot(e.x-g.x,e.y-g.y),angle=Math.atan2(g.y-e.y,g.x-e.x);let diff=Math.atan2(angle-e.phase,Math.PI*2);e.phase=angle;e.alert=Math.max(0,e.alert-dt*.08);if(dist<8&&g.light)e.alert=Math.max(e.alert,1);if(dist<5&&g.noise>.3)e.alert=Math.max(e.alert,.8);if(e.alert>.12){const vx=Math.cos(angle)*1.25*dt,vy=Math.sin(angle)*1.25*dt;if(!wall(e.x+vx,e.y))e.x+=vx;if(!wall(e.x,e.y+vy))e.y+=vy;if(dist<.58){g.hp-=42*dt;if(g.hp<=0){finish(false);return}}}else{const px=18.5+Math.sin(g.time*.25)*2,py=16.5+Math.cos(g.time*.2)*1.2;const a=Math.atan2(py-e.y,px-e.x);let vx=Math.cos(a)*.38*dt,vy=Math.sin(a)*.38*dt;if(!wall(e.x+vx,e.y))e.x+=vx;if(!wall(e.x,e.y+vy))e.y+=vy}
if(g.msgTime>0){g.msgTime-=dt;if(g.msgTime<=0)$('message').textContent=''}
$('battery').textContent=Math.ceil(g.battery)+'%';$('stamina').textContent=Math.ceil(g.stamina)+'%';$('objective').textContent=g.cells===3?'REACH THE EXIT — SOUTHWEST':'FIND POWER CELLS '+g.cells+'/3';
if(g.cells===3&&g.x<2.3&&g.y>15.5){finish(true)}
}
function cast(angle){let d=0,step=.025,hit=0,side=0;while(d<24){d+=step;let x=game.x+Math.cos(angle)*d,y=game.y+Math.sin(angle)*d;if(wall(x,y)){hit=1;let fx=x-Math.floor(x),fy=y-Math.floor(y);side=Math.min(fx,1-fx)<Math.min(fy,1-fy)?0:1;break}}return {d,side,hit}}
function render(){if(!game)return;const g=game,w=canvas.width,h=canvas.height,half=h/2;ctx.fillStyle='#090d13';ctx.fillRect(0,0,w,half);ctx.fillStyle='#15171a';ctx.fillRect(0,half,w,half);const rays=Math.min(420,Math.floor(w/2)),strip=w/rays,depth=[];for(let i=0;i<rays;i++){const a=g.a+(i/rays-.5)*FOV,hit=cast(a),correct=hit.d*Math.cos(a-g.a);depth[i]=correct;let wh=Math.min(h*2,h/(Math.max(.05,correct)*.82)),top=half-wh/2;let shade=Math.max(8,Math.floor(90/(1+correct*.17)))-(hit.side?15:0);if(g.light&&Math.abs(i/rays-.5)<.25)shade+=Math.max(0,42-correct*5);const c=Math.max(4,Math.min(135,shade));ctx.fillStyle='rgb('+Math.floor(c*.65)+','+Math.floor(c*.78)+','+Math.floor(c*.86)+')';ctx.fillRect(i*strip,top,strip+1,wh);if(wh>18){ctx.fillStyle='rgba(0,0,0,.22)';for(let y=top+18;y<top+wh;y+=28)ctx.fillRect(i*strip,y,strip+1,1)}} 
const sprites=[...g.items.filter(i=>!i.got).map(i=>({x:i.x,y:i.y,type:'cell'})),{x:g.enemy.x,y:g.enemy.y,type:'enemy'}];sprites.map(s=>({...s,d:Math.hypot(s.x-g.x,s.y-g.y),a:Math.atan2(s.y-g.y,s.x-g.x)})).sort((a,b)=>b.d-a.d).forEach(s=>{let rel=Math.atan2(Math.sin(s.a-g.a),Math.cos(s.a-g.a));if(Math.abs(rel)>FOV*.62||s.d<.2)return;let sx=(.5+rel/FOV)*w,idx=Math.max(0,Math.min(rays-1,Math.floor(sx/strip)));if(s.d>depth[idx]+.3)return;let size=Math.min(h*1.4,h/(s.d*.72)),y=half-size*.52;if(s.type==='cell'){ctx.fillStyle='#9ee6ee';ctx.shadowColor='#a8faff';ctx.shadowBlur=18;ctx.fillRect(sx-size*.12,y+size*.3,size*.24,size*.24);ctx.shadowBlur=0;ctx.fillStyle='#eaffff';ctx.fillRect(sx-size*.05,y+size*.34,size*.1,size*.1)}else{ctx.fillStyle='#07090d';ctx.shadowColor='#9c1e2d';ctx.shadowBlur=25;ctx.fillRect(sx-size*.22,y+size*.13,size*.44,size*.72);ctx.shadowBlur=0;ctx.fillStyle='#b72d3e';ctx.fillRect(sx-size*.17,y+size*.23,size*.34,size*.09);ctx.fillStyle='#ff9ba3';ctx.fillRect(sx-size*.13,y+size*.25,size*.07,size*.035);ctx.fillRect(sx+size*.06,y+size*.25,size*.07,size*.035);ctx.fillStyle='#161a20';ctx.fillRect(sx-size*.28,y+size*.75,size*.56,size*.12)}});
if(g.light){const grad=ctx.createRadialGradient(w/2,h*.55,10,w/2,h*.55,w*.46);grad.addColorStop(0,'rgba(0,0,0,0)');grad.addColorStop(.55,'rgba(0,0,0,.12)');grad.addColorStop(1,'rgba(0,0,0,.9)');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h)}else{ctx.fillStyle='rgba(0,0,0,.88)';ctx.fillRect(0,0,w,h)}
ctx.fillStyle='rgba(0,0,0,.5)';ctx.fillRect(0,0,w,6);ctx.fillRect(0,h-6,w,6)}
function loop(t){if(!game)return;const dt=Math.min(.04,(t-last)/1000||0);last=t;move(dt);render();raf=requestAnimationFrame(loop)}
$('start').onclick=start;$('again').onclick=start;$('home').onclick=()=>{$('result').classList.add('hidden');$('menu').classList.remove('hidden')};$('interact').onclick=interact;$('light').onclick=toggleLight;$('sprint').onpointerdown=()=>runHeld=true;$('sprint').onpointerup=$('sprint').onpointercancel=()=>runHeld=false;$('pauseBtn').onclick=()=>{$('pause').classList.remove('hidden');cancelAnimationFrame(raf);if(document.pointerLockElement)document.exitPointerLock()};$('resume').onclick=()=>{$('pause').classList.add('hidden');last=performance.now();raf=requestAnimationFrame(loop)};$('quit').onclick=()=>{game=null;$('pause').classList.add('hidden');$('game').classList.add('hidden');$('menu').classList.remove('hidden')};
window.addEventListener('keydown',e=>{keys[e.key]=true;if(e.key.toLowerCase()==='e'||e.key===' ')interact();if(e.key.toLowerCase()==='f')toggleLight();if(e.key==='Escape'&&game){$('pause').classList.remove('hidden');cancelAnimationFrame(raf)}});window.addEventListener('keyup',e=>keys[e.key]=false);
canvas.addEventListener('click',()=>{if(innerWidth>700&&canvas.requestPointerLock)canvas.requestPointerLock()});document.addEventListener('mousemove',e=>{if(game&&document.pointerLockElement===canvas)game.a+=e.movementX*.0025});
canvas.addEventListener('touchstart',e=>{if(innerWidth<=700&&e.touches.length){lookTouch={x:e.touches[0].clientX,y:e.touches[0].clientY}}},{passive:true});canvas.addEventListener('touchmove',e=>{if(game&&lookTouch&&e.touches.length){let t=e.touches[0],dx=t.clientX-lookTouch.x;game.a+=dx*.008;lookTouch={x:t.clientX,y:t.clientY}}},{passive:true});canvas.addEventListener('touchend',()=>lookTouch=null);
const pad=$('movePad'),nub=$('moveNub');function padMove(e){const r=pad.getBoundingClientRect(),x=e.clientX-(r.left+r.width/2),y=e.clientY-(r.top+r.height/2),m=Math.min(1,Math.hypot(x,y)/40),a=Math.atan2(y,x);stick.x=Math.cos(a)*m;stick.y=Math.sin(a)*m;nub.style.transform='translate('+stick.x*30+'px,'+stick.y*30+'px)'}pad.onpointerdown=e=>{pad.setPointerCapture(e.pointerId);padMove(e)};pad.onpointermove=e=>{if(e.buttons)padMove(e)};pad.onpointerup=pad.onpointercancel=()=>{stick.x=stick.y=0;nub.style.transform=''};
})();