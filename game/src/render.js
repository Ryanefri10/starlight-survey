// Starlight Survey — everything the player sees: the star map, the ship, the
// planets and anomalies, the HUD with its resource figures, the discovery
// log, the minimap, and the title / pause / end screens.
import {
  HOME, RESOURCE_LABELS, SHIP_RADIUS, SITES, VIEW_H, VIEW_W, WORLD_H, WORLD_W,
} from './config.js';
import { formatClock } from './world.js';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function wrapText(ctx, text, maxWidth) {
  const words = text.split(' ');
  const lines = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function cameraFor(world) {
  let cx = world.ship.x - VIEW_W / 2;
  let cy = world.ship.y - VIEW_H / 2;
  if (world.screen === 'title') {
    cx = 900 + Math.sin(world.time * 0.05) * 300;
    cy = 700 + Math.cos(world.time * 0.04) * 200;
  }
  cx = Math.max(0, Math.min(WORLD_W - VIEW_W, cx));
  cy = Math.max(0, Math.min(WORLD_H - VIEW_H, cy));
  return { x: cx, y: cy };
}

function drawPlanet(ctx, site, surveyed) {
  const [base, dark, light] = site.colors;
  const grad = ctx.createRadialGradient(
    site.x - site.radius * 0.35, site.y - site.radius * 0.4, site.radius * 0.1,
    site.x, site.y, site.radius,
  );
  grad.addColorStop(0, light);
  grad.addColorStop(0.55, base);
  grad.addColorStop(1, dark);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius, 0, Math.PI * 2);
  ctx.fill();
  // Surface markings so each world reads as a place, not a ball.
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius * (0.35 + i * 0.22), Math.PI * (0.15 + i * 0.3), Math.PI * (0.9 + i * 0.25));
    ctx.stroke();
  }
  if (site.id === 'myrrh') {
    ctx.strokeStyle = 'rgba(239,224,176,0.75)';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.radius * 1.55, site.radius * 0.42, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(239,224,176,0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(site.x, site.y, site.radius * 1.8, site.radius * 0.52, -0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  if (site.kind === 'Anomaly') {
    const pulse = 0.5 + 0.5 * Math.sin(Date.now() / 300);
    ctx.strokeStyle = `rgba(226,194,255,${0.35 + pulse * 0.4})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(site.x, site.y, site.radius + 10 + pulse * 6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Name label and survey tick.
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = surveyed ? '#8dff9a' : '#ffffff';
  ctx.fillText(`${surveyed ? '✓ ' : ''}${site.name}`, site.x, site.y - site.radius - 12);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  ctx.fillText(site.kind, site.x, site.y + site.radius + 18);
}

function drawStation(ctx, x, y, radius) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = '#8dff9a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, radius, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#123f2a';
  ctx.beginPath();
  ctx.arc(0, 0, radius * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8dff9a';
  ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.beginPath();
    ctx.moveTo(Math.cos(a) * radius * 0.55, Math.sin(a) * radius * 0.55);
    ctx.lineTo(Math.cos(a) * radius, Math.sin(a) * radius);
    ctx.stroke();
  }
  ctx.restore();
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#8dff9a';
  ctx.fillText('HAVEN STATION — REFUEL', x, y - radius - 12);
}

function drawShip(ctx, world) {
  const { ship } = world;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  if (world.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.rotate(ship.angle);
  if (ship.thrusting) {
    const flame = 16 + Math.random() * 10;
    ctx.fillStyle = '#ffb347';
    ctx.beginPath();
    ctx.moveTo(-12, 7);
    ctx.lineTo(-12 - flame, 0);
    ctx.lineTo(-12, -7);
    ctx.closePath();
    ctx.fill();
  }
  // The Wayfarer: a swept survey skiff, cyan hull, gold cockpit.
  ctx.fillStyle = '#7fd0ff';
  ctx.beginPath();
  ctx.moveTo(20, 0);
  ctx.lineTo(-12, 11);
  ctx.lineTo(-7, 0);
  ctx.lineTo(-12, -11);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(6, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(127,208,255,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-7, 0);
  ctx.lineTo(-16, 0);
  ctx.stroke();
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, frac, color, label, text) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  roundRect(ctx, x, y, w, h, 4);
  ctx.fill();
  ctx.fillStyle = color;
  roundRect(ctx, x + 2, y + 2, Math.max(0, (w - 4) * Math.min(1, Math.max(0, frac))), h - 4, 3);
  ctx.fill();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(label, x, y - 4);
  ctx.textAlign = 'right';
  ctx.fillText(text, x + w, y - 4);
}

function drawHud(ctx, world) {
  ctx.save();
  // Top bar.
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  ctx.fillRect(0, 0, VIEW_W, 64);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(0, 64, VIEW_W, 1);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7fd0ff';
  ctx.font = 'bold 17px system-ui, sans-serif';
  ctx.fillText('STARLIGHT SURVEY', 16, 26);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('KESTREL REACH  ·  SS WAYFARER', 16, 44);

  drawBar(ctx, 300, 34, 150, 12, world.fuel / 100, world.fuel < 25 ? '#ff5a3c' : '#ffb347', 'FUEL', `${Math.round(world.fuel)}%`);
  drawBar(ctx, 470, 34, 150, 12, world.hull / 100, world.hull < 30 ? '#ff5a3c' : '#8dff9a', 'HULL', `${Math.round(world.hull)}%`);

  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px system-ui, sans-serif';
  ctx.fillText(`SCORE ${String(world.score).padStart(5, '0')}`, 760, 30);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`SITES ${world.surveyed.size} / ${SITES.length}`, 760, 48);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText(formatClock(world.clock), 1264, 30);
  ctx.font = '11px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.6)';
  ctx.fillText('MISSION CLOCK', 1264, 48);

  // Resource figures, top-right under the clock row.
  const res = world.resources;
  const parts = [
    `He-3 ${res.he3}`, `ALLOY ${res.alloy}`, `BIO ${res.bio}`, `RELIC ${res.relic}`,
  ];
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(parts.join('   ·   '), 1264, 84);

  // Discovery log, left edge.
  const logX = 16;
  const logY = 96;
  ctx.fillStyle = 'rgba(4,8,20,0.66)';
  roundRect(ctx, logX - 8, logY - 8, 348, 30 + Math.min(5, world.log.length) * 34, 8);
  ctx.fill();
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('— DISCOVERY LOG —', logX, logY + 10);
  ctx.font = '12px system-ui, sans-serif';
  const shown = world.log.slice(0, 5);
  shown.forEach((entry, i) => {
    ctx.fillStyle = i === 0 ? '#ffffff' : 'rgba(255,255,255,0.72)';
    const lines = wrapText(ctx, entry.text, 330);
    lines.slice(0, 2).forEach((line, j) => {
      ctx.fillText(line, logX, logY + 30 + i * 34 + j * 14);
    });
  });
  if (world.log.length === 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('No discoveries yet — fly to a planet and scan it.', logX, logY + 30);
  }

  // Minimap, bottom-right.
  const mapW = 230;
  const mapH = 164;
  const mapX = VIEW_W - mapW - 16;
  const mapY = VIEW_H - mapH - 16;
  ctx.fillStyle = 'rgba(4,8,20,0.72)';
  roundRect(ctx, mapX - 8, mapY - 22, mapW + 16, mapH + 30, 8);
  ctx.fill();
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText('STAR MAP', mapX, mapY - 8);
  ctx.fillStyle = 'rgba(20,32,64,0.9)';
  ctx.fillRect(mapX, mapY, mapW, mapH);
  const sx = (x) => mapX + (x / WORLD_W) * mapW;
  const sy = (y) => mapY + (y / WORLD_H) * mapH;
  ctx.fillStyle = '#8dff9a';
  ctx.beginPath();
  ctx.arc(sx(HOME.x), sy(HOME.y), 4, 0, Math.PI * 2);
  ctx.fill();
  for (const site of SITES) {
    const done = world.surveyed.has(site.id);
    ctx.fillStyle = done ? '#ffd24a' : '#ffffff';
    ctx.beginPath();
    ctx.arc(sx(site.x), sy(site.y), done ? 4.5 : 3, 0, Math.PI * 2);
    ctx.fill();
  }
  // Ship marker and view rectangle.
  ctx.strokeStyle = 'rgba(127,208,255,0.7)';
  ctx.lineWidth = 1;
  const cam = cameraFor(world);
  ctx.strokeRect(sx(cam.x), sy(cam.y), (VIEW_W / WORLD_W) * mapW, (VIEW_H / WORLD_H) * mapH);
  ctx.fillStyle = '#7fd0ff';
  ctx.beginPath();
  ctx.arc(sx(world.ship.x), sy(world.ship.y), 4, 0, Math.PI * 2);
  ctx.fill();

  // Controls hint, bottom-left.
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillStyle = 'rgba(255,255,255,0.55)';
  ctx.fillText('W/↑ thrust · A/D steer · hold mouse to fly · E / Space scan · P pause · M mute', 16, VIEW_H - 16);

  // Nearest-site compass hint.
  if (world.screen === 'play' && world.surveyed.size < SITES.length) {
    let best = null;
    let bestDist = Infinity;
    for (const site of SITES) {
      if (world.surveyed.has(site.id)) continue;
      const d = Math.hypot(site.x - world.ship.x, site.y - world.ship.y);
      if (d < bestDist) { bestDist = d; best = site; }
    }
    if (best) {
      const ang = Math.atan2(best.y - world.ship.y, best.x - world.ship.x);
      const hx = VIEW_W / 2 + Math.cos(ang) * 150;
      const hy = VIEW_H / 2 + Math.sin(ang) * 150;
      ctx.save();
      ctx.translate(hx, hy);
      ctx.rotate(ang);
      ctx.fillStyle = 'rgba(255,210,74,0.9)';
      ctx.beginPath();
      ctx.moveTo(14, 0);
      ctx.lineTo(-8, 8);
      ctx.lineTo(-8, -8);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd24a';
      ctx.fillText(`${best.name}  ${Math.round(bestDist)}m`, hx, hy + 28);
    }
  }

  ctx.restore();
}

function drawScanRing(ctx, world) {
  // World space: the ring circles the site being scanned.
  if (!world.scan) return;
  const { site, progress } = world.scan;
  ctx.strokeStyle = 'rgba(255,233,168,0.9)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 22, -Math.PI / 2, -Math.PI / 2 + progress * Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.25)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.radius + 22, -Math.PI / 2 + progress * Math.PI * 2, -Math.PI / 2 + Math.PI * 2);
  ctx.stroke();
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`SCANNING ${site.name} — ${Math.round(progress * 100)}%`, site.x, site.y - site.radius - 48);
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.fillText('Hold E — keep the beam steady', site.x, site.y + site.radius + 36);
}

function drawOverlayPanel(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(3,6,16,0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const w = 720;
  const h = 130 + lines.length * 26;
  const x = (VIEW_W - w) / 2;
  const y = (VIEW_H - h) / 2;
  ctx.fillStyle = 'rgba(8,14,32,0.95)';
  roundRect(ctx, x, y, w, h, 12);
  ctx.fill();
  ctx.strokeStyle = accent;
  ctx.lineWidth = 2;
  roundRect(ctx, x, y, w, h, 12);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = accent;
  ctx.font = 'bold 34px system-ui, sans-serif';
  ctx.fillText(title, VIEW_W / 2, y + 56);
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillStyle = '#ffffff';
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, y + 96 + i * 26));
}

export function render(ctx, world) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  const cam = cameraFor(world);
  const shakeX = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;
  const shakeY = world.shake > 0 ? (Math.random() - 0.5) * world.shake : 0;

  // Deep space background.
  ctx.fillStyle = '#05070f';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.save();
  ctx.translate(-cam.x + shakeX, -cam.y + shakeY);
  for (const neb of world.nebulae) {
    const grad = ctx.createRadialGradient(neb.x, neb.y, 0, neb.x, neb.y, neb.r);
    grad.addColorStop(0, neb.color);
    grad.addColorStop(1, 'rgba(5,7,15,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(neb.x, neb.y, neb.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const star of world.stars) {
    const tw = 0.5 + 0.5 * Math.sin(world.time * 1.5 + star.tw);
    ctx.globalAlpha = 0.35 + 0.65 * tw;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  drawStation(ctx, HOME.x, HOME.y, HOME.radius);
  for (const site of SITES) drawPlanet(ctx, site, world.surveyed.has(site.id));

  // Asteroids: grey lumps with a crater dot.
  for (const rock of world.asteroids) {
    ctx.save();
    ctx.translate(rock.x, rock.y);
    ctx.rotate(rock.rot);
    ctx.fillStyle = '#6d6d78';
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const r = rock.radius * (0.8 + 0.2 * Math.sin(rock.seed + i * 2.4));
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath();
    ctx.arc(rock.radius * 0.2, -rock.radius * 0.15, rock.radius * 0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Particles.
  for (const p of world.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  if (world.screen !== 'title') drawShip(ctx, world);
  if (world.screen === 'play') drawScanRing(ctx, world);
  ctx.restore();

  if (world.screen === 'play' || world.screen === 'pause') drawHud(ctx, world);

  if (world.screen === 'title') {
    ctx.fillStyle = 'rgba(3,6,16,0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#7fd0ff';
    ctx.font = 'bold 64px system-ui, sans-serif';
    ctx.fillText('STARLIGHT SURVEY', VIEW_W / 2, 210);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.fillText('Chart the Kestrel Reach  ·  SS Wayfarer', VIEW_W / 2, 252);
    ctx.fillStyle = '#ffffff';
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText('Nine worlds and wonders wait out there. Fly to each one, hold E to scan it,', VIEW_W / 2, 310);
    ctx.fillText('and log what you find before the mission clock runs out. Mind your fuel —', VIEW_W / 2, 336);
    ctx.fillText('Haven Station refuels you — and mind the asteroids. Survey them all to win.', VIEW_W / 2, 362);
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillStyle = '#8dff9a';
    ctx.fillText('W / ↑ thrust    A / D steer    hold mouse to fly    E or Space to scan    P pause    M mute', VIEW_W / 2, 420);
    const pulse = 0.6 + 0.4 * Math.sin(world.time * 3);
    ctx.globalAlpha = pulse;
    ctx.fillStyle = '#ffd24a';
    ctx.font = 'bold 24px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO LAUNCH', VIEW_W / 2, 500);
    ctx.globalAlpha = 1;
    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.fillText('Helium-3  ·  Alloy  ·  Bio-samples  ·  Relics — 9 sites, 6:00 on the clock', VIEW_W / 2, 548);
  }

  if (world.screen === 'pause') {
    drawOverlayPanel(ctx, 'PAUSED', [
      'The Wayfarer holds position. The Reach waits.',
      'Press P to resume · M to mute',
    ], '#7fd0ff');
  }

  if (world.screen === 'complete') {
    const res = world.resources;
    drawOverlayPanel(ctx, 'SURVEY COMPLETE', [
      world.endReason,
      `FINAL SCORE ${world.score}  ·  SITES ${world.surveyed.size} / ${SITES.length}  ·  TIME LEFT ${formatClock(world.clock)}`,
      `Helium-3 ${res.he3}   Alloy ${res.alloy}   Bio-samples ${res.bio}   Relics ${res.relic}`,
      `Distance flown ${Math.round(world.stats.distance)}m  ·  Scans ${world.stats.scans}  ·  Asteroid hits ${world.stats.hits}`,
      'Press R to survey the Reach again',
    ], '#ffd24a');
  }

  if (world.screen === 'over') {
    const res = world.resources;
    drawOverlayPanel(ctx, 'MISSION OVER', [
      world.endReason,
      `SCORE ${world.score}  ·  SITES ${world.surveyed.size} / ${SITES.length} surveyed`,
      `Helium-3 ${res.he3}   Alloy ${res.alloy}   Bio-samples ${res.bio}   Relics ${res.relic}`,
      'Press R to launch a new survey',
    ], '#ff5a3c');
  }
}
