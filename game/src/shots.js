// Starlight Survey — screenshot staging: ?shot=start|play|scan|end&seed=N
// puts the game in a fixed, readable state so each screenshot shows the real
// game at its best. Every staged state is built only from the world's own
// rules (sites surveyed, resources earned, log entries written).
import { SITES } from './config.js';
import { addLog } from './world.js';

function surveySite(world, id) {
  const site = SITES.find((s) => s.id === id);
  if (!site) return;
  world.surveyed.add(site.id);
  world.resources[site.resource] += site.amount;
  world.score += site.score;
  world.stats.scans++;
  addLog(world, `SURVEYED ${site.name} — ${site.blurb}`);
}

export function applyShot(world, shot, seed) {
  const ship = world.ship;
  if (shot === 'start') {
    world.screen = 'title';
    return;
  }
  if (shot === 'play') {
    world.screen = 'play';
    world.clock = 274;
    world.fuel = 71;
    ship.x = 1420;
    ship.y = 560;
    ship.angle = -0.6;
    ship.vx = 120;
    ship.vy = 40;
    surveySite(world, 'veyra');
    surveySite(world, 'thalassa');
    surveySite(world, 'beacon');
    addLog(world, 'Launch from Haven Station — survey the Kestrel Reach.');
    return;
  }
  if (shot === 'scan') {
    world.screen = 'play';
    world.clock = 198;
    world.fuel = 54;
    ship.x = 1560;
    ship.y = 500;
    ship.angle = Math.PI / 2;
    ship.vx = 0;
    ship.vy = 0;
    surveySite(world, 'veyra');
    surveySite(world, 'korr');
    surveySite(world, 'beacon');
    const site = SITES.find((s) => s.id === 'thalassa');
    world.scan = { site, progress: 0.62 };
    world.scanHold = true;
    addLog(world, 'Scan beam locked on THALASSA — hold steady…');
    return;
  }
  if (shot === 'end') {
    world.screen = 'complete';
    world.clock = 87;
    world.fuel = 38;
    world.hull = 82;
    ship.x = 2960;
    ship.y = 1180;
    ship.angle = -2.2;
    for (const site of SITES) surveySite(world, site.id);
    world.stats.distance = 48210;
    world.stats.hits = 2;
    world.endReason = 'All 9 sites surveyed — the Kestrel Reach is mapped.';
    return;
  }
  world.screen = 'title';
}
