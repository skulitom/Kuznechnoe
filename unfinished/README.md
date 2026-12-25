# Unfinished work on loading, frames and friends (25 December 2026)

Only on this branch, not on main. Each patch says on its first line which commit it is based on:
`git checkout -b try <base> && git apply unfinished/<name>.patch`, then merge main. The numbers come from the authors
and have not been checked by anybody else, unless it says so.

- **shader-order.patch**: makes the shader programs of the first picture first and the others in the pauses of the
  visit. A thing whose program is not ready is left out instead of stopping the page. Only 99 of 327 programs are
  needed for the first picture, and all of them cost a Windows computer 27.6 s of processor time over its cores, so this
  is probably the largest gain left on real computers. Written, last comparisons were running, not reviewed.
- **forest-in-the-worker.patch**: the forest planned in three loops; berries, nettles, birds, insects, the places of
  surveyed trees and the cutting back of the grass in the worker; cells in one pass. Committed by the author with tests,
  not reviewed, never run through all tests.
- **fewer-draws.patch**: leaves out scattered small shapes that are out of view (finished: 2,768 instead of 2,806 draws
  at the ten viewpoints), and draws pieces, cells and plants in one call each (still in the making).
- **paving-in-the-worker.patch**: paving, forecourt and west road from rows of numbers. In the making, older base.
- **friends-tests.patch**: one more test for friends whose page is slow, as Safari behaves.
- **hitches.patch, formats.patch**: only there if something had been begun: single long frames, smaller numbers.
- **leaf-sheet.patch**: 312 kB less to download. Look at the windows of the Solnishko shop once before taking it.
- **both-servers.patch**: sends the steps of friends without a direct link through both servers at once. Needs a decision.
- **index-access/**: a translator for the build that turns `[a, b]` patterns and loops over lists into access by index.
  Measured by the lead in Node: the page's thread needs 8.94 instead of 9.87 s (median of five) and 8.54 instead of
  9.13 s (of four), the finished town is the same to the last number. Not yet measured in Chrome. A generator would not
  be closed when a loop over it ends early.

Not begun: on slow lines the first picture waits for all 15 MB. Up to 3.65 MB of pictures that the first view does not
show could come later (calculated: 2.9, 1.2 and 0.6 s at 10, 25 and 50 Mbit/s). While the town is built, 8 GB of short-lived
memory cost about 2 s of garbage collection.

Small faults found on the way and not repaired: `focusOn()` in src/main.js uses `checkVisibility()`, which Safari only has
since 17.4; `graze` stands twice in src/forageSound.js, so a scraped hand sounds like a grazing cow; after a lost and
restored graphics card the sun only casts shadows of what is in view.
