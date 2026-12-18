// Table rendering: HUD, the Warden's hidden hand and intent, the three
// shrines with live lane power, and your hand. Cards are DOM so every
// value, suit and cost stays crisp at thumbnail size.

import { LANES, SUITS, suitIcon } from "./cards.js";
import { MAX_HP, MAX_ROUNDS, lanePower } from "./state.js";

const INTENT_TEXT = {
  aggressive: "Vex is aggressive: expect Ember",
  guarding: "Vex is guarding: expect Thorn",
  tricky: "Vex is tricky: expect Tide",
  radiant: "Vex is radiant: Star cards coming",
  desperate: "Vex is desperate: he will gamble",
  watching: "Vex is watching you",
};

export function cardHtml(card, opts = {}) {
  const pips = "<span class='pip'></span>".repeat(card.cost);
  const cls = ["card", card.suit, opts.small ? "small" : "", opts.cls || ""].join(" ");
  const style = opts.delay ? ` style="--delay:${opts.delay}s"` : "";
  return `<article class="${cls}" data-uid="${card.uid}"${style} title="${card.name}">
    <div class="top"><div class="power">${card.power}</div><div class="cost">${pips}</div></div>
    <div class="art">${suitIcon(card.suit)}</div>
    <div class="cname">${card.name}</div>
    <div class="csuit">${SUITS[card.suit].name} · ${card.cost} ◆</div>
    <div class="ctext">${card.text}</div>
  </article>`;
}

function fighterHtml(who, side) {
  const pct = Math.max(0, Math.min(100, (who.hp / MAX_HP) * 100));
  const shield = who.shield ? ` <span class="shield">⛨ ${who.shield} shield</span>` : "";
  return `<div class="fighter ${side === "foe" ? "foe" : ""}">
    <div class="portrait">${who.face}</div>
    <div><div class="who">${who.name}</div><div class="sub">${who.title}</div></div>
    <div class="hpwrap">
      <div class="hpbar"><div class="hpfill ${side}" style="width:${pct}%"></div></div>
      <div class="hpnum">♥ ${Math.max(0, who.hp)} / ${MAX_HP} life${shield}</div>
    </div>
  </div>`;
}

export function renderHud(el, state) {
  const energy = Array.from({ length: state.you.maxEnergy }, (_, i) =>
    `<span class="${i < state.you.energy ? "on" : "off"}">◆</span>`).join("");
  el.innerHTML = `${fighterHtml(state.you, "you")}
    <div id="roundbox">
      <div class="rname">ROUND ${state.round} / ${MAX_ROUNDS}</div>
      <div class="energy" title="Your energy">${energy}</div>
      <div class="rsub">energy ${state.you.energy} · deck ${state.you.deck.length}</div>
    </div>
    ${fighterHtml(state.foe, "foe")}`;
}

function laneHtml(state, lane, i) {
  const mine = lanePower(lane.you, lane.foe);
  const theirs = lanePower(lane.foe, lane.you);
  const targetable = state.phase === "play" && state.selected != null && lane.you.length < 2;
  const row = (cards, side) => {
    const filled = cards.map((c) => cardHtml(c, {
      small: true, cls: side === "foe" ? "foecard" : "played",
    })).join("");
    const empty = "<div class='slot'>empty shrine</div>".repeat(2 - cards.length);
    return `<div class="row">${filled}${empty}</div>`;
  };
  const note = mine.notes[0] || theirs.notes[0] || "";
  const noteCls = mine.notes.length ? "good" : "bad";
  const powCls = (a, b) => a > b ? "winning" : a < b ? "losing" : "";
  return `<div class="lane ${targetable ? "targetable" : ""}" data-lane="${i}">
    <div class="lname">${LANES[i].name}</div>
    <div class="lsub">${LANES[i].sub}</div>
    ${row(lane.foe, "foe")}
    <div class="vs">
      <span class="pow ${powCls(theirs.total, mine.total)}">${theirs.total}</span>
      <span>⚔</span>
      <span class="pow ${powCls(mine.total, theirs.total)}">${mine.total}</span>
    </div>
    <div class="bonus ${noteCls}">${note}</div>
    ${row(lane.you, "you")}
  </div>`;
}

export function renderTable(el, state) {
  const backs = state.foe.hand.map((_, i) =>
    `<div class="cardback" style="--tilt:${(i - 2) * 4}deg"></div>`).join("");
  el.innerHTML = `
    <div class="foehand"><span class="label">WARDEN'S HAND</span>${backs}
      <span class="intent">◉ ${INTENT_TEXT[state.intent]}</span></div>
    <div id="lanes">${state.lanes.map((lane, i) => laneHtml(state, lane, i)).join("")}</div>`;
}

export function renderHand(el, state, muted) {
  const cards = state.you.hand.map((card, i) => cardHtml(card, {
    delay: i * 0.07,
    cls: ["dealt",
      state.selected === card.uid ? "selected" : "",
      card.cost > state.you.energy ? "unaffordable" : ""].join(" "),
  })).join("");
  const busy = state.phase !== "play";
  el.innerHTML = `
    <div id="hint"><b>How to duel:</b> click a card, then a glowing shrine.
      Keys <b>1-7</b> pick, <b>Q W E</b> play to a shrine, <b>Enter</b> ends the round.
      Win a shrine to deal its margin as damage.</div>
    <div id="hand">${cards || "<div class='slot'>no cards left</div>"}</div>
    <div id="controls">
      <button id="endturn" ${busy ? "disabled" : ""}>End Round ⚔</button>
      <button id="mute" class="ghost">${muted ? "🔇 Sound off" : "🔊 Sound on"}</button>
    </div>`;
}
