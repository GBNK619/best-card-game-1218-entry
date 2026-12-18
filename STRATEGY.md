# Ashen Tide Duels — strategy notes

## The differentiator
Every card floods one of three suit lanes (Ember, Tide, Gale). The cover shows the
whole decision at a glance: three giant lane totals per side, both life totals,
energy pips, a fanned hand with huge power numerals, and resonance tags. One screen
proves it is a complete card game before a word of source is read.

## Rules in one breath
- 24 life each, 24-card decks, 5-card opening hands, energy 3 + round (cap 7).
- Play any cards you can afford into lanes; a card in its home lane gains +1,
  two or more same-suit cards in a lane add +2 resonance to that lane.
- Effects: Surge draws, Guard shields, Hex weakens the enemy lane, Bloom heals,
  Echo rewards stacking a suit.
- The Warden (AI) answers card by card; its favored lane is announced first, so
  its plan can be read and countered. Lanes then resolve: the higher total deals
  the difference (capped at 6) to the loser's life, shield first.
- First to 0 life loses; deck-out goes to the higher life total. Victory and
  defeat screens carry match stats and a rematch button.

## Why it should place
- Complete loop on the contact sheet: title, table with both hands, readable
  costs/power/suits, life totals, win screen; the loss screen shares the layout.
- Depth from lane commitment: home-lane bonuses and resonance make placement a
  decision, not just card choice, and the announced AI intent creates counterplay.
- Polish: cards flip and slide in, lane winners flash, damage numbers float,
  WebAudio synth feedback, keyboard play (1-7, Q/W/E, Enter, R, M).
- Original name, art and card designs; everything drawn procedurally in CSS/SVG,
  no external assets, no network requests.
- Source split by job: cards, engine, ai, render, audio, shots, main.

Validated locally before submission.
