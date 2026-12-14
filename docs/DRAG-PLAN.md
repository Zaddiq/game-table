# Drag racing game plan (Racing pack, `packs/racing/drag.js`)

Started Dec 14 after the user asked: "a drag racing game. The player builds the car and the race is animated. The shortest time for the 1/4 mile wins. Realistic choices from the 20th century, like a Lotus body with a Ford Boss 302 engine."

Decisions
- Original/generic part names in the public code (like Hidden Army and Fiefdom). Real names (Lotus, Boss 302...) go in the private names editor `theme.html`, kept in the user's own browser. Specs are modelled on real period cars and engines but are approximate.
- Parts are limited by a chosen year (a part can't be used before it existed), and an optional budget keeps builds from all being the biggest everything.
- Physics is a time-step simulation: torque curve, gearing, shift points, converter or clutch launch, tyre grip with weight transfer, wheelspin penalty, aero drag. Calibrated so stock builds land near real magazine times.

Steps (resume at the first unticked one)
- [x] 1. Parts catalogue + simulation + computer builder. Test: `node tests/drag_engine_test.js`
- [x] 2. Garage screen on the phone (pick parts, see weight/power/price and a quick estimate), Racing pack registered in `packs.js`. Test: `python3 tests/drag_test.py`
- [x] 3. The race: Christmas-tree lights, animated two-lane strip on the table and phone, time slip (60 ft, 330 ft, 1/8, 1/4, mph). Best of 1 or 3 passes.
- [x] 4. Computer opponent (builds within the budget, three strengths) and 2 to 4 players with a bracket.
- [x] 5. Private names for bodies, engines, trains (Module editor `theme.html`), README entry.
- [ ] 6. Later ideas: engine blow-ups when over-tuned (nitro, blower), launch-timing mini game, track and weather conditions, save a favourite build.

Season mode (asked Dec 14): start with a set amount of money, win cash, spend it on upgrades, sell spare parts, keep the car and try again after a loss. Races stay competitive: the computer's car is built to a price near the player's own car.
- [x] 7a. Career engine in `drag.js` (`G.careerNew`, `buy`, `sell` at 60%, `equip`, `opponent`, `settle`, `oddJobs`, `seasonOver`, `score`). 10 races, $100 entry, prize 400+60 per week, $2,500 start plus a starter car. Test: `node tests/drag_career_test.js`
- [x] 7b. Season screens: Mode option (Single race / Season), career saved on the host under the player's name, shop (buy/sell/fit) on the phone, a race against a ladder opponent, "Try again" after a loss (costs the entry fee), season-end summary.
- [x] 7c. Several people in one season (each races their own ladder; standings on the table), and Match race mode: season cars head to head with an optional stake ($100/$250/$500, never more than the loser has). Tests: `python3 tests/dragseason_test.py`.
- [ ] 7d (ideas). Head-to-head between people during a season week with prizes, a longer ladder with named rivals, selling the whole car, season trophies.
- [x] 8. Hands-on tuning (Dec 14): per-gear shift points and gear ratios (`G.setShift`, `G.setGear`, `G.shiftDrops`), no auto-tune or live estimate for players, test passes. Computer cars are still tuned by the search. Idea left: track conditions that move the best settings a little (temperature, surface).
