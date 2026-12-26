import * as T from 'three'
import { barkFinish, ferns, woodland } from './undergrowth.js'
import { pathLift } from './footpaths.js'
import { maxRings, standingPools } from './standingPools.js'
import { drape } from './paving.js'
import { Numbers } from './numbers.js'
import {
  deck, deckLevel, deckSpot, fallen, hikeRoots, hikeTrees, hikeUndergrowth, plate, poleRise, poles, post, puddles, trailDistance, trailSpot, warning,
} from './hikePlan.js'

const V = (...p) => new T.Vector3(...p)
const { sin, cos, hypot, floor, PI } = Math

// Both boards share one picture: the street plate on top, the warning below.
function boards() {
  const sheet = document.createElement('canvas')
  sheet.width = 512
  sheet.height = 1024
  const g = sheet.getContext('2d')
  g.fillStyle = '#e9e8e1'
  g.beginPath()
  g.roundRect(3, 3, 506, 144, 30)
  g.fill()
  g.strokeStyle = '#26282a'
  g.lineWidth = 4
  g.beginPath()
  g.roundRect(16, 16, 480, 118, 22)
  g.stroke()
  g.fillStyle = '#1b1d20'
  g.textAlign = 'center'
  g.font = '600 32px Arial, sans-serif'
  g.fillText('У Л И Ц А', 246, 52)
  g.font = '700 66px "Arial Narrow", Arial, sans-serif'
  g.fillText('ХО ШИ МИНА', 246, 116, 400)
  // A small green sprig at the end of the plate.
  g.strokeStyle = g.fillStyle = '#4e7a3c'
  g.lineWidth = 3
  g.beginPath()
  g.moveTo(462, 118)
  g.quadraticCurveTo(470, 84, 462, 44)
  g.stroke()
  for (let i = 0; i < 5; i++) for (const side of [-1, 1]) {
    g.beginPath()
    g.ellipse(465 + side * 9, 56 + i * 12, 9, 3.6, side * -.6, 0, 7)
    g.fill()
  }
  // Rust and dirt run down from the holes.
  g.fillStyle = '#7a5b3d2e'
  for (const x of [34, 478]) g.fillRect(x, 20, 5, 90)

  g.translate(0, 160)
  g.fillStyle = '#c23a2c'
  g.fillRect(0, 0, 512, 704)
  g.fillStyle = '#eceae4'
  g.fillRect(26, 26, 460, 652)
  g.fillStyle = '#c23a2c'
  g.font = '800 60px Arial, sans-serif'
  g.fillText('СТОЙ!', 256, 128)
  g.font = '800 47px Arial, sans-serif'
  g.fillText('ОПАСНАЯ ЗОНА!', 256, 190, 420)
  g.fillStyle = '#232324'
  g.font = '700 33px Arial, sans-serif'
  g.fillText('ПРОХОД ЗАПРЕЩЁН', 256, 272, 400)
  g.fillText('ВЕДУТСЯ ВЗРЫВНЫЕ РАБОТЫ', 256, 318, 410)
  g.strokeStyle = '#5a5a58'
  g.lineWidth = 2
  g.strokeRect(56, 376, 400, 262)
  g.font = '600 20px Arial, sans-serif'
  g.textAlign = 'left'
  for (const [i, [marks, text]] of [[1, 'ОДИН ПРОДОЛЖИТЕЛЬНЫЙ'], [2, 'ДВА ПРОДОЛЖИТЕЛЬНЫХ'], [3, 'ТРИ КОРОТКИХ']].entries()) {
    const y = 430 + i * 78
    g.fillStyle = '#c23a2c'
    for (let k = 0; k < marks; k++) g.fillRect(74 + k * (i === 2 ? 26 : 46), y - 12, i === 2 ? 18 : 40, 12)
    g.fillStyle = '#232324'
    g.fillText(text, 180, y, 260)
    g.fillStyle = '#8b8983'
    g.fillRect(180, y + 12, 220 - 30 * i, 4)
  }
  const map = new T.CanvasTexture(sheet)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return new T.MeshLambertMaterial({ map, alphaTest: .5, side: T.DoubleSide })
}

