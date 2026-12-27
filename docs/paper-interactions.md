# Paper interactions in Tuesday Again

**The unsigned fax is playable.** The tables below cover the remaining interactions and recommendations for later passes. Each row groups related instances that share an interaction. Links lead to the source of the prop or its controls. See the [story script](story.md) for staging and spoilers.

## The first example

In the study at 4 Novostroyek, look at the printer and choose **Take fax**. The tray empties. The player can carry the sheet outside without starting an objective. **Inspect** brings the bin drawing, date and two ink stamps close. R closes the view, Z puts the sheet away and R over the inventory tile brings it back. The quick key also puts it away or takes it out.

- [Printer](../src/mineToken.js) and [walk actions](../src/main.js) check the tray again at pickup. A failed save leaves the sheet available. A later reply has priority over the original.
- [Paper IDs](../src/paperPlan.js), [pocket](../src/pocket.js), [inventory](../src/items.js) and [capacity](../src/lostPlan.js) keep the fax personal, weightless and available after a reload. It cannot be sold or dropped. The next morning clears the sheet and keeps the discovery.
- [Paper model](../src/paperHand.js), [grip](../src/carryHand.js) and [hand changes](../src/snowPlay.js) carry the same design from tray to glove. [Inspect](../src/inspectHeld.js) shows the [illustrated sheet](../src/faxArt.js) in English or Russian. Opening it records the date and discovery together. Starting at a bin still works.
- Future papers need their own lifetime, artwork and reading action. Keep a ticket until it is punched and a signed copy for as long as the player needs the signature. Keep shared discoveries separate from ownership. No story pickups in Explore.

## What to convert next

Start with the envelope, duplicate and marked reply. They form one round trip and can show the player's own pencil line at each step. Then extend the same controls to the other printer outputs and receipts. Inspecting a sheet should never spend a ticket, collect money or operate a machine.

