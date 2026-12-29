import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { bees, butterflies, mostBees, mostButterflies } from './insectPlan.js'
import { paintLater } from './latePaint.js'
import { outsideView, viewSlope } from './spatialBatches.js'
import { readyMade } from './unshaped.js'

const { PI, sin, cos, min, max, hypot } = Math

// Outlines of the right wings, seen from above. One unit is the distance from
// the body to the wingtip, across and towards the head.
const rounded = {
  fore: [[.02, .2], [.3, .46], [.62, .7], [.88, .8], [.99, .72], [.97, .5], [.88, .26], [.8, .08], [.5, .02], [.04, .04]],
  hind: [[.02, .12], [.36, .14], [.68, .08], [.82, -.12], [.8, -.4], [.64, -.62], [.4, -.7], [.2, -.6], [.07, -.3]],
}
// Vanessids have a notched forewing and a corner on the hindwing.
const angular = {
  fore: [[.02, .2], [.3, .48], [.62, .7], [.86, .78], [.98, .7], [.94, .54], [.87, .4], [.88, .22], [.82, .06], [.5, .02], [.04, .04]],
  hind: [[.02, .12], [.36, .14], [.68, .08], [.82, -.08], [.8, -.28], [.86, -.44], [.7, -.52], [.56, -.68], [.34, -.68], [.18, -.56], [.07, -.3]],
}
const leafy = {
  fore: [[.02, .2], [.3, .5], [.6, .74], [.84, .84], [1, .86], [.94, .66], [.9, .42], [.84, .16], [.5, .03], [.04, .04]],
  hind: [[.02, .12], [.36, .14], [.68, .1], [.8, -.1], [.88, -.32], [.68, -.52], [.44, -.66], [.22, -.58], [.07, -.3]],
}
const shapes = { brimstone: leafy, tortoiseshell: angular, peacock: angular, admiral: angular, mourningCloak: angular }
export const outline = points => new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)), true, 'catmullrom', .5).getPoints(points.length * 4).slice(0, -1)

