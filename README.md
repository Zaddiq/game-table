# Game Table

A tablet hosts, players join on their phones. Plain HTML and JavaScript, no build step.

- `index.html` menu, `table.html` + `host.js` tablet, `phone.html` + `phone.js` phones
- `practice.html` + `practice.js` one-phone blackjack practice with chips and strategy coach
- `net.js` Firebase transport (add `?net=mem` to try it in several tabs of one browser)
- `cards.js` decks and shuffling
- `games/blackjack.js` game module
- Test: `python3 tests/table_test.py`

Uses the same Firebase project and database rules as the melee project; rooms here are prefixed `GT_`.

## Status
Done: up to 4 players, optional automatic dealing (5, 8 or 15 seconds between hands), join by table name, deal, hit, stand, double, split, automatic dealer, win/loss tally; practice page with play chips, 3:2 or 6:5, soft 17 switch and basic strategy coach.

Next: betting with chips at the table, surrender and insurance, card counting drill (if wanted). Then dominoes 42.

Note: `host.js` and `phone.js` still name blackjack directly; the shared/game split gets proven when 42 is added.
