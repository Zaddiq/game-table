# Game Table

A tablet hosts, players join on their phones. Plain HTML and JavaScript, no build step. Play chips only.

- Core, knows no game: `index.html`, `table.html` + `host.js` (tablet), `phone.html` + `phone.js` (phones), `net.js`, `cards.js`, `style.css`
- `packs.js` lists the packs and loads one when its game is picked
- `packs/vegas/`: `pack.js` (what its games share), `bank.js` chips, `GAME.js` rules, `GAME-table.js` betting and screens, `pack.css`, `practice.html`
- No tablet: `table.html?me=1` makes one phone the table and a player at once. It must stay awake and in front.
- Alone: `table.html?solo=1` uses no network after the page and pack have loaded; Sea Battle gets a computer opponent (`table.bot`).
- Try it without Firebase: add `?net=mem` and use several tabs of one browser
- Test: `python3 tests/table_test.py`

- Sea Battle (`packs/roadtrip`): two players, 10x10, ships of 5, 4, 3, 3 and 2, one shot a turn. Needs an internet connection; an offline version is on hold.

- Yacht Sea Dice: 1 to 6 players, 13 boxes, 35 bonus at 63 on top, 100 for each extra Yacht (joker rules). Its name is set in `packs.js`. Test: `python3 tests/yacht_test.py`

- Dominoes 42 (`packs/dominoes`): 1 to 4 players, computers fill empty seats. Bids 30 to 42 and 84 (2 marks); trump a number, doubles or follow me; low boy (partner sits out, no trump, bidder leads and must take no trick, 1 mark); game to 7 marks. Switches: shaker must bid, low boy off, shorter game. Test: `python3 tests/forty2_test.py`
  - 42 advisor: on your turn tap *Ask the advisor* on your phone. Bidding: the bid your hand supports and the trump it would call (from simulated deals). Calling: the best trump, or low boy. Playing: the best domino, found by dealing the unseen dominoes out at random (respecting suits others have shown they lack), playing every legal choice to the end, and counting how often your side wins; it preselects that domino. It uses only what you can see. Test: `python3 tests/advisor42_test.py`
