// Emberfall Duel boot: screens (title, duel, win, loss), mouse and
// keyboard play, the Warden's reveal, shrine resolution, and the
// deterministic ?shot= fixtures used for the entry screenshots.

import { makeCard } from "./cards.js";
import { newMatch, startRound, canPlay, playCard, resolveRound, drawCards } from "./state.js";
import { wardenTurn } from "./ai.js";
import { renderHud, renderTable, renderHand, cardHtml } from "./render.js";
import { startEmbers, floater, sfx, toggleMute } from "./effects.js";

const hud = document.getElementById("hud");
const table = document.getElementById("table");
const handbar = document.getElementById("handbar");
const banner = document.getElementById("banner");
const overlay = document.getElementById("overlay");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 20261218;

let state = newMatch(seed);
let muted = false;
let busy = false;

startEmbers(document.getElementById("embers"));

function draw() {
  renderHud(hud, state);
  renderTable(table, state);
  renderHand(handbar, state, muted);
  wire();
}

function showBanner(html, ms = 1500) {
  banner.innerHTML = html;
  banner.classList.add("show");
  clearTimeout(showBanner.timer);
  showBanner.timer = setTimeout(() => banner.classList.remove("show"), ms);
}

function fighterCenter(side) {
  const el = hud.children[side === "foe" ? 2 : 0];
  const r = el.getBoundingClientRect();
  return [r.left + r.width / 2, r.top + r.height + 26];
}

function pickCard(uid) {
  if (busy || state.phase !== "play") return;
  const card = state.you.hand.find((c) => c.uid === uid);
  if (!card || card.cost > state.you.energy) return;
  state.selected = state.selected === uid ? null : uid;
  sfx.pick();
  draw();
}

function playSelected(laneIndex) {
  if (busy || state.selected == null) return;
  const card = state.you.hand.find((c) => c.uid === state.selected);
  if (!card || !canPlay(state, card, laneIndex)) return;
  const before = { you: state.you.hp, foe: state.foe.hp };
  playCard(state, "you", card.uid, laneIndex);
  state.selected = null;
  sfx.play();
  if (state.foe.hp < before.foe) floater(`-${before.foe - state.foe.hp}`, ...fighterCenter("foe"));
  if (state.you.hp > before.you) floater(`+${state.you.hp - before.you} ♥`, ...fighterCenter("you"), "heal");
  draw();
  checkEarlyEnd();
}

