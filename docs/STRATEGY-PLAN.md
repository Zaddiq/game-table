# Strategy pack plan: Hidden Army (Stratego-style) and Fiefdom (Feudal-style)

Read this file first when picking the work back up. Tick a step when it is pushed.
Names are original; the owner can set private names later with the Module editor (`theme.html`), as with Sea Battle.

Pack: `packs/strategy/` (listed in `packs.js` as "Strategy games"). Each game: `NAME.js` (engine + screens, like `packs/roadtrip/checkers.js`).

## Hidden Army (classic Stratego rules)
- [x] 1. Engine `packs/strategy/army.js`: 10x10 board with two lakes, 40 pieces a side, random setup, legal moves (scouts run straight lines), battles, bombs, spy beats marshal, flag capture, no-move loss, two-square rule, simple computer player. Test: `node tests/army_engine_test.js`
- [x] 2. Screens: setup phase on the phone (tap two of your pieces to swap them, Random button, Ready), tablet shows the board with hidden pieces, phone shows your own ranks only (`privateView`), tap piece then square to move, battle reveal note. Add pack to `packs.js`. Test: `python3 tests/army_test.py`
- [x] 3. Polish: battle square flashes, lost-pieces line, Save this setup / Use saved setup on the phone (localStorage `gt-army-setup`), computer avoids shuffling. Later idea: a smarter computer (cpu vs cpu still draws about a third of games at 2000 moves).

