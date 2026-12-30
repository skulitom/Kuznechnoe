# Handover · 26 December 2026

For whoever continues the work on **Tuesday Again** (Снова вторник), the story mode, without having seen the
conversations it came from. It says what exists, where the code is, what is broken, and which pieces can be worked on
at the same time.

**Story work** starts with the [Tuesday Again script](story.md) (spoilers, including solutions).
It supersedes the original separate story handover. This technical snapshot predates several chapters.
Use the script and linked tests for the current sequence. Keep spoilers in the script so players can browse the README.

Read [AGENTS.md](../AGENTS.md) first, then [Finding the code for a change](development.md).

## Current entry points · 28 December

Read the [level design notes](level-design.md) before changing a route. Keep the town and flat
faithful to their sources. New ways of getting somewhere belong to what the walker can do.

- Start at the game menu with a new story. [The first outing](../tools/test_first_outing.py)
  checks the flat over three mornings. With `--friends` one person stays home.
- [Print a page at home](../tools/test_home_print.py) before signing a delivery. Keep the
  [Notepad printout](../src/homePrint.js) local to that player. It never starts an objective.
  [Walk the first outing](../tools/test_first_walk.mjs) with `npm test -- first_walk mail_notice bin_lids`
  for all four places, both doors and the approaches to the shop. The [doorstep test](../tools/test_doorstep.py)
  walks from a new game to the old TV and back to the study by keyboard and mouse, without walk links.
  Add `--recycling` to take the [original carton](../tools/test_home_carton.py) along. Use
  `test_home_carton.py --friends` for two independent pickups. Both can come back to an idle printer.
- [Bake the pie](../tools/test_berry_pie.py) checks a trip out for flour and berries. Use
  `--hand` for the stove instead of Inspect or `--friends` to pass a piece to another
  player who can share it with Grandma. Neither opens a story thread.
- [The five-morning journey](../tools/test_tuesday_journey.py) starts from an empty save.
  It uses walk links for long approaches and plays the discoveries, inventory and sleep in the game.
  [Freight first](../tools/test_freight_first.py) reverses the branch order on a second fresh save.
  [Two personal choices](../tools/test_crew_room_proof.py) uses `--friends` to check both players.
- Test walk interactions with the mouse captured. Use `walkDialog` for a panel opened from the
  world so the player can use its buttons and look around again after closing it.
- The story clock runs during play. The [story device](../src/dialMenu.js) controls which changes
  are available. Explore retains manual control.

## Technical snapshot · 26 December

The remaining sections describe that build. Check the current script and code before taking an
item from the old work list.

| Built | In short |
| --- | --- |
| The town remembers | Whatever is moved, thrown, built or lit stays so over visits and seasons. Sleeping in the flat or **Put everything back** in the menu brings the morning back everywhere. Friends are asked first. |
| Solid things | Everything that lies about is solid. It can be piled up, stood on and jumped on. |
| Parts in things | A part put into a thing makes one tool out of the two, held and carried as one item. The part can be taken out again. |
| Two games | **Explore** is the town with everything at hand. **Tuesday Again** is the story. Each has its own saved town, bag, map, season and hour. |
| The map in the story | There is none to begin with. Once there is one, it shows only where somebody has walked. The story has no view from above, no search, no **Walk here** and no route line. Explore keeps them all. |
| Messages without words | Sentences over the walk became pictures, sounds and gestures. Text is left for connection problems, page errors and the first lessons in the controls. |

## Code of the story

| What | Where | Focused checks |
| --- | --- | --- |
| Which game is on, and the names under which each keeps its things | [gameMode.js](../src/gameMode.js): `story()`, `ownKey()`. [viewModes.js](../src/viewModes.js) | `npm test -- games view_modes`, `test_games.py` |
| What the page leaves out in the story | `onFoot()` and `canMap()` in [main.js](../src/main.js) | `npm test -- games`, `test_games.py` |
| The saved town | `townBook()` in [resume.js](../src/resume.js) | `npm test -- saved_town`, `test_saved_town.py` |
| The new morning, and asking friends for it | [dawn.js](../src/dawn.js), [dawnNote.js](../src/dawnNote.js), [eyelids.js](../src/eyelids.js), `nightPasses()` and `inOwnBed()` in [main.js](../src/main.js) | `npm test -- dawn eyelids saved_town`, `test_saved_town.py` |
| Sizes of things, for piles | [thingSizes.js](../src/thingSizes.js), written by `node tools/measure_things.mjs` | `npm test -- solid`, `test_solid.py` |
| What fits into what, and what it becomes | [fitPlan.js](../src/fitPlan.js). Parts are in [partPlan.js](../src/partPlan.js), where they lie in [partField.js](../src/partField.js) | `npm test -- fitting parts`, `test_fitting.py` |
| The map of the story | [mapperPlay.js](../src/mapperPlay.js), [trodden.js](../src/trodden.js) (where one has been), [walkedFog.js](../src/walkedFog.js) (the dark), [mapperScreen.js](../src/mapperScreen.js), [mapperModel.js](../src/mapperModel.js) | `npm test -- mapper rejoin`, `test_mapper.py` |
| Season, weather and hour | [conditions.js](../src/conditions.js), `showConditions` and `el('menu').onclick` in [main.js](../src/main.js), `sky` messages in [walkParty.js](../src/walkParty.js) | `npm test -- conditions together` |