// Four pictures across: two rows of the upper sides, each above its undersides.
const side = 256, unit = 150, across = 4, down = 4
const pixel = (x, y) => [8 + x * unit, side / 2 - y * unit]
function* wings(g) {
  for (const [i, { id }] of butterflies.entries()) {
    const shape = shapes[id] ?? rounded
    for (const under of [false, true]) {
      yield
      g.save()
      g.translate(i % across * side, (Math.floor(i / across) * 2 + under) * side)
      g.beginPath()
      g.rect(0, 0, side, side)
      g.clip()
      for (const wing of ['hind', 'fore']) paintWing(g, id, wing, under, outline(shape[wing]))
      // The bodies have their own colours, and take them from this corner.
      g.fillStyle = '#fff'
      g.fillRect(side - 26, 0, 26, 26)
      g.restore()
    }
  }
}
// Nobody sees the wings from afar, so they are painted in the pauses of the walk.
function paintWings() {
  if (typeof document === 'undefined') return null
  const canvas = document.createElement('canvas')
  canvas.width = across * side
  canvas.height = down * side
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  // By the page itself. The graphics card would first have to learn how, and the walk would wait.
  paintLater(map, wings(canvas.getContext('2d', { willReadFrequently: true })))
  return map
}
function paintWing(g, id, wing, under, line) {
  const fore = wing === 'fore'
  const path = () => {
    g.beginPath()
    line.forEach(({ x, y }, i) => g[i ? 'lineTo' : 'moveTo'](...pixel(x, y)))
    g.closePath()
  }
  const fill = colour => {
    // A little over the edge, so no background shows in the distance.
    path()
    g.fillStyle = g.strokeStyle = colour
    g.lineWidth = 9
    g.stroke()
    g.fill()
  }
  const inside = draw => {
    g.save()
    path()
    g.clip()
    draw()
    g.restore()
  }
  const dot = (x, y, r, colour, ry = r, turn = 0) => {
    g.fillStyle = colour
    g.beginPath()
    g.ellipse(...pixel(x, y), r * unit, ry * unit, turn, 0, 2 * PI)
    g.fill()
  }
  const rim = (width, colour) => {
    path()
    g.strokeStyle = colour
    g.lineWidth = 2 * width * unit
    g.stroke()
  }
  const strip = (points, width, colour) => {
    g.strokeStyle = colour
    g.lineWidth = width * unit
    g.lineJoin = g.lineCap = 'round'
    g.beginPath()
    points.forEach(([x, y], i) => g[i ? 'lineTo' : 'moveTo'](...pixel(x, y)))
    g.stroke()
  }
  // Veins fan out from where the wing joins the body.
  const veins = (colour, width = .008) => {
    const [x, y] = fore ? [.05, .13] : [.05, .02]
    for (let i = 0; i < 9; i++) {
      const a = fore ? .92 - i * .125 : .12 - i * .19, r = 1.35
      strip([[x, y], [x + .4 * cos(a - .08), y + .4 * sin(a - .08)], [x + r * cos(a), y + r * sin(a)]], width, colour)
    }
  }
  // Marks along the outer margin, at a given distance inside it.
  const margin = (from, to, n, inset, draw) => {
    const [cx, cy] = fore ? [.45, .35] : [.42, -.25]
    for (let i = 0; i < n; i++) {
      const p = line[Math.round(line.length * (from + (to - from) * i / max(1, n - 1)))], d = hypot(cx - p.x, cy - p.y)
      draw(p.x + (cx - p.x) * inset / d, p.y + (cy - p.y) * inset / d, i)
    }
  }
  const shade = (colour, r) => {
    const [x, y] = pixel(0, .05), soft = g.createRadialGradient(x, y, 0, x, y, r * unit)
    soft.addColorStop(0, colour)
    soft.addColorStop(1, colour.slice(0, 7) + '00')
    g.fillStyle = soft
    g.fillRect(0, 0, side, side)
  }
  const speckle = (colour, n) => {
    for (let i = 0; i < n; i++) {
      const a = Math.abs(sin(i * 12.99 + (fore ? 3 : 0)) * 43758.5) % 1, b = Math.abs(sin(i * 78.23) * 9631.7) % 1
      strip([[a, b * 1.6 - .75], [a + .03, b * 1.6 - .74]], .012, colour)
    }
  }
  const eye = (x, y, r) => {
    for (const [f, c] of [[1.35, '#1b1514'], [1.08, '#c9b57e'], [.86, '#17151b'], [.6, '#4a72c4']]) dot(x, y, r * f, c)
    dot(x - r * .25, y + r * .2, r * .22, '#b7cdf0')
  }

  const paint = {
    brimstone() {
      fill(under ? '#d3db8a' : '#ece23f')
      inside(() => {
        shade(under ? '#b7c26c66' : '#d8cb2288', .6)
        veins(under ? '#b4bf6f' : '#d3c62f', under ? .012 : .007)
        dot(...(fore ? [.52, .42] : [.45, -.18]), .026, under ? '#a1643a' : '#e58a26')
      })
    },
    white() {
      fill(under && !fore ? '#e6e3ae' : '#f6f4e8')
      inside(() => {
        shade('#9aa08a55', .5)
        veins(under ? '#a9ad84' : '#dad8c6', under ? .014 : .006)
        if (fore) {
          if (!under) strip([[.72, .84], [1.02, .82], [.98, .5]], .15, '#33312c')
          for (const [x, y] of [[.62, .42], [.6, .18]]) dot(x, y, .058, '#3a3833')
        } else if (!under) dot(.62, .06, .05, '#3a3833')
      })
    },
    orangeTip() {
      fill(under && !fore ? '#e9ecd6' : '#f8f7ee')
      inside(() => {
        if (fore) {
          strip([[.72, .98], [.95, .55], [.86, .02]], .62, under ? '#f0a95e' : '#ef8118')
          strip([[.84, .9], [1.03, .8], [1.01, .52]], .13, under ? '#a9ad72' : '#46423a')
          dot(.5, .5, .03, '#38352e')
        } else if (under) for (let i = 0; i < 34; i++) {
          const a = -.1 - i * 2.4, r = .1 + .12 * Math.sqrt(i)
          dot(.38 + r * cos(a), -.26 + r * sin(a), .04 + .02 * sin(i * 3), i % 3 ? '#8d9a4c' : '#a9ad55', .025, i)
        }
        shade('#8d938355', .4)
        veins('#d9d9c9', .005)
      })
    },
    blue() {
      fill(under ? '#cdc0a8' : '#6f8fe6')
      inside(() => {
        shade(under ? '#7f98bd99' : '#92a9f0aa', .7)
        if (!under) {
          veins('#5570c9', .008)
          rim(.05, '#2b2c44')
          rim(.022, '#f6f5f0')
          return
        }
        const spots = fore ? [[.42, .4], [.6, .56], [.68, .44], [.68, .3], [.64, .18], [.34, .22]] : [[.3, .04], [.55, .02], [.64, -.12], [.6, -.28], [.46, -.42], [.3, -.42], [.3, -.16], [.44, -.18]]
        for (const [x, y] of spots) {
          dot(x, y, .047, '#f3eee0')
          dot(x, y, .027, '#241f1c')
        }
        margin(fore ? .42 : .3, fore ? .74 : .8, 7, .1, (x, y) => {
          dot(x, y, .045, '#e98b2f')
          dot(x, y, .018, '#2b2521')
        })
        rim(.025, '#f6f3ea')
      })
    },
    tortoiseshell() {
      fill(under ? '#3d2f25' : '#e2682a')
      inside(() => {
        if (under) {
          if (fore) strip([[.2, .5], [.66, .5], [.72, .1]], .26, '#a98a5c')
          else strip([[.5, .1], [.62, -.2], [.4, -.6]], .13, '#6b5239')
          speckle('#1f1813', 90)
          rim(.05, '#231a15')
          return
        }
        if (fore) {
          for (const [x, y, w] of [[.2, .38, .1], [.42, .56, .11], [.66, .7, .1]]) {
            dot(x + .1, y + .04, .085, '#f4cf62', .1, .7)
            strip([[x - .02, y + .14], [x + .06, y - .06]], w, '#231913')
          }
          dot(.86, .72, .05, '#fbf5e6')
          for (const [x, y, r] of [[.56, .3, .042], [.56, .16, .042], [.36, .1, .085]]) dot(x, y, r, '#231913')
        } else {
          strip([[.02, .15], [.3, .05], [.3, -.3], [.1, -.5]], .36, '#2a1e17')
          dot(.5, .06, .07, '#f4cf62')
        }
        rim(.115, '#2a1d17')
        margin(fore ? .42 : .3, fore ? .76 : .8, 8, .075, (x, y) => dot(x, y, .03, '#6fa3dd'))
        rim(.022, '#8b6a4a')
      })
    },
    peacock() {
      fill(under ? '#241d1b' : '#a5321f')
      inside(() => {
        if (under) {
          for (let i = 0; i < 9; i++) strip([[.02, .7 - i * .17], [.45, .74 - i * .17], [.95, .66 - i * .17]], .016, i % 2 ? '#3a302b' : '#15110f')
          rim(.05, '#3b302a')
          return
        }
        shade('#5a1d1599', .5)
        rim(.085, '#54463c')
        if (fore) {
          strip([[.24, .46], [.36, .38]], .1, '#1c1513')
          strip([[.44, .62], [.54, .5]], .13, '#1c1513')
          dot(.62, .66, .07, '#e9c665')
          dot(.76, .6, .17, '#e6bb5c')
          dot(.77, .57, .13, '#8a3a4c')
          dot(.8, .53, .1, '#4f6fb5')
          dot(.74, .56, .055, '#1b1518')
          for (const [x, y] of [[.78, .34], [.76, .22]]) dot(x, y, .022, '#dfe6f2')
        } else {
          shade('#43302a', .55)
          eye(.6, -.12, .125)
        }
      })
    },
    admiral() {
      fill(under && !fore ? '#4b3b31' : '#211a17')
      inside(() => {
        if (fore) {
          strip([[.24, .46], [.5, .34], [.76, .08]], .13, under ? '#d2614a' : '#e0432a')
          for (const [x, y, r] of [[.66, .62, .055], [.78, .66, .03], [.85, .56, .028], [.84, .47, .024]]) dot(x, y, r, '#f8f4ea', r * 1.5, .6)
          if (!under) margin(.4, .7, 7, .03, (x, y) => dot(x, y, .012, '#e9e2d4'))
        } else if (under) {
          speckle('#2a201b', 120)
          speckle('#7a6654', 60)
          margin(.35, .8, 5, .16, (x, y) => dot(x, y, .04, '#6b7a83'))
        } else {
          margin(.42, .8, 30, .06, (x, y) => dot(x, y, .068, '#e0432a'))
          margin(.45, .78, 5, .07, (x, y) => dot(x, y, .02, '#1d1715'))
          dot(.3, -.63, .035, '#6f9ad6')
        }
        shade('#4a352a66', .5)
      })
    },
    mourningCloak() {
      fill(under ? '#2a2220' : '#54201f')
      inside(() => {
        if (under) speckle('#120e0d', 130)
        else {
          shade('#6b2b26aa', .7)
          rim(.21, '#1a1214')
          margin(fore ? .4 : .3, fore ? .78 : .82, 8, .155, (x, y) => dot(x, y, .03, '#6d8fdc'))
          if (fore) for (const [x, y] of [[.52, .62], [.74, .72]]) dot(x, y, .04, '#efdf9a')
        }
        rim(.1, under ? '#cbbf97' : '#f1e3a4')
      })
    },
  }
  paint[id]()
}

