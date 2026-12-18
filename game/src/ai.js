// Warden Vex: a readable opponent. He counters the suit he can see,
// pairs his own suits for combos, guards when hurt, and overcommits
// to the Heart shrine when the duel is close, so you can bait him.

import { SUITS } from "./cards.js";
import { lanePower, playCard, LANE_CAP } from "./state.js";

function laneScore(state, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  if (lane.foe.length >= LANE_CAP) return -Infinity;
  const before = lanePower(lane.foe, lane.you).total;
  const after = lanePower([...lane.foe, card], lane.you).total;
  let score = (after - before) * 2 - card.cost * 0.6;
  const yourTop = lane.you.map((c) => c.suit).find((s) => s !== "star");
  if (yourTop && SUITS[card.suit].beats === yourTop) score += 1.6; // counter-pick, imperfectly
  if (lane.foe.some((c) => c.suit === card.suit || card.suit === "star")) score += 2.1; // pair
  if (laneIndex === 1) score += 0.9; // he loves the Heart shrine
  if (lane.you.length && lanePower(lane.you, lane.foe).total > after + 4) score -= 2.4; // don't feed a lost lane
  if (card.ability === "ward" && state.foe.hp < 16) score += 2.6;
  if (card.ability === "mend" && state.foe.hp < 14) score += 3;
  if (card.ability === "sting" && state.you.hp <= 6) score += 4;
  if (card.ability === "surge" || card.ability === "draw") score += 0.8;
  return score + state.rng() * 2.4; // Vex is proud, not perfect
}

// Plays his whole turn; returns the cards in the order he played them
// so the table can reveal them one by one.
export function wardenTurn(state) {
  const played = [];
  let guard = 12;
  while (guard-- > 0) {
    let best = null;
    for (const card of state.foe.hand) {
      if (card.cost > state.foe.energy) continue;
      for (let lane = 0; lane < 3; lane++) {
        const score = laneScore(state, card, lane);
        if (!best || score > best.score) best = { card, lane, score };
      }
    }
    if (!best || best.score < 0.4) break;
    const card = playCard(state, "foe", best.card.uid, best.lane);
    if (!card) break;
    played.push({ card, lane: best.lane });
  }
  return played;
}
