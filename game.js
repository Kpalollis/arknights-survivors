const canvas = document.querySelector("#arena");
const ctx = canvas.getContext("2d");
const rangedPersonalUpgrades = [
  { name: "Unlock: Frost Nova", description: "Unlock Frost Nova: freeze nearby enemies and deal damage.", apply: (player) => { player.abilityUnlocked = true; player.abilityClock = player.abilityCooldown; } },
  { name: "Frozen Torrent", description: "Frost Nova fires 4 more ice bolts per burst.", apply: (player) => { player.frostNovaBolts += 4; } },
  { name: "Deep Freeze", description: "Frost Nova cooldown is reduced by 15%.", apply: (player) => { player.abilityCooldown *= 0.85; } },
  { name: "Glacial Shards", description: "Frost Nova damage increases by 50%.", apply: (player) => { player.abilityDamage *= 1.5; } },
  { name: "Kinetic Core", description: "Gain 12% movement speed while firing.", apply: (player) => { player.speed *= 1.12; } },
];

const absinthePersonalUpgrades = [
  { name: "Unlock: Arcane Barrage", description: "Unlock a focused barrage of arcane bolts.", apply: (player) => { player.abilityUnlocked = true; player.abilityClock = player.abilityCooldown; } },
  { name: "Penumbral Volley", description: "Arcane Barrage fires 4 more bolts per burst.", apply: (player) => { player.frostNovaBolts += 4; } },
  { name: "Quick Incantation", description: "Arcane Barrage cooldown is reduced by 15%.", apply: (player) => { player.abilityCooldown *= 0.85; } },
  { name: "Dark Resonance", description: "Arcane Barrage damage increases by 50%.", apply: (player) => { player.abilityDamage *= 1.5; } },
  { name: "Kinetic Core", description: "Gain 12% movement speed while firing.", apply: (player) => { player.speed *= 1.12; } },
];

const meleePersonalUpgrades = [
  { name: "Unlock: Blade Surge", description: "Unlock Blade Surge: unleash a close-range arc.", apply: (player) => { player.abilityUnlocked = true; player.abilityClock = player.abilityCooldown; } },
  { name: "Spear Throw", description: "PATRIOT throws his spear at the nearest enemy.", apply: (player) => { player.spearThrowUnlocked = true; } },
  { name: "Forged Spear", description: "Thrown spears deal 50% more damage.", apply: (player) => { player.spearDamage *= 1.5; } },
  { name: "Vanguard Lance", description: "Thrown spears pierce 2 additional enemies.", apply: (player) => { player.spearPierce += 2; } },
  { name: "Crescent Edge", description: "Blade Surge deals 50% more damage.", apply: (player) => { player.abilityDamage *= 1.5; } },
  { name: "Fury Circuit", description: "Blade Surge cooldown is reduced by 15%.", apply: (player) => { player.abilityCooldown *= 0.85; } },
  { name: "Crushing Arc", description: "Blade Surge reaches 25% farther.", apply: (player) => { player.abilityRange *= 1.25; } },
  { name: "Relentless Guard", description: "Gain 40 maximum health and 10% damage reduction.", apply: (player) => { player.maxHealth += 40; player.health += 40; player.damageReduction = Math.min(0.6, player.damageReduction + 0.1); } },
];

const characters = [
  {
    id: "field-operator-01",
    name: "Frost Nova",
    imagePath: "assets/protagonists/frost-nova/portrait.png",
    melee: false,
    abilityName: "Frost Nova",
    abilityDescription: "Locks forward and launches multiple ice shards for 3 seconds.",
  },
  {
    id: "field-operator-02",
    name: "PATRIOT",
    imagePath: "assets/protagonists/patriot/portrait.png",
    melee: true,
    abilityName: "BLADE SURGE",
    abilityDescription: "Unleashes a damaging close-range arc every 7 seconds.",
  },
  {
    id: "absinthe",
    name: "ABSINTHE",
    videoPath: "assets/protagonists/absinthe/animation.webm",
    melee: false,
    abilityName: "ARCANE BARRAGE",
    abilityDescription: "Channels a focused barrage of ranged attacks.",
  },
].map((character) => {
  if (character.videoPath) {
    const video = document.createElement("video");
    video.src = character.videoPath;
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "auto";
    video.addEventListener("error", () => console.error(`Could not load operator video: ${character.videoPath}`));
    video.load();
    return { ...character, video };
  }
  const image = new Image();
  image.addEventListener("error", () => console.error(`Could not load operator image: ${character.imagePath}`));
  image.src = character.imagePath;
  return { ...character, image };
});
const enemyImage = new Image();
enemyImage.addEventListener("error", () => console.error("Could not load enemy image: assets/enemies/regular/sprite.png"));
enemyImage.src = "assets/enemies/regular/sprite.png";
const priestessImage = new Image();
priestessImage.addEventListener("error", () => console.error("Could not load Priestess image: assets/enemies/priestess/sprite.png"));
priestessImage.src = "assets/enemies/priestess/sprite.png";
const timerElement = document.querySelector("#timer");
const levelElement = document.querySelector("#level");
const waveElement = document.querySelector("#wave");
const killsElement = document.querySelector("#kills");
const healthLabel = document.querySelector("#health-label");
const healthBar = document.querySelector("#health-bar");
const xpLabel = document.querySelector("#xp-label");
const xpBar = document.querySelector("#xp-bar");
const abilityName = document.querySelector("#ability-name");
const abilityLabel = document.querySelector("#ability-label");
const abilityBar = document.querySelector("#ability-bar");
const bossStatus = document.querySelector("#boss-status");
const bossName = document.querySelector("#boss-name");
const bossHealthLabel = document.querySelector("#boss-health-label");
const bossBar = document.querySelector("#boss-bar");
const missionObjective = document.querySelector("#mission-objective");
const missionProgressBar = document.querySelector("#mission-progress-bar");
const victoryOverlay = document.querySelector("#victory");
const minimap = document.querySelector("#minimap");
const minimapContext = minimap.getContext("2d");
const comboMeter = document.querySelector("#combo-meter");
const comboCount = document.querySelector("#combo-count");
const blessingBanner = document.querySelector("#blessing-banner");
const pauseOverlay = document.querySelector("#pause-overlay");
const metaRuns = document.querySelector("#meta-runs");
const metaKills = document.querySelector("#meta-kills");
const metaWins = document.querySelector("#meta-wins");
const characterSelectOverlay = document.querySelector("#character-select");
const characterRoster = document.querySelector("#character-roster");
const deployButton = document.querySelector("#deploy");
const levelOverlay = document.querySelector("#level-overlay");
const upgradeOptions = document.querySelector("#upgrade-options");
const gameOverOverlay = document.querySelector("#game-over");
const storyIntro = document.querySelector("#story-intro");
const storyContinue = document.querySelector("#story-continue");
const storyEyebrow = document.querySelector("#story-eyebrow");
const storySubtitle = document.querySelector("#story-subtitle");
const storyTitle = document.querySelector("#story-title");
const storyText = document.querySelector("#story-text");
const storyCharacter = document.querySelector("#story-character");
const storyProgressElement = document.querySelector("#story-progress");
const keys = new Set();
const waveDuration = 30;
const baseEnemyHealth = 48;
const enemyHealthPerWave = 24;
const gameSettings = {
  volume: 50,
  screenShake: true,
  damageNumbers: true,
  reducedEffects: false,
};

const commonUpgrades = [
  { name: "Heavy Hitter", description: "Increase all damage by 25%.", apply: (player) => { player.damage *= 1.25; } },
  { name: "Rapid Targeting", description: "Attack 20% more often.", apply: (player) => { player.fireDelay *= 0.8; } },
  { name: "Reinforced Armor", description: "Gain 30 maximum health and restore 30 health.", apply: (player) => { player.maxHealth += 30; player.health = Math.min(player.maxHealth, player.health + 30); } },
  { name: "Lightweight Gear", description: "Increase movement speed by 15%.", apply: (player) => { player.speed *= 1.15; } },
  { name: "Tactical Instinct", description: "Gain 10% critical hit chance.", apply: (player) => { player.critChance = Math.min(0.8, player.critChance + 0.1); } },
  { name: "Critical Conditioning", description: "Critical hits deal 50% more damage.", apply: (player) => { player.critMultiplier += 0.5; } },
  { name: "Field Repair", description: "Restore 40 health immediately.", apply: (player) => { player.health = Math.min(player.maxHealth, player.health + 40); } },
  { name: "Combat Recovery", description: "Recover 1 health whenever an enemy is defeated.", apply: (player) => { player.killHeal += 1; } },
  { name: "Magnetic Recovery", description: "Increase XP collection radius.", apply: (player) => { player.collectRange += 25; } },
  { name: "Iron Will", description: "Reduce damage taken by 15%.", apply: (player) => { player.damageReduction = Math.min(0.6, player.damageReduction + 0.15); } },
];

