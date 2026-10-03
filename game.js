const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const arena = document.querySelector('.arena-wrap');
const ui = {
  healthText: document.getElementById('healthText'), healthBar: document.getElementById('healthBar'),
  wave: document.getElementById('wave'), maxWave: document.getElementById('maxWave'), remaining: document.getElementById('remaining'),
  points: document.getElementById('points'), overlay: document.getElementById('overlay'),
  start: document.getElementById('startButton'), banner: document.getElementById('waveBanner'),
  message: document.getElementById('shopMessage'), pause: document.getElementById('pauseButton'),
  arenaPause: document.getElementById('arenaPause'), mainMenu: document.getElementById('mainMenuButton'), codeInput: document.getElementById('codeInput'), codeStatus: document.getElementById('codeStatus'),
  entityDashboard: document.getElementById('entityDashboard'), entityList: document.getElementById('entityList'), closeEntityDashboard: document.getElementById('closeEntityDashboard')
};

const abilityBar = document.createElement('div');
abilityBar.className = 'ability-bar';
abilityBar.innerHTML = '<div class="ability-chip" data-a="blue"><b>Q</b>Lapse Blue</div><div class="ability-chip" data-a="chant"><b>Q</b>Chant</div><div class="ability-chip" data-a="red"><b>E</b>Reversal Red</div><div class="ability-chip" data-a="purple"><b>R</b>Hollow Purple</div><div class="ability-chip" data-a="void"><b>F</b>Infinite Void</div><div class="ability-chip" data-a="nuke"><b>G</b>Hollow Purple Nuke</div>';
arena.appendChild(abilityBar);
const voidText = document.createElement('div');
voidText.className = 'void-text';
voidText.textContent = 'Infinite Void';
arena.appendChild(voidText);
const chantText=document.createElement('div');chantText.className='chant-text';arena.appendChild(chantText);

const weapons = {
  pistol: { slot:1, name:'Bone Pistol', cost:0, cooldown:330, damage:25, speed:680, pellets:1, spread:0 },
  repeater: { slot:2, name:'Silver Repeater', cost:25, cooldown:105, damage:5, speed:850, pellets:1, spread:0 },
  scatter: { slot:3, name:'Grave Scattergun', cost:70, cooldown:500, damage:10, speed:650, pellets:5, spread:.3 },
  bomb: { slot:4, name:'Bone Bomb', cost:140, cooldown:900, damage:75, speed:390, pellets:1, spread:0, explosive:true },
  gojo: { slot:5, name:'Gojo Mode', cost:500 },
  awakening: { slot:6, name:'Awakening Mode', cost:1000 },
  sukuna: { slot:7, name:'Sukuna Mode', cost:5000 },
  heian: { slot:8, name:'Heian Era Mode', cost:10000 }
};
const slotWeapons = ['pistol','repeater','scatter','bomb','gojo','awakening','sukuna','heian'];
const cooldownLengths = { blue:5, red:7, purple:15, void:30 };
const bulletHellGapCenters=Array.from({length:10},(_,i)=>18+i*36);
const bulletHellIsGap=degree=>bulletHellGapCenters.some(center=>Math.abs(((degree%360)-center+540)%360-180)<5);
const bulletHellAllowedSteps=Array.from({length:360},(_,i)=>i).filter(i=>!bulletHellIsGap(i*3)).length;

let savedProgress={};try{savedProgress=JSON.parse(localStorage.getItem('johnSkeletonProgress')||'{}');}catch{}
let state, player, enemies, bullets, particles, effects, keys, mouse, lastTime, nextWaveTimer, cheatsUnlocked=false,persistentPoints=Number(savedProgress.points)||0,persistentOwned=new Set(Array.isArray(savedProgress.owned)?savedProgress.owned:['pistol']),persistentWeapon=savedProgress.weapon||'pistol';
persistentOwned.add('pistol');
function saveProgress(){try{localStorage.setItem('johnSkeletonProgress',JSON.stringify({points:persistentPoints,owned:[...persistentOwned],weapon:persistentWeapon}));}catch{}}

function resetGame(level=1) {
  if(state){persistentPoints=state.points;persistentOwned=new Set(state.owned);persistentWeapon=state.weapon;saveProgress();}
  state = { running:false, paused:false, level, wave:1, points:persistentPoints, weapon:persistentOwned.has(persistentWeapon)?persistentWeapon:'pistol', owned:new Set(persistentOwned), lastShot:0, shake:0, flash:0, blueFlash:0, bossSpawned:false, voidUntil:0, cheats:cheatsUnlocked, playerHealTimer:3, cooldowns:{blue:0,red:0,purple:0,void:0,nuke:0,dismantle:0,cleave:0,sukunaFuga:0,worldSlash:0,malevolent:0,chant:0}, waffleCooldown:0,heianFragments:0,windup:null, chant:null, barrageCutscene:null };
  player = { x:canvas.width/2, y:canvas.height/2, r:15, health:100, maxHealth:100, speed:250, invuln:0, burnTime:0, burnTick:1, slowTime:0 };
  enemies=[]; bullets=[]; particles=[]; effects=[]; keys={}; mouse={x:canvas.width/2,y:canvas.height/2,down:false};
  clearTimeout(nextWaveTimer); ui.pause.textContent=ui.arenaPause.textContent='Pause'; abilityBar.style.display='none'; ui.entityDashboard.classList.remove('open');
  updateHUD(); updateShop(); drawFrame();
}

function startGame() {
  startLevel(1);
}
function startLevel(level){resetGame(level);state.running=true;ui.overlay.classList.remove('visible');spawnWave();lastTime=performance.now();}

function maxWaveForLevel(){return state.level===2?50:30;}
function levelTwoCount(wave){return wave===50?150:wave+2;}
function enemyCountForWave(wave) { return state.level===2?levelTwoCount(wave)*2:(wave===30?50:wave+4); }
function spawnWave() {
  if(!state.running)return;
  if(state.level===2){const count=levelTwoCount(state.wave);for(let i=0;i<count;i++){spawnEnemy(false,'skeleton');spawnEnemy(false,'kaisen');}}
  else for(let i=0;i<enemyCountForWave(state.wave);i++) spawnEnemy(false,'skeleton');
  showBanner(`LEVEL ${state.level} — WAVE ${state.wave}`); updateHUD();
}
function spawnEnemy(boss,kind='skeleton') {
  const edge=Math.floor(Math.random()*4); let x,y;
  if(edge===0){x=Math.random()*canvas.width;y=-45;}else if(edge===1){x=canvas.width+45;y=Math.random()*canvas.height;}else if(edge===2){x=Math.random()*canvas.width;y=canvas.height+45;}else{x=-45;y=Math.random()*canvas.height;}
  const kaisen=kind==='kaisen',clone=kind==='kaisenClone',health=boss?1000:clone?500:kaisen?80:50;
  enemies.push({x,y,r:boss?40:kaisen||clone?18:16,health,maxHealth:health,speed:boss?48:(clone?145:kaisen?49:44)+state.wave*1.1+Math.random()*9,hit:0,boss,bossType:boss?'king':null,kind,phase:boss?1:0,attack:0,abilityTimer:boss?2.5:0,abilityStep:0,healTimer:5,boneShotTimer:.8,teleportTimer:15,secretKing:false,damageMultiplier:1});
}
function spawnBoss(){state.bossSpawned=true;spawnEnemy(true);showBanner('KING JOHN');updateHUD();}
function spawnKaisenBoss(){state.bossSpawned=true;enemies.push({x:canvas.width/2,y:70,r:38,health:5000,maxHealth:5000,speed:62,hit:0,boss:true,bossType:'kaisen',kind:'kaisen',phase:1,attack:0,abilityTimer:3,abilityStep:0,teleportTimer:10,bulletHellTime:0,bulletDegreeAccumulator:0,bulletVolleyIndex:0,bulletAllowedIndex:0,bulletShotsFired:0,spinAngle:0,laserWindup:0,laserAngle:0,barrage:null,lastResortUsed:false,invulnerableUntil:0,damageMultiplier:1,cooldownMultiplier:1});showBanner('JOHN KAISEN');updateHUD();}
function showBanner(text){ui.banner.textContent=text;ui.banner.classList.remove('show');void ui.banner.offsetWidth;ui.banner.classList.add('show');}

