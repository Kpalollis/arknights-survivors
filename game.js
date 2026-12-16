const canvas = document.querySelector("#arena");
const ctx = canvas.getContext("2d");
const rangedPersonalUpgrades = [
  { name: "Orbital Amplifier", description: "Pulse Barrage fires 2 more volleys.", apply: (player) => { player.abilityBolts += 2; } },
  { name: "Pulse Accelerator", description: "Pulse Barrage cooldown is reduced by 15%.", apply: (player) => { player.abilityCooldown *= 0.85; } },
  { name: "Charged Rounds", description: "Pulse Barrage damage increases by 50%.", apply: (player) => { player.abilityDamage *= 1.5; } },
  { name: "Kinetic Core", description: "Gain 12% movement speed while firing.", apply: (player) => { player.speed *= 1.12; } },
];

const meleePersonalUpgrades = [
  { name: "Crescent Edge", description: "Blade Surge deals 50% more damage.", apply: (player) => { player.abilityDamage *= 1.5; } },
  { name: "Fury Circuit", description: "Blade Surge cooldown is reduced by 15%.", apply: (player) => { player.abilityCooldown *= 0.85; } },
  { name: "Crushing Arc", description: "Blade Surge reaches 25% farther.", apply: (player) => { player.abilityRange *= 1.25; } },
  { name: "Relentless Guard", description: "Gain 40 maximum health and 10% damage reduction.", apply: (player) => { player.maxHealth += 40; player.health += 40; player.damageReduction = Math.min(0.6, player.damageReduction + 0.1); } },
];

const characters = [
  {
    id: "field-operator-01",
    name: "Frost Nova",
    imagePath: "assets/images/image.png",
    melee: false,
    abilityName: "Frost Nova",
    abilityDescription: "Freezes and damages nearby enemies every 8 seconds.",
  },
  {
    id: "field-operator-02",
    name: "PATRIOT",
    imagePath: "assets/images/image copy.png",
    melee: true,
    abilityName: "BLADE SURGE",
    abilityDescription: "Unleashes a damaging close-range arc every 7 seconds.",
  },
].map((character) => {
  const image = new Image();
  image.addEventListener("error", () => console.error(`Could not load operator image: ${character.imagePath}`));
  image.src = character.imagePath;
  return { ...character, image };
});
const enemyImage = new Image();
enemyImage.addEventListener("error", () => console.error("Could not load enemy image: assets/images/image copy 2.png"));
enemyImage.src = "assets/images/image copy 2.png";
const timerElement = document.querySelector("#timer");
const levelElement = document.querySelector("#level");
const waveElement = document.querySelector("#wave");
const killsElement = document.querySelector("#kills");
const healthLabel = document.querySelector("#health-label");
const healthBar = document.querySelector("#health-bar");
const xpLabel = document.querySelector("#xp-label");
const xpBar = document.querySelector("#xp-bar");
const characterSelectOverlay = document.querySelector("#character-select");
const characterRoster = document.querySelector("#character-roster");
const deployButton = document.querySelector("#deploy");
const levelOverlay = document.querySelector("#level-overlay");
const upgradeOptions = document.querySelector("#upgrade-options");
const gameOverOverlay = document.querySelector("#game-over");
const keys = new Set();
const waveDuration = 30;
const baseEnemyHealth = 48;
const enemyHealthPerWave = 24;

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

let width = 0;
let height = 0;
let lastFrame = 0;
let spawnClock = 0;
let state;
let selectedCharacterId = null;

function createState() {
  return {
    elapsed: 0,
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
      abilityCooldown: 8,
      abilityClock: 0,
      abilityDamage: 36,
      abilityRange: 130,
      abilityBolts: 8,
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
    backgroundMarks: Array.from({ length: 75 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      size: Math.random() * 2 + 1,
      alpha: Math.random() * 0.22 + 0.04,
    })),
  };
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
}