const meleeUpgrades = [
  { name: "Wide Swing", description: "Increase melee strike range by 35%.", apply: (player) => { player.meleeRange *= 1.35; } },
  { name: "Razor Edge", description: "Increase melee damage by 40%.", apply: (player) => { player.damage *= 1.4; } },
  { name: "Whirlwind", description: "Hits reach a full circle around the operator.", apply: (player) => { player.meleeFullCircle = true; } },
  { name: "Executioner", description: "Melee critical hits deal double damage.", apply: (player) => { player.critMultiplier += 1; } },
  { name: "Vanguard Stance", description: "Strike 25% faster and gain 20 maximum health.", apply: (player) => { player.fireDelay *= 0.75; player.maxHealth += 20; player.health += 20; } },
];

const rangedUpgrades = [
  { name: "Extended Magazine", description: "Projectiles pierce one additional enemy.", apply: (player) => { player.pierce += 1; } },
  { name: "Deadeye", description: "Increase projectile damage by 35%.", apply: (player) => { player.damage *= 1.35; } },
  { name: "Twin Shot", description: "Fire an additional projectile at a 12-degree angle.", apply: (player) => { player.projectileCount += 1; } },
  { name: "High Velocity", description: "Increase projectile speed by 30%.", apply: (player) => { player.projectileSpeed *= 1.3; } },
  { name: "Overclocked Optics", description: "Attack 30% faster with improved accuracy.", apply: (player) => { player.fireDelay *= 0.7; } },
];

const evolutionUpgrades = [
  { name: "Evolution: Absolute Zero", description: "Frost Nova gains wider ice coverage and longer freeze.", apply: (player) => { player.frostNovaBolts += 7; player.abilityRange += 70; player.frostNovaDuration += 1; } },
  { name: "Evolution: Royal Spear", description: "The spear gains 3 pierces and 70% damage.", apply: (player) => { player.spearPierce += 3; player.spearDamage *= 1.7; } },
  { name: "Relic: Ember Sign", description: "Gain 12% damage and 15 maximum health.", apply: (player) => { player.damage *= 1.12; player.maxHealth += 15; player.health += 15; } },
  { name: "Relic: Silent Bell", description: "Gain 10% critical chance and 25 health.", apply: (player) => { player.critChance = Math.min(0.9, player.critChance + 0.1); player.maxHealth += 25; player.health += 25; } },
];

const absintheEvolutionUpgrades = [
  { name: "Evolution: Umbral Storm", description: "Arcane Barrage fires 7 more bolts and deals increased damage.", apply: (player) => { player.frostNovaBolts += 7; player.abilityDamage *= 1.5; } },
  { name: "Relic: Nightglass", description: "Gain 12% damage and 15 maximum health.", apply: (player) => { player.damage *= 1.12; player.maxHealth += 15; player.health += 15; } },
];

let width = 0;
let height = 0;
let lastFrame = 0;
let spawnClock = 0;
let state;
let selectedCharacterId = null;
let storyProgress = 0;

function createState() {
  return {
    elapsed: 0,
    screenShake: 0,
    wave: 1,
    kills: 0,
    level: 1,
    xp: 0,
    nextXp: 5,
    paused: true,
    over: false,
    player: {
      x: 0,
      y: 0,
      radius: 12,
      speed: 165,
      health: 100,
      maxHealth: 100,
      damage: 24,
      fireDelay: 2,
      fireClock: 0,
      pierce: 0,
      invulnerable: 0,
      melee: false,
      meleeRange: 100,
      projectileCount: 1,
      projectileSpeed: 510,
      critChance: 0,
      critMultiplier: 2,
      killHeal: 0,
      collectRange: 75,
      damageReduction: 0,
      meleeFullCircle: false,
      abilityUnlocked: false,
      abilityCooldown: 8,
      abilityClock: 0,
      abilityDamage: 36,
      abilityRange: 130,
      abilityBolts: 8,
      frostNovaDuration: 3,
      frostNovaLocked: false,
      frostNovaAngle: 0,
      frostNovaTime: 0,
      frostNovaShotClock: 0,
      frostNovaBolts: 3,
      spearThrowUnlocked: false,
      spearDamage: 42,
      spearPierce: 1,
      spearClock: 0,
      isMoving: false,
      facing: 1,
      animationTime: 0,
    },
    enemies: [],
    projectiles: [],
    shards: [],
    particles: [],
    meleeEffects: [],
    abilityEffects: [],
    bossClock: 60,
    victoryTime: 300,
    priestessClock: 300,
    priestessSpawned: false,
    combo: 0,
    comboClock: 0,
    blessingClock: 30,
    damageNumbers: [],
    relics: [],
    metaProgress: loadMetaProgress(),
    allies: [],
    hazards: [],
    backgroundMarks: Array.from({ length: 75 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 1,
      alpha: Math.random() * 0.22 + 0.04,
    })),
  };
}

const storySlides = [
  {
    eyebrow: "ARCHIVE // THE LAST LIGHT",
    subtitle: "THE WORLD STANDS AT THE EDGE OF COLLAPSE",
    title: "THEY SHOULD NEVER HAVE RISEN",
    text: "For years, Frost Nova's name and PATRIOT's shield remained in old records.<br><br>Then the last machines fell silent, and an unknown presence broke the stillness.<br>Without a name or explanation, it brought them back.",
    character: "UNKNOWN RESURRECTION // CAUSE: UNIDENTIFIED",
  },
  {
    eyebrow: "FIRST DISPLACEMENT // ZONE ZERO",
    subtitle: "TWO VOICES FROM THE SAME FINAL DREAM",
    title: "THE LIGHT THAT REMAINS",
    text:
      "<span class=\"story-speaker frost-speaker\">Frost Nova:</span> Where are we?<br>" +
      "<span class=\"story-speaker patriot-speaker\">PATRIOT:</span> Near the place we always prayed we would never see again.<br>" +
      "<span class=\"story-speaker frost-speaker\">Frost Nova:</span> My body woke before my memories. Now I remember what we lost.<br>" +
      "<span class=\"story-speaker patriot-speaker\">PATRIOT:</span> Then you know why we have returned.",
    character: "FROST NOVA / PATRIOT // FIRST CONTACT AFTER THE RESURRECTION",
  },
  {
    eyebrow: "SHARED GUILT // RESTRICTED ARCHIVE",
    subtitle: "SOMEONE RETURNED BEFORE US",
    title: "THE ORDER THAT REMAINS",
    text:
      "<span class=\"story-speaker frost-speaker\">Frost Nova:</span> We are not just alive. I can hear something.<br>" +
      "<span class=\"story-speaker patriot-speaker\">PATRIOT:</span> An order? Or a call for help?<br>" +
      "<span class=\"story-speaker frost-speaker\">Frost Nova:</span> I hear one name: DOCTOR.",
    character: "SIGNAL FOUND // SEARCHING FOR THE SHIP",
  },
  {
    eyebrow: "CURRENT SITUATION // THE WORLD CHANGES HANDS",
    subtitle: "THE PRIESTESS HAS CLAIMED HALF THE WORLD",
    title: "HALF THE WORLD HAS FALLEN",
    text: "Cities have collapsed. Roads lie buried beneath dust, rust, and wreckage.<br><br>The Priestess has claimed half the territory and continues her advance. Any resistance in her path is scattered or crushed.",
    character: "REGIONAL COLLAPSE // ONE SAFE ZONE REMAINS",
  },
  {
    eyebrow: "URGENT // THE DOCTOR'S SHIP",
    subtitle: "TIME IS OUR LAST DEFENSE",
    title: "THE PRIESTESS IS CLOSING IN",
    text: "The Doctor's ship lies within the last safe perimeter. But the Priestess is already near.<br><br>When dawn comes, there will be nowhere left to hide.",
    character: "THREAT DETECTED // SHELTER COMPROMISED",
  },
  {
    eyebrow: "FINAL OPERATION // BEGIN NOW",
    subtitle: "THEIR VOWS ARE NOT YET FULFILLED",
    title: "SAVE THE DOCTOR",
    text:
      "<span class=\"story-speaker frost-speaker\">Frost Nova:</span> We were brought back. If there is a reason, I hope it is to save the DOCTOR.<br>" +
      "<span class=\"story-speaker patriot-speaker\">PATRIOT:</span> Cover me from a distance. I will hold the line.<br>" +
      "<span class=\"story-speaker frost-speaker\">Frost Nova:</span> Then we stand together until we reach the DOCTOR.",
    character: "FROST NOVA / PATRIOT — OPERATION ACTIVE",
  },
];

