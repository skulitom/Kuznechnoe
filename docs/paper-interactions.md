# Paper interactions in Tuesday Again

**Take a sheet with E and inspect it with R.** Close Inspect with **R** or **Esc**. Press the sheet’s quick key or an empty slot’s number to put it away. Use **F** to turn a sheet over. Double-click or double-tap the small print for a closer look. Drag to move the magnified sheet. Double-click or double-tap again to fit the same side. The wheel, pinch gesture and zoom buttons also work.

The bulb (**L**) changes the light in Inspect. Raised edges catch side light on 3D objects in either mode. On paper it brings up faint ink from the other side once that face has been read. It never operates the flashlight in the walk. **Home** resets the view. On a controller, **X** changes the light on a sheet and **B** steps back through the folder, comparison and inspector.

Open **Papers** in Inventory or select the folder icon while inspecting a sheet. The [folder](../src/paperIndex.js) groups sheets by subject. **Unread** filters the list to papers with an amber dot (front) or curved arrow (back). A bulb marks two papers that can now be compared. It disappears after the match and leaves the unread count alone. A new stamp or comparison can make a side unread again. Older saves start with no sides marked as read.

Browsing the list leaves clues undiscovered. Choose a title to inspect it. Use the arrows beside the name, `[` and `]`, or **Page Up** and **Page Down** to browse the full inventory, including individual sheets. On a controller, use **LB** and **RB**. Inspecting a paper from Inventory, Objectives or Field Notes leaves the player’s hands alone. The hand button in Inventory holds or stows that sheet.

## Give the service an address

The printer in the study at 4 Novostroyek is idle. The first lead comes from an envelope outside.
Follow the duplicate to the unplugged television. The correct channel shows a blank return
address and a drawing of that sheet over a printer tray. At home, **Feed the duplicate** registers
the machine. Now choose **Take fax**. Inspect the original mark and both stamps. An optional
perforated railway strip at the bottom can be pinned beside the TV in the computer room.

- [The printer](../src/mineToken.js) and [walk actions](../src/main.js) recheck the target. A failed pickup leaves a loose sheet available. The [tray](../src/worksTray.js) can hold more than one delivery.
- [Paper IDs](../src/paperPlan.js) and [pocket](../src/pocket.js) distinguish loose sheets from evidence of a transaction. The addressed fax keeps its shortcut. Other papers share one [inventory](../src/items.js) slot and take no [pack capacity](../src/lostPlan.js). The addressed fax stays in the folder across dawn. Daily accounts and mail notices expire. Earned papers follow the player's receipt, ticket, discovery or other saved record. Explore has no story folder.
- [Stock sizes](../src/paperStock.js) are shared by the printer, [hand model](../src/paperHand.js) and inventory portrait. Each [grip](../src/carryHand.js) reuses a canvas for [printed forms](../src/paperPrint.js) and [town illustrations](../src/paperVignettes.js). The printer records how far the page has moved. The hand meets it there, turns it towards the player, then lowers it without blocking input. Reduced motion goes straight to the resting pose.
- [The inspector](../src/paperView.js) selects [fax](../src/faxArt.js), [claim](../src/claimPaper.js), [travel](../src/travelPaper.js), [works](../src/worksPaper.js) or [town](../src/townPaper.js) artwork in English or Russian. In hand, pictures and personal pencil strokes help identify a sheet. Inspect reveals the words and measurements.
- [Reading a face](../src/paperReading.js) can reveal a clue. Spending a ticket, posting an envelope or operating the press takes a separate action. The inspector offers actions for the held sheet only. A machine or desk checks the location again.

## Interaction map