const colours = (g, colour) => {
  const p = g.attributes.position, c = new T.Color(), out = new Float32Array(p.count * 3)
  for (let i = 0; i < p.count; i++) c.set(colour(p.getX(i), p.getY(i), p.getZ(i))).toArray(out, i * 3)
  g.setAttribute('color', new T.BufferAttribute(out, 3))
  return g
}
// 0 for the body, otherwise the side the wing is on.
const part = (g, wing) => g.setAttribute('wing', new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(wing), 1))
export function egg([x, y, z], [w, h, l], colour, detail = 8) {
  const g = new T.SphereGeometry(1, detail, max(6, detail)).rotateX(PI / 2).scale(w, h, l).translate(x, y, z).toNonIndexed()
  return part(colours(g, typeof colour === 'function' ? colour : () => colour), 0)
}
export function hair(from, to, width, colour) {
  const a = new T.Vector3(...from), b = new T.Vector3(...to), axis = b.clone().sub(a), g = new T.CylinderGeometry(width * .7, width, axis.length(), 3, 1, true)
  g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis.normalize())).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  return part(colours(g.toNonIndexed(), () => colour), 0)
}
function wing(points, wing, y, uv) {
  const line = outline(points), faces = T.ShapeUtils.triangulateShape(line.map(p => new T.Vector2(p.x, p.y)), [])
  const position = [], at = []
  for (const face of faces) {
    const [a, b, c] = face.map(i => line[i]), up = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) > 0
    // The left wing is the right one in a mirror, so its corners run the other way.
    for (const p of up === (wing > 0) ? [a, b, c] : [a, c, b]) {
      position.push(p.x * wing, y, p.y)
      at.push(...uv(p.x, p.y))
    }
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  g.setAttribute('normal', new T.Float32BufferAttribute(position.map((_, i) => i % 3 === 1 ? 1 : 0), 3))
  g.setAttribute('uv', new T.Float32BufferAttribute(at, 2))
  return part(colours(g, () => 0xffffff), wing)
}