function renderStorySlide() {
  const slide = storySlides[Math.min(storyProgress, storySlides.length - 1)];
  storyEyebrow.textContent = slide.eyebrow;
  storySubtitle.textContent = slide.subtitle;
  storyTitle.textContent = slide.title;
  storyText.innerHTML = slide.text;
  storyCharacter.innerHTML = slide.character;
  storyProgressElement.textContent = `${String(storyProgress + 1).padStart(2, "0")} / ${String(storySlides.length).padStart(2, "0")}`;
  storyContinue.innerHTML = storyProgress === storySlides.length - 1
    ? 'DEPLOY <span aria-hidden="true">↗</span>'
    : 'CONTINUE <span aria-hidden="true">↗</span>';
}

function resize() {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * ratio);
  canvas.height = Math.floor(height * ratio);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function formatTime(seconds) {
  const wholeSeconds = Math.floor(seconds);
  return `${String(Math.floor(wholeSeconds / 60)).padStart(2, "0")}:${String(wholeSeconds % 60).padStart(2, "0")}`;
}

function drawMinimap() {
  if (!minimapContext || !state) return;
  minimapContext.clearRect(0, 0, minimap.width, minimap.height);
  minimapContext.fillStyle = "rgba(9, 13, 14, 0.92)";
  minimapContext.beginPath();
  minimapContext.arc(75, 75, 74, 0, Math.PI * 2);
  minimapContext.fill();
  minimapContext.strokeStyle = "rgba(214, 169, 87, 0.35)";
  minimapContext.stroke();
  const viewRange = 900;
  for (const enemy of state.enemies) {
    const dx = enemy.x - state.player.x;
    const dy = enemy.y - state.player.y;
    if (Math.abs(dx) > viewRange || Math.abs(dy) > viewRange) continue;
    const x = 75 + dx / viewRange * 68;
    const y = 75 + dy / viewRange * 68;
    minimapContext.fillStyle = enemy.enemyType === "priestess"
      ? "#bd78d7"
      : enemy.enemyType === "boss"
        ? "#d77d55"
        : enemy.enemyType === "elite"
          ? "#82cbb7"
          : "#b85f4e";
    minimapContext.beginPath();
    minimapContext.arc(x, y, enemy.enemyType === "priestess" ? 5 : 2.5, 0, Math.PI * 2);
    minimapContext.fill();
  }
  minimapContext.fillStyle = "#f3d37e";
  minimapContext.beginPath();
  minimapContext.arc(75, 75, 4, 0, Math.PI * 2);
  minimapContext.fill();
}

function loadMetaProgress() {
  try {
    return JSON.parse(localStorage.getItem("last-light-meta") || '{"runs":0,"kills":0,"wins":0}');
  } catch (_) {
    return { runs: 0, kills: 0, wins: 0 };
  }
}

function saveMetaProgress() {
  try {
    localStorage.setItem("last-light-meta", JSON.stringify(state.metaProgress));
  } catch (_) {}
  updateMetaProgress();
}

function updateMetaProgress() {
  if (!metaRuns || !metaKills || !metaWins) return;
  metaRuns.textContent = state?.metaProgress?.runs || 0;
  metaKills.textContent = state?.metaProgress?.kills || 0;
  metaWins.textContent = state?.metaProgress?.wins || 0;
}

function playTone(frequency, duration, type = "sine") {
  try {
    if (gameSettings.volume === 0) return;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    const audio = playTone.context || (playTone.context = new AudioContextClass());
    const oscillator = audio.createOscillator();
    const gain = audio.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.035 * gameSettings.volume / 100, audio.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(audio.destination);
    oscillator.start();
    oscillator.stop(audio.currentTime + duration);
  } catch (_) {
    // Audio is optional.
  }
}

function triggerScreenShake(damage) {
  if (!gameSettings.screenShake || gameSettings.reducedEffects) return;
  state.screenShake = Math.max(state.screenShake, Math.min(10, 3 + damage * 0.15));
}

function updateHud() {
  const player = state.player;
  timerElement.textContent = formatTime(state.elapsed);
  levelElement.textContent = String(state.level).padStart(2, "0");
  waveElement.textContent = String(state.wave).padStart(2, "0");
  killsElement.textContent = state.kills;
  healthLabel.textContent = `${Math.ceil(player.health)} / ${player.maxHealth}`;
  healthBar.style.width = `${Math.max(0, player.health / player.maxHealth) * 100}%`;
  xpLabel.textContent = `${state.xp} / ${state.nextXp}`;
  xpBar.style.width = `${state.xp / state.nextXp * 100}%`;
  const selectedCharacter = characters.find((character) => character.id === selectedCharacterId);
  abilityName.textContent = selectedCharacter?.abilityName || "ABILITY";
  if (!player.abilityUnlocked) {
    abilityLabel.textContent = "LOCKED";
    abilityBar.style.width = "0%";
  } else {
    const remaining = Math.max(0, player.abilityClock);
    abilityLabel.textContent = remaining > 0 ? `${remaining.toFixed(1)}S` : "READY";
    abilityBar.style.width = `${Math.max(0, 1 - remaining / player.abilityCooldown) * 100}%`;
  }
  const boss = state.enemies.find((enemy) => enemy.enemyType === "boss" || enemy.enemyType === "priestess");
  if (boss) {
    bossStatus.classList.remove("hidden");
    bossName.textContent = boss.enemyType === "priestess"
      ? "PRIESTESS // THE FINAL WARD"
      : "ELITE BOSS // IRON CROWN";
    bossHealthLabel.textContent = `${Math.ceil(boss.health)} / ${boss.maxHealth}`;
    bossBar.style.width = `${Math.max(0, boss.health / boss.maxHealth) * 100}%`;
  } else {
    bossStatus.classList.add("hidden");
  }
}

function selectCharacter(characterId) {
  selectedCharacterId = characterId;
  const selectedCharacter = characters.find((character) => character.id === characterId);
  if (selectedCharacter?.video) {
    selectedCharacter.video.play().catch((error) => console.error(`Could not play operator video: ${selectedCharacter.videoPath}`, error));
  }
  for (const card of characterRoster.querySelectorAll(".character-card")) {
    const isSelected = card.dataset.characterId === characterId;
    card.classList.toggle("selected", isSelected);
    card.setAttribute("aria-pressed", String(isSelected));
  }
  deployButton.disabled = false;
  deployButton.innerHTML = 'DEPLOY OPERATOR <span aria-hidden="true">↗</span>';
}

function renderCharacterRoster() {
  for (const [index, character] of characters.entries()) {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "character-card";
    card.dataset.characterId = character.id;
    card.setAttribute("aria-pressed", "false");

    const portrait = document.createElement("span");
    portrait.className = "character-portrait";
    if (character.video) {
      character.video.setAttribute("aria-label", `Animated portrait of ${character.name}`);
      portrait.append(character.video);
      character.video.play().catch((error) => console.error(`Could not play operator video: ${character.videoPath}`, error));
    } else {
      const image = document.createElement("img");
      image.src = character.imagePath;
      image.alt = `Portrait of ${character.name}`;
      portrait.append(image);
    }

    const info = document.createElement("span");
    info.className = "character-info";
    info.innerHTML = `<span class="character-role">AVAILABLE OPERATOR 0${index + 1}</span><strong>${character.name}</strong><span>${character.melee ? "Automatic attacks · Melee combat" : "Automatic attacks · Ranged combat"}</span><span class="character-ability"><b>${character.abilityName}</b> · ${character.abilityDescription}</span>`;

    const mark = document.createElement("span");
    mark.className = "selection-mark";
    mark.setAttribute("aria-hidden", "true");
    mark.textContent = "+";

    card.append(portrait, info, mark);
    card.addEventListener("click", () => selectCharacter(character.id));
    characterRoster.append(card);
  }
}

