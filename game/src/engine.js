// Core game state and rules for ASHEN TIDE DUELS.
// Pure logic: no DOM here, so the same engine drives play and screenshots.

import { buildDeck, LANE_SUITS, mulberry32 } from "./cards.js";

export const START_LIFE = 24;
export const HAND_CAP = 7;
export const DAMAGE_CAP = 6;

function makeDuelist(name, deck) {
  return { name, life: START_LIFE, shield: 0, deck, hand: [], discard: [], energy: 0 };
}

function emptyLanes() {
  return LANE_SUITS.map((suit) => ({
    suit,
    player: [],
    enemy: [],
    hexOnPlayer: 0, // total reduction applied to the player's lane total
    hexOnEnemy: 0,
  }));
}

export function energyForRound(round) {
  return Math.min(7, 3 + round);
}

export function createGame(seed) {
  const rng = mulberry32(seed);
  const state = {
    seed,
    rng,
    screen: "title", // title | game | end
    phase: "player", // player | ai | resolve | over
    round: 1,
    player: makeDuelist("YOU", buildDeck(rng)),
    enemy: makeDuelist("THE WARDEN", buildDeck(rng)),
    lanes: emptyLanes(),
    selected: -1, // index into player hand, -1 = none
    log: "The tide is rising. Choose a card, then a lane.",
    banner: "",
    favoredLane: -1,
    lastPlayedUid: -1,
    lastResolution: null, // per-lane results while phase === "resolve"
    winner: null, // "player" | "enemy" | "draw"
    stats: { damageDealt: 0, damageTaken: 0, bestLane: 0, lanesWon: 0 },
  };
  drawCards(state.player, 5);
  drawCards(state.enemy, 5);
  state.player.energy = energyForRound(1);
  state.enemy.energy = energyForRound(1);
  return state;
}

export function drawCards(duelist, count) {
  let drawn = 0;
  while (drawn < count && duelist.deck.length > 0 && duelist.hand.length < HAND_CAP) {
    duelist.hand.push(duelist.deck.pop());
    drawn++;
  }
  return drawn;
}

// Lane total breakdown so the UI can show exactly where the number came from:
// base power + echo bonuses + home-lane +1s + resonance pairs - hex.
export function laneTotal(state, laneIndex, side) {
  const lane = state.lanes[laneIndex];
  const cards = lane[side];
  let base = 0;
  let home = 0;
  let echo = 0;
  const suitCounts = {};
  for (const card of cards) {
    base += card.power;
    echo += card.echoBonus || 0;
    if (card.suit === lane.suit) home += 1;
    suitCounts[card.suit] = (suitCounts[card.suit] || 0) + 1;
  }
  let resonance = 0;
  for (const suit of Object.keys(suitCounts)) {
    if (suitCounts[suit] >= 2) resonance += 2;
  }
  const hex = side === "player" ? lane.hexOnPlayer : lane.hexOnEnemy;
  const total = Math.max(0, base + echo + home + resonance - hex);
  return { base, echo, home, resonance, hex, total };
}

export function canAfford(duelist, card) {
  return card.cost <= duelist.energy;
}

// Play hand[handIndex] of `side` ("player" | "enemy") into a lane.
// Applies the card's effect immediately. Returns { ok, message }.
export function playCard(state, side, handIndex, laneIndex) {
  const me = state[side];
  const foe = side === "player" ? state.enemy : state.player;
  const lane = state.lanes[laneIndex];
  const card = me.hand[handIndex];
  if (!card) return { ok: false, message: "No card there." };
  if (!canAfford(me, card)) return { ok: false, message: "Not enough energy for " + card.name + "." };

  me.hand.splice(handIndex, 1);
  me.energy -= card.cost;

  // Echo checks the lane before this card lands.
  card.echoBonus =
    card.effect === "echo" && lane[side].some((c) => c.suit === card.suit) ? 2 : 0;
  lane[side].push(card);
  state.lastPlayedUid = card.uid;

  const notes = [];
  if (card.suit === lane.suit) notes.push("home lane +1");
  if (card.echoBonus) notes.push("Echo +2");
  switch (card.effect) {
    case "surge": {
      const drawn = drawCards(me, 1);
      notes.push(drawn ? "Surge: drew 1" : "Surge: deck empty");
      break;
    }
    case "guard":
      me.shield += 3;
      notes.push("Guard: +3 shield");
      break;
    case "hex":
      if (side === "player") lane.hexOnEnemy += 2;
      else lane.hexOnPlayer += 2;
      notes.push("Hex: enemy lane -2");
      break;
    case "bloom": {
      const healed = Math.min(2, START_LIFE - me.life);
      me.life += healed;
      notes.push("Bloom: healed " + healed);
      break;
    }
    default:
      break;
  }

  const who = side === "player" ? "You play" : "The Warden plays";
  const laneName = lane.suit.toUpperCase();
  state.log =
    who + " " + card.name + " (" + card.power + ") into " + laneName +
    (notes.length ? " — " + notes.join(", ") + "." : ".");
  return { ok: true, message: state.log, card };
}