function update(dt,time) {
  if(!state.running||state.paused)return;
  const now=time/1000;
  updateWorldChant(now);
  let dx=(keys.d||keys.arrowright?1:0)-(keys.a||keys.arrowleft?1:0), dy=(keys.s||keys.arrowdown?1:0)-(keys.w||keys.arrowup?1:0);
  const len=Math.hypot(dx,dy)||1;
  player.slowTime=Math.max(0,player.slowTime-dt);const playerSpeedScale=player.slowTime>0?.75:1;
  if(!state.windup&&!state.barrageCutscene){player.x=clamp(player.x+dx/len*player.speed*playerSpeedScale*dt,player.r,canvas.width-player.r);player.y=clamp(player.y+dy/len*player.speed*playerSpeedScale*dt,player.r,canvas.height-player.r);}
  player.invuln=Math.max(0,player.invuln-dt);
  state.flash=Math.max(0,state.flash-dt);
  state.blueFlash=Math.max(0,state.blueFlash-dt);updateBarrageCutscene(now);
  state.playerHealTimer-=dt;if(state.playerHealTimer<=0){state.playerHealTimer+=3;if(player.health<player.maxHealth){player.health=Math.min(player.maxHealth,player.health+1);updateHUD();}}
  if(player.burnTime>0){player.burnTime=Math.max(0,player.burnTime-dt);player.burnTick-=dt;if(player.burnTick<=0){player.burnTick+=1;player.health-=1;burst(player.x,player.y,'#ff6a2a',5);updateHUD();if(player.health<=0)endGame(false);}}

  if(state.windup && now>=state.windup.ends){
    const type=state.windup.type;state.windup=null;
    if(type==='red')fireRed();else if(type==='purple')firePurple();else if(type==='awakenPurple')fireAwakenedPurple();else if(type==='sukunaFuga')fireSukunaFuga();else if(type==='heianFusion')fireHeianFusion();else if(type==='divineFuga')fireDivineFuga();else if(type==='heianCleaveFusion')fireHeianCleaveFusionSlash();else detonateNuke(state.windupTargetX,state.windupTargetY);
  }
  if(!['gojo','awakening','sukuna','heian'].includes(state.weapon)&&!state.windup&&(mouse.down||keys[' '])&&time-state.lastShot>=weapons[state.weapon].cooldown) shoot(time);

  effects.forEach(e=>{
    if(now<state.voidUntil&&['boneBullet','bossBone','chaser','fugaArrow','kaisenOrb','kaisenDomain','domainLightning','vengeanceOrb'].includes(e.type))return;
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
      enemies.forEach(j=>{if(j.dead)return;const d=Math.hypot(e.x-j.x,e.y-j.y);if(d<320){const a=Math.atan2(e.y-j.y,e.x-j.x);j.x+=Math.cos(a)*45*dt;j.y+=Math.sin(a)*45*dt;j.health-=5*dt;if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='maxRed'){
      e.oldX=e.x;e.oldY=e.y;e.x+=e.vx*dt;e.y+=e.vy*dt;e.trail.push({x:e.x,y:e.y,life:.55});e.trail.forEach(t=>t.life-=dt);e.trail=e.trail.filter(t=>t.life>0);
      enemies.forEach(j=>{if(!j.dead&&!e.hit.has(j)&&distanceToSegment(j.x,j.y,e.oldX,e.oldY,e.x,e.y)<j.r+e.r){e.hit.add(j);j.health-=500;j.hit=.2;if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='nukeBlue'||e.type==='nukeRed'){e.age+=dt;if(e.age<e.travel){e.x+=e.vx*dt;e.y+=e.vy*dt;}else{e.x=e.targetX;e.y=e.targetY;}}
    if(e.type==='maxPurple'){
      e.oldX=e.x;e.oldY=e.y;e.x+=e.vx*dt;e.y+=e.vy*dt;
      enemies.forEach(j=>{if(!j.dead&&!e.hit.has(j)&&distanceToSegment(j.x,j.y,e.oldX,e.oldY,e.x,e.y)<j.r+e.r){e.hit.add(j);j.health-=2000;j.hit=.25;if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='comboBlast'&&!e.didDamage&&e.life<.55){e.didDamage=true;enemies.forEach(j=>{if(!j.dead&&Math.hypot(j.x-e.x,j.y-e.y)<e.radius+j.r){j.health-=500;j.hit=.4;if(j.health<=0)killEnemy(j);}});state.shake=22;}
    if(e.type==='boneBullet'){
      e.x+=e.vx*dt;e.y+=e.vy*dt;if(!e.hit&&Math.hypot(player.x-e.x,player.y-e.y)<player.r+6){e.hit=hurtPlayer(5);e.life=0;}
    }
    if(e.type==='kaisenOrb'){e.x+=e.vx*dt;e.y+=e.vy*dt;if(!e.hit&&Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r){e.hit=hurtPlayer(e.damage);e.life=0;}}
    if(e.type==='vengeanceOrb'){const target=Math.atan2(player.y-e.y,player.x-e.x),turn=Math.atan2(Math.sin(target-e.angle),Math.cos(target-e.angle));e.angle+=clamp(turn,-1.6*dt,1.6*dt);e.vx=Math.cos(e.angle)*520;e.vy=Math.sin(e.angle)*520;e.x+=e.vx*dt;e.y+=e.vy*dt;if(!e.hit&&Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r){if(hurtPlayer(10)){player.slowTime=3;e.hit=true;}e.life=0;}}
    if(e.type==='kaisenDomain'){if(e.owner?.dead){e.life=0;return;}e.spawnTimer-=dt;if(e.spawnTimer<=0&&effects.filter(x=>x.type==='domainLightning'&&x.life>0).length<10){e.spawnTimer=.09;effects.push({type:'domainLightning',x:35+Math.random()*(canvas.width-70),y:35+Math.random()*(canvas.height-70),delay:.55,life:1,maxLife:1,r:24,hit:false,damage:e.damage});}}
    if(e.type==='domainLightning'&&e.delay<=0&&!e.hit){e.hit=true;if(Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r)hurtPlayer(e.damage);state.shake=Math.max(state.shake,6);}
    if(e.type==='fugaArrow'){
      const target=Math.atan2(player.y-e.y,player.x-e.x),turn=Math.atan2(Math.sin(target-e.angle),Math.cos(target-e.angle));e.angle+=clamp(turn,-1.6*dt,1.6*dt);e.vx=Math.cos(e.angle)*520;e.vy=Math.sin(e.angle)*520;
      e.x+=e.vx*dt;e.y+=e.vy*dt;e.trail.push({x:e.x,y:e.y,life:.35});e.trail.forEach(t=>t.life-=dt);e.trail=e.trail.filter(t=>t.life>0);
      if(!e.hit&&Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r){if(hurtPlayer(e.damage||75)){player.burnTime=5;player.burnTick=1;e.hit=true;e.life=0;}}
    }
    if(e.type==='sukunaArrow'){
      e.x+=e.vx*dt;e.y+=e.vy*dt;e.trail.push({x:e.x,y:e.y,life:.4});e.trail.forEach(t=>t.life-=dt);e.trail=e.trail.filter(t=>t.life>0);
      if(e.x<=0||e.x>=canvas.width||e.y<=0||e.y>=canvas.height||enemies.some(j=>!j.dead&&Math.hypot(j.x-e.x,j.y-e.y)<j.r+e.r)){explodeSukunaFuga(clamp(e.x,0,canvas.width),clamp(e.y,0,canvas.height),e);e.dead=true;}
    }
    if(e.type==='cleaveSlash'){
      e.x+=e.vx*dt;e.y+=e.vy*dt;enemies.forEach(j=>{const dx=j.x-e.x,dy=j.y-e.y,forward=dx*Math.cos(e.angle)+dy*Math.sin(e.angle),side=-dx*Math.sin(e.angle)+dy*Math.cos(e.angle);if(!j.dead&&!e.hit.has(j)&&forward>-j.r&&forward<e.length+j.r&&Math.abs(side)<e.width/2+j.r){e.hit.add(j);j.health-=e.damage;j.hit=.2;burst(j.x,j.y,'#d51f3f',8);if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='heianCleaveFusionSlash'){
      e.x+=e.vx*dt;e.y+=e.vy*dt;
      enemies.forEach(j=>{const dx=j.x-e.x,dy=j.y-e.y,forward=dx*Math.cos(e.angle)+dy*Math.sin(e.angle),side=-dx*Math.sin(e.angle)+dy*Math.cos(e.angle);if(!j.dead&&!e.hit.has(j)&&forward>-j.r&&forward<e.length+j.r&&Math.abs(side)<e.width/2+j.r){e.hit.add(j);j.health-=e.damage;j.hit=.5;burst(j.x,j.y,'#ff6b9a',18);if(j.health<=0)killEnemy(j);if(!e.fusionTriggered)explodeHeianCleaveFusion(e.x,e.y,e);}});
      if(e.x<-120||e.x>canvas.width+120||e.y<-120||e.y>canvas.height+120){e.dead=true;}
    }
    if(e.type==='heianEnergyBall'&&e.slash){if(!e.slash.dead){const side=e.side||1;e.x=e.slash.x-Math.sin(e.slash.angle)*side*34;e.y=e.slash.y+Math.cos(e.slash.angle)*side*34;}else if(!e.fusionTriggered){e.fusionTriggered=true;e.life=.5;}}
    if(e.type==='heianDropNuke'){e.y+=e.vy*dt;if(!e.detonated&&e.y>=canvas.height-42){e.detonated=true;detonateHeianCleaveNuke(e.x,e.y);e.life=.7;}}
    if(e.type==='worldSlash'){
      e.x+=e.vx*dt;e.y+=e.vy*dt;enemies.forEach(j=>{const dx=j.x-e.x,dy=j.y-e.y,forward=dx*Math.cos(e.angle)+dy*Math.sin(e.angle),side=-dx*Math.sin(e.angle)+dy*Math.cos(e.angle);if(!j.dead&&!e.hit.has(j)&&forward>-j.r&&forward<e.length+j.r&&Math.abs(side)<e.width/2+j.r){e.hit.add(j);j.health-=e.damage;j.hit=.5;burst(j.x,j.y,'#ffffff',20);if(j.health<=0)killEnemy(j);}});
    }
    if(e.type==='hellfire'){enemies.forEach(j=>{if(!j.dead&&Math.hypot(j.x-e.x,j.y-e.y)<e.radius+j.r){j.health-=e.damage*dt;j.hit=.04;if(j.health<=0)killEnemy(j);}});}
    if(e.type==='malevolentShrine'||e.type==='heianSlashField'){e.tick-=dt;if(e.tick<=0){e.tick+=.5;enemies.forEach(j=>{if(!j.dead){j.health-=e.damage;j.hit=.18;burst(j.x,j.y,'#b80f2d',8);if(j.health<=0)killEnemy(j);}});for(let i=0;i<12;i++){const x=Math.random()*canvas.width,y=Math.random()*canvas.height,a=Math.random()*Math.PI*2,length=45+Math.random()*90;effects.push({type:'shrineSlash',x,y,x2:x+Math.cos(a)*length,y2:y+Math.sin(a)*length,life:.09});}state.shake=Math.max(state.shake,7);}}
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
    e.hit=Math.max(0,e.hit-dt);e.attack=Math.max(0,e.attack-dt);if(e.invulnerableUntil>now)e.health=Math.max(e.health,e.invulnerableHealth||e.health);
    if(e.boss&&now>=state.voidUntil)updateBoss(e,dt);
    if(now>=state.voidUntil&&!(e.bossType==='kaisen'&&(e.laserWindup>0||e.barrage||state.barrageCutscene?.boss===e))){const a=Math.atan2(player.y-e.y,player.x-e.x),d=Math.hypot(player.x-e.x,player.y-e.y),fires=effects.filter(f=>f.type==='hellfire'&&f.life>0&&Math.hypot(f.x-e.x,f.y-e.y)<f.radius+e.r),minScale=fires.length?Math.min(...fires.map(f=>f.minSpeed??.55)):1,speedScale=Math.max(minScale,fires.reduce((scale,f)=>scale*(1-(f.slow??.45)),1));if(e.kind==='kaisen'){e.teleportTimer-=dt;if(e.teleportTimer<=0&&d>20){const jump=Math.min(50,d-20);e.x+=Math.cos(a)*jump;e.y+=Math.sin(a)*jump;e.teleportTimer+=15;burst(e.x,e.y,'#55dfff',16);}}e.x+=Math.cos(a)*e.speed*speedScale*dt;e.y+=Math.sin(a)*e.speed*speedScale*dt;}
    if(now>=state.voidUntil&&state.barrageCutscene?.boss!==e&&Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r && e.attack<=0 && !isPurpleInvulnerable()){
      const redVulnerable=state.windup?.type==='red';
      if(player.invuln<=0||redVulnerable){player.health-=(e.boss?24:12)*(e.damageMultiplier||1);e.attack=redVulnerable ? .32 : .6;player.invuln=redVulnerable?0:.65;state.shake=8;burst(player.x,player.y,'#ff4f5e',10);updateHUD();if(player.health<=0)endGame(false);}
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
  if(e.bossType==='kaisen'){updateKaisenBoss(e,dt);return;}
  e.healTimer-=dt;if(e.healTimer<=0){e.healTimer+=5;e.health=Math.min(e.maxHealth,e.health+5);}
  if(e.phase>=2){e.boneShotTimer-=dt;if(e.boneShotTimer<=0){e.boneShotTimer+=.7;shootBossBone(e);}}
  e.abilityTimer-=dt;if(e.abilityTimer>0)return;
  const abilities=e.phase>=3?['spear','fuga','expansion','chaser']:e.phase===2?['spear','expansion','chaser']:['spear','expansion'];
  const ability=abilities[e.abilityStep++%abilities.length];e.abilityTimer=e.phase===2?3.6:4.5;
  if(ability==='spear')boneSpear(e);
  if(ability==='expansion')boneExpansion(e);
  if(ability==='chaser')boneChaser(e);
  if(ability==='fuga')fuga(e);
}
function updateKaisenBoss(e,dt){
  if(state.barrageCutscene?.boss===e)return;
  const now=performance.now()/1000;if(e.phase===3&&!e.lastResortUsed&&e.health<=5000){triggerLastResort(e,now);return;}
  if(e.phase===4&&!effects.some(x=>x.type==='kaisenDomain'&&x.owner===e&&x.life>0))startKaisenDomain(e,true);
  if(e.vengeanceUsed){e.vengeanceOrbTimer-=dt;if(e.vengeanceOrbTimer<=0){e.vengeanceOrbTimer+=5;throwVengeanceOrb(e);}}
  if(e.barrage){updateKaisenBarrage(e,dt,now);return;}
  if(e.laserWindup>0){e.laserWindup-=dt;if(e.laserWindup<=0)fireKaisenLaser(e);return;}
  const cooldownRate=e.cooldownMultiplier||1;e.teleportTimer-=dt*cooldownRate;if(e.teleportTimer<=0){e.teleportTimer+=10;e.x=50+Math.random()*(canvas.width-100);e.y=50+Math.random()*(canvas.height-100);burst(e.x,e.y,'#8cecff',35);showBanner('KAISEN TELEPORT');}
  if(e.bulletHellTime>0){e.bulletHellTime-=dt;const degrees=360*dt;e.spinAngle+=degrees*Math.PI/180;e.bulletDegreeAccumulator+=degrees;while(e.bulletDegreeAccumulator>=3&&e.bulletVolleyIndex<360){e.bulletDegreeAccumulator-=3;const degree=e.bulletVolleyIndex*3;if(!bulletHellIsGap(degree)){e.bulletAllowedIndex++;const targetTotal=Math.floor(e.bulletAllowedIndex*500/bulletHellAllowedSteps),count=targetTotal-e.bulletShotsFired;for(let i=0;i<count;i++)shootKaisenOrb(e,degree*Math.PI/180);e.bulletShotsFired+=count;}e.bulletVolleyIndex++;}return;}
  e.abilityTimer-=dt*cooldownRate;if(e.abilityTimer>0)return;const abilities=e.phase===4?['clones','laser','barrage']:e.phase===3?['clones','bullet','laser','barrage','domain']:e.phase===2?['clones','bullet','laser']:['clones','bullet'],ability=abilities[e.abilityStep++%abilities.length];e.abilityTimer=5;
  if(ability==='clones')unsungClones(e);else if(ability==='bullet'){e.bulletHellTime=3;e.bulletDegreeAccumulator=0;e.bulletVolleyIndex=0;e.bulletAllowedIndex=0;e.bulletShotsFired=0;e.spinAngle=0;showBanner('BULLET HELL');}else if(ability==='laser'){e.laserWindup=3;e.laserAngle=Math.atan2(player.y-e.y,player.x-e.x);showBanner('BLUE LIGHTNING LASER');}else if(ability==='barrage')startKaisenBarrage(e);else startKaisenDomain(e);
}
function unsungClones(e){showBanner('UNSUNG CLONES');for(let i=0;i<3;i++){const a=i*Math.PI*2/3,en={x:e.x+Math.cos(a)*45,y:e.y+Math.sin(a)*45,r:20,health:500,maxHealth:500,speed:145,hit:0,boss:false,bossType:null,kind:'kaisenClone',phase:0,attack:0,teleportTimer:15};enemies.push(en);burst(en.x,en.y,'#8cecff',18);}}
function shootKaisenOrb(e,a=e.spinAngle){effects.push({type:'kaisenOrb',x:e.x,y:e.y,vx:Math.cos(a)*300,vy:Math.sin(a)*300,r:5,life:4,hit:false,damage:5*(e.damageMultiplier||1)});}
function fireKaisenLaser(e){const a=e.laserAngle,x2=e.x+Math.cos(a)*1400,y2=e.y+Math.sin(a)*1400;if(distanceToSegment(player.x,player.y,e.x,e.y,x2,y2)<player.r+8)hurtPlayer(50*(e.damageMultiplier||1));effects.push({type:'kaisenLaser',x:e.x,y:e.y,x2,y2,life:.55,maxLife:.55});state.shake=20;}
function startKaisenBarrage(e){const a=Math.atan2(player.y-e.y,player.x-e.x);e.barrage={angle:a,remaining:360,speed:620};showBanner('BARRAGE');}
function updateKaisenBarrage(e,dt,now){const move=Math.min(e.barrage.remaining,e.barrage.speed*dt);e.x+=Math.cos(e.barrage.angle)*move;e.y+=Math.sin(e.barrage.angle)*move;e.barrage.remaining-=move;if(Math.hypot(player.x-e.x,player.y-e.y)<player.r+e.r){const knockbackAngle=e.barrage.angle;e.barrage=null;state.barrageCutscene={boss:e,step:0,next:now+.2,knockbackAngle};player.invuln=3;showBanner('BARRAGE HIT');return;}if(e.barrage.remaining<=0||e.x<e.r||e.x>canvas.width-e.r||e.y<e.r||e.y>canvas.height-e.r)e.barrage=null;}
function updateBarrageCutscene(now){const c=state.barrageCutscene;if(!c||now<c.next)return;const mult=c.boss.damageMultiplier||1;if(c.step===0){c.boss.x=player.x-42;c.boss.y=player.y;cutsceneDamage(10*mult);showBanner('LEFT PUNCH');}else if(c.step===1){c.boss.x=player.x+42;cutsceneDamage(10*mult);showBanner('RIGHT PUNCH');}else if(c.step===2){player.x+=(c.boss.x-player.x)*.55;player.y+=(c.boss.y-player.y)*.55;showBanner('GRAB');}else{cutsceneDamage(20*mult);player.x=clamp(player.x+Math.cos(c.knockbackAngle)*150,player.r,canvas.width-player.r);player.y=clamp(player.y+Math.sin(c.knockbackAngle)*150,player.r,canvas.height-player.r);state.shake=24;burst(player.x,player.y,'#ffb08b',20);showBanner('HEAVY PUNCH');state.barrageCutscene=null;return;}c.step++;c.next=now+.45;}
function cutsceneDamage(amount){player.health-=amount;burst(player.x,player.y,'#ff4f5e',12);updateHUD();if(player.health<=0)endGame(false);}
function startKaisenDomain(e,permanent=false){effects.push({type:'kaisenDomain',x:e.x,y:e.y,life:permanent?1e9:8,spawnTimer:0,damage:25*(e.damageMultiplier||1),owner:e});showBanner('DOMAIN EXPANSION');}
function triggerLastResort(e,now){e.lastResortUsed=true;e.health=Math.max(0,e.health)+10000;e.invulnerableUntil=now+10;e.invulnerableHealth=e.health;e.damageMultiplier=1.25;e.cooldownMultiplier=1.5;state.blueFlash=5;state.shake=28;showBanner("I DIDN'T WANT TO USE IT BUT YOU MADE ME... YOU BRAT");updateHUD();}
function triggerVengeance(e){e.vengeanceUsed=true;e.health=e.maxHealth=100000;e.vengeanceOrbTimer=5;e.hit=1.5;state.blueFlash=2;state.shake=30;burst(e.x,e.y,'#b9f7ff',120);showBanner('VENGEANCE');updateHUD();}
function throwVengeanceOrb(e){const a=Math.atan2(player.y-e.y,player.x-e.x);effects.push({type:'vengeanceOrb',x:e.x,y:e.y,vx:Math.cos(a)*520,vy:Math.sin(a)*520,angle:a,r:9,life:6,hit:false});showBanner('LIGHTNING ARROW');}
function shootBossBone(e){const a=Math.atan2(player.y-e.y,player.x-e.x);effects.push({type:'boneBullet',x:e.x,y:e.y,vx:Math.cos(a)*270,vy:Math.sin(a)*270,angle:a+Math.PI/2,w:5,h:16,life:4,damage:5*(e.damageMultiplier||1),hit:false});}
function boneSpear(e){
  showBanner('BONE SPEAR');
  const count=16,radius=115;
  for(let i=0;i<count;i++){const a=i/count*Math.PI*2;effects.push({type:'bossBone',x:e.x+Math.cos(a)*radius,y:e.y+Math.sin(a)*radius,w:7,h:28,angle:a+Math.PI/2,delay:.75,life:1.25,damage:20*(e.damageMultiplier||1),hit:false});}
}
function boneExpansion(e){
  showBanner('BONE EXPANSION');
  const gap=70,speed=155;
  const damage=4*(e?.damageMultiplier||1);
  for(let x=24;x<canvas.width;x+=gap){effects.push({type:'bossBone',x,y:-18,w:8,h:30,vx:0,vy:speed,delay:.65,life:5,damage,hit:false});effects.push({type:'bossBone',x,y:canvas.height+18,w:8,h:30,vx:0,vy:-speed,delay:.65,life:5,damage,hit:false});}
  for(let y=35;y<canvas.height;y+=gap){effects.push({type:'bossBone',x:-18,y,w:8,h:30,vx:speed,vy:0,angle:Math.PI/2,delay:.65,life:7,damage,hit:false});effects.push({type:'bossBone',x:canvas.width+18,y,w:8,h:30,vx:-speed,vy:0,angle:Math.PI/2,delay:.65,life:7,damage,hit:false});}
}
function boneChaser(e){
  showBanner('BONE CHASER');
  effects.push({type:'chaser',x:e.x,y:e.y,delay:.55,life:4.55,chaseLife:4,speed:205,r:12,damage:50*(e.damageMultiplier||1),hit:false});
}
function fuga(e){
  showBanner('FUGA');const a=Math.atan2(player.y-e.y,player.x-e.x);
  effects.push({type:'fugaArrow',x:e.x,y:e.y,vx:Math.cos(a)*520,vy:Math.sin(a)*520,angle:a,r:9,delay:0,life:5,hit:false,damage:75*(e.damageMultiplier||1),trail:[]});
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

function useSukunaAbility(type,time){
  const key={blue:'dismantle',red:'cleave',purple:'sukunaFuga',void:'worldSlash',nuke:'malevolent'}[type];if(!key||time<state.cooldowns[key])return;
  if(type==='blue')return;
  if(type==='red'){state.cooldowns.cleave=time+8;cleave(150);}
  if(type==='purple'){state.cooldowns.sukunaFuga=time+15;state.windup={type:'sukunaFuga',ends:time+1};state.sukunaTargetX=mouse.x;state.sukunaTargetY=mouse.y;state.sukunaFugaConfig={damage:300,burn:5,slow:.45,minSpeed:.55};showBanner('FUGA');}
  if(type==='void'){state.cooldowns.worldSlash=time+120;state.worldDamage=10000;state.chant={step:0,next:time};showBanner('WORLD CUTTING SLASH');}
  if(type==='nuke'){state.cooldowns.malevolent=time+45;effects.push({type:'malevolentShrine',x:canvas.width/2,y:canvas.height/2,life:30,tick:0,damage:500});showBanner('MALEVOLENT SHRINE');state.shake=20;}
  updateAbilityBar(time);
}
function resetHeianFragments(){state.heianFragments=0;}
function useHeianChant(time){if(time<state.cooldowns.chant)return;state.cooldowns.chant=time+5;const words=['Scales of the Dragon','Recoil','Twin Meteors'];if(state.heianFragments<3){chantText.textContent=words[state.heianFragments++];chantText.classList.remove('show');void chantText.offsetWidth;chantText.classList.add('show');showBanner(`CHANT FRAGMENT ${state.heianFragments}`);}else{if(time>=state.waffleCooldown){state.waffleCooldown=time+300;spawnWorldSlash(50000,'WAFFLE SLASH');}resetHeianFragments();}updateAbilityBar(time);}
function useHeianAbility(type,time){
  if(type==='red'&&time>=state.cooldowns.cleave){state.cooldowns.cleave=time+8;const fragments=state.heianFragments;resetHeianFragments();if(fragments===1){fireHeianCleaveSpin();}else if(fragments===2){state.heianCleaveTargetX=mouse.x;state.heianCleaveTargetY=mouse.y;state.windup={type:'heianCleaveFusion',ends:time+3};player.invuln=3;showBanner('CLEAVE FUSION');}else if(fragments>=3){fireHeianCleaveNuke();}else{cleave(300);}}
  if(type==='purple'&&time>=state.cooldowns.sukunaFuga){state.cooldowns.sukunaFuga=time+15;const fragments=state.heianFragments;resetHeianFragments();state.sukunaTargetX=mouse.x;state.sukunaTargetY=mouse.y;if(fragments===1)fireFugaBarrage();else if(fragments===2){state.windup={type:'heianFusion',ends:time+1.2};showBanner('FUGA FUSION');}else if(fragments>=3){state.windup={type:'divineFuga',ends:time+1.5};showBanner('DIVINE FUGA');}else{state.sukunaFugaConfig={damage:600,burn:10,slow:.45,minSpeed:.55};state.windup={type:'sukunaFuga',ends:time+1};showBanner('FUGA');}}
  if(type==='void'&&time>=state.cooldowns.worldSlash){state.cooldowns.worldSlash=time+120;const fragments=state.heianFragments,multiplier=fragments>=3?3:fragments>=1?2:1;resetHeianFragments();state.worldDamage=20000*multiplier;state.chant={step:0,next:time};showBanner(fragments?`CHANTED WORLD SLASH ×${multiplier}`:'WORLD CUTTING SLASH');}
  if(type==='nuke'&&time>=state.cooldowns.malevolent){state.cooldowns.malevolent=time+30;resetHeianFragments();effects.push({type:'malevolentShrine',x:canvas.width/2,y:canvas.height/2,life:30,tick:0,damage:1000});showBanner('MALEVOLENT SHRINE');state.shake=25;}
  updateAbilityBar(time);
}
function dismantle(){
  if(!state.running||state.paused||!['sukuna','heian'].includes(state.weapon)||state.windup)return;if(state.weapon==='heian'){const fragments=state.heianFragments;resetHeianFragments();if(fragments===1){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);spawnCleave(a-.13,500,165);spawnCleave(a+.13,500,165);showBanner('DOUBLE DISMANTLE');return;}if(fragments===2){effects.push({type:'heianSlashField',x:canvas.width/2,y:canvas.height/2,life:5,tick:0,damage:1000});showBanner('DISMANTLE STORM');return;}if(fragments>=3){spawnWorldSlash(15000,'CHANTED WORLD SLASH');return;}}
  const a=Math.atan2(mouse.y-player.y,mouse.x-player.x),length=100,x1=player.x,y1=player.y,x2=x1+Math.cos(a)*length,y2=y1+Math.sin(a)*length,damage=state.weapon==='heian'?1000:500;
  enemies.forEach(j=>{if(!j.dead&&distanceToSegment(j.x,j.y,x1,y1,x2,y2)<j.r+18){j.health-=damage;j.hit=.16;burst(j.x,j.y,'#c81735',10);if(j.health<=0)killEnemy(j);}});effects.push({type:'dismantleSlash',x:x1,y:y1,x2,y2,life:.14});state.shake=5;
}
function spawnCleave(a,damage,width=100){effects.push({type:'cleaveSlash',x:player.x,y:player.y,vx:Math.cos(a)*560,vy:Math.sin(a)*560,angle:a,length:78,width,damage,life:2,hit:new Set()});}
function cleave(damage=150){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);spawnCleave(a,damage);state.shake=10;showBanner('CLEAVE');}
function spawnFugaArrow(a,config){effects.push({type:'sukunaArrow',x:player.x,y:player.y,vx:Math.cos(a)*620,vy:Math.sin(a)*620,angle:a,r:9,life:4,trail:[],...config});}
function fireSukunaFuga(){const a=Math.atan2(state.sukunaTargetY-player.y,state.sukunaTargetX-player.x);spawnFugaArrow(a,state.sukunaFugaConfig||{damage:300,burn:5,slow:.45,minSpeed:.55});}
function explodeSukunaFuga(x,y,config={}){const radius=Math.hypot(canvas.width,canvas.height),damage=config.damage??300,burn=config.burn??5,slow=config.slow??.45,minSpeed=config.minSpeed??.55,duration=config.duration??20;enemies.forEach(j=>{if(!j.dead){j.health-=damage;j.hit=.3;if(j.health<=0)killEnemy(j);}});effects.push({type:'sukunaBlast',x,y,radius,life:.65,maxLife:.65,blue:config.blue},{type:'hellfire',x,y,radius,life:duration,maxLife:duration,damage:burn,slow,minSpeed,blue:config.blue});burst(x,y,config.blue?'#38cfff':'#ff3a0a',90);state.shake=35;}
function fireFugaBarrage(){showBanner('FUGA SPIRAL');effects.push({type:'heianSpin',x:player.x,y:player.y,life:.8,maxLife:.8});for(let degree=0;degree<360;degree+=3)spawnFugaArrow(degree*Math.PI/180,{damage:600,burn:10,slow:.45,minSpeed:.2});state.shake=24;}
function fireHeianFusion(){explodeSukunaFuga(state.sukunaTargetX,state.sukunaTargetY,{damage:1000,burn:10,slow:.9,minSpeed:.1,blue:true});showBanner('BLUE FUGA FUSION');}
function fireDivineFuga(){explodeSukunaFuga(state.sukunaTargetX,state.sukunaTargetY,{damage:5000,burn:500,slow:.95,minSpeed:.05,duration:20,blue:true});showBanner('DIVINE FUGA');}
function fireHeianCleaveSpin(){showBanner('360° CLEAVE');for(let degree=0;degree<360;degree+=5)spawnCleave(degree*Math.PI/180,500,100);state.shake=25;}
function fireHeianCleaveFusionSlash(){const tx=state.heianCleaveTargetX,ty=state.heianCleaveTargetY,a=Math.atan2(ty-player.y,tx-player.x),slash={type:'heianCleaveFusionSlash',x:player.x,y:player.y,vx:Math.cos(a)*520,vy:Math.sin(a)*520,angle:a,length:190,width:240,damage:10000,life:3.5,hit:new Set(),fusionTriggered:false};effects.push(slash);effects.push({type:'heianEnergyBall',x:slash.x,y:slash.y,radius:20,side:1,life:3.5,slash,blue:true});effects.push({type:'heianEnergyBall',x:slash.x,y:slash.y,radius:20,side:-1,life:3.5,slash,blue:false});showBanner('DIVINE CLEAVE');state.shake=28;}
function explodeHeianCleaveFusion(x,y,slash){if(slash.fusionTriggered)return;slash.fusionTriggered=true;slash.dead=true;explodeSukunaFuga(x,y,{damage:5000,burn:500,slow:.95,minSpeed:.05,duration:20,blue:true});enemies.forEach(j=>{if(!j.dead){j.health-=5000;j.hit=.35;if(j.health<=0)killEnemy(j);}});effects.push({type:'sukunaBlast',x,y,radius:Math.hypot(canvas.width,canvas.height),life:.65,maxLife:.65,blue:false});player.health=Math.min(player.maxHealth,player.health+50);updateHUD();burst(x,y,'#ff3b4f',75);showBanner('BLUE FUGA + RED IMPACT');}
function fireHeianCleaveNuke(){const x=mouse.x;effects.push({type:'heianDropNuke',x,y:-75,vy:560,life:5,r:34,detonated:false});showBanner('HEAVEN-SPLITTING NUKE');state.shake=32;}
function detonateHeianCleaveNuke(x,y){[...enemies].forEach(j=>{if(!j.dead){j.health-=500000;j.hit=.7;if(j.health<=0)killEnemy(j);}});effects.push({type:'comboBlast',x,y,radius:Math.hypot(canvas.width,canvas.height),life:.95,maxLife:.95,didDamage:true});burst(x,y,'#fff0aa',150);state.shake=45;showBanner('CLEAVE NUKE IMPACT');}
function updateWorldChant(time){if(!state.chant||time<state.chant.next)return;const chants=['Scales of the Dragon','Recoil','Twin Meteors'];if(state.chant.step<chants.length){chantText.textContent=chants[state.chant.step++];chantText.classList.remove('show');void chantText.offsetWidth;chantText.classList.add('show');state.chant.next=time+1;}else{state.chant=null;chantText.classList.remove('show');fireWorldSlash();}}
function spawnWorldSlash(damage,title='WORLD CUTTING SLASH'){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);effects.push({type:'worldSlash',x:player.x,y:player.y,vx:Math.cos(a)*680,vy:Math.sin(a)*680,angle:a,length:150,width:1500,damage,life:2.2,hit:new Set()});state.shake=30;showBanner(title);}
function fireWorldSlash(){spawnWorldSlash(state.worldDamage||10000);}

function useAbility(type,time){
  if(!state.running||state.paused||!['gojo','awakening','sukuna','heian'].includes(state.weapon)||state.windup)return;
  if(state.weapon==='heian'){useHeianAbility(type,time);return;}
  if(state.weapon==='sukuna'){useSukunaAbility(type,time);return;}
  if(time<state.cooldowns[type])return;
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
  [...enemies].forEach(j=>{if(!j.dead){j.health-=5000;j.hit=.4;if(j.health<=0)killEnemy(j);}});state.shake=28;burst(x,y,'#d85cff',100);
}
function fireRed(){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x),ex=player.x+Math.cos(a)*1200,ey=player.y+Math.sin(a)*1200;enemies.forEach(e=>{if(distanceToSegment(e.x,e.y,player.x,player.y,ex,ey)<e.r+1){e.health-=50;e.hit=.2;if(e.health<=0)killEnemy(e);}});effects.push({type:'red',x:player.x,y:player.y,x2:ex,y2:ey,life:.22});state.shake=9;}
function firePurple(){const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);effects.push({type:'purple',x:player.x,y:player.y,oldX:player.x,oldY:player.y,vx:Math.cos(a)*410,vy:Math.sin(a)*410,life:3,hit:new Set()});state.shake=12;}
function isPurpleInvulnerable(){return state.windup?.type==='purple'||state.windup?.type==='awakenPurple'||state.windup?.type==='nuke'||state.windup?.type==='heianCleaveFusion';}

function killEnemy(e){
  if(e.dead)return;
  const now=performance.now()/1000;if(e.bossType==='kaisen'&&e.invulnerableUntil>now){e.health=e.invulnerableHealth;return;}if(e.bossType==='kaisen'&&e.phase===3&&!e.lastResortUsed){triggerLastResort(e,now);return;}
  if(e.boss&&e.bossType==='king'&&e.phase===1){e.phase=2;e.health=e.maxHealth=5000;e.speed=65;e.abilityTimer=2;e.abilityStep=0;e.hit=.8;state.shake=18;burst(e.x,e.y,'#ff4fd8',55);showBanner('DID YOU THINK THAT WAS IT?');updateHUD();return;}
  if(e.boss&&e.bossType==='king'&&e.phase===2){e.phase=3;e.health=e.maxHealth=10000;e.speed=72;e.abilityTimer=2.5;e.abilityStep=0;e.hit=1.2;state.flash=1.2;state.shake=24;burst(e.x,e.y,'#fff4c7',90);showBanner('YOU ARE STRONG BUT I AM STRONGER!');updateHUD();return;}
  if(e.boss&&e.bossType==='kaisen'&&e.phase===1){e.phase=2;e.health=e.maxHealth=15000;e.speed=72;e.abilityTimer=2.5;e.abilityStep=0;e.teleportTimer=10;e.bulletHellTime=0;e.laserWindup=0;e.hit=1.2;state.flash=.8;state.shake=24;burst(e.x,e.y,'#8cecff',80);showBanner('JOHN KAISEN — PHASE II');updateHUD();return;}
  if(e.boss&&e.bossType==='kaisen'&&e.phase===2){e.phase=3;e.health=e.maxHealth=35000;e.speed=78;e.abilityTimer=2.5;e.abilityStep=0;e.teleportTimer=10;e.bulletHellTime=0;e.laserWindup=0;e.barrage=null;e.lastResortUsed=false;e.invulnerableUntil=0;e.damageMultiplier=1;e.cooldownMultiplier=1;e.hit=1.4;state.blueFlash=1.2;state.shake=28;burst(e.x,e.y,'#54dfff',100);showBanner('JOHN KAISEN — PHASE III');updateHUD();return;}
   if(e.boss&&e.bossType==='kaisen'&&e.phase===3){e.phase=4;e.health=e.maxHealth=75000;e.speed=84;e.abilityTimer=2;e.abilityStep=0;e.teleportTimer=10;e.bulletHellTime=0;e.laserWindup=0;e.barrage=null;e.invulnerableUntil=0;e.cooldownMultiplier=1.5;e.vengeanceUsed=false;e.vengeanceOrbTimer=5;e.hit=1.6;effects=effects.filter(x=>x.type!=='kaisenOrb');startKaisenDomain(e,true);state.blueFlash=1.5;state.shake=32;burst(e.x,e.y,'#42bfff',130);showBanner('YOU ISOLENT BRAT YOU ASKED FOR IT!');updateHUD();return;}
   if(e.boss&&e.bossType==='kaisen'&&e.phase===4&&!e.vengeanceUsed){triggerVengeance(e);return;}
   if(e.boss&&e.bossType==='king'&&e.phase===3&&state.weapon==='pistol'&&!e.secretKing){e.phase=4;e.secretKing=true;e.health=e.maxHealth=100000;e.speed=86;e.damageMultiplier=2;e.abilityTimer=1.5;e.abilityStep=0;e.hit=1.8;e.finalSecretUsed=true;state.flash=1.4;state.shake=34;burst(e.x,e.y,'#ffe35a',150);showBanner('THE GOLDEN KING RETURNS');updateHUD();return;}
   e.dead=true;const reward=e.bossType==='kaisen'||e.kind==='kaisen'||e.kind==='kaisenClone'?20:10;state.points+=reward;persistentPoints=state.points;saveProgress();state.shake=5;burst(e.x,e.y,e.boss?'#9b79ff':'#d9e1d0',e.boss?35:15);updateHUD();updateShop();
  const alive=enemies.filter(x=>!x.dead).length;
  if(alive===0){const finalWave=maxWaveForLevel();if(state.wave===finalWave){if(!state.bossSpawned)nextWaveTimer=setTimeout(state.level===1?spawnBoss:spawnKaisenBoss,1400);else endGame(true);}else{state.wave++;updateHUD();nextWaveTimer=setTimeout(spawnWave,1400);}}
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
   if(state?.windup){const total=state.windup.type==='purple'?5:state.windup.type==='awakenPurple'?2:state.windup.type==='nuke'?1.7:state.windup.type==='heianFusion'?1.2:state.windup.type==='heianCleaveFusion'?3:state.windup.type==='divineFuga'?1.5:1,remaining=Math.max(0,state.windup.ends-performance.now()/1000);ctx.fillStyle='#fff';ctx.font='800 13px ui-monospace';ctx.textAlign='center';ctx.fillText(`${state.windup.type.toUpperCase()} ${remaining.toFixed(1)}`,player.x,player.y-30);ctx.strokeStyle=state.windup.type.includes('urple')||state.windup.type==='nuke'||state.windup.type==='heianFusion'||state.windup.type==='heianCleaveFusion'||state.windup.type==='divineFuga'?'#35cfff':'#ff4f5e';ctx.lineWidth=3;ctx.beginPath();ctx.arc(player.x,player.y,23,-Math.PI/2,-Math.PI/2+(1-remaining/total)*Math.PI*2);ctx.stroke();if(state.windup.type==='heianCleaveFusion'){const tx=state.heianCleaveTargetX,ty=state.heianCleaveTargetY,a=Math.atan2(ty-player.y,tx-player.x);ctx.save();ctx.translate(tx,ty);ctx.rotate(a);ctx.globalAlpha=.22+.1*Math.sin(performance.now()*.01);ctx.strokeStyle='#ff537d';ctx.shadowColor='#ff2d86';ctx.shadowBlur=30;ctx.lineWidth=20;ctx.beginPath();ctx.ellipse(0,0,190,120,0,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.fillStyle='#16d8ff';ctx.shadowColor='#16d8ff';ctx.beginPath();ctx.arc(0,150,18,0,7);ctx.fill();ctx.fillStyle='#ff3855';ctx.shadowColor='#ff002b';ctx.beginPath();ctx.arc(0,-150,18,0,7);ctx.fill();ctx.restore();}}
  if(state?.flash>0){ctx.globalAlpha=Math.min(1,state.flash*1.4);ctx.fillStyle='#fffbe8';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalAlpha=1;}
  if(state?.blueFlash>0){ctx.globalAlpha=Math.min(.94,state.blueFlash/5+.18);ctx.fillStyle='#25aaff';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.globalAlpha=1;}
  ctx.restore();
}
function drawEffect(e){
  if(e.type==='maxBlue'){ctx.save();ctx.shadowColor='#25a7ff';ctx.shadowBlur=34;ctx.fillStyle='#f8fdff';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle='#168cff';ctx.lineWidth=5;for(let i=0;i<7;i++){const a=performance.now()*.004+i*.9,rr=e.r+8+(i%3)*4;ctx.beginPath();ctx.arc(e.x+Math.cos(a)*rr,e.y+Math.sin(a)*rr,2+i%2,0,7);ctx.stroke();}ctx.globalAlpha=.18;ctx.beginPath();ctx.arc(e.x,e.y,320,0,7);ctx.stroke();ctx.restore();}
  if(e.type==='maxRed'){ctx.save();ctx.strokeStyle='#ff294d';ctx.shadowColor='#ff0026';ctx.shadowBlur=15;ctx.lineWidth=3;e.trail.forEach((t,i)=>{const n=e.trail[i-1];if(n){ctx.globalAlpha=t.life/.55;ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.lineTo(t.x+(Math.random()-.5)*12,t.y+(Math.random()-.5)*12);ctx.stroke();}});ctx.globalAlpha=1;ctx.fillStyle='#fff';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.restore();}
  if(e.type==='maxPurple'){ctx.save();ctx.shadowColor='#c03cff';ctx.shadowBlur=35;ctx.fillStyle='#a027ef';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle='#f1b6ff';ctx.lineWidth=3;ctx.stroke();ctx.restore();}
  if(e.type==='nukeBlue'||e.type==='nukeRed'){ctx.save();const blue=e.type==='nukeBlue',color=blue?'#168cff':'#ff294d';ctx.globalAlpha=e.delay>0?.22:1;ctx.shadowColor=color;ctx.shadowBlur=32;ctx.fillStyle=blue?'#f8fdff':'#fff4f5';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle=color;ctx.lineWidth=4;for(let i=0;i<6;i++){const a=performance.now()*.008+i;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*e.r,e.y+Math.sin(a)*e.r);ctx.lineTo(e.x+Math.cos(a+.2)*(e.r+12),e.y+Math.sin(a+.2)*(e.r+12));ctx.stroke();}ctx.restore();}
  if(e.type==='comboBlast'){ctx.save();const p=1-e.life/e.maxLife;ctx.globalAlpha=Math.min(1,e.life*2);ctx.fillStyle='rgba(157,40,238,.35)';ctx.strokeStyle='#e16aff';ctx.shadowColor='#b300ff';ctx.shadowBlur=32;ctx.lineWidth=7;ctx.beginPath();ctx.arc(e.x,e.y,e.radius*p,0,7);ctx.fill();ctx.stroke();for(let i=0;i<10;i++){const a=i*.63+performance.now()*.006;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*30,e.y+Math.sin(a)*30);ctx.lineTo(e.x+Math.cos(a+.15)*e.radius*p,e.y+Math.sin(a+.15)*e.radius*p);ctx.stroke();}ctx.restore();}
  if(e.type==='boneBullet'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.fillStyle='#fff0dc';ctx.shadowColor='#ff5c72';ctx.shadowBlur=8;ctx.fillRect(-e.w/2,-e.h/2,e.w,e.h);ctx.restore();}
  if(e.type==='kaisenOrb'){ctx.save();ctx.shadowColor='#ffffff';ctx.shadowBlur=22;ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle='#8cecff';ctx.lineWidth=3;ctx.stroke();ctx.restore();}
  if(e.type==='vengeanceOrb'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.shadowColor='#28bfff';ctx.shadowBlur=32;ctx.fillStyle='#e8fcff';ctx.beginPath();ctx.moveTo(24,0);ctx.lineTo(-13,-9);ctx.lineTo(-7,0);ctx.lineTo(-13,9);ctx.closePath();ctx.fill();ctx.strokeStyle='#38d8ff';ctx.lineWidth=4;ctx.stroke();for(let i=0;i<4;i++){const x=-12+i*9;ctx.beginPath();ctx.moveTo(x,-5);ctx.lineTo(x+5+(Math.random()-.5)*8,5+(Math.random()-.5)*8);ctx.stroke();}ctx.restore();}
  if(e.type==='kaisenLaser'){ctx.save();ctx.globalAlpha=e.life/e.maxLife;ctx.strokeStyle='#44cfff';ctx.shadowColor='#00aaff';ctx.shadowBlur=35;ctx.lineWidth=25;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x2,e.y2);ctx.stroke();ctx.strokeStyle='#e8fbff';ctx.lineWidth=8;ctx.stroke();ctx.strokeStyle='#8cecff';ctx.lineWidth=3;for(let i=0;i<16;i++){const p=i/15,n=(i+1)/15,x=e.x+(e.x2-e.x)*p,y=e.y+(e.y2-e.y)*p,nx=e.x+(e.x2-e.x)*n,ny=e.y+(e.y2-e.y)*n;ctx.beginPath();ctx.moveTo(x+(Math.random()-.5)*28,y+(Math.random()-.5)*28);ctx.lineTo(nx+(Math.random()-.5)*28,ny+(Math.random()-.5)*28);ctx.stroke();}ctx.restore();}
  if(e.type==='domainLightning'){ctx.save();ctx.globalAlpha=e.delay>0?.3:1;ctx.strokeStyle=e.delay>0?'#41aaff':'#dffcff';ctx.shadowColor='#18bfff';ctx.shadowBlur=24;ctx.lineWidth=e.delay>0?3:8;ctx.beginPath();if(e.delay>0){ctx.arc(e.x,e.y,e.r,0,7);}else{ctx.moveTo(e.x+(Math.random()-.5)*20,0);for(let y=0;y<e.y;y+=24)ctx.lineTo(e.x+(Math.random()-.5)*34,y);ctx.lineTo(e.x,e.y);}ctx.stroke();ctx.restore();}
  if(e.type==='fugaArrow'){ctx.save();e.trail.forEach(t=>{ctx.globalAlpha=t.life/.35;ctx.fillStyle='#ff542e';ctx.beginPath();ctx.arc(t.x,t.y,5+t.life*10,0,7);ctx.fill();});ctx.globalAlpha=e.delay>0?.35:1;ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.shadowColor='#ff3b0a';ctx.shadowBlur=e.delay>0?35:22;ctx.fillStyle='#fff1a8';ctx.beginPath();ctx.moveTo(20,0);ctx.lineTo(-13,-8);ctx.lineTo(-7,0);ctx.lineTo(-13,8);ctx.closePath();ctx.fill();ctx.fillStyle='#ff4a16';ctx.beginPath();ctx.arc(-12,0,e.delay>0?17:10,0,7);ctx.fill();ctx.restore();}
  if(e.type==='sukunaArrow'){ctx.save();e.trail.forEach(t=>{ctx.globalAlpha=t.life/.4;ctx.fillStyle='#ff3216';ctx.beginPath();ctx.arc(t.x,t.y,4+t.life*12,0,7);ctx.fill();});ctx.globalAlpha=1;ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.shadowColor='#ff1900';ctx.shadowBlur=26;ctx.fillStyle='#fff0a0';ctx.beginPath();ctx.moveTo(21,0);ctx.lineTo(-13,-8);ctx.lineTo(-7,0);ctx.lineTo(-13,8);ctx.closePath();ctx.fill();ctx.restore();}
  if(e.type==='hellfire'){ctx.save();ctx.globalAlpha=(e.radius>100?.12:.42)+Math.sin(performance.now()*.01)*.04;ctx.fillStyle=e.blue?'#087ec9':'#ff2508';ctx.shadowColor=e.blue?'#00c8ff':'#ff5a00';ctx.shadowBlur=28;ctx.beginPath();ctx.arc(e.x,e.y,e.radius,0,7);ctx.fill();ctx.strokeStyle=e.blue?'#9cf5ff':'#ffb11b';ctx.lineWidth=4;ctx.stroke();ctx.restore();}
  if(e.type==='sukunaBlast'){ctx.save();const p=1-e.life/e.maxLife;ctx.globalAlpha=e.life/e.maxLife;ctx.fillStyle=e.blue?'rgba(30,175,255,.25)':'rgba(255,45,4,.25)';ctx.strokeStyle=e.blue?'#8cecff':'#ff9b22';ctx.shadowColor=e.blue?'#00aaff':'#ff2600';ctx.shadowBlur=35;ctx.lineWidth=14;ctx.beginPath();ctx.arc(e.x,e.y,e.radius*p,0,7);ctx.fill();ctx.stroke();ctx.restore();}
  if(e.type==='dismantleSlash'){ctx.save();ctx.globalAlpha=e.life*2;ctx.strokeStyle='#ff6b78';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x2,e.y2);ctx.stroke();ctx.restore();}
  if(e.type==='malevolentShrine'||e.type==='heianSlashField'){ctx.save();ctx.globalAlpha=.09+Math.sin(performance.now()*.006)*.025;ctx.fillStyle=e.type==='heianSlashField'?'#39000d':'#a80024';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.strokeStyle='#ff244e';ctx.lineWidth=5;ctx.strokeRect(10,10,canvas.width-20,canvas.height-20);ctx.restore();}
  if(e.type==='shrineSlash'){ctx.save();ctx.globalAlpha=e.life*2;ctx.strokeStyle='#ff8799';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x2,e.y2);ctx.stroke();ctx.restore();}
  if(e.type==='cleaveSlash'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.shadowColor='#ff002b';ctx.shadowBlur=28;ctx.strokeStyle='#ff3857';ctx.lineWidth=18;ctx.beginPath();ctx.ellipse(0,0,e.length,e.width/2,0,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.strokeStyle='#ffd2da';ctx.lineWidth=4;ctx.stroke();ctx.restore();}
  if(e.type==='heianCleaveFusionSlash'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);ctx.globalAlpha=e.fusionTriggered?.45:1;ctx.shadowColor='#ff43b4';ctx.shadowBlur=42;ctx.strokeStyle='#f7efff';ctx.lineWidth=28;ctx.beginPath();ctx.ellipse(0,0,e.length,e.width/2,0,-Math.PI/2,Math.PI/2);ctx.stroke();ctx.strokeStyle='#ff4b7d';ctx.lineWidth=8;ctx.stroke();ctx.restore();}
  if(e.type==='heianEnergyBall'){ctx.save();ctx.globalAlpha=e.life<.7?e.life/.7:1;ctx.fillStyle=e.blue?'#b9f5ff':'#ff3855';ctx.shadowColor=e.blue?'#16d8ff':'#ff002b';ctx.shadowBlur=36;ctx.beginPath();ctx.arc(e.x,e.y,e.radius,0,7);ctx.fill();ctx.strokeStyle=e.blue?'#eaffff':'#ffd3d9';ctx.lineWidth=4;ctx.stroke();ctx.restore();}
  if(e.type==='heianDropNuke'){ctx.save();const p=Math.min(1,e.y/(canvas.height*.75));ctx.translate(e.x,e.y);ctx.rotate(performance.now()*.004);ctx.globalAlpha=.95;ctx.shadowColor='#ffe46c';ctx.shadowBlur=42;ctx.fillStyle='#fff5ba';ctx.beginPath();ctx.arc(0,0,e.r*(.8+.25*Math.sin(performance.now()*.01)),0,7);ctx.fill();ctx.strokeStyle='#ff4b8b';ctx.lineWidth=6;for(let i=0;i<8;i++){const a=i*.785;ctx.beginPath();ctx.moveTo(Math.cos(a)*e.r,Math.sin(a)*e.r);ctx.lineTo(Math.cos(a)*e.r*1.8,Math.sin(a)*e.r*1.8);ctx.stroke();}ctx.restore();}
  if(e.type==='worldSlash'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle);const hue=(performance.now()*.12)%360;ctx.shadowColor=`hsl(${hue} 100% 70%)`;ctx.shadowBlur=30;ctx.strokeStyle=`hsl(${hue} 100% 75%)`;ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(0,-135);ctx.lineTo(0,135);ctx.stroke();for(let i=0;i<6;i++){const y=(i-2.5)*54;ctx.save();ctx.translate(0,y);ctx.rotate(Math.PI/4);ctx.fillStyle='#090b0e';ctx.strokeStyle=`hsl(${(hue+i*45)%360} 100% 72%)`;ctx.lineWidth=4;ctx.fillRect(-15,-15,30,30);ctx.strokeRect(-15,-15,30,30);ctx.strokeStyle='#87909a';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(-10,-5);ctx.lineTo(10,-5);ctx.moveTo(-10,4);ctx.lineTo(7,4);ctx.stroke();ctx.restore();}ctx.restore();}
  if(e.type==='heianSpin'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(performance.now()*.035);ctx.globalAlpha=e.life/e.maxLife;ctx.strokeStyle='#ffcf73';ctx.shadowColor='#ff3b0a';ctx.shadowBlur=25;ctx.lineWidth=7;for(let i=0;i<4;i++){ctx.beginPath();ctx.arc(0,0,25+i*12,i*.7,i*.7+Math.PI*.85);ctx.stroke();}ctx.restore();}
  if(e.type==='bossBone'){ctx.save();ctx.translate(e.x,e.y);ctx.rotate(e.angle||0);ctx.globalAlpha=e.delay>0?.28:1;ctx.fillStyle=e.delay>0?'#ff536a':'#f1ead7';ctx.shadowColor='#ff3657';ctx.shadowBlur=e.delay>0?12:5;ctx.fillRect(-e.w/2,-e.h/2,e.w,e.h);ctx.fillRect(-e.w,-e.h/2,2*e.w,4);ctx.fillRect(-e.w,e.h/2-4,2*e.w,4);ctx.restore();}
  if(e.type==='chaser'){ctx.save();ctx.globalAlpha=e.delay>0?.3:1;ctx.fillStyle='#ffedf8';ctx.shadowColor='#ff2ec4';ctx.shadowBlur=20;ctx.beginPath();ctx.arc(e.x,e.y,e.r,0,7);ctx.fill();ctx.strokeStyle='#ff53ca';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(e.x-20,e.y);ctx.lineTo(e.x+20,e.y);ctx.moveTo(e.x,e.y-20);ctx.lineTo(e.x,e.y+20);ctx.stroke();ctx.restore();}
  if(e.type==='blue'){ctx.save();ctx.shadowColor='#278cff';ctx.shadowBlur=28;ctx.fillStyle='#268dff';ctx.beginPath();ctx.arc(e.x,e.y,13,0,7);ctx.fill();ctx.strokeStyle='rgba(38,141,255,.18)';ctx.beginPath();ctx.arc(e.x,e.y,180,0,7);ctx.stroke();ctx.restore();}
  if(e.type==='red'){ctx.save();ctx.strokeStyle='#ff3348';ctx.shadowColor='#ff001c';ctx.shadowBlur=22;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x2,e.y2);ctx.stroke();ctx.restore();}
  if(e.type==='purple'){ctx.save();ctx.shadowColor='#a23cff';ctx.shadowBlur=26;ctx.fillStyle='#8a35e8';ctx.beginPath();ctx.arc(e.x,e.y,10,0,7);ctx.fill();ctx.strokeStyle='#d996ff';ctx.lineWidth=1;for(let i=0;i<5;i++){const a=Math.random()*6.28;ctx.beginPath();ctx.moveTo(e.x+Math.cos(a)*10,e.y+Math.sin(a)*10);ctx.lineTo(e.x+Math.cos(a)*20,e.y+Math.sin(a)*20);ctx.stroke();}ctx.restore();}
  if(e.type==='blast'){ctx.save();ctx.globalAlpha=e.life/e.maxLife;ctx.strokeStyle='#ff9a45';ctx.lineWidth=8;ctx.beginPath();ctx.arc(e.x,e.y,95*(1-e.life/e.maxLife),0,7);ctx.stroke();ctx.restore();}
}
function drawSkeleton(e){
  const scale=e.boss?2.5:1,kaisen=e.kind==='kaisen'||e.kind==='kaisenClone',kaisenBoss=e.bossType==='kaisen';
  if(e.secretKing){ctx.save();ctx.globalAlpha=.28+.08*Math.sin(performance.now()*.006);ctx.strokeStyle='#ffe35a';ctx.shadowColor='#ffb300';ctx.shadowBlur=35;ctx.lineWidth=10;ctx.beginPath();ctx.arc(e.x,e.y,e.r+18+Math.sin(performance.now()*.004)*4,0,7);ctx.stroke();ctx.restore();}
  ctx.save();ctx.translate(e.x,e.y);ctx.scale(scale,scale);ctx.fillStyle=e.hit?'#fff':e.secretKing?'#fff1a5':kaisenBoss?'#8cecff':e.boss?'#c8b4ff':kaisen?'#8cecff':'#d8ddd3';ctx.strokeStyle=e.secretKing?'#d29a22':kaisenBoss?'#168ca8':e.boss?'#7555c7':kaisen?'#168ca8':'#697069';ctx.lineWidth=2;
  ctx.beginPath();ctx.arc(0,-5,11,0,7);ctx.fill();ctx.stroke();ctx.fillStyle='#13171c';ctx.beginPath();ctx.arc(-4,-7,2.5,0,7);ctx.arc(4,-7,2.5,0,7);ctx.fill();ctx.strokeStyle=e.hit?'#fff':e.boss?'#c8b4ff':'#d8ddd3';ctx.lineWidth=4;ctx.beginPath();ctx.moveTo(0,5);ctx.lineTo(0,18);ctx.moveTo(-9,10);ctx.lineTo(9,10);ctx.moveTo(0,18);ctx.lineTo(-7,27);ctx.moveTo(0,18);ctx.lineTo(7,27);ctx.stroke();ctx.restore();
  ctx.fillStyle='#ff4f5e';ctx.fillRect(e.x-e.r,e.y-e.r-12,e.r*2,4);ctx.fillStyle=e.secretKing?'#ffe35a':e.boss?'#9b79ff':kaisen?'#55dfff':'#c7ff4a';ctx.fillRect(e.x-e.r,e.y-e.r-12,e.r*2*(e.health/e.maxHealth),4);
  if(kaisen&&!e.boss){ctx.fillStyle='#8cecff';ctx.font='800 9px ui-monospace';ctx.textAlign='center';ctx.fillText(e.kind==='kaisenClone'?'UNSUNG CLONE':'JOHN KAISEN',e.x,e.y-e.r-17);}
  if(e.boss){ctx.fillStyle=e.secretKing?'#ffe35a':kaisenBoss?'#8cecff':e.phase===3?'#ff9b45':e.phase===2?'#ff78dc':'#c8b4ff';ctx.font='900 11px ui-monospace';ctx.textAlign='center';ctx.fillText(e.secretKing?'KING JOHN — GOLDEN PHASE':kaisenBoss?`JOHN KAISEN — PHASE ${e.phase===4?'IV':e.phase===3?'III':e.phase===2?'II':'I'}`:e.phase===3?'KING JOHN — PHASE III':e.phase===2?'KING JOHN — PHASE II':'KING JOHN',e.x,e.y-e.r-18);if(kaisenBoss&&e.bulletHellTime>0){ctx.strokeStyle='#fff';ctx.lineWidth=5;ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(e.x+Math.cos(e.spinAngle)*58,e.y+Math.sin(e.spinAngle)*58);ctx.stroke();}if(kaisenBoss&&e.laserWindup>0){const tx=e.x+Math.cos(e.laserAngle)*1400,ty=e.y+Math.sin(e.laserAngle)*1400;ctx.globalAlpha=.35+.25*Math.sin(performance.now()*.015);ctx.strokeStyle='#45d8ff';ctx.lineWidth=3;ctx.setLineDash([12,10]);ctx.beginPath();ctx.moveTo(e.x,e.y);ctx.lineTo(tx,ty);ctx.stroke();ctx.setLineDash([]);ctx.globalAlpha=1;ctx.fillStyle='#bff7ff';ctx.shadowColor='#00bfff';ctx.shadowBlur=35;ctx.beginPath();ctx.arc(e.x,e.y,12+(3-e.laserWindup)*8,0,7);ctx.fill();ctx.shadowBlur=0;}if(kaisenBoss&&e.invulnerableUntil>performance.now()/1000){ctx.strokeStyle='#66dfff';ctx.lineWidth=6;ctx.beginPath();ctx.arc(e.x,e.y,e.r+12,0,7);ctx.stroke();}}
}
function drawPlayer(){
  const a=Math.atan2(mouse.y-player.y,mouse.x-player.x);ctx.save();ctx.translate(player.x,player.y);
  ctx.globalAlpha=player.invuln>0&&Math.floor(player.invuln*12)%2&&!isPurpleInvulnerable()?.35:1;
  if(['gojo','awakening','sukuna','heian'].includes(state.weapon)){
    ctx.fillStyle=['sukuna','heian'].includes(state.weapon)?'#ffccd3':'white';ctx.shadowColor=state.weapon==='awakening'?'#b34cff':state.weapon==='heian'?'#ff9b35':state.weapon==='sukuna'?'#ff173f':'#d6e9ff';ctx.shadowBlur=state.weapon==='awakening'||state.weapon==='heian'?32:20;ctx.beginPath();ctx.arc(0,0,player.r,0,7);ctx.fill();
    if(state.windup?.type==='awakenPurple'){
      const orbit=performance.now()*.012,spread=10+22*Math.max(0,(state.windup.ends-performance.now()/1000)/2);
      [['#168cff',orbit],['#ff294d',orbit+Math.PI]].forEach(([color,angle])=>{ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=18;ctx.beginPath();ctx.arc(Math.cos(angle)*spread,Math.sin(angle)*spread,7,0,7);ctx.fill();});
    }
    if(state.windup?.type==='heianFusion'){const p=1-Math.max(0,state.windup.ends-performance.now()/1000)/1.2;[-1,1].forEach(side=>{ctx.fillStyle='#ff521c';ctx.shadowColor='#ff2600';ctx.shadowBlur=24;ctx.beginPath();ctx.arc(side*(42-35*p),0,10,0,7);ctx.fill();});}
    if(state.windup?.type==='divineFuga'){ctx.fillStyle='#a9f4ff';ctx.shadowColor='#20cfff';ctx.shadowBlur=35;ctx.beginPath();ctx.arc(0,0,12+(1.5-Math.max(0,state.windup.ends-performance.now()/1000))*12,0,7);ctx.fill();}
  }else{ctx.rotate(a);ctx.fillStyle='#c7ff4a';ctx.beginPath();ctx.arc(0,0,player.r,0,7);ctx.fill();ctx.fillStyle='#eef9d2';ctx.fillRect(7,-4,22,8);ctx.fillStyle='#161b12';ctx.beginPath();ctx.arc(4,-5,2,0,7);ctx.fill();}
  if(player.burnTime>0){ctx.globalAlpha=.8;ctx.fillStyle='#ff5a1f';ctx.shadowColor='#ff2600';ctx.shadowBlur=16;for(let i=0;i<4;i++){const x=-10+i*7,y=10-Math.random()*24;ctx.beginPath();ctx.moveTo(x-4,10);ctx.lineTo(x,y);ctx.lineTo(x+4,10);ctx.fill();}}
  ctx.restore();
}

function loop(time){const dt=Math.min(.033,(time-(lastTime||time))/1000);lastTime=time;update(dt,time);drawFrame();requestAnimationFrame(loop);}
function endGame(win){state.running=false;mouse.down=false;ui.pause.textContent=ui.arenaPause.textContent='Pause';if(win){showLevelMenu();return;}persistentPoints=state.points;persistentOwned=new Set(['pistol']);persistentWeapon='pistol';state.owned=new Set(['pistol']);state.weapon='pistol';saveProgress();ui.overlay.innerHTML=`<div class="overlay-card"><p class="eyebrow">RUN ENDED</p><h2>The Johns got you.</h2><p>Your health reached zero on wave ${state.wave}. Your arsenal was reset, but your Bone Points were saved.</p><div class="control-grid"><div><kbd>${state.points}</kbd><span>bone points saved</span></div><div><kbd>${state.wave}</kbd><span>highest wave reached</span></div></div><button id="playAgain" class="primary-button">Play again</button></div>`;ui.overlay.classList.add('visible');document.getElementById('playAgain').onclick=()=>startLevel(state.level);}
function showLevelMenu(){ui.overlay.innerHTML=`<div class="overlay-card"><p class="eyebrow">LEVEL COMPLETE</p><h2>${state.level===1?'King John defeated!':'Level Two cleared!'}</h2><p>Choose your next challenge.</p><div class="level-select"><button id="levelOne" class="primary-button">Level One</button><button id="levelTwo" class="primary-button">Level Two</button></div></div>`;ui.overlay.classList.add('visible');document.getElementById('levelOne').onclick=()=>startLevel(1);document.getElementById('levelTwo').onclick=()=>startLevel(2);}
function openMainMenu(){state.running=false;mouse.down=false;clearTimeout(nextWaveTimer);ui.pause.textContent=ui.arenaPause.textContent='Pause';ui.overlay.innerHTML='<div class="overlay-card"><p class="eyebrow">MAIN MENU</p><h2>Choose a level</h2><p>Level One features King John. Level Two introduces John Kaisen across 50 stages.</p><div class="level-select"><button id="levelOne" class="primary-button">Level One</button><button id="levelTwo" class="primary-button">Level Two</button></div></div>';ui.overlay.classList.add('visible');document.getElementById('levelOne').onclick=()=>startLevel(1);document.getElementById('levelTwo').onclick=()=>startLevel(2);}
function togglePause(){if(!state.running)return;state.paused=!state.paused;ui.pause.textContent=ui.arenaPause.textContent=state.paused?'Resume':'Pause';if(state.paused){ui.overlay.innerHTML='<div class="overlay-card"><p class="eyebrow">GAME PAUSED</p><h2>Catch your breath.</h2><p>The John Skeletons will wait. Press Escape or Resume to continue.</p><button id="resumeButton" class="primary-button">Resume</button></div>';ui.overlay.classList.add('visible');document.getElementById('resumeButton').onclick=togglePause;}else{ui.overlay.classList.remove('visible');lastTime=performance.now();}}
function updateHUD(){ui.healthText.textContent=`${Math.max(0,Math.ceil(player.health))} / ${player.maxHealth}`;ui.healthBar.style.width=`${Math.max(0,player.health)}%`;ui.healthBar.style.background=player.health<35?'#ff4f5e':'';ui.wave.textContent=state.wave;ui.maxWave.textContent=maxWaveForLevel();const alive=enemies.filter(e=>!e.dead).length;ui.remaining.textContent=alive||(state.level===1&&state.wave===30&&state.bossSpawned?'BOSS':enemyCountForWave(state.wave));ui.points.textContent=Math.floor(state.points);}
function updateShop(){document.querySelectorAll('.weapon').forEach(btn=>{const id=btn.dataset.weapon,w=weapons[id];btn.classList.toggle('selected',state.weapon===id);btn.disabled=!state.owned.has(id)&&state.points<w.cost;btn.querySelector(':scope > strong').textContent=state.owned.has(id)?(state.weapon===id?'EQUIPPED':'OWNED'):w.cost;});abilityBar.style.display=['gojo','awakening','sukuna','heian'].includes(state.weapon)?'flex':'none';updateAbilityBar(performance.now()/1000);}
function updateAbilityBar(now){abilityBar.querySelectorAll('.ability-chip').forEach(chip=>{const type=chip.dataset.a,sukuna=state.weapon==='sukuna',heian=state.weapon==='heian',curse=sukuna||heian;chip.style.display=type==='chant'&&!heian?'none':type==='nuke'&&state.weapon==='gojo'?'none':'';const cooldownKey=curse?{blue:'dismantle',chant:'chant',red:'cleave',purple:'sukunaFuga',void:'worldSlash',nuke:'malevolent'}[type]:type,left=Math.max(0,(state.cooldowns[cooldownKey]||0)-now);chip.classList.toggle('ready',left<=0&&!state.windup);const names=heian?{blue:'Dismantle ×2',chant:`Chant (${state.heianFragments}/3)`,red:'Cleave ×2',purple:'Fuga ×2',void:'World Slash ×2',nuke:'Malevolent Shrine ×2'}:sukuna?{blue:'M1 / Space Dismantle',chant:'',red:'Cleave',purple:'Fuga',void:'World Cutting Slash',nuke:'Malevolent Shrine'}:state.weapon==='awakening'?{blue:'Blue Maximum',red:'Red Maximum',purple:'Purple Maximum',void:'Infinite Void',nuke:'Hollow Purple Nuke'}:{blue:'Lapse Blue',red:'Reversal Red',purple:'Hollow Purple',void:'Infinite Void',nuke:'Hollow Purple Nuke'};const keyLabel=curse&&type==='blue'?'M1':type==='chant'?'Q':{blue:'Q',red:'E',purple:'R',void:'F',nuke:'G'}[type];chip.innerHTML=`<b>${keyLabel}</b>${names[type]||''}${left>0?' '+left.toFixed(1)+'s':''}`;});}
function equip(id){const w=weapons[id];if(!state.owned.has(id)){ui.message.textContent=`Slot ${w.slot} locked — ${w.cost} points`;return;}state.weapon=id;persistentWeapon=id;saveProgress();ui.message.textContent=`[${w.slot}] ${w.name} equipped`;updateShop();}

function skipToStage(){if(!state.running)return;const max=maxWaveForLevel(),answer=prompt(`Skip to which stage? Enter 1 through ${max}.`,String(state.wave));if(answer===null)return;const target=Math.floor(Number(answer));if(!Number.isFinite(target)||target<1||target>max){showBanner(`STAGE MUST BE 1-${max}`);return;}clearTimeout(nextWaveTimer);enemies=[];bullets=[];effects=[];state.wave=target;state.bossSpawned=false;spawnWave();}
function setBonePoints(){const answer=prompt('How many Bone Points do you want?',String(Math.floor(state.points)));if(answer===null)return;const amount=Math.floor(Number(answer));if(!Number.isFinite(amount)||amount<0){showBanner('ENTER A VALID AMOUNT');return;}state.points=amount;persistentPoints=amount;saveProgress();updateHUD();updateShop();showBanner(`${amount} BONE POINTS`);}

function buildEntityDashboard(){
  const entries=[
    ['skeleton','John Skeleton'],['kaisen','John Kaisen'],['kaisenClone','Unsung Clone'],
    ['king-1','King John · Phase I'],['king-2','King John · Phase II'],['king-3','King John · Phase III'],['king-4','King John · Golden Secret'],
    ['kaisen-1','John Kaisen Boss · Phase I'],['kaisen-2','John Kaisen Boss · Phase II'],['kaisen-3','John Kaisen Boss · Phase III'],['kaisen-4','John Kaisen Boss · Phase IV'],['kaisen-5','John Kaisen Boss · Vengeance']
  ];
  ui.entityList.innerHTML=entries.map(([entity,label])=>`<button class="entity-option" type="button" data-entity="${entity}">${label}</button>`).join('');
}
function toggleEntityDashboard(){if(!state.cheats){showBanner('ENTER THE SECRET CODE FIRST');return;}ui.entityDashboard.classList.toggle('open');}
function spawnDashboardEntity(entity){
  if(!state.cheats)return;
  if(entity==='king-1'||entity==='king-2'||entity==='king-3'||entity==='king-4'){
    const before=enemies.length;state.bossSpawned=true;spawnEnemy(true,'skeleton');const e=enemies[before],phase=Number(entity.slice(-1));e.phase=phase;e.health=e.maxHealth=phase===1?1000:phase===2?5000:phase===3?10000:100000;e.secretKing=phase===4;e.damageMultiplier=phase===4?2:1;e.speed=phase===4?86:phase===3?72:phase===2?65:48;e.abilityTimer=1.2;e.boneShotTimer=.4;if(phase===4)showBanner('GOLDEN KING JOHN SPAWNED');else showBanner(`KING JOHN PHASE ${phase} SPAWNED`);
  }else if(entity.startsWith('kaisen-')){
    spawnKaisenBoss();const e=enemies[enemies.length-1],phase=Number(entity.slice(-1));e.phase=Math.min(4,phase);e.health=e.maxHealth=phase===1?5000:phase===2?15000:phase===3?35000:phase===4?75000:100000;e.damageMultiplier=phase===5?1.25:1;e.cooldownMultiplier=phase>=4?1.5:1;e.vengeanceUsed=phase===5;e.vengeanceOrbTimer=5;if(phase>=4)startKaisenDomain(e,true);showBanner(`JOHN KAISEN ${phase===5?'VENGEANCE':`PHASE ${phase}`} SPAWNED`);
  }else{
    const before=enemies.length;spawnEnemy(false,entity);const e=enemies[before];e.x=clamp(player.x+80,30,canvas.width-30);e.y=clamp(player.y+((before%2)?80:-80),30,canvas.height-30);showBanner(`${entity==='kaisenClone'?'UNSUNG CLONE':entity==='kaisen'?'JOHN KAISEN':'JOHN SKELETON'} SPAWNED`);
  }
  updateHUD();
}

document.querySelectorAll('.weapon').forEach(btn=>btn.addEventListener('click',()=>{const id=btn.dataset.weapon,w=weapons[id];if(!state.owned.has(id)){if(state.points<w.cost)return;state.points-=w.cost;state.owned.add(id);persistentPoints=state.points;persistentOwned.add(id);saveProgress();}equip(id);updateHUD();}));
addEventListener('keydown',e=>{if(e.target===ui.codeInput)return;const k=e.key.toLowerCase();if(['arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();if(e.repeat)return;keys[k]=true;if('12345678'.includes(k))equip(slotWeapons[Number(k)-1]);if(k==='escape')togglePause();if(k===' '&&['sukuna','heian'].includes(state.weapon))dismantle();if(k==='q'&&state.weapon==='heian')useHeianChant(performance.now()/1000);else if(k==='q'&&state.weapon!=='sukuna')useAbility('blue',performance.now()/1000);if(k==='e')useAbility('red',performance.now()/1000);if(k==='r')useAbility('purple',performance.now()/1000);if(k==='f')useAbility('void',performance.now()/1000);if(k==='g')useAbility('nuke',performance.now()/1000);if(state.cheats&&k==='v'){Object.keys(state.cooldowns).forEach(type=>state.cooldowns[type]=0);showBanner('COOLDOWNS RESET');}if(state.cheats&&k==='b'){player.health=player.maxHealth;updateHUD();showBanner('HP RESTORED');}if(state.cheats&&k==='c')skipToStage();if(state.cheats&&k==='x')setBonePoints();if(state.cheats&&k==='z')toggleEntityDashboard();});
addEventListener('keyup',e=>keys[e.key.toLowerCase()]=false);
canvas.addEventListener('mousemove',e=>{const r=canvas.getBoundingClientRect();mouse.x=(e.clientX-r.left)*canvas.width/r.width;mouse.y=(e.clientY-r.top)*canvas.height/r.height;});canvas.addEventListener('mousedown',()=>{mouse.down=true;if(['sukuna','heian'].includes(state.weapon))dismantle();});addEventListener('mouseup',()=>mouse.down=false);
ui.codeInput.addEventListener('input',()=>{if(ui.codeInput.value==='Jason is awesome'){cheatsUnlocked=true;state.cheats=true;ui.codeInput.parentElement.classList.add('unlocked');ui.codeStatus.textContent='V RESET / B HEAL / C STAGE / X POINTS / Z SPAWNER';}});
ui.entityList.addEventListener('click',e=>{const button=e.target.closest('.entity-option');if(button)spawnDashboardEntity(button.dataset.entity);});
ui.closeEntityDashboard.onclick=()=>ui.entityDashboard.classList.remove('open');
buildEntityDashboard();
ui.start.onclick=startGame;ui.pause.onclick=togglePause;ui.arenaPause.onclick=togglePause;ui.mainMenu.onclick=openMainMenu;document.getElementById('restartTop').onclick=()=>startLevel(state.level);
resetGame();lastTime=performance.now();requestAnimationFrame(loop);
