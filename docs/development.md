# Finding the code for a change

[Run locally](../README.md#run-locally) covers setup and [choosing a check](../README.md#choose-a-check) covers the test runner.
Run the examples below from the repository root.

## Where to start

[main.js](../src/main.js) connects the page, input and game state.
In [world.js](../src/world.js), `createWorld` sets up the renderer, takes terrain and water from
[landscape.js](../src/landscape.js) and calls `town` in [model.js](../src/model.js) to build the settlement.
Start with the feature module when changing a single rule.

| Change | Follow the code | Focused checks |
| --- | --- | --- |
| Map search and labels | [mapLayout.js](../src/mapLayout.js) indexes streets and places and fits labels around controls. [mapText.js](../src/mapText.js) places house numbers. | `npm test -- map` |
| Place photos or captions | [places.js](../src/places.js) lists photos in order. [gallery.js](../src/gallery.js) chooses the caption and handles paging. | `npm test -- gallery language` |
| A shared view | [walkLink.js](../src/walkLink.js) reads and writes the view. [conditions.js](../src/conditions.js) handles weather and time. [gameMode.js](../src/gameMode.js) chooses the game and save keys. | `npm test -- walk_link games saved_town` |
| Mouse capture, swipes or field of view | [mouseLook.js](../src/mouseLook.js) filters movement and sets the walking lens. | `npm test -- mouse_look` |
| Inventory slots and phone progress | [pocket.js](../src/pocket.js) saves progress and slot assignments. [items.js](../src/items.js) lists what the player carries. | `npm test -- pocket items` |
| Movement and collisions | Start at `walker` in [walk.js](../src/walk.js), then follow the relevant building plan. | `npm test -- flat stairs rooms` for the flat |
| Cats on a walk | [cats.js](../src/cats.js) handles encounters and [catPaths.js](../src/catPaths.js) defines routes. | `npm test -- cat_walk` |
| Snowballs and tracks | [snowPlay.js](../src/snowPlay.js) handles picking up, throwing and leaving marks in the snow. | `npm test -- snow` |
| Weather, light and ambient sound | [conditions.js](../src/conditions.js) reads preferences, [atmosphere.js](../src/atmosphere.js) sets light and [ambience.js](../src/ambience.js) mixes sound. | `npm test -- conditions` |
| Which action **E** selects | `offer` in [main.js](../src/main.js) passes candidates to [offers.js](../src/offers.js). Check both the prompt in `syncDoor` and the action in `interact`. | `npm test -- heavy` plus the feature suite |
| Plot boundaries | [allotmentPlan.js](../src/allotmentPlan.js) turns shared fence shapes into obstacles. Each street plan decides which fences block movement. | `npm test -- almaz garden_streets shkolnaya tsentralnaya_homes` |
| Wildlife reacting to walkers | [walkerPace.js](../src/walkerPace.js) estimates speed. Each group keeps its own history and decides how to react. | `npm test -- animals birds dragonflies insects snakes` |
| Quarry blasts | [quarry.js](../src/quarry.js) schedules the event and calculates the tremor. [quarryAudio.js](../src/quarryAudio.js) generates the sound. | `npm test -- quarry` |
| A walk with friends | [together.js](../src/together.js) connects the page to [walkParty.js](../src/walkParty.js) for messages and [walkPeer.js](../src/walkPeer.js) for connections. See [Together](together.md). | `npm test -- together rejoin friends_page` |

## Trace a window from its plan to the screen

1. [flatPlan.js](../src/flatPlan.js) places the hinges. [windowSash.js](../src/windowSash.js) computes opening angles and clearance.
2. [stairPlan.js](../src/stairPlan.js) uses the clearance to check movement. [casements.js](../src/casements.js) handles looking at a window and opening it.
3. [flatWindows.js](../src/flatWindows.js) draws the moving parts. If a sash changes shape, check both the visible window and the space a walker can cross.

Find the callers, then run just the window cases in the flat suite.

```sh
rg -l 'windowSash\.js|casements\.js' src tools
npm test -- flat "--test-name-pattern=window|sash"
```

After moving modules, run `npm test -- start`. It checks static relative JavaScript imports and re-exports,
including missing files and circular dependencies. If two features need the same calculation, put it in a
module both can import, as with the window geometry above.

## Check a shared location

Try [the second-floor flat](http://127.0.0.1:5177/?lang=en#walk=61.12212793,29.88260168,211.8,12,73,25).
The first three fields are latitude, longitude and heading. Optional fields add camera tilt, vertical field
of view and floor, in that order. Angles are in degrees. In the stairwell the last field is the step index
plus one, so `25` restores step `24`. At Solnishko, `2` selects the upper floor. Copy a link and reopen it
to check that the view and floor survive. [test_walk_link.mjs](../tools/test_walk_link.mjs) covers both buildings.

## Reuse the test helpers

- [townData.mjs](../tools/townData.mjs) provides a fresh corrected map with `readTown()` and an independent height grid with `readHeights()`. Use [land.mjs](../tools/land.mjs) for graded terrain and climbing surfaces.
- For page imports in Node, use `installPageImports()` from [pageParts.mjs](../tools/pageParts.mjs) before importing a module that loads CSS. [test_group_page.mjs](../tools/test_group_page.mjs) shows how to use `installWalkPage()` for a shared walk with a simulated network.
- For canvas drawing in Node, call `installCanvas()` from [pageParts.mjs](../tools/pageParts.mjs). Importing the helper alone leaves browser globals untouched.
- For timer-driven cases, use `const { test } = ownTime()` from [ownTime.mjs](../tools/ownTime.mjs). See [test_saved_town.mjs](../tools/test_saved_town.mjs) for an example.
- For browser tests follow [the pointer safeguards](../AGENTS.md#browser-tests-must-leave-the-users-mouse-and-keyboard-alone), including `ignore_real_mouse(page)` before navigation.
