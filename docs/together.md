# More fun together

Small, real, quietly funny things to do on a walk with friends. A row is done
when its new behaviour has a test, works between connected players, for
somebody who joins late, after a refresh and on a phone, and has been checked
on the published page. A row that still feels wrong after two honest tries is
dropped and its code taken out. *Built* means that the tests pass and that the
checks between real browsers or on the published page are still to come.

## Played first (23 December 2026)

Alone, as two friends, as four with one of them on a phone, and with one friend
500 m away.

- One walker stood in the open door of Solnishko while the friend beside them saw it shut.
- Ryzhik sat 11 m apart on two screens and drifted further.
- Petting a cat looked to friends like standing still with the arms down.
- After the last sip the bottle was gone from the hand.
- Looking at a friend offered nothing to do.
- A lost friend was only a number and a distance.
- On a phone nothing said what one could do together.

## Rows

| | What | Status | Proof |
| --- | --- | --- | --- |
| 1 | Doors and windows match for all friends, late joiners too | done | Four walkers, a phone and a late joiner among them, had the same doors and window |
| 2 | Cats are in the same place for everyone, and friends see you pet one | done | Within 0.5 m on four screens, 11 m before. A friend kneels with a hand on the cat. The host decides whom a cat visits, when it meows and when it creeps up on a bird, so everybody sees and hears the same. The birds themselves are each player's own, so the sparrow in front of the cat may be elsewhere for a friend. A friend whose page is older than the host's walks with their own cats until they reload |
| 3 | Things on the ground survive a host refresh | done | Three things, an open door and a burning fire were the same after the host reloaded, for a late joiner too |
| 4 | Finished food and drink leave what they really would | done | The empty bottle stays in the hand, on friends’ screens too, and is in the bag after a refresh |
| 5 | The town's bins work, by hand or with a good throw | done | 18 bins, three of them new. A phone and a late joiner put bottles in, and all four saw them go |
| 6 | Dry jokes on notes, price cards and adverts | done | 25 notes in Russian and English, six pairs of them answering each other. One was read on the published page |
| 7 | Three hidden finds: a backpack, a whistle and a thermos | done | All three found, kept after a refresh, and tea poured for a friend on a phone. A late joiner sees the pack |
| 8 | Hand over what you hold, and catch what a friend throws | done | A phone caught the bottle on the first throw, and three friends handed things over |
| 9 | Small gestures with E: clink, high five, pick off a bur | done | A computer and a phone clinked and gave a high five on the published page, and a third friend saw it |
| 10 | Four things only possible together | done | A roof by the railway, a secret under a stone, a log for the campfire and a car in a rut. A computer and a phone did all four on the published page. The car stayed out after the host refreshed |
| 11 | Lost friends find each other by whistle, light, smoke or rocket | done | On the published page a flashlight showed 134 m away at night and the smoke of a campfire from 394 m. A rocket was seen from 383 m, and a whistle is heard from the right side |
| 12 | Hide and seek for 2 to 4 | done | On the published page nobody had an arrow to the friend who hid, the late one on a phone included. A refresh kept them hidden, and E found them |
| 13 | From the link to doing something together in two minutes | done | On the published page, from the link to a high five in 28 s on a computer and 31 s on a phone, most of it loading |
| 14 | E does what you are looking at, and the prompt matches | done | By the bench, the campfire, the stone and the car E named what was looked at in all 14 tries within reach. On the published page the same spot offered the whistle, then the seat |
| 15 | Fish side by side from the shore | done | A friend sees the rod swing, the line, the float, the bend and the fish in the hand, and hears the reel. A computer and a phone each caught a fish while the other watched every step (`tools/test_together.py --fishing`) |
| 16 | Ride down a hill together | done | A phone jumped on behind a computer's sled and braked it to a stop. Then the computer held on to the phone's slider, rode down in a train and let go (`tools/test_together.py --sledding`). Three in a train, a push from behind and pulling a friend uphill were each played with real browsers, and both agreed on where the sled was to about 0.1 m |
| 17 | Friends are easy to recognise, and one glance says what they are doing | done | Each has a colour and a hat of their own. Whoever opens the map, the phone or the bag holds one and looks at it, a hand goes out to doors and things, and somebody in another tab closes their eyes. Faces smile, chew, strain and startle. Seen in the real game by a second and a third player |
| 18 | Fish side by side through the ice | done | A friend sees the short rod nod and bend, the line in the hole, and the fish come up and lie on the snow, and hears it softly. A computer and a phone each caught a fish while the other watched every step (`tools/test_together.py --ice`). Nobody can take the hole that a friend is fishing in. A friend whose page is older has no holes, boxes or logs: they see the angler sit on nothing with the long rod, a float and rings on the ice, and the fish in the hand |
| 19 | Lay a plantain leaf on a friend's nettle sting | done | A phone walked into the nettles, and the friend at a computer heard it, saw the hand held up and laid a leaf on it. Then the phone picked a leaf and did the same by itself, and the friend saw that too (`tools/test_together.py --leaf`) |
| 20 | Pop party poppers at each other | done | A computer and a phone stood face to face on the snow and each pulled a string. Each saw the friend's hand go to the string, heard the pop at the same moment and saw the confetti stay on the friend's hat and shoulders (`tools/test_together.py --poppers`) |
| 21 | Tie a rope to a tree and let friends climb it | built | The host keeps up to eight ropes and tells everybody, also those who join late and after a refresh (`tools/test_ropes.mjs`). Each page works out alone where a rope lies and hangs, from the same six numbers. Nobody can take one that somebody hangs on. A host with an older page never answers, and then the rope comes back into the bag |
| 22 | Kneel at an edge and pull a friend up by the hand | built | Whoever is above holds the hand down, and whoever is below takes it with a key or by climbing on towards it (`tools/test_hand.mjs`). Each page moves only its own walker, and both work out the same place for the two hands. The figure bends as far as its arm needs. A friend with an older page sees somebody who kneels and reaches down, and an older host drops the sign, so the hand just goes back when the friend is up |
| 23 | Reach the ladder of the House of Culture from a friend’s shoulders | built | Its lowest rung hangs four metres up, out of reach for one alone. A friend crouches under it with **C**, takes you on the shoulders and stands up, and a jump brings your hands to the first rung (`tools/test_ladders.mjs`). Climbing uses the same hands and boots as rock, so friends with an older page see it too |
| 24 | Belay a friend who climbs the rock itself | built | One holds the hung rope from the edge or from the foot, and the other ties in and climbs. Every fall ends on the rope (`tools/test_belay.mjs`). Each page finds out alone who holds whom: the pose only says that somebody holds a rope or is tied in, and the nearest rope is the one. Only the jerk at the end of a fall is a message. A climber whose arms are nearly gone trembles with one leg, and whoever holds the rope hears the breath and is warned. The climber’s own page catches the fall, so a slow connection drops nobody. A friend with an older page or on an older host sees a climber without the rope, and an older host leaves nobody to hold it |
| 25 | The walk goes on when the host leaves | built | The host chooses between **Leave** and **End for everyone**. The friend with the lowest number leads on with the same invite, everybody keeps their number, and doors, fires, tea, the heavy log, the car and things on the ground stay as they were. Whole pages were together again after 1.2 s over direct links and 1.7 s through a server (`tools/test_handover.mjs`). In a browser with two players who had no picture the host left, the page led on, both came back by the old link, and the page left and came back as well. Then it was refreshed while it led, and nobody else took over in the 73 s that it needed. A friend whose page is older is never asked to lead, and sees whoever leads as player 1 until they reload |
| 26 | Friends walk evenly on any connection | built | Every step says when it was taken, and friends are drawn between two steps a moment late. On a recorded walk with 40 to 180 ms of jitter their speed swings by 2 to 3 % and not by 28 to 65 %, the longest way in one picture is 17 cm and not 30 to 45 cm, and they are seen 9 to 58 ms later than before. Climbing friends gain as much (`tools/test_even_pace.mjs`). Whoever stands still sends one step in two seconds, as before. Friends with an older page, and those on a sled, are drawn as they were |
| 27 | Walk with a friend on the shoulders, and get up where nobody can alone | built | The one below walks and neither runs nor climbs, and the one above goes along, over kerbs, into shallow water and out again. Two of them got onto the roof by the railway after a walk to it, and from the shoulders five cliffs were climbed from two metres up (`tools/test_carrying.mjs`). In a browser a third player saw them one above the other while they walked |
| 28 | Friends have names, on a small tag over the head | built | A real page and two simulated friends on a stand-in for the network. The tags were read at 9, 30, 62 and 118 m by day, at 8 and 30 m at night, and in snow, on a computer and at the size of a phone. A name left with its owner, the next player with that number came with their own, and after a refresh all names were back (`tools/test_tags.mjs`). Not yet seen on the published page |
| 29 | Call out a ready phrase with busy hands, or type a few words | built | T and a digit reached both friends from the middle of a cliff and from the lake, and so did a line typed on the cliff, without letting go of the rock. Everybody reads a phrase in their own language. No typed letter moved the walker, and Escape gave the mouse back. On a phone the speech bubble opened large buttons and the field. Whoever was out of sight was heard at the top of the screen with a name and a direction, and whoever hid without the direction (`tools/test_words.mjs`). Not yet seen on the published page |
| 30 | Sign the notebook on a top together | built | The host keeps the pages, so everybody reads the same lines in the order in which people signed. Everybody can sign a page once an hour. In `tools/test_summits.mjs` two friends sign, a third joins later and the host comes back after a refresh. A guest who takes over from the host goes on with the same pages |
| 31 | Stones come down from whoever climbs above | built | Every page finds the loose holds alone, from their place on the rock and from the hands and boots in the friend’s pose, so nothing is sent. Of 60 loose holds more than eight in nine gave the same stones on both pages; the others lie right between two places, because a pose is in whole centimetres (`tools/test_loose_rock.mjs`). A friend below hears “Rock!”. Not yet seen in a browser with two players |