function spawnEnemy() {
  const cameraX = state.player.x - width / 2;
  const cameraY = state.player.y - height / 2;
  const side = Math.floor(Math.random() * 4);
  const margin = 30;
  const position = [
    { x: cameraX + Math.random() * width, y: cameraY - margin },
    { x: cameraX + width + margin, y: cameraY + Math.random() * height },
    { x: cameraX + Math.random() * width, y: cameraY + height + margin },
    { x: cameraX - margin, y: cameraY + Math.random() * height },
  ][side];
  const maxHealth = baseEnemyHealth + (state.wave - 1) * enemyHealthPerWave;
  const eliteRoll = state.wave >= 2 && Math.random() < 0.1;
  const enemyType = eliteRoll ? "elite" : "normal";
  const health = enemyType === "elite" ? maxHealth * 4 : maxHealth;
  state.enemies.push({
    ...position,
    radius: enemyType === "elite" ? 18 + Math.random() * 5 : 9 + Math.random() * 3,
    speed: enemyType === "elite"
      ? 38 + Math.random() * 12 + Math.min(state.elapsed * 0.12, 20)
      : 54 + Math.random() * 28 + Math.min(state.elapsed * 0.2, 36),
    health,
    maxHealth: health,
    damageClock: 0,
    hue: enemyType === "elite" ? "#7fc3b4" : Math.random() < 0.5 ? "#d46d55" : "#c39350",
    enemyType,
    animationTime: Math.random() * Math.PI * 2,
    slowClock: 0,
  });
}

function spawnBoss() {
  const cameraX = state.player.x - width / 2;
  const cameraY = state.player.y - height / 2;
  const side = Math.floor(Math.random() * 4);
  const position = [
    { x: cameraX + Math.random() * width, y: cameraY - 80 },
    { x: cameraX + width + 80, y: cameraY + Math.random() * height },
    { x: cameraX + Math.random() * width, y: cameraY + height + 80 },
    { x: cameraX - 80, y: cameraY + Math.random() * height },
  ][side];
  const maxHealth = (baseEnemyHealth + (state.wave - 1) * enemyHealthPerWave) * 12;
  state.enemies.push({
    ...position,
    radius: 36,
    speed: 48,
    health: maxHealth,
    maxHealth,
    damageClock: 0,
    hue: "#d77d55",
    enemyType: "boss",
    animationTime: Math.random() * Math.PI * 2,
    slowClock: 0,
  });
}

function spawnPriestess() {
  const maxHealth = (baseEnemyHealth + 10 * enemyHealthPerWave) * 18;
  state.enemies.push({
    x: state.player.x + width * 0.42,
    y: state.player.y - height * 0.42,
    radius: 48,
    speed: 36,
    health: maxHealth,
    maxHealth,
    damageClock: 0,
    hue: "#9d79bd",
    enemyType: "priestess",
    animationTime: 0,
    slowClock: 0,
    phaseTwo: false,
    volleyClock: 2,
  });
  missionObjective.textContent = "DEFEAT THE PRIESTESS";
  bossName.textContent = "PRIESTESS // THE FINAL WARD";
}

function nearestEnemy() {
  let target = null;
  let nearestDistance = Infinity;
  for (const enemy of state.enemies) {
    const distance = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      target = enemy;
    }
  }
  return target;
}

function throwSpear() {
  const target = nearestEnemy();
  if (!target) return;
  const player = state.player;
  const dx = target.x - player.x;
  const dy = target.y - player.y;
  const distance = Math.hypot(dx, dy) || 1;
  state.projectiles.push({
    x: player.x,
    y: player.y,
    vx: dx / distance * 620,
    vy: dy / distance * 620,
    radius: 7,
    damage: player.spearDamage,
    pierce: player.spearPierce,
    hit: new Set(),
    life: 4,
    spear: true,
  });
}

function triggerCharacterAbility() {
  const player = state.player;
  if (!player.abilityUnlocked) return;
  if (player.melee) {
    state.abilityEffects.push({
      type: "melee",
      x: player.x,
      y: player.y,
      range: player.abilityRange,
      life: 0.55,
      maxLife: 0.55,
    });
    for (const enemy of [...state.enemies]) {
      if (Math.hypot(enemy.x - player.x, enemy.y - player.y) <= player.abilityRange) {
        enemy.health -= player.abilityDamage;
        if (enemy.health <= 0) defeatEnemy(enemy);
      }
    }
    return;
  }

  const target = nearestEnemy();
  player.frostNovaLocked = true;
  player.frostNovaTime = player.frostNovaDuration;
  player.frostNovaShotClock = 0;
  if (target) {
    player.frostNovaAngle = Math.atan2(target.y - player.y, target.x - player.x);
  } else {
    player.frostNovaAngle = player.facing > 0 ? 0 : Math.PI;
  }
}

function fireAt(target) {
  const dx = target.x - state.player.x;
  const dy = target.y - state.player.y;
  const distance = Math.hypot(dx, dy) || 1;
  if (state.player.melee) {
    const angle = Math.atan2(dy, dx);
    state.meleeEffects.push({
      x: state.player.x,
      y: state.player.y,
      angle,
      life: 0.38,
      maxLife: 0.38,
    });
    for (const enemy of [...state.enemies]) {
      const enemyDistance = Math.hypot(enemy.x - state.player.x, enemy.y - state.player.y);
      if (enemyDistance <= state.player.meleeRange) {
        const critical = Math.random() < state.player.critChance;
        enemy.health -= state.player.damage * (critical ? state.player.critMultiplier : 1);
        if (enemy.health <= 0) defeatEnemy(enemy);
      }
    }
    return;
  }
  const baseAngle = Math.atan2(dy, dx);
  for (let index = 0; index < state.player.projectileCount; index += 1) {
    const offsetIndex = index - (state.player.projectileCount - 1) / 2;
    const angle = baseAngle + offsetIndex * (12 * Math.PI / 180);
    const critical = Math.random() < state.player.critChance;
    state.projectiles.push({
      x: state.player.x,
      y: state.player.y,
      vx: Math.cos(angle) * state.player.projectileSpeed,
      vy: Math.sin(angle) * state.player.projectileSpeed,
      radius: 4,
      damage: state.player.damage * (critical ? state.player.critMultiplier : 1),
      pierce: state.player.pierce,
      hit: new Set(),
      life: 4,
    });
  }
}

function collectShard(shard) {
  state.xp += shard.value;
  while (state.xp >= state.nextXp) {
    state.xp -= state.nextXp;
    state.level += 1;
    state.nextXp = Math.ceil(state.nextXp * 1.36);
    showUpgradeChoices();
    break;
  }
}

function showUpgradeChoices() {
  state.paused = true;
  levelOverlay.classList.remove("hidden");
  upgradeOptions.replaceChildren();
  const characterUpgrades = state.player.melee ? meleeUpgrades : rangedUpgrades;
  const personalUpgrades = selectedCharacterId === "absinthe"
    ? absinthePersonalUpgrades
    : state.player.melee ? meleePersonalUpgrades : rangedPersonalUpgrades;
  const availablePersonalUpgrades = personalUpgrades.filter((upgrade) =>
    state.player.abilityUnlocked
      ? !upgrade.name.startsWith("Unlock:")
      : upgrade.name.startsWith("Unlock:")
  );
  const pool = [
    ...commonUpgrades,
    ...characterUpgrades,
    ...availablePersonalUpgrades,
    ...(state.level >= 3
      ? selectedCharacterId === "absinthe" ? absintheEvolutionUpgrades : evolutionUpgrades
      : []),
  ];
  const choices = pool.sort(() => Math.random() - 0.5).slice(0, 3);
  choices.forEach((upgrade, index) => {
    const button = document.createElement("button");
    button.className = "upgrade-card";
    const category = meleeUpgrades.includes(upgrade)
      ? "MELEE"
      : rangedUpgrades.includes(upgrade)
        ? "RANGED"
        : meleePersonalUpgrades.includes(upgrade)
          ? "PERSONAL"
        : rangedPersonalUpgrades.includes(upgrade)
          || absinthePersonalUpgrades.includes(upgrade)
          ? "PERSONAL"
        : evolutionUpgrades.includes(upgrade)
          || absintheEvolutionUpgrades.includes(upgrade)
          ? "EVOLUTION"
        : "COMMON";
    button.innerHTML = `<span class="upgrade-number">0${index + 1} // ${category}</span><strong>${upgrade.name}</strong><span>${upgrade.description}</span>`;
    button.addEventListener("click", () => {
      upgrade.apply(state.player);
      levelOverlay.classList.add("hidden");
      state.paused = false;
      updateHud();
    }, { once: true });
    upgradeOptions.append(button);
  });
  upgradeOptions.querySelector("button")?.focus();
}

