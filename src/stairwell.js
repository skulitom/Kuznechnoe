import * as T from 'three'
import { stepwise } from './frameBudget.js'
import { mains, powered, roomLevel } from './powerCut.js'
import { batch } from './shopBatch.js'
import { stairPaint } from './stairPaint.js'
import { lampGlow, lampOn } from './flatLamps.js'
import { daylightAt, lightLevel } from './daylight.js'
import { flatPatterns, furnishFlat } from './apartment.js'
import { flatStep, flatDepth, flatEntry, yardWindows, cactusWindow } from './flatPlan.js'
import {
  stairBay,
  inStairs,
  stairDoor,
  apartmentDoor,
  stairEntry,
  pitch,
  rise,
  run,
  front,
  rear,
  back,
  flights,
  halfWidth,
  gap,
  rail,
  heating,
  mailboxes,
  cupboardHandle,
  landingHandle,
  ceiling,
  stairLights,
} from './stairPlan.js'

const maroon = 0x733d32,
  iron = 0x252122,
  enamel = 0xeee2cf,
  cement = 0x948c81
const cream = [1300, 1034, 728, 128]
const concrete = [768, 1024, 512, 512],
  paving = [0, 1024, 768, 512],
  plaster = [1280, 1024, 768, 512]
// Floors and side walls stop short of the tiled front, which ends at d = 0.
const skin = 0.03
// The walls go on past the top landing to the last panel joint.
const headwall = 5.5 * pitch
function group(parent, x = 0, y = 0, d = 0) {
  const g = new T.Group()
  g.position.set(x, y, -d)
  parent.add(g)
  return g
}

// Broad daylight by the windows, warmer at the wall fittings. The
// stair stringers and corners get soft contact shading even on mobile.
const stairPower = { value: new T.Vector2(1, 1) }
function stairLight(material) {
  material.userData.cabin = true
  const before = material.onBeforeCompile
  material.onBeforeCompile = function (shader, renderer) {
    before.call(this, shader, renderer)
    shader.uniforms.stairPower = stairPower
    shader.vertexShader =
      'varying vec3 vStair;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
        #ifdef USE_INSTANCING
          vStair=(instanceMatrix * vec4(transformed,1.)).xyz;
        #else
          vStair=transformed;
        #endif
        #include <project_vertex>
      `,
      )
    shader.fragmentShader =
      'varying vec3 vStair; uniform vec2 stairPower;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float depth = -vStair.z;
        float side = abs(vStair.x);
        float sideD = max(0.,1.52-side);
        float endD = max(0.,min(depth-.14,6.72-depth));
        float fade = smoothstep(.0,.43,sideD) + smoothstep(.0,.49,endD);
        float tread = clamp((depth-2.02)/2.56,0.,1.)*1.4475;
        if(vStair.x<0.) tread = 2.895-tread;
        float lift = mod(vStair.y-tread+.02,2.895);
        float shade = .55 + .22*fade;
        shade *= .6+.4*smoothstep(.0,.39,min(lift,2.895-lift));
        vec3 fitting=vec3(vStair.x,mod(vStair.y-3.66+1.4475,2.895)-1.4475,6.55-depth);
        float lamp = 1.2/(1.+2.*dot(fitting,fitting));
        vec3 light = vec3(.50,.56,.56)*stairPower.x+lamp*vec3(1.0,.78,.51)*stairPower.y;
        light += vec3(.47,.46,.42)*(1.-smoothstep(.3,4.,depth))*stairPower.x;
        outgoingLight *= light * shade;
        #include <opaque_fragment>
      `,
      )
  }
}

// Depth d runs into the house. All lettering and textured faces share one map.
function kit(parent, map, inside = false) {
  const parts = batch(parent)
  const { cylinder, panel, label } = parts
  const paint = new T.MeshBasicMaterial({ map, side: T.DoubleSide, color: inside ? 0xffffff : 0xe1dfde })
  const uv = ([x, y, w, h]) => [(x + 1) / 2048, (y + 1) / 2048, (w - 2) / 2048, (h - 2) / 2048]
  function face(region, x, y, d, w, h, nx = 0, nd = -1) {
    label(paint, x, y, d, w, h, nx, nd, uv(region))
  }
  function top(region, x, y, d, w, l) {
    const a = x - w / 2,
      b = x + w / 2,
      c = d - l / 2,
      e = d + l / 2
    panel(
      paint,
      [
        [a, y, c],
        [b, y, c],
        [b, y, e],
        [a, y, e],
      ],
      uv(region),
    )
  }
  function rod(a, b, r, color) {
    const [x, y, d] = a,
      dx = b[0] - x,
      dy = b[1] - y,
      dd = b[2] - d
    const l = Math.hypot(dy, dd)
    cylinder(
      x + dx / 2,
      y + dy / 2,
      d + dd / 2,
      r,
      Math.hypot(dx, l) + 0.005,
      color,
      Math.atan2(-dd, dy),
      -Math.atan2(dx, l),
    )
  }
  // Bare concrete in the plane at x, at its own scale and never stretched. The
  // corners are [d, y], with the highest one nearest the start of the step last.
  function side(x, corners, shift) {
    const [from, high] = corners[3], scale = 480
    panel(paint, corners.map(([d, y]) => [x, y, d]),
      corners.flatMap(([d, y]) => [(890 + shift + Math.abs(d - from) * scale) / 2048, 1 - (1150 + (high - y) * scale) / 2048]))
  }
  function finish() {
    parts.finish()
    for (const o of parent.children) {
      if (!o.material) continue
      if (inside) stairLight(o.material)
      else if (o.isInstancedMesh) o.castShadow = true
    }
  }
  return { ...parts, face, top, rod, side, finish, paintSlope: (pts) => panel(paint, pts, uv(plaster)) }
}