## Found by playing

| | Problem | Status | Proof |
| --- | --- | --- | --- |
| A | A friend who pointed or ate from a bag left their coat and pack standing behind them | done | The pack stays on the back while kneeling, pointing and eating |
| B | Joining a friend who sat on a bench put you a step away, looking over their hat at a fence | done | Newcomers arrive in front, 2.7 m away, and can give a high five to somebody sitting. Checked on the published page with a phone and a third friend |
| C | A log carried head first did not go on the fire, though its end was already there | done | The label changes 1.3 m from the fire, and the log lay on it for all three friends on the published page |
| D | Close to a friend on a bench, E offered a high five, or gave away the food in your hand, and never the seat | done | A computer and a phone sat down side by side and ate there. A raised hand is still answered first, and handing over and clinking work from the seat |
| E | On a short bench two friends sit half a metre apart, and neither could see the other | done | Each sees the other's face, and a clink from the bench reaches both |
| F | A third player saw empty hands, because the host passed on things that nobody could read | done | `tools/test_figures.mjs` sends every item through the host and on to another friend |
| G | Phones and computers grew different forests, so a friend in a tree could hang in the air | built | Every tree of twelve metres and more, and the kind and turn of all the others, is the same everywhere (`tools/test_climb_trees.mjs`) |
| H | While the host was away for a moment nothing said so, and all the friends had vanished | built | A note says who is being waited for until they are back, in the walk, on the map and in the 3D view, and on a narrow screen too. Meanwhile the friends stand where they stood with their eyes closed |
| I | A rider fell off at the first step on land | built | Row 27 |
| J | On a rock the arrows did not tell who was above whom | built | From 2.5 m up or down a small mark points the same way beside the metres, and is read out too. On the cliff the friend above was marked higher up and the one at its foot lower down, and four players at the size of a phone had their marks side by side without touching |