export function butterflyGeometry(id) {
  const i = butterflies.findIndex(b => b.id === id), shape = shapes[id] ?? rounded
  const at = (px, py) => [(i % across * side + px) / (across * side), 1 - (Math.floor(i / across) * 2 * side + py) / (down * side)]
  const uv = (x, y) => at(...pixel(x, y)), plain = at(side - 12, 12)
  const pale = id === 'white' || id === 'orangeTip' || id === 'blue', fur = pale ? 0x6d6c66 : id === 'brimstone' ? 0xa59f6a : 0x35271f
  const body = [
    egg([0, 0, .14], [.075, .07, .15], fur), egg([0, -.01, -.2], [.05, .05, .27], pale ? 0x4a4945 : fur), egg([0, .01, .31], [.05, .048, .05], fur),
    ...[-1, 1].flatMap(s => [egg([s * .04, .012, .33], [.024, .026, .024], 0x15110f, 6),
      hair([s * .02, .03, .34], [s * .2, .12, .76], .008, 0x2b211b), egg([s * .203, .121, .77], [.015, .015, .034], 0x2b211b, 6)]),
  ]
  for (const g of body) for (let k = 0; k < g.attributes.uv.count; k++) g.attributes.uv.setXY(k, ...plain)
  return mergeGeometries([...body, ...[-1, 1].flatMap(s => [wing(shape.fore, s, .012, uv), wing(shape.hind, s, 0, uv)])])
}