function metalDoor(parent, map) {
  const { x, w, width, height } = stairEntry
  const hinge = group(parent, x + width / 2, 0, -w)
  const { box, cylinder, face, finish, rod } = kit(hinge, map)
  box(-width / 2, height / 2, 0, width - 0.008, height - 0.043, 0.078, maroon)
  face([0, 0, 512, 1024], -width / 2, height / 2, -0.041, width - 0.014, height - 0.05)
  face([512, 0, 448, 1024], -width / 2, height / 2, 0.041, width - 0.014, height - 0.05, 0, 1)
  for (const h of [0.32, 1.79]) cylinder(-0.009, h, -0.045, 0.019, 0.13, 0x552f26)
  for (const side of [-1, 1]) {
    const u = -width + 0.132
    box(u, 0.934, side * 0.052, 0.136, 0.102, 0.022, 0x3e3731)
    for (let j = -2; j <= 2; j++) box(u + j * 0.021, 0.934, side * 0.066, 0.011, 0.071, 0.009, iron)
    rod([u, 0.795, side * 0.04], [u, 0.795, side * 0.082], 0.04, iron)
    rod([u, 0.795, side * 0.081], [u, 0.795, side * 0.093], 0.026, 0x736554)
  }
  // Push bar on the inside, clear of the jamb and the tiled return.
  box(-0.615, 1.01, 0.099, 0.54, 0.035, 0.035, 0x918778)
  for (const u of [-0.87, -0.36]) box(u, 1.01, 0.069, 0.028, 0.046, 0.056, 0x68574a)
  finish()
  return hinge
}

function porch(parts) {
  const { box, face, top, rod, cylinder } = parts
  const { x, width, height } = stairEntry
  const lo = x - width / 2,
    hi = x + width / 2
  const wall = (a, b, low, high) => {
    box((a + b) / 2, (low + high) / 2, 0.055, b - a, high - low, 0.148, maroon)
    face(
      [1216 + (a + 1.57) * 265, (2.67 - high) * 274, (b - a) * 265, (high - low) * 274],
      (a + b) / 2,
      (low + high) / 2,
      -0.034,
      b - a,
      high - low,
    )
  }
  // The wall ends inside the frame, never flush with it.
  const cover = 0.02
  wall(-1.57, lo - cover, 0, 2.67)
  wall(hi + cover, 1.57, 0, 2.67)
  wall(lo - cover, hi + cover, height + cover, 2.67)
  for (const side of [-1, 1]) {
    box(x + side * (width / 2 + 0.021), height / 2, 0.015, 0.042, height, 0.257, 0x53332c)
    box(x + side * (width / 2 + 0.058), height / 2, -0.041, 0.04, height, 0.03, 0x918576)
  }
  box(x, height + 0.047, 0.02, width + 0.141, 0.094, 0.206, 0x958c7b)
  box(x, 0.008, 0, width, 0.026, 0.254, 0x564944)
  box(-0.019, 1.07, -0.048, 0.317, 2.13, 0.076, 0x532e24)
  face([960, 0, 256, 1024], -0.019, 1.07, -0.089, 0.31, 2.12)
  // Narrow locked service door, hasp and lock.
  box(-0.91, 1.08, -0.045, 0.93, 2.16, 0.105, 0x46302a)
  box(-0.91, 1.025, -0.112, 0.809, 2.01, 0.085, maroon)
  face([512, 0, 448, 1024], -0.91, 1.025, -0.157, 0.802, 2.008)
  for (const h of [0.34, 1.81]) cylinder(-1.316, h, -0.16, 0.019, 0.142, 0x4e312a)
  box(-0.53, 1.095, -0.186, 0.154, 0.073, 0.058, 0x975245)
  for (const u of [-0.586, -0.474]) rod([u, 1.095, -0.21], [u, 1.095, -0.22], 0.011, 0xccc2a8)
  box(-0.516, 1.012, -0.213, 0.087, 0.072, 0.056, iron, 0, 0, 0.28)
  // Bent gas pipe, wall flange and shutoff.
  const pipe = 0x787067
  rod([1.417, 1.207, 0], [1.417, 1.207, -0.185], 0.037, pipe)
  rod([1.417, 1.207, -0.026], [1.417, 1.207, -0.061], 0.079, 0x9a8873)
  rod([1.417, 1.207, -0.184], [1.878, 1.207, -0.184], 0.032, pipe)
  for (let i = 0; i < 6; i++) {
    const pt = (j) => [
      1.878 + 0.091 * Math.sin((j * Math.PI) / 12),
      1.298 - 0.091 * Math.cos((j * Math.PI) / 12),
      -0.184,
    ]
    rod(pt(i), pt(i + 1), 0.033, pipe)
  }
  cylinder(1.969, 2.031, -0.184, 0.03, 1.47, pipe)
  rod([1.969, 2.76, -0.184], [1.969, 2.965, 0], 0.031, pipe)
  for (const y of [1.61, 1.757, 2.42]) cylinder(1.969, y, -0.184, 0.042, 0.041, 0x4a423c)
  rod([1.969, 1.735, -0.184], [1.969, 1.735, -0.274], 0.038, 0xa58154)
  // Cast concrete hood with a lamp underneath and a weathered drip edge.
  box(0, 2.57, -0.796, 3.8, 0.235, 1.72, 0x777973)
  face([768, 1024, 512, 107], 0, 2.57, -1.66, 3.79, 0.224)
  box(0, 2.697, -0.8, 3.85, 0.029, 1.76, 0x59554a)
  box(0, 2.456, -1.635, 3.84, 0.051, 0.067, 0x544f44)
  cylinder(-0.15, 2.42, -0.45, 0.091, 0.091, iron)
  cylinder(-0.15, 2.348, -0.45, 0.072, 0.064, 0xffebbd)
  box(0, -0.22, 0, 3.12, 0.4, 0.17, 0x524b40)
  for (const [z, y] of [
    [1.63, 0],
    [1.94, -0.11],
  ]) {
    box(0, y - 0.058, -z / 2, 3.56, 0.112, z, cement)
    top(concrete, 0, y, -z / 2, 3.56, z)
    face([768, 1230, 512, 59], 0, y - 0.057, -z - 0.002, 3.56, 0.105)
  }
  box(0, -0.297, -0.97, 3.55, 0.15, 1.936, 0x666051)
  box(0, -0.304, -1.934, 3.54, 0.157, 0.013, 0x6b6158)
  box(x, 0.011, -0.412, 0.674, 0.021, 0.458, 0x252321)
  top([1216, 768, 512, 256], x, 0.023, -0.412, 0.67, 0.45)
}