function checkEarlyEnd() {
  if (state.foe.hp <= 0 || state.you.hp <= 0) {
    state.phase = state.foe.hp <= 0 ? "win" : "loss";
    setTimeout(showEnd, 650);
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function endRound() {
  if (busy || state.phase !== "play") return;
  busy = true;
  state.selected = null;
  state.phase = "reveal";
  draw();
  showBanner("WARDEN VEX PLAYS…", 900);
  await wait(650);
  const played = wardenTurn(state);
  for (const _ of played) { sfx.foePlay(); draw(); await wait(300); }
  draw();
  await wait(550);
  const report = resolveRound(state);
  sfx.clash();
  document.querySelectorAll(".lane").forEach((el, i) => {
    if (report[i].diff !== 0) el.classList.add("clash");
  });
  const lines = report.filter((r) => r.diff !== 0)
    .map((r) => r.diff > 0 ? `Shrine ${r.lane + 1}: you deal ${r.dealt}` : `Shrine ${r.lane + 1}: Vex deals ${r.taken}`);
  showBanner(`${lines[0] || "Every shrine holds"}<span class="small">${lines.slice(1).join(" · ") || "No damage this round"}</span>`, 1900);
  if (report.some((r) => r.dealt)) { floater(`-${report.reduce((s, r) => s + r.dealt, 0)}`, ...fighterCenter("foe")); sfx.hurt(); }
  if (report.some((r) => r.taken)) floater(`-${report.reduce((s, r) => s + r.taken, 0)}`, ...fighterCenter("you"));
  draw();
  await wait(1700);
  busy = false;
  if (state.phase === "win" || state.phase === "loss" || state.phase === "draw") return showEnd();
  startRound(state);
  showBanner(`ROUND ${state.round}<span class="small">Energy refilled. Read Vex, then strike.</span>`, 1200);
  draw();
}

function statsHtml() {
  const s = state.stats;
  return `<div class="stats">
    <div class="stat"><div class="v">${state.round}</div><div class="k">rounds</div></div>
    <div class="stat"><div class="v">${s.dealt}</div><div class="k">damage dealt</div></div>
    <div class="stat"><div class="v">${s.bestLane}</div><div class="k">best shrine margin</div></div>
    <div class="stat"><div class="v">${s.combos}</div><div class="k">combo shrines</div></div>
  </div>`;
}

function showTitle() {
  state.phase = "title";
  const fan = ["magma-giant", "nova-saint", "deep-leviathan", "root-elder"]
    .map((id, i) => cardHtml(makeCard(id), { small: true })
      .replace('class="card', `style="--tilt:${(i - 1.5) * 7}deg" class="card`)).join("");
  overlay.innerHTML = `<div class="panel">
    <div class="kicker">A THREE-SHRINE CARD DUEL</div>
    <h1>EMBERFALL<br>DUEL</h1>
    <div class="tag">Out-read Warden Vex. Win shrines, stack combos, burn his 30 life to ash.</div>
    <div class="fan">${fan}</div>
    <div class="triangle"><span class="e">🔥 Ember</span> burns <span class="h">🌿 Thorn</span> ·
      <span class="h">Thorn</span> drinks <span class="t">🌊 Tide</span> ·
      <span class="t">Tide</span> quenches <span class="e">Ember</span> ·
      <span class="s">★ Star</span> pairs with anything for combo power</div>
    <div class="rules">
      <div class="rule"><b>1 · Play to shrines</b>Spend energy to place cards on West, Heart and East. Two cards per shrine, pairs combo for +2.</div>
      <div class="rule"><b>2 · Read the Warden</b>His intent tells his suit. Counter it for +3 lane power, or bait his Heart-shrine habit.</div>
      <div class="rule"><b>3 · Win the margin</b>The stronger shrine deals its margin as damage. Shrine bonuses heal, splash and draw.</div>
    </div>
    <button class="big" id="start">⚔ Begin the Duel</button>
    <div class="keys">Mouse: click card, click shrine &nbsp;·&nbsp; Keys: 1-7 pick, Q W E play, Enter ends round</div>
  </div>`;
  overlay.classList.add("open");
  document.getElementById("start").onclick = () => {
    overlay.classList.remove("open");
    startRound(state);
    showBanner("ROUND 1<span class=\"small\">Vex telegraphs his suit. Counter it.</span>", 1400);
    draw();
  };
}

function showEnd() {
  const win = state.phase === "win";
  const drawGame = state.phase === "draw";
  if (win) sfx.win(); else sfx.loss();
  overlay.innerHTML = `<div class="panel">
    <div class="kicker">${win ? "THE ASH GATE OPENS" : drawGame ? "THE EMBERS SETTLE" : "THE GATE STAYS SHUT"}</div>
    <h1 class="${win ? "" : "loss"}">${win ? "VICTORY!" : drawGame ? "A DRAW" : "DEFEAT"}</h1>
    <div class="tag">${win
      ? `Warden Vex bows over the ashes. You kept ${Math.max(0, state.you.hp)} life burning.`
      : drawGame ? "Neither lantern goes out. Vex demands a rematch."
      : `Vex keeps ${Math.max(0, state.foe.hp)} life and the gate. Read his intent and strike again.`}</div>
    ${statsHtml()}
    <button class="big" id="again">↻ Duel Again</button>
    <div class="keys">New shuffle every duel · 9 rounds · first to burn 30 life wins</div>
  </div>`;
  overlay.classList.add("open");
  document.getElementById("again").onclick = () => {
    state = newMatch((Math.random() * 1e9) | 0);
    overlay.classList.remove("open");
    startRound(state);
    draw();
  };
}

function wire() {
  handbar.querySelectorAll("#hand .card").forEach((el) => {
    el.onclick = () => pickCard(Number(el.dataset.uid));
  });
  table.querySelectorAll(".lane.targetable").forEach((el) => {
    el.onclick = () => playSelected(Number(el.dataset.lane));
  });
  const end = document.getElementById("endturn");
  if (end) end.onclick = endRound;
  const mute = document.getElementById("mute");
  if (mute) mute.onclick = () => { muted = toggleMute(); draw(); };
}

addEventListener("keydown", (e) => {
  if (overlay.classList.contains("open")) {
    if (e.key === "Enter" || e.key === " ") document.querySelector(".panel .big")?.click();
    return;
  }
  const n = Number(e.key);
  if (n >= 1 && n <= state.you.hand.length) pickCard(state.you.hand[n - 1].uid);
  const lane = { q: 0, w: 1, e: 2 }[e.key.toLowerCase()];
  if (lane != null) playSelected(lane);
  if (e.key === "Enter") endRound();
  if (e.key === "Escape") { state.selected = null; draw(); }
});

// ---- Screenshot fixtures: real game states, staged deterministically ----
function stageDuel() {
  state = newMatch(seed);
  startRound(state);
  state.round = 4;
  state.you.hp = 22; state.you.shield = 4; state.foe.hp = 17;
  state.you.energy = 4; state.you.maxEnergy = 6;
  state.intent = "aggressive";
  const put = (side, ids, lane) => ids.forEach((id) => state.lanes[lane][side].push(makeCard(id)));
  put("foe", ["pyre-knight", "cinder-imp"], 0);
  put("you", ["deep-leviathan"], 0);
  put("foe", ["ash-runner"], 1);
  put("you", ["vine-lancer", "briar-warden"], 1);
  put("foe", ["spark-dancer"], 2);
  put("you", ["comet-herald"], 2);
  state.you.hand = ["magma-giant", "wave-reaver", "thorn-archer", "moon-moth", "falling-star"].map(makeCard);
  state.foe.hand = ["mist-rogue", "seed-sprite", "foam-singer", "tide-oracle"].map(makeCard);
  state.selected = state.you.hand[1].uid;
  draw();
  showBanner("TIDE QUENCHES EMBER +3<span class=\"small\">West shrine is yours. Where does Wave Reaver strike?</span>", 60000);
}

const shot = params.get("shot");
if (shot) document.body.classList.add("shot");
if (shot === "cover" || shot === "play") {
  stageDuel();
} else if (shot === "win" || shot === "loss") {
  stageDuel();
  banner.classList.remove("show");
  state.round = 7;
  state.stats = { dealt: 31, taken: 18, bestLane: 9, combos: 5, cardsPlayed: 21 };
  if (shot === "win") { state.you.hp = 14; state.foe.hp = 0; state.phase = "win"; }
  else { state.you.hp = 0; state.foe.hp = 9; state.phase = "loss"; }
  draw();
  showEnd();
} else if (shot === "title") {
  stageDuel();
  banner.classList.remove("show");
  draw();
  showTitle();
} else {
  draw();
  showTitle();
}