// Faces for boards, boots and the torn root plates. They share the finish of the bark.
function carver() {
  const positions = [], colours = [], uv = [], index = [], tone = new T.Color()
  function ring(points, colour, at) {
    const start = positions.length / 3
    tone.set(colour)
    for (const [i, p] of points.entries()) {
      positions.push(p.x, p.y, p.z)
      colours.push(tone.r, tone.g, tone.b)
      uv.push(...(at?.(p, i) ?? [.31, .47]))
    }
    return start
  }
  // Join two rings of the same size.
  function sew(a, b, n) {
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n
      index.push(a + i, b + i, a + j, a + j, b + i, b + j)
    }
  }
  function cap(start, n, flip = false) {
    for (let i = 1; i < n - 1; i++) index.push(start, start + (flip ? i + 1 : i), start + (flip ? i : i + 1))
  }
  // A sawn board between two points on its centre line.
  function board(a, b, wide, thick, colour, up = V(0, 1, 0)) {
    const axis = b.clone().sub(a), long = axis.length()
    axis.normalize()
    const side = V().crossVectors(up, axis).normalize().multiplyScalar(wide / 2)
    const rise = V().crossVectors(axis, side).normalize().multiplyScalar(thick / 2)
    const corner = (p, u, v) => p.clone().addScaledVector(side, u).addScaledVector(rise, v)
    const seed = a.x * 1.7 + a.z * 2.3
    const quad = (p, q, r, s, w, l) => {
      const i = ring([p, q, r, s], colour, (_, k) => [seed + (k === 1 || k === 2 ? w : 0), seed + (k > 1 ? l : 0)])
      index.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
    quad(corner(a, 1, 1), corner(a, -1, 1), corner(b, -1, 1), corner(b, 1, 1), wide, long * .4)
    quad(corner(a, -1, -1), corner(a, 1, -1), corner(b, 1, -1), corner(b, -1, -1), wide, long * .4)
    for (const u of [-1, 1]) quad(corner(a, u, u), corner(a, u, -u), corner(b, u, -u), corner(b, u, u), thick, long * .4)
    quad(corner(a, -1, 1), corner(a, 1, 1), corner(a, 1, -1), corner(a, -1, -1), wide, thick)
    quad(corner(b, 1, 1), corner(b, -1, 1), corner(b, -1, -1), corner(b, 1, -1), wide, thick)
  }
  function finish(scene, assets) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const material = barkFinish(assets)
    material.side = T.DoubleSide
    const mesh = new T.Mesh(geo, material)
    mesh.castShadow = mesh.receiveShadow = true
    scene.add(mesh)
    return mesh
  }
  return { ring, sew, cap, board, finish }
}

// Sections of a boot from the top of the shaft to the toe: front and back in side view, and
// half the width.
const sections = [
  [.05, 0, -.05, 0, .045], [.046, -.09, -.047, -.09, .043], [.062, -.15, -.052, -.19, .042], [.09, -.172, -.056, -.258, .043],
  [.125, -.19, .06, -.262, .045], [.17, -.205, .15, -.262, .047], [.212, -.22, .205, -.262, .04], [.236, -.242, .236, -.258, .014],
]
const outline = [[-.066, 0], [-.056, .037], [.0, .043], [.08, .043], [.17, .054], [.225, .04], [.246, 0]]
const soles = [...outline, ...outline.slice(1, -1).reverse().map(([x, w]) => [x, -w])]
function boot({ ring, sew, cap }, place, colour, sole) {
  const rows = sections.map(([a, b, c, d, w]) => ring(Array.from({ length: 8 }, (_, i) => {
    const t = i * PI / 4, u = (1 + cos(t)) / 2
    return V(c + (a - c) * u, d + (b - d) * u, w * sin(t)).applyMatrix4(place)
  }), colour))
  for (let i = 1; i < rows.length; i++) sew(rows[i - 1], rows[i], 8)
  cap(rows.at(-1), 8)
  const [top, low] = [-.258, -.285].map((y) => ring(soles.map(([x, w]) => V(x, y, w).applyMatrix4(place)), sole))
  sew(top, low, soles.length)
  cap(low, soles.length)
}