// The brown tiles outside belong to the front in tiledBlock.js. Fit the frames
// into its openings and plaster the wall behind them.
function landingWindows(outside, inside) {
  const pane = new T.MeshBasicMaterial({
    color: 0x9bb8b6,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    opacity: 0.195,
  })
  const post = -0.245
  for (const { low, high, half } of stairLights) {
    const y = (low + high) / 2, h = high - low
    // Old cream paint on both faces, each lit from its own side.
    for (const [parts, d, color] of [[outside, 0.116, 0xd6cdb6], [inside, 0.142, enamel]]) {
      const { box } = parts
      for (const sign of [-1, 1]) {
        box(sign * (half - 0.02), y, d, 0.056, h, 0.026, color)
        box(0, y + sign * (h / 2 - 0.02), d, 2 * half, 0.056, 0.026, color)
      }
      box(post, y, d, 0.062, h, 0.026, color)
      // The narrow light opens. Its sash stands a little proud.
      const l = -half + 0.03, r = post - 0.02
      for (const u of [l, r]) box(u, y, d + (parts === inside ? 0.014 : -0.012), 0.034, h - 0.1, 0.02, color)
      for (const sign of [-1, 1]) box((l + r) / 2, y + sign * (h / 2 - 0.062), d + (parts === inside ? 0.014 : -0.012), r - l, 0.034, 0.02, color)
    }
    inside.box(post - 0.02, y - 0.1, 0.172, 0.018, 0.09, 0.02, 0x8b8577)
    inside.box(0, low - 0.012, 0.175, 2 * half + 0.09, 0.03, 0.08, 0xd9d0bb)
    outside.panel(pane, [[-half, low, 0.128], [half, low, 0.128], [half, high, 0.128], [-half, high, 0.128]])
  }
  // Green to the shoulder and cream above, storey by storey, then cream only.
  const d = 0.156
  for (let n = 0; n <= 5; n++) {
    const from = n ? n * pitch : 2.67, to = Math.min((n + 1) * pitch, ceiling)
    const [x, y, w, h] = n === 5 ? cream : plaster, tall = n === 5 ? to - from : pitch
    const holes = stairLights.filter(({ low, high }) => high > from && low < to)
    const put = (l, r, lo, hi) => inside.face(
      [x + (0.5 - r / 3.04) * w, y + (1 - (hi - (n === 5 ? from : n * pitch)) / tall) * h, ((r - l) / 3.04) * w, ((hi - lo) / tall) * h],
      (l + r) / 2, (lo + hi) / 2, d, r - l, hi - lo, 0, 1)
    let start = from
    for (const { low, high, half } of holes) {
      const lo = Math.max(low, from), hi = Math.min(high, to)
      if (lo > start) put(-halfWidth, halfWidth, start, lo)
      put(-halfWidth, -half, lo, hi)
      put(half, halfWidth, lo, hi)
      start = hi
    }
    if (to > start) put(-halfWidth, halfWidth, start, to)
  }
}

// Fit each closed flat door to its wall. u runs across the leaf as seen
// from the landing and out measures its projection into the corridor.
function flatDoor({ box, rod, face }, x, floor, d, nx, finish) {
  const nd = nx ? 0 : -1
  const at = (u, y, out) => [x - nd * u + nx * out, floor + y, d + nx * u + nd * out]
  const block = (u, y, out, w, h, depth, color) =>
    box(...at(u, y, out), nx ? depth : w, h, nx ? w : depth, color)
  const hand = nx === 1 ? -1 : 1

  block(0, 1.046, 0.052, 1.06, 2.092, 0.11, 0x352925)
  face([1280 + finish * 256, 1536, 256, 512], ...at(0, 1.026, 0.111), 0.932, 2.016, nx, nd)
  for (const side of [-1, 1])
    block(0.501 * side, 1.04, 0.111, 0.05, 2.08, 0.034, 0x584039)
  block(0, 2.071, 0.115, 1.066, 0.054, 0.036, 0x584039)
  block(0, 0.015, 0.092, 0.95, 0.028, 0.103, 0x857165)
  rod(at(0, 1.513, 0.11), at(0, 1.513, 0.125), 0.021, 0xc29a5b)
  rod(at(0, 1.513, 0.124), at(0, 1.513, 0.13), 0.012, iron)
  block(hand * 0.36, 0.929, 0.123, 0.047, 0.204, 0.019, 0xa38b55)
  block(hand * 0.36, 0.97, 0.152, 0.026, 0.026, 0.064, iron)
  block(hand * landingHandle.offset, 0.97, landingHandle.out, landingHandle.width, 0.023, landingHandle.depth, 0xd9b179)
  block(hand * 0.36, 0.88, 0.136, 0.012, 0.025, 0.01, iron)
  block(hand * 0.62, 1.34, 0.023, 0.064, 0.11, 0.036, 0xe0ccaa)
  block(hand * 0.62, 1.34, 0.046, 0.027, 0.035, 0.016, iron)
  block(0, 0.01, 0.382, 0.765, 0.02, 0.418, 0x342e2b)
  block(0, 0.022, 0.382, 0.718, 0.008, 0.371, [0x866249, 0x614246, 0x515b54][finish])
  for (const sign of [-1, 1]) {
    for (const offset of [0.131, 0.156])
      block(0, 0.027, 0.382 + sign * offset, 0.714, 0.003, 0.013, finish === 1 ? 0xbb9366 : 0x352e28)
  }
}

