// Starlight Survey — the survey itself: ship physics, scanning, resources,
// the discovery log, asteroids, fuel and hull, and the mission clock.
// The world is pure state plus one update step; rendering lives in render.js.
import {
  ASTEROID_COUNT, FUEL_MAX, FUEL_SCAN_DRAIN, FUEL_THRUST_DRAIN, HOME, HULL_MAX,
  MISSION_TIME, SCAN_RANGE, SCAN_TIME, SHIP_DRAG, SHIP_MAX_SPEED, SHIP_RADIUS,
  SHIP_THRUST, SHIP_TURN, SITES, WORLD_H, WORLD_W,
} from './config.js';
import { makeRandom, range } from './random.js';
import { keyDown } from './input.js';

export function createWorld(seed) {
  const random = makeRandom(seed);
  const stars = [];
  for (let i = 0; i < 420; i++) {
    stars.push({
      x: random() * WORLD_W, y: random() * WORLD_H,
      r: range(random, 0.6, 2.2), tw: range(random, 0, Math.PI * 2),
      layer: random() < 0.5 ? 0.35 : 0.7,
    });
  }
  const nebulae = [];
  const nebColors = ['#1b2a5e', '#3d1a4e', '#123f3a', '#4e1a2e'];
  for (let i = 0; i < 9; i++) {
    nebulae.push({
      x: random() * WORLD_W, y: random() * WORLD_H,
      r: range(random, 260, 520), color: nebColors[i % nebColors.length],
    });
  }
  const asteroids = [];
  for (let i = 0; i < ASTEROID_COUNT; i++) {
    let x = random() * WORLD_W;
    let y = random() * WORLD_H;
    // Keep the launch lane and the sites clear of rocks.
    const nearSite = SITES.some((s) => Math.hypot(s.x - x, s.y - y) < s.radius + 160)
      || Math.hypot(HOME.x - x, HOME.y - y) < 260;
    if (nearSite) { x = (x + 700) % WORLD_W; y = (y + 500) % WORLD_H; }
    asteroids.push({
      x, y, radius: range(random, 12, 30),
      vx: range(random, -22, 22), vy: range(random, -22, 22),
      rot: random() * Math.PI * 2, vr: range(random, -0.4, 0.4),
      seed: random() * 100,
    });
  }
  return {
    seed,
    screen: 'title', // title | play | pause | complete | over
    time: 0,
    clock: MISSION_TIME,
    ship: { x: HOME.x + 120, y: HOME.y + 40, vx: 0, vy: 0, angle: -Math.PI / 2, thrusting: false },
    fuel: FUEL_MAX,
    hull: HULL_MAX,
    resources: { he3: 0, alloy: 0, bio: 0, relic: 0 },
    score: 0,
    surveyed: new Set(),
    scan: null, // { site, progress }
    scanHold: false, // staged screenshot: freeze the scan ring in place
    log: [],
    asteroids,
    stars,
    nebulae,
    particles: [],
    invuln: 0,
    endReason: '',
    stats: { scans: 0, hits: 0, distance: 0 },
    shake: 0,
    refuelNote: 0,
  };
}

export function addLog(world, text) {
  world.log.unshift({ t: world.clock, text });
  if (world.log.length > 40) world.log.length = 40;
}

export function formatClock(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function nearestUnsurveyedSite(world) {
  const { ship } = world;
  let best = null;
  let bestDist = Infinity;
  for (const site of SITES) {
    if (world.surveyed.has(site.id)) continue;
    const d = Math.hypot(site.x - ship.x, site.y - ship.y) - site.radius;
    if (d < bestDist) { bestDist = d; best = site; }
  }
  return best ? { site: best, dist: bestDist } : null;
}

function burst(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    world.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      life: 0.5 + Math.random() * 0.5, maxLife: 1, color, size: 1.5 + Math.random() * 2.5,
    });
  }
}

function completeSurvey(world, site, audio) {
  world.surveyed.add(site.id);
  world.resources[site.resource] += site.amount;
  world.score += site.score;
  world.stats.scans++;
  world.scan = null;
  addLog(world, `SURVEYED ${site.name} — ${site.blurb}`);
  burst(world, site.x, site.y, '#ffe9a8', 26, 130);
  if (audio) audio.discover();
  if (world.surveyed.size === SITES.length) {
    world.screen = 'complete';
    world.endReason = 'All 9 sites surveyed — the Kestrel Reach is mapped.';
    if (audio) audio.fanfare();
  }
}

