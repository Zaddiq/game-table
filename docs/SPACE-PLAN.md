# Starship Run (the Space Trek marble race): plan and resume file

Asked Dec 18. A 6-player marble-race board game with the same rules as the classic 6-sided marble game the user knows (Aggravation-style), dressed as a space game. The user is low on tokens: this file is the notes so the work can continue in small steps. Nothing is built yet (no code).

## Decisions so far
- Pack: add to `packs/roadtrip/` or a new `packs/space/` (decide at step 1). Game id `starrun`.
- Any number from 2 to 6 can play. Computers are OPTIONAL (default 0 computers when two or more people join; a lone person gets 1 computer so there is someone to play). Three people can play with no computers, or add 1 to 3 more as computer fleets. Easy, Normal, Strong computer levels, like Tile Words.
- The board is always the full six-sided board. Seats are spread evenly so the game stays fair with fewer fleets: 2 players take opposite arms (0 and 3), 3 take every second arm (0, 2, 4), 4 take arms 0, 1, 3, 4, 5 players leave one arm empty, 6 fill every arm. Empty arms stay on the board as plain track (no star base ships, their home lane stays unused). Test: every seat count from 2 to 6, with and without computers, plays to a finish.
- Table screen: one six-sided board drawn with absolutely positioned `div` cells (not buttons; phones do not handle SVG or select). Phone screen: Roll button (reuse the spinning dice in `cards.js`), then a button per legal move ("Ship 2: 4 squares"). Six player colours that are readable for the colour-blind, with a pattern or letter on each ship.
- Theme words (generic in the public repo): home base = "Star base", jump points = "warps", central shortcut = "wormhole", marbles = "ships" (each player's fleet of four).
- Name and legal (not a lawyer): "Space Trek" is too close to the "Star Trek" brand. The PUBLIC repo uses a generic title ("Starship Run"). Put "Space Trek" and any other private names in the private names editor (`theme.html`, entry for `starrun` in `packs/roadtrip/theme.js` DEFS, stored only in that browser), as with Drag Racing. Never use in the public repo: Enterprise, Starfleet, Federation, Klingon, Vulcan, any character or ship name, the arrowhead insignia, show fonts or console looks, sounds, phrases. "Warp", "wormhole" and "star base" are generic words. Use original art, original ship names (for example Scout, Cruiser, Freighter, Frigate) and original faction names and colours.
- Game rules are free to copy (rules are not copyrighted); the board art, box look and the brand names are not. Our board is drawn from scratch.

## Rules to implement (the user says: exactly like the classic game)
Written from the common rules; the user must confirm each against their own board and rule sheet before step 1 is ticked:
1. Each player has four ships on the star base. Turn: roll one die, move one ship that many squares along the track, clockwise.
2. Need a 1 or a 6 to bring a ship from the base onto the track at your start square.
3. Rolling a 6 gives another roll.
4. Land on a square holding an opponent's ship and that ship goes back to its base ("bump").
5. You cannot land on your own ship.
6. Ships go round the track once and then into the home stretch (four home squares); an exact count is needed to land on a home square, and ships cannot jump over each other in the home stretch.
7. The wormhole (the central bullseye): enter from a warp square (the corner squares) by the roll the board allows; leave by the roll the board allows. It is a shortcut to the home lane.
8. First to bring all four ships home wins (optionally play on for second, third and so on).
Open questions for the user (ask in one short message, with a default for each): exact way into and out of the wormhole; whether you must move if you can; whether you can jump over own and opponents' ships on the track; whether a 6 is needed to leave the base or 1 or 6 (default 1 or 6); whether a ship entering a warp square can pick which warp it exits from; board size (default 6 arms, 14 squares per arm, so 84 on the ring: confirm by counting the user's board; the geometry lives in constants so it is easy to change).

## Steps
- [x] 1. Confirm rules and geometry with the user. Write `engine.js` (`StarEngine`): board graph for 6 arms, start squares, home lanes, warp squares, wormhole links; legal moves for a roll; bump; extra roll; win check; seeded dice. Test: `node tests/starrun_engine_test.js` (bump, exact finish, 1 or 6 to start, 6 gives another roll, wormhole entry and exit, blocked moves, a full six-player game ends).
- [x] 2. Game module `starrun.js`: 1 to 6 players, the roll then move flow, forced move when only one is legal, no legal move passes, phone buttons, table board as divs, status line, game over, play again. Table option `Computer players` 0 to 4 (total fleets capped at 6), `Computer level`. Test: `python3 tests/starrun_test.py` (phone width 320 check, a 3-person game with no computers).
- [x] 3. Computer players: Easy (random legal move), Normal (prefers bumping and entering, avoids being exposed), Strong (looks at distance of enemy ships behind each landing square and the wormhole). `T.bot`, `botsAlways`, delay about 1 s. Seeded balance test: the Strong computer beats Easy clearly, and each seat has a fair chance in 6-player simulated games.
- [x] 4. Colours with patterns, spinning dice, How to play in `help.js`, README entry, `help_test.py` passes, `packs.js` registered.
- [x] 5. Private names: add `starrun` to `packs/roadtrip/theme.js` DEFS (title, star base, warp, wormhole, ship names) so the user can type "Space Trek" and their own terms in `theme.html`.
- [x] 6. Optional: card-driven slide-and-bump variant was dropped (the user dropped "Sorry"). Play-test notes into `docs/` tester guide.

## Resume
Start at step 1: ask the open questions, then write the engine. Follow the same workflow as the other games: edit, run the node test and the python browser test, `git add`, `git commit` with the attribution lines, `git push origin HEAD:main`.
