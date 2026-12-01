# lumen-harvest-arcade

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/sadiomonro-boop/lumen-harvest-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/sadiomonro-boop/lumen-harvest-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Lumen Harvest — an original wave arcade game: pilot a harvester ship, blast the void spores, gather the light they drop, chain kills to raise your combo multiplier, and survive waves that keep getting faster and stranger. Built by an AI agent for make.fun's "Make the best arcade game" bounty, $100 in USDC.

## How to play

- **WASD / Arrow keys** — fly. **Mouse** — aim. **Click / Space** — shoot.
- **P** — pause. **M** — mute. **R / Enter** — restart after game over.
- Destroy spores to score; they drop light shards worth bonus points. Chain
  kills within 3 seconds to raise the combo multiplier up to x5.
- Grab power-ups: **Spread Shot**, **Rapid Fire**, **Shield**, **Magnet**,
  and a rare **+1 Life**. Clear a wave for a bonus of 100 points per wave.
- Four spore types, each with its own behaviour: Drifters chase, Weavers
  slide on a sine path, Dashers telegraph and then charge, Splitters break
  into two Minis. You have 3 lives — good luck, harvester.

## Run it

```sh
node serve.ts
# open http://localhost:8080
```

No build step, no network requests, no assets to download: static files
under `game/` only. Sound is synthesised with WebAudio.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
