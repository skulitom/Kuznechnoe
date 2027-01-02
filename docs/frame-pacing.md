# Check frame pacing on a walk

Use [profile_hitches.py](../tools/profile_hitches.py) to compare a candidate against a known build on the same machine. Install Python Playwright and Chromium with `python -m pip install playwright` and `python -m playwright install chromium`. Follow the [browser safeguards](../AGENTS.md#browser-tests-must-leave-the-users-mouse-and-keyboard-alone). The runner launches headless Chromium and installs the pointer and keyboard lock substitute before opening each page.

## Compare two builds

Run from the repository root. Give each command a build directory or a running site URL. Use an idle machine and the same browser, GPU, power settings, refresh rate and test options for both builds. To use a browser already installed on the machine, add `--channel chrome` or `--executable-path /usr/bin/chromium` to both commands.

```sh
python tools/profile_hitches.py ../before/dist --runs 3 --output baseline.json
python tools/profile_hitches.py dist --runs 3 --baseline baseline.json --tolerance 20 --output candidate.json
```

For a focused local check, run `python tools/profile_hitches.py http://127.0.0.1:5177/ --case turn --case shop --device desktop`. Without `--output`, JSON goes to stdout and progress goes to stderr. Use `python tools/test_profile_hitches.py` to check validation, statistics and exit codes without a browser.

To catch any pause of a second or longer on the flat route, run
`python tools/profile_hitches.py dist --case flat --device desktop --runs 3 --gap-limit-ms 1000`.
This optional limit checks every run, including outliers that disappear from the median. You can combine it with a baseline or use it alone. The report lists each failing sample, run number and measured interval or redraw time under `gapLimit.failures`.

## Check the first movement in Tuesday Again or Explore

Run the desktop startup check separately from the walk cases.

```sh
python tools/profile_tuesday.py http://127.0.0.1:5177/ --gap-limit-ms 1000 --output tuesday.json
```

The runner clicks **New game** in an empty browser context. At the instant the loading screen is removed it checks that the player is in bed in the study at 06:00 on day one with all 900 seconds remaining and no dialog open. It presses W immediately for 780 ms of simulation time, then turns with L and J for 6.4 seconds each. It checks movement and standing, the room and each quarter turn.

Use `python tools/profile_tuesday.py dist --explore --gap-limit-ms 1000 --output explore.json` to start outside on the same summer night street as the `resume` case. This presses W before any Settings interaction or graphics device query. The first phase is `walk`, and `controlMs` measures the time until the first change in position. Both modes query the graphics device after the timed turns, so the query cannot hide graphics work still queued at the end of loading.

The report records time from navigation to loading screen removal (`loadingMs`). From that point it measures when the first update accepts W and leaves the bed (`controlMs`), the first moving scene submission (`submitMs`) and observed GPU completion (`redrawMs`). A WebGL fence includes any earlier queued work and polling delay. It cannot confirm physical display time. Each phase records real animation frame intervals. The optional limit fails with exit 1 if any interval or the first redraw reaches the threshold. Invalid runs exit 2. Add `--require-gpu` to reject software rendering. Use `--executable-path /usr/bin/chromium` for a local browser and `--timeout` to change the default 600-second timeout.

To set a separate startup budget, add `--startup-limit-ms` with a millisecond limit measured on the same machine. It checks `startupMs`, the time from game navigation through completion of the first moving redraw. Loading and redraw time both count so moving work past the loading screen cannot improve this result. The title menu is excluded.

The JSON field `stageStartsMs` records when terrain, town, forest, lights, uploads and the opening view begin, measured from navigation. Subtract adjacent timestamps for elapsed time. Background jobs overlap these stages. The same `loading-*` marks appear in the browser performance timeline. Older builds without marks still report the overall times.

## What runs

Each case starts in a fresh browser context. Unless specified below, the walk starts on a clear summer day. Desktop uses 1280 × 720. Mobile uses a 390 × 844 touch viewport and a fourfold CPU slowdown. Set `--mobile-cpu 1` for normal speed. By default both devices run the original four cases once. For sustained reversals, moving turns, the supermarket frontage, station weather changes and busy interiors, add `--case spins --case power --case weave --case storefront --case station --case market --case flat` on both builds. These cases are opt-in so existing baseline files still work.

| Case | Input and validation |
| --- | --- |
| `turn` | From the town walk, turn 180° and then a further 360° in 36 animation frames. Check headings every half turn and watch the next 24 frames. Return to the starting heading, pause briefly and repeat in the same scene. The report separates `first` and `repeat`. |
| `spins` | Warm up with a complete turn. Measure four consecutive 360° turns, reversing direction at each lap, followed by 24 settling frames. Check the player's heading at every quarter turn, including warm-up, and confirm the final heading. All 120 measured intervals count toward the reported percentiles. |
| `power` | Sprint west along the road outside Kuznechnaya substation for 7.2 seconds, passing the pedestrian gate. Stop by the garage after 50 or 58 metres depending on heat resistance, turn 360° left and then right, and watch the next 24 frames. Verify the road position and every quarter turn. The report separates `road` and `spins`. |
| `weave` | Sprint along the pine route for 4.5 seconds of movement. Swing 30° right, back, 30° left and back four times. Require over 18 metres of displacement. |
| `storefront` | Start 8.6 metres in front of Pyaterochka, facing the closed entrance. Hold D for four seconds along the clear lane past the parked cars, then A for four seconds back. Allow 400 ms to stop and repeat. Report `first` and `repeat` separately. Check each turnaround is 14–16 metres to the right and each return is within a metre of the start. At all checkpoints the walker must face the shop and stay outside with the door closed. |
| `station` | Walk about 15 metres along the upper platform with W and back with S. Check position, heading and deck height after each leg. Open the weather menu and choose Storm, Clear and Storm again, checking the weather changed in place. Report `outbound`, `return`, `storm`, `clear` and `storm-repeat` separately. |
| `market` | Start at the closed supermarket door, open it and walk in. Immediately look 90° right, back, 90° left and back. Require over five metres of movement and a finish inside. |
| `sprint` | Hold Shift and W for 4.5 seconds of movement along the pine route. Require over 25 metres of displacement. |
| `shop` | Jump from town to Pyaterochka via a walk link. Check the door is closed and offers Open. Press E, wait for the sliding doors and hold W to enter. Verify the doors opened, the walker moved over five metres and the shop reports the walker inside. Compare `arrival` and `entry` separately. |
| `resume` | On an overcast summer night, open Settings → Display, enable freeze recording and close the dialog. The first sample starts at dismissal. Walk forward about 7.5 metres, back and repeat, checking the direction, weather and return position. |
| `resize-resume` | Set 3D resolution to 75% in Settings. Measure from restoring 100% through closing the panel immediately and taking the same two walks as `resume`. |
| `pause-resume` | Enable recording from Settings on the pause menu. Measure from the click on Resume exploring, including mouse capture and the first redraw. Repeat the same walk as `resume`. |
| `inventory` | At the same spot as `resume`, open and close a populated bag twice with I, then the phone with Z. Check the contents and the return to the walk each time. |
| `inventory-keys` | Repeat the inventory visit with Playwright keyboard input, timing the wait from each keypress to presentation in Chrome. |
| `stairs-inventory` | Complete both trips through the flat, then press the same keys in the yard without reloading. This checks the first inventory and phone opens after moving between indoor and outdoor views. |
| `bottles` | Outside Pyaterochka on an overcast summer night, look down at the pavement. Select a full glass bottle, draw the arm back to full strength and throw. Repeat with an empty bottle. Require two separate impacts and a clear hand after each throw. |
| `actions` | On an overcast summer night, tear off a Tishka strip at the front door. Take out, unwrap, bite and put away each of two ice creams. Check the strip animation, the new entry in the phone, both eating animations and the portions left after each bite. |
| `puffer-actions` | Tear the strip and use both ice creams in Explore with a quilted jacket and gloves on a snowy winter night. The first reach needs a textured sleeve. |
| `tuesday-actions` | Repeat the same actions in Tuesday Again, using the story’s clear summer morning. The test bag has the two unopened packs, shortcut keys and the jacket and gloves used by older saves. |
| `tuesday-summer-actions` | Repeat the Tuesday Again sequence wearing the T-shirt and trainers from a new game. Check for bare hands and short sleeves throughout. |
| `tuesday-night-actions` | Tear the strip and try both ice creams in the same summer outfit on an overcast night. The test starts from a Tuesday Again save at 21:00 on the first day and checks that the watch stays on that day. |
| `road-turn` | Walk from the street to the flat’s missing-cat poster and back on an overcast summer night. Turn 180° on the road to face the courtyard. Measure the approach, return and turn separately, then repeat the route. |
| `stairs` | On an overcast summer night, walk from the poster to the entrance, open both doors and climb to the flat. Walk down the hall to the study doorway and back outside. Repeat on foot. Check the top landing, the hall and the courtyard on both visits. |
| `flat` | Use walk links to visit Nyusha’s room from the courtyard twice. Switch the flashlight on upstairs and off before each return. Check both locations and the light on every leg. Compare the 12-frame samples for `first`, `first-return`, `repeat` and `repeat-return` separately. |
| `arrivals` | On an overcast summer night, follow nine walk links twice in the same game. Visit the station, shop frontage, power station, church ridge, beach, quarry, flat, poster and starting street. Compare the `first-*` and `repeat-*` pairs. Each leg measures at least 14 frame intervals and waits for the first completed draw after the link takes effect. The links force sudden changes of view to expose work that loading at the destination would hide. |
| `monuments` | Use the same two circuits of walk links on eleven views of the stonemason, the granite bust by the club and the walls of the forest ruins. Each group ends with a close look. Compare first and repeat responses and check the first draw's triangle count with `--diagnostics`. |
| `swim` | Walk into the shallows at Okunovka Beach. Swim into deep water, hold C to dive, surface and swim backwards onto dry land. Check immersion, eye height and movement. |
| `quarry` | Raise and lower binoculars twice on the upper rim of the Western quarry. Verify each change in field of view and the original position and heading. |
| `bridge` | Open the map with M at the marsh footbridge and return to walking. Repeat and check that both visits restore the view. With `--diagnostics`, time the first 3D submission and completed picture from pressing M to close the map. `closeAfterMs` records when that key was pressed relative to the start of each visit. |
| `stadium` | At the school stadium, check the wristwatch and wave, then repeat. Verify the active pose and the return to rest each time. |
| `storm-shop` | Switch from clear weather to a storm at the closed Pyaterochka door. Enter, turn the flashlight on and off, then restore clear weather inside. |
| `church` | Check the same gestures twice on the church ridge facing across town. This view puts more of the landscape in each frame. |
| `night` | Start at [the courtyard](http://127.0.0.1:5177/#walk=61.12220847,29.88232697,206.7,4,72). After three seconds in the daytime walk, select Night and record the next three seconds. Verify the time changed in place. |
| `seasons` | In the same courtyard, start a thunderstorm, switch to a snowy New Year, cycle through spring mist, summer rain and autumn leaves, repeat New Year, then thaw. Each change uses the four menu controls in a single frame. Verify every selection and wait for a completed picture before continuing. |

Run `python tools/profile_hitches.py dist --case seasons --device desktop --diagnostics --require-warm-shaders` to catch programs that first read their uniforms while the season is changing. The report includes the first submission and completion times for each change, even without diagnostics.

Use `python tools/profile_hitches.py dist --device desktop --case arrivals --diagnostics --require-warm-shaders --hide-parallel-compile` to check first visits on the fallback path. The test hides `KHR_parallel_shader_compile` in the page and verifies that the renderer asked for it. The driver still schedules its own work. Compare with a baseline made using the same flag.

Run the optional shore, quarry, map and gesture checks together with
`python tools/profile_hitches.py dist --case swim --case quarry --case bridge --case stadium --case church --case storm-shop --device desktop --diagnostics --gap-limit-ms 1000 --timeout 600`.
These cases use keyboard input, including on a touch viewport. The map case includes both opening and closing in each sample.

For the walk after Settings and the front door actions in both games, run
`python tools/profile_hitches.py dist --case resume --case actions --case tuesday-actions --case stairs --device desktop --diagnostics --gap-limit-ms 1000 --timeout 600`.
The three food cases seed the same two unopened packs in each fresh context. They drive the normal poster interaction, numbered shortcuts and primary action. The first bite includes opening the wrapper.

To time the poster and both ice creams from real browser keypresses and clicks, run
`python tools/profile_hitches.py dist --device desktop --case actions --case tuesday-actions --case tuesday-summer-actions --case tuesday-night-actions --case puffer-actions --browser-input --diagnostics --channel chrome --gap-limit-ms 1000 --output presses.json`.

Each visit starts with two unopened packs. The story tests cover both the original gloves and the bare hands of a new game. Playwright sends the input to the headless browser. The test keeps sampling frames while the message travels. A background draw sent before the press reaches the game cannot count as the response. `redrawMs` starts at the request to Playwright. `pressDrawMs` starts at the browser event timestamp and ends when that same new picture finishes on the card. Neither measures the duration of the whole animation.

On the two number keys that take out ice cream, `handDrawMs` times the first completed picture with a draw attached to the player's camera. The first picture after the keypress can still show an empty street while the hand rises from below the screen. The check excludes reflections, shadows and skipped draws. It measures submission and completion of hand geometry. It cannot tell how many pixels of the hand were visible on the monitor.

When Chrome supplies an Event Timing entry, `pressEventMs` gives the longest event in that interaction, including a slow click after a short pointer press. Chrome rounds durations to multiples of 8 ms and may omit short events. `browserEvent` in each run includes the request delay, the graphics timings and, when available, the queue and handler times. The gap limit checks each reported duration. Use the same input option for the baseline and candidate.

To time the return from Settings with browser input, run
`python tools/profile_hitches.py dist --device desktop --case resume --case pause-resume --case resize-resume --browser-input --diagnostics --channel chrome --require-warm-shaders --gap-limit-ms 1000 --output settings-keys.json`

The test sets up the display controls as usual. Playwright clicks the button that returns control, clicks the street if needed, then holds and releases W and S twice. The test still uses the simulated pointer lock. The page requests W as soon as the mouse is captured, or at the click if capture is unnecessary. `controlMs` measures the wait from pressing the button to this request. The output also shows how long the browser driver takes to issue W. Older runs could wait an extra frame before requesting the key.

On the opening leg, `resumeStepMs` runs from pressing the return button to the first completed picture more than 2 cm from the starting point. `pressStepMs` times that same step from W. Both include any wait behind an older picture. `firstStepMs` covers the whole phase from the automation request, including the live resolution change in `resize-resume`. On each leg `pressDrawMs` measures the first completed picture submitted after the movement key, even if the camera is still near the starting point.

The gap limit checks all three step times. Compare runs with the same input method. The default scripted walk measures from the start of the phase and can count a stationary redraw after closing Settings before W arrives.

In `resize-resume`, `reduceMs` and `restoreMs` measure time in the slider handlers at 75% and 100%. The gap limit checks both. The first change happens before the timed walk. The second is included in the first walk interval. The `resize` record gives the actual canvas widths before the change, in Settings and on the first outward leg. With diagnostics on, the third width comes from the first moving picture. The test fails if the width did not decrease and then increase.

To repeat the Settings walk and the poster test on a snowy winter night, run
`python tools/profile_hitches.py dist --device desktop --case resume --case actions --conditions winter snow night --diagnostics --require-warm-shaders --gap-limit-ms 1000 --timeout 600`.

`--conditions SEASON SKY TIME` overrides the starting conditions in `resume`, `pause-resume`, `resize-resume`, `actions`, `puffer-actions`, `bottles`, `stairs`, `inventory`, `inventory-keys`, `stairs-inventory`, `road-turn`, `arrivals` and `monuments`. Choose one value from each row, in order.

| Argument | Values |
| --- | --- |
| Season | `spring`, `summer`, `autumn`, `winter` |
| Sky | `clear`, `overcast`, `rain`, `snow`, `mist`, `thunderstorm` |
| Time | `morning`, `daytime`, `evening`, `night` |

Use the same conditions on both builds. The benchmark checks the starting view and the end of each phase and rejects a baseline with different conditions. Run `tuesday-actions`, `tuesday-summer-actions` and `tuesday-night-actions` without `--conditions`. The story clock and save determine their weather and time.

The `resume`, `pause-resume` and `resize-resume` cases toggle the in-game recorder. With `--diagnostics` the benchmark takes over recording to avoid measuring the same frame twice. Omit that flag to exercise the recorder itself.

To save the game's reports for both returns in installed Chrome, use
`python tools/profile_hitches.py dist --device desktop --case resume --case pause-resume --channel chrome --require-gpu --freeze-reports captures --output walk.json`.
The runner stops the recorder and clicks **Save freeze report** after the timed walk, before asking the driver for its name. Each visit produces a file such as `captures/desktop-resume-1.json`. Use a fresh directory for another run. The runner leaves existing reports intact. Run `--diagnostics` separately to measure first redraws.

With `--freeze-reports`, the benchmark also checks `--gap-limit-ms` against the longest retained interval outside Settings, including draw completions. Look in `recordings` for the file, frame, event kind and `maxRecordedMs`. The game saves only intervals of at least 250 ms and retains the latest 100 events. A missing maximum means no qualifying event was saved. The benchmark continues to check the full set of measured frame gaps independently.

The game and the benchmark recognize SwiftShader, llvmpipe, softpipe, lavapipe, Software Rasterizer and Microsoft Basic Render Driver as software rendering. On Windows the browser can select a software driver even with a dedicated graphics card installed. If the browser hides the driver name, the game keeps standard graphics and `--require-gpu` rejects the unverified run.

For `--case inventory`, compare the callback gaps for the first visit and the repeat. An open panel can suspend 3D drawing, so these phases do not require a new scene submission.

For example, to check how long the first inventory and phone screens take to appear, run
`python tools/profile_hitches.py dist --case inventory-keys --device desktop --channel chrome --gap-limit-ms 1000 --output panels.json`.

Use `--case stairs-inventory` to check the same controls after the walk. Both cases sample animation frames while Playwright presses I and Z. Chrome's Event Timing API reports `keyEventMs` from the start of each keydown through the next presentation, rounded by the browser. The result includes time queued before the handler (`keyQueueMs`) and time in the handler (`keyHandlerMs`). Don't add these figures together. This measures the browser, excluding time in the physical keyboard and display.

A key can take longer to reach the screen than any single frame interval. The gap limit checks each reported duration, including a single slow press in several runs. Chrome can omit short events even with the threshold set to 16 ms. The benchmark verifies every trusted key and panel change and leaves missing durations out of the report. A default baseline comparison includes the duration for a phase when every run in both samples has it.

With `--diagnostics`, every `night`, `shop`, `resume`, `pause-resume`, `resize-resume`, `actions`, `puffer-actions`, `tuesday-actions`, `tuesday-summer-actions`, `tuesday-night-actions`, `stairs`, `road-turn`, `swim`, `quarry`, `stadium`, `church` and `storm-shop` phase also measures from the first input to the first 3D scene submission (`submitMs`) and observed GPU completion (`redrawMs`). The WebGL fence includes queued work and polling delay. A skipped draw does not count. A submission must occur within its phase, but completion may follow the next input. The runner checks outstanding fences after all phases, leaving input durations and frame intervals unchanged. This measures the first new frame, which may precede the full gesture or dive. The map uses a 2D canvas, so `bridge` only checks frame intervals and game state.

For `bottles`, the test gives a fresh browser context one drink on key 1 and an empty bottle on key 2. Desktop uses the right mouse button and touch uses the Throw button. With `--diagnostics`, holding and aiming use the first 3D response. For each break, `submitMs` and `redrawMs` start at release and include flight time up to the first picture after impact. The frame's `pose.broken` names the bottle. The rest of the sample covers the settling fragments.

For `shop`, the arrival timer ignores any final picture of the old street before the walk link takes effect. Entry starts at the door action. Neither measurement delays the next input to wait for the graphics card.

On the first leg of `road-turn`, `stairs`, `stairs-inventory`, `resume`, `pause-resume` and `resize-resume`, the first picture can still show the starting position. With `--diagnostics`, `stepSubmitMs` and `firstStepMs` time submission and completion of the first picture more than 2 cm from the start, allowing for centimetre rounding. On the two routes towards the flat, both timers start just before the first turn and forward command. On returning from Settings they start at the click that hands control back. In `resize-resume` they start just before restoring 100%, including any wait for the canvas to change size. If that picture is also the first redraw, the measurements share a fence. Builds that predate camera positions in the profiler omit these timings. The gap limit checks `firstStepMs` on each run, and the default comparison includes it when both reports have it.

To check for pauses while walking past the shop, run
`python tools/profile_hitches.py dist --case storefront --device desktop --diagnostics --gap-limit-ms 1000`.
Each pass records the turnaround position in addition to the start and finish. Allow a longer `--timeout` on a software renderer.

To check station movement and the first and repeat Storm redraws in one visit, run
`python tools/profile_hitches.py dist --case station --device desktop --diagnostics --gap-limit-ms 1000 --timeout 600`.
Each weather sample starts at the menu click and covers at least 12 animation frames. A game update can skip rendering while an earlier draw is pending. The probe uses the renderer hook to time the first actual scene submission after the click (`submitMs`). It inserts a WebGL fence there and checks it without blocking every four milliseconds until the GPU has finished (`redrawMs`). This gives an upper bound that includes queued work and browser scheduling. It cannot confirm physical display time. The station case needs the renderer hook even without `--diagnostics`. The gap limit checks both individual frame gaps and each click-to-redraw interval.

Both `weave` and `market` check each change in heading, include 12 frames after movement stops and verify the final heading.

The turn checks read `render_game_to_text('heading')`. The player can turn while the compass is still showing an earlier picture. The short report skips the searches for nearby interactions. Older builds return the full report, which includes the same heading. With diagnostics, the `pose` on each draw shows which directions actually reached the renderer.

The [page probe](../tools/hitchProbe.js) dispatches events through the game's controls. Desktop turns use relative mouse deltas and mobile turns use a continuous synthetic swipe after a real touch start. Both use the same keyboard controls for walking and the shop door. The turn advances about 15° per animation frame, so replay speed varies with frame rate. Movement durations follow the game's 100 ms cap on simulation steps. Recorded stalls retain their full length.

## Read the report

Each sample records the WebGL renderer when exposed by the browser. The runner rejects comparisons across different reported renderers, screen sizes or CPU slowdowns.

Each entry in `samples` contains all runs, including individual frame gaps in milliseconds and the checked game states. Each run stores `inputAfterReadyMs`, the actual delay from walk readiness to the first measured input. Check this value for `night` when a busy frame delays the switch beyond 3000 ms. Its `median` object summarizes each metric across runs. `p95` and `p99` use nearest ranks. For samples shorter than 100 frames, p99 equals the longest interval. `over33` and `over50` count intervals strictly above 33.34 ms and 50 ms respectively.

With `--diagnostics`, `maxMotionGapMs` measures the longest interval between callbacks that submitted 3D draws while walking keys or repeated turns were active. A callback can move the player without drawing. Three consecutive 350 ms intervals with a draw only on the last one count as a 1,050 ms wait. The count starts with the first interval marked `motionInput`, includes any unfinished wait at release and excludes idle callbacks. It measures submissions. Display time can be later. The gap limit checks each run, and default comparisons include this metric when both reports have it.

On software WebGL, `--diagnostics` also follows the game's completion fence for each 3D draw. A frame's `drawMs` measures elapsed time from the start of the game callback through observed graphics completion. This includes CPU work, the queue and polling delay. A skipped frame has no such measurement. Check `maxDrawMs` for slow draws after the first one, even if callbacks were short. The runner waits for pending results after the last input. The gap limit checks every run and baseline comparisons include this metric when both reports have it. Hardware renderers and older builds without the hook omit it.

If the last picture before input was still pending, `priorDrawMs` in the new run gives the time from that input to observed completion of the earlier picture. This can include a draw in between two measured phases. The wait can overlap both the new draw and the first response. Do not add it to those timings. Like `drawMs`, it includes any delay before the page next checked the fence.

With `--baseline`, the `comparison` entries give the previous value, measured value, allowed limit and regression flag. The default compares p95, p99, max and `redrawMs` when measured, with a 20% tolerance. Regenerate older diagnostic baselines that lack these redraw times. A single large stall in a long run can raise the maximum while leaving p99 unchanged. To compare only selected frame gap metrics, repeat `--metric` for each of `median`, `p95`, `p99`, `max`, `over33` and `over50` of interest. A baseline count of zero allows no increases when comparing that count.

| Exit | Meaning |
| --- | --- |
| 0 | Valid run within tolerance, or a new reference run |
| 1 | A comparison failed or a frame interval or measured redraw reached the specified gap limit. The report includes the failures. |
| 2 | Invalid scenario, browser failure, incompatible baseline or input error. No new timing report is produced. |

The probe measures elapsed time between successive `requestAnimationFrame` callbacks, starting immediately before input. The game clock, loading queues and WebGL draws run normally. The intervals include main-thread work and browser scheduling. They cannot isolate GPU time, prove presentation on a physical display or predict a particular phone's performance. Use hardware acceleration for useful comparisons. A diagnostic run with WebGL draws disabled can verify the route and input checks, but its timings cannot serve as a baseline. This runner always leaves rendering enabled. Software WebGL can be very slow, and `--timeout` controls the waiting limit in seconds. For page loading and network measurements use [profile_walk.py](../tools/profile_walk.py).

## Locate the slow frames

To repeat a desktop recording at a particular window size, use the same `--desktop-size WIDTHxHEIGHT` on the baseline and candidate. Both `profile_hitches.py` and `profile_tuesday.py` accept it, as well as `--channel chrome` for a local Chrome installation. For example, `python tools/profile_hitches.py dist --case resume --desktop-size 1920x1080 --device desktop --channel chrome --require-gpu --diagnostics --gap-limit-ms 1000` tests a return from Settings. Leave off `--desktop-size` for the usual 1280 × 720 window. Mobile keeps its original viewport.

These dimensions describe the page in CSS pixels. In a freeze report, `renderWidth` and `renderHeight` describe the 3D view in rendered pixels when the draw was submitted. Device pixel ratio, resolution settings and automatic scaling can change those dimensions. Older reports give only the product, `pixels`, which cannot establish the aspect ratio.

For a desktop walk that needs the mouse, the benchmark clicks a visible part of the canvas before measuring. On short screens the poster button can cover the centre. If none of the tested points is clear, use a taller window on both builds.

Add `--diagnostics` to **both** commands to record where time goes. This requires builds with the game loop and renderer probes. Older builds still work with ordinary timing. Add `--require-gpu` to reject hidden renderer names and known software devices. Verify the reported renderer as that check cannot identify every driver.

For each phase, `frames[i]` accompanies `gaps[i]`. Times are in milliseconds. The `slowest` record shows the longest interval and its zero-based index.

- `update` measures simulation and input processing during the game step.
- `prepare` covers scene updates before the main Three.js render. `render` measures that call, including any wait for the graphics driver. `finish` covers the remaining game callback, including UI work. On updates without a scene draw, all work after the step is in `finish`.
- `outside` is the remainder of the longest gap outside that callback. It can include other tasks, frame scheduling and waiting for the graphics pipeline.
- `calls`, `triangles` and `pixels` describe the main render counters and drawing buffer. Separate graphics passes may reset Three.js counters.
- `shadows` records whether the renderer was about to refresh the sun's shadow map. `slowest.phaseShadows` counts these draws in the phase. Zero means the map was reused or disabled. A null count means no draw reported this flag. Check `frames[slowest.gpuIndex]` when the timer is available. A slow shadow refresh can delay a later callback, even when that later picture reuses the map. The timer covers the whole picture and cannot isolate the cost of shadows.
- When a draw includes the reflected town, `reflection` records its own `calls`, `triangles` and elapsed submission time `ms`. That time is part of `render`. The GPU timer still measures the entire picture. A null `reflection` means the picture skipped this pass. Updates with no draw and older builds without the tracing hook omit it. `slowest.phaseReflections` counts pictures with a reflection across the phase and is null when there were no traced pictures.
- Walking draws include a `pose` with the walker's `x` and `z` coordinates in metres and the heading, pitch and field of view in degrees. Check `frames[slowest.drawIndex]` for the longest completed software draw or `frames[slowest.gpuIndex]` for the slowest measured GPU render, when that index is present. A later callback can already be facing the other way. Older builds omit the pose.
- `gpu` is elapsed GPU time for the main render, where the WebGL timer extension is available. It overlaps CPU work. A missing, pending or disjoint measurement is null. The probe allows up to 512 queries before the first phase and a fresh 2,048 per phase. It reads available results only after the last measured frame.
- `readbacks` counts `getBufferSubData` calls throughout the game callback, including updates that never draw. A phone can request geometry from the graphics card when the player reaches a new surface. The longest call in that frame is `readbackWaitMs`. Check `slowest.phaseReadbacks`, `slowest.maxReadbackWaitMs` and `slowest.readbackIndex` for the phase. A long read can include time spent waiting for earlier draws.
- `uniformReads` counts calls to WebGL for the list of active uniforms during a render. A program can be linked but still block the page on that first lookup. The frame's `uniformWaitMs` is the longest such call, included in the render time. For the whole phase, see `slowest.phaseUniformReads`, `slowest.maxUniformWaitMs` and `slowest.uniformIndex`. The probe does not request any extra program data.
- `maxGpuMs` is the longest available GPU render in a phase. This can belong to a different frame than the longest callback gap. Check `slowest.gpuIndex` to find that frame and `slowest.gpuSamples` for coverage. A phase with no valid timer results omits the metric. The gap limit checks every observed render, and the default baseline comparison includes this metric when both reports have it.

To catch a shader preparation regression even on a machine with a warm driver cache, run
`python tools/profile_hitches.py dist --device desktop --case resume --case pause-resume --diagnostics --require-warm-shaders --gap-limit-ms 1000 --output shaders.json`.
The optional shader check fails on any `ACTIVE_UNIFORMS` query during a measured render, even if the response takes less than a millisecond. The `shaderLookups` list gives the phase, run, count and slowest frame index and wait for each affected visit. Use it on routes where the relevant shaders should already be prepared. It excludes loading and background queries. A clean result still allows other driver work, so check frame times too.

Use ordinary timing to confirm a change since the diagnostics themselves add some overhead.

## Record a freeze during a walk

Open **Settings → Display** and turn on **Record freezes**. Reproduce the pause, then return to the same tab. The **Save freeze report (JSON)** button shows the event count and the longest interval currently in the file. Recording starts after loading. Turning it off stops collection and preserves the report until the page reloads. Nothing is sent automatically.

The report names the game (`game` is `explore` or `tuesday`). On GitHub Pages, `build` is the seven-character revision of the page in that tab. Use it to check which fixes were present when the walk started. Local and offline copies omit the revision. The export reads it from the loaded page without making a network request. Earlier reports can lack both fields.

The report holds up to 100 events of 250 ms or longer. When full, it keeps the longest interval outside Settings and fills the remaining places with the most recent events. If two intervals tie, it keeps the newer example. This preserves an early freeze even if many shorter pauses follow. The file includes rounded in-game positions and headings, sky and season, selected actions, timing phases, draw counts and the dimensions of the rendered view. It excludes screenshots, names, chat, key presses and saved progress. Review the file before sharing.

`settingsOpen` marks a frame that started in Settings. For ten seconds after returning, `sinceSettingsMs` measures from the first recorded frame back, which has a value of zero. This includes closing Settings in the same frame that recording starts during a game. If `settingsViaPause` is present, the player visited Settings from the Escape menu and the timer starts when play resumes. These optional fields describe when the frame started, even if a slow draw finished several seconds later.

On browsers with Event Timing, a slow callback can include a `response` that overlapped it. This is the browser's time from input through presentation (`durationMs`, rounded by Chrome), with time waiting for a handler (`queueMs`) and in handlers (`handlerMs`). The rest can include layout, painting and waiting for the display. For each callback the recorder looks for an interaction of at least 250 ms with the greatest overlap (`overlapMs`). It ignores overlaps up to 8 ms and keeps the longer response when the overlap times differ by at most 8 ms. A single interaction can span multiple callbacks. Do not add those durations together. This timing is anonymous and does not identify the control or establish the cause of the freeze.

An expensive picture can finish several callbacks after submission. A callback event's optional `priorPasses` lists shadow refreshes or reflections among the preceding four draws within ten seconds. Each entry gives the earlier frame, how much earlier it began (`ageMs`), position, direction and whole render submission time. These are clues about work that can still be in flight. They do not establish the cause of a pause or count as separate freezes.

A `callback` event describes the frame immediately before a long gap between animation callbacks. A `draw completion` event measures the wait after submission, including any queue and polling delay. A draw can delay callbacks several frames later. Compare the timestamps as well as the frame numbers before counting incidents. The intervals can overlap.

The recorder reuses existing graphics fences. Software rendering checks every draw. On the standard desktop renderer, only pictures submitted while the game limits the queue have a check. Those frames carry `queueLimited: true`. If a timeout or a lost context ends a wait, `completionUnknown: true` marks its duration as a wait with no confirmed finish. The command-line benchmark takes priority while active and still times desktop responses separately.

When `renderMs` accounts for most of a pause, check `slowDraw` for the longest individual draw over 8 ms, including the pass and whether the renderer allocated a new program or texture during that draw. `programDelta` and `textureDelta` are the net changes across the whole render. `shadows` records a pending shadow refresh. These counters help locate a wait. They cannot identify the cost of a particular shader because the driver may still have earlier work queued.

Some transfers happen before the first draw or between frames. `bufferBytes` totals new WebGL buffer allocations in the interval. `slowCall` identifies the longest observed canvas resize, upload, shader or visibility query, or readback over 8 ms. Its `phase` is `outside` for work between callbacks. These timings can overlap `slowDraw` and should not be added to it. The recorder observes existing calls without reading back extra data or saving buffer contents.

A `setDrawingBufferSize` call changes the backing store of the 3D canvas. The browser can wait for earlier graphics work, including painting a menu. The recorder watches from the start of scene preparation, so this can appear in `prepareMs` on the very first frame back from Settings. Changing the viewport alone keeps the same backing store.

For a program check, `slowCall.query` identifies the kind of question. `ACTIVE_UNIFORMS` and `ACTIVE_ATTRIBUTES` describe what inputs a shader uses. `COMPLETION_STATUS_KHR` and `LINK_STATUS` check progress and link success. For a buffer allocation or a full-buffer `getBufferSubData` read, `slowCall.bytes` is that call's size. A read contributes nothing to `bufferBytes`. The driver may have been waiting for earlier work.

For a slow `texSubImage2D` upload, `slowCall.columns` and `slowCall.rows` measure the transferred rectangle in pixels. `firstRow` is its vertical offset in the destination texture, starting at zero. For example, if a walk makes a shop visible before its sheets finish uploading, the first draw can send the remaining rows at a nonzero offset. The report saves only the dimensions and offset of that transfer.

When water needs another view of the town, `reflection` gives its submission time in milliseconds, calls and triangles. That time is part of `renderMs`. Three.js resets the draw counters at the start of this extra pass, so the final counters include that pass and the rest of the main view. They can undercount the full scene.