Jump to [home and the first delivery](#home-and-the-first-delivery), [post and travel](#post-travel-and-summits), [quarry, power and anomalies](#quarry-power-and-anomalies), [wall notes and town objects](#wall-notes-and-ordinary-town-objects) or [records and controls](#records-and-controls).

### Home and the first delivery

| Where | What happens now | Suggested interaction and progress to keep |
| --- | --- | --- |
| [Bin envelope](../src/claimDesk.js) and [pencil](../src/pencil.js) | Looking under a lid opens the drawing panel. | Lift the envelope. Draw and post at the lid. Save its source, symbol and stroke together. |
| [Duplicate at another lid](../src/claimDesk.js) | The panel reveals the matching copy. | Take it, compare the mark and turn it over for the drawing. Keep the different-lid check and each player's ink. |
| [Unplugged TV](../src/claimDesk.js) and [lamp carbon](../src/deskCarbon.js) | The lamp or a flashlight changes the stamp. A friend at the TV sees the change even with the lamp off. | Keep the broadcast clock fixed. Let the player hold the duplicate alongside the live impression. Preserve date checks and the shared light. |
| [Cupboard and porch tags](../src/carbonDoorView.js) | Knock, light a tag or pull it. A lit tag lets someone wearing the insert step through to the other door. | Keep both tags tied to the handles. Share the beam and keep each drawing personal. Record the [shortcut](story.md#the-short-way) on the flashlight only after crossing. |
| [Second printer sheet](../src/mineToken.js) | The marked reply opens at the tray. Lifting its corner exposes a separate object. | Inspect the fold, then lift it deliberately. Preserve `liftSlip`, the power and day checks and the separate pickup. |
| [Morning earnings](../src/quarryShift.js) | A panel lists yesterday's earnings and bonus. Other printouts can share the tray. | Take a small dated statement. Snapshot the figures. Keep `nextSheet` ordering and the original payment event. |
| [Mail notice](../src/mailNotice.js) | The printer lists pending items and distances to collection points. | Hand over a stamped notice. Update collection status at the lid. Keep live directions on the phone. |
| [Calendar leaves](../src/wallCalendar.js) | A tear pins the current page for comparison. | Briefly show the torn page in hand, then pin it. Preserve one tear per day, train position and date evidence. |
| [Shelf tabs](../src/threadLine.js) | A tab gives access to a component. | Leave the label on the shelf. Keep the part as the pickup, with the existing day, space and ownership checks. |

### Post, travel and summits

| Where | What happens now | Suggested interaction and progress to keep |
| --- | --- | --- |
| [Sample under the lids](../src/binReply.js) | A timed example moves between lids. | Keep the moving cue visible to the crew. Only a player's actual reply should enter their inventory. |
| [Collection timetable](../src/collection.js) | A sorting panel handles sending, reclaiming and cancelling. | Leave the timetable and transfer controls here. Issue a receipt only for a qualifying transfer. Keep gear, bay and express rules. |
| [Mining receipt](../src/routeSlip.js) | `openCollection` in [main](../src/main.js) opens a receipt automatically. | Hand over the illustrated receipt. Keep the player's `receipt` separate from the crew discovery and allow the summit clue to come first. |
| [Postmarks](../src/postmarkDesk.js) | Folded backs are aligned under a lid. | Keep stamped backs available for comparison. Do the alignment at a valid lid with the required equipment. |
| [Freight return tag](../src/freightRide.js) | A separate panel shows the new label. | Take the tag and mark its one ride as used. Keep origin, luggage and postmarks independent. |
| [Station trays and boards](../src/railwayLead.js) | A ticket, [alignment puzzle](../src/ticketSlide.js) and pass live in panels. | Pull the ticket from either tray. Hold it to the nameboard and return for punching. Keep the permanent travel action available without a map. |
| [Luggage check](../src/luggageCheck.js) | A station claim unlocks a bay. The [pack tag](../src/packTag.js) already has an inspection action. | Show the tag as it is attached. Preserve eligibility, the extra slot and inspection on the pack. |
| [Summit notebook](../src/notebookPage.js) and [insert](../src/routeSlip.js) | The book can be signed and the fold opened. | Leave the shared book for others and take a personal copy of the insert. Keep signatures and discovery order independent. |
| [Summit drawings](../src/summitSketch.js) | Paired sketches and [riddles](../src/summitRiddles.js) appear in panels. | Keep solved halves to lay together. Preserve personal answers, the pair reward and crew redraw. |
| [Stamp desk and pass](../src/routeSlip.js) | `stampDesk` handles payment and `routeRecord` lists stops. | Carry one pass that fills with stamps. Keep payment at the desk and preserve permanently earned map stops. |

### Quarry, power and anomalies

| Where | What happens now | Suggested interaction and progress to keep |
| --- | --- | --- |
| [Green work-order box](../src/quarryShift.js) | Opening dispatch shows the order. | Take a short order with the route drawing. Preserve who can open the box and let the crew follow a shared discovery. |
| [Bench scales](../src/quarryShift.js) | Weighing displays the roll and records a rubbing. | Tear a strip, then compare it with the scales after dawn. Keep the cuts, shared weighing and personal rubbing. |
| [Return fax and stub](../src/benchTicket.js) | A button tears off the boarding stub. | Put the fax in hand. Keep the tear as a deliberate action and punch the stub on boarding. Preserve `changeTicket` and one redemption. |
| [Meter strips](../src/quarryShift.js) | The meter opens an alignment puzzle. | Hold the strips to compare them. Keep alignment and the live [relay](../src/feeder.js) at the meter. |
| [Waybill](../src/quarryShift.js) and [carbon reverse](../src/shiftCarbon.js) | The printout has a tab to open its reverse. | Take the printout and turn it over. Keep the front and reverse discoveries distinct, including the player's own markings. |
| [Device rubbings](../src/inspectionMarks.js) and [counterfoil](../src/shiftCarbon.js) | Inspecting a device reveals a stamp. The press prints a counterfoil. | Keep the existing angle, zoom and trace controls. Let players inspect the punched result again without operating the press or repeating payment. |
| [Map carbon copy](../src/carbonStop.js) | Map and Objectives can show and use the inserted slip. | Let players inspect the tucked-in copy. Preserve the worn-map check, one use, removal choice and survival across dawn. |
| [Thermal hatch coupons](../src/thermalHatches.js) | Each hatch has a ticket and pays out on redemption. | Show a coupon in hand, then retain the sewn mark. Preserve each player's hatch record and single reward. |
| [Anomaly slip](../src/loopDesk.js) | The echo, station, scales and workshop fold open alignment and comparison panels. | Carry one punched slip. Add impressions on site while Attuned. Hold it to the light to see earned [comparisons](../src/loopNotes.js) in any order. Keep the map clear of markers. |
| [Exchange field slip](../src/pickerView.js) | A paper readout changes with the season and Stepan's activity. | Leave the live reading on the instrument. Offer a close view that keeps its timing. |
| [Yard wiring card](../src/yardTag.js) | Screws hold the diagram on the meter. | Keep it in place beside the corresponding switches. Allow a closer look while working. |

### Wall notes and ordinary town objects

| Where | What happens now | Suggested interaction and progress to keep |
| --- | --- | --- |
| [Four pinned sketches](../src/notePlan.js) | `air` on the stair landing, `call` by the mailboxes, `shift` at the duty room and `ice` in the yard show timed text. | Show the squared paper close up. Leave the original in place and optionally keep a tracing. Preserve sight lines, shared discoveries and the date check on `air` only. |
| [Four wall inscriptions](../src/wallScribble.js) | `knock` on the stairs, `seat` at the ticket windows, `line` in the hall and `june` on the shed use the same [read action](../src/readSketch.js). | Frame the actual handwriting with an accessible transcription. Leave it on the wall. Preserve the absence of date credit and objectives. |
| [Missing-cat posters](../src/posterPlan.js) | Nine designs, ten placements including both Tishka copies. [Tearing](../src/posterPlay.js) briefly shows the [strip](../src/stripHand.js). | Keep torn strips available to inspect. Leave posters and shared tear counts intact. A cat album entry alone cannot prove who took a strip. |
| [Tishka's owner](../src/tishkaNotes.js) | A foldout in the phone summarizes progress and the owner's reply. | Offer the reply as a short personal note after answering. Keep trail clues, shared progress and the reward separate. |
| [Train route diagram](../src/railDiagram.js) | A mounted map already opens a zoomable view. | Keep it in the carriage with zoom and pan. No collectible copy needed. |
| [Street banknotes](../src/roublePlan.js) | A glint leads to cash pickup. | Preserve the wallet transaction and failed-save recovery. Reuse the hand motion only if useful. |
| [Exercise book and paper planes](../src/exerciseBook.js) | A held notebook supplies throwable planes. | Keep the folding and throwing controls. These are play items with a supply count. |
| [Windblown handbills](../src/streetPaper.js), [shop receipts](../src/marketCheckout.js) and signs | Scenery and shop fittings have no story reading action. | Leave them in the world. Keep ordinary exploration free of new prompts. |

### Records and controls

| Surface | What to keep or shorten |
| --- | --- |
| [Inventory](../src/phone.js), [quick keys](../src/pocket.js) and [Inspect](../src/inspectHeld.js) | Use a small picture and title. Allow direct inspection without changing the held item. Keep rotate, zoom, reset, close and stow available across input methods. |
| [Objectives](../src/daySheet.js), [claim notes](../src/claimDesk.js) and [tracker](../src/questTracker.js) | Shorten repeated explanations of the fax, deliveries, route, tickets and shift to one earned lead plus an optional view of the relevant paper. Keep live travel, tracking and collection actions accessible. |
| [Field notes](../src/fieldNotes.js) and [notebook archive](../src/notebook.js) | Use short entries and link back to owned evidence. Keep the offline discovery IDs, old saves and crew knowledge intact. A remembered observation can survive a missing sheet. |
| [Ledger and bottle-return slip](../src/craftJournal.js), [recipe cards](../src/recipeBox.js) and [cat diary](../src/catDiary.js) | Keep dynamic totals, shop eligibility, recipes and sightings in their existing tools. A live record need not generate a new loose item. |
| [Computer files](../src/desktopFiles.js), [day change](../src/dawnNote.js) and [co-op status](../src/waitingNote.js) | These are digital documents or session notices. Keep editing and session controls independent of the physical paper system. |

## Regression checks

For each new sheet test pickup without reading, switching hands, full pockets, reload before inspection, a failed save and retry, reopening and the intended dawn behaviour. Check both languages and two players at the same source. Confirm that inspection cannot repeat a reward and that an earlier discovery still works when found out of order.

- First fax and morning sequence — [pickup](../tools/test_paper_pickup.mjs), [hand and portrait framing](../tools/test_paper_hand.mjs), [printer](../tools/test_printer.mjs), [first delivery](../tools/test_bin_route.py), [objectives and inventory](../tools/test_quest_tracker.py) and [co-op](../tools/test_crew_paper.py).
- Other routes — [postmarks](../tools/test_postmarks.py), [summits](../tools/test_ridge_route.py), [railway](../tools/test_railway_lead.py), [quarry](../tools/test_quarry_shift.py), [power](../tools/test_thermal_hatches.mjs) and [anomalies](../tools/test_loop_desk.mjs).
- Town and records — [wall writing](../tools/test_read_sketch.mjs), [posters](../tools/test_posters.mjs), [Tishka](../tools/test_tishka.py) and [archive](../tools/test_field_notes.mjs).