function floorCabinet({ box, cylinder, face }, h, headroom) {
  const x = 0.775
  // Painted steel case, three glazed meter ports and a locked lower panel.
  const plate = (u, y, out, w, height, depth, color) =>
    box(x + u, h + y, back - out, w, height, depth, color)
  plate(0, 1.328, 0.055, 1.055, 1.255, 0.116, 0x59656a)
  plate(0, 1.332, 0.111, 1.028, 1.228, 0.03, 0xb1bcc0)
  plate(0, 1.332, 0.129, 0.971, 1.174, 0.01, 0x303737)
  plate(0, 1.668, 0.139, 0.955, 0.485, 0.019, 0x96a6ad)
  plate(0, 1.083, 0.139, 0.955, 0.647, 0.019, 0x8b9ca5)
  for (let i = 0; i < 3; i++) {
    const u = (i - 1) * 0.297
    plate(u, 1.637, 0.155, 0.237, 0.183, 0.019, 0x474d4c)
    face([88 * i, 1984, 88, 64], x + u, h + 1.637, back - 0.169, 0.212, 0.155)
  }
  face([328, 1984, 164, 64], x, h + 1.82, back - 0.153, 0.26, 0.10)
  face([264, 1984, 64, 64], x, h + 1.132, back - 0.153, 0.182, 0.182)
  for (const sign of [-1, 1]) {
    face([492, 1984, 148, 64], x + sign * 0.243, h + 0.893, back - 0.153, 0.292, 0.127)
    plate(-0.484, 1.083 + sign * 0.204, 0.155, 0.027, 0.095, 0.03, 0x606d72)
  }
  plate(0.407, 1.086, 0.159, 0.044, 0.057, 0.025, 0x454b4c)
  plate(0.407, 1.086, 0.175, 0.024, 0.01, 0.014, 0xb3b4ab)
  for (const u of [0.25, 0.318]) {
    cylinder(x + u, h + headroom / 2, back - 0.054, 0.026, headroom, 0x939791)
    for (const y of [0.48, 2.19]) plate(u, y, 0.047, 0.065, 0.029, 0.08, 0x6f7373)
  }
}

const flatLevel = flatStep * rise
const jambs = [flatDepth - flatEntry.width / 2, flatDepth + flatEntry.width / 2]

function movingDoor(hall, map) {
  // Turn the threshold frame to face the stairwell. The same transform
  // maps the moving leaf back onto the collision segment in stairPlan.
  const frame = group(hall, halfWidth, flatLevel, flatDepth)
  frame.rotation.y = -Math.PI / 2
  const { width, height } = flatEntry
  const { box, finish } = kit(frame, map, true)
  for (const s of [-1, 1]) {
    box(s * (width / 2 + 0.03), height / 2, 0.04, 0.072, height, 0.23, 0x5f3826)
    box(0, 0.025, -0.38 + 0.15 * s, 0.75, 0.006, 0.015, 0xaf996d)
  }
  box(0, height + 0.03, 0.04, width + 0.132, 0.075, 0.23, 0x5f3826)
  box(0, 0.014, 0.04, width, 0.026, 0.23, 0xaf8560)
  box(0, 0.009, -0.38, 0.76, 0.021, 0.41, 0x46574e)
  box(-0.63, 1.34, -0.021, 0.07, 0.11, 0.035, enamel)
  box(-0.63, 1.34, -0.047, 0.032, 0.041, 0.02, iron)
  finish()
  const hinge = group(frame, width / 2)
  const leaf = kit(hinge, map, true)
  leaf.box(-width / 2, height / 2, 0, width - 0.012, height - 0.036, 0.063, 0x5a3323)
  for (const s of [-1, 1]) {
    if (s < 0) leaf.face([1792, 1536, 256, 512], -width / 2, height / 2, -0.034, width - 0.027, height - 0.046, 0, -1)
    else {
      // The warm timber lining, raised mouldings and locks travel with
      // the steel leaf. The frame and outward sweep stay on the landing.
      leaf.box(-0.5, 1.05, 0.036, 0.965, 2.055, 0.009, 0x8f5135)
      // Bands and pores of the veneer, side by side so that none shows through another.
      for (let i = 0, x = -0.978; x < -0.03; i++) {
        const w = 0.006 + 0.03 * Math.abs(Math.sin(i * 2.3)), plain = 0.004 + 0.022 * ((i * 0.618) % 1)
        leaf.box(x + w / 2, 1.05, 0.0408, w, 2.05, 0.0012, [0x8a4d32, 0x935539, 0x8d5034][i % 3])
        x += w + plain
      }
      // A tall panel with an arched head, a bowl at its foot and scooped
      // corners. The lower panel dips along its top to follow the bowl.
      const l = -0.8, r = -0.2, q = 0.062, m = -0.5
      const bend = (from, to, y, lift, n = 12) => Array.from({ length: n + 1 }, (_, i) => {
        const x = from + ((to - from) * i) / n, half = Math.abs(to - from) / 2, R = (half * half + lift * lift) / (2 * Math.abs(lift))
        return [x, y + Math.sign(lift) * (Math.sqrt(R * R - (x - m) ** 2) - (R - Math.abs(lift)))]
      })
      const scoop = (x, y, a) => Array.from({ length: 5 }, (_, i) => [x + q * Math.cos(a + (i * Math.PI) / 8), y + q * Math.sin(a + (i * Math.PI) / 8)])
      const { PI } = Math
      const tall = [[l, 0.985], [l, 1.7 - q], ...scoop(l, 1.7, 1.5 * PI), ...bend(l + q, r - q, 1.7, 0.14), ...scoop(r, 1.7, PI), [r, 0.985],
        ...scoop(r, 0.985 - q, PI / 2), ...bend(r - q, l + q, 0.985 - q, -0.1), ...scoop(l, 0.985 - q, 0), [l, 0.985]]
      const short = [[l, 0.2], [l, 0.76 - q], ...scoop(l, 0.76, 1.5 * PI), ...bend(l + q, r - q, 0.76, -0.075), ...scoop(r, 0.76, PI), [r, 0.2], [l, 0.2]]
      for (const outline of [tall, short]) for (const [inset, size, color] of [[0, 0.013, 0x5c2f1e], [0.013, 0.012, 0xa05e3e], [0.036, 0.007, 0x693723]]) {
        const middle = outline === tall ? 1.33 : 0.44
        const at = ([x, y]) => [m + (x - m) * (1 - inset / 0.3), middle + (y - middle) * (1 - inset / (outline === tall ? 0.48 : 0.26)), 0.044]
        for (let i = 1; i < outline.length; i++) leaf.rod(at(outline[i - 1]), at(outline[i]), size, color)
      }
      leaf.box(-0.875, 1.149, 0.056, 0.051, 0.093, 0.024, iron)
      leaf.cylinder(-0.875, 1.149, 0.072, 0.014, 0.017, 0x958675, Math.PI / 2)
      leaf.box(-0.5, 1.51, 0.046, 0.034, 0.034, 0.012, 0x33291f)
    }
    leaf.box(-0.875, 0.947, 0.045 * s, 0.056, 0.23, 0.02, s < 0 ? 0xad8a55 : 0x39302d)
    leaf.box(-0.875, 0.99, 0.073 * s, 0.027, 0.03, 0.062, iron)
    if (s < 0) leaf.box(-0.819, 0.99, -0.102, 0.145, 0.028, 0.03, 0xe1b677)
    else {
      // The lever inside is a thin curve with a turned-up end.
      const bow = [[-0.876, 0.99], [-0.845, 1.003], [-0.808, 0.998], [-0.775, 0.984], [-0.748, 0.982]]
      for (let i = 1; i < bow.length; i++) leaf.rod([...bow[i - 1], 0.104], [...bow[i], 0.104], 0.0085, 0x8d8982)
    }
    leaf.rod([-0.5, 1.51, 0], [-0.5, 1.51, 0.053 * s], s < 0 ? 0.021 : 0.011, s < 0 ? 0xc8a05b : 0x6f747a)
  }
  leaf.finish()
  return hinge
}

