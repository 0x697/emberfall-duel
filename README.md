# emberfall-duel

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/0x697/emberfall-duel/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/0x697/emberfall-duel/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Emberfall Duel is a three-shrine card duel against Warden Vex. Ember burns Thorn, Thorn drinks Tide, Tide quenches Ember, and Star pairs with anything. Spend energy to place cards on the West, Heart and East shrines, read Vex's telegraphed intent, counter his suit for +3 lane power, and win shrines to deal their margin as damage. First to burn the other's 30 life, or the higher life after 9 rounds, wins.

Static files under `game/`, no network, keyboard and mouse. Source layout: `game/src/cards.js` (pool and suits), `state.js` (rules engine), `ai.js` (the Warden), `render.js` (table and cards), `effects.js` (embers, floaters, synth), `main.js` (screens and input).

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080.

---

<sub>Entered on [make.fun](https://make.fun/?ref=swjweg7v&utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
