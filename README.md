# Game Table

A tablet hosts, players join on their phones. Plain HTML and JavaScript, no build step.

- `index.html` menu, `table.html` + `host.js` tablet, `phone.html` + `phone.js` phones
- `net.js` Firebase transport (add `?net=mem` to try it in several tabs of one browser)
- `cards.js` decks and shuffling
- `games/blackjack.js` game module
- Test: `python3 tests/table_test.py`

Uses the same Firebase project and database rules as the melee project; rooms here are prefixed `GT_`.

## Status
Done: join by table name, deal, hit, stand, automatic dealer (6 decks, stands on all 17s), win/loss tally.

Next: betting with play chips (start 1,000, naturals pay 3 to 2), double, split, house-rule switches. Then dominoes 42.

Note: `host.js` and `phone.js` still name blackjack directly; the shared/game split gets proven when 42 is added.
