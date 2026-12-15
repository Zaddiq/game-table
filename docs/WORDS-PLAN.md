# Tile Words (word game): plan and resume file

Asked Dec 15: a crossword-style tile game with the familiar board layout, but different colours and the tile value printed in a different corner. Public name is generic ("Tile Words"); never call it by the brand name.

Design decisions
- Same 15x15 premium-square layout (3W 8, 2W 17 incl. centre, 3L 12, 2L 24), but own colours; premium squares carry text labels too. Tile value in the top-left corner of each tile (the familiar game uses bottom-right).
- Standard English tile counts and values (100 tiles, 2 blanks), 50-point bonus for using all 7 tiles.
- Word list: `packs/words/words.txt`, built from the spelling dictionary on the build machine (SCOWL, permissive licence in `packs/words/words-license.txt`). About 111,000 words, lowercase. It lacks some tournament words (za, qat, ok). It can be replaced by any list with one lowercase word per line.
- Words are checked by the host. Option "Check words: on / off (free play)".
- No legal advice: changing colours and the number corner does not by itself decide any legal question. The name and the look of the box matter most; the layout is the part kept deliberately.

Steps
- [x] 1. Engine (`packs/words/engine.js`): board, bag, move check, scoring. Test: `node tests/words_engine_test.js`.
- [x] 2. Game module (`packs/words/tiles.js`, pack registered as "Word games"): private racks, tap a tile then a square, blank letters, play / pass / swap, scores, end of game (going out, or two passes each). Tests: `node tests/words_game_test.js`, `python3 tests/words_test.py`.
- [x] 3. Computer player (`packs/words/bot.js`: all legal plays via anchors and cross-checks, about 50 ms on a busy board). Levels: Easy picks only short plays (3 tiles or fewer, words of 4 letters or fewer) at random; Normal picks from its top 6 plays of 5 tiles or fewer and challenges bad words; Strong plays the best scoring move (keeps blanks), swaps when nothing scores 6, and challenges. Tests: `node tests/words_bot_test.js`, `python3 tests/words_cpu_test.py`.
- [ ] 4. Colours, how to play, README entry, tests on phone-sized screens.

Word list swap: the user will supply ENABLE (public domain). Convert to lowercase, one word per line, and replace `packs/words/words.txt`; keep a licence note only if the list needs one.

- [x] 2b. Challenge rule (default): plays are not checked; the next player can challenge. Replacement tiles are drawn only when the challenge window closes. Only the next player may challenge. Computer players (step 3) must always play words from the list.
