// Emberfall Duel card pool: four suits, a readable triangle, combo hooks.
// Ember burns Thorn, Thorn drinks Tide, Tide quenches Ember. Star is wild:
// it never wins the triangle, but it pairs with anything for combo power.

export const SUITS = {
  ember: { name: "Ember", beats: "thorn", color: "#ff7a33" },
  thorn: { name: "Thorn", beats: "tide", color: "#7ec850" },
  tide: { name: "Tide", beats: "ember", color: "#38b6d3" },
  star: { name: "Star", beats: null, color: "#ffc93c" },
};

// ability: surge +1 energy, draw, mend heal, ward shield, sting direct hit,
// rally +2 lane power for its lane mate, drain steal 2 life.
export const CARD_POOL = [
  { id: "cinder-imp", name: "Cinder Imp", suit: "ember", power: 3, cost: 1, ability: "sting", text: "Sting: deal 2 to the foe." },
  { id: "ash-runner", name: "Ash Runner", suit: "ember", power: 4, cost: 2, ability: "draw", text: "Draw a card." },
  { id: "pyre-knight", name: "Pyre Knight", suit: "ember", power: 6, cost: 3, ability: "rally", text: "Rally: lane mate +2." },
  { id: "magma-giant", name: "Magma Giant", suit: "ember", power: 9, cost: 4, ability: "none", text: "Slow. Enormous. Enough." },
  { id: "spark-dancer", name: "Spark Dancer", suit: "ember", power: 2, cost: 1, ability: "surge", text: "Surge: gain 1 energy." },
  { id: "briar-warden", name: "Briar Warden", suit: "thorn", power: 5, cost: 2, ability: "ward", text: "Ward: gain 4 shield." },
  { id: "thorn-archer", name: "Thorn Archer", suit: "thorn", power: 4, cost: 2, ability: "sting", text: "Sting: deal 2 to the foe." },
  { id: "root-elder", name: "Root Elder", suit: "thorn", power: 7, cost: 4, ability: "mend", text: "Mend: heal 4 life." },
  { id: "seed-sprite", name: "Seed Sprite", suit: "thorn", power: 2, cost: 1, ability: "mend", text: "Mend: heal 3 life." },
  { id: "vine-lancer", name: "Vine Lancer", suit: "thorn", power: 6, cost: 3, ability: "rally", text: "Rally: lane mate +2." },
  { id: "tide-oracle", name: "Tide Oracle", suit: "tide", power: 3, cost: 2, ability: "draw", text: "Draw a card." },
  { id: "wave-reaver", name: "Wave Reaver", suit: "tide", power: 6, cost: 3, ability: "drain", text: "Drain: steal 2 life." },
  { id: "mist-rogue", name: "Mist Rogue", suit: "tide", power: 4, cost: 1, ability: "none", text: "Cheap, quick, everywhere." },
  { id: "deep-leviathan", name: "Leviathan", suit: "tide", power: 8, cost: 4, ability: "ward", text: "Ward: gain 4 shield." },
  { id: "foam-singer", name: "Foam Singer", suit: "tide", power: 3, cost: 1, ability: "surge", text: "Surge: gain 1 energy." },
  { id: "comet-herald", name: "Comet Herald", suit: "star", power: 5, cost: 3, ability: "draw", text: "Wild suit. Draw a card." },
  { id: "dawn-lantern", name: "Dawn Lantern", suit: "star", power: 3, cost: 2, ability: "mend", text: "Wild suit. Heal 3 life." },
  { id: "nova-saint", name: "Nova Saint", suit: "star", power: 8, cost: 4, ability: "rally", text: "Wild suit. Lane mate +2." },
  { id: "falling-star", name: "Falling Star", suit: "star", power: 7, cost: 3, ability: "sting", text: "Wild suit. Deal 2 to the foe." },
  { id: "moon-moth", name: "Moon Moth", suit: "star", power: 2, cost: 1, ability: "surge", text: "Wild suit. Gain 1 energy." },
];

export const LANES = [
  { id: "west", name: "WEST SHRINE", sub: "win by 3+ to splash 2 extra" },
  { id: "heart", name: "HEART SHRINE", sub: "the winner heals 2 life" },
  { id: "east", name: "EAST SHRINE", sub: "win by 3+ to draw a card" },
];

let uid = 0;
export function makeCard(templateId) {
  const t = CARD_POOL.find((c) => c.id === templateId);
  return { ...t, uid: ++uid };
}

export function buildDeck(rng, size = 30) {
  const deck = [];
  while (deck.length < size) {
    const t = CARD_POOL[Math.floor(rng() * CARD_POOL.length)];
    // Cap the giants so hands stay playable early.
    if (t.cost === 4 && deck.filter((c) => c.cost === 4).length >= 5) continue;
    deck.push(makeCard(t.id));
  }
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Suit icons drawn as inline SVG so colour and shape both carry the suit.
export function suitIcon(suit) {
  const paths = {
    ember: '<path d="M24 3 C29 13 38 18 38 29 a14 14 0 1 1 -28 0 C10 19 18 14 20 6 c2 4 4 6 6 7 c-1-4-1-7-2-10z" fill="#ff7a33" stroke="#8a3405" stroke-width="2"/><path d="M24 22 c4 5 7 8 7 12 a7 7 0 1 1 -14 0 c0-4 3-7 7-12z" fill="#ffd23c"/>',
    tide: '<path d="M4 30 q7-9 14 0 t14 0 t12 0 v7 q-6 6-12 0 t-14 0 t-14 0z" fill="#38b6d3" stroke="#0d5a73" stroke-width="2"/><path d="M6 19 q7-9 14 0 t14 0 t10 0" fill="none" stroke="#bdeffb" stroke-width="4" stroke-linecap="round"/><circle cx="34" cy="10" r="5" fill="#bdeffb" stroke="#0d5a73" stroke-width="2"/>',
    thorn: '<path d="M24 44 C12 34 8 20 12 5 C26 7 36 15 38 28 C39 37 33 43 24 44z" fill="#7ec850" stroke="#356b16" stroke-width="2"/><path d="M15 38 C21 27 28 18 35 11" fill="none" stroke="#356b16" stroke-width="2.5" stroke-linecap="round"/><path d="M24 44 l-3 4 M30 40 l4 3" stroke="#356b16" stroke-width="2.5" stroke-linecap="round"/>',
    star: '<path d="M24 3 l5.5 13.5 L44 18 l-10.5 9.5 L36.5 42 L24 34.5 L11.5 42 L14.5 27.5 L4 18 l14.5-1.5z" fill="#ffc93c" stroke="#9a6d05" stroke-width="2" stroke-linejoin="round"/><circle cx="24" cy="23" r="4.5" fill="#fff3c4"/>',
  };
  return `<svg viewBox="0 0 48 48" aria-hidden="true">${paths[suit]}</svg>`;
}
