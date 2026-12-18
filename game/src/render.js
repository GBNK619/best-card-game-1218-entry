// DOM rendering for ASHEN TIDE DUELS.
// The whole table re-renders from state on every change; input is wired
// once in main.js via event delegation on data-action attributes.

import { SUITS } from "./cards.js";
import { energyForRound, laneTotal } from "./engine.js";
import { isMuted } from "./audio.js";

// Procedurally drawn suit icons (inline SVG, no assets).
export function suitIcon(suit) {
  if (suit === "ember") {
    return '<svg class="suit-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="#ffb066" d="M12 2c1 4-3 5.5-3 9a3.2 3.2 0 0 0 6.4 0c0-1.2-.6-2.2-1.4-3.2C16.6 9.4 18 11.4 18 14a6 6 0 0 1-12 0c0-5 4.5-7 6-12z"/></svg>';
  }
  if (suit === "tide") {
    return '<svg class="suit-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#a5ecfa" stroke-width="2.6" stroke-linecap="round" d="M2 8c3-3 6-3 9 0s6 3 9 0M2 14c3-3 6-3 9 0s6 3 9 0M2 20c3-3 6-3 9 0s6 3 9 0"/></svg>';
  }
  return '<svg class="suit-icon" viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="#bbf7d0" stroke-width="2.4" stroke-linecap="round" d="M12 12a2 2 0 0 1 2 2 4 4 0 0 1-4 4 6.5 6.5 0 0 1-6.5-6.5A8.5 8.5 0 0 1 12 3a10 10 0 0 1 10 10"/></svg>';
}

function bonusLine(card, laneSuit) {
  const bits = [];
  if (card.suit === laneSuit) bits.push("home +1");
  if (card.echoBonus) bits.push("echo +2");
  return bits.length ? '<div class="bonus">' + bits.join(" · ") + "</div>" : "";
}

export function cardHtml(card, opts = {}) {
  const classes = ["card", card.suit, opts.cls || ""];
  if (opts.selected) classes.push("selected");
  if (opts.unaffordable) classes.push("unaffordable");
  if (opts.justPlayed) classes.push("just-played");
  const action = opts.action ? ' data-action="' + opts.action + '" data-index="' + opts.index + '"' : "";
  const keyHint = opts.keyHint ? '<span class="key-hint">[' + opts.keyHint + "]</span>" : "";
  return (
    '<article class="' + classes.join(" ") + '"' + action + ' title="' + card.name + '">' +
    '<div class="cost">' + card.cost + "</div>" +
    '<div class="band">' + suitIcon(card.suit) + "<span>" + SUITS[card.suit].name + "</span></div>" +
    '<div class="art">' + suitIcon(card.suit) + "</div>" +
    '<div class="power">' + card.power + "</div>" +
    '<div class="cname">' + card.name + "</div>" +
    '<div class="effect">' + card.effectText + "</div>" +
    (opts.laneSuit ? bonusLine(card, opts.laneSuit) : "") +
    keyHint +
    "</article>"
  );
}

function tagsHtml(breakdown) {
  const tags = [];
  if (breakdown.resonance) tags.push('<span class="res-tag">+' + breakdown.resonance + " resonance</span>");
  if (breakdown.home) tags.push('<span class="res-tag">+' + breakdown.home + " home</span>");
  if (breakdown.echo) tags.push('<span class="res-tag">+' + breakdown.echo + " echo</span>");
  if (breakdown.hex) tags.push('<span class="res-tag hex">-' + breakdown.hex + " hex</span>");
  return tags.length ? '<div class="tags">' + tags.join(" ") + "</div>" : "";
}

function laneHtml(state, laneIndex) {
  const lane = state.lanes[laneIndex];
  const p = laneTotal(state, laneIndex, "player");
  const e = laneTotal(state, laneIndex, "enemy");
  const result = state.lastResolution ? state.lastResolution[laneIndex] : null;
  const classes = ["lane", lane.suit];
  if (state.phase === "player" && state.selected >= 0 && state.screen === "game") classes.push("playable");
  if (result && result.winner === "player") classes.push("won-player");
  if (result && result.winner === "enemy") classes.push("won-enemy");

  const enemyCards = lane.enemy.length
    ? lane.enemy.map((c) => cardHtml(c, { cls: "lane-card", laneSuit: lane.suit, justPlayed: c.uid === state.lastPlayedUid })).join("")
    : '<div class="lane-empty">WARDEN HOLDS BACK</div>';
  const playerCards = lane.player.length
    ? lane.player.map((c) => cardHtml(c, { cls: "lane-card", laneSuit: lane.suit, justPlayed: c.uid === state.lastPlayedUid })).join("")
    : '<div class="lane-empty">YOUR LANE IS OPEN</div>';

  let floatHtml = "";
  if (result && result.damage > 0) {
    floatHtml =
      '<div class="damage-float' + (result.winner === "player" ? " good" : "") + '">-' +
      result.damage + (result.winner === "player" ? " WARDEN" : " YOU") + "</div>";
  }

  return (
    '<section class="' + classes.join(" ") + '" data-action="lane" data-index="' + laneIndex + '">' +
    '<div class="lane-head">' + suitIcon(lane.suit) +
    '<span class="lane-name">' + SUITS[lane.suit].name + "</span>" +
    '<span class="home-tag">HOME +' + "1 · KEY " + "QWE"[laneIndex] + "</span></div>" +
    '<div class="lane-cards">' + enemyCards + "</div>" +
    '<div class="lane-mid">' +
    '<div class="lane-total enemy"><div class="num">' + e.total + '</div><div class="cap">WARDEN</div>' + tagsHtml(e) + "</div>" +
    '<div class="lane-vs">VS</div>' +
    '<div class="lane-total player"><div class="num">' + p.total + '</div><div class="cap">YOU</div>' + tagsHtml(p) + "</div>" +
    "</div>" +
    '<div class="lane-cards">' + playerCards + "</div>" +
    floatHtml +
    "</section>"
  );
}