function endMission(world, reason, audio) {
  if (world.screen !== 'play') return;
  world.screen = 'over';
  world.endReason = reason;
  if (audio) audio.fail();
}

export function updateWorld(world, input, dt, audio) {
  world.time += dt;
  if (world.shake > 0) world.shake = Math.max(0, world.shake - dt * 30);
  if (world.invuln > 0) world.invuln -= dt;
  if (world.refuelNote > 0) world.refuelNote -= dt;

  // Particles drift and fade on every screen.
  for (const p of world.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.life -= dt;
  }
  world.particles = world.particles.filter((p) => p.life > 0);

  if (world.screen === 'title') {
    if (input.mouse.clicked || (input.pressed && (input.pressed.has('Enter') || input.pressed.has('Space')))) {
      world.screen = 'play';
      addLog(world, 'Launch from Haven Station — survey the Kestrel Reach.');
      if (audio) { audio.unlock(); audio.blip(); }
    }
    return;
  }
  if (world.screen === 'pause') {
    if (input.pressed && (input.pressed.has('KeyP') || input.pressed.has('Escape'))) {
      world.screen = 'play';
    }
    return;
  }
  if (world.screen === 'complete' || world.screen === 'over') {
    if (input.pressed && (input.pressed.has('KeyR') || input.pressed.has('Enter'))) {
      const fresh = createWorld(world.seed);
      Object.assign(world, fresh);
      world.screen = 'play';
      addLog(world, 'New survey launched from Haven Station.');
    }
    return;
  }

  // --- play ---
  const ship = world.ship;
  if (input.pressed && (input.pressed.has('KeyP') || input.pressed.has('Escape'))) {
    world.screen = 'pause';
    if (audio) audio.thrustStop();
    return;
  }
  if (input.pressed && input.pressed.has('KeyM') && audio) {
    audio.toggleMute();
  }

  // Steering: arrows / A,D turn; W / Up thrusts. Holding the mouse steers the
  // nose toward the cursor and thrusts, so the game plays one-handed too.
  const turnLeft = keyDown(input, 'ArrowLeft', 'KeyA');
  const turnRight = keyDown(input, 'ArrowRight', 'KeyD');
  if (turnLeft) ship.angle -= SHIP_TURN * dt;
  if (turnRight) ship.angle += SHIP_TURN * dt;

  let thrusting = keyDown(input, 'ArrowUp', 'KeyW');
  if (input.mouse.down) {
    const dx = input.mouseWorldX - ship.x;
    const dy = input.mouseWorldY - ship.y;
    const dist = Math.hypot(dx, dy);
    if (dist > 30) {
      const target = Math.atan2(dy, dx);
      let diff = target - ship.angle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      ship.angle += Math.max(-SHIP_TURN * dt, Math.min(SHIP_TURN * dt, diff));
      thrusting = true;
    }
  }
  ship.thrusting = thrusting && world.fuel > 0;
  if (ship.thrusting) {
    ship.vx += Math.cos(ship.angle) * SHIP_THRUST * dt;
    ship.vy += Math.sin(ship.angle) * SHIP_THRUST * dt;
    world.fuel = Math.max(0, world.fuel - FUEL_THRUST_DRAIN * dt);
    const bx = ship.x - Math.cos(ship.angle) * 16;
    const by = ship.y - Math.sin(ship.angle) * 16;
    world.particles.push({
      x: bx, y: by,
      vx: -Math.cos(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      vy: -Math.sin(ship.angle) * 90 + (Math.random() - 0.5) * 30,
      life: 0.35, maxLife: 0.35, color: Math.random() < 0.5 ? '#ffb347' : '#7fd0ff',
      size: 2 + Math.random() * 2,
    });
    if (audio) audio.thrustStart();
  } else if (audio) {
    audio.thrustStop();
  }

  // Drag and speed cap, then move.
  const drag = Math.max(0, 1 - SHIP_DRAG * dt);
  ship.vx *= drag;
  ship.vy *= drag;
  const speed = Math.hypot(ship.vx, ship.vy);
  if (speed > SHIP_MAX_SPEED) {
    ship.vx = (ship.vx / speed) * SHIP_MAX_SPEED;
    ship.vy = (ship.vy / speed) * SHIP_MAX_SPEED;
  }
  const prevX = ship.x;
  const prevY = ship.y;
  ship.x += ship.vx * dt;
  ship.y += ship.vy * dt;
  world.stats.distance += Math.hypot(ship.x - prevX, ship.y - prevY);
  // World edges bounce softly instead of ending the run.
  if (ship.x < 20) { ship.x = 20; ship.vx = Math.abs(ship.vx) * 0.5; }
  if (ship.x > WORLD_W - 20) { ship.x = WORLD_W - 20; ship.vx = -Math.abs(ship.vx) * 0.5; }
  if (ship.y < 20) { ship.y = 20; ship.vy = Math.abs(ship.vy) * 0.5; }
  if (ship.y > WORLD_H - 20) { ship.y = WORLD_H - 20; ship.vy = -Math.abs(ship.vy) * 0.5; }

  // Mission clock.
  world.clock -= dt;
  if (world.clock <= 0) {
    world.clock = 0;
    endMission(world, `Mission clock ran out — ${world.surveyed.size} of ${SITES.length} sites surveyed.`, audio);
    return;
  }

  // Refuel at Haven Station: drift close and the tanks fill.
  const homeDist = Math.hypot(HOME.x - ship.x, HOME.y - ship.y);
  if (homeDist < HOME.radius + 90 && world.fuel < FUEL_MAX) {
    world.fuel = Math.min(FUEL_MAX, world.fuel + 22 * dt);
    if (world.refuelNote <= 0) {
      world.refuelNote = 1;
      if (audio) audio.refuel();
    }
  }

  // Scanning: hold E (or Space) near an unsurveyed site, or hold the mouse
  // while close to one. Leaving range or releasing breaks the lock. A staged
  // screenshot (scanHold) keeps the beam frozen at its set progress.
  const near = nearestUnsurveyedSite(world);
  const wantScan = keyDown(input, 'KeyE', 'Space') || (input.mouse.down && near && near.dist < 60);
  if (world.scan && world.scanHold) {
    // Staged shot: hold the scan ring steady, beam stays lit.
  } else if (near && near.dist < SCAN_RANGE && wantScan && world.fuel > 0) {
    if (!world.scan || world.scan.site.id !== near.site.id) {
      world.scan = { site: near.site, progress: 0 };
    }
    world.scan.progress += dt / SCAN_TIME;
    world.fuel = Math.max(0, world.fuel - FUEL_SCAN_DRAIN * dt);
    if (Math.random() < dt * 6 && audio) audio.scanTick(world.scan.progress);
    if (world.scan.progress >= 1) completeSurvey(world, near.site, audio);
  } else {
    world.scan = null;
  }

  // Asteroids drift; a hit costs hull and knocks the ship away.
  for (const rock of world.asteroids) {
    rock.x += rock.vx * dt;
    rock.y += rock.vy * dt;
    rock.rot += rock.vr * dt;
    if (rock.x < -40) rock.x = WORLD_W + 40;
    if (rock.x > WORLD_W + 40) rock.x = -40;
    if (rock.y < -40) rock.y = WORLD_H + 40;
    if (rock.y > WORLD_H + 40) rock.y = -40;
    const d = Math.hypot(rock.x - ship.x, rock.y - ship.y);
    if (d < rock.radius + SHIP_RADIUS && world.invuln <= 0) {
      world.hull -= ASTEROID_HIT_DAMAGE;
      world.stats.hits++;
      world.invuln = 1.2;
      world.shake = 14;
      const push = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx += Math.cos(push) * 260;
      ship.vy += Math.sin(push) * 260;
      burst(world, ship.x, ship.y, '#ff6b4a', 14, 160);
      if (audio) audio.thud();
      if (world.hull <= 0) {
        world.hull = 0;
        endMission(world, 'Hull breached by an asteroid — the Wayfarer is lost.', audio);
        return;
      }
    }
  }

  // Out of fuel far from home: stranded.
  if (world.fuel <= 0 && homeDist > HOME.radius + 90) {
    endMission(world, 'Fuel tanks dry, far from Haven Station — the Wayfarer drifts silent.', audio);
  }
}