// The half-landings face the courtyard.
function landing(parts, n) {
  const { box, rod, cylinder, face, top } = parts
  const y = n * pitch
  const h = y + pitch / 2
  const width = 2 * halfWidth
  const slab = (a, b, level) => {
    box(0, level - 0.104, (a + b) / 2, width, 0.202, b - a, 0xa59b90)
    top(paving, 0, level, (a + b) / 2, width, b - a)
    for (const sign of [-1, 1]) {
      const runs = sign === 1 && level === flatLevel ? [[a, jambs[0]], [jambs[1], b]] : [[a, b]]
      for (const [l, r] of runs)
        box(sign * (halfWidth - 0.018), level + 0.059, (l + r) / 2, 0.032, 0.117, r - l, 0x49453e)
    }
  }
  slab(skin, front, y)
  slab(rear, back, h)
  // A beam along the edge of the landing takes in the ends of both flights.
  if (n) box(0, y - 0.257, front - 0.07, width, 0.106, 0.24, 0xa59b90)
  box(0, h - 0.257, rear + 0.07, width, 0.106, 0.24, 0xa59b90)
  for (const sign of [-1, 1]) {
    const x = sign * halfWidth
    face(plaster, x, y + pitch / 2, front / 2, front, pitch, -sign, 0)
    if (sign === 1 && n === 1) {
      const strip = (l, r, low) => {
        const scale = plaster[2] / (back - rear)
        face([plaster[0] + (back - r) * scale, plaster[1], (r - l) * scale, plaster[3] * (1 - low / pitch)],
          x, h + (pitch + low) / 2, (l + r) / 2, r - l, pitch - low, -1, 0)
      }
      strip(rear, jambs[0], 0)
      strip(jambs[0], jambs[1], flatEntry.height)
      strip(jambs[1], back, 0)
    } else face(plaster, x, h + pitch / 2, (rear + back) / 2, back - rear, pitch, -sign, 0)
    // The top of the green paint follows the rake of each flight.
    const lo = sign > 0 ? y : h,
      hi = sign > 0 ? h : y + pitch
    const a = sign > 0 ? front : rear,
      b = sign > 0 ? rear : front
    parts.paintSlope([
      [x, lo, a],
      [x, hi, b],
      [x, hi + pitch, b],
      [x, lo + pitch, a],
    ])
    if (sign > 0 || n < 4)
      box(
        x - sign * 0.02,
        (lo + hi) / 2 + 0.049,
        (front + rear) / 2,
        0.034,
        0.166,
        Math.hypot(rear - front, pitch / 2),
        0x57584e,
        0,
        sign * Math.atan2(hi - lo, rear - front),
      )
    if (n === 0) {
      const fill = (l, r, bottom, top) =>
        box(sign * (halfWidth + 0.067), (bottom + top) / 2, (l + r) / 2, 0.124, top - bottom, r - l, 0x8ca999)
      if (sign === -1) fill(skin, back, -1.07, headwall)
      else {
        fill(skin, jambs[0], -1.07, headwall)
        fill(jambs[1], back, -1.07, headwall)
        fill(jambs[0], jambs[1], -1.07, flatLevel)
        fill(jambs[0], jambs[1], flatLevel + flatEntry.height, headwall)
      }
    }
  }
  if (!n) {
    box(0, headwall / 2 - 0.1, back + 0.067, width, headwall + 0.2, 0.127, 0x829d8e)
    // Cream plaster closes the walls above the last flight.
    for (const sign of [-1, 1])
      face(cream, sign * (halfWidth + 0.002), (4.9 * pitch + ceiling) / 2, back / 2, back, ceiling - 4.9 * pitch, -sign, 0)
  }
  face(plaster, 0, h + pitch / 2, back, width, pitch)
  // Looking in from the stairs, one flat on each side and one straight ahead.
  const sideDoor = flatDepth
  flatDoor(parts, -halfWidth, h, sideDoor, 1, (n + 2) % 3)
  flatDoor(parts, -0.704, h, back, 0, n % 3)
  if (n !== 1) flatDoor(parts, halfWidth, h, sideDoor, -1, (n + 1) % 3)
  face([n * 128, 1856, 128, 128], 0.054, h + 1.61, back - 0.012, 0.258, 0.258)
  // Keep the fittings under the low ceiling at the top of the building.
  const headroom = Math.min(pitch - 0.205, ceiling - h)
  floorCabinet(parts, h, headroom)
  const lamp = Math.min(2.28, headroom - 0.127)
  box(0.054, h + lamp, back - 0.06, 0.38, 0.19, 0.119, 0x5c5a50)
  box(0.054, h + lamp, back - 0.124, 0.35, 0.15, 0.061, 0xffefcb)
  for (const i of [-1, 1]) box(0.054 + i * 0.126, h + lamp, back - 0.163, 0.014, 0.172, 0.031, iron)
  box(0.054, h + (lamp + headroom) / 2, back - 0.029, 0.028, headroom - lamp, 0.041, 0xc3b9a9)
  if (n) {
    const { first, spacing, count, face, pipeX, pipeD, x: pipe, d, radius } = heating
    for (let j = 0; j < count; j++) {
      const x = first + spacing * j
      box(x, y + 0.383, 0.202, 0.06, 0.469, 0.105, 0xcfc6ad)
      for (const dy of [0.228, 0.55]) box(x, y + dy, face, 0.075, 0.068, 0.062, 0xafa799)
    }
    cylinder(pipe, y + 1.45, d, radius, pitch, 0xc1bba7)
    for (const dy of [0.228, 0.55]) rod([pipeX, y + dy, pipeD], [pipe, y + dy, d], 0.02, 0xc6beac)
  }
}

