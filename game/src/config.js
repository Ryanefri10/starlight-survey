// Starlight Survey — world constants and the survey map of the Kestrel Reach.
// Every site is a place worth reaching: a planet, a moon, a derelict or an
// anomaly, each holding one resource the survey is out to catalogue.
export const VIEW_W = 1280;
export const VIEW_H = 720;
export const WORLD_W = 3600;
export const WORLD_H = 2600;

export const SHIP_THRUST = 300; // px per second squared
export const SHIP_TURN = 3.6; // radians per second
export const SHIP_DRAG = 0.28; // velocity damping per second
export const SHIP_MAX_SPEED = 430;
export const SHIP_RADIUS = 14;

export const FUEL_MAX = 100;
export const FUEL_THRUST_DRAIN = 5.5; // per second of thrust
export const FUEL_SCAN_DRAIN = 1.2; // per second while scanning
export const HULL_MAX = 100;
export const ASTEROID_HIT_DAMAGE = 16;

export const SCAN_RANGE = 130; // beyond a site's radius, scanning may start
export const SCAN_TIME = 2.6; // seconds of steady scan to survey a site
export const MISSION_TIME = 360; // seconds on the mission clock

export const HOME = { x: 420, y: 1300, radius: 46 };

// name, kind, position, radius, colours, resource, amount, score, discovery line.
export const SITES = [
  { id: 'veyra', name: 'VEYRA', kind: 'Desert world', x: 980, y: 520, radius: 62,
    colors: ['#e8a34c', '#8a4f1d', '#f2c979'], resource: 'alloy', amount: 42, score: 420,
    blurb: 'Dune seas hide veins of star-forged alloy under the sand.' },
  { id: 'thalassa', name: 'THALASSA', kind: 'Ocean world', x: 1560, y: 360, radius: 70,
    colors: ['#2e7fd6', '#0d3f73', '#7fd0ff'], resource: 'bio', amount: 35, score: 525,
    blurb: 'Plankton blooms glow in the shallows — a living ocean.' },
  { id: 'korr', name: 'KORR', kind: 'Volcanic world', x: 2320, y: 620, radius: 58,
    colors: ['#d63a1e', '#571505', '#ffb347'], resource: 'he3', amount: 48, score: 480,
    blurb: 'Lava vents breathe helium-3 into the thin air.' },
  { id: 'myrrh', name: 'MYRRH', kind: 'Ringed gas giant', x: 2960, y: 1180, radius: 96,
    colors: ['#c9a86a', '#7a5c2e', '#efe0b0'], resource: 'he3', amount: 64, score: 640,
    blurb: 'Its rings are ice and light — helium-3 thick as fog.' },
  { id: 'ilsa', name: 'ILSA', kind: 'Ice moon', x: 2620, y: 2020, radius: 48,
    colors: ['#cfe8ff', '#5f8fb8', '#ffffff'], resource: 'bio', amount: 30, score: 450,
    blurb: 'Microbial mats under the ice, older than the Reach itself.' },
  { id: 'tarn', name: 'TARN', kind: 'Dead rock', x: 1780, y: 1960, radius: 54,
    colors: ['#8d8d99', '#3f3f4a', '#c9c9d4'], resource: 'alloy', amount: 26, score: 260,
    blurb: 'A stripped husk — but its core still holds good alloy.' },
  { id: 'shard', name: 'THE SHARD', kind: 'Anomaly', x: 3240, y: 720, radius: 40,
    colors: ['#b26bff', '#3d1a73', '#e3c2ff'], resource: 'relic', amount: 1, score: 800,
    blurb: 'A crystal that hums in a language no probe can parse.' },
  { id: 'whisper', name: 'WHISPER NEBULA', kind: 'Anomaly', x: 720, y: 2120, radius: 72,
    colors: ['#ff7fb0', '#5c1a44', '#ffc2da'], resource: 'bio', amount: 40, score: 600,
    blurb: 'Spore clouds drift through the pink dark, singing softly.' },
  { id: 'beacon', name: 'OLD BEACON', kind: 'Derelict station', x: 1240, y: 1080, radius: 38,
    colors: ['#9fb4c7', '#33475c', '#e8f2fa'], resource: 'relic', amount: 1, score: 800,
    blurb: 'A silent station from the first wave — its archive intact.' },
];

export const RESOURCE_LABELS = {
  he3: 'HELIUM-3',
  alloy: 'ALLOY',
  bio: 'BIO-SAMPLES',
  relic: 'RELICS',
};

export const ASTEROID_COUNT = 26;
