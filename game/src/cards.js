// Card designs, suits and deck building for ASHEN TIDE DUELS.
// 18 original designs: 6 per suit. Effects: Surge, Guard, Hex, Bloom, Echo.

export const SUITS = {
  ember: { id: "ember", name: "EMBER", color: "#ff7a2f" },
  tide: { id: "tide", name: "TIDE", color: "#22c8e5" },
  gale: { id: "gale", name: "GALE", color: "#4ade80" },
};

export const LANE_SUITS = ["ember", "tide", "gale"];

// cost 1-4, power 2-9. effectText is what the player reads on the card.
export const DESIGNS = [
  // EMBER — aggression and hexes
  { name: "Cinder Imp", suit: "ember", cost: 1, power: 3, effect: "surge", effectText: "Surge: draw 1 card." },
  { name: "Ashen Spear", suit: "ember", cost: 2, power: 5, effect: "hex", effectText: "Hex: enemy lane total -2." },
  { name: "Magma Brute", suit: "ember", cost: 3, power: 7, effect: "none", effectText: "Pure, stubborn heat." },
  { name: "Pyre Twins", suit: "ember", cost: 2, power: 4, effect: "echo", effectText: "Echo: +2 if a fellow Ember holds this lane." },
  { name: "Ember Warden", suit: "ember", cost: 2, power: 4, effect: "guard", effectText: "Guard: gain 3 shield." },
  { name: "Inferno Herald", suit: "ember", cost: 4, power: 9, effect: "hex", effectText: "Hex: enemy lane total -2." },
  // TIDE — healing, shields, draw
  { name: "Foam Sprite", suit: "tide", cost: 1, power: 2, effect: "surge", effectText: "Surge: draw 1 card." },
  { name: "Tidecaller", suit: "tide", cost: 2, power: 4, effect: "bloom", effectText: "Bloom: heal 2 life." },
  { name: "Reef Sentinel", suit: "tide", cost: 3, power: 6, effect: "guard", effectText: "Guard: gain 3 shield." },
  { name: "Twin Currents", suit: "tide", cost: 2, power: 4, effect: "echo", effectText: "Echo: +2 if a fellow Tide holds this lane." },
  { name: "Drowned Bell", suit: "tide", cost: 3, power: 5, effect: "hex", effectText: "Hex: enemy lane total -2." },
  { name: "Leviathan Wake", suit: "tide", cost: 4, power: 8, effect: "bloom", effectText: "Bloom: heal 2 life." },
  // GALE — cheap resonance and tempo
  { name: "Zephyr Cub", suit: "gale", cost: 1, power: 3, effect: "echo", effectText: "Echo: +2 if a fellow Gale holds this lane." },
  { name: "Storm Dancer", suit: "gale", cost: 2, power: 5, effect: "surge", effectText: "Surge: draw 1 card." },
  { name: "Cyclone Roc", suit: "gale", cost: 3, power: 7, effect: "none", effectText: "It arrives like weather." },
  { name: "Mist Hexer", suit: "gale", cost: 2, power: 3, effect: "hex", effectText: "Hex: enemy lane total -2." },
  { name: "Verdant Aegis", suit: "gale", cost: 2, power: 4, effect: "guard", effectText: "Guard: gain 3 shield." },
  { name: "Sky Leviathan", suit: "gale", cost: 4, power: 9, effect: "echo", effectText: "Echo: +2 if a fellow Gale holds this lane." },
];

let uidCounter = 1;

export function makeCard(design) {
  return { ...design, uid: uidCounter++, echoBonus: 0 };
}

export function designByName(name) {
  const design = DESIGNS.find((d) => d.name === name);
  if (!design) throw new Error("Unknown card design: " + name);
  return makeCard(design);
}

// Deterministic RNG so ?seed=N always deals the same duel.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffle(cards, rng) {
  const deck = cards.slice();
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// 24-card deck: every design once (18) plus a second copy of the six
// cheap tempo cards, so early turns always have a play.
export function buildDeck(rng) {
  const extraNames = [
    "Cinder Imp", "Foam Sprite", "Zephyr Cub",
    "Pyre Twins", "Twin Currents", "Storm Dancer",
  ];
  const cards = DESIGNS.map(makeCard);
  for (const name of extraNames) cards.push(designByName(name));
  return shuffle(cards, rng);
}