function enemyDamage(enemy, damage) {
  enemy.health -= damage;
  if (gameSettings.damageNumbers) {
    state.damageNumbers.push({ x: enemy.x, y: enemy.y, text: String(Math.round(damage)), life: 0.65 });
  }
  if (enemy.health <= 0) defeatEnemy(enemy);
}

function defeatEnemy(enemy) {
  const index = state.enemies.indexOf(enemy);
  if (index === -1) return;
  state.enemies.splice(index, 1);
  state.kills += 1;
  if (enemy.enemyType === "priestess") endVictory();
  state.metaProgress.kills += 1;
  state.combo += 1;
  state.comboClock = 3;
  if (state.player.killHeal > 0) {
    state.player.health = Math.min(state.player.maxHealth, state.player.health + state.player.killHeal);
  }
  const shardCount = enemy.enemyType === "boss" ? 8 : enemy.enemyType === "elite" ? 3 : 1;
  for (let shardIndex = 0; shardIndex < shardCount; shardIndex += 1) {
    const angle = (shardIndex / shardCount) * Math.PI * 2;
    state.shards.push({
      x: enemy.x + Math.cos(angle) * 12,
      y: enemy.y + Math.sin(angle) * 12,
      radius: 5,
      value: 1,
    });
  }
  for (let i = 0; i < 5; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    state.particles.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * 55, vy: Math.sin(angle) * 55, life: 0.3, color: enemy.hue });
  }
}

function endGame() {
  state.over = true;
  saveMetaProgress();
  document.querySelector("#final-time").textContent = formatTime(state.elapsed);
  document.querySelector("#final-kills").textContent = state.kills;
  document.querySelector("#final-level").textContent = state.level;
  document.querySelector("#final-combo").textContent = state.combo;
  gameOverOverlay.classList.remove("hidden");
  document.querySelector("#restart").focus();
  playTone(110, 0.35, "sawtooth");
}

function endVictory() {
  state.over = true;
  state.victory = true;
  state.metaProgress.wins += 1;
  saveMetaProgress();
  victoryOverlay.classList.remove("hidden");
  document.querySelector("#victory-time").textContent = formatTime(state.elapsed);
  document.querySelector("#victory-kills").textContent = state.kills;
  document.querySelector("#victory-restart").focus();
  playTone(523, 0.12, "triangle");
  setTimeout(() => playTone(659, 0.14, "triangle"), 140);
  setTimeout(() => playTone(784, 0.22, "triangle"), 300);
}

