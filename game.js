/* Nightfall: John Skeletons — small, dependency-free canvas dungeon run. */
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;

const $ = id => document.getElementById(id);
const ui = {
  menu: $('menuScreen'), game: $('gameScreen'), modalLayer: $('modalLayer'), heroModal: $('heroModal'), guideModal: $('guideModal'), shopModal: $('shopModal'), inventoryModal: $('inventoryModal'), resultModal: $('resultModal'),
  play: $('playButton'), hero: $('heroButton'), guide: $('guideButton'), shop: $('shopButton'), runShop: $('runShopButton'), inventory: $('inventoryButton'), brand: $('brandHome'), menuButton: $('menuButton'), restart: $('restartButton'), pauseTop: $('pauseTop'), resume: $('resumeButton'),
  pauseCard: $('pauseCard'), sound: $('soundButton'), device: $('deviceMode'), codeConsole: $('codeConsole'), codeInput: $('codeInput'), codeStatus: $('codeStatus'), menuPoints: $('menuPoints'), bestTime: $('bestTime'), bestRoom: $('bestRoom'), shopPoints: $('shopPoints'), inventoryPoints: $('inventoryPoints'), shopItems: $('shopItems'), inventoryItems: $('inventoryItems'), shopMessage: $('shopMessage'), heroChoices: $('heroChoices'),
  floorTitle: $('floorTitle'), floorNumber: $('floorNumber'), healthText: $('healthText'), healthBar: $('healthBar'), enemyCount: $('enemyCount'), points: $('pointsText'), dashPips: $('dashPips'), dashText: $('dashText'), roomReadout: $('roomReadout'), runTime: $('runTime'),
  bossBar: $('bossBar'), bossName: $('bossName'), bossHealth: $('bossHealth'), bossHealthText: $('bossHealthText'), arenaMessage: $('arenaMessage'), abilityStrip: $('abilityStrip'), floorLog: $('floorLog'), heroAvatar: $('heroAvatar'), heroName: $('heroName'), heroPerk: $('heroPerk'), weaponName: $('weaponName'), weaponInfo: $('weaponInfo'), tip: $('tipText'),
  resultIcon: $('resultIcon'), resultEyebrow: $('resultEyebrow'), resultTitle: $('resultTitle'), resultCopy: $('resultCopy'), resultCoins: $('resultCoins'), resultFloor: $('resultFloor'), resultBestTime: $('resultBestTime'), resultBestRoom: $('resultBestRoom'), resultButton: $('resultButton'), resultShop: $('resultShopButton'), toast: $('toast'),
  joystick: $('joystick'), joystickKnob: $('joystickKnob'), attackTouch: $('attackTouch'), dashTouch: $('dashTouch')
};

const heroes = {
  gojo: { name: 'Gojo Mode', perk: 'Limitless user · locked until purchased', color: '#d8ecff', accent: '#8bdfff', speed: 245, health: 100, damage: 1 },
  awakening: { name: 'Awakening Mode', perk: 'Maximum Output · locked until purchased', color: '#e6c8ff', accent: '#b26cff', speed: 245, health: 100, damage: 1 },
  sukuna: { name: 'Sukuna Mode', perk: 'King of Curses · locked until purchased', color: '#ffd1d8', accent: '#ff6f86', speed: 245, health: 100, damage: 1 },
  heian: { name: 'Heian Era Mode', perk: 'Ancient form · locked until purchased', color: '#ffe2ad', accent: '#ff9b5f', speed: 238, health: 105, damage: 1 }
};
const weapons = {
  pistol: { name: 'Bone Pistol', info: 'Reliable · 25 damage', cooldown: .28, damage: 25, speed: 680, pellets: 1, spread: 0 },
  repeater: { name: 'Silver Repeater', info: 'Fast · 12 damage', cooldown: .14, damage: 12, speed: 760, pellets: 1, spread: 0 },
  scatter: { name: 'Grave Scattergun', info: 'Five rounds · 10 each', cooldown: .58, damage: 10, speed: 600, pellets: 5, spread: .28 },
  bomb: { name: 'Bone Bomb', info: 'Explosive · 75 damage', cooldown: .9, damage: 75, speed: 390, pellets: 1, spread: 0, explosive: true }
};
const floorNames = ['The Whispering Entry', 'Mosslight Gallery', 'The Long Hall', 'Moonwell Ruins', 'Stage 30 Sanctum', 'Glassbone Causeway', 'The Still Garden', 'Catacomb Overlook', 'The Red Stair', 'John Kaisen’s Throne'];
const floorTips = ['Keep moving. Skeletons aim where you are, not where you will be.', 'Shoot the fast ones first; the room is kinder when it is quiet.', 'A dash through danger is safer than a long walk around it.', 'The purple ability passes through every John in a line.', 'Stage 30 John borrows every trick from the old run. Breathe.', 'The repeater loves crowded rooms.', 'Void pauses the room. Use it to reset your position.', 'Corners are cozy until the bones start moving.', 'Save your nuke for the last cluster.', 'John Kaisen is dramatic. You do not have to be.'];
const floorColors = ['#82dcb0', '#86d6db', '#9cbbfa', '#bda9ff', '#ff9e9e', '#b9a6ff', '#9ed3c8', '#a8b6ce', '#ffb28c', '#ff7894'];
const dungeonRooms = [
  { id: 1, name: 'Heart Chamber', x: 360, y: 300, w: 560, h: 205, labelX: 520, labelY: 405 },
  { id: 2, name: 'Northwest Ossuary', x: 35, y: 35, w: 265, h: 265, labelX: 70, labelY: 78 },
  { id: 3, name: 'North Gallery', x: 330, y: 35, w: 620, h: 265, labelX: 565, labelY: 78 },
  { id: 4, name: 'Northeast Vault', x: 980, y: 35, w: 265, h: 265, labelX: 1000, labelY: 78 },
  { id: 5, name: 'West Crossway', x: 35, y: 335, w: 325, h: 130, labelX: 75, labelY: 400 },
  { id: 6, name: 'East Crossway', x: 920, y: 335, w: 325, h: 130, labelX: 975, labelY: 400 },
  { id: 7, name: 'Southwest Garden', x: 35, y: 500, w: 265, h: 265, labelX: 70, labelY: 735 },
  { id: 8, name: 'South Gallery', x: 330, y: 500, w: 620, h: 265, labelX: 565, labelY: 735 },
  { id: 9, name: 'Southeast Reliquary', x: 980, y: 500, w: 265, h: 265, labelX: 995, labelY: 735 }
];
const ROOM_COUNT = dungeonRooms.length;
const mapObstacles = [
  { x: 300, y: 55, w: 30, h: 235 }, { x: 950, y: 55, w: 30, h: 235 },
  { x: 300, y: 510, w: 30, h: 235 }, { x: 950, y: 510, w: 30, h: 235 },
  { x: 62, y: 305, w: 268, h: 28 }, { x: 950, y: 305, w: 268, h: 28 },
  { x: 62, y: 467, w: 268, h: 28 }, { x: 950, y: 467, w: 268, h: 28 },
  { x: 555, y: 62, w: 170, h: 26 }, { x: 555, y: 712, w: 170, h: 26 },
  { x: 430, y: 115, w: 26, h: 120 }, { x: 824, y: 115, w: 26, h: 120 },
  { x: 430, y: 565, w: 26, h: 120 }, { x: 824, y: 565, w: 26, h: 120 },
  { x: 118, y: 155, w: 125, h: 22 }, { x: 1037, y: 155, w: 125, h: 22 },
  { x: 118, y: 623, w: 125, h: 22 }, { x: 1037, y: 623, w: 125, h: 22 }
];
const shopCatalog = [
  { id: 'life', icon: '♥', name: 'Extra life', desc: 'Return once at 50% vitality.', cost: 45, type: 'life' },
  { id: 'damage', icon: '✦', name: 'Sharpened bones', desc: '+20% damage for every weapon.', cost: 65, type: 'damage' },
  { id: 'dash', icon: '↯', name: 'Soft landing', desc: 'Dash charges refill in 15 seconds.', cost: 55, type: 'dash' },
  { id: 'repeater', icon: '⌁', name: 'Silver repeater', desc: 'A faster bone-pistol sidegrade.', cost: 85, type: 'weapon', weapon: 'repeater' },
  { id: 'scatter', icon: '✣', name: 'Grave scattergun', desc: 'Five close-range bone rounds.', cost: 145, type: 'weapon', weapon: 'scatter' },
  { id: 'bomb', icon: '◉', name: 'Bone Bomb', desc: 'Explosive RPG projectile.', cost: 240, type: 'weapon', weapon: 'bomb' },
  { id: 'gojoMode', icon: '∞', name: 'Gojo Mode', desc: 'Unlock Blue, Red, Purple, and Void.', cost: 500, type: 'mode', mode: 'gojo', requires: ['repeater', 'scatter', 'bomb'] },
  { id: 'awakeningMode', icon: '✹', name: 'Awakening Mode', desc: 'Unlock Maximum Output and Nuke.', cost: 1000, type: 'mode', mode: 'awakening', requires: ['gojo'] },
  { id: 'sukunaMode', icon: '⌁', name: 'Sukuna Mode', desc: 'Unlock Dismantle, Cleave, Fuga, World Slash, Shrine.', cost: 5000, type: 'mode', mode: 'sukuna', requires: ['awakening'] },
  { id: 'heianMode', icon: '♨', name: 'Heian Era Mode', desc: 'Unlock chants and the Heian ability set.', cost: 10000, type: 'mode', mode: 'heian', requires: ['sukuna'] }
];

let save = loadSave();
let state = null;
let player = null;
let enemies = [];
let bullets = [];
let enemyShots = [];
let effects = [];
let particles = [];
let keys = new Set();
let attackHeld = false;
let pointer = { x: W / 2, y: H / 2, active: false };
let joystickVector = { x: 0, y: 0 };
let toastTimer = 0;
let announceTimer = 0;
let lastFrame = performance.now();

