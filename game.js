const canvas = document.querySelector("#arena");
const ctx = canvas.getContext("2d");
const characters = [
  { id: "field-operator-01", name: "FIELD OPERATOR 01", imagePath: "assets/images/image.png" },
  { id: "field-operator-02", name: "FIELD OPERATOR 02", imagePath: "assets/images/image copy.png" },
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

const upgrades = [
  { name: "Heavy Hitter", description: "Increase projectile damage by 25%.", apply: (player) => { player.damage *= 1.25; } },
  { name: "Rapid Targeting", description: "Attack 20% more often.", apply: (player) => { player.fireDelay *= 0.8; } },
  { name: "Reinforced Armor", description: "Restore 30 health and increase maximum health.", apply: (player) => { player.maxHealth += 30; player.health = Math.min(player.maxHealth, player.health + 30); } },
  { name: "Lightweight Gear", description: "Increase movement speed by 15%.", apply: (player) => { player.speed *= 1.15; } },
  { name: "Extended Magazine", description: "Projectiles pierce one additional enemy.", apply: (player) => { player.pierce += 1; } },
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
      x: width / 2,
      y: height / 2,
      radius: 12,
      speed: 165,
      health: 100,
      maxHealth: 100,
      damage: 24,
      fireDelay: 2,
      fireClock: 0,
      pierce: 0,
      invulnerable: 0,
      isMoving: false,
      facing: 1,
      animationTime: 0,
    },
    enemies: [],
    projectiles: [],
    shards: [],
    particles: [],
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
  if (state) {
    state.player.x = Math.min(Math.max(state.player.x, 20), width - 20);
    state.player.y = Math.min(Math.max(state.player.y, 20), height - 20);
  }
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
    info.innerHTML = `<span class="character-role">AVAILABLE OPERATOR 0${index + 1}</span><strong>${character.name}</strong><span>Automatic attacks · Ranged combat</span>`;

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
  const side = Math.floor(Math.random() * 4);
  const margin = 30;
  const position = [
    { x: Math.random() * width, y: -margin },
    { x: width + margin, y: Math.random() * height },
    { x: Math.random() * width, y: height + margin },
    { x: -margin, y: Math.random() * height },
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

function fireAt(target) {
  const dx = target.x - state.player.x;
  const dy = target.y - state.player.y;
  const distance = Math.hypot(dx, dy) || 1;
  state.projectiles.push({
    x: state.player.x,
    y: state.player.y,
    vx: dx / distance * 510,
    vy: dy / distance * 510,
    radius: 4,
    damage: state.player.damage,
    pierce: state.player.pierce,
    hit: new Set(),
  });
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
  const choices = [...upgrades].sort(() => Math.random() - 0.5).slice(0, 3);
  choices.forEach((upgrade, index) => {
    const button = document.createElement("button");
    button.className = "upgrade-card";
    button.innerHTML = `<span class="upgrade-number">0${index + 1}</span><strong>${upgrade.name}</strong><span>${upgrade.description}</span>`;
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
  player.x = Math.max(player.radius, Math.min(width - player.radius, player.x));
  player.y = Math.max(player.radius, Math.min(height - player.radius, player.y));
  player.invulnerable = Math.max(0, player.invulnerable - delta);

  const spawnDelay = Math.max(0.28, 1.05 - state.elapsed * 0.006);
  while (spawnClock >= spawnDelay) {
    spawnClock -= spawnDelay;
    if (state.enemies.length < 65) spawnEnemy();
  }

  player.fireClock -= delta;
  const target = nearestEnemy();
  if (target && player.fireClock <= 0) {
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
      player.health -= 12;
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
  state.projectiles = state.projectiles.filter((shot) => !shot.expired && shot.x > -20 && shot.x < width + 20 && shot.y > -20 && shot.y < height + 20);

  for (const shard of state.shards) {
    const distance = Math.hypot(player.x - shard.x, player.y - shard.y);
    if (distance < 75) {
      shard.x += (player.x - shard.x) / (distance || 1) * (190 + (75 - distance) * 4) * delta;
      shard.y += (player.y - shard.y) / (distance || 1) * (190 + (75 - distance) * 4) * delta;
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

  for (const shard of state.shards) {
    ctx.save();
    ctx.translate(shard.x, shard.y);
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
    ctx.translate(enemy.x, enemy.y + enemyBob);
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
    const barX = enemy.x - barWidth / 2;
    const barY = enemy.y - spriteHeight / 2 - 7;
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
    ctx.arc(projectile.x, projectile.y, projectile.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  for (const particle of state.particles) {
    ctx.globalAlpha = Math.max(0, particle.life / 0.3);
    ctx.fillStyle = particle.color;
    ctx.fillRect(particle.x, particle.y, 3, 3);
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
    ctx.translate(player.x, player.y - bob);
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