function selectCharacter(characterId) {
  selectedCharacterId = characterId;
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
    const image = document.createElement("img");
    image.src = character.imagePath;
    image.alt = `Portrait of ${character.name}`;
    portrait.append(image);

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
  state.enemies.push({
    ...position,
    radius: 9 + Math.random() * 3,
    speed: 54 + Math.random() * 28 + Math.min(state.elapsed * 0.2, 36),
    health: maxHealth,
    maxHealth,
    damageClock: 0,
    hue: Math.random() < 0.5 ? "#d46d55" : "#c39350",
    animationTime: Math.random() * Math.PI * 2,
  });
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

function triggerCharacterAbility() {
  const player = state.player;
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

  state.abilityEffects.push({
    type: "ranged",
    x: player.x,
    y: player.y,
    range: 150,
    life: 0.7,
    maxLife: 0.7,
  });
  for (let index = 0; index < player.abilityBolts; index += 1) {
    const angle = (index / player.abilityBolts) * Math.PI * 2;
    state.projectiles.push({
      x: player.x,
      y: player.y,
      vx: Math.cos(angle) * 420,
      vy: Math.sin(angle) * 420,
      radius: 5,
      damage: player.abilityDamage,
      pierce: 1,
      hit: new Set(),
      life: 3,
    });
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
  const personalUpgrades = state.player.melee ? meleePersonalUpgrades : rangedPersonalUpgrades;
  const pool = [...commonUpgrades, ...characterUpgrades, ...personalUpgrades];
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
          ? "PERSONAL"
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

function defeatEnemy(enemy) {
  const index = state.enemies.indexOf(enemy);
  if (index === -1) return;
  state.enemies.splice(index, 1);
  state.kills += 1;
  if (state.player.killHeal > 0) {
    state.player.health = Math.min(state.player.maxHealth, state.player.health + state.player.killHeal);
  }
  state.shards.push({ x: enemy.x, y: enemy.y, radius: 5, value: 1 });
  for (let i = 0; i < 5; i += 1) {
    const angle = Math.random() * Math.PI * 2;
    state.particles.push({ x: enemy.x, y: enemy.y, vx: Math.cos(angle) * 55, vy: Math.sin(angle) * 55, life: 0.3, color: enemy.hue });
  }
}

function endGame() {
  state.over = true;
  document.querySelector("#final-time").textContent = formatTime(state.elapsed);
  document.querySelector("#final-kills").textContent = state.kills;
  gameOverOverlay.classList.remove("hidden");
  document.querySelector("#restart").focus();
}

function update(delta) {
  if (state.paused || state.over) return;
  state.elapsed += delta;
  state.wave = Math.floor(state.elapsed / waveDuration) + 1;
  spawnClock += delta;

  const player = state.player;
  let moveX = Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft"));
  let moveY = Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup"));
  const moveLength = Math.hypot(moveX, moveY) || 1;
  if (moveX || moveY) {
    player.x += moveX / moveLength * player.speed * delta;
    player.y += moveY / moveLength * player.speed * delta;
  }
  player.isMoving = Boolean(moveX || moveY);
  if (moveX) player.facing = moveX > 0 ? 1 : -1;
  player.animationTime += delta * (player.isMoving ? 11 : 3);
  player.invulnerable = Math.max(0, player.invulnerable - delta);
  player.abilityClock -= delta;
  if (player.abilityClock <= 0) {
    triggerCharacterAbility();
    player.abilityClock = player.abilityCooldown;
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
    if (distance > player.radius + enemy.radius - 1) {
      enemy.x += dx / distance * enemy.speed * delta;
      enemy.y += dy / distance * enemy.speed * delta;
    } else if (player.invulnerable <= 0) {
      player.health -= 12 * (1 - player.damageReduction);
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
    for (const enemy of state.enemies) {
      if (projectile.hit.has(enemy)) continue;
      if (Math.hypot(projectile.x - enemy.x, projectile.y - enemy.y) < projectile.radius + enemy.radius) {
        enemy.health -= projectile.damage;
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
  drawBackground();
  const cameraX = state.player.x - width / 2;
  const cameraY = state.player.y - height / 2;

  for (const shard of state.shards) {
    ctx.save();
    ctx.translate(shard.x - cameraX, shard.y - cameraY);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#e2bd67";
    ctx.fillRect(-shard.radius / 2, -shard.radius / 2, shard.radius, shard.radius);
    ctx.restore();
  }

  for (const enemy of state.enemies) {
    const spriteWidth = (enemyImage.naturalWidth || enemy.radius * 2) * 1.35;
    const spriteHeight = (enemyImage.naturalHeight || enemy.radius * 2) * 1.35;
    const enemyBob = Math.sin(enemy.animationTime) * 2;
    const enemyLean = Math.atan2(state.player.y - enemy.y, state.player.x - enemy.x) * 0.04;
    ctx.save();
    ctx.translate(enemy.x - cameraX, enemy.y - cameraY + enemyBob);
    ctx.rotate(enemyLean);
    ctx.scale(enemy.x < state.player.x ? 1 : -1, 1);
    if (enemyImage.complete && enemyImage.naturalWidth > 0) {
      ctx.drawImage(enemyImage, -spriteWidth / 2, -spriteHeight / 2, spriteWidth, spriteHeight);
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
    ctx.fillStyle = "#f3d37e";
    ctx.shadowColor = "#e9b64e";
    ctx.shadowBlur = 12;
    ctx.arc(projectile.x - cameraX, projectile.y - cameraY, projectile.radius, 0, Math.PI * 2);
    ctx.fill();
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
    ctx.shadowBlur = 14;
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
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.arc(0, 0, effect.range * (0.35 + progress * 0.65), 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
  }

  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / 0.3);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x - cameraX, particle.y - cameraY, 3, 3);
  }
  ctx.globalAlpha = 1;

  const player = state.player;
  const flicker = player.invulnerable > 0 && Math.floor(player.invulnerable * 16) % 2 === 0;
  const selectedCharacter = characters.find((character) => character.id === selectedCharacterId);
  if (!flicker && selectedCharacter?.image.complete && selectedCharacter.image.naturalWidth > 0) {
    const spriteSize = 96;
    const bob = player.isMoving ? Math.abs(Math.sin(player.animationTime)) * 3 : Math.sin(player.animationTime) * 0.8;
    const squash = player.isMoving ? 1 + Math.sin(player.animationTime * 2) * 0.015 : 1;
    ctx.save();
    ctx.translate(width / 2, height / 2 - bob);
    ctx.scale(player.facing * squash, 1 / squash);
    ctx.drawImage(selectedCharacter.image, -spriteSize / 2, -spriteSize / 2, spriteSize, spriteSize);
    ctx.restore();
  }
}

function frame(timestamp) {
  const delta = Math.min((timestamp - lastFrame) / 1000 || 0, 0.05);
  lastFrame = timestamp;
  update(delta);
  draw();
  requestAnimationFrame(frame);
}

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) event.preventDefault();
  keys.add(key);
});
window.addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));
window.addEventListener("blur", () => keys.clear());
window.addEventListener("resize", resize);
deployButton.addEventListener("click", () => {
  if (!selectedCharacterId) return;
  const selectedCharacter = characters.find((character) => character.id === selectedCharacterId);
  state.player.melee = Boolean(selectedCharacter?.melee);
  if (state.player.melee) {
    state.player.abilityCooldown = 7;
    state.player.abilityClock = 7;
  } else {
    state.player.abilityCooldown = 8;
    state.player.abilityClock = 8;
  }
  characterSelectOverlay.classList.add("hidden");
  state.paused = false;
  lastFrame = performance.now();
});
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
  characterSelectOverlay.classList.remove("hidden");
  lastFrame = performance.now();
  updateHud();
});

resize();
renderCharacterRoster();
state = createState();
updateHud();
requestAnimationFrame(frame);
