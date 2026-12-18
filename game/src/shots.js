// Deterministic screenshot states: ?shot=start|play|return|end&seed=N
// Each state is scripted from real card designs so the cover shots show
// the true game, settled — no mid-flight animation, no randomness.

import { designByName } from "./cards.js";
import { resolveRound } from "./engine.js";

function setHand(duelist, names) {
  duelist.hand = names.map(designByName);
}

// Place cards into a lane in order, applying Echo and Hex exactly as
// the engine would when they were played.
function setLane(state, laneIndex, side, names) {
  const lane = state.lanes[laneIndex];
  lane[side] = [];
  for (const name of names) {
    const card = designByName(name);
    card.echoBonus =
      card.effect === "echo" && lane[side].some((c) => c.suit === card.suit) ? 2 : 0;
    lane[side].push(card);
    if (card.effect === "hex") {
      if (side === "player") lane.hexOnEnemy += 2;
      else lane.hexOnPlayer += 2;
    }
  }
}

function clearBoard(state) {
  for (const lane of state.lanes) {
    lane.player = [];
    lane.enemy = [];
    lane.hexOnPlayer = 0;
    lane.hexOnEnemy = 0;
  }
  state.lastResolution = null;
  state.lastPlayedUid = -1;
  state.banner = "";
}

export function applyShot(state, shot) {
  if (shot === "start") {
    // Title overlay over a freshly dealt table, hands visible behind.
    clearBoard(state);
    state.screen = "title";
    state.phase = "player";
    state.round = 1;
    state.player.life = 24;
    state.enemy.life = 24;
    state.player.energy = 4;
    setHand(state.player, ["Cinder Imp", "Tidecaller", "Storm Dancer", "Reef Sentinel", "Pyre Twins"]);
    setHand(state.enemy, ["Foam Sprite", "Magma Brute", "Zephyr Cub", "Drowned Bell", "Verdant Aegis"]);
    state.log = "The tide is rising. Choose a card, then a lane.";
    return true;
  }

  if (shot === "play") {
    // The cover: round 3, resonance on the board, a card selected,
    // lanes pulsing, life totals uneven.
    clearBoard(state);
    state.screen = "game";
    state.phase = "player";
    state.round = 3;
    state.player.life = 17;
    state.enemy.life = 13;
    state.player.shield = 3;
    state.enemy.shield = 0;
    state.player.energy = 2; // 4 of 6 already spent this round
    state.enemy.energy = 6;
    setLane(state, 0, "player", ["Cinder Imp", "Pyre Twins"]); // 3+4, home +2, echo +2, resonance +2 = 13
    setLane(state, 0, "enemy", ["Ashen Spear"]); // 5 + home 1 = 6, hex cuts player to 11
    setLane(state, 1, "player", ["Foam Sprite", "Twin Currents"]); // 2+4, home +2, echo +2, resonance +2 = 12
    setLane(state, 1, "enemy", ["Reef Sentinel"]); // 6 + home 1 = 7
    setLane(state, 2, "player", ["Zephyr Cub"]); // 3 + home 1 = 4
    setLane(state, 2, "enemy", ["Cyclone Roc", "Mist Hexer"]); // 7+3, home +2, resonance +2 = 14, hex cuts player to 2
    setHand(state.player, ["Storm Dancer", "Magma Brute", "Tidecaller", "Verdant Aegis", "Sky Leviathan"]);
    setHand(state.enemy, ["Ember Warden", "Leviathan Wake", "Foam Sprite", "Inferno Herald"]);
    state.selected = 0; // Storm Dancer lifted, lanes pulsing
    state.banner = "YOUR TURN";
    state.log = "Pyre Twins echo in EMBER — resonance +2. Storm Dancer selected: pick a lane.";
    return true;
  }

  if (shot === "return") {
    // The Warden has answered and lanes are resolving, damage shown.
    clearBoard(state);
    state.screen = "game";
    state.round = 4;
    state.player.life = 21;
    state.enemy.life = 20;
    state.player.shield = 0;
    state.enemy.shield = 3;
    state.player.energy = 0;
    state.enemy.energy = 0;
    setLane(state, 0, "player", ["Cinder Imp"]);
    setLane(state, 0, "enemy", ["Magma Brute", "Ashen Spear"]);
    setLane(state, 1, "player", ["Tidecaller", "Twin Currents"]);
    setLane(state, 1, "enemy", ["Reef Sentinel"]);
    setLane(state, 2, "player", ["Zephyr Cub", "Verdant Aegis"]);
    setLane(state, 2, "enemy", ["Cyclone Roc", "Storm Dancer"]);
    setHand(state.player, ["Ember Warden", "Foam Sprite", "Sky Leviathan", "Mist Hexer"]);
    setHand(state.enemy, ["Pyre Twins", "Drowned Bell"]);
    state.selected = -1;
    resolveRound(state); // real totals, real damage, board stays full
    state.banner = "WARDEN STRIKES BACK";
    return true;
  }

  if (shot === "end") {
    clearBoard(state);
    state.screen = "end";
    state.phase = "over";
    state.winner = "player";
    state.round = 6;
    state.player.life = 11;
    state.enemy.life = 0;
    state.player.shield = 3;
    state.player.energy = 1;
    state.stats = { damageDealt: 27, damageTaken: 13, bestLane: 19, lanesWon: 9 };
    setLane(state, 0, "player", ["Inferno Herald", "Pyre Twins"]);
    setLane(state, 0, "enemy", ["Ember Warden"]);
    setLane(state, 1, "player", ["Leviathan Wake"]);
    setLane(state, 1, "enemy", ["Foam Sprite", "Tidecaller"]);
    setLane(state, 2, "player", ["Storm Dancer", "Zephyr Cub"]);
    setLane(state, 2, "enemy", ["Mist Hexer"]);
    setHand(state.player, ["Cinder Imp", "Reef Sentinel", "Verdant Aegis"]);
    setHand(state.enemy, ["Magma Brute"]);
    state.log = "The final lane breaks the Warden.";
    return true;
  }

  return false;
}