// Brown water in the hollows of the tread, with wet mud round it. It mirrors the light between
// the crowns, more so at a low angle, or the whole sky in an open yard. `spot` turns metres along
// and across one pool into a place on the map.
export function standingWater(H, { overcast = { value: 0 }, season = { value: new T.Vector3() } }, pools, { lift = .061, open = 0 } = {}) {
  // Cut each hollow on the same terrain triangles as the road. A fan
  // joining only the rim to the centre can float across a fold in the bank.
  // Keep the two axes in the UVs, so the waterline stays round after clipping.
  const batch = { vertices: new Numbers(), uv: new Numbers(), colours: [], index: [] }
  const white = new T.Color(0xffffff)
  const water = standingPools(season)
  for (const { long, wide, spot, lift: height = lift } of pools) {
    water.add(H, spot, long, wide, height)
    const at = (u, v) => [...spot(long * u, wide * v).slice(0, 2), u, v]
    const n = Math.ceil(1.6 * long)
    for (let i = -n; i < n; i++) {
      const a = i * 1.6 / n, b = (i + 1) * 1.6 / n
      drape(batch, [at(a, -1.6), at(a, 1.6), at(b, 1.6), at(b, -1.6)], height, white, H)
    }
  }
  const shape = new T.BufferGeometry()
  shape.setAttribute('position', new T.BufferAttribute(batch.vertices.used, 3))
  shape.setAttribute('uv', new T.BufferAttribute(batch.uv.used, 2))
  shape.setIndex(batch.index)
  return new T.Mesh(shape, new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3,
    uniforms: { overcast, season, open: { value: open }, rings: water.rings, ringCount: water.ringCount },
    vertexShader: `
      varying vec2 poolUV;
      varying vec3 p;
      void main() {
        poolUV = uv;
        p = position;
        gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
      }`,
    fragmentShader: `
      uniform float overcast, open;
      uniform vec4 rings[${maxRings}];
      uniform int ringCount;
      uniform vec3 season;
      varying vec2 poolUV;
      varying vec3 p;
      void main() {
        // Frozen over and covered with snow.
        if (season.z > .5) discard;
        // A damp outline remains as the shallow water recedes. The road
        // and its puddles share the same rain value from outdoorMaterials.
        float r = length(poolUV) + .1*sin(5.1*p.x + 2.*sin(3.7*p.z)) + .07*sin(9.3*p.z - 6.1*p.x) + .03*sin(31.*p.x + 23.*p.z);
        r += .08 - .19*air.z;
        if (r >= 1.27) discard;
        float water = 1. - smoothstep(.79, .89, r), mud = 1. - smoothstep(.86, 1.27, r);
        // Two small travelling crests catch the sky and turn the
        // reflection. Distances are in metres, even in a narrow rut.
        vec2 tilt = vec2(0.);
        float glint = 0.;
        for (int i = 0; i < ${maxRings}; i++) {
          if (i >= ringCount) break;
          vec2 delta = p.xz - rings[i].xy;
          float d = length(delta), t = rings[i].z;
          if (d > 1.3) continue;
          float wave = d - 1.15*t;
          float pulse = (1. - smoothstep(.035, .14, abs(wave))) * (1. - t) * rings[i].w;
          tilt += .28 * pulse * sin(62.*wave) * delta / max(d, .01);
          glint += pulse * cos(62.*wave);
        }
        vec3 away = normalize(p - cameraPosition), up = reflect(away, normalize(vec3(tilt.x,1.,tilt.y)));
        vec2 sky = up.xz / max(.12, up.y);
        float gap = smoothstep(.1, 1.1, sin(4.1*sky.x + 1.7*sin(2.3*sky.y)) + sin(3.3*sky.y - 1.9*sky.x) + .4*sin(11.*sky.x + 7.*sky.y));
        gap = mix(gap, .8 + .2*gap, open);
        vec3 crowns = mix(vec3(.028,.041,.02), mix(vec3(.42,.52,.63), vec3(.5,.53,.55), overcast), gap);
        float shine = .06 + .94*pow(1. - clamp(up.y, 0., 1.), 2.6);
        vec3 pool = mix(vec3(.066,.046,.028), crowns, shine);
        pool += vec3(.24,.27,.29) * max(-.06, glint);
        vec3 c = mix(vec3(.062,.043,.029), pool, water);
        gl_FragColor = vec4(c * mix(1., .8, overcast), mix(.62*mud, .93, water));
        #include <colorspace_fragment>
      }`,
  }))
}

