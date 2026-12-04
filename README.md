# Starlight Survey

[![Make.fun competition](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/Ryanefri10/starlight-survey/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![Reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/Ryanefri10/starlight-survey/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

Pilot the survey ship **SS Wayfarer** across the Kestrel Reach star map. Visit nine
planets, moons, derelicts and anomalies, scan each one to log what you found, and
finish the survey before the mission clock runs out.

## How to play

- **W / ↑** — thrust · **A / D** — steer · **hold mouse** — fly toward the cursor
- **E or Space** — hold to scan a nearby site (keep the beam steady until it completes)
- **P** — pause · **M** — mute · **R** — launch a new survey after the mission ends

Fly to a planet or anomaly, hold **E** until the scan ring closes, and the discovery
goes into the log with its resources: Helium-3, Alloy, Bio-samples and Relics.
Thrust burns fuel — drift back to **Haven Station** to refuel — and asteroids cost
hull. Survey all 9 sites to complete the mission; run out of fuel, hull or time and
the mission is over.

## The game

- A 3600×2600 star map with 9 survey sites: Veyra, Thalassa, Korr, Myrrh, Ilsa,
  Tarn, The Shard, Whisper Nebula and Old Beacon, plus Haven Station
- Thrust-and-drift ship physics, asteroid belt, fuel and hull management,
  6:00 mission clock, discovery log, star-map minimap and nearest-site compass
- Title, pause, survey-complete and mission-over screens; WebAudio synth sound
  effects (no audio files); starfield, nebulae, particles and screen shake
- Static files under `game/` only — no network requests, no build step

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

Screenshots are real renders of the game's own code (`shots.json` lists the
`?shot=` staging used for each one).

Built for the [Make the best space exploration game](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
competition on make.fun.
