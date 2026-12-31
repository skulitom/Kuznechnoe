import { lightLevel } from './daylight.js'
import * as T from 'three'
import { atOnce, stepwise } from './frameBudget.js'
import { paintLater, strokesFor } from './latePaint.js'
import { indexedNormals } from './meshNormals.js'
import { mains, unlit } from './powerCut.js'
import { club, depot, firSite, terraceLevel } from './plazas.js'
import { shopAngle, shopPoint } from './shopPlan.js'

const tau = Math.PI * 2, { sin, cos } = Math
const v = (x, y, z) => new T.Vector3(x, y, z)
const gold = 0xffc451, scarlet = 0xc51224, warm = 0xffc06a
const ornaments = [scarlet, 0x00b5b5, gold, 0xf12930, 0xe6f5ff, 0xff902f]
function seeded() {
  let n = 2026
  return () => (n = (Math.imul(1664525, n) + 1013904223) >>> 0) / 4294967296
}

// Needle sprays share one small cutout texture. Keep the branch structure
// identical under the snow so changing season doesn't rearrange the tree.
function* needles(g, snow) {
  const random = seeded()
  g.lineCap = 'round'
  function line(x, y, u, w, width, colour) {
    g.strokeStyle = colour
    g.lineWidth = width
    g.beginPath()
    g.moveTo(x, y)
    g.lineTo(u, w)
    g.stroke()
  }
  function* shoot(x, y, a, len, order) {
    const dx = sin(a) * len, dy = -cos(a) * len
    line(x, y, x + dx, y + dy, 2 + order * 2, '#314832')
    const count = order === 2 ? 38 : order ? 15 : 32
    for (let i = 0; i < count; i++) {
      const t = i / count, f = (i % 2 ? 1 : -1)
      const turn = a + f * (.44 + random() * .58)
      const b = x + dx * t, c = y + dy * t
      if (order) {
        yield* shoot(b, c, turn, (order === 2 ? 144 : 43) * (1 - t * .78) * (.82 + random() * .33), order - 1)
      } else {
        const l = 7 + random() * 15
        const shade = Math.round(24 + random() * 18 + 11 * t)
        line(b, c, b + sin(turn) * l, c - cos(turn) * l, 2.9, 'hsl(154,43%,' + shade + '%)')
      }
    }
    if (snow && order === 1 && cos(a * 15 + y) < .38) {
      line(x, y, x + .94 * dx, y + .94 * dy, 14, '#abc9d3')
      line(x, y - 4, x + .88 * dx, y + .88 * dy - 4, 11, '#e8f7ff')
    }
    if (order) yield
  }
  yield* shoot(192, 505, 0, 464, 2)
}
function spray(snow) {
  const canvas = document.createElement('canvas')
  canvas.width = 384
  canvas.height = 512
  const texture = new T.CanvasTexture(canvas)
  texture.colorSpace = T.SRGBColorSpace
  paintLater(texture, needles(canvas.getContext('2d', { willReadFrequently: true }), snow))
  return texture
}

// One indexed mesh of curved sprays. The side shoots are tilted both
// ways so branches have depth from the square, stairs and aerial view.
function boughs(group, leaves) {
  const positions = [], uv = [], colors = [], indices = []
  const p = new T.Vector3()
  function branch(start, end, across, sag, tint) {
    const first = positions.length / 3
    for (let i = 0; i <= 3; i++) {
      const f = i / 3
      p.lerpVectors(start, end, f)
      p.y -= sag * 4 * f * (1 - f)
      for (const side of [-1, 1]) {
        positions.push(p.x + across.x * side, p.y + across.y * side, p.z + across.z * side)
        uv.push(side < 0 ? 0 : 1, f)
        const m = (.52 + .48 * f) * tint
        colors.push(m, m, m)
      }
      const k = first + 2 * i
      if (i) indices.push(k - 2, k, k - 1, k, k + 1, k - 1)
    }
  }
  function* finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
    geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(indices)
    yield
    indexedNormals(geo)
    const mesh = new T.Mesh(geo, leaves)
    mesh.castShadow = true
    group.add(mesh)
  }
  return { branch, finish }
}

