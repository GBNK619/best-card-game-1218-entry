// Boot and input wiring for ASHEN TIDE DUELS.

import { createGame, finishRound, laneTotal, playCard, resolveRound, startDuel } from "./engine.js";
import { favoredLane, pickBestMove } from "./ai.js";
import { render } from "./render.js";
import { applyShot } from "./shots.js";
import { sfx, toggleMute } from "./audio.js";
import { SUITS } from "./cards.js";

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get("seed") || "", 10);
const seed = Number.isFinite(seedParam) ? seedParam : 1218;
const shot = params.get("shot") || "";

let state = createGame(seed);
if (shot) applyShot(state, shot);
render(state);

let busy = false; // true while the Warden / resolution sequence runs

function selectCard(index) {
  if (state.screen !== "game" || state.phase !== "player" || busy) return;
  const card = state.player.hand[index];
  if (!card) return;
  if (card.cost > state.player.energy) {
    state.log = card.name + " costs " + card.cost + " — you have " + state.player.energy + " energy.";
    render(state);
    return;
  }
  state.selected = state.selected === index ? -1 : index;
  if (state.selected >= 0) {
    state.log = card.name + " selected. Click a lane (or press Q / W / E) to play it.";
    sfx.select();
  }
  render(state);
}

function playSelectedToLane(laneIndex) {
  if (state.screen !== "game" || state.phase !== "player" || busy) return;
  if (state.selected < 0) {
    state.log = "Select a card from your hand first, then click a lane.";
    render(state);
    return;
  }
  const result = playCard(state, "player", state.selected, laneIndex);
  state.selected = -1;
  if (result.ok) {
    sfx.play();
    if (laneTotal(state, laneIndex, "player").resonance > 0) sfx.resonance();
    if (result.card && result.card.effect === "bloom") sfx.heal();
  }
  render(state);
}

function endTurn() {
  if (state.screen !== "game" || state.phase !== "player" || busy) return;
  busy = true;
  state.selected = -1;
  state.phase = "ai";
  state.favoredLane = favoredLane(state);
  const laneName = SUITS[state.lanes[state.favoredLane].suit].name;
  state.banner = "WARDEN'S TURN";
  state.log = "The Warden favors the " + laneName + " lane this turn. Brace.";
  render(state);
  window.setTimeout(aiStep, 850);
}

function aiStep() {
  const move = pickBestMove(state, state.rng);
  if (!move) {
    window.setTimeout(resolveStep, 650);
    return;
  }
  const result = playCard(state, "enemy", move.handIndex, move.laneIndex);
  if (result.ok) {
    sfx.enemyPlay();
    if (laneTotal(state, move.laneIndex, "enemy").resonance > 0) sfx.resonance();
  }
  render(state);
  window.setTimeout(aiStep, 800);
}

function resolveStep() {
  const results = resolveRound(state);
  if (results.some((r) => r.damage > 0)) sfx.damage();
  render(state);
  window.setTimeout(() => {
    const winner = finishRound(state);
    busy = false;
    if (winner === "player") sfx.win();
    else if (winner === "enemy") sfx.lose();
    render(state);
  }, 2600);
}

function rematch() {
  state = createGame(state.seed + 1);
  startDuel(state);
  busy = false;
  render(state);
}

document.getElementById("app").addEventListener("click", (event) => {
  const target = event.target.closest("[data-action]");
  if (!target) return;
  const action = target.dataset.action;
  const index = Number.parseInt(target.dataset.index || "-1", 10);
  if (action === "start") {
    startDuel(state);
    sfx.play();
    render(state);
  } else if (action === "select-card") {
    selectCard(index);
  } else if (action === "lane") {
    playSelectedToLane(index);
  } else if (action === "end-turn") {
    endTurn();
  } else if (action === "rematch") {
    rematch();
  } else if (action === "mute") {
    toggleMute();
    render(state);
  }
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "m") {
    toggleMute();
    render(state);
    return;
  }
  if (state.screen === "title" && (key === "enter" || key === " ")) {
    startDuel(state);
    render(state);
    return;
  }
  if (state.screen === "end" && key === "r") {
    rematch();
    return;
  }
  if (state.screen !== "game" || state.phase !== "player" || busy) return;
  if (key >= "1" && key <= "7") {
    selectCard(Number(key) - 1);
  } else if (key === "q" || key === "w" || key === "e") {
    playSelectedToLane("qwe".indexOf(key));
  } else if (key === "enter") {
    endTurn();
  }
});