// Resolve all three lanes: higher total wins and deals the difference
// (capped at 6) to the loser's life, shield absorbing first.
// Does NOT clear the board; finishRound does that after the reveal.
export function resolveRound(state) {
  const results = [];
  state.phase = "resolve";
  state.banner = "LANES RESOLVE";
  for (let i = 0; i < state.lanes.length; i++) {
    const lane = state.lanes[i];
    const p = laneTotal(state, i, "player").total;
    const e = laneTotal(state, i, "enemy").total;
    const result = {
      laneIndex: i,
      suit: lane.suit,
      playerTotal: p,
      enemyTotal: e,
      winner: p > e ? "player" : e > p ? "enemy" : "tie",
      damage: 0,
      absorbed: 0,
      text: "",
    };
    const laneName = lane.suit.toUpperCase();
    if (result.winner === "tie") {
      result.text = laneName + " lane: tied " + p + "-" + e + ", no damage.";
    } else {
      const raw = Math.min(DAMAGE_CAP, Math.abs(p - e));
      const loser = result.winner === "player" ? state.enemy : state.player;
      result.absorbed = Math.min(loser.shield, raw);
      loser.shield -= result.absorbed;
      result.damage = raw - result.absorbed;
      loser.life -= result.damage;
      if (result.winner === "player") {
        state.stats.damageDealt += result.damage;
        state.stats.lanesWon += 1;
        state.stats.bestLane = Math.max(state.stats.bestLane, p);
        result.text =
          laneName + " lane: you win " + p + "-" + e + ", Warden takes " + result.damage +
          (result.absorbed ? " (" + result.absorbed + " absorbed by shield)" : "") + ".";
      } else {
        state.stats.damageTaken += result.damage;
        result.text =
          laneName + " lane: Warden wins " + e + "-" + p + ", you take " + result.damage +
          (result.absorbed ? " (" + result.absorbed + " absorbed by shield)" : "") + ".";
      }
    }
    results.push(result);
  }
  state.lastResolution = results;
  // Compact one-line summary so all three lanes fit the log strip;
  // the full sentence per lane stays on result.text.
  state.log = results
    .map((r) => {
      const laneName = r.suit.toUpperCase() + " " + r.playerTotal + "-" + r.enemyTotal;
      if (r.winner === "tie") return laneName + " tied";
      if (r.winner === "player") return laneName + " you win, Warden takes " + r.damage;
      return laneName + " Warden wins, you take " + r.damage;
    })
    .join("  ·  ");
  return results;
}

function decksExhausted(state) {
  const p = state.player;
  const e = state.enemy;
  return (
    p.deck.length === 0 && p.hand.length === 0 &&
    e.deck.length === 0 && e.hand.length === 0
  );
}

// Clear the board, check for a winner, otherwise start the next round.
export function finishRound(state) {
  for (const lane of state.lanes) {
    state.player.discard.push(...lane.player);
    state.enemy.discard.push(...lane.enemy);
    lane.player = [];
    lane.enemy = [];
    lane.hexOnPlayer = 0;
    lane.hexOnEnemy = 0;
  }
  state.lastResolution = null;
  state.banner = "";
  state.selected = -1;
  state.favoredLane = -1;

  if (state.enemy.life <= 0 && state.player.life <= 0) {
    state.winner = state.player.life === state.enemy.life ? "draw" : state.player.life > state.enemy.life ? "player" : "enemy";
  } else if (state.enemy.life <= 0) {
    state.winner = "player";
  } else if (state.player.life <= 0) {
    state.winner = "enemy";
  } else if (decksExhausted(state)) {
    state.winner =
      state.player.life === state.enemy.life ? "draw" : state.player.life > state.enemy.life ? "player" : "enemy";
    state.log = "Both decks are spent. Higher life takes the duel.";
  }

  if (state.winner) {
    state.phase = "over";
    state.screen = "end";
    return state.winner;
  }

  state.round += 1;
  drawCards(state.player, 2);
  drawCards(state.enemy, 2);
  state.player.energy = energyForRound(state.round);
  state.enemy.energy = energyForRound(state.round);
  state.phase = "player";
  state.log = "Round " + state.round + ". Energy refilled — flood a lane.";
  return null;
}

export function startDuel(state) {
  state.screen = "game";
  state.phase = "player";
  state.log = "Round 1. Click a card, then click a lane to play it.";
}