function loadSave() {
  try {
    const data = JSON.parse(localStorage.getItem('nightfallSkeletons') || '{}');
    return { coins: Number(data.coins) || 0, hero: heroes[data.hero] ? data.hero : 'gojo', weapon: data.weapon === null ? null : (weapons[data.weapon] ? data.weapon : 'pistol'), owned: Array.isArray(data.owned) ? data.owned : [], damage: !!data.damage, dash: !!data.dash, powerMode: ['none', 'gojo', 'awakening', 'sukuna', 'heian'].includes(data.powerMode) ? data.powerMode : 'none', mode: ['auto', 'phone', 'laptop'].includes(data.mode) ? data.mode : 'auto', admin: !!data.admin, bestTime: Number.isFinite(Number(data.bestTime)) && Number(data.bestTime) > 0 ? Number(data.bestTime) : null, bestRoom: Number(data.bestRoom) || 0 };
  } catch { return { coins: 0, hero: 'gojo', weapon: 'pistol', owned: [], damage: false, dash: false, powerMode: 'none', mode: 'auto', admin: false, bestTime: null, bestRoom: 0 }; }
}
function persist() { try { localStorage.setItem('nightfallSkeletons', JSON.stringify(save)); } catch {} }
function clamp(v, min, max) { return Math.max(min, Math.min(max, v)); }
function dist(a, b, c, d) { return Math.hypot(a - c, b - d); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function angleDiff(a, b) { return Math.atan2(Math.sin(a - b), Math.cos(a - b)); }
function formatRunTime(seconds) { const total = Math.max(0, Math.floor(Number(seconds) || 0)); return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`; }
function formatRoomDepth(depth) { if (!depth) return '—'; const value = Math.max(1, Number(depth)); const floor = Math.floor((value - 1) / ROOM_COUNT) + 1; const room = ((value - 1) % ROOM_COUNT) + 1; return `F${String(floor).padStart(2, '0')} · R${String(room).padStart(2, '0')}`; }
function roomAt(x, y) { return dungeonRooms.find(room => x >= room.x && x <= room.x + room.w && y >= room.y && y <= room.y + room.h) || dungeonRooms[0]; }
function updateRoomProgress() { if (!state || !player) return; const room = roomAt(player.x, player.y); const changed = state.room !== room.id; state.room = room.id; state.roomName = room.name; const depth = (state.floor - 1) * ROOM_COUNT + room.id; if (depth > (state.highestRoom || 0)) { state.highestRoom = depth; if (depth > save.bestRoom) { save.bestRoom = depth; persist(); updateMenu(); } } if (changed && state.running) announce(`ROOM ${String(room.id).padStart(2, '0')} · ${room.name.toUpperCase()}`, 900); }

function setScreen(screen) {
  ui.menu.classList.toggle('hidden', screen !== 'menu');
  ui.game.classList.toggle('hidden', screen !== 'game');
  if (screen === 'menu') { if (state) state.running = false; closeModals(); updateMenu(); }
}
function openModal(id) { if (state?.running && ['shopModal', 'inventoryModal'].includes(id)) { state.paused = true; state.modalPaused = true; } ui.modalLayer.classList.remove('hidden'); [ui.heroModal, ui.guideModal, ui.shopModal, ui.inventoryModal, ui.resultModal].forEach(m => m.classList.toggle('hidden', m.id !== id)); if (id === 'shopModal') renderShop(); if (id === 'inventoryModal') renderInventory(); }
function closeModals() { if (state?.modalPaused) { state.paused = false; state.modalPaused = false; } ui.modalLayer.classList.add('hidden'); [ui.heroModal, ui.guideModal, ui.shopModal, ui.inventoryModal, ui.resultModal].forEach(m => m.classList.add('hidden')); }
function showToast(text) { ui.toast.textContent = text; ui.toast.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => ui.toast.classList.remove('show'), 2200); }
function announce(text, duration = 1700) { ui.arenaMessage.textContent = text; ui.arenaMessage.classList.add('show'); clearTimeout(announceTimer); announceTimer = setTimeout(() => ui.arenaMessage.classList.remove('show'), duration); }
function updateMenu() { ui.menuPoints.textContent = save.coins; ui.shopPoints.textContent = save.coins; if (ui.bestTime) ui.bestTime.textContent = save.bestTime == null ? '—' : formatRunTime(save.bestTime); if (ui.bestRoom) ui.bestRoom.textContent = formatRoomDepth(save.bestRoom); }
function updateAdminUI() { if (!ui.codeConsole) return; ui.codeConsole.classList.toggle('unlocked', !!save.admin); ui.codeStatus.textContent = save.admin ? 'ADMIN ACTIVE · V HEAL / B COOLDOWNS / C FLOOR / X COINS / Z HELP' : 'ADMIN LOCKED'; ui.codeInput.value = save.admin ? 'Jason is awesome' : ''; }
function selectedHero() { return heroes[save.hero]; }
function modeOwned(id) { return !!save.admin || save.owned.includes(id) || save.powerMode === id; }
function itemUnlocked(item) { return !!save.admin || !item.requires || item.requires.every(id => save.owned.includes(id)); }

function renderHeroChoices() {
  ui.heroChoices.innerHTML = Object.entries(heroes).map(([id, hero]) => { const owned = modeOwned(id); return `<button class="hero-choice ${save.hero === id ? 'selected' : ''} ${owned ? '' : 'locked'}" data-hero="${id}" ${owned ? '' : 'aria-disabled="true"'}><span class="choice-art" style="color:${hero.color};background:${hero.color}22">${owned ? '✦' : '🔒'}</span><span><b>${hero.name}</b><small>${owned ? hero.perk.replace('locked until purchased', 'ready') : 'Locked · buy this mode in the armory'}</small></span></button>`; }).join('');
  ui.heroChoices.querySelectorAll('[data-hero]').forEach(btn => btn.addEventListener('click', () => { const id = btn.dataset.hero; if (!modeOwned(id)) { showToast('Earn bone coins, then buy this mode in the armory.'); return; } save.hero = id; persist(); renderHeroChoices(); updateLoadout(); }));
}
function renderShop() {
  updateMenu();
  ui.shopItems.innerHTML = shopCatalog.map(item => {
    const owned = item.type === 'weapon' ? save.owned.includes(item.weapon) : item.type === 'mode' ? modeOwned(item.mode) : item.type === 'life' ? save.owned.includes('life') : (item.type === 'damage' ? save.damage : item.type === 'dash' ? save.dash : false);
    const unlocked = itemUnlocked(item); const active = item.type === 'weapon' ? state?.weapon === item.weapon : item.type === 'mode' ? save.powerMode === item.mode : false;
    const label = !unlocked && !owned ? 'LOCKED' : owned ? ((item.type === 'weapon' || item.type === 'mode') ? (active ? 'EQUIPPED' : 'EQUIP') : 'OWNED') : `◆ ${item.cost}`;
    const disabled = item.type === 'mode' || item.type === 'weapon' ? (!unlocked || (!owned && save.coins < item.cost)) : (owned || save.coins < item.cost);
    return `<div class="shop-item"><span class="item-icon">${item.icon}</span><div><b>${item.name}</b><small>${item.desc}${!unlocked && !owned ? ' · Buy the earlier gear first.' : ''}</small></div><button class="shop-buy" data-buy="${item.id}" ${disabled ? 'disabled' : ''}>${label}</button></div>`;
  }).join('');
  ui.shopItems.querySelectorAll('[data-buy]').forEach(btn => btn.addEventListener('click', () => buyItem(btn.dataset.buy)));
}
function renderInventory() {
  if (!ui.inventoryItems) return;
  ui.inventoryPoints.textContent = save.coins;
  const activeWeapon = state?.weapon ?? save.weapon;
  const weaponRows = ['pistol', 'repeater', 'scatter', 'bomb'].filter(id => id === 'pistol' || save.owned.includes(id)).map(id => { const w = weapons[id]; const active = activeWeapon === id; return `<div class="inventory-row"><span class="inventory-icon">♢</span><div><b>${w.name}</b><small>${w.info}</small></div><button class="inventory-equip ${active ? 'active' : ''}" data-equip-type="weapon" data-equip="${active ? 'none' : id}">${active ? 'UNEQUIP' : 'EQUIP'}</button></div>`; }).join('');
  const modeRows = ['gojo', 'awakening', 'sukuna', 'heian'].filter(id => modeOwned(id)).map(id => { const hero = heroes[id]; const active = (state?.powerMode || save.powerMode) === id; return `<div class="inventory-row"><span class="inventory-icon">✦</span><div><b>${hero.name}</b><small>${hero.perk.replace('locked until purchased', 'ready')}</small></div><button class="inventory-equip ${active ? 'active' : ''}" data-equip-type="mode" data-equip="${id}">${active ? 'EQUIPPED' : 'EQUIP'}</button></div>`; }).join('');
  const powerRows = `<div class="inventory-row"><span class="inventory-icon">♥</span><div><b>Extra life</b><small>${save.owned.includes('life') ? 'Will trigger automatically at zero vitality.' : 'Not owned'}</small></div><span class="inventory-count">${save.owned.includes('life') ? 'READY' : '—'}</span></div><div class="inventory-row"><span class="inventory-icon">✦</span><div><b>Sharpened bones</b><small>${save.damage ? '+20% weapon damage active.' : 'Not owned'}</small></div><span class="inventory-count">${save.damage ? 'ACTIVE' : '—'}</span></div><div class="inventory-row"><span class="inventory-icon">↯</span><div><b>Soft landing</b><small>${save.dash ? '15 second dash recharge active.' : 'Not owned'}</small></div><span class="inventory-count">${save.dash ? 'ACTIVE' : '—'}</span></div>`;
  ui.inventoryItems.innerHTML = `<div class="inventory-section">WEAPONS</div>${weaponRows}<div class="inventory-section">MODES</div>${modeRows || '<p class="modal-note">No modes unlocked yet. Earn coins and visit the shop.</p>'}<div class="inventory-section">POWER-UPS</div>${powerRows}`;
  ui.inventoryItems.querySelectorAll('[data-equip]').forEach(btn => btn.addEventListener('click', () => equipInventory(btn.dataset.equipType, btn.dataset.equip)));
}
function equipInventory(type, id) {
  if (type === 'weapon' && id === 'none') { state.weapon = null; save.weapon = null; persist(); updateLoadout(); renderInventory(); renderShop(); updateHUD(); showToast('Weapon unequipped.'); return; }
  if (type === 'weapon' && (id === 'pistol' || save.owned.includes(id))) { state.weapon = id; save.weapon = id; persist(); updateLoadout(); renderInventory(); renderShop(); updateHUD(); showToast(`${weapons[id].name} equipped.`); }
  if (type === 'mode' && modeOwned(id)) { state.powerMode = id; save.powerMode = id; save.hero = id; persist(); updateLoadout(); renderInventory(); renderShop(); updateHUD(); showToast(`${heroes[id].name} equipped.`); }
}
function buyItem(id) {
  const item = shopCatalog.find(x => x.id === id); if (!item) return;
  const owned = item.type === 'weapon' ? save.owned.includes(item.weapon) : item.type === 'mode' ? modeOwned(item.mode) : item.type === 'life' ? save.owned.includes('life') : (item.type === 'damage' ? save.damage : item.type === 'dash' ? save.dash : false);
  if (!itemUnlocked(item) && !save.admin) { showToast('Buy the earlier gear first.'); return; }
  if (item.type === 'weapon' && owned) { save.weapon = item.weapon; if (state) state.weapon = item.weapon; persist(); renderShop(); updateLoadout(); updateHUD(); showToast(`${item.name} equipped.`); return; }
  if (item.type === 'mode' && owned) { save.powerMode = item.mode; save.hero = item.mode; if (state) state.powerMode = item.mode; persist(); renderShop(); renderHeroChoices(); updateLoadout(); updateHUD(); showToast(`${item.name} equipped.`); return; }
  if (owned && !save.admin) { showToast(`${item.name} is already owned.`); return; }
  if (save.coins < item.cost) { showToast(`You need ${item.cost - save.coins} more bone coins.`); return; }
  save.coins -= item.cost;
  if (item.type === 'life') { if (!save.owned.includes('life')) save.owned.push('life'); if (state) state.extraLife = true; }
  if (item.type === 'weapon') { save.owned.push(item.weapon); save.weapon = item.weapon; if (state) state.weapon = item.weapon; }
  if (item.type === 'mode') { save.owned.push(item.mode); save.powerMode = item.mode; save.hero = item.mode; if (state) state.powerMode = item.mode; }
  if (item.type === 'damage') { save.damage = true; if (state && player) player.damage = selectedHero().damage * 1.2; }
  if (item.type === 'dash') save.dash = true;
  persist(); renderShop(); updateLoadout(); showToast(`${item.name} added to your run.`);
}
function updateLoadout() {
  const hero = selectedHero(); const equippedWeapon = state ? state.weapon : save.weapon; const weapon = equippedWeapon ? weapons[equippedWeapon] : null;
  ui.heroAvatar.textContent = '✦'; ui.heroAvatar.style.background = hero.color; ui.heroAvatar.style.color = '#142119'; ui.heroName.textContent = hero.name; ui.heroPerk.textContent = save.powerMode === 'none' ? hero.perk : `${hero.name} · ${save.powerMode} equipped`;
  ui.weaponName.textContent = weapon ? weapon.name : 'No weapon equipped'; ui.weaponInfo.textContent = weapon ? (save.damage ? `${weapon.info} · sharpened` : weapon.info) : 'Unequipped · abilities still available'; ui.tip.textContent = floorTips[(state?.floor || 1) - 1];
}
function updateDeviceMode() { const detectedPhone = matchMedia('(pointer: coarse)').matches || innerWidth < 700; const phone = save.mode === 'phone' || (save.mode === 'auto' && detectedPhone); const laptop = save.mode === 'laptop' || (save.mode === 'auto' && !detectedPhone); ui.device.textContent = save.mode === 'auto' ? `AUTO · ${phone ? 'PHONE' : 'LAPTOP'}` : `${phone ? 'PHONE' : 'LAPTOP'} MODE`; document.body.classList.toggle('phone-mode', phone); document.body.classList.toggle('laptop-mode', laptop); }

function createState(floor, continueRun = false) {
  const hero = selectedHero();
  const previous = continueRun && state ? state : null;
  state = { floor, running: true, paused: false, result: null, floorCoins: 0, lastShot: -99, shake: 0, voidTimer: 0, nuke: null, ability: { blue: 0, red: 0, purple: 0, void: 0, nuke: 0 }, dashCharges: 3, dashCooldown: 0, log: [], sound: true, boss: null, clearShown: false, extraLife: save.owned.includes('life'), weapon: save.weapon === null ? null : (save.weapon || 'pistol'), powerMode: save.powerMode || 'none', startedAt: previous?.startedAt ?? performance.now() / 1000, elapsed: previous?.elapsed ?? 0, room: 1, roomName: dungeonRooms[0].name, highestRoom: previous?.highestRoom ?? 1 };
  player = { x: W / 2, y: H / 2, r: 15, health: hero.health, maxHealth: hero.health, speed: hero.speed, damage: hero.damage * (save.damage ? 1.2 : 1), invuln: 0, lastHit: 0, heal: 0 };
  enemies = []; bullets = []; enemyShots = []; effects = []; particles = []; attackHeld = false; joystickVector = { x: 0, y: 0 }; pointer = { x: W / 2, y: H / 2, active: false };
  spawnFloor(floor); updateRoomProgress(); updateHUD(); updateLoadout();
}
function startRun() { closeModals(); setScreen('game'); createState(1); }
function spawnFloor(floor) {
  const normalCount = 3 + floor * 2;
  if (floor === 5) {
    state.boss = spawnEnemy('stage30', W / 2, 105); enemies.push(state.boss); for (let i = 0; i < 7; i++) enemies.push(spawnEnemy(i % 3 === 0 ? 'shooter' : 'grunt'));
    announce('STAGE 30 JOHN · SANCTUM OPEN', 2200);
  } else if (floor === 10) {
    state.boss = spawnEnemy('kaisen', W / 2, 105); enemies.push(state.boss); for (let i = 0; i < 8; i++) enemies.push(spawnEnemy(i % 2 ? 'charger' : 'shooter'));
    announce('JOHN KAISEN · THE FINAL THRONE', 2400);
  } else {
    for (let i = 0; i < normalCount; i++) { const roll = Math.random(); enemies.push(spawnEnemy(floor >= 4 && roll < .2 ? 'brute' : floor >= 2 && roll < .45 ? 'shooter' : floor >= 3 && roll < .65 ? 'charger' : 'grunt')); }
    announce(`FLOOR ${String(floor).padStart(2, '0')} · ${floorNames[floor - 1]}`, 1800);
  }
  enemies.forEach(e => { particlesBurst(e.x, e.y, e.color, e.boss ? 18 : 7, e.boss ? 120 : 60); });
  effects.push({ type: 'spawnRing', x: player.x, y: player.y, radius: 30, life: .75 });
  state.log.push({ floor, text: floor === 5 ? 'Stage 30 John arrived' : floor === 10 ? 'John Kaisen arrived' : `${enemies.length} Johns in the room` });
  renderFloorLog();
}
function spawnEnemy(kind, x, y) {
  const edge = () => { const side = Math.floor(Math.random() * 4); return side === 0 ? { x: 35 + Math.random() * (W - 70), y: 25 } : side === 1 ? { x: W - 25, y: 35 + Math.random() * (H - 70) } : side === 2 ? { x: 35 + Math.random() * (W - 70), y: H - 25 } : { x: 25, y: 35 + Math.random() * (H - 70) }; };
  const p = x == null ? edge() : { x, y };
  const floor = state?.floor || 1;
  const defs = {
    grunt: { r: 16, hp: 55 + floor * 12, speed: 55 + floor * 2, damage: 10, color: '#c6d0d9', score: 4 },
    shooter: { r: 15, hp: 44 + floor * 10, speed: 40 + floor, damage: 8, color: '#ffbd91', score: 5 },
    charger: { r: 17, hp: 68 + floor * 15, speed: 48 + floor * 2, damage: 16, color: '#d8a9ff', score: 6 },
    brute: { r: 24, hp: 180 + floor * 32, speed: 27 + floor, damage: 22, color: '#ff9ca5', score: 10 },
    stage30: { r: 40, hp: 2500, speed: 49, damage: 25, color: '#ff8b8f', score: 90, boss: true, name: 'STAGE 30 JOHN' },
    kaisen: { r: 47, hp: 6500, speed: 58, damage: 32, color: '#ff5e85', score: 220, boss: true, name: 'JOHN KAISEN' }
  }[kind];
  return { kind, x: p.x, y: p.y, ...defs, maxHp: defs.hp, hit: 0, dead: false, attack: 1.3 + Math.random(), touchDamage: 0, pattern: 0, charge: 0, shoot: 1 + Math.random(), phase: 1, flash: 0 };
}

function circleHitsRect(x, y, r, rect) { const cx = clamp(x, rect.x, rect.x + rect.w), cy = clamp(y, rect.y, rect.y + rect.h); return dist(x, y, cx, cy) < r; }
function moveAroundMap(entity, dx, dy) { const nx = clamp(entity.x + dx, entity.r + 26, W - entity.r - 26); if (!mapObstacles.some(rect => circleHitsRect(nx, entity.y, entity.r, rect))) entity.x = nx; const ny = clamp(entity.y + dy, entity.r + 26, H - entity.r - 26); if (!mapObstacles.some(rect => circleHitsRect(entity.x, ny, entity.r, rect))) entity.y = ny; }
function update(dt, now) {
  if (!state || !state.running || state.paused || state.result) return;
  state.elapsed += dt;
  state.shake = Math.max(0, state.shake - dt * 22); player.invuln = Math.max(0, player.invuln - dt); player.heal = Math.max(0, player.heal - dt);
  Object.keys(state.ability).forEach(k => state.ability[k] = Math.max(0, state.ability[k] - dt));
  if (state.voidTimer > 0) state.voidTimer = Math.max(0, state.voidTimer - dt);
  if (state.dashCooldown > 0) { state.dashCooldown -= dt; if (state.dashCooldown <= 0) { state.dashCharges = 3; announce('DASH CHARGES READY', 1200); } }
  const move = movementVector(); if (Math.hypot(move.x, move.y) > .01) moveAroundMap(player, move.x * player.speed * dt, move.y * player.speed * dt); updateRoomProgress();
  if (attackHeld || keys.has(' ') || keys.has('enter')) shoot(now);
  if (state.nuke) { state.nuke.timer -= dt; if (state.nuke.timer <= 0) detonateNuke(); }
  updatePlayerBullets(dt); updateEnemyShots(dt); updateEnemies(dt, now); updateEffects(dt); updateParticles(dt); checkFloorClear(); updateHUD();
}
function movementVector() { let x = joystickVector.x, y = joystickVector.y; if (keys.has('a') || keys.has('arrowleft')) x -= 1; if (keys.has('d') || keys.has('arrowright')) x += 1; if (keys.has('w') || keys.has('arrowup')) y -= 1; if (keys.has('s') || keys.has('arrowdown')) y += 1; const len = Math.hypot(x, y) || 1; return { x: x / len, y: y / len }; }
function shoot(now) { if (!state.weapon) return; const weapon = weapons[state.weapon]; if (!weapon || now - state.lastShot < weapon.cooldown) return; state.lastShot = now; let target = aimTarget(); if (!target) return; const base = Math.atan2(target.y - player.y, target.x - player.x); for (let i = 0; i < weapon.pellets; i++) { const a = base + (i - (weapon.pellets - 1) / 2) * weapon.spread; bullets.push({ x: player.x + Math.cos(a) * 17, y: player.y + Math.sin(a) * 17, vx: Math.cos(a) * weapon.speed, vy: Math.sin(a) * weapon.speed, r: weapon.pellets > 1 ? 3 : 4, life: 1.5, damage: weapon.damage * player.damage, trail: [] }); } particlesBurst(player.x + Math.cos(base) * 18, player.y + Math.sin(base) * 18, '#d9f6df', 4, 55); }
function aimTarget() { const live = enemies.filter(e => !e.dead); if (!live.length) return null; if (pointer.active) return pointer; return live.reduce((a, b) => dist(player.x, player.y, a.x, a.y) < dist(player.x, player.y, b.x, b.y) ? a : b); }
 function dash() { if (!state?.running || state.paused || state.result || state.dashCharges <= 0) { if (state?.dashCharges === 0) showToast(`Dash recharging · ${Math.ceil(state.dashCooldown)}s`); return; } const move = movementVector(); let x = move.x, y = move.y; if (Math.hypot(x, y) < .1) { const target = aimTarget(); const a = target ? Math.atan2(target.y - player.y, target.x - player.x) : 0; x = Math.cos(a); y = Math.sin(a); } const from = { x: player.x, y: player.y }; moveAroundMap(player, x * 145, y * 145); player.invuln = .42; state.dashCharges--; effects.push({ type: 'dash', x: from.x, y: from.y, x2: player.x, y2: player.y, life: .35 }); particlesBurst(player.x, player.y, selectedHero().color, 16, 150); if (state.dashCharges === 0) { state.dashCooldown = save.dash ? 15 : 20; announce('DASH EMPTY · RECHARGING', 1100); } }

function useAbility(type) {
  if (!state?.running || state.paused || state.result || state.ability[type] > 0) return;
  if (state.powerMode === 'none') { showToast('Bone Pistol equipped. Unlock a mode in the armory first.'); return; }
  const target = aimTarget(); const mode = state.powerMode; const damage = player.damage * (mode === 'awakening' ? 1.35 : 1);
  if (mode === 'sukuna' || mode === 'heian') { useSukunaStyleAbility(type, target, mode === 'heian' ? 1.8 : 1); return; }
  if (type === 'blue') { state.ability.blue = 5; effects.push({ type: 'blue', x: player.x, y: player.y, life: .45, radius: 210 }); enemies.forEach(e => { if (!e.dead && dist(player.x, player.y, e.x, e.y) < 210) { const a = Math.atan2(player.y - e.y, player.x - e.x); e.x += Math.cos(a) * 65; e.y += Math.sin(a) * 65; damageEnemy(e, 42 * damage); } }); announce('LAPSE BLUE', 900); }
  if (type === 'red') { state.ability.red = 7; effects.push({ type: 'red', x: player.x, y: player.y, life: .5, radius: 135 }); enemies.forEach(e => { if (!e.dead && dist(player.x, player.y, e.x, e.y) < 135) damageEnemy(e, 75 * damage); }); state.shake = 10; announce('REVERSAL RED', 900); }
  if (type === 'purple') { state.ability.purple = 15; const a = target ? Math.atan2(target.y - player.y, target.x - player.x) : 0; effects.push({ type: 'purple', x: player.x, y: player.y, angle: a, life: .55, length: 880 }); enemies.forEach(e => { if (!e.dead && lineDistance(e.x, e.y, player.x, player.y, player.x + Math.cos(a) * 880, player.y + Math.sin(a) * 880) < e.r + 23) damageEnemy(e, 165 * damage); }); state.shake = 18; announce('HOLLOW PURPLE', 1000); }
  if (type === 'void') { state.ability.void = 30; state.voidTimer = 4; effects.push({ type: 'void', x: player.x, y: player.y, life: 1.2, radius: 230 }); announce('INFINITE VOID', 1100); }
  if (type === 'nuke') { state.ability.nuke = 40; const x = target?.x ?? player.x, y = target?.y ?? player.y; state.nuke = { x, y, timer: .7 }; effects.push({ type: 'nukeCharge', x, y, life: .8, radius: 34 }); announce('PURPLE NUCLEUS', 900); }
}
function useSukunaStyleAbility(type, target, multiplier) {
  const a = target ? Math.atan2(target.y - player.y, target.x - player.x) : 0;
  const tint = multiplier > 1 ? '#ffbd62' : '#ff526f';
  if (type === 'blue') { state.ability.blue = 4; const length = 190; effects.push({ type: 'sukunaSlash', x: player.x, y: player.y, angle: a, length, width: 34, life: .34, tint }); enemies.forEach(e => { if (!e.dead && lineDistance(e.x, e.y, player.x, player.y, player.x + Math.cos(a) * length, player.y + Math.sin(a) * length) < e.r + 22) damageEnemy(e, 150 * multiplier * player.damage); }); announce('DISMANTLE', 800); }
  if (type === 'red') { state.ability.red = 7; const radius = 155; effects.push({ type: 'sukunaCleave', x: player.x, y: player.y, radius, life: .42, tint }); enemies.forEach(e => { if (!e.dead && dist(player.x, player.y, e.x, e.y) < radius) damageEnemy(e, 190 * multiplier * player.damage); }); state.shake = 10; announce('CLEAVE', 800); }
  if (type === 'purple') { state.ability.purple = 15; const x = target?.x ?? player.x, y = target?.y ?? player.y, radius = 125; effects.push({ type: 'fugaBlast', x, y, radius, life: .7, tint }); enemies.forEach(e => { if (!e.dead && dist(x, y, e.x, e.y) < radius) damageEnemy(e, 300 * multiplier * player.damage); }); particlesBurst(x, y, tint, 24, 180); state.shake = 15; announce(multiplier > 1 ? 'DIVINE FUGA' : 'FUGA', 900); }
  if (type === 'void') { state.ability.void = 22; const length = 1050; effects.push({ type: 'worldSlash', x: player.x, y: player.y, angle: a, length, width: 72, life: .55, tint }); enemies.forEach(e => { if (!e.dead && lineDistance(e.x, e.y, player.x, player.y, player.x + Math.cos(a) * length, player.y + Math.sin(a) * length) < e.r + 50) damageEnemy(e, 650 * multiplier * player.damage); }); state.shake = 22; announce(multiplier > 1 ? 'CHANTED WORLD SLASH' : 'WORLD SLASH', 900); }
  if (type === 'nuke') { state.ability.nuke = 30; const radius = multiplier > 1 ? 360 : 290; effects.push({ type: 'shrine', x: player.x, y: player.y, radius, life: multiplier > 1 ? 10 : 7, tick: 0, damage: 90 * multiplier * player.damage, tint }); announce(multiplier > 1 ? 'HEIAN MALEVOLENT SHRINE' : 'MALEVOLENT SHRINE', 1000); state.shake = 20; }
}
function detonateNuke() { if (!state.nuke) return; const { x, y } = state.nuke; state.nuke = null; effects.push({ type: 'nuke', x, y, life: .75, radius: 190 }); enemies.forEach(e => { if (!e.dead && dist(x, y, e.x, e.y) < 190) damageEnemy(e, 460 * player.damage); }); enemyShots = enemyShots.filter(s => dist(x, y, s.x, s.y) > 190); state.shake = 26; particlesBurst(x, y, '#c3bdff', 40, 250); announce('HOLLOW PURPLE NUKE', 1100); }

function updatePlayerBullets(dt) { bullets.forEach(b => { b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; b.trail.push({ x: b.x, y: b.y, life: .18 }); b.trail.forEach(t => t.life -= dt); b.trail = b.trail.filter(t => t.life > 0); enemies.forEach(e => { if (!b.dead && !e.dead && dist(b.x, b.y, e.x, e.y) < b.r + e.r) { b.dead = true; damageEnemy(e, b.damage); particlesBurst(b.x, b.y, '#d9f6df', 4, 50); } }); }); bullets = bullets.filter(b => !b.dead && b.life > 0 && b.x > -40 && b.x < W + 40 && b.y > -40 && b.y < H + 40); }
function updateEnemyShots(dt) { enemyShots.forEach(s => { if (state.voidTimer <= 0 && s.homing) { const desired = Math.atan2(player.y - s.y, player.x - s.x); s.angle += clamp(angleDiff(desired, s.angle), -2.2 * dt, 2.2 * dt); s.vx = Math.cos(s.angle) * s.speed; s.vy = Math.sin(s.angle) * s.speed; } if (state.voidTimer <= 0) { s.x += s.vx * dt; s.y += s.vy * dt; } s.life -= dt; if (!s.hit && dist(s.x, s.y, player.x, player.y) < s.r + player.r) { s.hit = true; if (hurtPlayer(s.damage)) s.life = 0; } }); enemyShots = enemyShots.filter(s => s.life > 0 && !s.hit && s.x > -100 && s.x < W + 100 && s.y > -100 && s.y < H + 100); }
function updateEnemies(dt, now) {
  enemies.forEach(e => {
    if (e.dead) return; const previous = { x: e.x, y: e.y }; e.hit = Math.max(0, e.hit - dt); e.flash = Math.max(0, e.flash - dt); if (state.voidTimer > 0) return;
    const a = Math.atan2(player.y - e.y, player.x - e.x); const d = dist(player.x, player.y, e.x, e.y);
    if (e.boss) updateBoss(e, dt, now, a, d); else { if (e.kind === 'shooter') { if (d > 250) { e.x += Math.cos(a) * e.speed * dt; e.y += Math.sin(a) * e.speed * dt; } else if (d < 150) { e.x -= Math.cos(a) * e.speed * .8 * dt; e.y -= Math.sin(a) * e.speed * .8 * dt; } e.shoot -= dt; if (e.shoot <= 0) { e.shoot = 1.8 - Math.min(.6, state.floor * .03); fireBone(e, a, 260, 8); } } else if (e.kind === 'charger') { e.x += Math.cos(a) * e.speed * dt; e.y += Math.sin(a) * e.speed * dt; e.attack -= dt; if (e.attack <= 0 && d < 320) { e.charge = .65; e.attack = 3.3; } if (e.charge > 0) { e.charge -= dt; e.x += Math.cos(a) * 210 * dt; e.y += Math.sin(a) * 210 * dt; } } else { e.x += Math.cos(a) * e.speed * dt; e.y += Math.sin(a) * e.speed * dt; } }
    if (mapObstacles.some(rect => circleHitsRect(e.x, e.y, e.r, rect))) { e.x = previous.x; e.y = previous.y; } e.x = clamp(e.x, e.r, W - e.r); e.y = clamp(e.y, e.r, H - e.r);
    if (d < e.r + player.r + 2) { e.touchDamage -= dt; if (e.touchDamage <= 0) { hurtPlayer(e.damage); e.touchDamage = e.boss ? .32 : .48; } } else e.touchDamage = 0;
  });
}
function updateBoss(e, dt, now, a, d) {
  e.attack -= dt; e.shoot -= dt; e.phase = e.hp < e.maxHp * .5 ? 2 : 1;
  if (e.kind === 'kaisen' && e.hp < e.maxHp * .25) e.phase = 3;
  if (e.charge > 0) { e.charge -= dt; e.x += Math.cos(e.chargeAngle) * (e.kind === 'kaisen' ? 440 : 300) * dt; e.y += Math.sin(e.chargeAngle) * (e.kind === 'kaisen' ? 440 : 300) * dt; return; }
  const desiredDist = e.kind === 'kaisen' ? 210 : 170; if (d > desiredDist) { e.x += Math.cos(a) * e.speed * dt; e.y += Math.sin(a) * e.speed * dt; } else if (d < 120) { e.x -= Math.cos(a) * e.speed * .6 * dt; e.y -= Math.sin(a) * e.speed * .6 * dt; }
  if (e.shoot <= 0) { e.shoot = e.kind === 'kaisen' ? 1.1 : 1.5; fireBone(e, a, e.kind === 'kaisen' ? 330 : 270, e.kind === 'kaisen' ? 12 : 9); }
  if (e.attack <= 0) { e.attack = e.kind === 'kaisen' ? (e.phase === 3 ? 2.6 : 3.8) : 3.2; const pattern = e.kind === 'kaisen' ? ['clones', 'bullet', 'laser', 'domain', 'barrage'][e.pattern++ % 5] : ['spear', 'expansion', 'chaser', 'fuga'][e.pattern++ % 4]; bossAbility(e, pattern, a); }
}
function bossAbility(e, pattern, a) {
  if (pattern === 'spear') { announce('BONE SPEAR', 850); for (let i = 0; i < 14; i++) fireBone(e, i / 14 * Math.PI * 2, 225, 19, .8); }
  if (pattern === 'expansion') { announce('BONE EXPANSION', 900); for (let i = 0; i < 8; i++) { enemyShots.push({ x: 40 + i * 125, y: -20, vx: 0, vy: 180, speed: 180, angle: Math.PI / 2, r: 9, life: 4.5, damage: 13 }); enemyShots.push({ x: 40 + i * 125, y: H + 20, vx: 0, vy: -180, speed: 180, angle: -Math.PI / 2, r: 9, life: 4.5, damage: 13 }); } }
  if (pattern === 'chaser') { announce('BONE CHASER', 850); for (let i = 0; i < (e.phase === 2 ? 3 : 2); i++) { const aa = a + (i - .5) * .35; enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(aa) * 180, vy: Math.sin(aa) * 180, speed: 180, angle: aa, homing: true, r: 11, life: 6, damage: 24 }); } }
  if (pattern === 'fuga') { announce('FUGA', 900); const aa = Math.atan2(player.y - e.y, player.x - e.x); enemyShots.push({ x: e.x, y: e.y, vx: Math.cos(aa) * 490, vy: Math.sin(aa) * 490, speed: 490, angle: aa, r: 14, life: 3, damage: 48, homing: true }); }
  if (pattern === 'clones') { announce('UNSUNG CLONES', 900); for (let i = 0; i < 3; i++) { const c = spawnEnemy('charger', e.x + Math.cos(i * 2.1) * 55, e.y + Math.sin(i * 2.1) * 55); c.hp *= .55; c.maxHp = c.hp; enemies.push(c); } }
  if (pattern === 'bullet') { announce('BULLET HELL', 1000); for (let i = 0; i < 28; i++) fireBone(e, i / 28 * Math.PI * 2, 250, 11); }
  if (pattern === 'laser') { announce('BLUE LIGHTNING LASER', 1000); effects.push({ type: 'laser', x: e.x, y: e.y, angle: a, length: 1000, width: 13, life: 1.2, hit: false, damage: 55 }); }
  if (pattern === 'domain') { announce('DOMAIN EXPANSION', 1000); effects.push({ type: 'domain', x: e.x, y: e.y, radius: 255, life: 3.5, tick: .45, damage: 18 }); }
  if (pattern === 'barrage') { announce('BARRAGE', 900); e.charge = .9; e.chargeAngle = Math.atan2(player.y - e.y, player.x - e.x); }
}
function fireBone(owner, a, speed, damage, delay = 0) { enemyShots.push({ x: owner.x, y: owner.y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, speed, angle: a, r: owner.boss ? 7 : 5, life: 4, damage, delay }); }
function updateEffects(dt) { effects.forEach(e => { e.life -= dt; if (e.type === 'domain' || e.type === 'shrine') { e.tick -= dt; if (e.tick <= 0) { e.tick = .45; if (e.type === 'domain' && dist(player.x, player.y, e.x, e.y) < e.radius) hurtPlayer(e.damage); if (e.type === 'shrine') { enemies.forEach(enemy => { if (!enemy.dead && dist(e.x, e.y, enemy.x, enemy.y) < e.radius) damageEnemy(enemy, e.damage); }); } } } if (e.type === 'laser' && !e.hit && e.life < .95) { const x2 = e.x + Math.cos(e.angle) * e.length, y2 = e.y + Math.sin(e.angle) * e.length; if (lineDistance(player.x, player.y, e.x, e.y, x2, y2) < player.r + e.width) { e.hit = true; hurtPlayer(e.damage); } } }); effects = effects.filter(e => e.life > 0); }
function updateParticles(dt) { particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= .96; p.vy *= .96; p.life -= dt; }); particles = particles.filter(p => p.life > 0); }
function damageEnemy(e, amount) { if (e.dead) return; e.hp -= amount; e.hit = .12; e.flash = .12; if (e.hp <= 0) killEnemy(e); }
function killEnemy(e) { if (e.dead) return; e.dead = true; state.floorCoins += e.score; save.coins += e.score; particlesBurst(e.x, e.y, e.color, e.boss ? 30 : 10, e.boss ? 190 : 90); effects.push({ type: 'burst', x: e.x, y: e.y, radius: e.boss ? 75 : 28, life: .45 }); if (e.boss) { state.boss = null; announce('BOSS DEFEATED', 1700); } }
function hurtPlayer(amount) { if (!state?.running || player.invuln > 0 || state.voidTimer > 0) return false; player.health -= amount; player.invuln = .58; state.shake = Math.max(state.shake, 8); particlesBurst(player.x, player.y, '#ff718a', 8, 95); if (player.health <= 0) { if (state.extraLife) { state.extraLife = false; player.health = Math.ceil(player.maxHealth * .5); player.invuln = 2; announce('EXTRA LIFE · KEEP GOING', 1600); showToast('Your extra life carried you back.'); } else endRun(false); } return true; }
function checkFloorClear() { if (state.clearShown || state.result || enemies.some(e => !e.dead)) return; state.clearShown = true; const run = state; setTimeout(() => { if (state === run && !state.result) showResult(true); }, 380); }
function endRun(won) { if (state.result) return; state.result = won ? 'victory' : 'defeat'; state.running = false; showResult(won); }
function showResult(clear) { if (!state) return; state.running = false; const victory = !clear ? false : state.floor === 10; if (victory && (save.bestTime == null || state.elapsed < save.bestTime)) save.bestTime = state.elapsed; if ((state.highestRoom || 0) > save.bestRoom) save.bestRoom = state.highestRoom; ui.resultIcon.textContent = victory ? '✦' : clear ? '↓' : '♡'; ui.resultEyebrow.textContent = victory ? 'DUNGEON COMPLETE' : clear ? `FLOOR ${String(state.floor).padStart(2, '0')} CLEAR` : 'RUN ENDED'; ui.resultTitle.textContent = victory ? 'The dark is quiet now.' : clear ? 'A little farther down.' : 'The bones got lucky.'; ui.resultCopy.textContent = victory ? `You cleared all ten floors in ${formatRunTime(state.elapsed)}. Your run is now part of the descent log.` : clear ? `${floorNames[state.floor - 1]} is behind you. You reached ${state.roomName || 'the current room'}; spend your coins, then descend.` : 'No account, no lost progress — spend a few coins in the armory and try the floor again.'; ui.resultCoins.textContent = state.floorCoins; ui.resultFloor.textContent = String(state.floor).padStart(2, '0'); if (ui.resultBestTime) ui.resultBestTime.textContent = save.bestTime == null ? '—' : formatRunTime(save.bestTime); if (ui.resultBestRoom) ui.resultBestRoom.textContent = formatRoomDepth(save.bestRoom); ui.resultButton.textContent = victory ? 'Return to menu' : clear ? `Descend to floor ${String(state.floor + 1).padStart(2, '0')}` : 'Try this floor again'; ui.resultButton.dataset.action = victory ? 'menu' : clear ? 'next' : 'retry'; openModal('resultModal'); persist(); updateMenu(); }
function resultAction() { const action = ui.resultButton.dataset.action; closeModals(); if (action === 'menu') setScreen('menu'); else if (action === 'next') { setScreen('game'); createState(state.floor + 1, true); } else { setScreen('game'); createState(state.floor); } }
function togglePause(force) { if (!state?.running || state.result) return; state.paused = force == null ? !state.paused : force; ui.pauseCard.classList.toggle('hidden', !state.paused); ui.pauseTop.textContent = state.paused ? '▶' : 'Ⅱ'; }
function renderFloorLog() { ui.floorLog.innerHTML = (state?.log || []).slice(-4).map(x => `<div><span>FLOOR ${String(x.floor).padStart(2, '0')}</span><b>${x.text}</b></div>`).join(''); }
function updateHUD() {
  if (!state || !player) return; ui.floorTitle.innerHTML = `Floor ${String(state.floor).padStart(2, '0')} <span>· ${floorNames[state.floor - 1]}</span>`; ui.floorNumber.textContent = String(state.floor).padStart(2, '0'); ui.healthText.textContent = `${Math.max(0, Math.ceil(player.health))} / ${player.maxHealth}`; ui.healthBar.style.width = `${clamp(player.health / player.maxHealth * 100, 0, 100)}%`; ui.enemyCount.textContent = enemies.filter(e => !e.dead).length; ui.points.textContent = save.coins; ui.dashPips.querySelectorAll('i').forEach((pip, i) => pip.classList.toggle('empty', i >= state.dashCharges)); ui.dashText.textContent = state.dashCooldown > 0 ? `${Math.ceil(state.dashCooldown)}s recharge` : `${state.dashCharges} ready`; const boss = state.boss && !state.boss.dead; ui.bossBar.classList.toggle('hidden', !boss); if (boss) { ui.bossName.textContent = state.boss.name; ui.bossHealth.style.width = `${clamp(state.boss.hp / state.boss.maxHp * 100, 0, 100)}%`; ui.bossHealthText.textContent = `${Math.ceil(clamp(state.boss.hp / state.boss.maxHp * 100, 0, 100))}%`; } if (ui.roomReadout) ui.roomReadout.textContent = `Room ${String(state.room || 1).padStart(2, '0')} · ${(state.roomName || 'Heart Chamber').toUpperCase()}`; if (ui.runTime) ui.runTime.textContent = formatRunTime(state.elapsed || 0); ui.abilityStrip.classList.toggle('hidden', state.powerMode === 'none'); const labels = { none: ['Locked', 'Locked', 'Locked', 'Locked', 'Locked'], gojo: ['Lapse Blue', 'Reversal Red', 'Hollow Purple', 'Infinite Void', 'Purple Nuke'], awakening: ['Maximum Blue', 'Maximum Red', 'Maximum Purple', 'Infinite Void', 'Purple Nuke'], sukuna: ['Dismantle', 'Cleave', 'Fuga', 'World Slash', 'Malevolent Shrine'], heian: ['Dismantle', 'Cleave', 'Fuga', 'World Slash', 'Malevolent Shrine'] }[state.powerMode] || []; document.querySelectorAll('[data-ability]').forEach((btn, i) => { const cd = state.ability[btn.dataset.ability]; const label = btn.querySelector('.ability-name') || btn.querySelector('span'); if (label) label.textContent = labels[i] || 'Locked'; btn.classList.toggle('ready', cd <= 0); btn.classList.toggle('cooling', cd > 0); btn.title = cd > 0 ? `${cd.toFixed(1)}s` : state.powerMode === 'none' ? 'Locked · buy a mode in the armory' : 'Ready'; }); }

function draw() {
  ctx.save(); const shake = state?.shake || 0; if (shake) ctx.translate((Math.random() - .5) * shake, (Math.random() - .5) * shake); drawRoom(); effects.filter(e => e.type !== 'void' && e.type !== 'nuke' && e.type !== 'red' && e.type !== 'blue' && e.type !== 'purple' && e.type !== 'burst' && e.type !== 'dash' && e.type !== 'nukeCharge').forEach(drawEffect); bullets.forEach(drawBullet); enemyShots.forEach(drawEnemyShot); enemies.filter(e => !e.dead).forEach(drawEnemy); drawPlayer(); effects.forEach(e => { if (['void', 'nuke', 'red', 'blue', 'purple', 'burst', 'dash', 'nukeCharge'].includes(e.type)) drawEffect(e); }); particles.forEach(drawParticle); ctx.restore(); }
function drawRoom() {
  const accent = floorColors[(state?.floor || 1) - 1];
  const g = ctx.createRadialGradient(W / 2, H / 2, 45, W / 2, H / 2, 780);
  g.addColorStop(0, '#172438'); g.addColorStop(1, '#0b111d'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = `${accent}18`; ctx.lineWidth = 1;
  for (let x = 25; x < W; x += 45) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
  for (let y = 25; y < H; y += 45) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
  ctx.strokeStyle = `${accent}88`; ctx.lineWidth = 6; roundedRect(10, 10, W - 20, H - 20, 30); ctx.stroke();
  ctx.strokeStyle = `${accent}52`; ctx.lineWidth = 3; roundedRect(22, 22, W - 44, H - 44, 24); ctx.stroke();
  ctx.strokeStyle = `${accent}18`; ctx.lineWidth = 1; roundedRect(34, 34, W - 68, H - 68, 18); ctx.stroke();
  mapObstacles.forEach(rect => {
    ctx.save(); ctx.fillStyle = 'rgba(30, 45, 61, .94)'; ctx.strokeStyle = 'rgba(195, 220, 239, .24)'; ctx.lineWidth = 2;
    roundedRect(rect.x, rect.y, rect.w, rect.h, 8); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,.035)'; roundedRect(rect.x + 3, rect.y + 3, Math.max(0, rect.w - 6), Math.max(0, rect.h * .22), 4); ctx.fill(); ctx.restore();
  });
  ctx.fillStyle = `${accent}70`; ctx.font = '700 11px ui-monospace, monospace'; dungeonRooms.forEach(room => ctx.fillText(`R${String(room.id).padStart(2, '0')} · ${room.name.toUpperCase()}`, room.labelX, room.labelY));
  for (let i = 0; i < 6; i++) { const x = 118 + i * 205, y = i % 2 ? H - 118 : 108; ctx.fillStyle = `${accent}0e`; roundedRect(x - 34, y - 13, 68, 26, 13); ctx.fill(); }
}
function drawPlayer() { const hero = selectedHero(); const aim = aimTarget(); const a = aim ? Math.atan2(aim.y - player.y, aim.x - player.x) : 0; ctx.save(); ctx.translate(player.x, player.y); if (player.invuln > 0 && Math.floor(performance.now() / 80) % 2 === 0) ctx.globalAlpha = .45; ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(0, 15, 22, 8, 0, 0, Math.PI * 2); ctx.fill(); ctx.rotate(a); ctx.fillStyle = hero.accent; ctx.beginPath(); ctx.moveTo(-12, -4); ctx.lineTo(-23, 22); ctx.lineTo(5, 18); ctx.lineTo(15, -6); ctx.closePath(); ctx.fill(); ctx.fillStyle = hero.color; roundedRect(-12, -7, 25, 30, 9); ctx.fill(); ctx.fillStyle = '#dfe8ef'; ctx.beginPath(); ctx.arc(4, -14, 12, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#182236'; ctx.beginPath(); ctx.arc(0, -15, 2.5, 0, Math.PI * 2); ctx.arc(8, -15, 2.5, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#d6deea'; roundedRect(13, -3, 29, 7, 3); ctx.fill(); ctx.restore(); }
function drawEnemy(e) { const scale = e.boss ? 1.2 : 1; ctx.save(); ctx.translate(e.x, e.y); if (e.hit > 0) ctx.globalAlpha = .5; ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, e.r + 7, e.r * 1.25, e.r * .42, 0, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = e.boss ? 22 : 8; ctx.shadowColor = `${e.color}88`; ctx.fillStyle = e.color; ctx.beginPath(); ctx.arc(0, 0, e.r * scale, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; ctx.fillStyle = '#f2f6f0'; ctx.beginPath(); ctx.arc(0, -e.r * .36, e.r * .64 * scale, 0, Math.PI * 2); ctx.fill(); ctx.fillStyle = '#2b2834'; ctx.beginPath(); ctx.arc(-e.r * .22, -e.r * .4, e.boss ? 4 : 2.5, 0, Math.PI * 2); ctx.arc(e.r * .22, -e.r * .4, e.boss ? 4 : 2.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#343544'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-e.r * .35, -e.r * .05); ctx.lineTo(e.r * .35, -e.r * .05); ctx.stroke(); if (e.kind === 'shooter' || e.boss) { ctx.strokeStyle = e.color; ctx.lineWidth = e.boss ? 4 : 2; ctx.beginPath(); ctx.moveTo(e.r * .55, e.r * .25); ctx.lineTo(e.r * 1.35, e.r * .7); ctx.stroke(); } ctx.restore(); if (e.boss) { ctx.strokeStyle = `${e.color}77`; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 10, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * clamp(e.hp / e.maxHp, 0, 1)); ctx.stroke(); } }
function drawBullet(b) { b.trail.forEach(t => { ctx.globalAlpha = t.life * 2.5; ctx.fillStyle = '#d9f6df'; ctx.beginPath(); ctx.arc(t.x, t.y, b.r * .7, 0, Math.PI * 2); ctx.fill(); }); ctx.globalAlpha = 1; ctx.fillStyle = '#f4ffdf'; ctx.shadowBlur = 10; ctx.shadowColor = '#8bf0b5'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill(); ctx.shadowBlur = 0; }
function drawEnemyShot(s) { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(s.angle || 0); ctx.fillStyle = s.homing ? '#ff93bc' : '#ffb28e'; ctx.shadowBlur = 10; ctx.shadowColor = ctx.fillStyle; roundedRect(-s.r * 1.5, -s.r * .42, s.r * 3, s.r * .84, s.r * .4); ctx.fill(); ctx.restore(); }
function drawEffect(e) { ctx.save(); if (e.type === 'spawnRing') { ctx.globalAlpha = e.life * 1.4; ctx.strokeStyle = '#e4ffeb'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + (1 - e.life) * 90, 0, Math.PI * 2); ctx.stroke(); } if (e.type === 'blue') { ctx.globalAlpha = e.life * 2; ctx.strokeStyle = '#8bdfff'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (1 - e.life), 0, Math.PI * 2); ctx.stroke(); } if (e.type === 'red') { ctx.globalAlpha = e.life * 2; ctx.fillStyle = '#ff8d8d44'; ctx.strokeStyle = '#ff928b'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (1.25 - e.life / 2), 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } if (e.type === 'purple') { ctx.globalAlpha = Math.min(1, e.life * 3); ctx.strokeStyle = '#c2b8ff'; ctx.lineWidth = 26; ctx.shadowBlur = 30; ctx.shadowColor = '#9385ff'; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.angle) * e.length, e.y + Math.sin(e.angle) * e.length); ctx.stroke(); } if (e.type === 'void') { ctx.globalAlpha = Math.min(1, e.life * 2); const g = ctx.createRadialGradient(e.x, e.y, 10, e.x, e.y, e.radius); g.addColorStop(0, '#f2e9ffcc'); g.addColorStop(.55, '#9b8dff55'); g.addColorStop(1, '#6e5eff00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2); ctx.fill(); } if (e.type === 'nukeCharge') { ctx.globalAlpha = .8; ctx.strokeStyle = '#b7acff'; ctx.lineWidth = 4; ctx.setLineDash([8, 7]); ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + Math.sin(performance.now() / 90) * 9, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); } if (e.type === 'nuke') { ctx.globalAlpha = e.life * 1.4; const g = ctx.createRadialGradient(e.x, e.y, 5, e.x, e.y, e.radius); g.addColorStop(0, '#fff'); g.addColorStop(.2, '#c8bdff'); g.addColorStop(1, '#7668ff00'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (1.2 - e.life / 2), 0, Math.PI * 2); ctx.fill(); } if (e.type === 'burst') { ctx.globalAlpha = e.life * 2; ctx.strokeStyle = '#d4ffdc'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (1 - e.life), 0, Math.PI * 2); ctx.stroke(); } if (e.type === 'dash') { ctx.globalAlpha = e.life * 2; ctx.strokeStyle = selectedHero().color; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x2, e.y2); ctx.stroke(); } if (e.type === 'laser') { ctx.globalAlpha = Math.min(1, e.life * 2); ctx.strokeStyle = '#b9e7ff'; ctx.shadowBlur = 18; ctx.shadowColor = '#61bfff'; ctx.lineWidth = e.width; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.angle) * e.length, e.y + Math.sin(e.angle) * e.length); ctx.stroke(); } if (e.type === 'domain') { ctx.globalAlpha = .22; ctx.fillStyle = '#ff466f'; ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = .72; ctx.strokeStyle = '#ff6b8f'; ctx.lineWidth = 3; ctx.setLineDash([12, 8]); ctx.beginPath(); ctx.arc(e.x, e.y, e.radius, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]); } ctx.restore(); }
function drawParticle(p) { ctx.globalAlpha = clamp(p.life / p.max, 0, 1); ctx.fillStyle = p.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.size * (p.life / p.max), 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1; }
function particlesBurst(x, y, color, count = 10, speed = 100) { for (let i = 0; i < count; i++) { const a = Math.random() * Math.PI * 2, s = Math.random() * speed; particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, color, size: 2 + Math.random() * 4, life: .35 + Math.random() * .55, max: 1 }); } }
function roundedRect(x, y, w, h, r) { const rr = Math.min(r, w / 2, h / 2); ctx.beginPath(); ctx.moveTo(x + rr, y); ctx.arcTo(x + w, y, x + w, y + h, rr); ctx.arcTo(x + w, y + h, x, y + h, rr); ctx.arcTo(x, y + h, x, y, rr); ctx.arcTo(x, y, x + w, y, rr); ctx.closePath(); }
function lineDistance(px, py, x1, y1, x2, y2) { const dx = x2 - x1, dy = y2 - y1, t = clamp(((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy), 0, 1); return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy)); }

function canvasPoint(e) { const rect = canvas.getBoundingClientRect(); pointer.x = clamp((e.clientX - rect.left) * W / rect.width, 0, W); pointer.y = clamp((e.clientY - rect.top) * H / rect.height, 0, H); pointer.active = true; }
function setupInput() {
  addEventListener('keydown', e => { if (e.target === ui.codeInput) return; const k = e.key.toLowerCase(); if (['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' ','enter'].includes(k)) { keys.add(k); if (k === ' ') e.preventDefault(); } if (e.key === 'Shift') { e.preventDefault(); dash(); } if (['q','e','r','f','g'].includes(k)) useAbility({ q: 'blue', e: 'red', r: 'purple', f: 'void', g: 'nuke' }[k]); if (save.admin && k === 'v' && state) { player.health = player.maxHealth; updateHUD(); showToast('ADMIN · HP RESTORED'); } if (save.admin && k === 'b' && state) { Object.keys(state.ability).forEach(type => state.ability[type] = 0); state.dashCharges = 3; state.dashCooldown = 0; updateHUD(); showToast('ADMIN · COOLDOWNS RESET'); } if (save.admin && k === 'c' && state) { createState(Math.min(10, state.floor + 1)); showToast('ADMIN · NEXT FLOOR'); } if (save.admin && k === 'x') { save.coins += 1000; persist(); updateMenu(); updateHUD(); showToast('ADMIN · +1000 BONE COINS'); } if (save.admin && k === 'z') showToast('ADMIN · V heal / B cooldowns / C floor / X coins'); if (k === 'escape') togglePause(); });
  addEventListener('keyup', e => { keys.delete(e.key.toLowerCase()); });
  canvas.addEventListener('pointermove', canvasPoint); canvas.addEventListener('pointerdown', e => { canvasPoint(e); attackHeld = true; canvas.setPointerCapture?.(e.pointerId); }); canvas.addEventListener('pointerup', e => { attackHeld = false; canvas.releasePointerCapture?.(e.pointerId); }); canvas.addEventListener('pointercancel', () => attackHeld = false);
  ui.attackTouch.addEventListener('pointerdown', e => { e.preventDefault(); attackHeld = true; }); ui.attackTouch.addEventListener('pointerup', () => attackHeld = false); ui.attackTouch.addEventListener('pointercancel', () => attackHeld = false);
  ui.dashTouch.addEventListener('pointerdown', e => { e.preventDefault(); dash(); });
  let joyPointer = null; const moveJoy = e => { if (joyPointer !== e.pointerId) return; const r = ui.joystick.getBoundingClientRect(); const dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2), len = Math.hypot(dx, dy), max = r.width * .33, scale = Math.min(1, len / max); joystickVector = { x: len ? dx / len * scale : 0, y: len ? dy / len * scale : 0 }; ui.joystickKnob.style.transform = `translate(${joystickVector.x * max}px, ${joystickVector.y * max}px)`; }; const resetJoy = e => { if (joyPointer !== e.pointerId) return; joyPointer = null; joystickVector = { x: 0, y: 0 }; ui.joystickKnob.style.transform = ''; }; ui.joystick.addEventListener('pointerdown', e => { joyPointer = e.pointerId; ui.joystick.setPointerCapture?.(e.pointerId); moveJoy(e); }); ui.joystick.addEventListener('pointermove', moveJoy); ui.joystick.addEventListener('pointerup', resetJoy); ui.joystick.addEventListener('pointercancel', resetJoy);
  document.querySelectorAll('[data-ability]').forEach(btn => btn.addEventListener('click', () => useAbility(btn.dataset.ability)));
}
function drawModeEffect(e) {
  if (!['sukunaSlash', 'sukunaCleave', 'fugaBlast', 'worldSlash', 'shrine'].includes(e.type)) return;
  ctx.save(); const tint = e.tint || '#ff526f'; ctx.globalAlpha = Math.min(1, e.life * 3); ctx.shadowBlur = 24; ctx.shadowColor = tint; ctx.strokeStyle = tint; ctx.fillStyle = `${tint}33`;
  if (e.type === 'sukunaSlash' || e.type === 'worldSlash') { ctx.translate(e.x, e.y); ctx.rotate(e.angle); ctx.lineWidth = e.width; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(e.length, 0); ctx.stroke(); ctx.lineWidth = 3; ctx.strokeStyle = '#fff5e5'; ctx.beginPath(); ctx.moveTo(0, -e.width * .35); ctx.lineTo(e.length, -e.width * .35); ctx.stroke(); }
  if (e.type === 'sukunaCleave') { ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (1.05 - e.life), 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 8; ctx.stroke(); }
  if (e.type === 'fugaBlast') { ctx.beginPath(); ctx.arc(e.x, e.y, e.radius * (1.2 - e.life / 2), 0, Math.PI * 2); ctx.fill(); ctx.lineWidth = 12; ctx.stroke(); }
  if (e.type === 'shrine') { ctx.globalAlpha = .24; ctx.fillRect(0, 0, W, H); ctx.globalAlpha = .9; ctx.lineWidth = 5; ctx.setLineDash([16, 9]); ctx.strokeRect(18, 18, W - 36, H - 36); ctx.setLineDash([]); for (let i = 0; i < 8; i++) { const x = 45 + ((i * 137) % (W - 90)), y = 50 + ((i * 83) % (H - 100)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 32, y - 18); ctx.stroke(); } }
  ctx.restore();
}
const baseDrawEffect = drawEffect;
drawEffect = function(e) { baseDrawEffect(e); drawModeEffect(e); };
function setupUI() {
  ui.codeInput.addEventListener('input', () => { if (ui.codeInput.value === 'Jason is awesome') { save.admin = true; persist(); updateAdminUI(); renderHeroChoices(); renderShop(); showToast('ADMIN MODE ENABLED · V/B/C/X/Z ready'); } else if (!save.admin) { ui.codeConsole.classList.remove('unlocked'); ui.codeStatus.textContent = ui.codeInput.value ? 'CODE NOT RECOGNIZED' : 'ADMIN LOCKED'; } });
  ui.play.addEventListener('click', startRun); ui.hero.addEventListener('click', () => { renderHeroChoices(); openModal('heroModal'); }); ui.guide.addEventListener('click', () => openModal('guideModal')); ui.shop.addEventListener('click', () => openModal('shopModal')); ui.loadoutShop?.addEventListener('click', () => openModal('shopModal')); ui.brand.addEventListener('click', () => { closeModals(); setScreen('menu'); }); ui.menuButton.addEventListener('click', () => { togglePause(false); setScreen('menu'); }); ui.restart.addEventListener('click', () => { if (state) createState(state.floor); }); ui.pauseTop.addEventListener('click', () => togglePause()); ui.resume.addEventListener('click', () => togglePause(false)); ui.sound.addEventListener('click', () => { state && (state.sound = !state.sound); ui.sound.textContent = state?.sound === false ? '×' : '♫'; }); ui.device.addEventListener('click', () => { save.mode = save.mode === 'auto' ? 'phone' : save.mode === 'phone' ? 'laptop' : 'auto'; persist(); updateDeviceMode(); showToast(`Controls: ${save.mode === 'auto' ? 'automatic' : save.mode}.`); }); ui.resultButton.addEventListener('click', resultAction); ui.resultShop.addEventListener('click', () => openModal('shopModal')); document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click', closeModals)); ui.modalLayer.addEventListener('click', e => { if (e.target === ui.modalLayer) closeModals(); }); addEventListener('resize', updateDeviceMode); renderHeroChoices(); updateLoadout(); updateMenu(); updateDeviceMode();
  ui.runShop.addEventListener('click', () => openModal('shopModal')); ui.inventory.addEventListener('click', () => openModal('inventoryModal'));
  updateAdminUI();
}
function frame(now) { const dt = Math.min(.033, (now - lastFrame) / 1000); lastFrame = now; try { update(dt, now / 1000); draw(); } catch (error) { console.error(error); if (ui.arenaMessage) { ui.arenaMessage.textContent = `RENDER ERROR · ${error.message}`; ui.arenaMessage.classList.add('show'); } if (state) state.paused = true; } requestAnimationFrame(frame); }
setupUI(); setupInput(); setScreen('menu'); requestAnimationFrame(frame);
(() => {
  const modeAbilityNames = {
    none: ['Q', 'E', 'R', 'F', 'G'],
    gojo: ['Lapse Blue', 'Reversal Red', 'Hollow Purple', 'Infinite Void', 'Purple Nuke'],
    awakening: ['Maximum Blue', 'Maximum Red', 'Maximum Purple', 'Infinite Void', 'Purple Nuke'],
    sukuna: ['Dismantle', 'Cleave', 'Fuga', 'World Slash', 'Malevolent Shrine'],
    heian: ['Dismantle', 'Cleave', 'Fuga', 'World Slash', 'Malevolent Shrine']
  };
  const syncModeAbilityNames = () => {
    try {
      const mode = typeof state === 'object' && state ? state.powerMode : 'none';
      const names = modeAbilityNames[mode] || modeAbilityNames.none;
      document.querySelectorAll('.ability-strip button').forEach((button, index) => {
        if (index >= names.length) return;
        const key = ['Q', 'E', 'R', 'F', 'G'][index];
        button.setAttribute('aria-label', `${names[index]} (${key})`);
        const modeLabel = `${key}|${names[index]}`;
        if (button.dataset.modeLabel !== modeLabel) {
          button.innerHTML = `<span class="ability-key">${key}</span><span class="ability-name">${names[index]}</span>`;
          button.dataset.modeLabel = modeLabel;
        }
      });
      if (typeof ui === 'object' && ui && ui.weaponName && mode !== 'none') {
        ui.weaponName.textContent = `${mode[0].toUpperCase()}${mode.slice(1)} M1`;
        if (ui.weaponInfo) ui.weaponInfo.textContent = 'Mode primary · equipped';
      }
    } catch (_) { /* state is not initialized until the game script finishes loading */ }
  };
  const moveAbilityBar = () => {
    const arena = document.querySelector('.arena-card');
    const strip = document.querySelector('.ability-strip');
    if (!arena) return;
    const phoneMode = (typeof state === 'object' && state && state.controlMode === 'phone') || !!document.querySelector('.phone-mode');
    let dock = document.querySelector('.ability-dock');
    if (!dock) {
      dock = document.createElement('div');
      dock.className = 'ability-dock';
      arena.insertAdjacentElement('afterend', dock);
    }
    dock.classList.toggle('phone-dock', phoneMode);
    if (strip && strip.parentElement !== dock) dock.appendChild(strip);
    const controls = document.querySelector('.mobile-controls');
    if (phoneMode && controls && controls.parentElement !== dock) dock.appendChild(controls);
  };
  window.addEventListener('DOMContentLoaded', () => { moveAbilityBar(); syncModeAbilityNames(); window.setInterval(() => { moveAbilityBar(); syncModeAbilityNames(); }, 250); });
})();

(() => {
  const bindModePrimary = () => {
    const modePrimary = () => {
      try {
        if (!state || !state.running || state.paused || !player || !['gojo', 'awakening', 'sukuna', 'heian'].includes(state.powerMode)) return false;
        const mode = state.powerMode;
        const target = (typeof aimTarget === 'function' && aimTarget()) || { x: player.x + 1, y: player.y };
        const angle = Math.atan2(target.y - player.y, target.x - player.x);
        const range = mode === 'heian' ? 245 : mode === 'sukuna' ? 225 : 205;
        const arc = mode === 'heian' ? .9 : .72;
        const multiplier = mode === 'heian' ? 1.45 : mode === 'sukuna' ? 1.25 : 1.1;
        const tint = mode === 'heian' ? '#ffb84a' : mode === 'sukuna' ? '#ff526f' : mode === 'awakening' ? '#c9a8ff' : '#8be8ff';
        enemies.forEach(enemy => {
          if (enemy.dead || dist(player.x, player.y, enemy.x, enemy.y) > range) return;
          const enemyAngle = Math.atan2(enemy.y - player.y, enemy.x - player.x);
          const delta = Math.atan2(Math.sin(enemyAngle - angle), Math.cos(enemyAngle - angle));
          if (Math.abs(delta) <= arc) damageEnemy(enemy, player.damage * multiplier);
        });
        effects.push({ type: 'sukunaSlash', x: player.x, y: player.y, angle, length: range, width: mode === 'heian' ? 34 : 27, life: .22, tint });
        if (typeof announce === 'function') announce(mode === 'heian' ? 'Heian strike' : mode === 'sukuna' ? 'Dismantle' : 'Mode strike');
        return true;
      } catch (_) { return false; }
    };
    const isModeActive = () => typeof state === 'object' && state && state.running && !state.paused && ['gojo', 'awakening', 'sukuna', 'heian'].includes(state.powerMode);
    let lastPrimary = 0;
    const trigger = event => {
      if (!isModeActive()) return;
      const now = performance.now();
      if (now - lastPrimary < 90) { event.preventDefault(); event.stopImmediatePropagation(); return; }
      if (modePrimary()) { lastPrimary = now; event.preventDefault(); event.stopImmediatePropagation(); }
    };
    document.querySelectorAll('button, [role="button"]').forEach(button => {
      const label = `${button.id || ''} ${button.textContent || ''}`;
      if (!/fire/i.test(label) || button.dataset.modePrimaryBound) return;
      button.dataset.modePrimaryBound = '1';
      button.addEventListener('pointerdown', trigger, true);
      button.addEventListener('click', trigger, true);
    });
    const canvasElement = document.querySelector('canvas');
    if (canvasElement && !canvasElement.dataset.modePrimaryBound) {
      canvasElement.dataset.modePrimaryBound = '1';
      canvasElement.addEventListener('mousedown', event => { if (event.button === 0) trigger(event); }, true);
    }
  };
  window.addEventListener('DOMContentLoaded', bindModePrimary);
})();

// Mode ability polish
