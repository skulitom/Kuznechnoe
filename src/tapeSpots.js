import { camps, log, logsAt } from './firePlan.js'
import { galleries, mast } from './mastPlan.js'
import { powerHouse, shelf } from './powerHousePlan.js'
import { coaches, datum, deck, express, railPoint } from './stationPlan.js'
import { secretTapes } from './tapeList.js'

// Where the six cassettes are that nobody has at home. Each one was left where its tune belongs, and
// every walker finds it for themselves. `y` is a height above the sea.
const { atan2, cos, sin } = Math
const seat = coaches[1].rows[16], [seatX, seatZ] = railPoint(seat.u, express.w - 1.12)
const [shelfX, shelfZ] = powerHouse.point(shelf.left + .3, shelf.front + .026), [roomX, roomZ] = powerHouse.point(shelf.left + .3, shelf.front - 1)
const [upX, upZ] = mast.point(-.92, -.98), side = .36 * log.length, beside = logsAt(camps[7])[1]
const spots = [
  // On the edge of a climbing rock, where the view opens over the pines.
  { x: 1735.1, z: 440.5, a: .7, flat: true },
  // By a window of the train that waits at the station.
  { x: seatX, z: seatZ, y: () => datum + deck + .464, a: 1.1, flat: true },
  // On a log by an old fire ring, where somebody purrs at the other end.
  { x: beside.x + side * cos(beside.a), z: beside.z - side * sin(beside.a), a: beside.a + .2, up: 2 * log.thick - .015, flat: true },
  // As near to the Moon as one can climb.
  { x: upX, z: upZ, y: ground => ground(mast.x, mast.z) + galleries[1].top, a: 2.2, flat: true },
  // On a shelf of folders in the old substation, among the machines.
  { x: shelfX, z: shelfZ, y: () => powerHouse.level + .06 + 4 * .366 + .013, a: atan2(roomX - shelfX, roomZ - shelfZ) },
  // On a flat roof with a ladder, by the wall of the part that is higher.
  { x: 1078.6, z: -106.4, y: () => 28.76, a: 2.6, flat: true },
]
export const tapeSpots = spots.map((spot, i) => ({ id: secretTapes[i], up: 0, tall: .03, ...spot }))