export function hike(scene, H, assets, plants, roads, season, overcast) {
  const place = new T.Group()
  place.name = 'Ho Chi Minh trail'
  let seed = 23071
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { stems, trees } = hikeTrees()
  const { wood, finish } = woodland(place, H, assets, plants, rand)
  const carve = carver()
  const at = (s, off, rise = 0) => {
    const [x, z] = trailSpot(s, off)
    return V(x, H(x, z) + rise, z)
  }
  const clear = (x, z) => x < -2799 || !roads.blocked(x, z, null, 2.1)

  // Trees. Up close they turn into models with roots and knots. A spruce by the path also gets
  // the bare twigs that hang from the shaded part of its trunk.
  for (const [x, z, h, k] of trees) if (clear(x, z)) plants.trees.push([x, z, h, k])
  // The trail runs right past the stems. Two of them hold the street plate.
  for (const { x, z, h, r, kind } of stems) {
    if (roads.blocked(x, z, null, .8)) continue
    plants.trees.push([x, z, h, kind])
    if (kind > -1) continue
    const foot = H(x, z)
    for (let i = 0; i < 15; i++) {
      const a = i * 2.4 + rand(), y = 1.1 + 3.6 * rand(), reach = .45 + .95 * rand()
      const from = V(x + .6 * r * cos(a), foot + y, z + .6 * r * sin(a))
      const tip = from.clone().add(V(reach * cos(a), reach * (.16 * rand() - .24), reach * sin(a)))
      wood(from, tip, .011 + .035 * r, .003, 0x5f574d)
      wood(from.clone().lerp(tip, .5), tip.clone().add(V(.26 * sin(a), -.1, -.26 * cos(a))), .008, .002, 0x5f574d)
    }
  }
  const { ferns: sprouts, tufts, bushes, verge } = hikeUndergrowth()
  for (const [x, z, h] of [...tufts, ...verge]) if (!roads.blocked(x, z, null, .1)) plants.meadow.push(x, H(x, z) + .006, z, h)
  for (const [x, z, h] of bushes) if (clear(x, z)) plants.shrubs.push(x, H(x, z) - .04, z, h, 5 + floor(rand() * 3), rand() * .6, rand(), rand())
  ferns(place, sprouts, season, rand, H)

  // Footbridge: two logs from bank to bank, cross boards gone grey, and a pole to hold on to.
  const level = (s, off, rise = 0) => {
    const [x, z] = deckSpot(s, off)
    return V(x, deckLevel(s, H) + rise, z)
  }
  const stringers = [-.36, .36]
  for (const off of stringers) wood(level(deck.from - .25, off, -.155), level(deck.to + .25, off, -.155), .115, .1, 0x6f675b)
  const greys = [0x9b9385, 0x8a8375, 0xa49b8b, 0x7f786c, 0x958a78]
  // A little skew, less than half a gap even on the longest board.
  const spacing = (deck.to - deck.from) / deck.planks
  for (let i = 0; i < deck.planks; i++) {
    const s = deck.from + (i + .5) * spacing
    const skew = .018 * (rand() - .5), end = deck.half + .07 * (rand() - .5)
    carve.board(level(s - skew, -end, -.021), level(s + skew, end, -.021), .19, .042, greys[floor(rand() * 5)])
    // Dark nail heads in the grey wood, directly over the supporting logs.
    for (const off of stringers) {
      const head = level(s + skew * off / end, off, .002)
      carve.cap(carve.ring(Array.from({ length: 6 }, (_, j) =>
        head.clone().add(V(.009 * sin(j * PI / 3), 0, .009 * cos(j * PI / 3)))), 0x453a33), 6)
    }
  }
  let hand
  for (const s of [deck.from + .2, deck.from + 2.35, deck.from + 4.5, deck.to - .2]) {
    const head = level(s, -deck.half - .03, .93 + .05 * rand())
    wood(level(s, -deck.half - .06, -.32), head, .037, .031, 0x837a6b)
    if (hand) wood(hand, head, .03, .026, 0x9b9282)
    hand = head
  }
  // Birch poles in the wet, with a log across the near end of each run.
  for (const [from, to, off, n] of poles) {
    for (let i = 0; i < n; i++) {
      const side = off + (i - (n - 1) / 2) * .124, a = from + .22 * rand(), b = to - .22 * rand(), r = .049 + .013 * rand()
      const tone = [0x9f978a, 0xb0a99c, 0x8f8778, 0x857b6a][floor(rand() * 4)]
      let last = at(a, side, poleRise - r)
      for (let s = a + .7; s < b + .69; s += .7) {
        const next = at(Math.min(s, b), side + .03 * (rand() - .5), poleRise - r)
        wood(last, next, r, r * .97, tone)
        last = next
      }
    }
    wood(at(to + .1, off - .75, .03), at(to + .16, off + .7, .035), .062, .05, 0xcfc9bd)
  }
  // Sticks thrown into the mud.
  for (let i = 0; i < 26; i++) {
    const s = 53 + 9.4 * rand(), off = .9 * (rand() - .5), turn = rand() * 3.14, l = .25 + .45 * rand(), r = .008 + .011 * rand()
    wood(at(s - l * cos(turn), off - l * sin(turn) * .6, .045), at(s + l * cos(turn), off + l * sin(turn) * .6, .052), r, r * .6, 0x6d6151)
  }

  // Fallen trunks, some with the torn plate of roots and red-brown soil.
  for (const { a, b, r, t, plate: high } of fallen) {
    const pieces = 9, tone = high ? 0x72685a : 0x69624f
    const spots = Array.from({ length: pieces + 1 }, (_, i) => {
      const k = i / pieces, thick = r + (t - r) * k
      return at(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k + .05 * sin(i * 1.9), (high ? high * .62 * (1 - k) ** 2 : 0) + thick * .72)
    })
    for (let i = 0; i < pieces; i++) {
      wood(spots[i], spots[i + 1], r + (t - r) * i / pieces, r + (t - r) * (i + 1) / pieces, tone)
      for (let j = 0; j < (high ? 3 : 1); j++) {
        const turn = rand() * 3.14, reach = (high ? .35 : .12) + .4 * rand(), from = spots[i].clone().lerp(spots[i + 1], rand())
        wood(from, from.clone().add(V(reach * cos(turn), reach * sin(turn) + .05, reach * cos(turn * 1.7) * .6)), .017, .005, 0x5c5447)
      }
    }
    if (!high) {
      // A pale sawn face.
      const axis = spots[0].clone().sub(spots[1]).normalize(), side = V(-axis.z, 0, axis.x).normalize()
      carve.cap(carve.ring(Array.from({ length: 9 }, (_, i) => spots[0].clone().addScaledVector(axis, .006)
        .addScaledVector(side, r * .97 * cos(i * .698)).add(V(0, r * .97 * sin(i * .698), 0))), 0xb09a77), 9)
      continue
    }
    const axis = spots[0].clone().sub(spots[1]).setY(0).normalize(), side = V(-axis.z, 0, axis.x)
    const hub = spots[0].clone(), soil = H(hub.x, hub.z)
    const n = 23, reach = Array.from({ length: n }, () => high * (.56 + .56 * rand()))
    const rim = (scale, push, colour) => carve.ring(reach.map((l, i) => {
      const q = i / n * 6.283, p = hub.clone().addScaledVector(side, l * scale * cos(q)).add(V(0, l * scale * sin(q), 0)).addScaledVector(axis, push + .17 * rand())
      return p.setY(Math.max(p.y, soil - .12))
    }), colour, (p) => [p.x * .8 + p.z * .5, p.y * .8])
    const rows = [rim(.12, -.16, 0x352a22), rim(.6, -.1, 0x3a2d24), rim(1, 0, 0x463529), rim(.82, .08, 0x56402f), rim(.6, .1, 0x4a372a), rim(.35, .17, 0x5a4230), rim(.03, .2, 0x4a372a)]
    for (let i = 1; i < rows.length; i++) carve.sew(rows[i - 1], rows[i], n)
    for (let i = 0; i < 40; i++) {
      const q = rand() * 6.283, l = high * (.35 + .4 * rand()), out = hub.clone().addScaledVector(side, l * cos(q)).add(V(0, l * sin(q), 0)).addScaledVector(axis, .15)
      if (out.y < soil) continue
      const tip = out.clone().addScaledVector(side, (.35 + .5 * rand()) * cos(q)).add(V(0, (.3 + .5 * rand()) * sin(q) - .1, 0)).addScaledVector(axis, .3 * (rand() - .3))
      wood(out, tip, .024 + .028 * rand(), .006, 0x67503f)
    }
  }

  // The street plate hangs between two spruces, with one end pulled down by the boots.
  const [px, pz, heading] = trailSpot(plate.s, plate.off), ground = H(px, pz)
  const right = V(sin(heading), 0, -cos(heading)), away = V(cos(heading), 0, sin(heading))
  const lean = .13, along = right.clone().multiplyScalar(cos(lean)).add(V(0, sin(lean), 0)), rise = right.clone().multiplyScalar(-sin(lean)).add(V(0, cos(lean), 0))
  const middle = V(px, ground + plate.high, pz)
  const onPlate = (u, v, out = 0) => middle.clone().addScaledVector(along, u * plate.wide / 2).addScaledVector(rise, v * plate.tall / 2).addScaledVector(away, out)
  const [north, south] = stems, bough = (t, y) => V(t.x, H(t.x, t.z) + y, t.z)
  const cord = 0x4b4a44
  const ends = [onPlate(-.94, .8), onPlate(.94, .8)]
  const tied = [bough(south, 3.4), bough(north, 3.62)]
  wood(tied[0], ends[0], .008, .008, cord)
  wood(ends[1], tied[1], .008, .008, cord)
  wood(onPlate(-.94, 1), onPlate(.94, 1), .006, .006, cord)
  const leather = [0x2b2725, 0x201e1e, 0x4f3a2a, 0x5d4531, 0x34302c, 0x6b523a, 0x2f2a26, 0x474238, 0x23211f, 0x574634, 0x3e4a56]
  for (let i = 0; i < 27; i++) {
    // Most hang from the low end and from the cord beside it.
    const k = rand(), side = i < 14 ? 0 : i < 20 ? 1 : 2
    const hook = side === 0 ? ends[0].clone().lerp(tied[0], .02 + .42 * k) : side === 1 ? onPlate(-.96 + .42 * k, -.9, .02) : ends[1].clone().lerp(onPlate(.72, 1), k)
    const drop = .05 + .42 * rand() * (side === 2 ? .7 : 1), out = .13 * (rand() - .5)
    const top = hook.clone().add(V(out * away.x, -drop, out * away.z)), size = 1.02 + .16 * rand()
    const turn = new T.Quaternion().setFromEuler(new T.Euler((rand() - .5) * .5, rand() * 6.283, -.5 - .75 * rand(), 'YXZ'))
    boot(carve, new T.Matrix4().compose(top, turn, V(size, size, size)), leather[floor(rand() * leather.length)], rand() < .3 ? 0x8d8371 : 0x26231f)
    wood(hook, top, .004, .004, 0x3a3731)
  }

  // Flat boards with their picture: the plate, and the warning on its red post.
  const cards = new T.BufferGeometry(), corners = [], uvs = [], faces = []
  function card(quad, [top, bottom]) {
    const i = corners.length / 3
    for (const p of quad) corners.push(...p.toArray())
    uvs.push(0, bottom, 1, bottom, 1, top, 0, top)
    faces.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  card([onPlate(-1, -1, .012), onPlate(1, -1, .012), onPlate(1, 1, .012), onPlate(-1, 1, .012)], [1, 1 - 150 / 1024])
  carve.board(onPlate(-.97, 0, -.004), onPlate(.97, 0, -.004), .02, plate.tall * .97, 0xa7a49c, rise)
  {
    const foot = at(...warning), from = at(141, 2), look = V(from.x - foot.x, 0, from.z - foot.z).normalize(), across = V(look.z, 0, -look.x)
    const spot = (u, v, out) => foot.clone().addScaledVector(across, u).add(V(0, v, 0)).addScaledVector(look, out)
    wood(spot(0, -.3, -.04), spot(0, 2.02, -.04), .034, .034, 0x8d3a2d)
    carve.board(spot(-.39, 1.505, 0), spot(.39, 1.505, 0), .02, 1.07, 0x9a968e)
    card([spot(-.39, .97, .014), spot(.39, .97, .014), spot(.39, 2.04, .014), spot(-.39, 2.04, .014)], [1 - 160 / 1024, 1 - 864 / 1024])
  }
  cards.setAttribute('position', new T.Float32BufferAttribute(corners, 3))
  cards.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  cards.setIndex(faces)
  cards.computeVertexNormals()
  const pictures = new T.Mesh(cards, boards())
  pictures.receiveShadow = true
  place.add(pictures)

  // A short post in front of the two boulders, with a weathered board on top.
  const stand = at(...post)
  wood(stand.clone().add(V(0, -.2, 0)), stand.clone().add(V(.02, .98, .01)), .072, .068, 0x8b7f6c)
  carve.board(stand.clone().add(V(-.2, 1, -.16)), stand.clone().add(V(.22, 1.03, .17)), .24, .035, 0x6f8475)

  finish()
  carve.finish(place, assets)
  // Roots worn smooth by feet. Trodden snow covers them.
  const tread = woodland(place, H, assets, plants, rand)
  for (const points of hikeRoots()) {
    let last
    for (const [i, [x, z, r]] of points.entries()) {
      // Both ends disappear into the ground. Only the exposed middle
      // stands proud of the raised tread, polished pale by passing feet.
      const d = trailDistance(x, z)
      const lift = pathLift * T.MathUtils.clamp((.68 - d) / .27, 0, 1)
      const buried = i === 0 || i === points.length - 1
      const p = V(x, H(x, z) + (buried ? -r : lift + .1 * r), z)
      if (last) tread.wood(last, p, points[i - 1][2], r, d < .48 ? 0x96826b : 0x665241)
      last = p
    }
  }
  const roots = tread.finish(), pools = standingWater(H, { overcast, season }, puddles.map(([s, off, long, wide]) => ({ long, wide, spot: (u, w) => trailSpot(s + u, off + w) })))
  place.add(pools)
  scene.add(place)
  const centre = V(trailSpot(80)[0], 0, trailSpot(80)[1])
  return {
    update(eye) {
      place.visible = hypot(eye.x - centre.x, eye.z - centre.z) < 380
      roots.visible = pools.visible = season.value.z < .5
    },
  }
}