function plateHtml(duelist, side) {
  const shield = duelist.shield > 0 ? '<div class="shield">SHIELD ' + duelist.shield + "</div>" : "";
  return (
    '<div class="plate ' + side + '">' +
    '<div><div class="who">' + duelist.name + '</div>' +
    '<div class="sub">Deck ' + duelist.deck.length + " · Hand " + duelist.hand.length + "</div>" + shield + "</div>" +
    '<div class="life">' + Math.max(0, duelist.life) + "</div></div>"
  );
}

function overlayHtml(state) {
  if (state.screen === "title") {
    return (
      '<div class="overlay"><div class="overlay-card">' +
      '<h1 class="game-title"><span class="ember-word">ASHEN</span> <span class="tide-word">TIDE</span> DUELS</h1>' +
      '<p class="hook">Every card you play floods a lane. Win lanes, drown the Warden.</p>' +
      '<div class="howto">' +
      "• Click a card, then click a lane. Home-suit cards gain +1 power there.<br>" +
      "• Two cards sharing a suit in one lane add +2 resonance.<br>" +
      "• After the Warden answers, each lane's higher total deals the difference (max 6).<br>" +
      "• First duelist to 0 life loses. Shields absorb damage first." +
      "</div>" +
      '<div class="scope-line">3 LANES · 24-CARD DECKS · 18 CARD DESIGNS · AI RIVAL</div>' +
      '<button class="big-btn" data-action="start">START DUEL</button>' +
      "</div></div>"
    );
  }
  if (state.screen === "end") {
    const won = state.winner === "player";
    const title = state.winner === "draw" ? "STALEMATE" : won ? "VICTORY" : "DEFEAT";
    const line = won
      ? "The Warden sinks beneath your tide."
      : state.winner === "draw"
        ? "Both duelists stand in the shallows."
        : "The Warden keeps the shore. This time.";
    return (
      '<div class="overlay"><div class="overlay-card">' +
      '<h1 class="end-title ' + (won ? "win" : "lose") + '">' + title + "</h1>" +
      '<p class="hook">' + line + "</p>" +
      '<div class="stats-row">' +
      '<div class="stat"><div class="v">' + state.round + '</div><div class="k">ROUNDS</div></div>' +
      '<div class="stat"><div class="v">' + state.stats.damageDealt + '</div><div class="k">DAMAGE DEALT</div></div>' +
      '<div class="stat"><div class="v">' + state.stats.bestLane + '</div><div class="k">BEST LANE</div></div>' +
      '<div class="stat"><div class="v">' + state.stats.lanesWon + '</div><div class="k">LANES WON</div></div>' +
      "</div>" +
      '<button class="big-btn" data-action="rematch">REMATCH (R)</button>' +
      "</div></div>"
    );
  }
  return "";
}

export function render(state) {
  const maxEnergy = energyForRound(state.round);
  const pips = Array.from({ length: maxEnergy }, (_, i) =>
    '<span class="pip' + (i < state.player.energy ? " on" : "") + '"></span>'
  ).join("");
  const enemyBacks = state.enemy.hand.map(() => '<span class="card-back"></span>').join("");
  const hand = state.player.hand
    .map((card, i) =>
      cardHtml(card, {
        cls: "hand-card",
        action: "select-card",
        index: i,
        selected: i === state.selected,
        unaffordable: card.cost > state.player.energy,
        keyHint: i + 1,
      })
    )
    .join("");
  const phaseLabel =
    state.phase === "player" ? "YOUR TURN" :
    state.phase === "ai" ? "THE WARDEN PLAYS" :
    state.phase === "resolve" ? "RESOLUTION" : "DUEL OVER";
  const banner = state.banner ? '<span class="banner">' + state.banner + "</span> " : "";
  const endDisabled = state.phase !== "player" || state.screen !== "game" ? " disabled" : "";

  document.getElementById("app").innerHTML =
    '<header class="topbar">' +
    plateHtml(state.player, "player") +
    '<div class="center-top"><div class="round-line">ROUND ' + state.round + " · " + phaseLabel + "</div>" +
    '<div class="enemy-hand">' + enemyBacks + '<span class="hand-count">Warden hand: ' + state.enemy.hand.length + "</span></div></div>" +
    plateHtml(state.enemy, "enemy") +
    "</header>" +
    '<section class="lanes">' + state.lanes.map((_, i) => laneHtml(state, i)).join("") + "</section>" +
    '<div class="log-strip">' + banner + "<span>" + state.log + "</span></div>" +
    '<footer class="bottom">' +
    '<div class="energy-box"><div class="energy-label">ENERGY</div>' +
    '<div class="pips">' + pips + "</div>" +
    '<div class="energy-num">' + state.player.energy + " / " + maxEnergy + "</div>" +
    '<div class="deck-line">Your deck: ' + state.player.deck.length + " cards · Shield: " + state.player.shield + "</div></div>" +
    '<div class="hand">' + hand + "</div>" +
    '<div class="action-box">' +
    '<button class="big-btn" data-action="end-turn"' + endDisabled + ">END TURN</button>" +
    '<button class="small-btn" data-action="mute">' + (isMuted() ? "SOUND: OFF (M)" : "SOUND: ON (M)") + "</button>" +
    '<div class="controls-line">Click card → click lane<br>Keys 1-7 select · Q/W/E play · Enter ends turn</div>' +
    "</div></footer>" +
    overlayHtml(state);
}