## Fiefdom (Feudal, 1967 3M rules)
- [x] 4. Rules summary (from the Wikipedia article and a rulebook summary at rulespal.com; terrain layout is our own, generated, not the printed boards):
  - Board 24x24 in four 12x12 quarters. Terrain: open, rough, mountain. Player 0 deploys in rows 12-23 (bottom), player 1 in rows 0-11.
  - Army (13 men + castle): King 1 (1 or 2 squares any direction), Prince 1, Duke 1, Knight 2 (mounted: any distance, any of 8 directions), Archer 1 (moves up to 3 any direction, or shoots instead: first enemy within 3 in a straight line, not over mountains or the castle), Sergeant 2 (up to 12 diagonally or 1 orthogonally), Pikeman 4 (up to 12 orthogonally or 1 diagonally), Squire 1 (chess-knight jump, may pass over men but not the castle).
  - Nobody enters or crosses mountains. Mounted men (Prince, Duke, Knights) never enter or cross rough. Men (not the Squire) move only over empty squares. Capture: end the move on an enemy, it is removed.
  - Castle = 2 squares: the walled castle and its green (the only way in). Own men may sit in own castle except Archer and Squire. A man stepping onto a green stops there. An enemy on the green may next turn move into the castle (removing any defender) and wins. Squire cannot enter an enemy castle. The castle is never moved, crossed or shot over.
  - Turn: move any number of your men, each once (a shot counts as that archer's move); at least one. Then End turn.
  - Win: take the enemy castle, or capture all three of King, Prince and Duke.
  - Deployment: secret, each in own half; mounted men not on rough; nobody on mountains; the castle and green go anywhere in own half (castle may sit on any terrain).
  - Later (not now): teams and the 4-player game (one quarter each).
- [x] 5. Engine `packs/strategy/fief.js`: terrain, piece moves (mounted vs foot, rough terrain stops mounted), castle green/gate, capture, win, 2 to 4 players (team play), random deployment. Test: `node tests/fief_engine_test.js`
- [x] 6. Screens: hidden deployment behind each player's own phone, board on the tablet, phones show the whole board (zoom to your area), tap to move, several moves per turn (Feudal lets you move any or all pieces each turn), End turn button. Done Dec 10: phone shows a 12x12 window with arrows and a Whole board button; Move castle button in deployment. Test: `python3 tests/fief_test.py`
- [x] 7. Computer (Normal): keeps a guard on its green, clears invaders off it first, avoids moves that leave the green reachable by the enemy with no defender in reach, rushes an unguarded enemy green. Easy skips that check.

## Backgammon (`packs/strategy/gammon.js`, standard rules)
- [x] 8. Engine: 24 points, bar, bearing off, must use both dice (or the larger), doubles play four, hits, doubling cube (offer before rolling, take or drop), gammon x2 and backgammon x3, running score, computer player. Test: `node tests/gammon_engine_test.js`
- [x] 9. Screens: board with your home at bottom right on your phone, Roll / Double / Undo / Done, tap a checker then a gold dot, pip counts, piece key and rules under the board. Test: `python3 tests/gammon_test.py`

## Go (`packs/strategy/go.js`)
- [x] 10. Engine: 9x9, 13x13 or 19x19, captures, no suicide, ko, pass twice to end, area scoring (stones + surrounded empty points) with komi 6.5, tap dead groups after the game, handicap stones, simple computer for 9x9. Test: `node tests/go_engine_test.js`
- [x] 11. Screens: board with star points, last-move mark, captures count, Pass / Resign, mark dead stones then agree, rules under the board. Test: `python3 tests/go_test.py`

## Realmwar (`packs/strategy/realm.js`, Risk-style, original map)
- [x] 12. Engine: 30 territories in 6 regions (original names and graph, x/y coordinates for drawing), 2-4 players (computer fills seats), random deal then 3-at-a-time reinforcement, turn = reinforce (territories/3, min 3, region bonuses, card sets) > attack (up to 3 dice vs 2, ties to defender, blitz, move-in) > fortify once > end (card if conquered), elimination takes cards, last player wins, computer player. Test: `node tests/realm_engine_test.js`
- [x] 13. Screens: map drawn as SVG (nodes, links, owner colours, army counts), phone and tablet both show the map, tap-flow for place / attack / move / fortify, dice shown, cards panel, rules under the map. Test: `python3 tests/realm_test.py`
- [x] 14. Polish: wild cards (2 in the deck), dice spin animation, computer picks targets that finish regions or knock players out and keeps 2 armies home when it blitzes. Not done: secret missions option, stronger computer (still plays about 10-round games).

## Smarter computers (Dec 12 request, in this order)
- [x] 15. Go: Normal computer uses an influence (territory) estimate plus tactics (captures, rescues, no self-atari, never fills its own eye, passes when nothing is worth playing); Easy keeps the old simple player. Suggest dead stones button; the computer only agrees to marks that match its own estimate, otherwise plays on. Win rate vs Easy on 9x9: 19 of 20. About 50 ms a move on 19x19.
- [x] 16. Hidden Army: Normal and Careful count which enemy ranks are still unseen and play the odds (expected material, probing with cheap pieces, hunting known weaker pieces, Miners go for unmoved pieces); Wild keeps the old simple player. Beats the old one 23 to 1 with 6 draws in 30; computer vs computer draws about 1 in 30 (was about 1 in 3).
- [x] 17. Realmwar: the Normal computer picks a target region each turn (best bonus for the fewest enemy armies), splits reinforcements between that front and its most exposed border, and attacks with tuned margins. Tuned by self-play (about 10% more wins than the step 14 computer, with dice making most of the difference); settings are in `CFG` at the top of the computer section of realm.js. Easy (level 1) is the old cautious player.
- [x] 18. Backgammon: the computer counts exact shot chances on its blots and theirs, made points, primes and anchors (about 57% vs the old evaluation over 900 games; settings in `GC` in gammon.js). Fiefdom: the computer plays up to 8 actions a turn and values safety and the enemy green more (about 70% vs the old one over 100 games; settings in `FC` in fief.js). Still to try: Backgammon cube decisions by equity, Fiefdom deployment and archer play.

## Feedback page
- [x] Done Dec 12: `feedback.js` button on every screen, `feedback.html` list/copy/email, phones send notes to the host.

## Chess (`packs/strategy/chess.js`, standard rules; shelved Dec 12, finished Dec 14)
- [x] 19. Engine: legal moves, check/checkmate/stalemate, castling, en passant, promotion, draws (50 moves, repetition, insufficient material), alpha-beta computer at 3 levels. Test: `node tests/chess_engine_test.js` (perft matches the published counts)
- [x] 20. Screens: board, tap piece then dot (one tap sends the move), promotion picker, last move, check marker, lost pieces, move list, draw offer, resign, how-to-play key. Test: `python3 tests/chess_test.py`

## Ideas for later (not started)
- Go: stronger computer (it is a beginner), the dead-stone caveat below, Japanese scoring, timers.
- Backgammon: stronger computer, match-play Crawford rule, hint button.
- Fiefdom: teams and the 4-player game; a choice of terrain layouts; stronger computer (cpu vs cpu games still often end by turn 10-20).
- Hidden Army: smarter computer (done in step 16).
- Private names for both games in the Module editor (`theme.html`), like Sea Battle.

## Notes for resuming
- Step 1 done Dec 10. Computer vs computer: about a third of games hit the 2000-move draw; improve in step 3.
- Engine API (army.js): `G.start(g,people,rnd)`, setup `G.swap/G.shuffle/G.setReady`, play `G.move(g,side,from,to)`, `G.resign`, `G.takeOver`, `G.think(g,rnd)`, hidden view `G.boardFor(g,side)` (k null = unknown). Screens done Dec 10 (in army.js after the engine; CSS in packs/strategy/pack.css).
- Fiefdom engine API (fief.js): `G.start`, setup `G.place(g,side,a,b)` (move/swap a man in your half), `G.moveCastle(g,side,c,gr)`, `G.shuffle`, `G.setReady`; play `G.act(g,side,{from,to}|{from,shoot})`, `G.endTurn`, `G.actions(g,side)`, `G.resign`, `G.takeOver`, `G.think`; `G.boardFor/castleFor(g,side)` hide the other half during setup only. Sides are Gold (bottom, first) and Silver. Computer castles still fall in under ~10 turns: knights cross the board fast and the computer guards poorly (step 7).
- Realmwar engine API (realm.js): `G.start(g,people,rnd)` (fills to opts.players with computers), `G.place(g,s,t,k)` (setup and reinforce), `G.trade(g,s,[3 territory cards])`, `G.attack(g,s,from,to,dice,rnd)`, `G.blitz`, `G.occupy(g,s,k)` after a conquest (g.conq), `G.endAttack`, `G.fortify(g,s,from,to,k)` (ends turn), `G.endTurn`, `G.think`. Map data: `G.TERR` (name, region, x, y on a 100x60 map), `G.NB` links, `G.REGIONS`. Stages: place (setup) then reinforce > attack > fortify.
- Gotcha: the framework stamps every phone command with its own `k` (a unique key), so game commands must never use `k` as a field name (Realmwar uses `m` for an army count).
- Run one engine test only, not the whole suite, to save time.
- After each step: update this file, then `git commit` and push to main.