function update(delta) {
  state.screenShake = Math.max(0, state.screenShake - delta * 30);
  if (state.paused || state.over) return;
  state.elapsed += delta;
  state.wave = Math.floor(state.elapsed / waveDuration) + 1;
  state.comboClock -= delta;
  if (state.comboClock <= 0) state.combo = 0;
  if (state.combo > 1) {
    comboMeter.classList.remove("hidden");
    comboCount.textContent = `${state.combo}x`;
  } else {
    comboMeter.classList.add("hidden");
  }

  state.blessingClock -= delta;
  if (state.blessingClock <= 0) {
    const blessings = [
      ["LAST LIGHT", () => { state.player.damage *= 1.08; }],
      ["SPEED CURRENT", () => { state.player.speed *= 1.1; }],
      ["RECOVERY FIELD", () => { state.player.health = state.player.maxHealth; }],
      ["IRON ECHO", () => { state.player.damageReduction = Math.min(0.6, state.player.damageReduction + 0.08); }],
    ];
    const blessing = blessings[Math.floor(Math.random() * blessings.length)];
    blessing[1]();
    blessingBanner.textContent = blessing[0];
    blessingBanner.classList.remove("hidden");
    setTimeout(() => blessingBanner.classList.add("hidden"), 2200);
    state.blessingClock = 30;
  }

  for (const number of state.damageNumbers) {
    number.y -= 26 * delta;
    number.life -= delta;
  }
  state.damageNumbers = state.damageNumbers.filter((number) => number.life > 0);

  if (state.elapsed >= 300 && !state.priestessSpawned) {
    spawnPriestess();
    state.priestessSpawned = true;
  }
  const progress = Math.min(1, state.elapsed / state.victoryTime);
  missionProgressBar.style.width = `${progress * 100}%`;
  if (state.elapsed < 90) missionObjective.textContent = "REACH THE OUTER CHECKPOINT";
  else if (state.elapsed < 180) missionObjective.textContent = "CROSS THE COLLAPSED ZONE";
  else if (state.elapsed < 300) missionObjective.textContent = "REACH THE DOCTOR'S SHIP";
  spawnClock += delta;
  state.bossClock -= delta;
  if (state.bossClock <= 0) {
    spawnBoss();
    state.bossClock = 60;
  }

  state.hazardClock = (state.hazardClock || 12) - delta;
  if (state.hazardClock <= 0) {
    state.hazards.push({
      x: state.player.x + (Math.random() - 0.5) * width * 0.8,
      y: state.player.y + (Math.random() - 0.5) * height * 0.8,
      radius: 62,
      warn: 1.2,
      life: 4,
      damageCooldown: 0,
    });
    state.hazardClock = 12;
  }

  for (const hazard of state.hazards) {
    hazard.warn -= delta;
    hazard.life -= delta;
    hazard.damageCooldown -= delta;
    if (hazard.warn <= 0 && hazard.life > 0 && hazard.damageCooldown <= 0
      && Math.hypot(state.player.x - hazard.x, state.player.y - hazard.y) < hazard.radius) {
      const damage = 8 * (1 - state.player.damageReduction);
      state.player.health -= damage;
      triggerScreenShake(damage);
      hazard.damageCooldown = 0.8;
      if (state.player.health <= 0) endGame();
    }
  }
  state.hazards = state.hazards.filter((hazard) => hazard.life > 0);

  if (state.elapsed > 150 && state.allies.length === 0) {
    state.allies.push({ type: "RHODES MEDIC", fireClock: 0, healClock: 0 });
  }
  for (const ally of state.allies) {
    ally.fireClock -= delta;
    ally.healClock -= delta;
    if (ally.fireClock <= 0) {
      const target = nearestEnemy();
      if (target) {
        enemyDamage(target, 12);
        ally.fireClock = 1.8;
      }
    }
    if (ally.healClock <= 0) {
      state.player.health = Math.min(state.player.maxHealth, state.player.health + 3);
      ally.healClock = 4;
    }
  }

  const player = state.player;
  let moveX = player.frostNovaLocked ? 0 : Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft"));
  let moveY = player.frostNovaLocked ? 0 : Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup"));
  const moveLength = Math.hypot(moveX, moveY) || 1;
  if (moveX || moveY) {
    player.x += moveX / moveLength * player.speed * delta;
    player.y += moveY / moveLength * player.speed * delta;
  }
  player.isMoving = Boolean(moveX || moveY);
  if (moveX) player.facing = moveX > 0 ? 1 : -1;
  player.animationTime += delta * (player.isMoving ? 11 : 3);
  player.invulnerable = Math.max(0, player.invulnerable - delta);
  if (player.frostNovaLocked) {
    player.frostNovaTime -= delta;
    player.frostNovaShotClock -= delta;
    if (player.frostNovaShotClock <= 0) {
      for (let index = 0; index < player.frostNovaBolts; index += 1) {
        const offset = player.frostNovaBolts > 1 ? index / (player.frostNovaBolts - 1) - 0.5 : 0;
        const spread = offset * 0.24 + (Math.random() - 0.5) * 0.08;
        const angle = player.frostNovaAngle + spread;
        state.projectiles.push({
          x: player.x,
          y: player.y,
          vx: Math.cos(angle) * 540,
          vy: Math.sin(angle) * 540,
          radius: 6,
          damage: player.abilityDamage,
          pierce: 1,
          hit: new Set(),
          life: 2.5,
          ice: selectedCharacterId !== "absinthe",
          arcane: selectedCharacterId === "absinthe",
          slowClock: 2,
        });
      }
      player.frostNovaShotClock = 0.16;
    }
    if (player.frostNovaTime <= 0) {
      player.frostNovaLocked = false;
      player.abilityClock = player.abilityCooldown;
    }
  }
  player.abilityClock -= delta;
  if (player.spearThrowUnlocked) {
    player.spearClock -= delta;
    if (player.spearClock <= 0) {
      throwSpear();
      player.spearClock = 4;
    }
  }
  if (player.abilityUnlocked && !player.frostNovaLocked && player.abilityClock <= 0) {
    triggerCharacterAbility();
    if (!player.frostNovaLocked) player.abilityClock = player.abilityCooldown;
  }

  const spawnDelay = Math.max(0.28, 1.05 - state.elapsed * 0.006);
  while (spawnClock >= spawnDelay) {
    spawnClock -= spawnDelay;
    if (state.enemies.length < 65) spawnEnemy();
  }

  player.fireClock -= delta;
  const target = nearestEnemy();
  const targetDistance = target ? Math.hypot(target.x - player.x, target.y - player.y) : Infinity;
  const canAttack = player.melee ? targetDistance <= player.meleeRange : true;
  if (target && canAttack && player.fireClock <= 0) {
    fireAt(target);
    player.fireClock = player.fireDelay;
  }

  for (const enemy of state.enemies) {
    const dx = player.x - enemy.x;
    const dy = player.y - enemy.y;
    const distance = Math.hypot(dx, dy) || 1;
    enemy.animationTime += delta * 7;
    if (enemy.enemyType === "priestess") {
      if (!enemy.phaseTwo && enemy.health / enemy.maxHealth <= 0.5) {
        enemy.phaseTwo = true;
        enemy.speed *= 1.35;
        blessingBanner.textContent = "PRIESTESS // PHASE TWO";
        blessingBanner.classList.remove("hidden");
        setTimeout(() => blessingBanner.classList.add("hidden"), 2200);
      }
      enemy.volleyClock -= delta;
      if (enemy.volleyClock <= 0) {
        for (let index = 0; index < (enemy.phaseTwo ? 16 : 10); index += 1) {
          const angle = index / (enemy.phaseTwo ? 16 : 10) * Math.PI * 2;
          state.projectiles.push({
            x: enemy.x,
            y: enemy.y,
            vx: Math.cos(angle) * (enemy.phaseTwo ? 360 : 280),
            vy: Math.sin(angle) * (enemy.phaseTwo ? 360 : 280),
            radius: 5,
            damage: enemy.phaseTwo ? 18 : 14,
            pierce: 0,
            hit: new Set(),
            life: 4,
            enemyShot: true,
          });
        }
        enemy.volleyClock = enemy.phaseTwo ? 2.2 : 3.5;
      }
    }
    enemy.slowClock = Math.max(0, enemy.slowClock - delta);
    const enemySpeed = enemy.speed * (enemy.slowClock > 0 ? 0.35 : 1);
    if (distance > player.radius + enemy.radius - 1) {
      enemy.x += dx / distance * enemySpeed * delta;
      enemy.y += dy / distance * enemySpeed * delta;
    } else if (player.invulnerable <= 0) {
      const contactDamage = enemy.enemyType === "priestess" ? 38 : enemy.enemyType === "boss" ? 28 : enemy.enemyType === "elite" ? 18 : 12;
      const damage = contactDamage * (1 - player.damageReduction);
      player.health -= damage;
      triggerScreenShake(damage);
      player.invulnerable = 0.65;
      if (player.health <= 0) {
        player.health = 0;
        endGame();
        break;
      }
    }
  }

  for (const projectile of state.projectiles) {
    projectile.x += projectile.vx * delta;
    projectile.y += projectile.vy * delta;
    projectile.life -= delta;
    if (projectile.enemyShot
      && Math.hypot(projectile.x - state.player.x, projectile.y - state.player.y) < projectile.radius + state.player.radius
      && state.player.invulnerable <= 0) {
      const damage = projectile.damage * (1 - state.player.damageReduction);
      state.player.health -= damage;
      triggerScreenShake(damage);
      state.player.invulnerable = 0.45;
      projectile.expired = true;
      if (state.player.health <= 0) endGame();
    }
    for (const enemy of state.enemies) {
      if (projectile.hit.has(enemy)) continue;
      if (Math.hypot(projectile.x - enemy.x, projectile.y - enemy.y) < projectile.radius + enemy.radius) {
        enemy.health -= projectile.damage;
        if (projectile.ice) enemy.slowClock = projectile.slowClock || 2;
        projectile.hit.add(enemy);
        projectile.pierce -= 1;
        if (enemy.health <= 0) defeatEnemy(enemy);
        if (projectile.pierce < 0) {
          projectile.expired = true;
          break;
        }
      }
    }
  }
  state.projectiles = state.projectiles.filter((shot) => !shot.expired && shot.life > 0);

  for (const shard of state.shards) {
    const distance = Math.hypot(player.x - shard.x, player.y - shard.y);
    if (distance < player.collectRange) {
      shard.x += (player.x - shard.x) / (distance || 1) * (190 + (player.collectRange - distance) * 4) * delta;
      shard.y += (player.y - shard.y) / (distance || 1) * (190 + (player.collectRange - distance) * 4) * delta;
    }
    if (distance < player.radius + shard.radius + 3) {
      shard.collected = true;
      collectShard(shard);
      if (state.paused) break;
    }
  }
  state.shards = state.shards.filter((shard) => !shard.collected);

  for (const particle of state.particles) {
    particle.x += particle.vx * delta;
    particle.y += particle.vy * delta;
    particle.life -= delta;
  }
  state.particles = state.particles.filter((particle) => particle.life > 0);
  for (const effect of state.abilityEffects) effect.life -= delta;
  state.abilityEffects = state.abilityEffects.filter((effect) => effect.life > 0);
  for (const effect of state.meleeEffects) effect.life -= delta;
  state.meleeEffects = state.meleeEffects.filter((effect) => effect.life > 0);
  updateHud();
}

function drawBackground() {
  ctx.fillStyle = "#090d0d";
  ctx.fillRect(0, 0, width, height);

  const cameraX = state.player.x - width / 2;
  const cameraY = state.player.y - height / 2;
  const tileSize = 48;
  const startTileX = Math.floor(cameraX / tileSize) - 1;
  const startTileY = Math.floor(cameraY / tileSize) - 1;
  const tileCountX = Math.ceil(width / tileSize) + 3;
  const tileCountY = Math.ceil(height / tileSize) + 3;

  ctx.imageSmoothingEnabled = false;
  for (let tileY = startTileY; tileY < startTileY + tileCountY; tileY += 1) {
    for (let tileX = startTileX; tileX < startTileX + tileCountX; tileX += 1) {
      const screenX = tileX * tileSize - cameraX;
      const screenY = tileY * tileSize - cameraY;
      const hash = Math.abs(tileX * 73856093 ^ tileY * 19349663);

      ctx.fillStyle = hash % 4 === 0 ? "#18251d" : "#1b2a20";
      ctx.fillRect(screenX, screenY, tileSize, tileSize);

      ctx.fillStyle = hash % 5 === 0 ? "#213226" : "#1d2d22";
      ctx.fillRect(screenX + 8, screenY + 10, 8, 5);
      ctx.fillRect(screenX + 28, screenY + 32, 12, 4);

      ctx.fillStyle = "#4e6847";
      if (hash % 3 === 0) {
        ctx.fillRect(screenX + 6, screenY + 20, 3, 8);
        ctx.fillRect(screenX + 9, screenY + 17, 3, 11);
        ctx.fillRect(screenX + 12, screenY + 22, 3, 6);
      } else if (hash % 7 === 0) {
        ctx.fillStyle = "#66715a";
        ctx.fillRect(screenX + 30, screenY + 24, 7, 7);
        ctx.fillRect(screenX + 35, screenY + 20, 5, 8);
        ctx.fillStyle = "#4b5747";
        ctx.fillRect(screenX + 31, screenY + 29, 8, 4);
      }

      if (hash % 29 === 0) {
        ctx.fillStyle = "#101d14";
        ctx.fillRect(screenX + 14, screenY + 10, 20, 24);
        ctx.fillRect(screenX + 10, screenY + 16, 28, 14);
        ctx.fillStyle = "#35553a";
        ctx.fillRect(screenX + 14, screenY + 8, 20, 12);
        ctx.fillRect(screenX + 8, screenY + 16, 32, 8);
        ctx.fillStyle = "#46704a";
        ctx.fillRect(screenX + 16, screenY + 8, 8, 6);
        ctx.fillStyle = "#4b3828";
        ctx.fillRect(screenX + 21, screenY + 30, 7, 12);
      }
    }
  }

  for (const mark of state.backgroundMarks) {
    ctx.fillStyle = `rgb(213 169 87 / ${mark.alpha})`;
    ctx.fillRect(mark.x, mark.y, mark.size, mark.size);
  }
}