function flight(parts, n) {
  const { box, rod, top, face, side } = parts
  const sign = n % 2 ? -1 : 1,
    start = sign > 0 ? front : rear
  const x = (sign * (halfWidth + gap)) / 2,
    width = halfWidth - gap
  const y = (n * pitch) / 2
  const slope = Math.atan2(rise, run) * sign
  // A sloping soffit and eight individually walkable concrete treads. They end
  // a little short of the open side, which is one flat face of its own below.
  const set = 0.0015,
    core = width - set,
    mid = x + (sign * set) / 2
  box(
    mid,
    y + 4 * rise - 0.173,
    (rear + front) / 2,
    core,
    0.176,
    Math.hypot(rear - front, pitch / 2),
    0xada293,
    0,
    slope,
  )
  for (let i = 0; i < 8; i++) {
    const d = start + sign * i * run,
      h = y + (i + 1) * rise
    box(mid, h - 0.11, d + (sign * run) / 2, core, 0.208, run, 0xb6a89a)
    top([0, 1536, 768, 192], x, h, d + (sign * run) / 2, width, run * sign)
    face([0, 1728, 768, 128], x, h - rise / 2, d - sign * 0.002, width, rise, 0, -sign)
    box(x, h - 0.019, d - sign * 0.007, width + 0.01, 0.031, 0.033, 0xc8bcb0)
    // The end of the step and of the slab below it, down to the soffit.
    const next = d + sign * run, low = h - rise - 0.274
    side(sign * gap, [[d, low], [next, low + rise], [next, h], [d, h]], (i * 37 + n * 53) % 90)
  }
  // The plaster is rounded over along the lower edge.
  rod([sign * gap, y - 0.268, start], [sign * gap, y + 8 * rise - 0.268, start + sign * 8 * run], 0.009, 0xada293)
  // Welded balusters set into the treads, with a rail just above the nosings.
  // Cream replacement grips follow the black rails continuously around each turn.
  const edge = sign * rail.edge
  const point = (t, lift = 0) => [edge, y + t * 8 * rise + lift, start + sign * t * 8 * run]
  rod(point(0, rise + 0.045), point(1, rise + 0.045), 0.017, iron)
  for (let i = 0; i <= 16; i++) rod(point(i / 16), point(i / 16, 1.02), i % 8 === 0 ? 0.021 : 0.013, iron)
  const grip = n % 3 === 1 ? 0x322c2b : enamel
  rod(point(0, 1.02), point(1, 1.02), rail.radius, grip)
  for (const [t, end] of [
    [0, -1],
    [1, 1],
  ]) {
    const [u, a, d] = point(t, 1.02)
    if ((n === 0 && t === 0) || (n === flights - 1 && t === 1)) {
      rod([u, a, d], [u, a - 0.3, d], 0.033, grip)
      continue
    }
    let p = [u, a, d]
    for (let j = 1; j <= 6; j++) {
      const theta = (Math.PI * j) / 12
      const q = [u * Math.cos(theta), a, d + sign * end * rail.turn * Math.sin(theta)]
      rod(p, q, 0.033, grip)
      p = q
    }
  }
}

