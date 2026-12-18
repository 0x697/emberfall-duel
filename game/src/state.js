// Emberfall Duel rules engine: turns, energy, lanes, combos, resolution.
// Pure state transitions live here; render.js only draws what this returns.

import { SUITS, buildDeck } from "./cards.js";

export const MAX_HP = 30;
export const MAX_ROUNDS = 9;
export const LANE_CAP = 2;

export function seededRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function fighter(name, title, face, rng) {
  return {
    name, title, face, hp: MAX_HP, shield: 0, energy: 0, maxEnergy: 3,
    deck: buildDeck(rng), hand: [], discard: [],
  };
}

export function newMatch(seed = Date.now() % 2147483647) {
  const rng = seededRng(seed);
  const state = {
    seed, rng, round: 1, phase: "title", selected: null, log: [],
    you: fighter("YOU", "Lantern Keeper", "✦", rng),
    foe: fighter("WARDEN VEX", "Keeper of the Ash Gate", "♞", rng),
    lanes: [0, 1, 2].map(() => ({ you: [], foe: [] })),
    stats: { dealt: 0, taken: 0, bestLane: 0, combos: 0, cardsPlayed: 0 },
    intent: "watching", lastResult: null,
  };
  drawCards(state.you, 5);
  drawCards(state.foe, 5);
  return state;
}

export function drawCards(who, n) {
  for (let i = 0; i < n && who.deck.length; i++) {
    if (who.hand.length < 7) who.hand.push(who.deck.pop());
  }
}

export function startRound(state) {
  state.phase = "play";
  state.selected = null;
  for (const who of [state.you, state.foe]) {
    who.maxEnergy = Math.min(3 + state.round - 1, 7);
    who.energy = who.maxEnergy;
    if (state.round > 1) drawCards(who, 2);
  }
  // You commit first and blind, so Vex answers with one less energy.
  state.foe.energy = Math.max(2, state.foe.energy - 1);
  state.intent = readIntent(state);
  return state;
}

// The Warden telegraphs: his strongest suit hints how he will push.
export function readIntent(state) {
  const counts = {};
  for (const c of state.foe.hand) counts[c.suit] = (counts[c.suit] || 0) + c.power;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  if (!top) return "watching";
  if (state.foe.hp <= 10) return "desperate";
  return { ember: "aggressive", thorn: "guarding", tide: "tricky", star: "radiant" }[top[0]];
}

export function canPlay(state, card, laneIndex) {
  return state.phase === "play"
    && state.you.energy >= card.cost
    && state.lanes[laneIndex].you.length < LANE_CAP;
}

export function playCard(state, side, cardUid, laneIndex) {
  const who = state[side];
  const other = side === "you" ? state.foe : state.you;
  const at = who.hand.findIndex((c) => c.uid === cardUid);
  if (at < 0 || state.lanes[laneIndex][side].length >= LANE_CAP) return null;
  const [card] = who.hand.splice(at, 1);
  who.energy -= card.cost;
  state.lanes[laneIndex][side].push(card);
  if (side === "you") state.stats.cardsPlayed++;
  applyAbility(state, who, other, card);
  return card;
}

function applyAbility(state, who, other, card) {
  const heal = (n) => { who.hp = Math.min(MAX_HP, who.hp + n); };
  switch (card.ability) {
    case "surge": who.energy = Math.min(who.energy + 1, 9); break;
    case "draw": drawCards(who, 1); break;
    case "mend": heal(card.id === "root-elder" ? 4 : 3); break;
    case "ward": who.shield = Math.min(who.shield + 4, 12); break;
    case "sting": hurt(state, other, 2, who === state.you); break;
    case "drain": hurt(state, other, 2, who === state.you); heal(2); break;
    default: break; // rally is counted in lanePower
  }
}

export function hurt(state, who, amount, byPlayer) {
  const absorbed = Math.min(who.shield, amount);
  who.shield -= absorbed;
  const through = amount - absorbed;
  who.hp -= through;
  if (byPlayer) state.stats.dealt += through;
  if (who === state.you) state.stats.taken += through;
  return through;
}

// Lane power: raw power, rally, same-suit pair, rainbow trio, triangle bonus.
export function lanePower(cards, opposing) {
  if (!cards.length) return { total: 0, notes: [] };
  let total = cards.reduce((sum, c) => sum + c.power, 0);
  const notes = [];
  const rally = cards.filter((c) => c.ability === "rally").length;
  if (rally && cards.length > 1) { total += 2 * rally; notes.push(`Rally +${2 * rally}`); }
  const suits = cards.map((c) => c.suit);
  const pair = suits.length === 2 && (suits[0] === suits[1] || suits.includes("star"));
  if (pair) { total += 2; notes.push("Pair combo +2"); }
  const dominant = dominantSuit(cards);
  const foeDominant = dominantSuit(opposing);
  if (dominant && foeDominant && SUITS[dominant].beats === foeDominant) {
    total += 3;
    notes.push(`${SUITS[dominant].name} beats ${SUITS[foeDominant].name} +3`);
  }
  return { total, notes };
}

function dominantSuit(cards) {
  const counts = {};
  for (const c of cards) if (c.suit !== "star") counts[c.suit] = (counts[c.suit] || 0) + c.power;
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return top ? top[0] : null;
}

// Resolve all three shrines at once; returns a report render.js can animate.
export function resolveRound(state) {
  const report = [];
  state.lanes.forEach((lane, i) => {
    const mine = lanePower(lane.you, lane.foe);
    const theirs = lanePower(lane.foe, lane.you);
    const diff = mine.total - theirs.total;
    let dealt = 0, taken = 0, bonus = "";
    if (diff > 0) {
      dealt = hurt(state, state.foe, Math.min(diff, 9), true);
      state.stats.bestLane = Math.max(state.stats.bestLane, diff);
      if (mine.notes.length) state.stats.combos++;
      if (i === 0 && diff >= 3) { dealt += hurt(state, state.foe, 2, true); bonus = "West splash +2"; }
      if (i === 1) { state.you.hp = Math.min(MAX_HP, state.you.hp + 2); bonus = "Heart mends you +2"; }
      if (i === 2 && diff >= 3) { drawCards(state.you, 1); bonus = "East draws a card"; }
    } else if (diff < 0) {
      taken = hurt(state, state.you, Math.min(-diff, 9), false);
      if (i === 1) { state.foe.hp = Math.min(MAX_HP, state.foe.hp + 2); bonus = "Heart mends Vex +2"; }
    }
    report.push({ lane: i, mine: mine.total, theirs: theirs.total, diff, dealt, taken, bonus, notes: [...mine.notes, ...theirs.notes] });
    state.you.discard.push(...lane.you);
    state.foe.discard.push(...lane.foe);
    lane.you = []; lane.foe = [];
  });
  state.lastResult = report;
  if (state.foe.hp <= 0 || state.you.hp <= 0 || state.round >= MAX_ROUNDS) {
    state.phase = state.you.hp === state.foe.hp ? "draw"
      : state.you.hp > state.foe.hp ? "win" : "loss";
    if (state.foe.hp <= 0 && state.you.hp > 0) state.phase = "win";
    if (state.you.hp <= 0 && state.foe.hp > 0) state.phase = "loss";
  } else {
    state.round++;
  }
  return report;
}
