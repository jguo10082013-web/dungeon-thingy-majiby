const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const arena = document.querySelector('.arena-wrap');
const ui = {
  healthText: document.getElementById('healthText'), healthBar: document.getElementById('healthBar'),
  wave: document.getElementById('wave'), remaining: document.getElementById('remaining'),
  points: document.getElementById('points'), overlay: document.getElementById('overlay'),
  start: document.getElementById('startButton'), banner: document.getElementById('waveBanner'),
  message: document.getElementById('shopMessage'), pause: document.getElementById('pauseButton'),
  arenaPause: document.getElementById('arenaPause'), codeInput: document.getElementById('codeInput'), codeStatus: document.getElementById('codeStatus')
};

const abilityBar = document.createElement('div');
abilityBar.className = 'ability-bar';
abilityBar.innerHTML = '<div class="ability-chip" data-a="blue"><b>Q</b>Lapse Blue</div><div class="ability-chip" data-a="red"><b>E</b>Reversal Red</div><div class="ability-chip" data-a="purple"><b>R</b>Hollow Purple</div><div class="ability-chip" data-a="void"><b>F</b>Infinite Void</div><div class="ability-chip" data-a="nuke"><b>G</b>Hollow Purple Nuke</div>';
arena.appendChild(abilityBar);
const voidText = document.createElement('div');
voidText.className = 'void-text';
voidText.textContent = 'Infinite Void';
arena.appendChild(voidText);

const weapons = {
  pistol: { slot:1, name:'Bone Pistol', cost:0, cooldown:330, damage:25, speed:680, pellets:1, spread:0 },
  repeater: { slot:2, name:'Silver Repeater', cost:25, cooldown:105, damage:5, speed:850, pellets:1, spread:0 },
  scatter: { slot:3, name:'Grave Scattergun', cost:70, cooldown:500, damage:10, speed:650, pellets:5, spread:.3 },
  bomb: { slot:4, name:'Bone Bomb', cost:140, cooldown:900, damage:75, speed:390, pellets:1, spread:0, explosive:true },
  gojo: { slot:5, name:'Gojo Mode', cost:500 },
  awakening: { slot:6, name:'Awakening Mode', cost:1000 }
};
const slotWeapons = ['pistol','repeater','scatter','bomb','gojo','awakening'];
const cooldownLengths = { blue:5, red:7, purple:15, void:30 };

let state, player, enemies, bullets, particles, effects, keys, mouse, lastTime, nextWaveTimer, cheatsUnlocked=false;

function resetGame() {
  state = { running:false, paused:false, wave:1, points:0, weapon:'pistol', owned:new Set(['pistol']), lastShot:0, shake:0, bossSpawned:false, voidUntil:0, cheats:cheatsUnlocked, playerHealTimer:3, cooldowns:{blue:0,red:0,purple:0,void:0,nuke:0}, windup:null };
  player = { x:canvas.width/2, y:canvas.height/2, r:15, health:100, maxHealth:100, speed:250, invuln:0 };
  enemies=[]; bullets=[]; particles=[]; effects=[]; keys={}; mouse={x:canvas.width/2,y:canvas.height/2,down:false};
  clearTimeout(nextWaveTimer); ui.pause.textContent=ui.arenaPause.textContent='Pause'; abilityBar.style.display='none';
  updateHUD(); updateShop(); drawFrame();
}

function startGame() {
  resetGame(); state.running=true; ui.overlay.classList.remove('visible'); spawnWave(); lastTime=performance.now();
}

function enemyCountForWave(wave) { return wave===30 ? 50 : wave+4; }
function spawnWave() {
  if(!state.running)return;
  for(let i=0;i<enemyCountForWave(state.wave);i++) spawnEnemy(false);
  showBanner(`WAVE ${state.wave}`); updateHUD();
}
function spawnEnemy(boss) {
  const edge=Math.floor(Math.random()*4); let x,y;
  if(edge===0){x=Math.random()*canvas.width;y=-45;}else if(edge===1){x=canvas.width+45;y=Math.random()*canvas.height;}else if(edge===2){x=Math.random()*canvas.width;y=canvas.height+45;}else{x=-45;y=Math.random()*canvas.height;}
  enemies.push({x,y,r:boss?40:16,health:boss?1000:50,maxHealth:boss?1000:50,speed:boss?48:44+state.wave*1.1+Math.random()*9,hit:0,boss,phase:boss?1:0,attack:0,abilityTimer:boss?2.5:0,abilityStep:0,healTimer:5,boneShotTimer:.8});
}
function spawnBoss(){state.bossSpawned=true;spawnEnemy(true);showBanner('KING JOHN');updateHUD();}
function showBanner(text){ui.banner.textContent=text;ui.banner.classList.remove('show');void ui.banner.offsetWidth;ui.banner.classList.add('show');}

