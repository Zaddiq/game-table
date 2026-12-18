# Wagon Trail (westward journey game): plan and resume file

Asked Dec 17: a trail-journey game in the spirit of the classic westward wagon game, but original. Public name is generic ("Wagon Trail"); never use the brand name, its wording, art, sounds or code. Ideas and mechanics are free to use; the real history is too (landmarks, rivers, diseases such as cholera, dysentery, typhoid, measles). The user may put real names in the private names editor (`theme.html`) later, as with Drag Racing. No legal advice: our own text, odds, screens and code are what keep it clear.

Design decisions
- Pack: new `packs/trail/` (`pack.js`, `pack.css`, `engine.js`, `trail.js`), registered in `packs.js` as "Trail games".
- 1 to 4 people on their own phones share ONE wagon party (co-operative). Each person is a named traveller with their own health. Computers are not needed.
- Journey: about 2,000 miles in legs between landmarks (towns, forts, rivers, mountain pass). A trip is roughly 15 to 25 turns of about two weeks, ending before winter.
- Start: pick a trade (banker, farmer, carpenter) which sets starting cash and the final score multiplier; shop for oxen, food, clothes, spare parts, medicine, ammunition.
- Each turn: set pace (steady, hard, rest) and rations (full, half, bare); the party votes or the leader decides (table option). Then the engine rolls distance, food eaten, weather, health and events.
- Choices at stops: rest, hunt (a tap-based timing mini game), trade, buy at forts (prices rise along the trail), talk to locals (hints).
- Rivers: ford, caulk the wagon and float, take the ferry (costs money), or wait a day. Depth and weather change the odds.
- Events (all our own wording): bad water, spoiled food, snakebite, broken axle, lost oxen, thieves, storms, wrong trail, helpful travellers, wild fruit.
- Illness: real names are fine. Causes are our own: bad water raises dysentery and cholera, crowded camps raise measles and typhoid, no rest or half rations raise exhaustion. Medicine and rest help.
- End: reach the valley, or the party fails (everyone dead, stuck by snow, no oxen). Score = survivors, health, cash and goods, times the trade multiplier. A history of past trips is kept on the host.
- Table option "Mode": **Together** (one shared wagon, co-operative) or **Race** (2 to 4 wagons, one per person, each with its own party, cash and supplies). Race rules: everyone sets pace and rations at the same time each turn, then all wagons move; the trail and weather are the same for all, but events are rolled per wagon. The best final score wins the race, not the first to arrive; the first three to arrive get bonus points (1000, 600, 300) and a short grace period (two turns) lets the others arrive too. Wagons that end the same turn at a landmark may trade or share (offer on the phone, the other accepts). Fort prices and good hunting spots run out as wagons pass, so leading has a cost and a gain. Computer wagons can fill empty seats (Careful, Balanced, Reckless drivers).
- Deterministic odds are tunable in one table in `engine.js` so balance can be changed without touching screens.

Steps
- [x] 1. Engine (`engine.js`): map legs and landmarks, party, supplies, a day or two-week tick, pace and ration effects, weather, events table, illness, river crossings, scoring. Test: `node tests/trail_engine_test.js` (seeded runs: a careful party usually arrives, a reckless one usually fails).
- [x] 1b. Race mode in the engine: several wagons on one trail, simultaneous turns, per-wagon events, arrival order, shared fort stock, trading between wagons at the same landmark. Tests: seeded 4-wagon race.
- [x] 2. Game module (`trail.js`): shop, turn loop, stop menu, river choice, phone and table screens, status line, game over. Test: `python3 tests/trail_test.py`.
- [x] 3. Hunting (a 4x4 field, ammunition, once a turn, 150 lb carry), fishing at rivers (a 3x3 water grid, no ammunition, once a turn, 60 lb carry) and trader offers at forts. Not done: trading between wagons in a race.
- [x] 4. Balance (computer drivers now keep money for forts and differ: Careful about 94% arrive, Balanced about 80%, Reckless about 72% but three turns faster and with more deaths; computers use the banker trade), How to play text in `help.js`, README entry, 320px-wide phone checks.
- [ ] 5. Optional: private names (`theme.html`) for trail names, landmarks and the title; saved journeys; difficulty options.

Engine notes (done): `packs/trail/engine.js` (`TrailEngine`; plain-data state, chance from an injected `rnd()`). 11 landmarks over 2,000 miles; rivers and forts stop a wagon, other sights are passed. Two-week turns, 15 miles a day at a steady pace, last turn 22, cold from turn 18. Shop rules (min 2 oxen and 100 lb food, buy/sell only at a town or fort, prices rise 15% per fort), orders (pace, rations, river crossing), computer drivers (Careful, Balanced, Reckless), per-wagon events and illness, scoring with trade multiplier and race placing bonus. Seeded test: careful parties arrive about 90% of the time, reckless ones never; a 4-wagon race averages 1.4 arrivals. Test: `node tests/trail_engine_test.js`. Odds to tune later: the event probabilities in `E.step`, and the computers' shopping plan (`E.autoShop`).

Trades (tuned Dec 17): Banker $1600 x1, Carpenter $1200 x1.3, Farmer $900 x2.5. With the computer drivers as the player: Banker arrives about 98%, Carpenter about 95%, Farmer about 40% (they do not hunt or fish, so a person can do better). Score if you arrive: about 2,700 / 3,050 / 5,200, so the harder trade pays more. Starting cash and multipliers are in `E.TRADES`; the test `node tests/trail_engine_test.js` guards the ranges.

Race winner (Dec 17, asked by the user): the best final score wins, arriving first only earns bonus points. `E.winner(g)` and `g.winnerId`; a wagon that never arrives scores miles/20.
