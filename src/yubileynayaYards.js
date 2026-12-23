import { gableRoof } from './yardRoofs.js'
import { shedDoor } from './yardDoors.js'

// Small buildings in the yards of Yubileynaya. The shed at the west end follows the view of
// August 2019, the old shop and the steel garage those of 2022 and May 2025. Trees hide the
// south side of the shop and the grey store behind the garage, so those walls are estimates.
export const blockShed = 1302596860, laneShop = 1096724029, steelGarage = 291576677, greyStore = 291576678
export const yardHouses = new Set([blockShed, laneShop, steelGarage, greyStore])

const { hypot, atan2, max, min, sin } = Math
const timber = 0x4b3e33, dark = 0x38332e, zinc = 0x9aabb5

// Painted walls, unrolled in metres: 14 across, and a strip 3.5 high for each row.
const across = 14, high = 3.5, rows = 4
function plaster(surface) {
  let seed = 90217
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  return surface(1024, 1024, (c, W, H) => {
    const tall = H / rows, m = W / across
    const base = ['#b0966a', '#ab9166', '#8b8b84', '#ad9367']
    for (let row = 0; row < rows; row++) {
      const top = row * tall, foot = top + tall
      c.save()
      c.beginPath()
      c.rect(0, top, W, tall)
      c.clip()
      c.fillStyle = base[row]
      c.fillRect(0, top, W, tall)
      const blot = (x, y, r, squash, colour) => {
        c.fillStyle = colour
        c.beginPath()
        for (let k = 0; k < 13; k++) {
          const t = k * Math.PI * 2 / 13, q = r * (.62 + .5 * random())
          c.lineTo(x + q * Math.cos(t), y + q * squash * sin(t))
        }
        c.fill()
      }
      for (let i = 0; i < 90; i++) blot(random() * W, top + random() * tall, 8 + 46 * random(), .7, ['#fff2d40e', '#4a331512', '#7a542414'][i % 3])
      // Rain has washed the paint off in streaks below the eaves and splashed the foot.
      for (let i = 0; i < 46; i++) {
        const x = random() * W, long = tall * (.15 + .6 * random())
        const fade = c.createLinearGradient(0, top, 0, top + long)
        fade.addColorStop(0, i % 3 ? '#3f362a38' : '#9a978c70')
        fade.addColorStop(1, '#3f362a00')
        c.fillStyle = fade
        c.fillRect(x, top, 2 + 9 * random(), long)
      }
      for (let i = 0; i < 130; i++) blot(random() * W, foot - random() ** 2 * .42 * m, 3 + 12 * random(), .5, i % 3 ? '#6e675a5c' : '#4f4a3f50')
      if (row !== 2) {
        // Bare cement where the paint has let go. The long patch is by the grey door.
        for (let i = 0; i < 17; i++) blot(random() * W, top + (.2 + .75 * random()) * tall, 3 + 11 * random(), 1.3, '#8f8c81d0')
        if (!row) for (const [x, y, r] of [[9.1, 1.5, 12], [9.3, 1.9, 15], [9.2, 2.4, 13], [9.5, 2.8, 12], [8.9, 2.9, 9]]) blot(x * m, top + y * m, r, 2, '#918e84e0')
      }
      c.strokeStyle = '#3d342970'
      c.lineWidth = 1
      for (let i = 0; i < 9; i++) {
        let x = random() * W, y = top + random() * tall
        c.beginPath()
        c.moveTo(x, y)
        for (let k = 0; k < 7; k++) c.lineTo(x += 9 * (random() - .5), y += 4 + 12 * random())
        c.stroke()
      }
      for (let i = 0; i < 6500; i++) {
        c.fillStyle = i % 2 ? '#3a2f1f16' : '#fff7e414'
        c.fillRect(random() * W, top + random() * tall, 1 + 2 * random(), 1 + random())
      }
      c.restore()
    }
  })
}

