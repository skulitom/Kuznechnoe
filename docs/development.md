# Finding the code for a change

[Run locally](../README.md#run-locally) covers setup and [choosing a check](../README.md#choose-a-check) covers the test runner.
Run the examples below from the repository root.

For player-facing changes, the [visual UI audit](visual-ui-audit.md) maps screens to source files and identifies where illustrations or motion could simplify interactions.

## Where to start

[main.js](../src/main.js) connects the page, input and game state.
In [world.js](../src/world.js), `createWorld` connects the renderer to terrain and water from
[landscape.js](../src/landscape.js) and calls `town` in [model.js](../src/model.js) to build the settlement.
Start with the feature module when changing a single rule.

| Change | Follow the code | Focused checks |
| --- | --- | --- |
| Actions in reach | [offers.js](../src/offers.js) chooses a target. [walkChoices.js](../src/walkChoices.js) handles a tap or hold. Give each choice a stable intent and subject, validate it on use and keep alternatives on the same target. [homeActions.js](../src/homeActions.js) covers the stove, sink and kettle. | `npm test -- offers stack_input flask cooking` and [kitchen walk](../tools/test_context_home.py) |
| Map search and labels | [mapLayout.js](../src/mapLayout.js) indexes streets and places and fits labels around controls. [mapText.js](../src/mapText.js) places house numbers. | `npm test -- map` |
| Place photos or captions | [places.js](../src/places.js) lists photos in order. [gallery.js](../src/gallery.js) chooses the caption and handles paging. | `npm test -- gallery language` |
| World loading | [worldAssets.js](../src/worldAssets.js) groups requests by when the game needs their contents. [pictures.js](../src/pictures.js) budgets decoding and uploads. | `npm test -- world_assets loading` |
| Terrain and shorelines | [Follow a tile](#trace-a-terrain-tile) from the height survey to the screen. [lakeGeometry.js](../src/lakeGeometry.js) builds water surfaces and [lakeSurface.js](../src/lakeSurface.js) updates reflections. | `npm test -- terrain lake_surface shader_names` |
| Forest and roadside plants | [forestPlacement.js](../src/forestPlacement.js) places trees and shrubs. [forestScene.js](../src/forestScene.js) draws them. [verges.js](../src/verges.js) continues the seed from [roadsideGrass.js](../src/roadsideGrass.js). | `npm test -- climb_trees bird_cherry` |
| Building outlines, poles and lamps | [genericBuildings.js](../src/genericBuildings.js) builds houses without a dedicated model. [streetProps.js](../src/streetProps.js) places fittings, lights and collision posts together. | `npm test -- town_batch street_props station_roads` |
| Road layout and finishes | [mappedRoads.js](../src/mappedRoads.js) routes mapped links to street builders. [townPaving.js](../src/townPaving.js) lays the strips. [pavementMaterials.js](../src/pavementMaterials.js) sets their appearance. | `npm test -- town_paving joins south_road` |
| Rendering and picking | [worldRenderer.js](../src/worldRenderer.js) sets canvas resolution and updates shadows. [worldCamera.js](../src/worldCamera.js) positions the lens, projects labels and finds the ground under the pointer. | `npm test -- world_camera shadow_programs` |
| Animals and insects | [habitats.js](../src/habitats.js) checks suitable ground and trees. [wildlifeScene.js](../src/wildlifeScene.js) creates the groups and updates their views. | `npm test -- habitats wildlife` |
| Story and activity views | [activityViews.js](../src/activityViews.js) draws the picker, folding room, posters and carried objects. | `npm test -- fold_room picker_model posters heavy` |
| Asset packaging | [sceneAssets.js](../src/sceneAssets.js) lists the textures and their published formats. [pagesAssets.mjs](../tools/pagesAssets.mjs) packs pictures and [packedData.mjs](../tools/packedData.mjs) packs geography. | `npm test -- downloads` and `npm run build` |
| Frame timing and the background host | [gameLoop.js](../src/gameLoop.js) advances the simulation and requests paints. [frameBudget.js](../src/frameBudget.js) handles covered views. | `npm test -- game_loop dialog_frames friends_page` |
| Gameplay updates | [simulation.js](../src/simulation.js) runs the systems in order. [splash.js](../src/splash.js) follows swimmers. | `npm test -- simulation dive wildlife` |
| Camera motion and redraws | [cameraMotion.js](../src/cameraMotion.js) moves the aerial camera and follows the route. [drawTiming.js](../src/drawTiming.js) decides when animation and labels are due. | `npm test -- camera_motion draw_timing` |
| The beach route | [journey.js](../src/journey.js) finds stops and camera positions. [routePlayer.js](../src/routePlayer.js) handles playback and the elevation profile. | `npm test -- route` |
| A shared view | [walkLink.js](../src/walkLink.js) reads and writes the view. [conditions.js](../src/conditions.js) handles weather and time. [gameMode.js](../src/gameMode.js) chooses the game and save keys. | `npm test -- walk_link games saved_town` |
| Changing views | [viewModes.js](../src/viewModes.js) decides which views are available and where to put the camera. [viewState.js](../src/viewState.js) tracks map selection and the return to Walk. | `npm test -- view_modes view_state map back` |
| Starting or restoring a walk | [walkView.js](../src/walkView.js) resolves the floor, heading and lens. [resume.js](../src/resume.js) saves the position for reload. | `npm test -- walk_view walk_link saved_town` |
| Keyboard and controller | [walkKeyboard.js](../src/walkKeyboard.js) handles physical keys and keyboard capture. [walkKeys.js](../src/walkKeys.js) keeps short taps until the next frame. [gamepad.js](../src/gamepad.js) reads the active controller. | `npm test -- walk_keyboard feel` |
| Taps, drags and pinches | [viewGestures.js](../src/viewGestures.js) tracks each pointer. [touch.js](../src/touch.js) converts movement into turns and steps. [touchWalk.js](../src/touchWalk.js) handles the stick and action buttons. | `npm test -- view_gestures touch touch_walk` |
| Mouse capture and field of view | [mouseLook.js](../src/mouseLook.js) filters movement and sets the walking lens. | `npm test -- mouse_look` |
| Inventory slots and phone progress | [pocket.js](../src/pocket.js) saves progress and slot assignments. [items.js](../src/items.js) lists what the player carries. | `npm test -- pocket items` |
| Movement and collisions | [walkFrame.js](../src/walkFrame.js) advances doors and resolves steering before `walker` in [walk.js](../src/walk.js) checks collisions. | `npm test -- walk_frame steps` plus the building suite |
| Cats on a walk | [cats.js](../src/cats.js) handles encounters and [catPaths.js](../src/catPaths.js) defines routes. | `npm test -- cat_walk` |
| Snowballs and tracks | [snowPlay.js](../src/snowPlay.js) handles picking up, throwing and leaving marks in the snow. | `npm test -- snow` |
| Weather, light and ambient sound | [conditions.js](../src/conditions.js) reads preferences, [atmosphere.js](../src/atmosphere.js) sets light and [ambience.js](../src/ambience.js) mixes sound. | `npm test -- conditions` |
| Which action **E** selects | `offer` in [main.js](../src/main.js) passes candidates to [offers.js](../src/offers.js). Check both the prompt in `syncDoor` and the action in `interact`. | `npm test -- heavy` plus the feature suite |
| Plot boundaries | [allotmentPlan.js](../src/allotmentPlan.js) turns shared fence shapes into obstacles. Each street plan decides which fences block movement. | `npm test -- almaz garden_streets shkolnaya tsentralnaya_homes` |
| Wildlife reacting to walkers | [walkerPace.js](../src/walkerPace.js) estimates speed. [wildlife.js](../src/wildlife.js) runs each group and decides whether to redraw. | `npm test -- wildlife` plus the group suite, such as `birds` |
| Quarry blasts | [quarry.js](../src/quarry.js) schedules the event and calculates the tremor. [quarryAudio.js](../src/quarryAudio.js) generates the sound. | `npm test -- quarry` |
| A walk with friends | [together.js](../src/together.js) connects the page to [walkParty.js](../src/walkParty.js) for messages and [walkPeer.js](../src/walkPeer.js) for connections. See [Together](together.md). | `npm test -- together rejoin friends_page` |
| Invitations | The [title](../src/menuJoin.js) and [Together](../src/togetherEntry.js) use the same [invite preview](../src/inviteField.js). [crewSave.js](../src/crewSave.js) matches a title submission once against its exact ticket. An external link needs confirmation. [partyInvite.js](../src/partyInvite.js) renders the QR locally. | `npm test -- crew_save games group_page` |
| Tuesday Again lobby | [crewLobby.js](../src/crewLobby.js) opens before the town loads. [lobbySeats.js](../src/lobbySeats.js) shares names, progress and readiness with the lobby or a host waiting in an existing save. [crewStart.js](../src/crewStart.js) counts votes once each player has loaded. The host assigns each [wave](../src/lobbyWave.js) to its sender. | `npm test -- party crew_start games back saved_town` |

## Trace an action on a walk

1. Find the target in `providers` in [main.js](../src/main.js). Offer alternatives for that same target with [choices](../src/offers.js). The first entry sets the aim priority and the short press. Put an explicitly held item first when it fits. Check stock, loans and reservations without changing the bag.
2. Give each option an `intent` and a stable `subject`. Reuse the same label and picture in `actionLabel` and the [hold menu](../src/walkChoices.js). On selection, `interact` asks the provider again. A different target, departed friend or missing supply should cancel the action.
3. If the action needs the tool in hand, borrow it with `putInHand` and return it with `releasePocketItem`. [handHistory](../src/items.js) keeps both Q selections. For a direct transfer, spend only the chosen portion and leave the hand alone.
4. Match the visible prompt to an existing help topic in [controlActivity](../src/controls.js) when useful. Opening Controls reads the displayed action without searching for a new target. Check a long label on a narrow phone, including a tap on the edge of **Hold**.

Start with `npm test -- offers stack_input hand_history hints` and the affected feature suites. Follow the [browser safeguards](../AGENTS.md) for an in-game check. For example, run `python tools/test_context_home.py http://127.0.0.1:5177/ --touch` or replace `--touch` with `--pad`.

| Interaction | Browser checks |
| --- | --- |
| Starting together | [Lobby](../tools/test_lobby.py) holds the town downloads and uses a local relay for invite, wave, four-seat and retry checks. Run it again with `--play` to check the clock, wake both players, join late, hide and pass the walk to the next host. |
| Outdoors | [Rope](../tools/test_context_rope.py), [fishing](../tools/test_context_fishing.py), [campfire](../tools/test_context_fire.py), [animals](../tools/test_context_animals.py), [winter](../tools/test_context_winter.py) |
| At home and in town | [Kitchen](../tools/test_context_home.py), [Grandma](../tools/test_context_grandma.py), [grocer](../tools/test_context_grocer.py), [Stepan](../tools/test_context_picker.py), [bins](../tools/test_context_bins.py), [carton](../tools/test_home_carton.py) with `--letter` |
| Equipment and care | [Leaf](../tools/test_context_leaf.py), [footwear and workbenches](../tools/test_field_kit.py) with `--context`, [cassette player](../tools/test_fitting.py) with `--alone` |
| Two players | [Recorder](../tools/test_crew_survey_step.py) and [cassette player](../tools/test_fitting.py) with `--friends`, [snowman](../tools/test_together.py) with `--snowman`, [rides, a shared sandcastle and basketball](../tools/test_together.py) with `--playground`, [Tuesday toy shopping and a gift](../tools/test_crew_play.py) |

## Trace a world download

Start at `createWorld` in [world.js](../src/world.js). [worldAssets.js](../src/worldAssets.js) starts downloads together and gives materials texture handles immediately. Follow the first piece of code that needs actual pixels or data.

- **Terrain** waits for the town map and both height grids. The statue and tree survey arrive independently. If July ground cover is unavailable, the meadows use closed turf.
- **Town** waits for the source photographs in `paints`. A page doing the painting itself also waits for the other wall photographs. Set texture wrapping, size and colour space before the first upload.
- **Forest** needs the geology map for planting. The shader keeps its RGB channels. [knollPlants.js](../src/knollPlants.js) keeps a granite byte and a quarry bit per sample for the walk.
- **Lighting** finishes required uploads. The two market labels start after the main pictures and stay out of the progress total. Only a visit starting inside the market waits for them before the first view.

Use `npm test -- world_assets` to simulate a delayed or missing file without WebGL. Put changes to request order in the loader. Editing [sceneAssets.js](../src/sceneAssets.js) or the image conversion code invalidates the WebP cache. See [the build cache notes](../README.md#publish-on-github-pages) for what survives between builds.

## Trace a terrain tile

1. [world.js](../src/world.js) asks for the terrain programs before grading. [landscape.js](../src/landscape.js) builds a Lambert draft and a sample mesh per program. Keep each sample’s material and [program kind](../src/warmUp.js) the same as the finished tiles so [both loading paths](../src/programQueue.js) can reuse the request. The bog texture gets its pixels after grading, so keep its handle stable.
2. The game and [land.mjs](../tools/land.mjs) call `walkingTerrain` in [terrainPlan.js](../src/terrainPlan.js). Add grading passes to `gradeTerrain`, which changes the height grid in place. Once waterways have claimed their cells, [trailGround.js](../src/trailGround.js) adds finer woodland treads to the walking surface.
3. [terrainGrid.js](../src/terrainGrid.js) sets the tile order and dimensions. [groundTiles.js](../src/groundTiles.js) builds each mesh, lets [streams.js](../src/streams.js) cut its banks, then measures the finished geometry. [groundCrew.js](../src/groundCrew.js) uses this builder on the page if the worker fails.
4. In [terrainMeshes.js](../src/terrainMeshes.js), `lay` attaches the geometry and `shelter` adds [grove coverage](../src/groveGround.js) after planting. Distant tiles cover their banks with coarse faces. [stretches.js](../src/stretches.js) can shorten or skip a coarse draw. [sameAgain.js](../src/sameAgain.js) skips empty bank draws. Restore the ranges after each pass so picking and reflections see the whole mesh.

[terrainSurface.js](../src/terrainSurface.js) applies [town patches](../src/townGround.js) before seasonal changes and [rock and shore colours](../src/rockAndShore.js) before grass and leaf litter. For a local patch, put literal bounds on `rockP.x` and `rockP.z` in an outer `if` joined with `&&`. Include the full fade. [groundPlaces.js](../src/groundPlaces.js) also accepts `town.x` and `town.y`, where `town.y` is negative world z. This lets unrelated tiles omit the patch.

| Change | Focused check |
| --- | --- |
| Shader assembly, weather and early compilation | `npm test -- shader_names programs` |
| Seams, zoom, banks, grove coverage and hidden strips | `npm test -- terrain stretches` |
| Woodland paths | `npm test -- trail_ground` |
| Full survey, worker transfers and fallback paths | `npm test -- background` |

## Trace a road from the map to the screen

1. Find the link in `data.roads`. In [mappedRoads.js](../src/mappedRoads.js), a street can take over a whole link or pass part of it to the shared rules. Check for a second strip before adding new paving.
2. Follow `strip` in [townPaving.js](../src/townPaving.js). Narrow paths can go into the shared footpath grid. Larger surfaces go into [townBatch.js](../src/townBatch.js), where each town uses its own terrain to smooth the paving. Junctions wait until the last forecourt has been laid.
3. Check the table in `drawRoads` for the texture, brightness and shader switches. [townSurface.js](../src/townSurface.js) handles canvas textures painted locally or by a worker.

To check a specific link, pass `mappedRoads` a single road and record calls to `strip`, as in [test_south_road.mjs](../tools/test_south_road.mjs). This avoids building the entire town. When changing construction order in [model.js](../src/model.js), preserve the order of seeded random draws and the pauses that let loading continue.

## Trace one frame

1. The loop passes `update(dt, time, now)` a step in **seconds** and simulation time in **milliseconds**. A live frame advances at most 100 ms. A hidden host with guests catches up in steps of at most 100 ms, passing each step’s wall-clock timestamp as `now` to friends and music.
2. The page samples input first. In Walk, the walking step moves the player before the simulation places sleds, updates friends and checks the lake. The camera follows the updated state.
3. Every system takes its turn even if an earlier one requested a paint. To add a system, wire it into `simulation` in [main.js](../src/main.js) and call its step in [simulation.js](../src/simulation.js). Check the current view **after** stepping when deciding whether to redraw. A mapper update can close the map in the middle of a tick.
4. The page can defer a paint while a dialog covers the scene. Pending changes survive until the next paint. In browser tests, `window.advanceTime(ms)` runs equal steps and forces one draw, including with reduced motion.

For changes to this sequence, run `npm test -- game_loop walk_frame simulation camera_motion draw_timing`. These checks run without a browser or a 3D scene.

## Trace a trip to the map and back

Start in Walk and press **M** or the controller's **View** button. Both call `views.mapButton()` and then
`switchMode` in [main.js](../src/main.js). In Tuesday, try this before and after getting access to a map.

- Opening the map over a walk keeps the player in place. `leave({ keepWalk: true })` stops movement and cancels gestures while preserving the seat, crouch and lens. Returning to Walk uncovers that player.
- In Explore, choose **New start** and place a pin. The map shortcut leaves the pin pending. **Walk here** confirms it. Back cancels the selection first and a second Back returns to the walk.
- Switching to the aerial view leaves a position for Resume. Reload restores a walk only if it was active or covered by the map. `views.checkpoint(player)` makes that distinction.

When adding an input, handle its release on a view change as well as on the matching key or pointer event.
Try holding the control while opening the map, then releasing it on the map and returning.

## Trace the beach route

Try [the route at 995 metres](http://127.0.0.1:5177/#route=995). It opens paused at ground level.
The player tracks distance and speed. Each update returns a camera position to the page.
When switching to Walk, the page asks the same `trip.pose` function for the ground view at that distance.

- For a bend or a misplaced stop, check the `route` points in [town.json](../public/geo/town.json) and the distances calculated by [lineGeometry.js](../src/lineGeometry.js). Run `npm test -- walk "--test-name-pattern=route bearings|route stops"` to check the actual town.
- For playback controls, use `npm test -- route`. Change the language during playback and check that the distance and speed carry over.
- When changing the view, check both calls to `world.render`. The walking view supplies the camera state, time and named options. Local panorama comparison passes only the first two arguments, so the renderer must also work without the walker or other players.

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

- [townData.mjs](../tools/townData.mjs) provides a fresh corrected map with `readTown()` and an independent height grid with `readHeights()`. Use [land.mjs](../tools/land.mjs) for graded terrain and climbing surfaces. For a test that only reads heights from a grid, import `sampler` directly from [paving.js](../src/paving.js) to avoid loading the renderer.
- For page imports in Node, use `installPageImports()` from [pageParts.mjs](../tools/pageParts.mjs) before importing a module that loads CSS. [test_group_page.mjs](../tools/test_group_page.mjs) shows how to use `installWalkPage()` for a shared walk with a simulated network.
- For canvas drawing in Node, call `installCanvas()` from [pageParts.mjs](../tools/pageParts.mjs). Importing the helper alone leaves browser globals untouched.
- For timer-driven cases, use `const { test } = ownTime()` from [ownTime.mjs](../tools/ownTime.mjs). See [test_saved_town.mjs](../tools/test_saved_town.mjs) for an example.
- For browser tests follow [the pointer safeguards](../AGENTS.md#browser-tests-must-leave-the-users-mouse-and-keyboard-alone), including `ignore_real_mouse(page)` before navigation.
