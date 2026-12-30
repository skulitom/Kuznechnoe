import * as T from 'three'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { merge, oval, solid } from './foodParts.js'
import { counterDrinks, glassSize, vessel } from './glassware.js'
import { offered } from './wares.js'

const { sin, cos, hypot, atan2, PI } = Math
const servings = new Map()

// Use the pressed glass from the hand, with two samples per flute. On
// the counter the liquid stays level, so its colour and reflections can
// be painted straight onto the outer faces in the room's opaque batch.
function serving(id, share) {
  const size = glassSize(id), { r, h, mug, full } = size
  const [glass, drink, opacity] = counterDrinks[id]
  const wall = vessel(size, 2), p = wall.attributes.position
  const level = .012 + share * (full - .012), foam = mug && share
  const tint = new T.Color(glass), liquid = new T.Color(drink), paint = new T.Color()
  const colors = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = p.getY(i), radius = hypot(x, z)
    const angle = atan2(x, z), facet = cos((mug ? 12 : 16) * angle)
    const edge = y <= .012 || y > h - .003 || radius > r
    const gleam = Math.max(0, cos(3 * angle - .8)) ** 14
    paint.copy(tint)
    if (edge) paint.multiplyScalar(.93 + .28 * sin(7 * angle + 44 * y))
    else if (foam && y > level - .012) paint.set(0xffedcc)
    else if (y <= level) {
      paint.lerp(liquid, .94 + .06 * opacity).multiplyScalar(.85 + .6 * y / h + .19 * facet)
      paint.lerp(tint, .17 * gleam + (facet > .99 ? .038 : 0))
    } else paint.multiplyScalar(.66 + .12 * facet + .41 * gleam)
    paint.toArray(colors, i * 3)
  }
  wall.setAttribute('color', new T.BufferAttribute(colors, 3))
  wall.deleteAttribute('uv')
  if (!share) return wall

  const rim = r * .94, top = foam ? h - .002 : level
  const pieces = [solid([[top + .001, rim], [top, rim - .002], [top, 0]],
    (x, y, z) => foam ? 0xffefd1 : hypot(x, z) > rim - .001 ? 0xffdfac : drink, 24)]
  if (foam || id === 'gazirovka') {
    for (let i = 0; i < 17; i++) {
      const a = i * 2.4, side = foam ? .004 + .002 * cos(i) : .0011 + .00045 * cos(i)
      const d = (rim - side - .001) * Math.sqrt((i + .5) / 17)
      pieces.push(oval(d * sin(a), top, d * cos(a), side, .55 * side, side,
        foam ? 0xfff7e2 : 0xffce93, undefined, .15))
    }
  }
  const surface = mergeVertices(merge(pieces).deleteAttribute('uv'))
  return merge([wall, surface])
}

export function counterGlass(kit, id, x, y, d, { share = 1, upsideDown = false, angle = 0 } = {}) {
  const key = id + '/' + share
  if (!servings.has(key)) servings.set(key, serving(id, share))
  const base = upsideDown ? y + glassSize(id).h + .0005 : y - .001
  kit.shape(servings.get(key), x, base, d, 1, 1, 1, 0xffffff, angle, upsideDown ? PI : 0)
}

// Keep the whole tap or vending niche selectable, including the buttons.
export function dispenser({ shop, mark, since, hide }, id, at, size, lay) {
  offered({ shop, mark, since, hide }, id, at, size, lay, { open: true, refill: 3 })
}