const coats = {
  honeybee: { furry: 0x9a7440, band: z => (z > .02 ? .5 + .5 * sin(z * 50) : .5 + .5 * sin(z * 50)) > (z > -.2 ? .42 : .7) ? 0xb87a2c : 0x2a1c12, wide: .82, load: 0xe2a530 },
  whiteTailed: { furry: z => z > .27 ? 0xe3b52c : 0x1b1715, band: z => z < -.33 ? 0xf0ece0 : z > -.13 && z < .01 ? 0xe0ae28 : 0x1b1715, wide: 1.22, load: 0xe8b53a },
  carder: { furry: 0x8f5f31, band: z => z < -.3 ? 0x8a6238 : 0x6f5a43 + (sin(z * 46) > .3 ? 0x1c1a18 : 0), wide: 1.08, load: 0xd9a044 },
}
// One unit is the length of the body.
export function beeGeometry(id) {
  const { furry, band, wide, load } = coats[id], coat = typeof furry === 'function' ? (x, y, z) => furry(z) : furry
  return mergeGeometries([
    egg([0, -.02, .42], [.13, .13, .09], 0x241c17), egg([0, .01, .2], [.17 * wide, .165 * wide, .19], coat, 12),
    egg([0, -.02, -.17], [.165 * wide, .15 * wide, .34], (x, y, z) => band(z), 16),
    ...[-1, 1].flatMap(s => [
      egg([s * .1, 0, .43], [.045, .075, .055], 0x0f0c0b, 6), hair([s * .04, .05, .49], [s * .12, .1, .66], .012, 0x1a1411),
      hair([s * .1, -.1, .3], [s * .2, -.23, .42], .016, 0x1f1712), hair([s * .12, -.1, .18], [s * .26, -.23, .15], .016, 0x1f1712),
      hair([s * .12, -.1, .06], [s * .22, -.24, -.16], .022, 0x1f1712), egg([s * .19, -.18, -.06], [.045, .05, .075], load, 6),
    ]),
  ].map(g => (g.deleteAttribute('uv'), g)))
}
function beeWings() {
  const none = () => [0, 0]
  return mergeGeometries([-1, 1].flatMap(s => [
    wing([[.02, .24], [.34, .36], [.66, .37], [.8, .28], [.7, .14], [.42, .1], [.06, .16]], s, .13, none),
    wing([[.03, .15], [.3, .1], [.5, .06], [.52, -.03], [.38, -.09], [.14, 0]], s, .12, none),
  ])).deleteAttribute('uv')
}
export const insectShapes = { 'bee wings': beeWings }
for (const { id } of butterflies) insectShapes[id] = () => butterflyGeometry(id)
for (const { id } of bees) insectShapes[id] = () => beeGeometry(id)

// Wings turn about the body in the vertex shader. Each insect sends the
// angle, how far they are folded back, and how light its colours are.
function hinged(material, { key, hinge, undersides = false }) {
  material.side = T.DoubleSide
  material.userData.unpainted = true
  material.customProgramCacheKey = () => 'insect-' + key
  material.onBeforeCompile = shader => {
    shader.vertexShader = `
      attribute float wing;
      attribute vec3 pose;
      varying float vTone;
    ` + shader.vertexShader
      .replace('#include <beginnormal_vertex>', `
        #include <beginnormal_vertex>
        if (wing != 0.) objectNormal = vec3(-wing * sin(pose.x), cos(pose.x), 0.);`)
      .replace('#include <begin_vertex>', `
        #include <begin_vertex>
        vTone = pose.z;
        if (wing != 0.) {
          vec2 q = vec2(abs(position.x) - ${hinge[0].toFixed(3)}, position.z - ${hinge[1].toFixed(3)});
          q = vec2(q.x * cos(pose.y) + q.y * sin(pose.y), q.y * cos(pose.y) - q.x * sin(pose.y));
          transformed = vec3(wing * (${hinge[0].toFixed(3)} + q.x * cos(pose.x)), position.y + q.x * sin(pose.x), ${hinge[1].toFixed(3)} + q.y);
        }`)
    shader.fragmentShader = 'varying float vTone;\n' + shader.fragmentShader.replace('#include <map_fragment>', `
      ${undersides ? `diffuseColor *= texture2D(map, vMapUv - vec2(0., gl_FrontFacing ? 0. : ${(1 / down).toFixed(3)}));` : ''}
      diffuseColor.rgb *= vTone;`)
  }
  return material
}

