// Cats that keep out of sight. Each one stays in its hiding place in any weather and says
// something quietly when somebody comes near. The album only has a riddle for it.
import { eyeHeight } from './walk.js'
import { aboard, coaches, datum, deck, express, railPoint } from './stationPlan.js'
import { inStairs, lastStep, rise, stairBay, stairPoint } from './stairPlan.js'
import { powerHouse } from './powerHousePlan.js'
import { shopAt } from './openShops.js'
import { oldSet } from './litterPlan.js'
import { iron, tank } from './waterTowerPlan.js'
import { umka } from './umkaPlan.js'
import { camps, log, logsAt } from './firePlan.js'
import { topOf } from './summitPlan.js'

const { abs, atan2, cos, hypot, sin } = Math
// Which closed room somebody is in. A cat in there is not to be seen or heard from the street.
export const roomOf = (x, z) => aboard(x, z) ? 'train' : shopAt(x, z)?.name ?? (inStairs(x, z) ? 'stairs' : undefined)

const towards = ([x, z], [a, b]) => atan2(a - x, b - z)
const coach = coaches[4], row = coach.rows[5], seat = railPoint(row.u, express.w + 1.21)
const shelf = umka.point(.21, 3), desk = powerHouse.point(19.6, 6.8), landing = stairPoint(-1.12, -6.28), attic = iron(1.5, 1.2)
const [fireside] = logsAt(camps[7]), side = -.28 * log.length, cairn = topOf('church')

// `y` is a height above the sea, and `up` one above the land. A cat that lies down needs room for
// it. `reach` is how far above your feet a hand still gets to it, and `lens` how high above its
// paws the eye goes while you stroke it. A cat behind `glass` can be seen from outside, so far away.
export const hiders = [
  // On a seat by the window of the train.
  { name: 'Zaychik', ru: 'Зайчика', coat: 'cream', at: seat, y: datum + deck + .458, face: towards(seat, railPoint(row.u, express.w)), room: 'train', glass: 14 },
  // Between the bears and the snow sliders on top of the toy shelves.
  { name: 'Pugovka', ru: 'Пуговку', coat: 'apricot', at: shelf, y: umka.level + 1.97, face: towards(shelf, umka.point(2, 3)), room: 'umka', reach: 2.1, lens: .36 },
  // In the corner between two doors on the top floor of 4 Novostroyek.
  { name: 'Tishka', ru: 'Тишку', coat: 'ash', at: landing, y: stairBay.sill + lastStep * rise, face: towards(landing, stairPoint(0, -5)), room: 'stairs', lies: true },
  // On the desk of keys and lamps in the old substation.
  { name: 'Volt', ru: 'Вольта', coat: 'soot', at: desk, y: powerHouse.level + .8, face: towards(desk, powerHouse.point(18.6, 5)), room: 'powerHouse', reach: 1.1, lies: true },
  // On an old television that somebody has put out by the bins.
  { name: 'Vintik', ru: 'Винтика', coat: 'patches', at: [oldSet.x, oldSet.z], up: .072 + .5, face: -oldSet.a },
  // In the empty tank of the water tower, up all the ladders.
  { name: 'Kirpich', ru: 'Кирпича', coat: 'brick', at: attic, y: tank.floor, face: towards(attic, iron(0, 0)), room: null, lies: true },
  // On the roof of a garage, right above the dog that is chained to it.
  { name: 'Ozornik', ru: 'Озорника', coat: 'chocolate', at: [1380.2, 59.2], y: 25.26, face: -.3, lies: true },
  // Beside a cairn on one of the tops.
  { name: 'Ryska', ru: 'Рыську', coat: 'lynx', at: [cairn.x + 1.05, cairn.z - .5], y: 37.27, face: 1.7, lies: true },
  // On a log by an old fire ring.
  { name: 'Ugolyok', ru: 'Уголька', coat: 'ember', at: [fireside.x + side * cos(fireside.a), fireside.z + side * sin(fireside.a)], up: 2 * log.thick - .02, face: towards([fireside.x, fireside.z], camps[7]) },
].map(({ at: [x, z], face, reach = 1, lens = .695, ...more }) => ({ surface: more.y === undefined ? 'grass' : 'paving', ...more, x, z, heading: face, reach, lens, hidden: true }))

// Nobody sits down on a cat.
export const sitting = hiders.map(({ x, z }) => ({ x, z, seatYaw: 0 }))

// How high above somebody's feet it sits, or nothing where a wall or a floor is in between.
export function above(c, x, z, feet) {
  const up = c.y + (c.snowLift || 0) - feet
  if (abs(up) < 4 && (c.room === null || roomOf(x, z) === c.room)) return up
}
// Whether there is anything of it to see.
export const inView = (c, s, feet) => above(c, s.x, s.z, feet) !== undefined || c.glass > hypot(c.x - s.x, c.z - s.z) && roomOf(s.x, s.z) === undefined
// Near enough for a hand, and looked at. The button would give it away to anybody else.
export function noticed(s, c, feet) {
  const dx = c.x - s.x, dz = c.z - s.z, up = hypot(dx, dz) < 2 ? above(c, s.x, s.z, feet) : undefined
  const reach = up - (s.snowLift || 0)
  if (!(reach < c.reach && reach > -.6)) return false
  const dy = up + .22 - eyeHeight(s), level = -dx * sin(s.yaw) - dz * cos(s.yaw)
  return level * cos(s.pitch) - dy * sin(s.pitch) > .92 * hypot(dx, dy, dz)
}