function draw() {
  ctx.save();
  const shake = gameSettings.screenShake && !gameSettings.reducedEffects ? state.screenShake : 0;
  if (shake > 0) {
    ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  }
  drawBackground();
  const cameraX = state.player.x - width / 2;
  const cameraY = state.player.y - height / 2;

  for (const number of state.damageNumbers) {
    ctx.save();
    ctx.globalAlpha = Math.max(0, number.life / 0.65);
    ctx.fillStyle = "#f4d9a0";
    ctx.font = "700 12px monospace";
    ctx.textAlign = "center";
    ctx.fillText(number.text, number.x - cameraX, number.y - cameraY);
    ctx.restore();
  }

  for (const hazard of state.hazards) {
    const screenX = hazard.x - cameraX;
    const screenY = hazard.y - cameraY;
    ctx.save();
    ctx.translate(screenX, screenY);
    ctx.globalAlpha = hazard.warn > 0 ? 0.35 : 0.7;
    ctx.fillStyle = hazard.warn > 0 ? "#d4a357" : "#cf5d47";
    ctx.beginPath();
    ctx.arc(0, 0, hazard.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#f1c16c";
    ctx.lineWidth = 3;
    ctx.setLineDash([8, 8]);
    ctx.stroke();
    ctx.restore();
  }

  for (const shard of state.shards) {
    ctx.save();
    ctx.translate(shard.x - cameraX, shard.y - cameraY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#e2bd67";
    ctx.fillRect(-shard.radius / 2, -shard.radius / 2, shard.radius, shard.radius);
    ctx.restore();
  }

  for (const enemy of state.enemies) {
    const enemyScale = enemy.enemyType === "priestess" ? 4.2 : enemy.enemyType === "boss" ? 3.2 : enemy.enemyType === "elite" ? 1.9 : 1.35;
    const enemySprite = enemy.enemyType === "priestess" ? priestessImage : enemyImage;
    const spriteWidth = (enemySprite.naturalWidth || enemy.radius * 2) * enemyScale;
    const spriteHeight = (enemySprite.naturalHeight || enemy.radius * 2) * enemyScale;
    const enemyBob = Math.sin(enemy.animationTime) * 2;
    const enemyLean = Math.atan2(state.player.y - enemy.y, state.player.x - enemy.x) * 0.04;
    if (enemy.enemyType !== "normal") {
      ctx.save();
      ctx.translate(enemy.x - cameraX, enemy.y - cameraY);
      ctx.fillStyle = enemy.enemyType === "boss"
        ? "rgb(215 125 85 / 18%)"
        : enemy.enemyType === "priestess"
          ? "rgb(157 121 189 / 20%)"
          : "rgb(127 195 180 / 16%)";
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius * (enemy.enemyType === "boss" ? 1.8 : 1.45), 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    ctx.save();
    ctx.translate(enemy.x - cameraX, enemy.y - cameraY + enemyBob);
    ctx.rotate(enemyLean);
    ctx.scale(enemy.x < state.player.x ? 1 : -1, 1);
    if (enemySprite.complete && enemySprite.naturalWidth > 0) {
      ctx.drawImage(enemySprite, -spriteWidth / 2, -spriteHeight / 2, spriteWidth, spriteHeight);
    } else {
      ctx.beginPath();
      ctx.fillStyle = `${enemy.hue}30`;
      ctx.arc(0, 0, enemy.radius + 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = enemy.hue;
      ctx.arc(0, 0, enemy.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.fillStyle = "#171b1b";
      ctx.arc(0, 0, enemy.radius * 0.38, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    const barWidth = 30;
    const barHeight = 4;
    const barX = enemy.x - cameraX - barWidth / 2;
    const barY = enemy.y - cameraY - spriteHeight / 2 - 7;
    ctx.fillStyle = "rgb(9 13 14 / 90%)";
    ctx.fillRect(barX, barY, barWidth, barHeight);
    ctx.fillStyle = enemy.health / enemy.maxHealth > 0.35 ? "#87cdbd" : "#d56f58";
    ctx.fillRect(barX, barY, barWidth * Math.max(0, enemy.health / enemy.maxHealth), barHeight);
  }

  for (const projectile of state.projectiles) {
    ctx.beginPath();
    if (projectile.spear) {
      const angle = Math.atan2(projectile.vy, projectile.vx);
      ctx.save();
      ctx.translate(projectile.x - cameraX, projectile.y - cameraY);
      ctx.rotate(angle);
      ctx.strokeStyle = "#d7ddd7";
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-18, 0);
      ctx.lineTo(18, 0);
      ctx.stroke();
      ctx.fillStyle = "#d6a957";
      ctx.beginPath();
      ctx.moveTo(24, 0);
      ctx.lineTo(10, -7);
      ctx.lineTo(10, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else if (projectile.arcane) {
      ctx.save();
      ctx.translate(projectile.x - cameraX, projectile.y - cameraY);
      ctx.fillStyle = "#c5a5ff";
      ctx.shadowColor = "#8c5bd6";
      ctx.shadowBlur = gameSettings.reducedEffects ? 0 : 16;
      ctx.beginPath();
      ctx.arc(0, 0, projectile.radius + 2, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    } else if (projectile.ice) {
      ctx.save();
      ctx.translate(projectile.x - cameraX, projectile.y - cameraY);
      ctx.fillStyle = "#a8efff";
      ctx.shadowColor = "#56cced";
      ctx.shadowBlur = gameSettings.reducedEffects ? 0 : 14;
      ctx.rotate(Math.atan2(projectile.vy, projectile.vx));
      ctx.beginPath();
      ctx.moveTo(10, 0);
      ctx.lineTo(-5, -6);
      ctx.lineTo(-2, 0);
      ctx.lineTo(-5, 6);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      ctx.fillStyle = "#f3d37e";
      ctx.shadowColor = "#e9b64e";
      ctx.shadowBlur = gameSettings.reducedEffects ? 0 : 12;
      ctx.arc(projectile.x - cameraX, projectile.y - cameraY, projectile.radius, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.shadowBlur = 0;
  }

  for (const effect of state.meleeEffects) {
    const progress = 1 - effect.life / effect.maxLife;
    ctx.save();
    ctx.translate(effect.x - cameraX, effect.y - cameraY);
    ctx.rotate(effect.angle);
    ctx.globalAlpha = Math.max(0, effect.life / effect.maxLife);
    ctx.strokeStyle = "#f3d37e";
    ctx.lineWidth = 7;
    ctx.shadowColor = "#d6a957";
    ctx.shadowBlur = gameSettings.reducedEffects ? 0 : 14;
    ctx.beginPath();
    ctx.arc(0, 0, state.player.meleeRange * 0.82, -1.25 + progress * 0.2, 1.25 + progress * 0.2);
    ctx.stroke();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#fff1b8";
    ctx.beginPath();
    ctx.arc(0, 0, state.player.meleeRange * 0.58, -1.05 + progress * 0.2, 1.05 + progress * 0.2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  for (const effect of state.abilityEffects) {
    const progress = 1 - effect.life / effect.maxLife;
    ctx.save();
    ctx.translate(effect.x - cameraX, effect.y - cameraY);
    ctx.globalAlpha = Math.max(0, effect.life / effect.maxLife);
    ctx.strokeStyle = effect.type === "melee" ? "#e8bd67" : "#82d9cb";
    ctx.lineWidth = effect.type === "melee" ? 8 : 4;
    ctx.shadowColor = ctx.strokeStyle;
    ctx.shadowBlur = gameSettings.reducedEffects ? 0 : 16;
    ctx.beginPath();
    ctx.arc(0, 0, effect.range * (0.35 + progress * 0.65), 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  if (!gameSettings.reducedEffects) {
    for (const particle of state.particles) {
      ctx.globalAlpha = Math.max(0, particle.life / 0.3);
      ctx.fillStyle = particle.color;
      ctx.fillRect(particle.x - cameraX, particle.y - cameraY, 3, 3);
    }
  }
  ctx.globalAlpha = 1;

  const player = state.player;
  const flicker = player.invulnerable > 0 && Math.floor(player.invulnerable * 16) % 2 === 0;
  const selectedCharacter = characters.find((character) => character.id === selectedCharacterId);
  const sprite = selectedCharacter?.video || selectedCharacter?.image;
  const spriteReady = selectedCharacter?.video
    ? selectedCharacter.video.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA && selectedCharacter.video.videoWidth > 0
    : selectedCharacter?.image.complete && selectedCharacter.image.naturalWidth > 0;
  if (!flicker && sprite && spriteReady) {
    const spriteHeight = 96;
    const sourceWidth = selectedCharacter.video ? selectedCharacter.video.videoWidth : selectedCharacter.image.naturalWidth;
    const sourceHeight = selectedCharacter.video ? selectedCharacter.video.videoHeight : selectedCharacter.image.naturalHeight;
    const spriteWidth = spriteHeight * sourceWidth / sourceHeight;
    const bob = player.isMoving ? Math.abs(Math.sin(player.animationTime)) * 3 : Math.sin(player.animationTime) * 0.8;
    const squash = player.isMoving ? 1 + Math.sin(player.animationTime * 2) * 0.015 : 1;
    ctx.save();
    ctx.translate(width / 2, height / 2 - bob);
    ctx.scale(player.facing * squash, 1 / squash);
    ctx.drawImage(sprite, -spriteWidth / 2, -spriteHeight / 2, spriteWidth, spriteHeight);
    ctx.restore();
  }
  ctx.restore();
}

function frame(timestamp) {
  const delta = Math.min((timestamp - lastFrame) / 1000 || 0, 0.05);
  lastFrame = timestamp;
  update(delta);
  draw();
  drawMinimap();
  requestAnimationFrame(frame);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  keys.add(key);
  if (key === "escape" && selectedCharacterId && !state.over) {
    if (pauseOverlay.classList.contains("hidden")) {
      pauseOverlay.classList.remove("hidden");
      state.paused = true;
    } else {
      pauseOverlay.classList.add("hidden");
      state.paused = false;
      lastFrame = performance.now();
    }
  }
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
window.addEventListener("resize", resize);
function advanceStory() {
  if (storyProgress < storySlides.length - 1) {
    storyProgress += 1;
    renderStorySlide();
  } else {
    storyIntro.classList.add("hidden");
    characterSelectOverlay.classList.remove("hidden");
  }
}

storyContinue.addEventListener("click", advanceStory);
window.addEventListener("keydown", (event) => {
  if (!storyIntro.classList.contains("hidden") && ["enter", " ", "arrowright"].includes(event.key.toLowerCase())) {
    event.preventDefault();
    advanceStory();
  }
});
deployButton.addEventListener("click", () => {
  if (!selectedCharacterId) return;
  playTone(440, 0.12, "triangle");
  state.metaProgress.runs += 1;
  saveMetaProgress();
  const selectedCharacter = characters.find((character) => character.id === selectedCharacterId);
  state.player.melee = Boolean(selectedCharacter?.melee);
  if (state.player.melee) {
    state.player.abilityCooldown = 7;
    state.player.abilityClock = 0;
  } else {
    state.player.abilityCooldown = 8;
    state.player.abilityClock = 0;
  }
  characterSelectOverlay.classList.add("hidden");
  state.paused = false;
  lastFrame = performance.now();
});
document.querySelector("#resume-game").addEventListener("click", () => {
  pauseOverlay.classList.add("hidden");
  state.paused = false;
  lastFrame = performance.now();
});
document.querySelector("#pause-restart").addEventListener("click", () => {
  pauseOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  levelOverlay.classList.add("hidden");
  state = createState();
  spawnClock = 0;
  selectedCharacterId = null;
  deployButton.disabled = true;
  deployButton.innerHTML = 'SELECT AN OPERATOR <span aria-hidden="true">↗</span>';
  characterSelectOverlay.classList.remove("hidden");
  updateHud();
});
document.querySelector("#victory-restart").addEventListener("click", () => {
  victoryOverlay.classList.add("hidden");
  gameOverOverlay.classList.add("hidden");
  levelOverlay.classList.add("hidden");
  state = createState();
  spawnClock = 0;
  selectedCharacterId = null;
  for (const card of characterRoster.querySelectorAll(".character-card")) {
    card.classList.remove("selected");
    card.setAttribute("aria-pressed", "false");
  }
  deployButton.disabled = true;
  deployButton.innerHTML = 'SELECT AN OPERATOR <span aria-hidden="true">↗</span>';
  storyIntro.classList.add("hidden");
  characterSelectOverlay.classList.remove("hidden");
  lastFrame = performance.now();
  updateHud();
});
for (const setting of document.querySelectorAll(".settings-grid input")) {
  setting.addEventListener("change", () => {
    const settings = {
      volume: Number(document.querySelector("#volume-setting").value),
      shake: document.querySelector("#shake-setting").checked,
      numbers: document.querySelector("#numbers-setting").checked,
      effects: document.querySelector("#effects-setting").checked,
    };
    gameSettings.volume = settings.volume;
    gameSettings.screenShake = settings.shake;
    gameSettings.damageNumbers = settings.numbers;
    gameSettings.reducedEffects = settings.effects;
    document.querySelector(".game-shell").classList.toggle("reduced-effects", gameSettings.reducedEffects);
    try {
      localStorage.setItem("last-light-settings", JSON.stringify(settings));
    } catch (error) {
      console.warn("Could not save game settings.", error);
    }
  });
}

document.querySelector("#mobile-ability").addEventListener("pointerdown", (event) => {
  event.preventDefault();
  if (!state.player.abilityUnlocked) return;
  if (state.player.abilityClock <= 0) {
    triggerCharacterAbility();
    if (!state.player.frostNovaLocked) state.player.abilityClock = state.player.abilityCooldown;
  }
});

for (const button of document.querySelectorAll(".mobile-controls button")) {
  const key = button.dataset.key;
  button.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    keys.add(key);
  });
  button.addEventListener("pointerup", () => keys.delete(key));
  button.addEventListener("pointercancel", () => keys.delete(key));
  button.addEventListener("pointerleave", () => keys.delete(key));
}
document.querySelector("#restart").addEventListener("click", () => {
  gameOverOverlay.classList.add("hidden");
  levelOverlay.classList.add("hidden");
  state = createState();
  spawnClock = 0;
  selectedCharacterId = null;
  for (const card of characterRoster.querySelectorAll(".character-card")) {
    card.classList.remove("selected");
    card.setAttribute("aria-pressed", "false");
  }
  deployButton.disabled = true;
  deployButton.innerHTML = 'SELECT AN OPERATOR <span aria-hidden="true">↗</span>';
  storyIntro.classList.add("hidden");
  characterSelectOverlay.classList.remove("hidden");
  lastFrame = performance.now();
  updateHud();
});

resize();
renderCharacterRoster();
renderStorySlide();
state = createState();
try {
  const settings = JSON.parse(localStorage.getItem("last-light-settings") || "{}");
  const savedVolume = Number(settings.volume);
  if (settings.volume !== undefined && Number.isFinite(savedVolume)) {
    gameSettings.volume = Math.min(100, Math.max(0, savedVolume));
  }
  if (typeof settings.shake === "boolean") gameSettings.screenShake = settings.shake;
  if (typeof settings.numbers === "boolean") gameSettings.damageNumbers = settings.numbers;
  if (typeof settings.effects === "boolean") gameSettings.reducedEffects = settings.effects;
} catch (error) {
  console.warn("Could not load saved game settings.", error);
}
document.querySelector("#volume-setting").value = String(gameSettings.volume);
document.querySelector("#shake-setting").checked = gameSettings.screenShake;
document.querySelector("#numbers-setting").checked = gameSettings.damageNumbers;
document.querySelector("#effects-setting").checked = gameSettings.reducedEffects;
document.querySelector(".game-shell").classList.toggle("reduced-effects", gameSettings.reducedEffects);
updateHud();
requestAnimationFrame(frame);
