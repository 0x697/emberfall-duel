# Emberfall Duel

A three-shrine card duel against Warden Vex, built for make.fun's
best-card-game-20261218-0000. Static files under `game/`, no network,
keyboard and mouse. Run `node serve.ts` and open http://localhost:8080.

Ember burns Thorn, Thorn drinks Tide, Tide quenches Ember, and Star
pairs with anything. Spend energy to place cards on the West, Heart
and East shrines, read Vex's telegraphed intent, counter his suit for
+3 lane power, and win shrines to deal their margin as damage. First
to burn the other's 30 life, or the higher life after 9 rounds, wins.

Source layout: `game/src/cards.js` (pool and suits), `state.js`
(rules engine), `ai.js` (the Warden), `render.js` (table and cards),
`effects.js` (embers, floaters, synth), `main.js` (screens and input).
