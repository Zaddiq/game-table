# Aces Over Europe: hex view, pages and art (plan and decisions)

Public name stays generic (Aces Over Europe, sides Allied and Imperial). Our own page numbers, our own art: nothing copied from any printed book. Resume here when picking this up again.

## Where things stand
- DONE: the game now runs on the hex rules with page frames and the automatic middle-then-final page sequence, drawn with placeholders. Waiting on the Gemini pictures (step 6). Files dropped in `packs/air/img/` are picked up automatically by name (see the README.txt there); cut-up sheets need `enemy_<side>_<facing>` and `icon_<maneuver id>`.
- The game already works with the older free-sky rules (`packs/air/engine.js`, `aces.js`, tests `air_*`), sepia art, 6 hits per plane at every level, kill tally, computer Easy/Normal/Strong, "Reset everything" lives under Settings in solo mode.
- Next: rebuild on the hex view below. Nothing below is built yet unless ticked in the steps.

## The hex view (decided)
- Each pilot sits in the centre hex, nose facing one of six neighbours.
- Visible zone: the hex dead ahead plus the two beside it (front-left, front-right). At 2 and 3 hexes: only straight ahead in a line.
- Enemy drawn in one of six facings relative to you (tail-on, head-on, rear 3/4 left or right, front 3/4 left or right).
- Hidden hexes behind (rear-left, rear-right, directly behind, on those three straight lines up to 3 hexes away): no plane drawn, an indicator says which. Directly behind with the same facing = tailing you.
- Beyond 3 hexes, or in an off-axis hex 2 or 3 away: you lose track. Nothing drawn, no indicator, nobody can fire at what cannot be seen.
- Ranges and damage (HP is 6 for every plane at every level):
  - Point blank (same hex): 3
  - Short (the three front hexes next to you): 2
  - Medium (2 hexes straight ahead): 1
  - Long (3 hexes straight ahead): 1/2
- Point blank firing rule: you may fire only if, at the START of the turn, the enemy was in your visible zone. If they came out of your blind spot you cannot shoot back. If neither could see the other at the start, nobody fires (a near miss, shown with the flash-past picture). Shots at the other ranges are judged at the END of the turn.

## Movement (decided)
- Each turn: turn first, then fly 1, 2 or 3 hexes along the new heading. Slow = 1, Cruise = 2, Fast straight = 3, sharp turns fly 2.
- Planes may fly through each other's hex; only the hex where you stop counts. Ending in the same hex = point blank.
- Fast moves close from just out of sight to close range, or overshoot so the enemy ends up behind you.
- Tailing: the enemy is straight ahead in line and flying the same way. The tailed pilot picks first and the tailer is told the direction (left, straight, right) before choosing.
- New maneuvers (built in the engine, our own arrows): torque turn = rotary hard U-turn to the right, flies 1 after turning; Immelmann = fly 2 then reverse; split-S = reverse then fly 2; loop = stay in your hex; barrel roll = fly 2, takes half damage, cannot fire. Immelmann, split-S, loop and barrel roll are proposals the user has not confirmed; drop any in `H.MANEUVERS`.
- Start: planes 3 hexes apart facing each other.

## Pages (decided: automatic, nobody turns pages)
- Book idea kept: each pilot has a "page" for the situation they see. Our numbering is generated from the rules (about 140 pages), it does not match any printed book.
- After both pilots lock in, each phone shows that pilot's middle page for about a second (own cockpit, chosen maneuver as an arrow, a page number), then switches by itself to the final page (the result: enemy where it ended, guns firing if you fired, damage). A pilot never sees the other's middle page.
- Page look: ornate frame, page badge top-left, banner at the top and bottom, maneuver matrix drawn by us in code with our arrows. Page numbers and text are added in code, not baked into the art.