function vestibule(parts) {
  const { box, face, rod, top } = parts
  const { x, width, height } = stairEntry
  const left = x - width / 2,
    right = x + width / 2
  for (const [a, b] of [
    [-halfWidth, left],
    [right, halfWidth],
  ]) {
    face(plaster, (a + b) / 2, 1.35, 0.139, b - a, 2.7, 0, 1)
    const end = a === right ? a + 0.01 : a, stop = b === left ? b - 0.01 : b
    box((end + stop) / 2, 0.052, 0.157, stop - end, 0.105, 0.039, 0x4c4b40)
  }
  box(x, 2.424, 0.084, width, 0.48, 0.144, 0xd6ceb7)
  // Locked utility cupboard beneath the return flight and closed plinth
  // below the first landing, so there is no terrain visible inside.
  box(0, -0.135, (front + back) / 2, halfWidth * 2, 0.27, back - front, cement)
  top(paving, 0, 0.002, (front + back) / 2, halfWidth * 2, back - front)
  box(0, 0.6, back / 2 + rear / 2, halfWidth * 2, 1.196, back - rear, 0x5a695f)
  box(-0.808, 1.31, front + 0.03, 1.42, 2.62, 0.088, 0x729082)
  box(-0.806, 1.036, front - 0.036, 1.04, 2.072, 0.049, 0x4b322c)
  face([512, 0, 448, 1024], -0.806, 1.012, front - 0.068, 0.94, 2.018)
  box(-0.453, 0.981, front - 0.096, 0.071, 0.161, 0.051, iron)
  box(cupboardHandle.x, 1.014, cupboardHandle.d, cupboardHandle.width, 0.027, cupboardHandle.depth, 0xc7af8a)
  // Infill follows the underside of the first returning flight.
  const under = -gap - 0.004
  parts.paintSlope([
    [under, 0, front],
    [under, 0, rear],
    [under, pitch / 2 - 0.177, rear],
    [under, pitch - 0.177, front],
  ])
  box(-0.8, 0.05, front - 0.031, 1.41, 0.106, 0.077, 0x504a43)
  // One row of three mailboxes for each residential landing.
  box(-1.48, 1.39, mailboxes.d, 0.12, 0.951, mailboxes.width, 0x4f5556)
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 3; i++) {
      const d = mailboxes.d + 0.301 * (i - 1),
        h = 1.032 + j * 0.18
      box(-1.393, h, d, 0.075, 0.171, 0.292, j % 2 ? 0x999f9d : 0xa7aca9)
      box(-1.35, h + 0.044, d, 0.013, 0.018, 0.226, 0x3c3d39)
      box(-1.35, h - 0.032, d - 0.057, 0.015, 0.04, 0.094, enamel)
      rod([-1.35, h - 0.039, d + 0.094], [mailboxes.lock, h - 0.039, d + 0.094], 0.014, iron)
    }
  box(0, ceiling + 0.088, (skin + back) / 2, 3.045, 0.176, back - skin, 0xe6ddc7)
  // Guard the space over the last return flight at the fifth floor.
  for (let i = 0; i <= 9; i++) {
    const x = -0.13 - i * 0.15
    rod([x, (9 * pitch) / 2, rear], [x, (9 * pitch) / 2 + 1, rear], 0.016, iron)
  }
  rod([0.13, (9 * pitch) / 2 + 1, rear], [-1.51, (9 * pitch) / 2 + 1, rear], 0.035, iron)
}