// Hot centres and soft halos share one draw call without adding point
// lights to the rest of the town. Depth testing keeps them behind walls.
function bulbs(group, clock, dusk) {
  const positions = [], colours = [], widths = []
  function light(p, colour = warm, size = .42) {
    positions.push(...p)
    colours.push(...new T.Color(colour))
    widths.push(size)
  }
  function finish() {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
    geo.setAttribute('tint', new T.Float32BufferAttribute(colours, 3))
    geo.setAttribute('diameter', new T.Float32BufferAttribute(widths, 1))
    const pixels = { value: 1 }, viewport = new T.Vector4()
    const mat = new T.ShaderMaterial({
      uniforms: { clock, pixels, dusk },
      transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: `
        uniform float clock, pixels, dusk;
        attribute vec3 tint;
        attribute float diameter;
        varying vec3 colour;
        varying float shine;
        void main() {
          vec4 p = modelViewMatrix * vec4(position, 1.);
          gl_Position = projectionMatrix * p;
          float size = diameter * pixels * projectionMatrix[1][1] / max(.5, -p.z);
          gl_PointSize = clamp(size, 4., 160.);
          float pulse = .88 + .12 * sin(1.8 * clock + dot(position, vec3(1.4,3.1,6.)));
          shine = pulse * min(1., size * .36) * (.64 + .36 * dusk);
          colour = tint;
        }`,
      fragmentShader: `
        varying vec3 colour;
        varying float shine;
        void main() {
          vec2 st = gl_PointCoord * 2. - 1.;
          float r = dot(st, st);
          float core = 1. - smoothstep(.009, .032, r);
          float glow = .33 * exp(-7. * r) + .36 * exp(-39. * r);
          gl_FragColor = vec4(mix(colour, vec3(1.), .66 * core), (core + glow) * shine);
          #include <colorspace_fragment>
        }`,
    })
    const mesh = new T.Points(geo, mat)
    mesh.onBeforeRender = renderer => { pixels.value = renderer.getCurrentViewport(viewport).w * .5 }
    group.add(mesh)
  }
  return { light, finish }
}

function star(group, centre, r) {
  const coords = [], colours = []
  const rim = i => {
    const a = i * tau / 10, d = i % 2 ? .46 * r : r
    return centre.clone().add(v(sin(a) * d, cos(a) * d, 0))
  }
  for (const side of [-1, 1]) for (let i = 0; i < 10; i++) {
    coords.push(...centre.clone().add(v(0, 0, side * r * .32)), ...rim(i), ...rim(i + 1))
    const colour = new T.Color(i % 2 ? 0xffb623 : 0xffec87)
    for (let j = 0; j < 3; j++) colours.push(...colour)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  group.add(new T.Mesh(geo, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })))
}

function banner(group) {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 256
  const g = canvas.getContext('2d')
  g.fillStyle = '#a21526'
  g.fillRect(0, 0, 1024, 256)
  g.strokeStyle = '#ffcb68'
  g.lineWidth = 6
  g.strokeRect(10, 10, 1004, 236)
  g.fillStyle = '#fff2bd'
  g.font = 'bold italic 109px Georgia, serif'
  g.textAlign = 'center'
  g.fillText('С Новым годом!', 512, 161, 750)
  for (const x of [70, 954]) {
    g.save()
    g.translate(x, 128)
    for (let i = 0; i < 6; i++) {
      g.beginPath()
      g.moveTo(0, 0)
      g.lineTo(0, -48)
      g.moveTo(-11, -40)
      g.lineTo(0, -28)
      g.lineTo(11, -40)
      g.stroke()
      g.rotate(tau / 6)
    }
    g.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(new T.PlaneGeometry(6.28, 1.63), new T.MeshBasicMaterial({ map }))
  mesh.position.set(10, 6.22, .14)
  group.add(mesh)
}

// The terrace is a single shallow slope. Project the glow of the base
// along it, keeping the light pool off the faces of the lower steps.
function treeLight(group) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 128
  // Painted by the page itself. The graphics card would first have to learn how, and the walk would wait.
  const g = canvas.getContext('2d', { willReadFrequently: true })
  const glow = g.createRadialGradient(64, 64, 0, 64, 64, 64)
  glow.addColorStop(0, '#ffb24e00')
  glow.addColorStop(.69, '#ffb24eac')
  glow.addColorStop(.8, '#ffb24e44')
  glow.addColorStop(1, '#ffb24e00')
  g.fillStyle = glow
  g.fillRect(0, 0, 128, 128)
  const light = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(canvas), transparent: true, blending: T.AdditiveBlending, depthWrite: false,
  })
  const pool = new T.Mesh(new T.PlaneGeometry(7.1, 7.1), light)
  const { u, w } = firSite
  pool.position.set(u, terraceLevel(w) - club.floor + .009, w)
  pool.rotation.x = -Math.PI / 2 - Math.atan(terraceLevel(w + 1) - terraceLevel(w))
  group.add(pool)
  return light
}

