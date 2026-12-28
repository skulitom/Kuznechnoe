# Visual UI audit

Kuznechnoe · Explore and Tuesday Again · [Baseline 944cecdf](https://github.com/skulitom/Kuznechnoe/tree/944cecdf) · Design recommendations

## Implementation pass

The 50 entries below cover 10 first priorities, 28 follow-ups and 12 places to preserve. This pass keeps a short name or verb with pictures when similar items or actions could be confused. It retains optional explanations, exact prices, consequences and the words of the story. The [original recommendations](#baseline-recommendations) below describe the earlier build.

| Area | What to look for in the game |
| --- | --- |
| Inventory, belt and inspection | Pick a named variant once and use its shared controls. Check the selected item on the belt and the pair, result and returned part in Combine. Unknown experiments show a question mark. Papers still have a separate index. |
| Crafting and food | Larger sets use compact cards with direct actions, material pictures and expandable details. The first craft stays large. All 20 dishes and 45 possible inputs have art. The recipe box opens one dish for ingredient options and suppliers. |
| Gear and pocket tools | Compare clothing protection before changing. Look for the exposure threshold, dial sockets, cassette controls, pin slots, checked empties, flask level, fish selection tray and illustrated field tools. |
| Walk and activities | World prompts use the current offer, including shop goods, food preparation, animals, placement, fishing, climbing and freight actions. Try the replay buttons in Controls and the activity groups in Things to try. |
| Phone and map | Open a medal chapter, read a cat hint once above the silhouettes, check summit marks or expand a nearby landmark. Compare the start pin, route stops, place details and photo counts. |
| Tuesday Again | Look for earned paper thumbnails, unread corners, parcel stamps, overnight summaries, travel checks and mechanical demonstrations. Story text, puzzles and evidence gates remain authoritative. |
| Menus and playing together | Resume shows the group type. The current save has a marker. The lens setting shows the viewing angle. The lobby shows numbered seats and actual votes. A gift previews its recipient before sending. |
| Study computer | Saved pictures appear on file tiles. The games have illustrated guides alongside the written instructions. |

### Measured panel heights after the pass

Same units and in-memory states as the [baseline](#evidence). Each overview starts with its details closed. Opening a chapter, dish or activity reveals additional content. The crafting lists include every known project with the Ready filter off.

| Panel | Touch EN | Touch RU | Desktop EN | Desktop RU |
| --- | ---: | ---: | ---: | ---: |
| Tuesday Again, 25 projects | 4.02 | 4.02 | 1.69 | 1.69 |
| Explore, 21 projects | 3.41 | 3.41 | 1.69 | 1.69 |
| Recipe box, 20 dishes | 2.16 | 2.19 | 1.27 | 1.27 |
| Achievements, chapter overview | 1.00 | 1.04 | 1.00 | 1.02 |
| Parts roll, 20 projects | 1.20 | 1.27 | 1.00 | 1.00 |
| Town guide | 1.00 | 1.00 | 1.00 | 1.00 |
| Summits | 2.10 | 2.16 | 2.06 | 2.12 |
| Cats | 1.05 | 1.05 | 1.01 | 1.01 |

All nine mushrooms fit on one page at 390 × 844. Selecting the last mushroom leaves one Hold action targeting that species. At short landscape heights the choices can scroll above the actions. The eight touch activity groups in Things to try range from 1.00 to 1.16 screens in English and 1.00 to 1.24 in Russian.

The measurements cover the 27 sample states at both sizes in both languages. They do not cover a full story playthrough or a live multiplayer session. For regression checks, use `npm test -- craft_visuals walk_visuals story_visuals pocket_mirror phone_date gallery route` in addition to the [checks below](#checks-for-implementation).

## Baseline recommendations

**Start with the inventory stack.** On a phone, nine edible mushrooms take two pages. Each has the same symbol and another Hold button. The game already has artwork for all nine. Chanterelle and saffron milk cap share a drawing, so both need names. Show a named selection grid with one action area for the chosen item. Carry that same picture through the belt, prompt and workbench. The player should recognize the thing they picked up wherever they use it.

**Separate browsing from using.** The new crafting card works well for one project. Showing 25 full cards makes it the longest mobile list in this sample. Reuse the card when a player chooses a project from a compact index. Apply that pattern to dishes, medals and summits.

**Use motion to answer a question.** Which slot changed? What did I just make? Where did my parcel go? Keep the final state readable after the movement stops. Leave writing at the heart of conversations, clues and decisions.

## Evidence

One screenful is the visible height of the panel that scrolls. A value of 1 means the content fits. The numbers below are content height divided by panel height, rounded to two decimals. The nine-mushroom stack used two separate pages on the touch layout, with seven choices visible on the first page in English.

| Panel and starting state | Touch EN | Touch RU | Desktop EN | Desktop RU |
| --- | ---: | ---: | ---: | ---: |
| Crafting · Tuesday Again, all 25 known | 10.76 | 10.76 | 4.20 | 4.20 |
| Achievements · 0 of 89 | 10.05 | 10.42 | 9.88 | 10.21 |
| Crafting · Explore, all 21 known | 9.05 | 9.05 | 3.28 | 3.28 |
| Recipe box · upgraded, all 20 missing ingredients | 5.39 | 5.45 | 2.98 | 3.01 |
| Controls · Things to try expanded in Tuesday Again | 4.31 | 4.40 | 2.56 | 2.66 |
| Summits · 0 of 12 | 2.72 | 2.93 | 2.64 | 2.88 |
| Parts roll · upgraded, 20 projects available to pin | 2.36 | 2.38 | 1.38 | 1.38 |
| Town guide · upgraded, near the quarry | 1.62 | 1.60 | 1.00 | 1.00 |
| Cats · locals before meeting any | 1.25 | 1.25 | 1.21 | 1.21 |
| Crafting · Explore, one known project | 1.00 | 1.00 | 1.00 | 1.00 |

**Method.** Reviewed the interface markup, input handlers and UI modules. Rendered 27 selected states in headless Chromium at 390 × 844 with touch emulation and 1280 × 800 with a pointer, in English and Russian. Each measurement used the largest vertical scroll ratio among scrollable elements in the open dialog after fonts loaded. Recreate these states with details closed except where specified, no materials in the full crafting lists, no pins and no Ready filter. The fully discovered lists are stress cases. In-memory fixtures used the game's UI, CSS and pocket data model, a fixed bearing for supplier and guide hints, and a stubbed inventory character preview. No player save was used.

The sample covers Controls variants, Settings, crafting and field tools, collection, phone home, achievements, cats, secrets, summits and inventory. Other findings come from source review. These measurements describe layout. They do not measure confusion, time saved, real device performance or frequency of use.

## Order of work

1. **Follow one object.** Connect grouped inventory, the belt and world prompt, then inspection and known combinations. Test a mushroom from pickup through cooking. This allows one set of pictures to solve multiple problems without changing item rules.
2. **Shorten browsing.** Add a compact index for large crafting lists, then adapt it to the Recipe box and Achievements. Prototype the latter with existing icons while the kitchen art is drawn.
3. **Teach by showing.** Pair first-use gestures with Controls, then use the same cues on touch buttons. Keep the complete reference available.
4. **Carry the pattern into the world.** Start with Objectives, parcels and status effects. Expand to other tools, activities and co-op where a picture clarifies a decision. Leave already legible interfaces alone.

## Screen inventory

**First** marks frequent interactions or large, repeated lists with a clear visual substitute. **Next** covers more specific flows. **Keep** marks working visual patterns or places where exact words carry meaning. This ranking uses likely exposure, repetition, consequences of an error and art reuse. The source references point into `src/` at the baseline.

### Inventory and crafting

| Pass | Surface | Current friction and visual change | Motion and words to keep | Source |
| --- | --- | --- | --- | --- |
| First | Grouped inventory | Nine mushrooms repeat a generic icon and Hold. Use the existing species art, count and short names in a grid. Share actions for the selected variant. Do the same for fish, parts, rare rockets and tapes. Keep papers in their own index. | Mark the held item on success. Keep the selected name next to actions, shortcut, remaining portions and unavailable reason. Keep one-step use for single items. | `phone.js:590` `phone.js:647` `items.js:199` |
| First | Quick belt and swap | On narrow touch screens names can disappear. Clothing has specific art while other items often share glyphs. Match the inventory silhouette, with count, active slot and empty hand. | Move the selection once on a successful Q swap. Keep gain counts, keycaps where used and accessible names. Keep Z for the phone. | `belt.js:32` `belt.css:175` `main.js:2090` |
| First | Inspect and Combine | Keep the rotating object and the new previous and next controls for packed, stacked and worn items. For known combinations, lay out the pair, product and any returned part together. Show a question mark for an unknown result. | Fit the part into place on success. Preserve Try, Fit, Skewer, failure reasons, clues revealed through inspection and a way back. | `inspectHeld.js:37` `inspectCombine.js:218` |
| First | Crafting catalogue | Unlocked projects each take a full card. Offer an illustrated index with grade pips, pins and ready counts when the list grows. Keep the current card for small lists and selection. | Expand the selected drawing in place. Restore the same position after making a tool. Keep Ready, Details, hidden recipes and material hints. | `craftBook.js:145` `craftBook.js:189` `craftInteractions.js` |
| First | Recipe box | Twenty cards repeat vessel, ingredient and bookmark text. Lead with a drawing of the dish, cookware, seconds and servings. Open one to see eligible ingredient thumbnails and supplier details. | Move the one bookmark on confirmation. Say “any one of” for alternatives. Preserve held-item priority, shop, price, distance and which features need the upgrade. | `recipeBox.js:20` `recipeBox.js:44` `cookPlan.js` |
| Next | Parts roll | The tool drawings lead into material names and a paragraph about reservations. Draw pinned project slots and the actual materials, with a check for each protected empty. | Snap a pin into a slot after saving. Explain that bulk returns skip protected items and manual use or giving still works. | `craftBook.js:233` `craftMaterials.js:84` |
| Next | Trail flask | Put fill, heat and uses left on the flask drawing. Show the next possible action beside it. | Change the liquid level or heat marks on successful fill, heat or drink. Keep duration, reset condition and why an action is unavailable. | `craftBook.js:263` `flaskModel.js` |
| Next | Pocket mirror and first aid | The portrait and compact strip work. Group expanded injuries, effects and gear by body slot. Show protection changes before equipping and one selected cause and treatment. | Update the affected slot once. Keep urgent treatment, treatment order, exact effects and remaining time readable. | `pocketMirror.js:270` `pocketMirror.js:379` |
| Next | Workbench, dial and cassette player | Show the improvement on the tool, match parts to socket shapes and show the inserted tape by its label. | Seat a part on success. Turn a reel briefly at the start of playback. Keep tape names, eject and removal actions, and personal versus shared effects. | `phone.js:527` `dialMenu.js:7` |
| Keep | First craft, preview and fitting room | Reuse the existing illustrated choices, compact progress marks, benefit previews and optional details as a design reference. | Retain short action labels, price, purchase confirmation and the static end state of the craft reveal. | `craftBook.js:55` `fittingRoom.js:18` `inspectToken.js:93` |

### Walking and learning

| Pass | Surface | Current friction and visual change | Motion and words to keep | Source |
| --- | --- | --- | --- | --- |
| First | World action prompt | One button covers a large set of actions. Repeated hand and category symbols leave the label to distinguish objects. Use the current input, the actual object and one short verb. Include a target name when ambiguous. | Update only when the target or action changes. Recheck the target on press. Keep costs, owners, destinations and dangerous actions explicit. | `main.js:3499` `offers.js:22` |
| First | First walk, bike and climbing lessons | Several actions compete for one line. Demonstrate one gesture at a time with a thumb path, key pair or stick direction on the relevant control. | Play once and dismiss on the right input. Keep Escape, a replay in Controls, existing lesson suppression and warning priority. | `lessons.js:74` `climbPlay.js:21` `main.js:3067` |
| First | Controls and Things to try | The expanded story help contains 37 entries. Group by activity with picture tabs and show the current activity first. Use miniature diagrams for taps, drags and holds. | Make demos replayable on demand. Retain the full keyboard, touch and controller reference, mode-specific restrictions and solo versus shared time rules. | `controls.js:10` `controls.js:95` |
| First | Touch actions | One button can mean jump, pedal faster, pull up or leap. Other slots switch between crouch, dive and release. Pair fixed positions with distinct poses and tiny verb labels. | Respond to a press with a short state change. Keep release and push free distinct. Preserve reach, hold duration and press targets in landscape. | `touchWalk.js:5` `main.js:1304` `style.css:1956` |
| Next | Pickups, notices and loading | Extend the existing picture-and-count notices to ordinary pickups. Replace control tips in loading with one input diagram when useful. | Let a count settle once. Keep flavor lines, actual loading stage, recovery actions and urgent warnings readable. Never queue a reward over a warning. | `lessons.js:1` `main.js:695` `loadingTips.js:6` `loadingBar.js:5` |
| Next | Shops and shelf purchases | The shelf and some goods already have shapes. Pair the selected product drawing with quantity and price so similar goods can be distinguished. | Update the wallet and bag only after purchase succeeds. Keep price, shortfall, already owned, full bag and save failure text. | `main.js:2126` `main.js:3499` `openShops.js` |
| Next | Forage, kitchen, campfire and skewers | Carry the ingredient through a short input, vessel and result strip. Use a doneness mark where timing is already known. Show the occupied end of a stick. | Change the picture at actual cooking stages. Keep portions, raw versus ready, burn warnings, timing and take versus add explicit. | `main.js:3661` `campfire.js:319` `cookView.js:69` `skewerModel.js:244` |
| Next | Placement, building and throwable items | Placement, retrieving, lighting and throwing can share the same object. Show the next snowman part, a footprint for a placed object or the fuse state on the button. | Show placement only when valid. Keep take back, light, throw and collect distinct, plus item counts and warnings. | `main.js:3661` `phone.js:660` `snowmanView.js` `crackerView.js` |
| Next | Pets, birds and other wildlife | Distinguish petting, feeding and observing with a hand, selected treat or observation symbol. Tie a laser hint to its actual control. | Let the animal react in the world. Show a heart only for a recorded gain. Retain names, earned clues and restrictions on range or free hands. | `main.js:901` `main.js:3582` `main.js:3778` |
| Next | Fishing and casting | A small rod arc can show hold, release and reel. Keep the existing bite signal and tension gauge dominant. | Demonstrate on first use. Keep Strike and Ease readable in real time, and show why a required tool is missing. | `main.js:2311` `biteDisplay.js:5` `fishView.js:83` |
| Next | Climbing, ropes and belay | The grip ring and pips work. Use distinct rope-end drawings for tie, untie, belay and release. | Update on attachment or release. Keep the partner name, dangerous release, remaining grip and recovery warning clear. | `main.js:3420` `main.js:3758` `climbPlay.js:21` |
| Next | Trains and stops | Boarding, calling, climbing down, riding back and pulling a lever are separate decisions. Use loaded and empty wagon silhouettes with a direction arrow and a lever pose. | Follow the shared boarding window and real train state. Keep destination, direction and explicit boarding or exit verb. | `pressSiding.js:18` `pressSiding.js:98` `main.js:3624` |
| Keep | Instrument displays | The watch, compass, receiver, forecast, fishing and grip indicators already show live state economically. Keep their predictable positions. | Preserve exact time, weather warnings, line, stop and floor identifiers. Add no decorative loops. | `wristGlance.js` `compass.js` `receiverSignal.js` `forecastButton.js` `lineSign.js` |

### Phone, collections and field tools

| Pass | Surface | Current friction and visual change | Motion and words to keep | Source |
| --- | --- | --- | --- | --- |
| First | Achievements | All chapters unfold into one long list even on desktop. Show seven chapter covers and counts, then a grid of existing badge icons. Open one caption at a time. | Stamp a newly earned medal once. Keep progress numbers, riddles, chapter conditions and 21 sealed entries anonymous until earned. Respect collection discovery gates too. | `phone.js:428` `badges.js:101` |
| Next | Cats, missing cats and diary | Unmet locals repeat “Somewhere about the town” on every card. Say it once above the silhouettes. Pair known coat portraits with feeding, time, weather and trust markers. | Update a bowl or trust mark only on a real change. Keep individual names, personality, owner notes, clues and possible versus guaranteed visits. | `phone.js:446` `catDiary.js:46` `phoneArt.js:150` `tishkaNotes.js` |
| Next | Summits and notebooks | Twelve entries repeat a flag, height and map link. Use small ridge profiles with a signed stamp, bearing and earned sketch halves. | Join the halves only after discovery. Keep exact elevation, distance, author signatures, directions and the existing visibility rules. | `phone.js:503` `summitSketch.js:10` `notebookPage.js:19` |
| Next | Town guide | Three nearby landmarks and gear hints compete with history. Show a landmark sketch or item, bearing and distance. Open an entry to read its story. | Highlight the chosen destination once. Keep authored details, seasonal availability and discovery limits. | `craftJournal.js:116` |
| Next | Ledger and returnable containers | Use a compact income and spending summary, illustrated return bins and the same protection check as the parts roll. | Change the balance after confirmed payment. Preserve quantities, exact amounts, exceptions and who owns an item. | `craftJournal.js:18` `collection.js:120` |
| Next | Fish creel | Species already have pictures, but the three-species bonus is described in prose. Use three distinct slots and a running total. | Fill a selected slot once. Keep the sale location, species names, per-fish prices, bonus terms and explicit Sell action. | `craftJournal.js:47` |
| Next | Organizer, finder and rally flag | Reuse the shortcut strip and compass. Replace generic lost-item symbols with the matching item, missing slots with outlines and rally points with a shared flag. | Confirm restoration or marking visually. Keep overwrite warnings, ownership, private versus shared visibility and range. | `fieldTools.js:14` `fieldTools.js:61` |
| Keep | Phone home, wallpaper, secrets and cheats | The illustrated wallpaper, counters and app icons are effective. A cooldown arc can supplement the quarry timer. Keep the discovery scene and its writing. | Change the arc only while visible. Preserve the remaining wait, password entry, errors and effects on friends. | `phone.js:481` `phone.js:518` `phone.js:727` `phone.js:785` |

### Tuesday Again and evidence

| Pass | Surface | Current friction and visual change | Motion and words to keep | Source |
| --- | --- | --- | --- | --- |
| Next | Objectives and overnight summary | Multiple leads, records and destinations can stack. Give the pinned lead an earned evidence thumbnail, one next action and its object. Fold records below it. Show separate groups for supplies kept and at risk. | Move a pin once. Keep the written lead, time, consequence, private versus shared information and access to every earned record. | `daySheet.js:60` `questTracker.js:555` `paperLinks.js` |
| Next | Collection points and parcels | The initial parcel screen draws a timeline, then repeats the schedule. Mark the selected route on that line. Show the item in its slot, a transit stamp and five daily return ticks. | Stamp after a confirmed transaction. Keep exact pickup and delivery, place, price, ownership and distinct Send, Take back and Collect actions. | `collection.js:59` `collection.js:120` `main.js:2762` |
| Next | Return travel, cargo and pass checks | Draw the earned stop or package, then marks for map, free hands, rest, outdoors or required gear as appropriate. Put the first unmet condition in words. | Punch a ticket only after acceptance. Preserve exact stop, fare, map-in-hand exception, limits and boarding conditions. | `daySheet.js:20` `railwayLead.js:125` `benchTicket.js:34` `packTag.js:42` `carbonStop.js:52` |
| Next | Shift, equipment repairs and route slips | Replace repeated operating instructions with a little drawing of the active handle and direction. Group already known weights or parts alongside it. | Offer a single replayable gesture. Show the actual result after use. Retain numbers, order clues and rejection reasons. Leave the solution to the player. | `quarryShift.js:150` `shiftCarbon.js:14` `routeSlip.js:10` |
| Next | Paper folder and notebook | Build on the illustrated backs. Give unread pages a bent corner and recognized documents a small earned preview. Reuse the same thumbnail in Objectives. | Turn one page on selection. Retain titles, dates, copy state, zoom, legibility and personal markings. | `paperIndex.js:33` `paperView.js:127` `notebook.js:28` |
| Keep | Desks, stamps and physical puzzles | Sliding tickets, hatches, tracing, relay parts and ink already let players learn by touching objects. Extend those interaction patterns to similar props. | Keep tactile feedback tied to real input, keyboard alternatives, precise marks and any text that is itself evidence. | `claimDesk.js:149` `postmarkDesk.js:149` `ticketSlide.js` `loadHatch.js:84` `loopDesk.js:87` `relay.js:37` `instrumentPaper.js:54` |
| Keep | Writer, chalk, notes, fax and radio | The writing and its placement are part of the mystery. Use the paper edge, chalk texture or a moving needle to connect related evidence. | Preserve the exact words and a readable transcription. No automatic solution, new map marker or premature reveal through an icon or its accessible name. | `notes.js:42` `chalkReply.js:20` `writerFax.js:21` `writerRadio.js:17` `main.js:3320` |
| Keep | Conversation, broadcasts and ambient clues | Use the existing speaker identity, scene and environmental signals. Keep dialogue, names, readable captions, jokes and meaningful signs in the world. | Keep cues understandable with sound off. Avoid overlays that announce a subtle world event before the player has noticed it. | `dialogue.js:93` `main.js:5250` `powerHousePlan.js:238` `tapePlay.js:463` |

### Navigation, menus and multiplayer

| Pass | Surface | Current friction and visual change | Motion and words to keep | Source |
| --- | --- | --- | --- | --- |
| Keep | Title, pause and Resume | Keep the lakeside scene and separate Resume action. Reinforce mode and solo or group with the session emblem. Avoid shifting the selection as saved data loads. | Preserve Resume, Continue, New game, mode, slot and player context as explicit labels. Keep the safe action stable under the pointer. | `mainMenu.js:28` `menuSaves.js` |
| Keep | Manual save, load and delete | Reuse the current slot, clock and group markers. Highlight the active save without obscuring its date. | Show a saved check only after storage succeeds. Keep timestamps, names, overwrite and permanent deletion wording, cancel and errors. | `saveList.js:7` `storySaves.js` |
| Next | Map, 3D overview and walk start | Search and pins already have icons. Use the same landmark drawing in results and place cards. Draw the actual start point when the selected spot must move. | Highlight on selection. Preserve place names, address, distance, scale, Walk here and the explanation for a relocated start. | `mapGuide.js` `main.js:1205` `main.js:1499` `main.js:3878` |
| Next | Routes, places and gallery | Pair the selected stop on the route profile with its image in Explore. Show historical facts on demand. Keep the commuter rail map and zoom buttons. | Follow actual trip progress. Retain stop labels, route direction, exact distance, image captions and attribution. Keep real photos out of story discovery. | `routePlayer.js:13` `photos.js:98` `main.js:4013` `main.js:4465` |
| Keep | Personal map and shared drawing | Fog, the drawn map and pen already communicate discovery. Mark pen versus eraser and the owner of a stroke with a shape as well as color. | Preserve visited-place gates, who sees a drawing, undo, copying and erasure scope. | `sketch.js` `mapperScreen.js` `mapLayout.js` `walkedFog.js` |
| Keep | Weather, time, settings and diagnostics | Current weather and season icons and settings tabs are good controls. Use miniature gesture or field-of-view examples where a setting is hard to picture. | Keep numerical sliders, language, Less motion, audio, privacy, group-wide effects, troubleshooting output and loading or update failures explicit. | `main.js:994` `tuning.js:37` `together.js:950` `freezeLog.js` `pageVersion.js` |
| Next | Create, join and reconnect | Show a host and open seat outlines filling as peers connect. Put copy and retry feedback beside the link or error. | Animate a confirmed join once. Keep names, invitations, network and privacy wording, connection errors, retry, Leave and End distinct. | `together.js:1053` `waitingNote.js` |
| Next | Help, call, boost and give | Pair the recipient marker and name with the item or gesture. Show which way it moves. The calling marker can settle after a brief cue. | Wait for confirmation before showing transfer. Keep player number, amount, balance, range, timeout and explicit submission. | `giveMenu.js:29` `together.js:310` `together.css:48` `marks.js:30` |
| Keep | Chat, sleep and shared choices | Use portraits or ticks to show who is waiting or has agreed. Leave the actual message and decision readable. | Keep the speaker, message, scope, time consequence, accept, decline and cancellation. A check can only represent a real vote. | `talk.js` `dawnNote.js:16` `main.js:1878` |
| Next | In-world computer and mini-games | The desktop already has icons. Add saved drawing thumbnails in the file list. Give each mini-game a short illustrated control and goal strip inside How to play. | Animate one input example on request. Preserve filenames, save and delete prompts, objectives, scores, retry and the original written instructions. | `desktop.js:15` `desktopApps.js:407` `oldGames.js:8` |
| Keep | Credits and sources | Keep names, links, licenses, photo attribution and acknowledgements as text. A source badge can help navigation. | No motion needed. Preserve accessible links and selection for copying. | `photos.js:98` `main.js:1108` |

## Art and animation budget

- **Available now.** Reuse `bagArt.js` for variants, `craftArt.js` and `craftMaterials.js` for tools and parts, `phoneArt.js` for portraits, and the current badge symbols. Use the same silhouette at belt, menu and inspection sizes. Similar mushrooms still need names.
- **Kitchen art gap.** Checking `bagArt({id})` against `cookPlan.js` returns inventory pictures for 9 of 45 unique inputs, all mushrooms, and 0 of 20 finished dishes. This counts that SVG lookup only. Review existing world models and packaging before drawing replacements. Start with recognizable dish silhouettes and reuse cookware, adding distinguishing details for similar foods.
- **Reusable empties.** Seven existing material drawings can cover 168 of 173 empty item IDs by kind. Explicitly map wrapper, pack, bottle, carton, cup, tin and jar. Two cores, two peels and a tube need fallbacks. Unknown material kinds otherwise fall through to tool art.
- **Motion.** Try 120–200 ms for selection, 200–350 ms for a confirmed result and a single short, replayable demonstration for teaching. Keep hit targets still. Trigger on a meaningful change in item, count or status. Phone refresh, reopening a completed entry and network retries must never replay a reward. Use transforms or opacity and stop work when hidden.
- **Access.** Respect the game's Less motion setting and the system reduced-motion preference. Present the same end state immediately with both color and shape. Keep meaningful names for screen readers, status announcements, visible keyboard focus, gamepad navigation where supported and touch alternatives to hover.

## Checks for implementation

- Recheck the sample panels in English and Russian, including narrow landscape. Aim for all nine mushroom choices on one 390 × 844 page with one shared action area. Ensure the selected name remains clear. Check long names, one item left, counts, worn items and an item removed by another action.
- Compare full and empty inventories, a single project and both full catalogues. Aim to halve the long-list heights without shrinking text or targets. Check the Ready filter, pins, bookmark precedence, ingredients that are alternatives, and return to the same scroll position and focus.
- Test a pickup, swap, known and unknown combination, failed purchase, shared transfer and interrupted delivery. Confirm exactly one success cue per committed change and none on failure. A warning must still interrupt a lesson.
- Compare a new and advanced story save, both solo and together. Inspect visible text and accessible names for accidental clues. Check the [story rules](story.md) and [paper interactions](paper-interactions.md) before changing evidence.
- Start with the relevant suites in `tools/`, including `test_craft_visuals`, `test_recipe_box`, `test_inspect_cycle`, `test_belt`, `test_offers`, `test_lessons`, `test_touch_walk`, `test_pocket_mirror` and `test_menu_saves`. Preserve semantic checks when labels move. Follow the [local test guide](development.md) and [browser safeguards](../AGENTS.md) for browser checks.