export function stairwell(scene, surface, preparePatterns = false) {
  const patterns = preparePatterns ? flatPatterns(surface) : undefined
  const map = stairPaint(surface)
  const root = group(scene, stairBay.x, stairBay.sill, -stairBay.z)
  root.rotation.y = -stairBay.angle
  const door = metalDoor(root, map)
  const outside = kit(group(root), map)
  porch(outside)
  const hall = group(root)
  const inside = kit(hall, map, true)
  landingWindows(outside, inside)
  outside.finish()
  // A single small pool under the canopy. It reaches the moving leaf
  // in world space without adding another scene-wide point light.
  const porchGlow = { morning: 0, daytime: 0, evening: .27, night: 1 }
  const lamp = { value: 0 }
  const bulb = new T.Vector3(-0.15, 2.348, 0.45)
    .applyAxisAngle(new T.Vector3(0, 1, 0), root.rotation.y)
    .add(root.position)
  root.traverse((o) => {
    if (!o.isMesh || o.material.transparent) return
    const before = o.material.onBeforeCompile
    o.material.onBeforeCompile = function (shader, renderer) {
      before.call(this, shader, renderer)
      shader.uniforms.porchLamp = lamp
      shader.uniforms.porchBulb = { value: bulb }
      shader.vertexShader =
        'varying vec3 toPorch; uniform vec3 porchBulb;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          `
          #include <project_vertex>
          toPorch=(cameraPosition-porchBulb) + mvPosition.xyz*mat3(viewMatrix);
        `,
        )
      shader.fragmentShader =
        'varying vec3 toPorch; uniform float porchLamp;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          `
          float dist2=dot(toPorch,toPorch);
          float beam=porchLamp*(1.-smoothstep(.03,.12,toPorch.y)) / (1.+dist2*1.15);
          outgoingLight+=beam*vec3(5.,1.83,.51)*(outgoingLight+.014);
          #include <opaque_fragment>
        `,
        )
    }
  })
  vestibule(inside)
  for (let n = 0; n < 5; n++) landing(inside, n)
  for (let n = 0; n < flights; n++) flight(inside, n)
  inside.finish()
  const leaf = movingDoor(hall, map)
  const flat = group(hall, halfWidth, flatLevel, flatDepth)
  flat.visible = false
  // Back the openings when the furniture and internal walls are culled.
  // This keeps the opposite windows from showing through the entire building.
  const distant = group(root, halfWidth, flatLevel, flatDepth)
  const shades = batch(distant)
  for (const { x, width, outside, sill, head } of Object.values(yardWindows)) {
    shades.box(x, (sill + head) / 2, outside + 0.09, width, head - sill, 0.04, 0xffffff)
    shades.box(x - width * 0.12, (sill + head) / 2, outside + 0.05, 0.07, head - sill, 0.04, 0x948c7d)
  }
  const { outside: endWall, sill, head, d, width, mullion } = cactusWindow
  shades.box(endWall - 0.11, (sill + head) / 2, d, 0.04, head - sill, width, 0xffffff)
  for (const u of [d - mullion, d + mullion])
    shades.box(endWall - 0.068, (sill + head) / 2, u, 0.04, head - sill, 0.07, 0x948c7d)
  shades.box(1.54, 1.62, 8.07, 2.22, 1.52, 0.04, 0xffffff)
  shades.box(4.75, 1.62, 8.07, 2.81, 1.52, 0.04, 0xffffff)
  shades.finish()
  // The same for the stair windows once the whole stairwell is put away.
  const far = group(root)
  const blinds = batch(far)
  for (const { low, high, half } of stairLights) blinds.box(0, (low + high) / 2, 0.17, 2 * half + 0.04, high - low + 0.04, 0.02, 0xffffff)
  blinds.finish()
  const dusk = far.children[0].material
  dusk.userData.cabin = true
  const panes = distant.children[0]
  panes.material.userData.cabin = true
  // From farther off a window tells only whether the light behind it is on. The balcony is lit
  // through a door, so it stays dimmer. These are the numbers of the boxes above.
  const glows = [['kitchen', [0, 1]], ['computer', [2, 3]], ['cactus', [4, 5, 6]], ['living', [7]], ['nyusha', [8]]]
  const own = Array.from({ length: panes.count }, (_, i) => panes.getColorAt(i, new T.Color()) ?? new T.Color(0xffffff)), shade = new T.Color()
  const candleOf = { kitchen: 'candleKitchen', living: 'candleLounge', cactus: 'candleCactus' }
  const tint = new T.Color(), dark = new T.Color()
  // The distant panes use the same light as the rooms they stand in for.
  // Blend in linear colour, including the last light of a candle.
  const duskTint = (out, day, evening, night, light) => {
    const color = hour => hour === 'evening' ? evening : hour === 'night' || hour === 'whiteNight' ? night : day
    return out.setHex(color(light.from)).lerp(tint.setHex(color(light.to)), light.blend)
  }
  let shown
  function lightPanes(state, light) {
    const lit = glows.map(([name]) => Math.round(lampGlow(state, name, light) * 128) / 128)
    const flame = glows.map(([name]) => !!candleOf[name] && lampOn(state, candleOf[name]))
    const key = [light.from, light.to, Math.round(light.blend * 256), ...lit, ...flame].join()
    if (key === shown) return
    shown = key
    glows.forEach(([name, boxes], i) => {
      duskTint(dark, 0x809399, 0x5d6570, flame[i] ? 0x7a4a26 : 0x222b3a, light)
      dark.lerp(tint.setHex(name === 'nyusha' ? 0xb98f62 : 0xffd09a), lit[i])
      for (const n of boxes) panes.setColorAt(n, shade.copy(dark).multiply(own[n]))
    })
    panes.instanceColor.needsUpdate = true
  }
  let updateFlat, ready = false
  const furnish = stepwise(function* () {
    const update = yield* furnishFlat(flat, surface, patterns)
    // The corner has a fir in winter and a ficus for the rest of the year.
    for (const season of [3, 1]) {
      update({ season })
      yield
    }
    updateFlat = update
    return flat
  }, flat)
  // The seasonal corner alone doesn't include the current place settings,
  // steam or other movable fittings. Pose them before listing the meshes.
  furnish.arrange = state => updateFlat(state)
  furnish.sent = () => { ready = true }
  function update(eye, state, time, ray, simple = false) {
    const light = daylightAt(state)
    lamp.value = lightLevel(state, porchGlow) * mains(state)
    stairPower.value.set(roomLevel(state), mains(state))
    door.rotation.y = stairDoor.rotation(state)
    const dist = eye.distanceToSquared(root.position)
    hall.visible = dist < 130 ** 2
    far.visible = !hall.visible
    const lit = powered(state)
    if (far.visible) duskTint(dusk.color, 0x5f6f68, lit ? 0xc9b48f : 0x5d6570, lit ? 0xe8c795 : 0x222b3a, light)
    leaf.rotation.y = apartmentDoor.rotation(state)
    // From the street keep the lit window panes until the furniture and
    // its textures have arrived. A jump straight to the landing or inside
    // must always show the full room, even if it overtook the background job.
    const upstairs = eye.y >= root.position.y + flatLevel && inStairs(eye.x, eye.z)
    // From street level a software walk can use the lit window panes.
    // Keep real rooms when looking up, with open windows or on the stairs.
    const street = simple && eye.y < root.position.y + flatLevel - 1 && !inStairs(eye.x, eye.z) &&
      state.pitch >= -.2 && !Object.values(state.windows ?? {}).some(pane => pane?.swing)
    flat.visible = !street && dist < 48 ** 2 && (ready || upstairs)
    distant.visible = !flat.visible
    if (distant.visible) lightPanes(state, light)
    if (flat.visible) {
      if (!updateFlat) furnish()
      updateFlat(state, time, ray)
    }
  }
  return Object.assign(update, { furnish })
}