function update(dt,time) {
  if(!state.running||state.paused)return;
  const now=time/1000;
  let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0), dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  const len=Math.hypot(dx,dy)||1;
  if(!state.windup){player.x=clamp(player.x+dx/len*player.speed*dt,player.r,canvas.width-player.r);player.y=clamp(player.y+dy/len*player.speed*dt,player.r,canvas.height-player.r);}
  player.invuln=Math.max(0,player.invuln-dt);
  state.playerHealTimer-=dt;if(state.playerHealTimer<=0){state.playerHealTimer+=3;if(player.health<player.maxHealth){player.health=Math.min(player.maxHealth,player.health+1);updateHUD();}}

  if(state.windup && now>=state.windup.ends){
    const type=state.windup.type;state.windup=null;
    if(type==='red')fireRed();else if(type==='purple')firePurple();else if(type==='awakenPurple')fireAwakenedPurple();else detonateNuke(state.windupTargetX,state.windupTargetY);
  }
  if(!['gojo','awakening'].includes(state.weapon)&&!state.windup&&(mouse.down||keys[' '])&&time-state.lastShot>=weapons[state.weapon].cooldown) shoot(time);

  effects.forEach(e=>{
    e.life-=dt;
    if(e.delay>0){e.delay-=dt;return;}
    if(e.type==='blue'){
      e.x+=(mouse.x-e.x)*Math.min(1,dt*5);e.y+=(mouse.y-e.y)*Math.min(1,dt*5);
      enemies.forEach(j=>{const d=Math.hypot(e.x-j.x,e.y-j.y);if(d<180){const a=Math.atan2(e.y-j.y,e.x-j.x),pull=(1-d/180)*145;j.x+=Math.cos(a)*pull*dt;j.y+=Math.sin(a)*pull*dt;j.health-=2*dt;if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='purple'){
      e.x+=e.vx*dt;e.y+=e.vy*dt;
      enemies.forEach(j=>{if(!j.dead&&!e.hit.has(j)&&distanceToSegment(j.x,j.y,e.oldX,e.oldY,e.x,e.y)<j.r+5){e.hit.add(j);j.health-=100;if(j.health<=0)killEnemy(j);}});e.oldX=e.x;e.oldY=e.y;
    }
    if(e.type==='maxBlue'){
      e.x+=(mouse.x-e.x)*Math.min(1,dt*2.4);e.y+=(mouse.y-e.y)*Math.min(1,dt*2.4);
      enemies.forEach(j=>{if(j.dead)return;const d=Math.hypot(e.x-j.x,e.y-j.y);if(d<220){const a=Math.atan2(e.y-j.y,e.x-j.x);j.x+=Math.cos(a)*20*dt;j.y+=Math.sin(a)*20*dt;j.health-=5*dt;if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='maxRed'){
      e.oldX=e.x;e.oldY=e.y;e.x+=e.vx*dt;e.y+=e.vy*dt;e.trail.push({x:e.x,y:e.y,life:.55});e.trail.forEach(t=>t.life-=dt);e.trail=e.trail.filter(t=>t.life>0);
      enemies.forEach(j=>{if(!j.dead&&!e.hit.has(j)&&distanceToSegment(j.x,j.y,e.oldX,e.oldY,e.x,e.y)<j.r+e.r){e.hit.add(j);j.health-=100;j.hit=.2;if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='nukeBlue'||e.type==='nukeRed'){e.age+=dt;if(e.age<e.travel){e.x+=e.vx*dt;e.y+=e.vy*dt;}else{e.x=e.targetX;e.y=e.targetY;}}
    if(e.type==='maxPurple'){
      e.oldX=e.x;e.oldY=e.y;e.x+=e.vx*dt;e.y+=e.vy*dt;
      enemies.forEach(j=>{if(!j.dead&&!e.hit.has(j)&&distanceToSegment(j.x,j.y,e.oldX,e.oldY,e.x,e.y)<j.r+e.r){e.hit.add(j);j.health-=200;j.hit=.25;if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='comboBlast'&&!e.didDamage&&e.life<.55){e.didDamage=true;enemies.forEach(j=>{if(!j.dead&&Math.hypot(j.x-e.x,j.y-e.y)<e.radius+j.r){j.health-=500;j.hit=.4;if(j.health<=0)killEnemy(j);}});state.shake=22;}
    if(e.type==='boneBullet'){
      e.x+=e.vx*dt;e.y+=e.vy*dt;if(!e.hit&&Math.hypot(player.x-e.x,player.y-e.y)<player.r+6){e.hit=hurtPlayer(5);e.life=0;}
    }
    if(e.type==='bossBone'){
      e.x+=(e.vx||0)*dt;e.y+=(e.vy||0)*dt;
      if(!e.hit&&Math.abs(player.x-e.x)<player.r+e.w/2&&Math.abs(player.y-e.y)<player.r+e.h/2){e.hit=hurtPlayer(e.damage);}
    }
    if(e.type==='chaser'){
      e.chaseLife-=dt;if(e.chaseLife>0){const a=Math.atan2(player.y-e.y,player.x-e.x);e.x+=Math.cos(a)*e.speed*dt;e.y+=Math.sin(a)*e.speed*dt;}
      if(!e.hit&&Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r){e.hit=hurtPlayer(e.damage);}
    }
  });
  effects=effects.filter(e=>!e.dead&&e.life>0&&e.x>-80&&e.x<canvas.width+80&&e.y>-80&&e.y<canvas.height+80);
  bullets.forEach(b=>{b.px=b.x;b.py=b.y;b.x+=b.vx*dt;b.y+=b.vy*dt;b.life-=dt;});
  bullets.forEach(b=>{
    if(b.dead)return;
    enemies.forEach(e=>{if(!b.dead&&!e.dead&&Math.hypot(b.x-e.x,b.y-e.y)<b.r+e.r){if(b.explosive)explode(b.x,b.y,b.damage);else{e.health-=b.damage;e.hit=.12;b.dead=true;burst(b.x,b.y,'#c7ff4a',4);if(e.health<=0)killEnemy(e);}}});
    if(b.explosive&&(b.life<=0||b.x<0||b.x>canvas.width||b.y<0||b.y>canvas.height))explode(b.x,b.y,b.damage);
  });
  bullets=bullets.filter(b=>!b.dead&&b.life>0);

  enemies.forEach(e=>{
    e.hit=Math.max(0,e.hit-dt);e.attack=Math.max(0,e.attack-dt);
    if(e.boss)updateBoss(e,dt);
    if(now>=state.voidUntil){const a=Math.atan2(player.y-e.y,player.x-e.x);e.x+=Math.cos(a)*e.speed*dt;e.y+=Math.sin(a)*e.speed*dt;}
    if(Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r && e.attack<=0 && !isPurpleInvulnerable()){
      const redVulnerable=state.windup?.type==='red';
      if(player.invuln<=0||redVulnerable){player.health-=e.boss?24:12;e.attack=redVulnerable ? .32 : .6;player.invuln=redVulnerable?0:.65;state.shake=8;burst(player.x,player.y,'#ff4f5e',10);updateHUD();if(player.health<=0)endGame(false);}
    }
  });
  enemies=enemies.filter(e=>!e.dead);
  particles.forEach(p=>{p.x+=p.vx*dt;p.y+=p.vy*dt;p.vx*=.97;p.vy*=.97;p.life-=dt;});particles=particles.filter(p=>p.life>0);state.shake*=.86;updateAbilityBar(now);
}

function hurtPlayer(amount){
  if(player.invuln>0||isPurpleInvulnerable()||!state.running)return false;
  player.health-=amount;player.invuln=.55;state.shake=9;burst(player.x,player.y,'#ff4f5e',10);updateHUD();
  if(player.health<=0)endGame(false);return true;
}
function updateBoss(e,dt){
  e.healTimer-=dt;if(e.healTimer<=0){e.healTimer+=5;e.health=Math.min(e.maxHealth,e.health+5);}
  if(e.phase===2){e.boneShotTimer-=dt;if(e.boneShotTimer<=0){e.boneShotTimer+=.7;shootBossBone(e);}}
  e.abilityTimer-=dt;if(e.abilityTimer>0)return;
  const abilities=e.phase===2?['spear','expansion','chaser']:['spear','expansion'];
  const ability=abilities[e.abilityStep++%abilities.length];e.abilityTimer=e.phase===2?3.6:4.5;
  if(ability==='spear')boneSpear(e);
  if(ability==='expansion')boneExpansion();
  if(ability==='chaser')boneChaser(e);
}
function shootBossBone(e){const a=Math.atan2(player.y-e.y,player.x-e.x);effects.push({type:'boneBullet',x:e.x,y:e.y,vx:Math.cos(a)*270,vy:Math.sin(a)*270,angle:a+Math.PI/2,w:5,h:16,life:4,damage:5,hit:false});}
function boneSpear(e){
  showBanner('BONE SPEAR');
  const count=16,radius=115;
  for(let i=0;i<count;i++){const a=i/count*Math.PI*2;effects.push({type:'bossBone',x:e.x+Math.cos(a)*radius,y:e.y+Math.sin(a)*radius,w:7,h:28,angle:a+Math.PI/2,delay:.75,life:1.25,damage:20,hit:false});}
}
function boneExpansion(){
  showBanner('BONE EXPANSION');
  const gap=70,speed=155;
  for(let x=24;x<canvas.width;x+=gap){effects.push({type:'bossBone',x,y:-18,w:8,h:30,vx:0,vy:speed,delay:.65,life:5,damage:4,hit:false});effects.push({type:'bossBone',x,y:canvas.height+18,w:8,h:30,vx:0,vy:-speed,delay:.65,life:5,damage:4,hit:false});}
  for(let y=35;y<canvas.height;y+=gap){effects.push({type:'bossBone',x:-18,y,w:8,h:30,vx:speed,vy:0,angle:Math.PI/2,delay:.65,life:7,damage:4,hit:false});effects.push({type:'bossBone',x:canvas.width+18,y,w:8,h:30,vx:-speed,vy:0,angle:Math.PI/2,delay:.65,life:7,damage:4,hit:false});}
}
function boneChaser(e){
  showBanner('BONE CHASER');
  effects.push({type:'chaser',x:e.x,y:e.y,delay:.55,life:4.55,chaseLife:4,speed:205,r:12,damage:50,hit:false});
}

function shoot(time){
  const w=weapons[state.weapon];state.lastShot=time;let tx=mouse.x,ty=mouse.y;
  if(keys[' ']&&!mouse.down&&enemies.length){const t=enemies.reduce((a,b)=>Math.hypot(a.x-player.x,a.y-player.y)<Math.hypot(b.x-player.x,b.y-player.y)?a:b);tx=t.x;ty=t.y;}
  const base=Math.atan2(ty-player.y,tx-player.x);
  for(let i=0;i<w.pellets;i++){const a=base+(Math.random()-.5)*w.spread;bullets.push({x:player.x+Math.cos(a)*22,y:player.y+Math.sin(a)*22,vx:Math.cos(a)*w.speed,vy:Math.sin(a)*w.speed,r:w.explosive?8:4,damage:w.damage,life:w.explosive?2.2:1.15,explosive:w.explosive});}
  burst(player.x+Math.cos(base)*23,player.y+Math.sin(base)*23,w.explosive?'#ff9b45':'#fff3b0',4);
}
function explode(x,y,damage){
  const b=bullets.find(q=>!q.dead&&q.explosive&&Math.hypot(q.x-x,q.y-y)<2);if(b)b.dead=true;
  enemies.forEach(e=>{const d=Math.hypot(x-e.x,y-e.y);if(d<95){e.health-=damage*(1-d/150);e.hit=.18;if(e.health<=0)killEnemy(e);}});state.shake=13;burst(x,y,'#ff7a45',28);effects.push({type:'blast',x,y,life:.28,maxLife:.28});
}

function useAbility(type,time){
  if(!state.running||state.paused||!['gojo','awakening'].includes(state.weapon)||state.windup||time<state.cooldowns[type])return;
  if(state.weapon==='awakening'){useAwakeningAbility(type,time);return;}
  if(type==='nuke')return;
  state.cooldowns[type]=time+cooldownLengths[type];
  if(type==='blue')effects.push({type:'blue',x:player.x,y:player.y,life:5});
  if(type==='red'){state.windup={type:'red',ends:time+1};player.invuln=0;showBanner('REVERSAL RED');}
  if(type==='purple'){state.windup={type:'purple',ends:time+5};player.invuln=5;showBanner('HOLLOW PURPLE');}
  if(type==='void'){state.voidUntil=time+10;voidText.classList.remove('show');void voidText.offsetWidth;voidText.classList.add('show');}
  updateAbilityBar(time);
}
function useAwakeningAbility(type,time){
  if(type==='nuke'){useHollowPurpleNuke(time);return;}
  const lengths={blue:5,red:7,purple:20,void:30};state.cooldowns[type]=time+lengths[type];
  if(type==='blue'){effects.push({type:'maxBlue',x:player.x,y:player.y,r:15,life:10});showBanner('LAPSE BLUE: MAXIMUM OUTPUT');}
  if(type==='red'){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);effects.push({type:'maxRed',x:player.x,y:player.y,oldX:player.x,oldY:player.y,vx:Math.cos(a)*760,vy:Math.sin(a)*760,r:10,life:2,trail:[],hit:new Set()});showBanner('REVERSAL RED: MAXIMUM OUTPUT');}
  if(type==='purple'){state.windup={type:'awakenPurple',ends:time+2};player.invuln=2;showBanner('HOLLOW PURPLE: MAXIMUM OUTPUT');}
  if(type==='void'){state.voidUntil=time+10;voidText.classList.remove('show');void voidText.offsetWidth;voidText.classList.add('show');}
  updateAbilityBar(time);
}
function fireAwakenedPurple(){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);effects.push({type:'maxPurple',x:player.x,y:player.y,oldX:player.x,oldY:player.y,vx:Math.cos(a)*500,vy:Math.sin(a)*500,r:10,life:3,hit:new Set()});state.shake=16;}
function useHollowPurpleNuke(time){
  state.cooldowns.nuke=time+120;const tx=mouse.x,ty=mouse.y,dx=tx-player.x,dy=ty-player.y;
  state.windup={type:'nuke',ends:time+1.7};state.windupTargetX=tx;state.windupTargetY=ty;player.invuln=1.7;
  effects.push({type:'nukeBlue',x:player.x,y:player.y,targetX:tx,targetY:ty,vx:dx/.7,vy:dy/.7,travel:.7,age:0,r:15,life:1.75,delay:0});
  effects.push({type:'nukeRed',x:player.x,y:player.y,targetX:tx,targetY:ty,vx:dx/.65,vy:dy/.65,travel:.65,age:0,r:11,life:1.75,delay:.75});
  showBanner('HOLLOW PURPLE NUKE');updateAbilityBar(time);
}
function detonateNuke(x,y){
  effects=effects.filter(e=>e.type!=='nukeBlue'&&e.type!=='nukeRed');
  effects.push({type:'comboBlast',x,y,radius:Math.hypot(canvas.width,canvas.height),life:.8,maxLife:.8,didDamage:true});
  [...enemies].forEach(j=>{if(!j.dead){j.health-=500;j.hit=.4;if(j.health<=0)killEnemy(j);}});state.shake=28;burst(x,y,'#d85cff',100);
}
function fireRed(){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x),ex=player.x+Math.cos(a)*1200,ey=player.y+Math.sin(a)*1200;enemies.forEach(e=>{if(distanceToSegment(e.x,e.y,player.x,player.y,ex,ey)<e.r+1){e.health-=50;e.hit=.2;if(e.health<=0)killEnemy(e);}});effects.push({type:'red',x:player.x,y:player.y,x2:ex,y2:ey,life:.22});state.shake=9;}
function firePurple(){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);effects.push({type:'purple',x:player.x,y:player.y,oldX:player.x,oldY:player.y,vx:Math.cos(a)*410,vy:Math.sin(a)*410,life:3,hit:new Set()});state.shake=12;}
function isPurpleInvulnerable(){return state.windup?.type==='purple'||state.windup?.type==='awakenPurple'||state.windup?.type==='nuke';}

function killEnemy(e){
  if(e.dead)return;
  if(e.boss&&e.phase===1){e.phase=2;e.health=e.maxHealth=5000;e.speed=65;e.abilityTimer=2;e.abilityStep=0;e.hit=.8;state.shake=18;burst(e.x,e.y,'#ff4fd8',55);showBanner('DID YOU THINK THAT WAS IT?');updateHUD();return;}
  e.dead=true;state.points+=e.boss?50:5;state.shake=5;burst(e.x,e.y,e.boss?'#9b79ff':'#d9e1d0',e.boss?35:15);updateHUD();updateShop();
  const alive=enemies.filter(x=>!x.dead).length;
  if(alive===0){if(state.wave===30){if(!state.bossSpawned)nextWaveTimer=setTimeout(spawnBoss,1400);else endGame(true);}else{state.wave++;updateHUD();nextWaveTimer=setTimeout(spawnWave,1400);}}
}

function burst(x,y,color,count){for(let i=0;i<count;i++){const a=Math.random()*Math.PI*2,s=30+Math.random()*120;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.25+Math.random()*.4,color,r:1+Math.random()*3});}}
function clamp(v,min,max){return Math.max(min,Math.min(max,v));}
function distanceToSegment(px,py,x1,y1,x2,y2){const dx=x2-x1,dy=y2-y1,l=dx*dx+dy*dy;if(!l)return Math.hypot(px-x1,py-y1);const t=clamp(((px-x1)*dx+(py-y1)*dy)/l,0,1);return Math.hypot(px-(x1+t*dx),py-(y1+t*dy));}

function drawFrame(){
  ctx.save();ctx.clearRect(0,0,canvas.width,canvas.height);if(state?.shake)ctx.translate((Math.random()-.5)*state.shake,(Math.random()-.5)*state.shake);
  ctx.fillStyle='#0d1218';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#1b222c';ctx.lineWidth=1;
  for(let x=0;x<canvas.width;x+=48){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,canvas.height);ctx.stroke();}for(let y=0;y<canvas.height;y+=48){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(canvas.width,y);ctx.stroke();}ctx.strokeStyle='#29313c';ctx.strokeRect(16,16,canvas.width-32,canvas.height-32);
  effects.forEach(drawEffect);particles.forEach(p=>{ctx.globalAlpha=Math.min(1,p.life*3);ctx.fillStyle=p.color;ctx.fillRect(p.x,p.y,p.r,p.r);});ctx.globalAlpha=1;
  bullets.forEach(b=>{ctx.fillStyle=b.explosive?'#ff7a45':'#fff7c2';ctx.shadowColor=b.explosive?'#ff4f2e':'#c7ff4a';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(b.x,b.y,b.r,0,7);ctx.fill();ctx.shadowBlur=0;});
  enemies.forEach(drawSkeleton);drawPlayer();
  if(state?.windup){const total=state.windup.type==='purple'?5:state.windup.type==='awakenPurple'?2:state.windup.type==='nuke'?1.7:1,remaining=Math.max(0,state.windup.ends-performance.now()/1000);ctx.fillStyle='#fff';ctx.font='800 13px ui-monospace';ctx.textAlign='center';ctx.fillText(`${state.windup.type.toUpperCase()} ${remaining.toFixed(1)}`,player.x,player.y-30);ctx.strokeStyle=state.windup.type.includes('urple')||state.windup.type==='nuke'?'#8f55ff':'#ff4f5e';ctx.lineWidth=3;ctx.beginPath();ctx.arc(player.x,player.y,23,-Math.PI/2,-Math.PI/2+(1-remaining/total)*Math.PI*2);ctx.stroke();}
  ctx.restore();
}
function drawEffect(e){
  if(e.type==='maxBlue'){ctx.save();ctx.shadowColor='#25a7ff';ctx.shadowBlur=34;ctx.fillStyle='#f8fdff';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle='#168cff';ctx.lineWidth=5;for(let i=0;i<7;i++){const a=performance.now()*.004+i*.9,rr=e.r+8+(i%3)*4;ctx.beginPath();ctx.arc(e.x+Math.cos(a)*rr,e.y+Math.sin(a)*rr,2+i%2,0,7);ctx.stroke();}ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(e.x,e.y,220,0,7);ctx.stroke();ctx.restore();}
  if(e.type==='maxRed'){ctx.save();ctx.strokeStyle='#ff294d';ctx.shadowColor='#ff0026';ctx.shadowBlur=15;ctx.lineWidth=3;e.trail.forEach((t,i)=>{const n=e.trail[i-1];if(n){ctx.globalAlpha=t.life/.55;ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.lineTo(t.x+(Math.random()-.5)*12,t.y+(Math.random()-.5)*12);ctx.stroke();}});ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.restore();}
  if(e.type==='maxPurple'){ctx.save();ctx.shadowColor='#c03cff';ctx.shadowBlur=35;ctx.fillStyle='#a027ef';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle='#f1b6ff';ctx.lineWidth=3;ctx.stroke();ctx.restore();}
  if(e.type==='nukeBlue'||e.type==='nukeRed'){ctx.save();const blue=e.type==='nukeBlue',color=blue?'#168cff':'#ff294d';ctx.globalAlpha=e.delay>0?.22:1;ctx.shadowColor=color;ctx.shadowBlur=32;ctx.fillStyle=blue?'#f8fdff':'#fff4f5';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=4;for(let i=0;i<6;i++){const a=performance.now()*.008+i;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*e.r,e.y+Math.sin(a)*e.r);ctx.lineTo(e.x+Math.cos(a+.2)*(e.r+12),e.y+Math.sin(a+.2)*(e.r+12));ctx.stroke();}ctx.restore();}
  if(e.type==='comboBlast'){ctx.save();const p=1-e.life/e.maxLife;ctx.globalAlpha=Math.min(1,e.life*2);ctx.fillStyle='rgba(157,40,238,.35)';ctx.strokeStyle='#e16aff';ctx.shadowColor='#b300ff';ctx.shadowBlur=32;ctx.lineWidth=7;ctx.beginPath();ctx.arc(e.x,e.y,e.radius*p,0,7);ctx.fill();ctx.stroke();for(let i=0;i<10;i++){const a=i*.63+performance.now()*.006;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*30,e.y+Math.sin(a)*30);ctx.lineTo(e.x+Math.cos(a+.15)*e.radius*p,e.y+Math.sin(a+.15)*e.radius*p);ctx.stroke();}ctx.restore();}
  if(e.type==='boneBullet'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.fillStyle='#fff0dc';ctx.shadowColor='#ff5c72';ctx.shadowBlur=8;ctx.fillRect(-e.w/2,-e.h/2,e.w,e.h);ctx.restore();}
  if(e.type==='bossBone'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle||0);ctx.globalAlpha=e.delay>0?.28:1;ctx.fillStyle=e.delay>0?'#ff536a':'#f1ead7';ctx.shadowColor='#ff3657';ctx.shadowBlur=e.delay>0?12:5;ctx.fillRect(-e.w/2,-e.h/2,e.w,e.h);ctx.fillRect(-e.w,-e.h/2,2*e.w,4);ctx.fillRect(-e.w,e.h/2-4,2*e.w,4);ctx.restore();}
  if(e.type==='chaser'){ctx.save();ctx.globalAlpha=e.delay>0?.3:1;ctx.fillStyle='#ffedf8';ctx.shadowColor='#ff2ec4';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle='#ff53ca';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(e.x-20,e.y);ctx.lineTo(e.x+20,e.y);ctx.moveTo(e.x,e.y-20);ctx.lineTo(e.x,e.y+20);ctx.stroke();ctx.restore();}
  if(e.type==='blue'){ctx.save();ctx.shadowColor='#278cff';ctx.shadowBlur=28;ctx.fillStyle='#268dff';ctx.beginPath();ctx.arc(e.x,e.y,13,0,7);ctx.fill();ctx.strokeStyle='rgba(38,141,255,.18)';ctx.beginPath();ctx.arc(e.x,e.y,180,0,7);ctx.stroke();ctx.restore();}
  if(e.type==='red'){ctx.save();ctx.strokeStyle='#ff3348';ctx.shadowColor='#ff001c';ctx.shadowBlur=22;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x2,e.y2);ctx.stroke();ctx.restore();}
  if(e.type==='purple'){ctx.save();ctx.shadowColor='#a23cff';ctx.shadowBlur=26;ctx.fillStyle='#8a35e8';ctx.beginPath();ctx.arc(e.x,e.y,10,0,7);ctx.fill();ctx.strokeStyle='#d996ff';ctx.lineWidth=1;for(let i=0;i<5;i++){const a=Math.random()*6.28;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*10,e.y+Math.sin(a)*10);ctx.lineTo(e.x+Math.cos(a)*20,e.y+Math.sin(a)*20);ctx.stroke();}ctx.restore();}
  if(e.type==='blast'){ctx.save();ctx.globalAlpha=e.life/e.maxLife;ctx.strokeStyle='#ff9a45';ctx.lineWidth=8;ctx.beginPath();ctx.arc(e.x,e.y,95*(1-e.life/e.maxLife),0,7);ctx.stroke();ctx.restore();}
}
function drawSkeleton(e){
  const scale=e.boss?2.5:1;ctx.save();ctx.translate(e.x,e.y);ctx.scale(scale,scale);ctx.fillStyle=e.hit?'#fff':e.boss?'#c8b4ff':'#d8ddd3';ctx.strokeStyle=e.boss?'#7555c7':'#697069';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,-5,11,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#13171c';ctx.beginPath();ctx.arc(-4,-7,2.5,0,7);ctx.arc(4,-7,2.5,0,7);ctx.fill();ctx.strokeStyle=e.hit?'#fff':e.boss?'#c8b4ff':'#d8ddd3';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(0,18);ctx.moveTo(-9,10);ctx.lineTo(9,10);ctx.moveTo(0,18);ctx.lineTo(-7,27);ctx.moveTo(0,18);ctx.lineTo(7,27);ctx.stroke();ctx.restore();
  ctx.fillStyle='#ff4f5e';ctx.fillRect(e.x-e.r,e.y-e.r-12,e.r*2,4);ctx.fillStyle=e.boss?'#9b79ff':'#c7ff4a';ctx.fillRect(e.x-e.r,e.y-e.r-12,e.r*2*(e.health/e.maxHealth),4);
  if(e.boss){ctx.fillStyle=e.phase===2?'#ff78dc':'#c8b4ff';ctx.font='900 11px ui-monospace';ctx.textAlign='center';ctx.fillText(e.phase===2?'KING JOHN — PHASE II':'KING JOHN',e.x,e.y-e.r-18);}
}
function drawPlayer(){
  const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);ctx.save();ctx.translate(player.x,player.y);
  ctx.globalAlpha=player.invuln>0&&Math.floor(player.invuln*12)%2&&!isPurpleInvulnerable()?.35:1;
  if(['gojo','awakening'].includes(state.weapon)){
    ctx.fillStyle='white';ctx.shadowColor=state.weapon==='awakening'?'#b34cff':'#d6e9ff';ctx.shadowBlur=state.weapon==='awakening'?32:20;ctx.beginPath();ctx.arc(0,0,player.r,0,7);ctx.fill();
    if(state.windup?.type==='awakenPurple'){
      const orbit=performance.now()*.012,spread=10+22*Math.max(0,(state.windup.ends-performance.now()/1000)/2);
      [['#168cff',orbit],['#ff294d',orbit+Math.PI]].forEach(([color,angle])=>{ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=18;ctx.beginPath();ctx.arc(Math.cos(angle)*spread,Math.sin(angle)*spread,7,0,7);ctx.fill();});
    }
  }else{ctx.rotate(a);ctx.fillStyle='#c7ff4a';ctx.beginPath();ctx.arc(0,0,player.r,0,7);ctx.fill();ctx.fillStyle='#eef9d2';ctx.fillRect(7,-4,22,8);ctx.fillStyle='#161b12';ctx.beginPath();ctx.arc(4,-5,2,0,7);ctx.fill();}
  ctx.restore();
}