// Profiled steel sheet: six ribs across 1.2 m, with rust in the troughs.
const sheetWidth = 1.2
function profile(surface) {
  let seed = 5531
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  return surface(256, 512, (c, w, h) => {
    c.fillStyle = '#dfe2e2'
    c.fillRect(0, 0, w, h)
    const rib = w / 6
    for (let i = 0; i < 6; i++) for (const [at, wide, tone] of [[0, 5, '#5a615f8c'], [5, 6, '#ffffff80'], [23, 4, '#ffffff40'], [27, 5, '#5a615f5e']]) {
      c.fillStyle = tone
      c.fillRect(i * rib + at, 0, wide, h)
    }
    for (let i = 0; i < 70; i++) {
      c.fillStyle = i % 3 ? '#5f544a18' : '#f5f7f722'
      c.fillRect(random() * w, random() * h, 1 + 5 * random(), 20 + 120 * random())
    }
    for (let i = 0; i < 500; i++) {
      c.fillStyle = '#6b3d2438'
      c.fillRect(random() * w, random() * h, 1 + 2 * random(), 1 + 3 * random())
    }
  })
}

export function yubileynayaYards({ buildings, H, frame, rod, solid, tops, garageBatches, scene, surface, season, Batch, plants }) {
  const rings = new Map(buildings.filter(([id]) => yardHouses.has(id)).map(([id, ring]) => [id, ring]))
  if (rings.size < yardHouses.size) return
  const { stone, cover } = garageBatches
  const walls = new Batch(), steel = new Batch()
  steel.roof = tops.roof
  const ground = (ring) => {
    const grades = ring.map(([x, z]) => H(x, z))
    return [max(...grades), min(...grades)]
  }
  // One frame for each wall, centred, with positive depth facing out.
  const sides = (ring, base) => ring.map(([x, z], i) => {
    const [X, Z] = ring[(i + 1) % ring.length]
    return { ...frame((x + X) / 2, base, (z + Z) / 2, atan2(Z - z, X - x)), w: hypot(X - x, Z - z) }
  })
  const quad = ({ local }, a, b, lo, hi, d = 0) => [local(a, lo, d), local(b, lo, d), local(b, hi, d), local(a, hi, d)]
  const footing = (side, drop, top = 0, tone = 0x8b867c, d = .03) => solid.face(quad(side, -side.w / 2 - d, side.w / 2 + d, -drop - .35, top, d), tone)
  // Concrete blocks, 39 by 19 cm.
  const blocks = (side, a, b, lo, hi, tint, d = 0) => stone.face(quad(side, a, b, lo, hi, d), tint, [a / 7, lo / 5.7, b / 7, lo / 5.7, b / 7, hi / 5.7, a / 7, hi / 5.7])
  const painted = (side, row, from, hi, d = 0) => {
    const a = from / across, b = (from + side.w) / across, v = 1 - (row + 1) / rows, t = v + hi / high / rows
    walls.face(quad(side, -side.w / 2, side.w / 2, 0, hi, d), 0xffffff, [a, v, b, v, b, t, a, t])
  }

  {
    const ring = rings.get(blockShed), [hill, dale] = ground(ring), base = hill + .1
    const all = sides(ring, base), [east, north, west, south] = all
    const eave = 2.46, rise = 1.42, tint = 0xe8e4da
    for (const side of all) footing(side, base - dale)
    for (const side of [east, west]) blocks(side, -side.w / 2, side.w / 2, 0, eave, tint)
    for (const side of [north, south]) {
      const { local, w } = side, a = w / 14, v = eave / 5.7
      stone.face([local(-w / 2, 0, 0), local(w / 2, 0, 0), local(w / 2, eave, 0), local(0, eave + rise, 0), local(-w / 2, eave, 0)], tint,
        [-a, 0, a, 0, a, v, 0, v + rise / 5.7, -a, v], [0, 1, 2, 0, 2, 4, 4, 2, 3])
    }
    gableRoof({ cover, solid, rod }, south.local(0, eave + rise, 0), north.local(0, eave + rise, 0),
      { half: north.w / 2, reach: north.w / 2 + .36, rise, over: .34, tint: 0x5d5a55, trim: timber, ridge: 0x66625c })
    // Two leaves of dark sheet under a strip of flashing.
    shedDoor(frame(...north.local(.12, 0, 0), atan2(ring[2][1] - ring[1][1], ring[2][0] - ring[1][0])), garageBatches, 2.16, 2.14, 0x4d5054, 3)
    const { local, box, w } = north
    solid.face([local(-w / 2 - .3, eave + .02, .03), local(w / 2 + .3, eave + .02, .03), local(w / 2 + .3, eave - .15, .44), local(-w / 2 - .3, eave - .15, .44)], 0x76828a)
    box(.12, 2.26, .03, 2.62, .16, .1, 0x9d988c)
  }

  {
    const ring = rings.get(laneShop), [hill, dale] = ground(ring), base = hill + .06, drop = base - dale
    const main = [ring[7], ring[0], ring[1], ring[6]]
    const [south, east, north, west] = sides(main, base)
    const x = main.reduce((s, p) => s + p[0] / 4, 0), z = main.reduce((s, p) => s + p[1] / 4, 0)
    const angle = atan2(ring[0][1] - ring[7][1], ring[0][0] - ring[7][0])
    const shop = frame(x, base, z, angle), { local, box, lamp } = shop
    const L = south.w / 2, D = (east.w + west.w) / 4, eave = 2.84, over = .5, rise = 1.62
    for (const side of [south, east, north, west]) footing(side, drop, .12, 0x827d72)
    painted(east, 0, 0, eave)
    painted(north, 0, east.w, eave)
    painted(south, 1, 0, eave)
    painted(west, 1, south.w, eave)
    // Corner pillars of split block stand a little proud of the paint.
    for (const s of [-1, 1]) for (const t of [-1, 1]) {
      const c = shop.local(s * (L - .25), 0, t * (D - .25))
      for (let k = 0; k < 4; k++) blocks(frame(c.x, base, c.z, angle + k * Math.PI / 2), -.31, .31, -drop - .3, eave, 0xd6d3c6, .31)
    }

    // Hipped roof of silvery sheet. Its ribs run down every slope.
    const U = L + over, V = D + over, r = U - V, peak = eave + rise, lip = eave - .02
    const run = hypot(V, rise + .02)
    const slope = (a, b, c, d, wide, top) => {
      const s = wide / sheetWidth, t = top / sheetWidth, v = run / 2.4
      steel.face(d ? [a, b, c, d] : [a, b, c], zinc, d ? [-s, 0, s, 0, t, v, -t, v] : [-s, 0, s, 0, 0, v], d ? undefined : [0, 1, 2])
    }
    const at = (s, t) => local(s * U, lip, t * V), crest = (s) => local(s * r, peak, 0)
    slope(at(-1, 1), at(1, 1), crest(1), crest(-1), U, r)
    slope(at(1, -1), at(-1, -1), crest(-1), crest(1), U, r)
    slope(at(1, 1), at(1, -1), crest(1), null, V)
    slope(at(-1, -1), at(-1, 1), crest(-1), null, V)
    solid.face([at(-1, -1), at(1, -1), at(1, 1), at(-1, 1)].map((p) => { p.y -= .05; return p }), dark)
    rod(crest(-1), crest(1), .055, 0xa7b4bb)
    for (const s of [-1, 1]) {
      for (const t of [-1, 1]) rod(at(s, t), crest(s), .042, 0xa7b4bb)
      box(0, lip - .06, s * (V - .03), 2 * U, .11, .05, timber)
      box(s * (U - .03), lip - .06, 0, .05, .11, 2 * V, timber)
    }

    // The low store on the north side, with dark boards under its roof.
    const [pe, pn, pw] = sides([ring[2], ring[3], ring[4], ring[5]], base)
    const wall = 2.02
    for (const [side, from] of [[pe, 0], [pn, pe.w], [pw, pe.w + pn.w]]) {
      footing(side, drop, .1, 0x827d72)
      painted(side, 3, from, wall)
    }
    const top = 2.74, low = 2.1
    for (const [side, s] of [[pe, -1], [pw, 1]]) {
      const inner = s * side.w / 2
      solid.face([side.local(inner, wall, 0), side.local(-inner, wall, 0), side.local(-inner, low + .05, 0), side.local(inner, top - .06, 0)], 0x3f3830)
    }
    const edge = (s, back) => pn.local(s * (pn.w / 2 + .22), back ? top : low, back ? -pe.w - .02 : .34)
    const w = (pn.w / 2 + .22) / sheetWidth
    steel.face([edge(-1), edge(1), edge(1, true), edge(-1, true)], zinc, [-w, 0, w, 0, w, .86, -w, .86])
    solid.face([edge(-1), edge(1), edge(1, true), edge(-1, true)].map((p) => { p.y -= .045; return p }), dark)
    for (const s of [-1, 1]) rod(edge(s), edge(s, true), .035, timber)
    rod(edge(-1), edge(1), .035, timber)

    const door = (side, u, wide, tall, paint, i) => {
      const p = side.local(u, 0, 0), q = side.local(u + 1, 0, 0)
      shedDoor(frame(p.x, base + .04, p.z, atan2(q.z - p.z, q.x - p.x)), garageBatches, wide, tall, paint, i)
    }
    door(north, 2.38 - north.w / 2, .92, 1.94, 0x929c98, 1)
    door(pn, .52, .84, 1.82, 0x87918e, 4)
    // Closed shutter and door towards the post office path: estimates.
    door(south, -1.9, 1, 2.02, 0x7f8986, 6)
    south.box(1.15, 1.5, .03, 1.62, 1.16, .07, 0x56524a)
    for (let i = 0; i < 9; i++) south.box(1.15, 1 + i * .125, .08, 1.5, .112, .03, i % 4 ? 0x9da6a4 : 0x8f9896)
    south.box(1.15, .88, .09, 1.78, .06, .2, 0x9aa2a2)
    south.box(3.52, 1.5, .012, .44, .32, .016, 0xe9e7dd)
    south.box(3.52, 1.5, .022, .34, .02, .01, 0x77736a)
    // The empty frame of the old square sign still hangs from the corner.
    const sign = [L + .5, 2.42, D - .16], white = 0xe4e5df
    for (const s of [-1, 1]) {
      box(sign[0], sign[1] + s * .345, sign[2], .76, .066, .13, white)
      box(sign[0] + s * .345, sign[1], sign[2], .066, .63, .13, white)
      rod(local(L + .02, sign[1] + s * .24, sign[2]), local(L + .14, sign[1] + s * .24, sign[2]), .016, 0x5b5852)
    }
    // Conduit up the pillar to a lamp above the eaves.
    const nc = [L - .62, -D - .02]
    rod(local(nc[0], .9, nc[1] - .03), local(nc[0], eave - .1, nc[1] - .03), .016, 0x4d423a)
    rod(local(nc[0], eave - .1, nc[1] - .03), local(nc[0], eave - .1, -V - .03), .016, 0x4d423a)
    lamp([nc[0], eave - .1, -V - .03], [nc[0] - 1.05, eave + 1.75, -V - .4], .72)

    // Birch, and the shrubs that crowd the corner towards the lane.
    plants.trees.push([1210, -187.2, 14.6, 1], [1213.1, -197.4, 5.6, 0], [1196.6, -207.4, 17.5, 2], [1181.2, -207.2, 19, 3])
    let seed = 40961
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    for (const [cx, cz, spread, tall, count] of [[1211.9, -190.6, 1.7, 1.8, 13], [1208.6, -191.3, 1.5, 1.5, 9], [1199.2, -201.4, 1.1, 1.4, 6]])
      for (let k = 0; k < count; k++) {
        const t = 2.4 * k, d = spread * Math.sqrt((k + .5) / count), sx = cx + d * Math.cos(t), sz = cz + d * sin(t)
        plants.shrubs.push(sx, H(sx, sz) - .15, sz, tall * (.75 + .4 * rand()), 5 + Math.floor(3 * rand()), .2 + .4 * rand(), .3 + .4 * rand(), rand())
      }
  }

  // Rust-red ribbed sheets between dark posts, with a deep fascia and a flat top.
  {
    const ring = rings.get(steelGarage), [hill, dale] = ground(ring), base = hill + .08, drop = base - dale, tall = 3.42
    const all = sides(ring, base)
    for (const [i, side] of all.entries()) {
      const { box, w } = side, n = Math.round(w / .86), step = w / n
      footing(side, drop)
      for (let k = 0; k < n; k++) {
        const a = -w / 2 + k * step, s = step / sheetWidth
        const tone = [0x7b4a3e, 0x70433a, 0x845245, 0x774639, 0x6b4038][(3 * k + i) % 5]
        steel.face(quad(side, a, a + step, -.04, tall, 0), tone, [0, 0, s, 0, s, 1.4, 0, 1.4])
        if (k) box(a, tall / 2, .014, .036, tall, .03, 0x46302a)
      }
      box(0, tall - .12, .05, w + .16, .3, .12, 0x4a4139)
      for (const s of [-1, 1]) box(s * (w / 2 - .03), tall / 2, .02, .15, tall, .1, dark)
    }
    tops.face(ring.map(([x, z]) => [x, base + tall + .02, z]), 0x5d564e)
    // Gates towards the path: an estimate.
    const gate = all[3], p = gate.local(-.9, 0, 0)
    shedDoor(frame(p.x, base, p.z, atan2(ring[0][1] - ring[3][1], ring[0][0] - ring[3][0])), garageBatches, 2.7, 2.5, 0x6a4037, 2)
  }

  // Grey rendered store with a red-brown edge to its shallow roof.
  {
    const ring = rings.get(greyStore), [hill, dale] = ground(ring), base = hill + .06, drop = base - dale
    const all = sides(ring, base), front = 3.3, back = 2.85, trim = 0x7c4a3c
    const [east, north, west, south] = all
    for (const side of all) footing(side, drop)
    painted(east, 2, 0, front)
    painted(west, 2, 0, back)
    for (const [side, s] of [[north, 1], [south, -1]]) {
      const { local, w } = side, a = 8.2 / across, b = (8.2 + w) / across, v = 1 - 3 / rows, up = (h) => v + h / high / rows
      const [l, r] = s > 0 ? [front, back] : [back, front]
      walls.face([local(-w / 2, 0, 0), local(w / 2, 0, 0), local(w / 2, r, 0), local(-w / 2, l, 0)], 0xffffff, [a, v, b, v, b, up(r), a, up(l)])
    }
    const e = .28, E = east.w / 2 + e, fall = (front - back) / north.w
    const at = (side, s, h) => side.local(s * E, h, e)
    const roof = [at(east, -1, front - fall * -e), at(east, 1, front - fall * -e), at(west, -1, back - fall * e), at(west, 1, back - fall * e)]
    const s = E / sheetWidth
    steel.face(roof, 0x8a5a4a, [-s, 0, s, 0, s, 2.6, -s, 2.6])
    solid.face(roof.map((p) => { const q = p.clone(); q.y -= .05; return q }), dark)
    for (let k = 0; k < 4; k++) rod(roof[k], roof[(k + 1) % 4], .055, trim)
    const p = west.local(1.4, 0, 0)
    shedDoor(frame(p.x, base, p.z, atan2(ring[3][1] - ring[2][1], ring[3][0] - ring[2][0])), garageBatches, 1.1, 2.05, 0x5e625f, 5)
    for (const u of [-2.2, -.6]) {
      west.box(u, 2.1, .02, .86, .5, .06, 0x34383a)
      for (let i = -2; i <= 2; i++) west.box(u + i * .16, 2.1, .06, .022, .5, .02, 0x716b62)
      west.box(u, 1.82, .06, .98, .05, .14, 0x9b978c)
    }
  }

  walls.finish(scene, plaster(surface), {}, true)
  const roofs = steel.finish(scene, profile(surface), {}, true)
  // Snow lies on the slopes and leaves the upright sheets of the garage clear.
  roofs.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader = 'uniform vec3 season;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.73,.77,.79),season.z*.93*smoothstep(.45,.7,abs(inverseTransformDirection(normal,viewMatrix).y)));`)
  }
}