Jump to [home and the first delivery](#home-and-the-first-delivery), [post and travel](#post-travel-and-summits), [quarry, power and anomalies](#quarry-power-and-anomalies), [wall notes and town objects](#wall-notes-and-ordinary-town-objects) or [records and controls](#records-and-controls).

### Home and the first delivery

| Where | Player action | Progress and limits |
| --- | --- | --- |
| [Notepad](../src/notepadPrint.js) in the study | **File → Print…** or **Ctrl+P**. Pick one page of the document or selection. Collect it with E and inspect with R. | The printer accepts a job when powered and free. Each player has a private tray and one personal [printout](../src/homePrint.js). Inspecting a fresh sheet counts the date printed in its footer. Replacing it changes that page. Dawn clears both. Saved files stay on the computer. |
| [Bin envelope](../src/claimDesk.js) and [pencil](../src/pencil.js) | With the envelope in hand or in a pocket, press **E** at a lid for **Mark and send**, or hold **E** to inspect it. | The pencil opens. Posting consumes the envelope and keeps the drawing. |
| [Duplicate at another lid](../src/claimDesk.js) | Take the matching duplicate from a different lid. | Inspect it to record the find. Turn it over for the sketch. The pencil line survives reload. |
| [Unplugged TV](../src/claimDesk.js) and [lamp carbon](../src/deskCarbon.js) | Tune the set to the mark on the duplicate. | A blank return address. The next visit after registration shows the room and the lamp. |
| [Signed fax](../src/faxArt.js) | Choose **Feed the duplicate** at the printer or from the held duplicate there. | Take the fax. Inspect to read it. The stamp on the desk copy responds to the lamp and a friend's torch. |
| [Railway strip](../src/wallCalendar.js) | Hold the fax and inspect it in the computer room. Pin the calendar or leave it for later. | Only a pinned calendar can answer a spoon or take a train across the wall. |
| [Two watermarks](../src/doorOverlay.js) | After feeding the printer, inspect the duplicate and the 06:00 tracing in either order. Use the bulb on either, then **Overlay** (C). Slide the crosses into the rings with a drag, arrows or D-pad. | Matching puts the tags on the handles and adds a flashlight observation. **Separate** or Esc restores the previous view. Both sheets stay in the folder. |
| [Cupboard and porch tags](../src/carbonDoorView.js) | Knock, illuminate or pull the attached tag. | The lit doorway still checks the insert. The tag stays on the handle. |
| [Second printer sheet](../src/mineToken.js) | With the marked reply in hand or in a pocket, press **E** beside the printer for **Lay on desk**, or hold **E** to inspect it. | Lift the fold there. The object underneath has its own pickup. |
| [Morning earnings](../src/quarryShift.js) | Take the dated statement. Inspect the rows and bonus. | Dawn replaces it. Reopening it makes no payment. |
| [Mail notice](../src/mailNotice.js) | Take the collection notice from the tray. | The notice uses current parcel records and distances. Collection stays at the bin. |
| [Calendar leaves](../src/wallCalendar.js) | Tear off a leaf to hold it. The second leaf has a wagon sketch on the back. Scratch a line on the [granite sample](../src/loadHatch.js) and check both faces after dawn. | With the insert worn and a quarry rubbing, a marked train caught before 07:15 can take its passenger to Bench 7 once that day. Board at the pin or from the held page in Inspect. |
| [Proof copy](../src/pressSiding.js) | Follow the spilled stone from the sample hatch to the yellow ring. Ride the freight to the bend, or walk there. Pull the lever on the press. | An envelope unless you fed the duplicate to your printer. After that, a miniature study unfolds over your granite scratch. Only a personal pull records it. A jammed control leaves its own sketch and a way back when the matching evidence arrives. |
| [Where you leave it](story.md#where-you-leave-it) | Fold the graphite strip under, punch both times and try the little chair. Pull the lever to send it. | A signed order puts one slip on your own chair at dawn. A second order replaces the pending one. |
| [Chair slip](../src/roomCard.js) | Read it on the backrest. Click, tap or press F to turn. R or Escape closes it. | The back records your version and permits a fold to the press. Step on the printed quilt to go home. Both journeys check the insert, your health, your hands and the landing. |
| [Salvage packets](../src/threadLine.js) | Check the red thread across the open back of Vintik’s TV. | The component is still the pickup. |

### Post, travel and summits

| Where | Player action | Progress and limits |
| --- | --- | --- |
| [Sample under the lids](../src/binReply.js) | Watch the timed example move between lids. | The crew sees the same cue. Only personal deliveries enter the folder. |
| [Collection timetable](../src/collection.js) | Send, reclaim and cancel at the bin. | The timetable, capacity checks, luggage and express service stay together. |
| [Mining receipt](../src/routeSlip.js) | Read the slip from an overnight parcel to see the recorder, bearing and cairn. Inspect the back for the seating plan. With a map available, **Lay over map** frames both routes. The two lines show through the dark map until the recorder or route is known. Hold the slip to show them again. | The front shares the route. Only a reader of the back gets the dents and the school drawing. Each person earns a receipt. |
| [Class 6B](../src/rollPage.js) | Lay the plan on the school notebook. Move the chair and switch the lamp. | With an insert and a personal signature, the matching shadow offers a trip. Choosing the seat records the observation. The paper stays with you. |
| [Postmarks](../src/postmarkDesk.js) | Inspect the prints together. Turn over the night postmark for its clue. | Align the prints under a lid with the required equipment. |
| [Freight return tag](../src/freightRide.js) | Hold the label and inspect the parcel details. | Cancelling leaves the tag in hand. Boarding spends it and leaves luggage and postmarks alone. |
| [Station trays and boards](../src/railwayLead.js) | Pull the perforated ticket from either tray. Hold it to the nameboard for the [alignment puzzle](../src/ticketSlide.js). | Return to punch it. The same ticket becomes a permanent pass. Objectives retains the rides. |
| [Coach 01](../src/seatSlip.js) | Flip the completed pass. The two time punches track the prints on opposite sides of the carriage window. | Pair the prints for a personal return stub. The first eligible station ride from Objectives holds the boarding spot through one dawn. Return from the window on the platform, by touch or with the pass in hand. |
| [Luggage check](../src/luggageCheck.js) | Take the tag at the window when eligible. | The extra bay and [pack tag](../src/packTag.js) keep their own delivery controls. |
| [Summit notebook](../src/notebookPage.js) and [insert](../src/routeSlip.js) | Take a personal copy of the folded insert. Read it in Inspect. | The shared book stays open for signatures. The receipt and the blue copy work in either order, even with two different readers. |
| [Summit drawings](../src/summitSketch.js) | Rub the [dents](../src/graphitePage.js) on the loose slip at a tin and take the tracing. | The reverse keeps the trail and bearing from that tin. A matched pair reveals a recipe. Friends each keep their own. Explore still uses the old riddles. |
| [Stamp desk and pass](../src/routeSlip.js) | Pay at the desk and hold the updated pass. | One pass records all earned stamps. Permanent map stops remain available. |

### Quarry, power and anomalies

| Where | Player action | Progress and limits |
| --- | --- | --- |
| [Green work-order box](../src/quarryShift.js) | Take the order and inspect the route drawing. | Opening the box requires a stamp. Reading shares the lead with the crew. |
| [Bench scales](../src/quarryShift.js) | Take a rubbing after dawn. Turn it over for a stamp from wagon 61543963. | The [ring](../src/tare.js) and the plate stay at the scales. Each traveller keeps their rubbing, including after the ride. |
| [Return fax and stub](../src/benchTicket.js) | Inspect the fax and tear off the stub. | Board at an active bin. Only a successful ride punches the ticket. |
| [Meter strips](../src/quarryShift.js) | Align the strips at the meter. Inspect the new strip for the home printer stamp. Turn it over for the contacts and two phones. | The live [relay](../src/feeder.js) stays at the meter. Connecting it can reveal the same pair. |
| [Waybill](../src/quarryShift.js) and [carbon reverse](../src/shiftCarbon.js) | Take the waybill. Inspect the front and turn it over to find the marks. | The wheel printed beside the gain in grams matches the one on the siding press. The three marks belong to the press at home. |
| [Device rubbings](../src/inspectionMarks.js) and [counterfoil](../src/shiftCarbon.js) | Rotate and enlarge the devices. Fit their tracings at the press and take the printed counterfoil. | The refund happens once. Turn the counterfoil over to read the exchange. |
| [Map carbon copy](../src/carbonStop.js) | Inspect the copy to check the destination. | Using the worn map spends the single return. Removing a copy clears its record. |
| [Thermal hatch coupons](../src/thermalHatches.js) | Receive the stamped coupon on redemption. | The two halves share one sheet. Each hatch pays once per player. |
| [Anomaly slip](../src/loopDesk.js) | Align the print at a trace and choose **Take slip**. Carry one sheet for the echo, station, scales and fold. | Site punches accumulate. Turn over the slip for comparisons already made. Longer field notes are optional. |
| [Exchange field slip](../src/pickerView.js) | Inspect the call log on the back of the exchange board. | The [close view](../src/instrumentPaper.js) follows the season and Stepan's activity. |
| [Yard wiring card](../src/yardTag.js) | Aim at the centre of the card for a close view. | The meter still responds outside the card. The diagram stays beside the switches. |

### Wall notes and ordinary town objects

| Where | Player action | Progress and limits |
| --- | --- | --- |
| [Four pinned sketches](../src/notePlan.js) | Inspect the landing, mailboxes, duty room or yard sketch. Choose **Take tracing**. | A copy goes into the folder. The pinned page stays available to others. |
| [Eight wall inscriptions](../src/wallScribble.js) | Read the writing on the stairs, by the ticket windows, in the hall, at the shed or in the ruins. | The first [reading](../src/readSketch.js) changes the writing in the ruins the next morning. [Draw a reply](../src/chalkReply.js) there. Rub it out before dawn to start again. After dawn the copy survives on the stairs. |
| [Two torn fax strips](../src/writerFax.js) | Unfold one by the tally marks and one opposite the spoon. Slide the two edges into register. | After the first chalk copy, either wall can come first. The joined print stays with the reader, separate from the opening fax. |
| [Missing-cat posters](../src/posterPlan.js) | [Tear](../src/posterPlay.js) a [strip](../src/stripHand.js). The cat's portrait is on the front and the description is on the back. | Nine designs cover ten placements. The two Tishka posters refer to one cat. |
| [Tishka's owner](../src/tishkaNotes.js) | Examine the three marks and meet Tishka. [Draw the route](../src/tishkaPoster.js) on either poster to leave word. | Collect the note tucked behind it. The reverse shows the tin and cup. Friends can share clues and each leave a mark. Explore keeps the phone reply. |
| [Train route diagram](../src/railDiagram.js) | Zoom and pan the map in the carriage. | The diagram remains mounted. |
| [Street banknotes](../src/roublePlan.js) | Pick up cash. | The wallet handles payment and a failed save. |
| [Exercise book and paper planes](../src/exerciseBook.js) | Fold and throw a page from the held book. | The supply counter belongs to the book. |
| [Windblown handbills](../src/streetPaper.js), [shop receipts](../src/marketCheckout.js) and signs | Read the scenery in place. | These objects have no story reading action. |

### Records and controls

| Where | Player action | Progress and limits |
| --- | --- | --- |
| [Inventory](../src/phone.js), [quick keys](../src/pocket.js) and [Inspect](../src/inspectHeld.js) | Select a paper to hold or examine. The folder has a shared shortcut. | Cycling in Inspect leaves the held item and shortcut alone. Papers cannot be sold or dropped. |
| [Objectives](../src/daySheet.js), [claim notes](../src/claimDesk.js) and [tracker](../src/questTracker.js) | Active leads [link to owned sheets](../src/paperLinks.js). | Pinning, bearings, travel and live status remain on the phone. |
| [Field notes](../src/fieldNotes.js) and [notebook archive](../src/notebook.js) | Open the original from a saved observation, even offline. | If the sheet expires the observation keeps its text. Shared progress cannot create personal evidence. |
| [Ledger and bottle-return slip](../src/craftJournal.js), [recipe cards](../src/recipeBox.js) and [cat diary](../src/catDiary.js) | Use their own pages. | Totals, recipes and replies depend on live state. |
| [Computer files](../src/desktopFiles.js), [day change](../src/dawnNote.js) and [co-op status](../src/waitingNote.js) | Use the computer or session screens. | Editing, saving and multiplayer controls stay on those screens. |

## Regression checks

[Switching panels at the quarry](../tools/test_paper_cursor.py) goes straight from a shift order to Inventory, the phone or another inspection. The cursor must stay free while reading. Closing the last panel restores mouse-look only if the walk had it before the first panel opened.

[Local printing](../tools/test_home_print.mjs) covers private text, wrapping, save failure and the roller mark. [The study walkthrough](../tools/test_home_print.py) prints a recipe, changes the page and checks the next morning. Add `--friends` to have two players use the same computer and printer.

[Folder tests](../tools/test_paper_folder.mjs) cover personal saves and grouped slots. [Index tests](../tools/test_paper_index.mjs) check the filter and both languages. [Read markers](../tools/test_paper_reading.mjs) cover changed sides, failed writes and dawn. [Gesture tests](../tools/test_inspect_view.mjs) cover zooming, panning and turning. [Travel tests](../tools/test_travel_paper.mjs) check that reading does not spend a ticket. [Instrument tests](../tools/test_instrument_paper.mjs) check how to aim at fixed cards.

- First fax and morning sequence — [pickup](../tools/test_paper_pickup.mjs), [hand and portrait framing](../tools/test_paper_hand.mjs), [printer](../tools/test_printer.mjs), [first delivery](../tools/test_bin_route.py), [objectives and inventory](../tools/test_quest_tracker.py) and [co-op](../tools/test_crew_paper.py).
- Two readers — [one player reads the receipt and the other reads the cliff copy](../tools/test_crew_route.py). Each keeps separate papers and page turns.
- Other routes — [postmarks](../tools/test_postmarks.py), [summits](../tools/test_ridge_route.py), [railway](../tools/test_railway_lead.py), [quarry](../tools/test_quarry_shift.py), [power](../tools/test_thermal_hatches.mjs) and [anomalies](../tools/test_loop_desk.mjs).
- Final delivery — [press](../tools/test_room_proof.mjs), [slip](../tools/test_room_reply.mjs), [crew](../tools/test_crew_room_proof.py) and [the whole trip](../tools/test_tuesday_journey.py).
- Town and records — [wall writing](../tools/test_read_sketch.mjs), [posters](../tools/test_posters.mjs), [Tishka on the stairs](../tools/test_tishka_poster.py), [Explore](../tools/test_tishka.py) and [archive](../tools/test_field_notes.mjs).
