# Tuesday Again · Снова вторник

**Story script for writers, level designers and developers. Full spoilers, including puzzle solutions.**

Start with [the first three mornings](#the-first-three-mornings) and [the first delivery](#the-first-delivery).
After that, follow [mining](#mining), [power](#power) or [railway](#railway) in any order.
Bring all three together at [Where you leave it](#where-you-leave-it). The [return call](#the-return-call)
is another possible stopping place. The [draft scenes](#draft-scenes) are unbuilt.

This is a script for things players can do. Scene descriptions are directions for the team. Only words
that actually appear on a prop, in dialogue or in the interface belong on screen. For the technical
background see the [handover](handover.md). For routes, influences and playtest questions see the
[level design notes](level-design.md). For current behaviour follow the links beside each scene.

## What stays true

Every morning is **Tuesday, 14 June**, even in winter. The players remember. A few objects behave as if
they remember too. A quarry dispatch, a municipal collection service and a railway timetable each account
for the same missing stretch of time in their own units. Leave room for different explanations of who
runs the place, what they are preserving, and whether anyone is still at the other end.

- Start with ordinary household business. A teaspoon has to sound familiar before it can sound wrong.
  Keep the technology at home in Kuznechnoe. A hinge, a clip or a piece of carbon paper can do something
  outrageously futuristic. Let the owner use it to solve an everyday problem.
- Use the cheerful domestic inventions of the old *House of Tomorrow* cartoons as a guide to timing.
  Show the inconvenience, demonstrate the ingenious solution, then let the player spot the absurd
  consequence. Keep the unease in the pauses. The televisions have their own business in town.
- Give the player a chance to make a prediction, leave the room, and come back to test it. A drawing
  made by the player is better evidence than a stranger's explanation. Keep a second way in for people
  who missed a sound or walked out early.
- Earn each objective through a find, an action or a conversation. Keep it brief. Let the System speak
  like a tired municipal clerk who has processed this particular impossibility before. Put the joke on
  the paperwork. Give Grandma and Stepan their own interests.
- Follow what is in the player's hands. At a bin, a signed summit copy takes precedence over trying
  express delivery. At the duty desk, focus on the new strip. Read its face and the trail leads
  home. Turn it over and there is something else to try right here. Keep the other leads in the phone
  where a player can pin one. A completion tick should help explain the current investigation.
  Sharing tea is a separate invitation from the knock at the bins. At the garages,
  a crew's rocket lead and the contacts on a spare capacitor belong to separate devices.
  Try holding the Forecast there, then putting it away.
- The boundary stays in place, including after any ending and in Explore. It follows the actual
  [walkable edge](../src/outskirts.js) with its road and path extensions. Every new route opens inside it.
  Keep the cause, the people responsible and the meaning of the last scene open to interpretation.

The System files this [notice](../src/main.js) after a successful carbon return.

> Original delivered. Duplicate destroyed for your safety.

## The first three mornings

**Playable.** These are opportunities. A player can spend an entire day by the lake. No missed breakfast,
blast or train should prevent them from picking up the story later.

### Morning one · An ordinary Tuesday

**06:00, computer room, 4 Novostroyek.** Clear summer morning. In co-op everyone wakes together, up to
two on the bed and two on the floor. The flat is just home. There is no errand waiting. The desk
light works, the printer is idle and the computer keeps the same time as the phone. There is space
on the wall beside the television. Leave it bare. Stay indoors all week if you like.

**Rule for the flat.** A real household object has its ordinary place and use. Add a story effect
only when a player can point to the action that brought it home. A friend's work outside, the
number of mornings and a glance at the desk never register anyone with the collection service.

**One clean sheet.** Someone left a blueberry pie recipe in My Documents. Print it from
Notepad, or type up a shopping list. Three short pulls, then a page in the tray. A nick in
the roller leaves a crooked fleck of ink three times down the right edge. It's been doing
that for years. Put the page in your pocket. Leave it there. The printer goes quiet.

Everyone starts in a striped summer T-shirt, trousers and canvas trainers, with bare hands and head.
The coat rack by the front door holds each player's jacket, gloves, boots and hat. Taking them is
optional and puts them in pockets. On older saves the rack holds the two summer pieces instead.
The player chooses what to wear, even when the season changes.

**Kitchen.** Grandma has made enough tea and food for the people here. The study door is clear.
By the kettle, she stirs her own glass and looks out at the yard. Two little taps on the rim.
She spends time with the cat, tends a farm on her phone, sometimes goes foraging and sleeps in Nyusha's
room at night. Nobody owes her a conversation. Unclaimed plates follow the current season, even if someone changes it during breakfast.

| Spring | Summer | Autumn | Winter |
| --- | --- | --- | --- |
| Borscht | Pancakes | Stuffed peppers | Olivier salad |

**How do you take it?** A full glass is just the right size to hold under the china sugar bowl.
Take a lump or two with the free hand. Watch it drop, listen for the clink. The first sweet sip
quickens the walk for ten seconds per lump. You can pack a full glass for a hill. It belongs
to whoever is holding it, even at a table laid for four.

Nobody comments. Only a worn insert can remember the first sip of a fresh glass. Plain tea at
the table counts too. Sweetened tea still counts if you took it for a walk. A glass left untouched
says nothing. See [the last delivery](#where-you-leave-it).

[At the table](../src/teaPlay.js) · [First sip](../src/firstAid.js) · [Sharing](../tools/test_tea.mjs)

**A corner for Grandma.** Her recipe was in the computer all along. Solnishko sells flour.
Two handfuls of blueberries in the little pan make a square pie. Four pieces, four corners.
Hold the berries at the stove, hold **E** there to choose the pie from your groceries,
or try the berries with flour in Inspect. You can make it without ever reading the recipe.
Give one to a friend, or keep one for a dark walk.
The berries still help you see at night.

Offer a whole piece to Grandma. Hold **E** to choose a packed slice alongside a greeting, a
toast or showing her a device. A toast costs no tea. She puts out her hand for the pie, takes
three small bites and nods.
She gets a corner. Once each morning is enough from any one person. Nothing goes on the
checklist.

[The tin](../src/berryPie.js) · [The shopping trip](../tools/test_berry_pie.py)

**The last of the milk.** It went into the pancakes. Round the corner of the stove, a
blue-and-white carton stands beside the tied bag. It was there in the original flat.
Take it on your way out. You can cut it up for a belt pouch. The idea waits in the
crafting book for anyone who opens it.

**Downstairs.** A hand goes out over the bin. Cardboard hits metal. The hand comes back
empty. There's a corner of cream paper caught under the lid. Do you reach in again?

The envelope is there either way. **E** bins the carton in your hand. Hold **E** to reach
for the envelope instead. You can still bin spare empties with the letter in hand.
Leave the carton at home and Grandma never asks about it.
A friend can take their own turn. After the service starts paying, an empty is worth
five roubles. Across the square there's a television by a row of bins. On another landing
somebody's been writing on the wall. Nobody tells the player which way to go.

[The walk with the carton](../tools/test_home_carton.py) · [The first delivery](#the-first-delivery)

**Paper controls.** Press **R** to inspect a find and **F** to turn it over. The signed fax keeps
its own shortcut. Other sheets share the **Papers** slot. The folder in Inspect has an **Unread**
filter. A curved arrow means there is still a back to read. Browsing leaves the player's hands
alone. Use `[` and `]` to browse the inventory, then the hand icon to hold a sheet. The
[paper interaction map](paper-interactions.md) tracks each source, record and control.

### Morning two · Leave something behind

The sound in the kitchen is familiar. Was the table already marked by a wet glass yesterday?
The phone can settle the date. Someone who stayed in the flat can notice a repeat without the game
spelling it out. Someone who sent for a reply has another way to compare dates at the printer.

If you chose to hang up the railway calendar, the red 4 has a chip missing. Tear off a page. The
one underneath has the same chip. Compare an early tear with a late one. Pinned leaves keep the
train as it was at the instant of the tear. Anyone who missed yesterday's departure can catch it
on a later Tuesday. The second leaf has a freight wagon on the back. See [the granite run](#the-granite-run).

Go around the back of Vintik's discarded television. In the opening left by the missing panel,
a packet of resistors hangs on red thread between the pins. The paper stays torn once taken.

### Morning three · The answer comes first

With the calendar up, the knock comes before the two taps of the spoon. The answering page moves.
Watch Grandma instead. Wave with **V** just as she is about to tap. She puts the spoon down to wave back.
The glass stays quiet. Listen to the wall. A friend can wait by the calendar while you try it.
If the railway strip is still attached to the fax there is nothing on the wall to answer.
Three torn pages leave a comparison on the wall. An empty wall stays quiet. Another packet on the
back of the discarded set holds a transistor. Ferrite follows on morning four.

Once the date has been recognised, fit the resistors and then the transistor to a worn watch.
The unmodified day lasts 15 minutes of play. The two upgrades give 30 and 45 minutes. The best
worn watch among active companions sets the pace. Walking and NPC motion keep their ordinary speed.
Show the hour on the phone. Raise the watch with **T** or tap the face in the watch slot.
The small marks below the digits give way to two bars, then three. Watch the light
travel between them. A whole minute waits for it to come around. The notebook records
each rhythm only after watching a full cycle on the wrist. Let someone with the second
upgrade join someone with the first. A third light appears between the first player's
two bars. Have the visitor put their watch away. The minute stays the same.

### Cues for staging and testing

| Town time | What repeats | What can be tested |
| --- | --- | --- |
| 06:14 | Grandma taps her glass by the kettle | The taps at 1.12 and 1.45 seconds need her spoon in hand. Only a pinned calendar answers, starting at 2.12 on day two, then at 0.45 from day three. |
| 07:15 | The train on a pinned calendar departs | Removing the leaf first saves a train. Waiting leaves the little station time exposed. |
| 08:30 | A series of knocks passes between lids near the old TV | A sample slip ducks under one lid and appears under the next. Late arrivals can see it there until they post a drawing. Mail itself arrives at dawn. |
| 10:00 | The quarry fires. A glass rattles in the flat. | After registration, the printer carbon under the lamp slips farther out. A late visitor sees it there. |
| 12:20 | The supply dips | Watch the ink darken as the lights dim. Power never cuts out during this dip. |
| Midnight or sleep | The crew wakes at home | The hour returns to 06:00 and the weather clears. A complete Forecast lets the crew keep the season. The date still says June. |

Reading a date on two different mornings is personal evidence. A player can tear a page, check the
phone or read dated paperwork. Printing the recipe again and inspecting the new page works.
The printer stamps the date below the player's own words. The preview stays on the computer.
Walking past the calendar, hearing a knock or seeing a friend's progress doesn't count. Reading
an old fax again supplies no new date. No countdown or announcement of the loop.

[Clock](../src/storyClock.js) · [The watch face](../src/wristView.js) · [Fit both parts](../tools/test_watch_rate.py) ·
[Wear different watches](../tools/test_crew_watch.py) · [Weather at dawn](../src/conditions.js) · [Routine](../src/townRoutine.js) ·
[Calendar](../src/wallCalendar.js) · [Thread](../src/threadLine.js) · [Breakfast](../src/teaPlan.js) ·
[Grandma](../src/grandmaPlay.js) · [Interrupt her](../tools/test_town_routine.mjs) · [Three mornings test](../tools/test_recurring.py) · [First outing, solo and together](../tools/test_first_outing.py)

### Damp paws

**Playable, optional.** Someone has taped a missing-cat poster to the maroon door by the
entrance. The strips say *Tishka*. The grey cat went out of the flat and turned **up** the
stairs. Most visitors will be going down.

There are damp prints on the porch. A twist of red wool catches on the rail at the top
of the first flight. Between the third and fourth floors there's a wooden spool by the
radiator. Little tooth marks. Go all the way up. Tishka has had a busy morning.

Each find goes into the album. Friends can take different flights. Everyone has to meet
Tishka themselves. Anyone who went straight to the cat can follow the same trail down.

> The porch poster still says “Missing”.

Either copy will do, including the one across town. Join the marks on the drawing of the
nine flights. Start from either end. Backtrack to take out a stitch. A folded piece of
paper peeps from behind the poster. Write **Found!** next to the route. Both copies now
have the stamp. Keep the little thank-you note and turn it over. A tin and a cup make a
whistle.

> I called one. All the others came.

Try calling a street cat you've met from the album. The whistle carries eighteen metres
in the open. A second tone carries thirty-two. Nothing about this errand registers the
printer or turns up in the main objectives.

[On the stairs](../src/tishkaPlan.js) · [The poster](../src/tishkaPoster.js) ·
[Two searches](../tools/test_tishka_poster.py) · [Marks and thread](../tools/test_tishka_trail.mjs)

### Somebody else is counting

**Playable, optional.** One flight above the flat, someone has written that they hid the spoon.
It still taps twice. In the station waiting room the same hand insists both passengers sat in the
writer’s seat. In the substation corridor the writer is awake here and asleep at the other end of
the line. On a shed by the lake they burned June and found the fourteenth in the ashes.

The same hand has covered a concrete wall in the forest ruins, in the blind bay by the old
fire scar. Two crushed cartons, a blanket, a pillow and three open tins lie underneath. Follow
the hiss or the amber dial of a transistor set. Each morning there are two fresh cuts in the
count. When the slab fills up the writer works back over the old grooves.

Above the blanket the writer swears they cut one line and woke to two. On the second
Tuesday, another line under the spoon points to a radio with no batteries. Read any of
these marks with **E**. The next morning, look beside the count. The writer has recorded
the place and town time of that first reading. Friends can compare what their walls say.
If nobody has caught the reader yet, the third Tuesday brings a line about a light in
their window instead. It changes the morning after their first reading.

**Answer in chalk.** A broken piece of blue chalk lies on a rag beside the tins. Read
the message with your time on it and draw beneath it. Undo a stroke, or rub the whole
thing out and try again. Leaving the close-up without choosing **Leave until morning**
discards the draft. A drawing wiped before dawn never leaves the ruins.

After a dawn the tally keeper has left directions above the blanket. On the landing
opposite the spoon, two muffled taps accompany a copy of the drawing, down to the last
wobble. “Copy destroyed. That’s what they told me.” The System says something similar
after a carbon return. Either discovery can come first.

Rub the original off the concrete now. The chalk smears, the eye reappears and the
copy stays put. Sleep again. Chalk dust has settled beneath the drawing on the stairs.
“You rubbed it out. It snowed in my room.” Each reader gets one exchange per save.
Missing a sound or a morning costs nothing. The reply stays on the landing.

**Between the stamps.** After that first copy appears, unfold the torn fax strip below
the inscription on the landing. The blue receipt says **05:59**. The other half is
above the blanket, under the inscription by the tally marks. The red postmark says
**06:01**. Each points to the other. These are the writer's strips. The player can start at
either wall without ever having received a fax of their own.

Move the right half up or down until the torn edges meet. A registration circle closes,
the two pieces of the player's drawing join and an impression appears in the middle
at **06:00**. A knock. “At 06:14 I knock first. One tap could be the pipes. Two means
you’re home.” The drawing shows a railway calendar. With it on the wall from the third
Tuesday onwards, listen in the study. The paper answers before the spoon.

“My four is chipped in the same place.” With the fax
joined and the calendar pinned, the knock leaves your chalk mark beside **June**. It
follows today's leaf onto its pins. Come home late and it will be waiting. At dawn
it disappears from the old sheet. The next knock puts it on the new one. The train
and any tracing under the date stay where you left them.

Each reader keeps their own impressions through sleep, erasure and reloading. Open the
joined strip at either wall. No paper is taken from the printer or from another reader.
It supplies neither evidence of the date nor an objective.

**Six keys.** The last line on the joined fax suggests tapping back on the radio. Aim
at the little transistor set beside the blanket and press **E**. The scale runs from
**05:59** to **06:01**. Press down any of the six keys for a knock and leave the
others up for silence. **Listen** plays the pattern from left to right. **Leave until
morning** saves it with the time on the town clock. Change it until dawn, or close
the set to discard the unsaved changes.

Listen to the pinned calendar at **06:14** next morning. After the knock and the space for
Grandma's two taps, the paper plays the player's rhythm. The first key falls in the space
the answer occupied on Tuesday two. The leaf lifts with each knock. Six circles appear below the date,
filled where a key went down. A late visitor can still read them on today's leaf
on the wall or in Inspect. Listening at the radio always works, even after the
keys have stuck.

Return to the ruins. A teaspoon lies tucked in a folded rag beside the pillow.
Inspect the set to read the reply. “I heard you at 05:59. The keys went down at
[the time you left them]. I wrapped the spoon in a rag. The glass still rang twice.”
Friends can compare the times and the knocks. Each player keeps their own signal
through later mornings, including after erasing the original drawing. The exchange
works alone. It grants no date evidence and adds no objective.

[Radio keys](../src/writerRadio.js) · [Timing](../src/townRoutine.js) ·
[Through dawn](../tools/test_writer_radio.py) · [Saving](../tools/test_observer.mjs)

[Sleeping spot](../src/observerView.js) · [Radio](../src/observerRadio.js) ·
[Marks and props](../tools/test_observer_props.mjs) · [Hearing test](../tools/test_observer_radio.mjs) ·
[Reader and reply](../tools/test_observer.mjs) · [Chalk](../src/chalkReply.js) ·
[Torn fax](../src/writerFax.js) · [Alignment test](../tools/test_writer_fax.mjs) ·
[Play through the mornings](../tools/test_recurring.py) with `--observer` or `--chalk`

Look for four upright strokes crossed by a long slash. The marks stay through dawn. The writing
follows the reader’s language. **E** brings the original strokes and a transcription close, with
no timer or objective. These inscriptions give no date evidence. Leave the writer unnamed.
The four squared sheets elsewhere offer a tracing. Only the dated sketch counts as a date reading.

[Locations and words](../src/notePlan.js) · [Handwriting](../src/wallScribble.js) ·
[Rendering test](../tools/test_notes.mjs) · [Reading test](../tools/test_read_sketch.mjs) ·
[Objectives test](../tools/test_quest_tracker.py)

## The first delivery

**Playable. The bin service is the tutorial.** The player supplies the evidence.

1. **Under a lid.** Coming down the front steps, the nearest bin faces away. A seal peeks up over
   its far rim. The same trick works at other lids. Taking the envelope earns the first small
   question. A pencil is tied to the bin. With the envelope in hand or stowed, use **Mark and send** at
   the lid or from Inspect there. Choose a moon, a pine or a fish. Draw something crooked beside it
   if you like. A knock comes from somewhere else.

   Come down the lane and turn the wrong way. As another lid comes into view it kicks twice.
   The second kick lifts a piece of paper with your mark. Walk on if you like. Every lid except
   the one you used can answer. The paper stays visible if you missed the sound. Once a morning
   is enough for the knock.
2. **The duplicate.** Try a different lid. Look at the copy and see every wobble. A paw print
   marks the folded corner. The notebook can remember this much without the drawing, even
   after the insert comes out. Turn it over for a second observation. There's Vintik on top of a television, the row of bins
   and the Solnishko stamp. Only seeing this side puts the sketch in Objectives. Anyone who
   recognised the spot can try the set as soon as they see their own mark.
3. **The unplugged set.** Turn the knob until its symbol matches the paper. A test picture resolves
   into a printer. A sheet with the player's symbol dips between its rollers. Along the bottom,
   **Return address ____**. There is no view of home. Leave the channel open for as many mornings
   as you like. The printer still only prints what you ask it to.
4. **Self-addressed.** At the study printer, choose **Feed the duplicate** or do it in Inspect
   with that paper in hand. The blue copy goes in. Its backing flies out and skims over the
   keyboard, coming to rest under the lamp. The button shimmers. Three strokes feed out
   a different sheet. This is the first time the service has a route back. It uses whichever
   machine took the player's mark. Here that happens to be the one by the bed. The same route will
   bring the reply, earnings, lost property and dispatch copies home.
5. **The fax.** Take it and look close. There is your own drawing again, this time beside **Home, 4 Novostroyek**.
   The drawing is personal, even if four people use this printer. The two stamps read **05:59
   Received** and **06:01 Posted**. The first copy stays with the player. A strip below the perforation
   bears a train and the red 14. Pin it to the study wall from Inspect, or leave it attached. A
   folded reply waits for the next morning, or arrives straight away if the date has already been
   confirmed on two separate days. Reading the signed copy matters in either case.
   The same crooked flecks run down both deliveries. The blue duplicate from the bins is clean.
6. **An optional experiment.** Before collecting the token, go back to the set. Now there's a picture
   of the computer room at **Tue, 14 Jun 05:59**. Printer on the left, two speakers, a biscuit
   on a saucer by the white lamp. Press the lamp in the picture. Its real bulb lights
   at home. The impression left by the feeder carries the player's own symbol and pencil line.
   In the dark its stamp is blue **05:59**. In the light it is red **06:01**. The broadcast clock
   never moves. Let a friend at home switch the lamp back. The lamp is shared. The drawing stays
   personal. A partner who stayed home can help with a torch without getting a delivery.
7. **Second sheet.** With the reply in hand or stowed, choose **Lay on desk** at the printer or from Inspect
   there. Lift the folded corner. The second date reading can happen right here. Something metal
   clinks against the desk. Pick up the mine token marked **7–20**. Operate the catch on the
   model in Inspect. Beneath the cover, a tiny copy of the player's envelope mark next to
   three gold tracks. Look closely at the fork in the long one. The ear engraving suggests
   a place for the insert. The player decides when to wear it.
8. **The first sync.** The phone keeps a notebook. Discoveries come from use and evidence. The link
   brings out a previously invisible stamp on the back of the ordinary watch. With the insert
   removed the last sync is still readable. The next morning provides a way to recover a lost
   token at home. A friend can demonstrate the route without consuming anyone else's copy.
9. **Back to the set.** The brass has the number from below the tuning knob. In the
   reader on top, the three tracks under the token catch appear again, fork and all.
   Aim at the reader to activate the bins. The loose
   circuit board is a separate part. One player can bring the service online for the crew.
   Each user needs their own link.

   **Follow the red wire.** On the first visit there is an old portable set lying face down on
   its stand behind the television. Nothing happens. Come back wearing the insert. As you walk up,
   the set turns to face you. Back away and it folds down. Under its glass is the same stamp you
   chose for your envelope. Lift it out. Leave the stand, the stub and the cut wire where they are.

   The Map of Tomorrow plays back the walk that brought you here, including footsteps from before
   you knew to look for it. Wear it to return to a place you have visited. Friends standing side by
   side can see a sleeping set, a different stamp or an empty stand on the very same paving.

Anyone can hear a lid knock. Only a player wearing the insert sees fine amber tracks in the
reader's enamel. When the tally slides, the circuit closes in green and two lids answer in turn.
After activation the same lines spread over the hinge and down the sides of the containers
as the wearer approaches. A lid that can hand out their parcel glows amber. On the flat
metal the light draws the moon, pine or fish from their first envelope. The sender's lid
stays green unless it can issue a different parcel. Collect the last one and the mark goes out.
Step away or remove the insert and the paint looks ordinary again. The glow is personal,
even if a friend ran the switch. The paper still works on its own and seeing a trace
earns no discovery. See [the plan for how the town answers](discovery.md#when-the-town-answers).

[Claims](../src/claimPlan.js) · [TV and slips](../src/claimDesk.js) · [Desk paper](../src/deskCarbon.js) ·
[Circuit light](../src/binCircuit.js) · [Lid checks](../tools/test_bin_lids.mjs) ·
[Portable set](../src/mapperCradle.js) · [Hinge and pickup](../tools/test_mapper_cradle.mjs) ·
[Printer](../src/mineToken.js) · [Service](../src/shiftReader.js) · [Phone](../src/fieldNotes.js) ·
[Objectives](../src/questTracker.js) · [Solo test](../tools/test_bin_route.py) · [Co-op test](../tools/test_crew_paper.py)

### The short way

**Playable, optional.** The white cupboard down the hall stays as it was until the player
makes a particular drawing. The passage needs a linked traveller. Anyone who has matched
the sheets can try the sound and light experiments first.

**Two tags.** Once the blue copy has gone through the printer, try the bulb in Inspect on the
duplicate. The paper shows two rings, a light bulb and **06:00**. Downstairs by the letterboxes,
take a tracing of the drawing about the lights flickering. Under light, its two crosses sit
beside **№ 7–20**. Either find can come first. Inspect both fronts, hold either sheet to the
light and overlay the other. Slide the crosses into the rings. Two tags catch a single beam.
A strip of matching stationery now hangs from the cupboard and another from the padlock on
the maroon door beside the entrance. Knock once. Something inside knocks back.

[Flashlight observation](../src/fieldNotes.js) · [Alignment](../src/paperOverlay.js) ·
[Drawing](../src/doorOverlay.js) · [Gesture tests](../tools/test_paper_overlay.mjs) ·
[Save tests](../tools/test_lamp_note.mjs)

1. Try a flashlight on the desk copy with the lamp off. The paper changes from blue **05:59**
   to red **06:01**. Someone at the unplugged TV can see it change with the switch still off.
   The broadcast clock stays put.
2. Try the same light on either door. A little picture of the other handle appears below the
   stamp. Before the insert is worn, pulling the paper exposes the crossed picks and **7–20**
   for a moment. Try again after visiting the printer.
3. With the insert behind an ear, take one step through the cupboard and arrive on the porch.
   The padlock is still locked. It works on the way home too. A friend can supply the beam,
   even before finding their own insert. Only the person who chooses to step through travels.

The flashlight earns one field note on the first crossing. Dawn keeps the drawing and the note.
The beam has to find the paper again. No fare, destination pin or new objective. The stairs
always work. A missed experiment can wait for any later Tuesday.

[Placement](../src/carbonDoor.js) · [Light](../src/carbonLight.js) · [Props](../src/carbonDoorView.js) ·
[Solo and co-op](../tools/test_crew_carbon_door.py) · [Design and playtest notes](discovery.md)

### What crosses a morning

**Try it with a friend.** Clip a whistle to your neck and put the map in your bag. Ask the
other walker to do the opposite. Leave a plate of blini in the post with the other walker.
Wake up together. Open **Objectives** and unfold the little sunrise marked **06:00**. Both
phones have a line for the whistle. Read the headings. Where did breakfast go?

The insert compares what went to bed with what turned up at six. Only the wearer gets
the comparison. Turning it off leaves the post office to track its own parcels. The list
is a record of the crossing, so a returned item stays on it when you put it away.
An empty pocket proves nothing about loss. A starter watch coming back proves nothing
about the insert. A player who wore the map through one night and took it off the next
hears only that the clasp held until six. Save the joke about pockets for someone who
has lost something. A late reminder can mention the post after a personal look under an active lid.

- **On the body.** The insert's transfer layer follows worn gear. A worn backpack comes through.
  The starter watch, torch and binoculars get their own exceptions. Forecast competes with the
  watch for the wrist. The rope, thermos, hook and Wire Rocket go in pockets and reset at dawn
  with other loose items. The player can find the devices again at their usual sites.
- **In the mail.** Use an activated lid for one eligible stack per slot. Before delivery, recall it
  at the sending lid. After delivery, try a different lid. Start with one slot, gain one per Forecast
  stage and one from the station. The row above the chute grows by a clock, a cloud and a leaf,
  in the same order as the instrument. A luggage tag adds a suitcase. Show only available slots.
  Anyone who opens the lid can notice the clock. To recognise it from the Forecast, a walker
  also needs their own look at the instrument. Save the line about one bin and many openings
  for someone who has actually received a parcel. Only a walker who has both collected a parcel
  and lost something from a pocket can make the connection at closing time.
  Money and recorded discoveries survive separately.
- **For money.** Look down. A bottle and a tin beside the steps. Two cartons, a bottle and
  another tin across the square. These are the same packages that were lying there yesterday.
  Each player can pick them up, even on their first walk. Keep a part for a project, or take
  the spare empties to a working lid. Five roubles each. The fifth in one day earns a ₽2,500
  bonus. That's a summit stamp, with ₽25 left over. The next fax itemises paid disposal.
  Uncollected empties and fresh ones look exactly alike in the morning.
- **On paper.** The signed fax stays in the folder with its original pencil mark. Keep it folded
  for a week if you like. The railway strip will still be there to pin up. The daily statement,
  collection notice and loose Notepad printout clear at dawn. An unposted envelope, a duplicate,
  unspent tickets and collected evidence survive. Reading a receipt again never pays twice.
- **Express.** A live return line or a prepared flashlight can provide a same-day shipment once
  per day for eligible cargo. Compare its postmark with an overnight one. The two services are
  useful for more than storage.

**A pocketful of current.** Look under any working lid. A red lightning bolt in a circle,
an envelope beside it. Hold the flashlight up to the live meter. The beam comes back
with the same two marks. Check the glass in Inspect. Two people can take the experiment
home. Sleep with one light clipped on and the other in a pocket, both inserts in place.
Both lights are there at six. Only one has the stamp. With the line down, try the marked
light under the lid. Watch the glass after the parcel leaves. Anyone who spent the charge
before bed has yet to try the experiment.

[Morning inventory and receipts](../src/pocket.js) · [The 06:00 list](../src/daySheet.js) ·
[Pack differently](../tools/test_crew_manifest.py) · [What the wearer can infer](../tools/test_morning_manifest.mjs) · [Slots](../src/wornTools.js) ·
[Street finds](../tools/test_street_packs.mjs) · [Lids](../src/toss.js) · [Return line](../src/feeder.js) ·
[Flash post](../tools/test_flash_post.mjs) · [From the meter to a lid](../tools/test_feeder.py) ·
[Two lights at six](../tools/test_crew_flash.py) · [Map stops](../src/returnVisit.js)

### What Grandma recognises

**Optional.** An ordinary first breakfast earns a toast. Raise a glass again after registering
with the service and the conversation turns to returns. She used to tie up the returned tools.
She remembers two loops on the hook by the blue ring. Only hearing this earns the lead.
If the player finds the hook first they can still show it to her unprompted. Look at the back
of the reel. Two loops of wool, the pale end cut short. Find the same knot on her mushroom basket.
The shop number is cast into both tools just above the grip. Show her a device and she
recognises that number from a box by the quarry. Once the
player knows the mark or has linked up, a workshop discovery lets them ask about 7–20. She shows how the way home was marked.
The front door becomes a map stop.

> At 7–20 we marked the way back like this. There’s our front door.

Tea and either conversation, in either order, make room for a third dressing. It is the insert
that carries equipment across dawn. Grandma supplies local knowledge and practical help.

[Dialogue](../src/grandmaLines.js) · [Visit tests](../tools/test_grandma.mjs)

### A detail shared by the three routes

**Playable.** Try travelling by map while infected or in shock. The map can deliver a person twice.
For a short time the image splits and another transfer is impossible. Sitting down speeds recovery.
As the double image closes, look for a strip of punched blue carbon folded into a figure of eight.
The same form turns up at the station, the scales and the chamber. Its two strands pass very close
to one another. Seen from the side, they never touch. Let the player draw the connection.

**The carbon slip.** Unfold the loop and slide the two impressions together. Three small drawings
along the edge suggest where to look next. The first successful alignment leaves enough ink on
the player's fingers to spot the other traces at close range, even after Attuned fades. A player
who misses the first loop can try again after another split or begin at any of the three sites
while Attuned. Choose **Take slip** to hold the print. Each new punch updates the same sheet.
Turn it over to see comparisons made at the traces. No extra objective or map pins.

Each site punches the slip once, in any order. The station ticket has two punches. The scales
print hours in the space for weight. The workshop stitches the two sheets together. The three
records line up into a single fingerprint, **One passenger**. Future splits clear in ten seconds.
Each player keeps their own impressions across mornings. Companions can point out the places.
Ordinary journeys and the three routes work without the slip.

**Hold to light.** Try it on any aligned print. The number appears on both passes of the loop.
Below it is the player's own envelope symbol, right down to any wobble of the pencil. An older
save with no drawing can show just the symbol, or the service number if both are missing.

The player can bring another piece of paper to the same trace. The order of the finds doesn't
matter. On reopening the impression, the light button offers the comparison when both are ready.
Only making the comparison adds an observation. The last phone sync keeps it after removal of
the insert. Leave all three comparisons optional, including for **One passenger**.

| Impression | Personal evidence | What shows through |
| --- | --- | --- |
| Platform | Read the return time at the nameboard | The two punches frame **23:59** and **06:00**. The seat number is the same. |
| Scales | Read the waybill at the printer | **−18 hours**, **+1 Tuesday**. The packaging is due back tomorrow. |
| Workshop | Take both thermal coupons | A stitch passes from blue to red. Daylight shows between the sheets. |

[Arrival](../src/firstAid.js) · [Recovery](../src/ailments.js) · [Locations](../src/anomalyPlan.js) ·
[Paper model](../src/anomalyView.js) · [Slip](../src/loopDesk.js) · [Notes](../src/loopNotes.js) ·
[Personal impressions](../tools/test_loop_save.mjs) · [Alignment and recovery](../tools/test_loop_desk.mjs)

### Number 24

**Playable, optional.** The night receipt names the item you posted and the two bins
you used. Check the passenger count. One. An empty chair on the stamp. Turn the
sheet over for a separate observation in the phone. The route card can compare the legs
of the chair with the dents only once its owner has seen both sides. Twenty-three exercise books,
four dents in an empty place and a picture of the school. Hold it to the light.

The map picks up two broken lines in the same ink. On the back of the receipt,
choose **Lay over map** to see both lines in full. The blue one goes past the running
track, crosses a siding and follows the benches down to the recorder at Rovnoye. The
yellow one stops on a rock above the school. Both lines run over the dark parts of
the map. Only walking there fills in the ground.

On the rock, take the notebook out of its tin. Two entries from a Tuesday in May.

> 12.10 · 23 of us. Good view. You can hear the bell from here. — Class 6B
>
> 12.25 · I have been here since morning, watching you count. — Number 24

Lay the receipt over the page. Drag the red chair, tap a place or use the arrow keys.
The little lamp can change sides. Put the chair on the marks and a line appears.
*My shadow’s late again.* Fit the shadow instead. A stamp falls.

> Number 24. Present.

The class has been counted. A signature adds the player to the ordinary notebook.
Someone who has signed before can leave that line alone. Choose **Take seat 24**
to arrive on the slope above Rovnoye. The last sixty metres are yours to walk.
Next time the chair is already in place. Nobody has used up the ticket.

Once a friend has read the receipt, anyone wearing an insert can lay the plan
on the notebook. They each move their own chair, sign for themselves and choose
when to go. Only the owner of a receipt has its drawing to follow on the map.

[The collection run](../src/collectionRun.js) · [The lamp](../src/rollPage.js) ·
[Four seasons](../tools/test_collection_run.mjs) · [The notebook together](../tools/test_roll_call.py)

### What the pencil kept

**Playable, on any walk.** The pencil in the summit tin is worn flat on one side.
Lift the slip between the pages. Something was drawn on the sheet above it.
Drag the side of the pencil over three dents, or use the arrow keys and space.
On the school slip the first thing to come out of the paper on the left is
Kostya's missing thermos lid. In the middle, wet footprints. A beach hut on the right.

At Okunovka the hut comes first. Then the same cap and a school bell. Kostya's
found the lid. He has no idea where the thermos is.

Take either rubbing. Its reverse keeps the three marks and a compass bearing
from this tin to the other one. The half drawing on the front becomes a pair of
swim fins when the two slips meet. The pencil has also been out for a walk from
the church overlook to Zaozyornaya Street. Those two halves make the binocular lens.
Follow Rustam's frozen tea between the western lake and the quarry for the
skewer rest. Bring the materials yourself. No machine, delivery or signature
is needed to keep a drawing. Everyone can make one.

[Paper and pencil](../src/graphitePage.js) · [In the folder](../src/travelPaper.js) ·
[Two visitors](../tools/test_graphite.py) · [Both directions](../tools/test_summit_sketch.mjs)

## Mining

**Playable. What did they weigh?** The first proof is a piece of stone the players have damaged
themselves. Give them time to notice what the morning repaired.

1. Collect an overnight parcel away from its sender. Read the receipt. The little green instrument
   and the striped poles are drawn on the front. The school route is on the reverse. Read the
   blue copy from the cliff summit notebook. Either sheet can come first. The crew gets each lead
   when someone opens that sheet, even if two different people do the reading. An unopened sheet
   stays in its owner's folder through dawn. If a friend opens the route while I'm holding an
   unread sheet, I can still examine mine or simply put it away. The shared journal credits
   the crew until I do my own reading. A lead links to the actual paper in my own folder.
   The recorder can supply bearings. It is possible to find the cairn without it.
2. Sign a summit notebook. A ₽2,500 stamp bought at a working bin makes that summit a permanent
   return stop. Look at the punched ticket. The bin prints the same transfer sketch, a green box
   opposite yellow post 01. The person who opens the green work-order box at Rovnoye needs a stamp. Take the
   order and inspect it to share the route with the crew. Follow the yellow posts west to Bench 7.
   The transfer bearing follows the exposed benches from the recorder. A straight line across the
   pit ends below a ledge. Coming the other way from the scales, the meter bearing counts the
   yellow posts backwards, then follows the haul road between the ponds. The sugar lift and
   previously earned map stops can shorten the return.
3. The control block reads 20 kg. Chip an edge. One cut takes 20 g, the other 40 g. A nearby partner
   makes it possible to leave both cuts. Take a last look at the number before sleep.
   The seal has a bite out of the same edge as the stone. The little printer drawing first
   appeared on the unplugged TV. Beside it is the stamp from the envelope and any line the
   player drew. Leave it to them to recognise it. The phone keeps this view until dawn.
4. Go back on foot or inspect the return fax, tear off the 7–20 ticket and board at a lid to return to
   the scales. The same bitten seal is on the half left behind when the ticket tears.
   Compare with a friend. Identical bites, different signatures. The granite is whole. The strip of paper still has yesterday's lower reading.
   Everyone can take a rubbing. A personal stamp and a rubbing put the scales on the map.
5. Read the old substation's stamp on the scale strip. The player has one strip. The stamp names
   a meter, so the question is what that meter measured. Let the second trace first appear when
   the player puts the strip in the machine. Align the traces. The same pulse leaves the quarry at
   **23:59:59** and arrives in town at **06:00**. The new strip bears the home printer stamp
   and the first envelope mark. The phone only suggests the meter and printer after the respective
   readings. Someone who recognises either machine can go straight there. At home take the waybill and inspect it. The quantity shipped is **−18 hours**. The quantity
   received is **+1 Tuesday**.
6. Turn the waybill over. Inspect the physical markings on the map, Forecast and watch.
   Rotate each item, zoom to at least 1.5× and take a rubbing. Fit the three tracings to the pins
   at the printer. In that order they read **2, 8, 6**. Print the counterfoil.
   The accounts office refunds ₽2,500. Check the fare. Only reading the slip records the
   two measurements. The cage travelled zero metres. The surface rose 40.05 m.

   Look again at the little enamel plates on the machines. The one on the green box
   points down 40.05 m, the other points up. The work order has the same descent.
   It is the surveyed height difference between the two instruments. Leave the arithmetic
   to the player. The map stamp on the slip and the outline of a pin on its reverse are
   a second clue. With the map worn, take an impression of any safe spot. Only making
   a copy puts it in the notebook. It buys one return trip, even after sleeping.

A player can conclude that the quarry is running the day, or that it has simply found a way to
invoice somebody for it. Keep the ledger precise enough to support both readings.

[Route and gates](../src/questTracker.js) · [Bench turns](../src/haulRoute.js) ·
[Walking tests](../tools/test_quarry_path.mjs) · [Lower bench](../src/quarryPath.js) ·
[Weighing and printout](../src/quarryShift.js) · [Ticket](../src/benchTicket.js) ·
[Inspection marks](../src/imprintPlan.js) · [Cage](../src/shiftCarbon.js) ·
[Carbon stop](../src/carbonStop.js) · [Playtest](../tools/test_quarry_shift.py)

### Net weight

**Playable, optional.** When someone takes a rubbing, a little dial folds up on their side of
the scales. On the back of the paper a pair of work boots hangs above a weighing plate. They
have been stamped at an angle. The wagon below them is **61543963**.

Stand in the yellow footprints. Too heavy. Press the ring and a tiny boot hops. If the player
jumps, the scales catch the instant when the passenger weighs nothing. The same happens if they
press the plate all the way down by crouching and step off low. A green zero appears behind the
ring. The freight department will now accept them as empty packaging.

A partner can work the plate. Each passenger needs their own rubbing and the token in. Anyone
still at the scales can stay there to compare figures, or pull the raised ring to come along.
The ring carries passengers just over 2.5 km to the platform side of the [sample hatch](#the-granite-run).
The load is the same block they weighed. If they know the wagon first, the stamp can be the
first time they realise where its stone came from. Leave the plate empty and the service goes
back to weighing stone when the last witness walks away.

[Scales](../src/tare.js) · [Stamp](../src/worksPaper.js) · [Footing](../tools/test_tare_plan.mjs) ·
[Ride together](../tools/test_tare.py)

### One step

**Playable, optional.** The tripod at the recorder has two halves of a target and a tiny pair of
binoculars. Look along the rock shelf. The second tripod is wearing the other end of the measuring
tape, figuratively speaking. Stand near either with the token in and look through refitted binoculars.
Bring the two half circles together. The distance is now one step.

Two short readings teach the trick. At the third, the far arc is too small. Magnifying it closes the
ring across the cut. It works in reverse, including on the return to the recorder. A partner at the
far end can supply the missing half with a flashlight, even for a traveller with plain binoculars.
Lowering the light cancels the offer. Only the person who takes a step moves or records the discovery.
The benches remain walkable in either direction with no equipment.

[Sights](../src/surveyStep.js) · [Eyepiece](../src/sightMarks.js) ·
[Clearances](../tools/test_survey_step.mjs) · [Playtest](../tools/test_crew_survey_step.py)

### The sugar lift

**Playable, optional.** Left of the green work-order box stands a blue and white teacup.
Next to the cup is a model pit cage with one passenger, a lump of sugar. The same pair
waits below, beside the scales. Follow the yellow posts down as usual.

1. Tap the spoon at either end. A friend beside the other cup hears two clinks and sees
   their spoon answer. The cold enamel plate reads **05:59**.
2. Try the flashlight trick from the [station](#tea-on-schedule). The cage climbs halfway
   and sticks at **06:00**. A steaming cup shows through the enamel. A friend's beam works too.
3. Stand by either cup with a hot drink in hand, or still warm from a sip. The clock changes
   to **06:01**, the tea steams and the sugar rises clear of the cage floor. Anyone down below
   can see this happen. Even a helper without an insert can call the lift from the rim.
4. With the insert worn, choose the upward ride at the scales. The sugar gets there first.
   Another rider can follow while the cup stays warm. Without the insert, tap the spoon while
   the sugar floats and look just behind it for the mine stamp.

For the long walk, fill a flask under the running kitchen tap or at the station.
At home, hold **E** by the kettle to choose between heating water, topping up the
beach thermos and making tea as each becomes available. Take a sip at the scales.
A thermos with tea left, a serving poured by a friend, Grandma's tea and even hot soup
also work. The glasses stay warm for six seconds after the last source of heat goes away.
Shining a light is optional. Each passenger chooses to travel and keeps their injuries,
supplies and work order. The lift has no down button.

The first ride adds a personal observation to the token. Dawn keeps that note and leaves
both spoons quiet. No new objective, date evidence, summit stamp or ticket.

[Placement](../src/teaLiftPlan.js) · [Model](../src/teaLiftView.js) · [Ride](../src/teaLift.js) ·
[Route and supplies](../tools/test_tea_lift.mjs) · [Two mornings](../tools/test_crew_tea_lift.py)

## Power

**Playable. Which end of the line is supplying the other?** The substation can be reached alone
with no special equipment. The instruments become available to a player wearing the insert.

### The Mushroom Exchange

On the road west between the ponds, Stepan Fomich listens to a mushroom. He is very particular
about what counts as an individual. If he says there are six chanterelles behind him, there really
are six in season. Have him listen, pause, then point. Give the second player time to turn round.

He notices an edible mushroom in your hand. Face him and press **E** to show one from your bag.
When there are several choices, hold **E** to pick a specimen. You keep whatever you show him.

Check the board and the orange stake in the willows. The transformer is there even if nobody
meets him. In spring and winter he will also take a look at the map or Forecast.
In winter find him on the other bank. Follow his finger past the fir branch and the fishing box onto
the ice. Come back in summer and try standing there.

He classifies a hook as a Backwards Morel. With either yard tool he can point toward the chamber.
After someone switches on the pearl, show him the same thing again. This time he points at you.
He may know exactly what is going on. He may have found a new specimen.

Check the back of his exchange. With the quarry recorder running he complains of being late
an hour early. Only after a real cut at the scales can his log mention the sample. On the front,
watch the three rows of bulbs. Try changing just one setting on the Forecast near his post.

### Tomorrow's Forecast

Follow the handset signs from the buzzer gate through the corridor to the old telephone.
The small yard door gives another way in. The instrument on the desk takes ordinary radio parts,
one at a time. Anyone who went through the bins first may already have one.

Look along the lower edge of the case. A blue 470 between two contacts, copper tracks,
then four colours in a row. Turn the board over. Hold the transformer with the red wire
on the left. A pocketed match gets a name in the repair menu. Another way to find one
is to try the worn button while inspecting the instrument. The machine predicts a patch
of rain exactly one component wide. A dry forecast only covers the next 140 metres.

| Socket | First nearby opportunity | What the player can try |
| --- | --- | --- |
| Hour | Capacitor by the phone | Set night and try the sliding drive gate. |
| Weather | Circuit board outside the drive gate | Walk back in a storm. An actual power cut releases the gate. |
| Season | Transformer by the pond willows | Revisit the water in winter. The last socket also enables New Year. |

There are two gates. The duty room sketch shows the sliding halves of the west drive.
A crescent on its live panel matches the pencil moon. In daylight the corridor and room
circuits together release it. Crossing the opening in either direction counts. The board
can be reached from the road too. The pond drawing hangs at the smaller entrance to the east.
It shows both a winter fishing hole and the orange stake that is still there in June.
Each tracing can be held up beside the repair lead if that player took a copy.

The best available instrument sets the crew's control level. The phone records an experiment
for the person who actually changes the sky, including a guest once the host answers.
Three people carrying
one part each still have to fit them to an instrument. Socket order matters.

### The bridge that watches you

A personal hook can be found beyond the old TV or by the bathhouse bins. Its curved head hangs just
clear of its handle. The ring stays where it is and the player goes to it. Behind the garages, take
the Wire Rocket. Aim at either pink eye in the yard. The rocket finds the other one. The steps blink
in sequence as the player climbs.

A red cable runs from the reel to the first yard terminal. Turn the rocket around in Inspect.
Four screws hold a brass plate against its back. The left half has a pair of red insulators on
opposite banks among the reeds. On the right, the same porcelain sits beside the clock at the
quarry recorder. Only the person looking at this plate gets those two leads. Both installations
work for someone who finds them independently. Grandma can recognise the recorder another way.

Aim at a ring or contact and use the prompt. The hook or rocket comes out of the player’s pocket
for the shot, then the previous selection returns. A friend crouching towards you can offer a
shoulder the same way. If they stand up before the hook arrives, you stay put. For a free shot,
select the tool first.

The shutter needs power and the blue latch, in either order. For power, thread the pink contacts
or throw both gold hand switches. For the latch, hook the blue eye or reach it from the powered
balcony. One person can take the long route on foot. Two can divide the work. There is no timer.

**Inside.** Use the round control under the pearl. A chair sits on a man. Use it again and the chair
goes back into orbit. Leave it on and try the tools at the edge of town. They disagree about which
side an upside-down chair belongs on. The edge holds.

**Who has been using this machine?** A stitched sole and a snowflake on the case match the
felt slippers in the clothes shop. The recorder in the quarry has a plate in the same metal
showing two eyepieces with fine ticks. On the working side of a running machine, hold **E**
to alter the matching item or open Inventory. Tapping **E** still works the shared switch.
Only the owner gets the change. The first notes describe the new soles
and the marks on the glass. For a second observation, see a distance appear in the binoculars
or make a landing on stone that would normally cut your feet. A high enough fall still hurts.

**The two aisles.** Try taking a ticket with an ordinary sleeve. The brass has three
copper turns between two stitches. This is all the person at the hatch knows. A canvas
jacket at the clothes shop has a circular wear mark on the back. Turn it over in Inspect.
A leaf and four buttonholes are sewn into the patch. Try watching the back while a friend
fits the transformer. The four threads take the colours of the last socket, in order.
Take the part out again. A player working alone can compare the two views on separate visits.

A linked player with full season control can line the jacket with a copper coil.
Wear it into the hot and cold aisles and try both hatches. Each coupon pays ₽2,500 and
colours a stitch at one end of the coil. Both together improve thermal protection.
The lining stays in place even without the Forecast. The switches and room belong to the
shared town and reset at dawn.

**Duty meter.** The contacts I and II and the garage sketch are on the relay panel. Matching
the paper strips at the same meter leaves the garage sketch undiscovered. The yard supply or a running quarry recorder makes the return connection available.
Complete it for local power and express service. The drive gate, shutter and meter are three different
experiments. A player can make a call on ordinary mains without solving the meter.

[Stepan](../src/pickerPlan.js) · [Sockets](../src/dialPlan.js) · [Finds](../src/partField.js) ·
[Drive gate](../src/substationPlan.js) · [Yard](../src/strandPlay.js) · [Hatches](../src/thermalHatches.js) ·
[Forecast test](../tools/test_dial.py) · [Yard test](../tools/test_strand.py) ·
[Two aisles](../tools/test_temperature.py) · [A friend at the dial](../tools/test_crew_lining.py)

## Railway

**Playable. When does the return train arrive?** This branch can be followed without a summit stamp,
a quarry visit or a repaired Forecast.

After the link and service registration, try either ticket tray at the station. Take the perforated
ticket out to a platform nameboard. Slide it until the holes line up. Departure is Tuesday **23:59**.
Arrival is Tuesday **06:00**. A crooked red impression of the punch appears over the holes.
Read the visible letters in reverse and punch **ЧЕК** back at the tray. The phone waits for
each reading before copying its sketch or impression. A passenger who recognises the sign can
try the ticket straight away and skip either reading.

The pass gives permanent travel between home and the station from Objectives, even without the map.
For the luggage service, collect both kinds of delivery. A stamp travels with each
parcel. Open the stamps under the lid or in the folder to record what is on them.
Receiving the second leaves the first observation intact. The corner of the blue copy
curls up, even in the folder. Align the holes under a bin lid. The
pass and the matched postmarks together make the tag at the tray worth pulling.

The ticket office counts the passenger as luggage. One more slot opens at each lid.
Inspect the check. The player’s own stamp hangs above the right buckle of a green
backpack, in the drawing and on the pack itself. When the night post is waiting,
inspect the worn pack. The tag rings. Press it to retrieve one parcel each morning.
The post keeps the box. Collect in person instead and look inside the box. A seat.
Take it for a ride to the sending bin. Only somebody who has taken that ride gets
a reminder of it at the backpack.

[Trays and boards](../src/railwayLead.js) · [Ticket](../src/ticketSlide.js) ·
[Postmarks](../src/postmarkDesk.js) · [Freight](../src/freightRide.js) ·
[Station test](../tools/test_railway_lead.py) · [Delivery test](../tools/test_postmarks.py)

### Two passengers, one seat

**Playable across two mornings.** In the waiting room someone has written “I rode alone. We both
sat in my seat.” Turn over the lifetime pass in Inspect. The passenger count is one. Between the
**23:59** and **06:00** stamps are two palms. The picture shows the second window from the open
door of the red train, opposite the platform stairs. The window works even before finding the pass.

1. On the platform, breathe on the glass. A hot drink in hand or the warmth of a recent sip
   works too. A friend on either side can steam up the window. Leave a handprint. Listen for
   the answering knock from the empty carriage.
2. Return after a dawn. A second print has appeared inside, with **7–20** legible from the
   aisle. Both prints carry the passenger's own envelope mark, if they have one. The second
   stamp on the pass has filled in. Take the open door and match the hand from the aisle or
   either adjacent seat. The window punches both prints. Who rode in the other direction?
3. With the insert worn, the completed pass now has a return stub. Use **To the station** in
   Objectives from level, dry ground at least 30 m away. The first eligible trip reserves the
   boarding spot. Map travel and later visits leave the reservation alone.
4. Restock, go home or sleep. From the platform, touch the same window to ride back, or inspect
   the pass in hand while facing it. The reservation lasts through one dawn. Each passenger
   gets one return ride per day. If the landing is blocked, the punch can wait.

The prints, stub and observations belong to each player. Keep the knock, the second passenger
and the question of which side of the window is yesterday's out of the checklist. The train
holds a place. Loose supplies still go through the bins.

[Window](../src/coachGlassView.js) · [Pass reverse](../src/seatSlip.js) ·
[Journey](../src/coachGlass.js) · [Walking route](../tools/test_coach_glass_plan.mjs) ·
[Reservations](../tools/test_coach_glass.mjs) · [Solo and co-op](../tools/test_crew_coach_glass.py)

### The granite run

**Playable. What leaves the quarry at 23:59:59?** The bill of lading says crushed stone. Some of
the granite splits into printing plates. The last layer carries a destination. Someone is making
mornings at Bench 7. Leave open how much of the town gets printed and who places the order.

1. Turn over a second calendar leaf or the [scale rubbing](#net-weight). Find **61543963** on the first rust-red freight wagon.
   Both ends on both sides carry that number. No other parked wagon carries it.
   From coach 01, go past the open door and down the north steps. Beyond the lamp tower and
   the concrete bin, turn right. Stay on the platform side of the standing freight. The small
   green hatch has a yellow latch and the crossed picks from the neural token.
2. Open the sample hatch. Another passenger nearby can open it too, or light the seam with a
   torch. Examine the granite. Drag across the section or try the three layers. The first
   shows the scales at **23:59** with the cuts and mass of the crew's actual test block. The
   second shows the loaded train at **23:59:59**. Look for the striped chips, lost glove and
   ring below a little locomotive. The same chips lead along the bank. The glove lies where
   the trail turns towards the signal. Only someone who saw the second layer records that
   connection. A sharp eye can follow the spill without opening the hatch.
   At **06:00**, the third shows a blank envelope
   and the pencil on a string from the courtyard. Feed a duplicate into your own printer and look
   again. Now it's the study with your mark in the printer. The 4 has the same nick as the strip.
3. There is a nail on a string. Scratch any line across the soft band and slide the sample back.
   If you pinned the railway strip, the stroke turns up there at dawn. Tear off a leaf and look
   at both faces. A bare wall stays bare. The player can start here before the insert, pass or quarry visit.
   The phone only records personal observations on sync. No objective announces the result.
4. A passenger with a rubbing from the restored block and a worn insert can take the empty
   train back to the scales. Tear off a marked leaf before **07:15**. That train waits on its
   pin for the rest of this Tuesday. Touch the pin or inspect the held page and board from
   the study or firm ground outdoors. The train disappears from the print. The tracks stay.
   A late tear still proves where the page came from. There will be another train tomorrow.

One mark per passenger per shipment. Until another sample arrives, the press keeps printing
the same stroke. The older pins keep theirs. A blocked ride leaves the ticket intact. The
passenger's bin ticket, return reservation, supplies and the shared clock are separate.

[Siding](../src/loadHatchPlan.js) · [Hatch](../src/loadHatchView.js) ·
[Three cuts](../src/granitePlate.js) · [Experiment](../src/loadHatch.js) ·
[Calendar](../src/wallCalendar.js) · [Walking route](../tools/test_load_hatch_plan.mjs) ·
[Save tests](../tools/test_load_hatch.mjs) · [Solo and co-op](../tools/test_crew_load_hatch.py)

### One bell

**Playable. Where does the granite go?** Walk round the nose of the stationary locomotive.
Small spills of granite lead away from the sample hatch. A work glove at the turn has the
same yellow paint on its cuff as the pull ring on the step beside the through line.

1. Pull the ring. The signal turns amber. Stay on the ballast as the diesel comes in. When
   the lamp goes green, there are ten seconds to climb onto the first loaded wagon. A friend
   can flag the train down and stay behind. Every passenger chooses separately. Anyone can
   climb down again while the train is standing. A second pull after departure reserves
   the next freight without disturbing anyone on board.
2. Follow the granite for **530 metres** round the bend. Look down into the wagon or back at
   the station. On arrival, step off beside a cast-iron press. The same place can be found
   on foot. No chip, ticket or quarry visit is required. The press has the same **7–20**
   cast into its frame as the number on the station ticket.
3. Pull the yellow lever. The stone goes between the rollers. What comes out flat unfolds.
   With no return address it is just the envelope and the pencil. The same press after
   [feeding the duplicate](#the-first-delivery) makes a miniature study with the blue quilt,
   lamp, biscuit and chipped 4. The clock reads **06:00**. If you returned a scratched sample,
   *your* line is already on the proof, even before dawn. Try [moving something in the
   print](#where-you-leave-it). Each passenger sees their own version, whoever pulled the lever.
4. Completing a print in person puts the press on the Map of Tomorrow. With the map equipped,
   use the pin or the list in Objectives to come back, facing the lever. Seeing a friend's print
   leaves your map alone. They can still flag a train down for you.
5. The second bell calls the empties back to the station. Leave the question open of
   where the rest of the print run goes.

[Stops](../src/pressSidingPlan.js) · [Spills](../src/graniteTrail.js) ·
[Freight](../src/freight.js) · [Wagon](../src/pressTrain.js) · [Press](../src/pressSidingView.js) ·
[Interactions](../src/pressSiding.js) · [Clearances](../tools/test_press_siding_plan.mjs) ·
[Freight tests](../tools/test_press_train.mjs) · [Proof copies](../tools/test_press_siding.mjs) ·
[Printing animation](../tools/test_press_siding_view.mjs) · [Solo and co-op](../tools/test_crew_press_siding.py)

### Tea on schedule

**Playable from the first visit.** At the left ticket window, beside the tray, an ordinary brass
samovar bears the blue **05:59** stamp. In winter, frost rims its base. Try the tap. Two dry
clicks. No ticket, insert or piece of paperwork is needed here.

1. Shine a flashlight on the stamp or tap. The time jumps to **06:01**. The glass steams, the
   frost thaws and one lump of sugar hangs above the saucer. Move the beam away. The water stays
   hot just long enough to turn to the glass. Anyone on the passenger side can supply the light.
2. Aim at the glass for a drink. It takes the edge off a chill and gives the usual temporary
   cold resistance. Everyone gets a turn. The sugar is still waiting for its train.
3. Aim at the tap to fill a crafted trail flask or heat the cold water already in it. Once the
   flask is hot and full, or if there is no flask, the tap offers to refill a beach thermos in
   the player’s pocket. Hold **E** to choose between the two when both need filling. A thermos
   in hand goes first. The glass always offers a drink.

The first successful drink or fill earns a personal observation for the flashlight. Seeing steam
alone earns nothing. Dawn clears the warmth and the water in the crafted flask. The flask, the
observation and the trick still work tomorrow. Leave objectives, the date and ticket punches alone.
Someone who skips the flat experiment can recognise the stamp here first.

[Counter](../src/samovarPlan.js) · [Samovar](../src/samovarView.js) · [Interaction](../src/samovar.js) ·
[Cold and refills](../tools/test_samovar.mjs) · [Solo and co-op](../tools/test_crew_samovar.py)

## A chair on the line

**Playable.** A person who starts at the quarry can turn over the meter strip. The reverse shows
the negative current, the two yellow contacts and a black telephone sharing a lead with an ivory
one. Someone coming from the yard can find the very same picture on the relay once it draws
power. The picture belongs to the person looking at it. Power belongs to the whole group.

Lift the black handset and dial. Watch the ivory phone next
to it. It starts ringing **before the last digit**. A second tap and a green eye stay in the
player's line of sight. If somebody hangs up the black phone the light still waits.

Answer the ivory phone. The receiver settles on the blotter. A green reading lamp grows out of
its cradle and throws the shadow of an office chair onto the paper. Count the castors. Look between
the bulb and the paper. The handset can go back now.

One person can dial and another answer. Everyone present can take their own call. Only the listener
gets the observation. Leaving the room or waking up puts the phone back. A missed call can always
be made again. The longer return call below can ring the ivory set on ordinary mains too.

[Telephone](../src/directLine.js) · [Lamp](../src/directModel.js) ·
[Signals and sightlines](../tools/test_direct_line.mjs) · [Playtest](../tools/test_crew_direct_line.py)

## The return call

**Playable, optional.** Fit a ferrite rod or copper coil to the cassette player. In Inspect the receiver
can be attached to a worn backpack, leaving both hands free. Tapes can still be swapped and played.
Attaching it earns a note about the strap. The green eye gets a separate observation when it
actually picks up a signal. Stop the tape. Follow the stronger light to the powered telephone.
The ferrite aerial hears it from much farther away if you turn and face it.

Lift the black handset with the receiver in the room. A plate below the clock counts each
group of tones as it sounds. The spaces between them are visible even at full reception.
Four sockets, four more, six. They match Stepan’s exchange. The first group follows the season,
the second follows the hour and the last follows the weather. With all three controls available,
stay for the second answer.

Watch the wall clock. If the call began in the morning, the answer comes at night. Otherwise it comes
in the morning. The light outside the window hasn't changed.

Anyone in the room who heard both complete sets can bring the first answer home. Go to sleep.
At dawn approach the fitted player on the cactus room desk. If someone kept the set on their
strap overnight it answers as the listener gets up beside it. Its lamp and sound give the original
counts once, even if the sky has since changed. Only the complete echo earns the last note.
This echo is local to the session. Reloading loses it. Taking the set off the desk, leaving
earshot or starting a tape can cut it short. A missed call can be tried again.

Hanging up early is a valid way to leave the scene. Nobody has to agree on what answered. The line goes quiet.
The boundary stays put and there is still a town to go walking in.

[Handset](../src/powerHousePlan.js) · [Deck](../src/tapePlay.js) · [Fittings test](../tools/test_fitting.mjs) · [Return call](../tools/test_return_call.py) · [Backpack test](../tools/test_mounted_receiver.py)

## Where you leave it

**Playable ending.** Ask a small question the player can answer by moving one thing.
If somebody came in before you woke up, would you leave them a place at the desk?

**What the crew has learned.** The collection service can deliver to an address across a night.
The scales and the power meter can put a missing weight back by charging an entire Tuesday.
The freight is delivering printing plates. The press has made a very convincing picture of the
player's room. Compare it with the room at home. There's nowhere to sit.

### The fifth castor

The three experiments can be done in any order. Each has a separate control, a visible result and
a way to try again. A jam brings up a little enamel picture where the next time would have been.
Give the player a lead only after they have actually tried the control. On the press, leave
the rest of the view clear. At a jam the only question on screen belongs to that drawing.
Walk away and the phone keeps each unsolved sketch separately, even if someone else
already knows the answer. An unaddressed visit still produces only the envelope and pencil. There are no
jammed controls to investigate yet.

Each sketch has a way back. Answer the ivory phone and the same green eye lights on the
shade. At either end of the line it turns amber as the chair casts its shadow. Read
the waybill and a red six-spoked wheel appears beside the weight. The
counterweight on the real wheel carries the two veins and the number of grams chipped off.
Scratch the granite and the hanging paper picks up that exact line on the next print.
If you pinned a sketch, it changes in place as you find the other half. Once the control
works, the phone files what you did. A beam passing over the paper teaches a bystander
nothing. You have to try the switch or punch a time in the light.

| Touch | If it sticks | What changes |
| --- | --- | --- |
| The red wheel | A block on scales. Its blue and copper veins repeat in the actual test block, in the jaws and in the first layer at the wagon. Restore it, compare the strips and read the waybill from your printer. | The wheel punches one of the two times above it. The little screen tells you which. |
| The green shade | Two phones. Answer the ivory one at the [duty desk](#a-chair-on-the-line). | The lamp casts the missing shadow on the rug. The minute on the screen changes. A flashlight on the shade works too. |
| The hanging strip | A nail on a string beside a green hatch. Return a [marked sample](#the-granite-run) and print again. | Your granite scratch folds under the sheet. The pencil line on the original envelope stays on the paperwork from home. |

Punch **05:59** in the dark and **06:01** in the light, in either order. Turn twice in the same
light and the pin goes through the same hole. The first punch waits. Someone else can hold
the beam while you work the wheel. At the front of the machine, that helper can see their
own clues about the press. Unrelated errands wait on the phone unless the helper pinned
one or took out its paper. Alone, the filament stays hot long enough to turn around.
The lamp switch also stays where you set it.

With the strip folded and both holes punched, the shadow stands up on five wheels. Try pushing
the chair under the desk. The back wheel rolls over the cable. The little screen goes out.
Pull it out and the screen comes back on. You can walk away here.

### The last collection

The lever has become **Send the print home**. Leave the chair where you want it. Sign with
the insert. The lever comes down and two little shoe prints cross the blue quilt. A slip with
a black clip and a round red seal appears on the back of the miniature chair.

> Room accepted. The addressee is already home.

Step on the quilt to get home. Once the landing is clear the fold puts an idle hook, wire rocket
or dial away. **The real chair is still bare.** Stay up, catch a train, or turn in.
Only the next morning brings the slip. It is the one object the player asked the
service to deliver. It travels with the moving backrest. The furniture, the floor and the real
bedspread haven't changed. Going home leaves a single reminder to check the chair in the
morning. Only the person who turns the paper over gets the observation. Give that player
time to look around, both at home and on the other side of the fold. Only a lead they
pinned themselves stays on screen. The others stay on the phone and come back into view
when they walk away.

The front shows the wagon number, the address, the position of the chair, the scratch and
**05:58**. Turn the sheet over.

| You left it | The back of the paper |
| --- | --- |
| Out, no remembered glass | A tea ring. *Тебе налить?* / *Tea?* |
| Out, plain | Just the ring. *Всё так же без сахара?* / *Still no sugar?* |
| Out, one lump | One square by the ring. *Тебе один, да?* / *Just the one sugar?* |
| Out, two lumps | Two squares. *Тебе по-прежнему два?* / *Still two sugars?* |
| In | Bare toes in the ink. *Я на цыпочках. Спи.* / *Just me. Go back to sleep.* |

The lever fixes the order. A second cup after posting cannot change what comes back. The mark on
the front is the one from the stone. Let it show faintly through the paper. **The hand on the
back signs with the mark from the first envelope.** Even a wobble comes back. Someone who only
chose the moon gets just the moon. An old save with no envelope keeps the scratch on both sides.

Let the ordinary sound of breakfast carry on. Leave the last two minutes unaccounted for.
Who signed for the room? How did they know how you take your tea? Who were they trying not to wake?

**Afterwards.** Fold the slip to return to the press. Print a fresh room and the quilt still
works. The town is open for another walk. The boundary stays. Each passenger can file their own
version. Sending a new order before dawn replaces only your pending print. The one already on the
chair stays until the next delivery. Reading both replies over different mornings leaves both in
the synced notebook. The [return call](#the-return-call) is still there for anyone who wants to listen.

[Mechanism](../src/roomProof.js) · [Miniature](../src/proofModel.js) ·
[Return journey](../src/roomReply.js) · [Chair](../src/roomReplyView.js) · [Slip](../src/roomCard.js) ·
[Controls and saves](../tools/test_room_proof.mjs) · [Four arrivals](../tools/test_room_reply.mjs) ·
[Two signatures](../tools/test_crew_room_proof.py) · [Five mornings from a fresh start](../tools/test_tuesday_journey.py)

## Draft scenes

**Proposals only.** These retain the useful possibilities from the early script and its alternate
ending. They confer no abilities and impose no prerequisites on the playable routes above.

- **Inspection of the inspector.** Leave a mushroom under the pearl. The Exchange lists it as the
  examiner. It has assigned Stepan a provisional Latin name. He has corrected the spelling twice.
- **A wire with two near ends.** Pluck a line between courtyards. A spoon taps a glass at the far
  end. Walk over to the glass and pluck again. This time a spoon in the player's bag jumps.
- **Earlier traces.** The recurring initials **IRT** have no agreed expansion. Keep their meaning unresolved.

One early reading was that a machine keeps the last quiet day because it cannot bear the next one.
It can put back a thing but struggles with a person. Keep this as a possible reading. The earlier
idea of lifting the boundary to bring people home is retired. So is tying equipment retention to a
conversation with Grandma.

## Working on a scene

When a scene changes, update its playable paragraph and test together. Record the observation that
earns a new objective, the alternative for a missed clue, what dawn restores and what another player
can change. Move a draft into the playable sections only once someone can actually play it. Preserve both languages.

For a quick pass, run `npm test -- first_claim quest_tracker town_routine wall_calendar mine_token shift_reader`.
Use [the two-player route](../tools/test_crew_paper.py) for independent marks and a shared switch.
[AGENTS.md](../AGENTS.md) covers safe browser setup and release checks.