// Batch the repeated shapes separately at each landmark so a view of the
// station never submits ornaments from the square or the shop.
function dressing(site, height, leaves, clock, dusk) {
  const group = new T.Group()
  group.position.set(site.x, height, site.z)
  group.rotation.y = -site.angle
  const foliage = boughs(group, leaves)
  const glow = bulbs(group, clock, dusk)
  const random = seeded()
  const shapes = new Map(), transform = new T.Object3D()
  const upright = v(0, 1, 0)
  function shape(type, p, w, h, d, colour, turn = 0) {
    transform.position.copy(p)
    transform.scale.set(w, h, d)
    if (typeof turn === 'number') transform.rotation.set(0, turn, 0)
    else transform.quaternion.setFromUnitVectors(upright, turn)
    transform.updateMatrix()
    if (!shapes.has(type)) shapes.set(type, [])
    shapes.get(type).push([transform.matrix.clone(), new T.Color(colour)])
  }
  const box = (...args) => shape('box', ...args)
  function rod(a, b, radius, colour, type = 'pole') {
    const diff = b.clone().sub(a)
    shape(type, a.clone().lerp(b, .5), radius, diff.length(), radius, colour, diff.normalize())
  }
  function bauble(p, r, colour) {
    shape('orb', p, r, r, r, colour)
    shape('pole', p.clone().add(v(0, r, 0)), r * .28, r * .32, r * .28, gold)
  }
  function bow(p, size) {
    for (const side of [-1, 1]) {
      const a = p.clone().add(v(side * size, size * .26, 0))
      rod(p, a, size * .45, scarlet, 'bow')
      rod(p, p.clone().add(v(side * size * .42, -size * 1.37, 0)), size * .18, scarlet)
    }
    bauble(p.clone().add(v(0, 0, size * .37)), .34 * size, gold)
  }
  function flake(p, r) {
    for (let i = 0; i < 6; i++) {
      const a = i * tau / 6
      const at = t => p.clone().add(v(sin(a) * r * t, cos(a) * r * t, 0))
      rod(p, at(1), .022, 0xffecbf, 'lit')
      for (const side of [-1, 1])
        rod(at(.58), at(.81).add(v(cos(a) * r * .22 * side, -sin(a) * r * .22 * side, 0)), .016, 0xffecbf, 'lit')
      glow.light(at(1), warm, .49)
    }
  }
  function rope(at, count, trim) {
    let prev = at(0)
    for (let i = 1; i <= count; i++) {
      const p = at(i / count)
      rod(prev, p, trim ? .061 : .014, trim ? 0x133728 : 0xaa702c)
      if (trim) {
        for (const sign of [-1, 1]) {
          const length = .19 + random() * .11
          foliage.branch(prev, p.clone().add(v(.09, sign * length * .5, .08)), v(-.04, sign * .13, .07), .01, 1)
        }
        if (i % 3 === 0) bauble(p.clone().add(v(0, -.089, .062)), .072, i % 2 ? gold : scarlet)
      }
      const q = p.clone().add(v(0, -.028, trim ? .146 : 0))
      glow.light(q, i % 7 ? warm : 0xff6650, .57)
      prev = p
    }
  }
  function* swag(x, y, z, length, loops, drop, flakes = false) {
    const width = length / loops
    for (let i = 0; i <= loops; i++) {
      const left = x + width * i
      bow(v(left, y, z + .13), flakes ? .31 : .18)
      if (i === loops) break
      rope(t => v(left + width * t, y - 4 * drop * t * (1 - t), z), Math.ceil(width * 6), true)
      if (flakes) {
        const centre = v(left + width * .5, y - drop, z)
        rod(centre, centre.clone().add(v(0, -.37, 0)), .012, gold)
        flake(centre.add(v(0, -.82, 0)), .47)
      }
      yield
    }
  }
  function gift(p, size, angle, paper, ribbon) {
    const h = size * (.75 + random() * .4)
    const lid = p.clone().add(v(0, h, 0))
    const body = p.clone().add(v(0, h * .5, 0))
    box(body, size, h, size, paper, angle)
    box(lid, size + .04, .09, size + .04, paper, angle)
    for (const a of [angle, angle + Math.PI / 2]) {
      box(body, size * .18, h + .1, size + .055, ribbon, a)
      const tip = lid.clone().add(v(cos(a) * size * .26, .14, -sin(a) * size * .26))
      rod(lid, tip, .073, ribbon, 'bow')
    }
  }
  function* tree() {
    const { u, w } = firSite
    const base = terraceLevel(w) - club.floor
    const at = (a, y, r) => v(u + r * sin(a), base + y, w + r * cos(a))
    const radius = h => .13 + 2.96 * Math.pow(Math.max(0, (9.5 - h) / 8.5), .87)
    shape('base', at(0, .135, 0), 2.72, .39, 2.72, 0x922027)
    for (const y of [.04, .296]) shape('base', at(0, y, 0), 2.746, .046, 2.746, gold)
    for (let i = 0; i < 64; i++) glow.light(at(i * tau / 64, .18, 2.73), warm, .44)
    rod(at(0, .3, 0), at(0, 9.38, 0), .114, 0x5d4333)
    rod(at(0, 9.37, 0), at(0, 10.38, 0), .038, gold)
    for (let i = 0; i < 19; i++) {
      const a = tau * i / 19
      gift(at(a, .33, 1.94 + .21 * random()), .44 + .28 * random(), a + .4 * random(),
        [0xb02437, 0x057474, 0x184679, 0xf1a33f][i % 4], i % 2 ? gold : 0xfff2ce)
    }
    yield
    // Let the walk resume between tiers, even on the lower, widest rows.
    for (let i = 0; i < 22; i++) {
      const h = 1.16 + .389 * i, r = radius(h)
      const count = Math.ceil(12 + 7 * r)
      for (let j = 0; j < count; j++) {
        const a = j * tau / count + i * 2.4 + random() * .1
        const span = Math.min(.89, .19 + r * .34) * (.71 + .38 * random())
        const baseY = h + .36 * r - .18
        const length = r * (.87 + .19 * random())
        const end = h + (random() - .5) * .59
        const start = at(a, baseY, .03)
        for (const side of [-1, 1]) {
          const tip = at(a + side * .058, end, length)
          foliage.branch(start, tip, v(cos(a) * span, span * side * .63, -sin(a) * span), .05 * r, .84 + .3 * random())
          foliage.branch(at(a, (baseY + end) / 2, length * .47),
            at(a + side * .18, end + .17, length * .98), v(cos(a) * span * .41, .32, -sin(a) * span * .41), .18, 1.05)
        }
      }
      yield
    }
    for (let i = 0; i < 9; i++) {
      const h = 1.53 + i * .895
      const count = Math.round(radius(h) * 5.6)
      for (let j = 0; j < count; j++) {
        const a = (j + .54 * (i % 2)) * tau / count
        const y = h + random() * .19
        const point = at(a, y, radius(y) + .013)
        const size = .092 + random() * .092
        bauble(point, size, ornaments[(2 * i + j) % ornaments.length])
        glow.light(at(a + Math.PI / count, h - .18, radius(h - .18) + .03),
          [0xff3358, 0x48caff, 0xffc22c, 0x7cffe2][(i + j) % 4], .77)
        rod(point, at(a, y + size + .19, radius(y) - .17), .009, gold)
      }
      const loops = Math.ceil(radius(h) * 2.4)
      rope(f => {
        const y = h + .42 - .39 * sin(f * Math.PI * loops) ** 2
        return at(tau * f + i * .57, y, radius(y) + .065)
      }, loops * 13, false)
      yield
    }
    const top = at(0, 10.44, 0)
    star(group, top, .95)
    for (const side of [-1, 1]) glow.light(top.clone().add(v(0, 0, side * .33)), warm, 3.6)
  }
  function* finish() {
    const pole = new T.CylinderGeometry(1, 1, 1, 6)
    const geo = {
      box: new T.BoxGeometry(), pole, lit: pole, base: new T.CylinderGeometry(1, 1, 1, 64),
      bow: new T.CylinderGeometry(1, .28, 1, 8), orb: new T.SphereGeometry(1, 12, 8),
    }
    const paint = new T.MeshLambertMaterial()
    const shiny = new T.MeshPhongMaterial({ specular: 0xfff1de, shininess: 24 })
    for (const [type, parts] of shapes) {
      const mat = type === 'lit' ? new T.MeshBasicMaterial() : type === 'orb' ? shiny : paint
      const mesh = new T.InstancedMesh(geo[type], mat, parts.length)
      parts.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, color)
      })
      mesh.castShadow = type === 'base' || type === 'box'
      group.add(mesh)
    }
    yield
    yield* foliage.finish()
    glow.finish()
    return group
  }
  return { tree, swag, finish, group }
}