## Art to get from Gemini (prompts were given in chat; attach the sample as style reference)
Required: 1 cockpit quiet, 2 cockpit guns firing, 5/6 enemy sheet Allied and Imperial (3x2 grid of six facings), 8 page frame (blank), 9 maneuver symbol sheet (5x3 grid, includes torque turn).
Extras: 3 cockpit hit, 4 enemy going down, 7 enemy head-on guns blazing (per side), flash-past streak.
Save files as `packs/air/img/`: cockpit_quiet, cockpit_firing, cockpit_hit, cockpit_kill, enemy_allied_sheet, enemy_imperial_sheet, enemy_allied_blazing, enemy_imperial_blazing, flashpast, page_frame, maneuver_icons (.webp or .png). Send the images in chat; I cut up the sheets and wire them in.
Until the real art arrives the game uses placeholder pictures drawn in code, so it stays playable.

## Steps
- [x] 1. Hex engine (`packs/air/hex.js`, tests `tests/air_hex_test.js`, not wired into the screens yet): hex coordinates, four ranges, visible zones, move with fly-through, point blank rule, tailing, torque turn, start 3 apart. Tests.
- [x] 2. (`packs/air/pilot.js`, `tests/air_pilot_test.js`; Strong 90% v Easy, Normal 67% v Easy, Strong 75% v Normal; games last about 5 turns, a damage-table knob if too short; pilots know the true enemy position) Retune the computer pilots for the new rules. Strong must beat Normal, Normal must beat Easy, games must end.
- [x] 3. (`packs/air/art.js`: 40 situations, final pages 101 to 260, middle pages 400 to 959) Page layer: situation to page number, middle page and final page data per pilot.
- [x] 4. (placeholders drawn in code) Phone screens: page frame, cockpit with enemy at the right hex and size, rear indicators, matrix of maneuver arrows, automatic middle then final page sequence (placeholders).
- [x] 5. Table screen: hex map.
- [ ] 6. Drop in the Gemini art: cut the sheets, wire in, check at 320 px.
- [x] 7. (done once, redo after art) Update How to play, README, tests; commit and push.

## Open
- Final maneuver list (torque turn confirmed; the other four are proposals).
- Whether off-axis hexes at 2 or 3 away stay "lost track" (assumed yes).


## Range names and damage (Dec 19)
- short = same hex: 3 damage, only for a pilot who had the other in sight at the start of the turn
- medium = next to you in the 3 front hexes: 2
- long = 2 hexes straight ahead: 1
- very long = 3 hexes straight ahead: out of range, no shots
- The start position (3 apart) is very long, so turn 1 has no shots.
- Normal vs Normal computer games tend to stall at equal damage (known, not a problem against people).

## Four cockpit views (Dec 19, from the user)
- The phone shows the view that holds the enemy: **forward**, **rear-left**, **rear-right**, or **tail** (looking back over the tail section). Not just an indicator any more.
- Forward = hex ahead + the two beside it, and straight ahead to 3 hexes (as before). Rear-left / rear-right / tail = the three rear axes, 1 to 3 hexes. Anything else is still lost.
- Backgrounds needed: 4 quiet views (forward, rear-left, rear-right, tail). One extra forward background for "enemy shooting at me" (head-on, guns blazing). The enemy can be shot at, and shoot, from any view, so the enemy sprites are the same set in all four views (6 facings per side, plus guns-blazing, scaled by distance).
- Hit effects (tracers, holes in the wing) are one overlay reused in all four views.
- File names to add in `packs/air/img/`: cockpit_rear_left, cockpit_rear_right, cockpit_tail (plus the existing cockpit_quiet = forward, cockpit_firing, cockpit_hit).
- Code to do: `AirArt.cockpit` picks the view from the zone (`rear_left`, `rear_right`, `behind`), placeholder drawings for the three new views, page numbers get a view offset, and the scene list grows. Placeholder drawings built Dec 19 (looking back: rear-left, rear-right, tail; `rearFore` in art.js); real pictures load as cockpit_rear_left, cockpit_rear_right, cockpit_tail.
