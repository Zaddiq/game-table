# Strategy pack plan: Hidden Army (Stratego-style) and Fiefdom (Feudal-style)

Read this file first when picking the work back up. Tick a step when it is pushed.
Names are original; the owner can set private names later with the Module editor (`theme.html`), as with Sea Battle.

Pack: `packs/strategy/` (listed in `packs.js` as "Strategy games"). Each game: `NAME.js` (engine + screens, like `packs/roadtrip/checkers.js`).

## Hidden Army (classic Stratego rules)
- [x] 1. Engine `packs/strategy/army.js`: 10x10 board with two lakes, 40 pieces a side, random setup, legal moves (scouts run straight lines), battles, bombs, spy beats marshal, flag capture, no-move loss, two-square rule, simple computer player. Test: `node tests/army_engine_test.js`
- [x] 2. Screens: setup phase on the phone (tap two of your pieces to swap them, Random button, Ready), tablet shows the board with hidden pieces, phone shows your own ranks only (`privateView`), tap piece then square to move, battle reveal note. Add pack to `packs.js`. Test: `python3 tests/army_test.py`
- [x] 3. Polish: battle square flashes, lost-pieces line, Save this setup / Use saved setup on the phone (localStorage `gt-army-setup`), computer avoids shuffling. Later idea: a smarter computer (cpu vs cpu still draws about a third of games at 2000 moves).

## Fiefdom (Feudal, 1967 3M rules)
- [ ] 4. Rules summary written into this file (board 24x24 from four 12x12 quarters, mountains/rough/castle, pieces: king, prince, duke, 2 knights, 2 sergeants, 4 squires? check, archer, pikemen..., moves, capture by displacement, win by taking both royals or the castle). Confirm piece list and moves against a rules source before coding.
- [ ] 5. Engine `packs/strategy/fief.js`: terrain, piece moves (mounted vs foot, rough terrain stops mounted), castle green/gate, capture, win, 2 to 4 players (team play), random deployment. Test: `node tests/fief_engine_test.js`
- [ ] 6. Screens: hidden deployment behind each player's own phone, board on the tablet, phones show the whole board (zoom to your area), tap to move, several moves per turn (Feudal lets you move any or all pieces each turn), End turn button.
- [ ] 7. Computer player and polish.

## Notes for resuming
- Step 1 done Dec 10. Computer vs computer: about a third of games hit the 2000-move draw; improve in step 3.
- Engine API (army.js): `G.start(g,people,rnd)`, setup `G.swap/G.shuffle/G.setReady`, play `G.move(g,side,from,to)`, `G.resign`, `G.takeOver`, `G.think(g,rnd)`, hidden view `G.boardFor(g,side)` (k null = unknown). Screens done Dec 10 (in army.js after the engine; CSS in packs/strategy/pack.css).
- Run one engine test only, not the whole suite, to save time.
- After each step: update this file, then `git commit` and push to main.