### Adding a thing that can be carried

It has to be known in several places, and forgetting one shows late. Search for `mapperId` to see each of them for a
thing that exists once:

1. a plan file with its id and place
2. [foodPlan.js](../src/foodPlan.js): its name in both languages, whether there is only one, whether it has a wrapper
3. [foodModel.js](../src/foodModel.js) in the hand, [lostPlan.js](../src/lostPlan.js) and [lostModel.js](../src/lostModel.js) on the ground
4. [items.js](../src/items.js): its picture and one line of text
5. [pocket.js](../src/pocket.js): what is remembered of it after a new morning
6. [phone.js](../src/phone.js): its button in the bag
7. `node tools/measure_things.mjs`, so that it can lie in a pile

Numbers sent to friends come from the order of lists such as `fitIds`. Add new entries at the end.

Whatever the inventory shows can be thrown away. [test_throw_everything.mjs](../tools/test_throw_everything.mjs) goes
through all of it, so a new thing fails there until it can be thrown, saved and picked up again. Something the story
needs has to come back at dawn, in `nextDay` of [pocket.js](../src/pocket.js), and what it has led to must not depend on
still having it. Clothes and gear are in [apparel.js](../src/apparel.js). `ownPaper` says a sheet was earned and
`hasPaper` that it is not lying somewhere in a ball. The cassette player keeps its own place, so its throw is in
[tapePlay.js](../src/tapePlay.js).

## Rules the owner has settled

- **Show, don't tell.** No text boxes, toasts or "are you sure?" over the walk. Use light, sound, faces, icons, or a slow
  action that any key interrupts. Short prompts on **E** and words in menus are fine.
- **The view stays clear.** One line of help at the edge, the rest in the menu.
- **Several ways through everything,** one of them possible alone. Check what has become true, never how it was done.
- **Short, foldable hints** in the upper right follow discoveries. Keep story places off the map. The phone knows only what the player has found out.
- **No jumping to a friend.** Finding each other is part of the game. Plan every pastime for friends from the start.
- **Russian first.** The plain address is Russian and English is `?lang=en`. Every text needs both.
- **Sounds** are quiet, soft and real, never cartoonish. **Hands** are simple cartoon mittens with correct joints.
  **People** are simple and easy to recognise.
- **Climbing** on rock and walls only by feet and by pulling up on ledges. Hands climb ladders, trees, ropes and the
  floodlight towers.
- No real photographs shown to players, no notes about sources in the game, no government symbols.

## Known faults

**Changing the hour soon after arriving stops the picture for half a minute or more.** Measured on the published page on
26 December in a fresh browser profile, at `#walk=61.12220847,29.88232697,206.7,4,72` in Explore, going from day to
night, back and to night again:

| Hour changed | Longest stop |
| --- | --- |
| About 3 s after the walk could begin | 27 s, 29 s and 56 s in three runs, once each run |
| After standing still for 25 s | 0.3 s in both runs |

So it seems to need programs for the graphics card that are still being made. [programQueue.js](../src/programQueue.js)
makes the first picture's programs first and the rest during the visit, and leaves a thing out until its programs are
ready. Something about a change of hour appears to get round that. This is not proven. With the graphics card nearly
full, the page also crashed at that moment, in both games.

**Ending a walk under load.** On 27 December [the handover tests](../tools/test_handover.mjs) reproduced guests
missing an explicit end when the direct channel stalled, the active relay went silent or just the group subscription
stopped working. The host now prepares a private goodbye for each guest as they join and sends it over the available
relays when ending the walk. Refreshing or passing the lead still lets the walk continue. A complete loss of all
connections can still leave friends waiting.

**Reloading and fireworks under load.** During a long reload a guest can take over. The
`--refresh` check in [test_together.py](../tools/test_together.py) checks that one host remains, the original
invite is unchanged and the other player hears the end. The `--fireworks` check waits for the player to
face each rocket and see the pickup prompt. It uses `]` to cycle through the rockets in one pocket.

**Three new sounds have not been judged by ear:** the phone buzzing, the quiet "ouch" and the hiss on the television.
Only the owner can do that.

## What can be worked on at the same time