export function insectView(scene) {
  const group = new T.Group()
  group.name = 'insects'
  scene.add(group)
  function batch(geometry, material, count) {
    const mesh = new T.InstancedMesh(geometry, material, count)
    mesh.count = 0
    mesh.visible = mesh.frustumCulled = false
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.pose = new T.InstancedBufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('pose', mesh.pose)
    group.add(mesh)
    return mesh
  }
  const scales = hinged(new T.MeshLambertMaterial({ map: paintWings(), vertexColors: true }), { key: 'butterfly', hinge: [.03, .1], undersides: true })
  const fur = hinged(new T.MeshLambertMaterial({ vertexColors: true }), { key: 'bee', hinge: [.05, .2] })
  const clear = hinged(new T.MeshLambertMaterial({ color: 0xdfe6ea, transparent: true, opacity: .42, depthWrite: false }), { key: 'bee-wing', hinge: [.05, .2] })
  const meshes = {}
  const shape = name => readyMade(name, insectShapes[name])
  for (const { id } of butterflies) meshes[id] = batch(shape(id), scales, mostButterflies)
  for (const { id } of bees) meshes[id] = batch(shape(id), fur, mostBees)
  const fans = batch(shape('bee wings'), clear, mostBees)
  const all = [...Object.values(meshes), fans]

  const matrix = new T.Matrix4(), turn = new T.Quaternion(), tilt = new T.Euler(0, 0, 0, 'YXZ'), at = new T.Vector3(), size = new T.Vector3(), forward = new T.Vector3()
  function put(mesh, flap, fold, tone) {
    if (mesh.count === mesh.instanceMatrix.count) return
    mesh.setMatrixAt(mesh.count, matrix)
    mesh.pose.setXYZ(mesh.count++, flap, fold, tone)
  }
  function draw(list, camera) {
    const eye = camera.position, slope = list.length ? viewSlope(camera, forward) : 0
    for (const mesh of all) mesh.count = 0
    for (const b of list) {
      if (outsideView(b.x - eye.x, b.z - eye.z, forward, slope, .3)) continue
      const bee = b.kind === 'bees', d = hypot(b.x - eye.x, b.y - eye.y, b.z - eye.z), sits = b.mode === 'sit'
      // Far ones are drawn a little larger, or they would vanish.
      const s = b.size * (bee ? b.sort.length * (1 + min(1.8, max(0, d - 1.2) * .25)) : b.sort.span / 2 * (1 + min(1.2, max(0, d - 1.2) * .17)))
      // The feet are on the flower, the body is above them.
      at.set(b.x, b.y + (sits ? s * (bee ? .22 : .09) : 0), b.z)
      matrix.compose(at, turn.setFromEuler(tilt.set(-b.pitch, b.yaw, b.roll)), size.setScalar(s))
      put(meshes[b.sort.id], bee ? 0 : b.flap, 0, b.tone)
      if (bee) put(fans, sits ? .12 : b.flap, sits ? 1.15 : 0, 1)
    }
    for (const mesh of all) {
      mesh.visible = mesh.count > 0
      if (mesh.visible) mesh.instanceMatrix.needsUpdate = mesh.pose.needsUpdate = true
    }
  }
  // A return to daylight can bring them all out at once. One butterfly,
  // one bee and the transparent wings cover every species.
  return Object.assign(draw, { prepare: () => [meshes[butterflies[0].id], meshes[bees[0].id], fans] })
}