export function newYear(scene, H, reduced) {
  const clock = { value: 0 }, dusk = { value: 0 }
  const textures = []
  const display = new T.Group()
  display.name = 'New Year'
  // The star, the snowflakes and the banner, which shine as long as there is power.
  const shining = []
  let leaves, pool, winter = false
  const greenery = () => new T.MeshLambertMaterial({ vertexColors: true, alphaTest: .31, side: T.DoubleSide })
  // One short garland uses all the special programs. The linker only
  // needs a texture handle, so leave the needle painting for the event.
  function samples() {
    const sprig = greenery()
    sprig.map = new T.Texture()
    sprig.map.colorSpace = T.SRGBColorSpace
    const piece = dressing(club, club.floor, sprig, clock, dusk)
    atOnce(piece.swag(0, 0, 0, .5, 1, .1, true))
    return atOnce(piece.finish()).children
  }
  const furnish = stepwise(function* () {
    leaves = greenery()
    const dress = (site, y) => dressing(site, y, leaves, clock, dusk)
    const square = dress(club, club.floor)
    yield* square.tree()
    yield
    pool = treeLight(square.group)
    yield* square.swag(1.15, 9.03, .48, 16.86, 4, .64, true)
    yield* square.swag(6.52, 2.97, 2.12, 6.2, 3, .23)
    banner(square.group)
    yield
    for (const angle of [depot.angle, depot.angle + Math.PI]) {
      const station = dress({ ...depot, angle }, H(depot.x, depot.z))
      yield* station.swag(-5.35, 3.5, 6.04, 5.12, 3, .23)
      display.add(yield* station.finish())
      yield
    }
    const [x, z] = shopPoint(0, 0)
    const shop = dress({ x, z, angle: shopAngle }, 28.01)
    yield* shop.swag(8.04, 2.45, 1.94, 3.76, 2, .16)
    yield* shop.swag(.12, 5.63, .29, 11.7, 4, .32, true)
    yield
    display.add(yield* square.finish())
    yield
    display.add(yield* shop.finish())
    yield
    display.traverse(({ material }) => { if (material?.isMeshBasicMaterial && material !== pool) shining.push(material) })
    leaves.map = textures[+winter] ??= spray(winter)
    scene.add(display)
    return display
  })
  function update(state, time) {
    // Prepare the right needles even when the tree is still out of sight.
    winter = state.season === 3
    display.visible = state.event === 'new-year'
    if (!display.visible) return
    furnish()
    leaves.map = textures[+winter] ??= spray(winter)
    clock.value = reduced ? 0 : time
    dusk.value = lightLevel(state, { morning: 0, daytime: 0, evening: .65, night: 1 })
    pool.opacity = dusk.value * .69 * mains(state)
    // At this value the bulbs are out, see `shine` above.
    dusk.value += (-.64 / .36 - dusk.value) * (1 - mains(state))
    const level = T.MathUtils.lerp(.02 + 2 * unlit(state), 1, mains(state))
    for (const { color } of shining) color.setScalar(level)
  }
  // Preparing the snowy needles doesn't need the full tree or a draw.
  function* snowyNeedles() {
    const strokes = strokesFor(textures[1] ??= spray(true))
    if (strokes) yield* strokes
  }
  return Object.assign(update, { furnish, samples, snowyNeedles })
}
