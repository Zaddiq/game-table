# Game Table

A tablet hosts, players join on their phones. Plain HTML and JavaScript, no build step. Play chips only.

- `index.html` menu, `table.html` + `host.js` tablet, `phone.html` + `phone.js` phones (neither knows any game rules)
- `net.js` Firebase transport (add `?net=mem` to try it in several tabs of one browser)
- `cards.js` decks and dice randomness, `bank.js` chips
- `games/NAME.js` rules, `games/NAME-table.js` betting and screens
- `practice.html` one-phone blackjack practice
- Test: `python3 tests/table_test.py`

Uses the same Firebase project and database rules as the melee project; rooms here are prefixed `GT_`.

## Status
- Both games: start with $1,000, shared between games at a table; table minimum $5 to $25, maximum $500 per bet; buy back in when below the minimum; the tablet shows what the house has won at each game and in total; optional automatic deal or roll.
- Blackjack: 4 seats, hit, stand, double, split, 3:2 or 6:5, soft 17 switch.
- Craps: 8 seats, phone screen drawn as one end of a table (or plain buttons), pass, don't pass, come, don't come, 3-4-5x odds (lay up to 6x), place 4/5/6/8/9/10, field (2 pays double, 12 triple). Place bets and come odds are off on the come-out. Winnings round down to whole dollars. The shooter rolls from their phone.

Not yet: hardways and proposition bets, buy/lay bets, insurance, surrender. Then dominoes 42.