- Moon (`packs/dominoes/moon.js`, `moon-table.js`): the three-player cousin of 42, using the rules on [pagat.com](https://pagat.com/tile/wdom/moon.html): 22 dominoes (zeros out except the double blank), seven each plus one in the middle. One bid each (4, 5, 6, 7 or the moon, 21 = all seven tricks); the winner takes the middle domino, discards one, names trump and leads. Bidder scores the bid or loses it; the other two score a point per trick. First to 21 (or 11). Computers fill empty chairs. Tests: `node tests/moon_engine_test.js`, `python3 tests/moon_test.py`
- Dominoes, draw or block (`packs/dominoes/domino.js`, `domino-table.js`): 2 to 4 players, computers fill chairs. Highest double leads; Draw (take from the boneyard when stuck) or Block (pass); round winner scores the pips left in the others' hands; optional All Fives scoring (open ends adding to a multiple of 5 score). The chain is drawn as small numbered tiles that wrap, with the two open ends large above it, so long chains fit a phone. Tests: `node tests/domino_engine_test.js`, `python3 tests/domino_test.py`

- Grid Command (`packs/space`): a handheld on the phone screen (lights, two digits, seventeen keys, one-bit beeps of our own), a 4x4 grid of red lights, 1 to 4 players each on their own phone, computer ships if wanted. Hunt and shoot with a limited energy supply; basic, intermediate and advanced levels, with a black hole, wormholes and a power-up that follows a learnable circuit when only one human plays (random with two or more, or always, by table setting). Rules follow US patent 4270755 (1979, expired); name, art and code are our own. Test: `python3 tests/grid_test.py`

- Star Patrol (`packs/space`): hunt raiders across an 8x8 galaxy of 10x10 quadrants, all by tapping: move, torpedoes, beams, shields, warp, scan, dock at starbases, mine planets. Cadet, Captain and Admiral. In the spirit of 1970s mainframe space games, with our own names and code. Test: `python3 tests/patrol_test.py`
- Tank Duel (`packs/arcade`): artillery for 1 to 4 tanks with computer opponents. Set angle and power, watch the wind, fire; shots dig craters, tanks fall and bury. Earn money for damage, buy big missiles, splitters, baby nukes, dirt balls and shields between rounds. An original game in the classic artillery style. Tests: `node tests/tanks_engine_test.js`, `python3 tests/tanks_test.py`
- Wire Tank (`wire.html`): original real-time first-person wireframe tank battle: solo (tanks, super tank, missiles, UFO, radar, sound, high score) or Versus for 2 to 4 players (one phone hosts and runs the shots and score; each player drives their own tank and reports its position; first to 10 kills, drop-in seats). Landscape thumb levers, one per tread. Needs internet for Versus. Test: `python3 tests/wire_vs_test.py`

- Slot machine (`packs/vegas/slots.js`): three reels, one line, spins from $1, $5 or $25 with the shared chips; pays table and long-run return shown. Test: `python3 tests/slots_test.py`

- Baccarat (`packs/vegas/baccarat.js`): punto banco, eight decks, bet Player, Banker (5% commission) or Tie (8 to 1) with the shared chips. Test: `python3 tests/baccarat_test.py`
- Poker (`packs/vegas/poker.js`, `poker-table.js`): no-limit, up to 6 seats, computer players. The deal rotates and the dealer picks the game each hand (or the table fixes one): Texas Hold'em (blinds), five-card draw (antes, one draw of up to three), or draw where you need a pair of jacks or better to open (if nobody opens, the pot carries and everyone antes again). Money is a table setting: **Vegas** uses the shared chips and the house takes 5% of the pot, capped at the big blind, only when a flop is dealt or the draw is played (no flop, no drop), shown in the house line; **Home game, chips or cash** uses its own stacks (everyone buys in for 50 big blinds, blinds 1/2, 5/10 or 25/50), no rake, no house, nothing for any player to gain. Computers play from simulated odds and never see anyone's cards. Tests: `node tests/poker_engine_test.js` (hands, side pots, rake, chips conserved over 900 computer-only hands) and `python3 tests/poker_test.py`
- Roulette (`packs/vegas/roulette.js`, `roulette-table.js`): European (one zero) or American (0 and 00) wheel, a table setting. Bet on single numbers (35 to 1), red/black, odd/even, 1-18/19-36 (1 to 1), dozens and columns (2 to 1) with the shared chips; zero takes the outside bets. The wheel is a strip of numbers that rolls to a stop on the tablet and on each phone. Edge is 2.70% European, 5.26% American, shown in the house line. Splits, streets and corners are not in. Test: `python3 tests/roulette_test.py`

- Go Fish and Old Maid (`packs/roadtrip/cardkids.js`): 2 to 4 players, each on their own phone, computers fill empty seats (one child can play alone). Test: `python3 tests/cardkids_test.py`

- War (`packs/roadtrip/war.js`): two players flip, ties go to war; a computer fills the second seat. Test: `python3 tests/war_test.py`
- Crazy Eights (`packs/roadtrip/crazy8.js`): 2 to 5 players, computers fill chairs. Match the top card's suit or number; an 8 is wild and you name the suit; stuck players draw until something fits (pass if the pile is gone). First out scores the cards left in others' hands (8 = 50, K/Q/J/10 = 10, A = 1); first to 50, 100 or 200. Test: `python3 tests/crazy8_test.py`
- Checkers (`packs/roadtrip/checkers.js`): American checkers for two people or one against the computer (easy, medium or hard; you can play Red or White). Jumping is required, multi-jumps continue, kings move both ways. On a phone: tap a piece, then tap where it lands (tap each landing square of a multi-jump); the board flips so your pieces are at the bottom. 40 moves without a capture or a man moving is a draw. Test: `python3 tests/checkers_test.py`
- Farkle (`packs/roadtrip/farkle.js`): 2 to 6 players, computers fill chairs. Roll six dice, keep what scores (1 = 100, 5 = 50, three of a kind = 100 x the number, three 1s = 1000, four/five/six of a kind 1000/2000/3000, straight or three pairs 1500), roll the rest or bank; roll nothing that scores and you Farkle and lose the turn's points; all six scoring means roll all six again. First to 5000 or 10000 (everyone else gets one last turn); optional 500 to get on the board. Dice are rolled with the same secure random as the cards. Test: `python3 tests/farkle_test.py`

## Adding a game
In an existing pack: add `GAME.js` and `GAME-table.js`, then list both files and the game in `packs.js`.
A new pack: make `packs/NAME/` with a `pack.js` that sets `Packs.api.NAME` (copy the hooks in `packs/vegas/pack.js`) and add it to `packs.js`.
A game's `table` object: `newGame, view, command, main, skip, leave, options, tableHtml, status, phoneHtml, autoLabel, next` (autoLabel null for no auto play), and optionally `tap, answered, privateView` (secrets sent to one phone only), `bot, botsAlways, botDelay` (computer players), `drawn` (after a screen is drawn: sounds and animation).

Uses the same Firebase project and database rules as the melee project; rooms here are prefixed `GT_`.

## Status
- Both games: start with $1,000, shared between games at a table; table minimum $5 to $25, maximum $500 per bet; buy back in when below the minimum; the tablet shows what the house has won at each game and in total; optional automatic deal or roll.
- Blackjack: 4 seats, hit, stand, double, split, 3:2 or 6:5, soft 17 switch.
- Craps: 8 seats, phone screen drawn as one end of a table (or plain buttons), pass, don't pass, come, don't come, 3-4-5x odds (lay up to 6x), place 4/5/6/8/9/10, field (2 pays double, 12 triple). Place bets and come odds are off on the come-out. Winnings round down to whole dollars. The shooter rolls from their phone.

Not yet: hardways and proposition bets, buy/lay bets, insurance, surrender. Then dominoes 42.