function loop(time){const dt=Math.min(.033,(time-(lastTime||time))/1000);lastTime=time;update(dt,time);drawFrame();requestAnimationFrame(loop);}
function endGame(win){state.running=false;mouse.down=false;ui.pause.textContent='Pause';ui.overlay.innerHTML=`<div class="overlay-card"><p class="eyebrow">${win?'SHIFT COMPLETE':'RUN ENDED'}</p><h2>${win?'King John defeated!':'The Johns got you.'}</h2><p>${win?'You cleared wave 30 and defeated the final boss.':'Your health reached zero on wave '+state.wave+'. Give it another shot.'}</p><div class="control-grid"><div><kbd>${state.points}</kbd><span>bone points earned this run</span></div><div><kbd>${state.wave}</kbd><span>highest wave reached</span></div></div><button id="playAgain" class="primary-button">Play again</button></div>`;ui.overlay.classList.add('visible');document.getElementById('playAgain').onclick=startGame;}
function togglePause(){if(!state.running)return;state.paused=!state.paused;ui.pause.textContent=ui.arenaPause.textContent=state.paused?'Resume':'Pause';if(state.paused){ui.overlay.innerHTML='<div class="overlay-card"><p class="eyebrow">GAME PAUSED</p><h2>Catch your breath.</h2><p>The John Skeletons will wait. Press Escape or Resume to continue.</p><button id="resumeButton" class="primary-button">Resume</button></div>';ui.overlay.classList.add('visible');document.getElementById('resumeButton').onclick=togglePause;}else{ui.overlay.classList.remove('visible');lastTime=performance.now();}}
function updateHUD(){ui.healthText.textContent=`${Math.max(0,Math.ceil(player.health))} / ${player.maxHealth}`;ui.healthBar.style.width=`${Math.max(0,player.health)}%`;ui.healthBar.style.background=player.health<35?'#ff4f5e':'';ui.wave.textContent=state.wave;const alive=enemies.filter(e=>!e.dead).length;ui.remaining.textContent=alive||(state.wave===30&&state.bossSpawned?'BOSS':enemyCountForWave(state.wave));ui.points.textContent=Math.floor(state.points);}
function updateShop(){document.querySelectorAll('.weapon').forEach(btn=>{const id=btn.dataset.weapon,w=weapons[id];btn.classList.toggle('selected',state.weapon===id);btn.disabled=!state.owned.has(id)&&state.points<w.cost;btn.querySelector(':scope > strong').textContent=state.owned.has(id)?(state.weapon===id?'EQUIPPED':'OWNED'):w.cost;});abilityBar.style.display=['gojo','awakening'].includes(state.weapon)?'flex':'none';updateAbilityBar(performance.now()/1000);}
function updateAbilityBar(now){abilityBar.querySelectorAll('.ability-chip').forEach(chip=>{const type=chip.dataset.a;chip.style.display=type==='nuke'&&state.weapon!=='awakening'?'none':'';const left=Math.max(0,state.cooldowns[type]-now);chip.classList.toggle('ready',left<=0&&!state.windup);const names=state.weapon==='awakening'?{blue:'Blue Maximum',red:'Red Maximum',purple:'Purple Maximum',void:'Infinite Void',nuke:'Hollow Purple Nuke'}:{blue:'Lapse Blue',red:'Reversal Red',purple:'Hollow Purple',void:'Infinite Void',nuke:'Hollow Purple Nuke'};chip.innerHTML=`<b>${{blue:'Q',red:'E',purple:'R',void:'F',nuke:'G'}[type]}</b>${names[type]}${left>0?' '+left.toFixed(1)+'s':''}`;});}
function equip(id){const w=weapons[id];if(!state.owned.has(id)){ui.message.textContent=`Slot ${w.slot} locked — ${w.cost} points`;return;}state.weapon=id;ui.message.textContent=`[${w.slot}] ${w.name} equipped`;updateShop();}

