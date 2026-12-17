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
- Deterministic odds are tunable in one table in `engine.js` so balance can be changed without touching screens.

Steps
- [ ] 1. Engine (`engine.js`): map legs and landmarks, party, supplies, a day or two-week tick, pace and ration effects, weather, events table, illness, river crossings, scoring. Test: `node tests/trail_engine_test.js` (seeded runs: a careful party usually arrives, a reckless one usually fails).
- [ ] 2. Game module (`trail.js`): shop, turn loop, stop menu, river choice, phone and table screens, status line, game over. Test: `python3 tests/trail_test.py`.
- [ ] 3. Hunting mini game and trading at stops.
- [ ] 4. Balance, How to play text in `help.js`, README entry, phone-sized screenshots.
- [ ] 5. Optional: private names (`theme.html`) for trail names, landmarks and the title; saved journeys; difficulty options.
