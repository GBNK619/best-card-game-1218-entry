// The Warden: a greedy lane-battler AI.
// For every affordable card x lane it scores the lane swing plus the
// home/resonance/echo bonuses and a flat value for the card effect,
// then plays the best move first. A small seeded jitter keeps it human.

import { laneTotal } from "./engine.js";

const EFFECT_VALUE = {
  surge: 1.6, // a fresh card is worth real power later
  guard: 1.4, // shield prevents capped damage
  hex: 1.8, // -2 to the enemy total is a 2-point swing
  bloom: 1.2,
  echo: 0.4, // the +2 itself is counted in the swing when it triggers
  none: 0,
};

// Simulate dropping `card` into a lane for the enemy and return the
// resulting enemy lane total without mutating real state.
function simulatedTotal(state, card, laneIndex) {
  const lane = state.lanes[laneIndex];
  const echoBonus =
    card.effect === "echo" && lane.enemy.some((c) => c.suit === card.suit) ? 2 : 0;
  const ghost = { ...card, echoBonus };
  lane.enemy.push(ghost);
  const total = laneTotal(state, laneIndex, "enemy").total;
  lane.enemy.pop();
  return total;
}

export function evaluateMove(state, handIndex, laneIndex) {
  const card = state.enemy.hand[handIndex];
  if (!card || card.cost > state.enemy.energy) return -Infinity;
  const before = laneTotal(state, laneIndex, "enemy").total;
  const after = simulatedTotal(state, card, laneIndex);
  const playerTotal = laneTotal(state, laneIndex, "player").total;

  let score = after - before; // raw lane swing (power + home + resonance + echo)
  // Winning a lane you were losing is worth extra; piling onto a won lane less.
  if (before <= playerTotal && after > playerTotal) score += 2.5;
  if (before > playerTotal + 6) score -= 1.5; // damage is capped at 6 anyway
  // Defending a lane the player is about to take matters.
  if (playerTotal > before && playerTotal - before <= 4) score += 0.8;
  score += EFFECT_VALUE[card.effect] || 0;
  score -= card.cost * 0.35; // prefer efficient plays, save energy for combos
  if (card.suit === state.lanes[laneIndex].suit) score += 0.6; // home-lane taste
  return score;
}

// The lane where the Warden is currently strongest — shown to the player
// as readable intent before the AI starts playing.
export function favoredLane(state) {
  let best = 0;
  let bestMargin = -Infinity;
  for (let i = 0; i < state.lanes.length; i++) {
    const margin =
      laneTotal(state, i, "enemy").total - laneTotal(state, i, "player").total;
    // Add the best card it could still drop there, so intent reflects plans.
    let bestCard = 0;
    for (let h = 0; h < state.enemy.hand.length; h++) {
      const s = evaluateMove(state, h, i);
      if (s > bestCard) bestCard = s;
    }
    const value = margin + bestCard * 0.5;
    if (value > bestMargin) {
      bestMargin = value;
      best = i;
    }
  }
  return best;
}

// Pick the single best move right now, or null if nothing is affordable.
// The caller applies it, re-renders, waits, then asks again — so resonance
// combos emerge naturally as earlier plays change later scores.
export function pickBestMove(state, rng) {
  let best = null;
  for (let h = 0; h < state.enemy.hand.length; h++) {
    for (let lane = 0; lane < state.lanes.length; lane++) {
      const score = evaluateMove(state, h, lane);
      if (!Number.isFinite(score)) continue;
      const jittered = score + rng() * 0.9; // slight seeded unpredictability
      if (!best || jittered > best.score) {
        best = { handIndex: h, laneIndex: lane, score: jittered };
      }
    }
  }
  // The Warden holds a card only if every play is truly worthless.
  if (best && best.score < 0.5) return null;
  return best;
}