function skipToStage(){if(!state.running)return;const answer=prompt('Skip to which stage? Enter 1 through 30.',String(state.wave));if(answer===null)return;const target=Math.floor(Number(answer));if(!Number.isFinite(target)||target<1||target>30){showBanner('STAGE MUST BE 1-30');return;}clearTimeout(nextWaveTimer);enemies=[];bullets=[];effects=[];state.wave=target;state.bossSpawned=false;spawnWave();}

document.querySelectorAll('.weapon').forEach(btn=>btn.addEventListener('click',()=>{const id=btn.dataset.weapon,w=weapons[id];if(!state.owned.has(id)){if(state.points<w.cost)return;state.points-=w.cost;state.owned.add(id);}equip(id);updateHUD();}));
addEventListener('keydown',e=>{if(e.target===ui.codeInput)return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(e.repeat)return;keys[k]=true;if('123456'.includes(k))equip(slotWeapons[Number(k)-1]);if(k==='escape')togglePause();if(k==='q')useAbility('blue',performance.now()/1000);if(k==='e')useAbility('red',performance.now()/1000);if(k==='r')useAbility('purple',performance.now()/1000);if(k==='f')useAbility('void',performance.now()/1000);if(k==='g')useAbility('nuke',performance.now()/1000);if(state.cheats&&k==='v'){Object.keys(state.cooldowns).forEach(type=>state.cooldowns[type]=0);showBanner('COOLDOWNS RESET');}if(state.cheats&&k==='b'){player.health=player.maxHealth;updateHUD();showBanner('HP RESTORED');}if(state.cheats&&k==='c')skipToStage();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)*canvas.width/r.width;mouse.y=(e.clientY-r.top)*canvas.height/r.height;});canvas.addEventListener('mousedown',()=>mouse.down=true);addEventListener('mouseup',()=>mouse.down=false);
ui.codeInput.addEventListener('input',()=>{if(ui.codeInput.value==='Jason is awesome'){cheatsUnlocked=true;state.cheats=true;ui.codeInput.parentElement.classList.add('unlocked');ui.codeStatus.textContent='UNLOCKED: V RESET / B HEAL / C STAGE';}});
ui.start.onclick=startGame;ui.pause.onclick=togglePause;ui.arenaPause.onclick=togglePause;document.getElementById('restartTop').onclick=startGame;
resetGame();lastTime=performance.now();requestAnimationFrame(loop);