Each row is a session of its own, in its own worktree. Below the table is which of them must not run together.

| | Piece | Mostly touches | Done when |
| --- | --- | --- | --- |
| A | **Story work.** See the [script and open threads](story.md) | See the sources beside each scene | Check the scene solo, together and across dawn |
| B | **The stop when the hour changes soon after arriving** | `programQueue.js`, `warmUp.js`, `atmosphere.js`, `roomLamps.js`, `world.js` | In a fresh profile, a change of hour 3 s after arriving stops the picture for no more than about half a second at three places. The town looks the same by day and by night, frames are not slower, and a check would catch it coming back |
| C | **The end of a walk always reaches friends,** and the two checks that depend on the load | `walkParty.js`, `walkPeer.js`, `tools/test_together.py`, `tools/test_rejoin.mjs` | The cause is shown by a failing Node test first, then fixed. `--refresh` and `--fireworks` pass five times in a row on a busy computer |
| D | **Things worth piling up:** crates, boards and tyres, and pulling oneself up onto a high pile. The owner has put this off until after A, so ask first | `thingSizes.js`, `lostPlan.js`, `foodModel.js`, `walk.js` | New Node cases, and `test_solid.py` with a friend |
| E | **The 14 rows marked *built* in [More fun together](together.md)** | Tests, and small repairs where something fails | Each is checked between real browsers and on the published page, then marked *done* with its proof |
| F | **The seven open rows under Nature in the [checklist](checklist.md#nature)** | Trees, forest floor, granite, meadows, dragonflies. One session for each row at most | The rule at the top of the checklist |
| G | **Speed patches left in `unfinished/`** on the branch `origin/claude/inspiring-goodall-318d1q`: fewer-draws, paving-in-the-worker, formats, index-access. The README there explains each. `both-servers` needs the owner's decision | `world.js`, `model.js`, the build | Measured against `main` on a quiet computer, and dropped if it gains nothing |

- **A and D** both add things to carry, so do them one after the other. **B and G** both change how the town is drawn,
  so do not run them together. F changes how nature looks, so keep it apart from B and G. C and E go with anything, but
  both use `test_together.py`, so do C first.
- Almost everything passes through `main.js`. Keep changes there small, put new behaviour in a module of its own, and
  merge often.

## Working beside other sessions

- **A worktree for each session,** from the newest `main`: `git worktree add .claude/worktrees/<name> -b claude/<name> origin/main`.
  Never use a bare `git stash`, because all worktrees share it.
- **`main` moves every few minutes** on a busy day, and a push is refused when it has. Merge, build, run the affected
  checks and push in one go, and repeat if it was refused. Never force it.
- **The graphics card is the limit.** Each open game takes about 2.5 GB of its memory. When it is full, pages crash with
  "Target crashed", the published version too. Look at `nvidia-smi` first, run no more than about three browser tests at
  once on the whole computer, and repeat a failure alone before looking for a bug.
- **Pushing to `main` publishes** the page through GitHub Pages within a few minutes. Look at the published page afterwards.

## Browser checks

They need Python with Playwright and a build made with `npm run build`. The address `https://example.test/Kuznechnoe/`
stands for the local `dist/` and is what the story's own checks use when none is given. `test_together.py` has to be told.

```sh
npm run build
python tools/test_mapper.py            # also test_games, test_saved_town, test_solid, test_fitting
python tools/test_mapper.py --alone    # or --friends, one half only
python tools/test_together.py https://example.test/Kuznechnoe/ --refresh
python tools/test_site.py --smoke
```

- `BUSY=4` in the environment makes `test_site.py` wait four times as long. Use it beside other sessions.
- On Windows also set `PYTHONIOENCODING=utf-8`, or Russian text stops the script.
- `render_game_to_text()` in the page returns the state of the game as JSON. The checks and quick probes read it.
- A script of your own must call `ignore_real_mouse(page)` before `page.goto`, see [AGENTS.md](../AGENTS.md).
- The hidden desktop of Anode could not sign in to Windows lately (reason 2055). Then run headless, and do not keep trying.

## Last checked

On `d44d7ce`, 26 December 2026, headless on Windows:

- All Node suites: 2,634 pass and one fails, for the reason below.
- `test_mapper.py`, `test_games.py`, `test_fitting.py`, `test_solid.py` and `test_saved_town.py` pass, alone and with
  friends. So does `test_together.py --refresh`.
- `test_site.py --smoke` and `test_together.py --music` passed about 105 commits earlier. The other parts of
  `test_together.py` and the full `test_site.py` were last run before that.
- `test_meeting.mjs` has one case that needs `node_modules` in the same folder ("PeerJS still has the parts this stands
  on"). It fails in a worktree without `npm ci` and says nothing about the code.
