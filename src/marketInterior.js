import * as T from 'three'
import { batch } from './shopBatch.js'
import { market, lobby, shopFloor } from './novostroyekPlan.js'
import {
  axis,
  halfDoor,
  doorGap,
  doorPlanes,
  fixtures,
  rear,
  salesEnd,
  shelfPitch,
  shelfX,
} from './marketPlan.js'
import { printStock } from './marketStock.js'
import { checkoutStaff } from './marketStaff.js'
import { entranceGate, tillFurniture } from './marketCheckout.js'
import { brandedStock } from './marketProducts.js'
import { groceryShelves } from './marketShelves.js'

const white = 0xf4f4ed,
  charcoal = 0x37383a,
  steel = 0x979e9f,
  red = 0xc21729
const mint = 0x408940
const tileLevel = 0.18

function vestibule(parent, signs) {
  const staticParts = batch(parent),
    { box, label } = staticParts
  const glass = new T.MeshBasicMaterial({
    color: 0x92c2bf,
    transparent: true,
    opacity: 0.17,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const leaves = []
  const green = 0x267639
  for (const [i, x] of [lobby[0], lobby[1]].entries()) {
    box(x, 0.29, -1.36, 0.096, 0.58, 2.72, green)
    box(x, 2.22, -1.36, 0.094, 0.095, 2.72, green)
    label(glass, x, 1.75, -1.36, 2.71, 2.34, i ? 1 : -1, 0)
    for (let j = 0; j <= 3; j++) box(x, 1.46, (-2.72 * j) / 3, 0.099, 2.92, 0.08, green)
  }
  for (const d of doorPlanes) {
    const h = d === 0 ? 2.43 : 2.95
    box(axis, 2.223, d, 3.12, 0.149, 0.163, green)
    box(axis, h - 0.05, d, 3.14, 0.1, 0.12, green)
    box(axis, 2.185, d - 0.098, 0.203, 0.081, 0.104, charcoal)
    box(axis, 0.014, d, 3.09, 0.028, 0.195, steel)
    label(glass, axis, (2.29 + h) / 2, d, 3.1, h - 2.29, 0, -1)
    for (const side of [-1, 1]) {
      const moving = new T.Group()
      parent.add(moving)
      leaves.push({ moving, side })
      const part = batch(moving)
      for (const fixed of [true, false]) {
        const x = axis + side * halfDoor * (fixed ? 1.5 : 0.5)
        const z = d + (fixed ? 0.071 : -0.038)
        const g = fixed ? staticParts : part
        g.box(x, 0.318, z, halfDoor, 0.59, 0.067, green)
        g.box(x, 0.63, z, halfDoor, 0.066, 0.08, 0x226b37)
        g.box(x, 2.105, z, halfDoor, 0.076, 0.08, green)
        for (const sign of [-1, 1])
          g.box(x + sign * (halfDoor / 2 - 0.021), 1.086, z, 0.043, 2.13, 0.082, green)
        g.label(glass, x, 1.36, z, halfDoor - 0.053, 1.47, 0, -1)
        if (!fixed) {
          g.box(x - side * (halfDoor / 2 - 0.009), 1.07, z, 0.018, 2.11, 0.087, 0x172824)
          g.produce(x - side * 0.14, 1.218, z, 0.086, 0.086, 0.007, 0xffd229)
        }
      }
      part.finish()
    }
  }
  label(signs, 2.814, 1.46, -2.81, 0.355, 0.457, 0, -1, [16 / 2048, 541 / 1024, 332 / 2048, 412 / 1024])
  box(axis, 2.91, -1.28, 1.39, 0.051, 0.247, 0xfffee6)
  box(axis, 0.009, -1.32, 2.86, 0.017, 2.51, 0x424449)
  for (let j = 0; j < 36; j++) box(axis, 0.019, -0.17 - j * 0.065, 2.835, 0.009, 0.014, 0x666566)
  staticParts.finish()
  return (gap) => {
    for (const { moving, side } of leaves) moving.position.x = side * gap
  }
}

export function installMarket(scene, surface, signs, assets) {
  const root = new T.Group()
  root.position.set(market.x, shopFloor, market.z)
  root.rotation.y = -market.a
  scene.add(root)
  const slide = vestibule(root, signs)
  let fitted, gate, staff
  return (eye, state, time) => {
    const distance = eye.distanceToSquared(root.position)
    root.visible = distance < 650 * 650
    if (!root.visible) return
    slide(doorGap(state))
    // Fit out the building only on approach. No network calls or scene
    // transitions are needed at the door, including in the offline edition.
    if (distance < 48 * 48 && !fitted) {
      fitted = new T.Group()
      root.add(fitted)
      gate = entranceGate(fitted, batch, surface)
      staff = salesFloor(fitted, surface, assets)
    }
    if (fitted) {
      fitted.visible = distance < 55 * 55
      if (fitted.visible) {
        gate(eye)
        staff(eye, time)
      }
    }
  }
}

function salesFloor(parent, surface, assets) {
  const parts = batch(parent)
  const { box, cylinder, produce, panel, label, finish } = parts
  let seed = 197684472
  const roll = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const atlas = printStock(surface)
  const { print, item, price, sign } = atlas
  const { chair, till } = tillFurniture(parts, surface, atlas, hang)
  const products = brandedStock(parent, atlas, assets)
  const shelves = groceryShelves(parent, surface, parts)
  // Draw the floor once including a soft skirt of occlusion around the
  // displays. Its UV origin is at the far wall. Each tile is 45 cm wide.
  const tiles = surface(2048, 1536, (ctx, w, h) => {
    ctx.fillStyle = '#928a79'
    ctx.fillRect(0, 0, w, h)
    ctx.scale(w / salesEnd, h / rear)
    for (let j = 0; j < 40; j++)
      for (let i = 0; i < 55; i++) {
        const c = Math.floor(214 + roll() * 14)
        ctx.fillStyle = 'rgb(' + c + ',' + (c - 4) + ',' + (c - 18) + ')'
        ctx.fillRect(i * 0.45, j * 0.45, 0.443, 0.443)
      }
    for (let k = 0; k < 18000; k++) {
      ctx.fillStyle = k % 2 ? '#f3f2ec2b' : '#4b3b2816'
      ctx.fillRect(roll() * salesEnd, roll() * rear, 0.022, 0.022)
    }
    for (const { x, d, width, depth } of fixtures) {
      for (let n = 14; n >= 0; n--) {
        const pad = n * n * 0.002
        ctx.fillStyle = 'rgba(31,25,17,' + (0.019 + (14 - n) * 0.004) + ')'
        ctx.fillRect(x - width / 2 - pad, rear - d - depth / 2 - pad, width + pad * 2, depth + pad * 2)
      }
    }
  })
  // Reflect the overhead light strips on the polished tiles at glancing angles.
  const glaze = new T.MeshBasicMaterial({ map: tiles, side: T.DoubleSide })
  glaze.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'varying vec3 shopPos, toEye;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n shopPos=position; toEye=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;',
      )
    shader.fragmentShader =
      'varying vec3 shopPos, toEye;\n' +
      shader.fragmentShader.replace(
        '#include <map_fragment>',
        `
      #include <map_fragment>
      vec3 eye=normalize(toEye);
      vec2 ray=vec2(${Math.cos(market.a)}*eye.x + (${Math.sin(market.a)})*eye.z, -(${Math.sin(market.a)})*eye.x + ${Math.cos(market.a)}*eye.z);
      vec2 hit=shopPos.xz-ray*(3.56/max(eye.y,.05));
      float dx=abs(mod(hit.x-1.05+${shelfPitch / 2},${shelfPitch})-${shelfPitch / 2});
      float light=(1.-smoothstep(.02,.26,dx))*(1.-smoothstep(8.,8.74,abs(hit.y+8.89)));
      diffuseColor.rgb+=vec3(.18,.19,.22)*light*(1.-eye.y)*smoothstep(.2,.6,diffuseColor.g);
    `,
      )
  }
  const tilePlane = (a, b, y, z) =>
    panel(
      glaze,
      [
        [0.1, y, a],
        [salesEnd, y, a],
        [salesEnd, z, b],
        [0.1, z, b],
      ],
      [0, 1 - b / rear, 1, (b - a) / rear],
    )
  tilePlane(0, 2.4, 0.006, tileLevel)
  tilePlane(2.4, rear, tileLevel, tileLevel)
  // Grey corrugated roof deck, painted trusses, services and suspended battens.
  box(12.3, 4.96, 8.85, 24.54, 0.15, 17.68, 0xa39f94)
  for (let i = 0; i < 98; i++) box(0.28 + i * 0.25, 4.851, 8.85, 0.061, 0.083, 17.59, 0x9c9e96)
  for (let j = 0; j < 5; j++) {
    const d = 1.57 + j * 3.69
    box(12.25, 4.6, d, 24.46, 0.35, 0.14, 0x79776e)
    for (const y of [4.405, 4.778]) box(12.25, y, d, 24.46, 0.046, 0.286, 0x8b877b)
    box(12.24, 4.305, d + 0.41, 24.47, 0.044, 0.044, 0x772e27)
    for (const x of [2.13, 7.98, 13.86, 19.75, 23.1]) {
      box(x, 4.52, d + 0.41, 0.041, 0.46, 0.042, charcoal)
      cylinder(x, 4.24, d + 0.41, 0.067, 0.087, red)
    }
  }
  const glow = surface(64, 8, (c) => {
    const g = c.createLinearGradient(0, 0, 64, 0)
    for (const [t, a] of [
      [0, 0],
      [0.26, 0.04],
      [0.39, 0.28],
      [0.42, 1],
      [0.58, 1],
      [0.61, 0.28],
      [0.74, 0.04],
      [1, 0],
    ])
      g.addColorStop(t, 'rgba(240,248,255,' + a + ')')
    c.fillStyle = g
    c.fillRect(0, 0, 64, 8)
  })
  const diffuser = new T.MeshBasicMaterial({
    map: glow,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
  })
  for (let j = 0; j < 10; j++) {
    const x = 1.05 + j * shelfPitch
    for (let i = 0; i < 7; i++) {
      const d = 1.63 + i * 2.415
      box(x, 3.803, d, 0.173, 0.074, 2.402, 0xb1b2aa)
      box(x, 3.755, d, 0.153, 0.04, 2.365, new T.Color(2.21, 2.22, 2.24))
      panel(diffuser, [
        [x - 0.49, 3.733, d - 1.19],
        [x + 0.49, 3.733, d - 1.19],
        [x + 0.49, 3.733, d + 1.19],
        [x - 0.49, 3.733, d + 1.19],
      ])
      box(x, 4.196, d, 0.016, 0.782, 0.016, charcoal)
    }
  }
  for (const x of [4.4, 18.47]) {
    box(x, 4.494, 8.82, 0.51, 0.39, 17.43, 0x999b9b)
    for (let i = 0; i < 11; i++) box(x, 4.49, 0.74 + 1.6 * i, 0.544, 0.408, 0.032, 0x676967)
  }
  // Blank the rear of the street cladding. Preserve a real two-metre opening.
  for (const side of [0.141, salesEnd + 0.056]) {
    box(side, 2.43, 8.84, 0.134, 4.94, 17.61, 0xe4dfd2)
    box(side, 3.04, 8.84, 0.151, 0.85, 17.61, 0x8aaf76)
  }
  box(12.35, 2.43, rear + 0.064, 24.6, 4.92, 0.132, 0xede5ce)
  box(12.35, 3.04, rear + 0.041, 24.6, 0.85, 0.109, 0x789963)
  box((salesEnd + 3.2) / 2, 2.44, 0.126, salesEnd - 3.2, 4.95, 0.102, 0xefe8da)
  box(1.705, 3.627, 0.124, 3.22, 2.47, 0.127, 0xece6d8)
  for (let i = 0; i < 3; i++) {
    const x = 8.89 + i * 5.99
    box(x, 3.005, 0.19, 4.73, 1.24, 0.04, white)
    for (let j = 0; j < 4; j++) {
      box(x - 1.773 + j * 1.182, 3.005, 0.224, 1.101, 1.121, 0.037, 0x98afb1)
      for (let row = 0; row < 3; row++)
        for (let k = 0; k < 6; k++)
          label(
            print,
            x - 2.214 + j * 1.182 + k * 0.176,
            2.55 + row * 0.182,
            0.248,
            0.161,
            0.161,
            0,
            1,
            atlas.disc,
            [0x73b54a, 0xf4e6ce, red][Math.floor(roll() * 3)],
          )
    }
  }
  function hang(i, x, y, d, w, depthFacing = true) {
    const h = (w * 124) / 512
    for (const dir of [-1, 1]) {
      const a = depthFacing ? dir : 0,
        b = depthFacing ? 0 : dir
      label(print, x + a * 0.018, y, d + b * 0.018, w, h, a, b, sign(i))
      box(
        x + b * w * 0.374,
        (4.39 + y + h / 2) / 2,
        d + a * w * 0.374,
        0.013,
        4.39 - y - h / 2,
        0.013,
        0x56564f,
      )
    }
    box(x, y, d, depthFacing ? 0.025 : w, h, depthFacing ? w : 0.025, 0xeeeeda)
  }
  // The promotional signs face down the aisles. The department strips
  // above the sweets and paper goods run parallel to the shelves.
  hang(18, 8.095, 2.98, 8.68, 1.24, false)
  hang(19, 8.095, 2.55, 12.74, 1.04, false)
  hang(20, shelfX(1), 2.69, 10.66, 2.35)
  hang(21, shelfX(6), 2.69, 10.66, 2.35)
  hang(4, 15.32, 2.79, 3.39, 3.32, false)
  box(0.218, 0.275, 8.86, 0.027, 0.19, 17.36, 0x665849)
  for (const [i, d] of [5.55, 9.18, 12.76].entries()) {
    box(0.218, 1.95, d, 0.023, 0.56, 2.19, white)
    label(print, 0.234, 1.95, d, 2.14, 0.516, 1, 0, sign(i === 1 ? 23 : 18))
  }
  hang(14, axis, 2.684, 0.34, 1.61, false)
  hang(12, 8.68, 2.78, 3.01, 2.68, false)
  hang(13, 23.5, 2.98, 12.7, 2.78)
  for (let j = 0; j < 7; j++) hang(5 + j, shelfX(j), 2.91, 6.56, 2.13, false)
  for (const [j, i] of [0, 0, 1, 2, 3, 4].entries())
    if (j !== 1) hang(i, j ? 2.23 + j * 4.02 : 4.26, 3.03, 16.22, 3.04, false)

  // Small lockers against the wall beyond the tills.
  for (let i = 0; i < 7; i++) {
    const x = 4.23 + i * 0.427
    box(x, 1.072, 0.302, 0.416, 1.85, 0.225, 0x626964)
    for (let j = 0; j < 4; j++) {
      box(x, 0.384 + j * 0.443, 0.434, 0.404, 0.429, 0.044, j === 2 ? 0x9fb061 : 0xc5c6b5)
      cylinder(x + 0.143, 0.387 + j * 0.443, 0.493, 0.027, 0.058, charcoal)
      box(x - 0.117, 0.524 + j * 0.443, 0.463, 0.112, 0.036, 0.01, white)
    }
  }
  function goods(x, d, nx, nd, length, type, levels, step, bottom, front) {
    if (type === 'juice' || (type === 'sweet' && x === shelfX(1)))
      return shelves.fill(type, x, d, nx, nd, length, front)
    if (nx === -1 && (type === 'snack' || (type === 'water' && x === shelfX(4)))) {
      // Keep the front bays for croutons and water. Juice faces the beer
      // section and the overhead snack hooks at the back of this aisle.
      const split = length * (type === 'water' ? 2 / 3 : 0.5)
      shelves.fill(type === 'water' ? 'beer' : type, x, d + (length - split) / 2, nx, nd, split, front)
      d -= split / 2
      length -= split
    }
    const bottle = ['water', 'soda', 'oil'].includes(type)
    const count = Math.floor(length / (bottle ? 0.119 : type === 'paper' ? 0.255 : 0.163))
    const pitch = length / count
    // Work in metres along the shelf and out from its centreline.
    const put = (u, y, v, w, h, depth, c) =>
      box(x - nd * u + nx * v, y, d + nx * u + nd * v, nx ? depth : w, h, nx ? w : depth, c)
    const decal = (u, y, v, w, h, uv, tint) =>
      label(print, x - nd * u + nx * v, y, d + nx * u + nd * v, w, h, nx, nd, uv, tint)
    const start = Math.floor(roll() * 5)
    for (let j = 0; j < levels; j++) {
      const y = bottom + j * step
      put(0, y, front / 2, length, 0.036, front, 0xf3cc33)
      put(0, y - 0.01, front + 0.009, length + 0.008, 0.055, 0.029, 0xdddcd5)
      // Stock the front row. Use full bottle profiles only where people
      // can get close to them on the aisle ends and at eye level.
      if (type === 'soda' || type === 'snack') {
        const drink = type === 'soda'
        const number = Math.floor(length / (drink ? 0.113 : 0.183))
        const interval = length / number
        const end = length < 1
        for (let i = 0; i < number; i++) {
          const u = (i + 0.5) * interval - length / 2
          const flavour = drink
            ? (Math.floor(i / 2) + 2 * j) % 4
            : end
              ? [2, 3, 1, 1, 1][j]
              : j === 2
                ? 1
                : (Math.floor(i / 3) + j * 2) % 5
          const tag = drink ? i % 2 === 0 : i % 3 === 1
          if (tag) decal(u, y - 0.009, front + 0.027, 0.151, 0.051, price(type, flavour))
          const v = front - (drink ? 0.066 : 0.055) - roll() * 0.017
          products.place(
            drink,
            flavour,
            end || (nx !== 0 && j === 2),
            x - nd * u + nx * v,
            y + 0.019,
            d + nx * u + nd * v,
            nx,
            nd,
            (roll() - 0.5) * 0.2,
            0.97 * (0.81 + j * 0.048),
          )
        }
        continue
      }
      put(0, y + 0.027, front - 0.206, length - 0.034, 0.061, 0.272, 0x615749)
      for (let i = 0; i < count; i++) {
        const u = (i + 0.5) * pitch - length / 2,
          v = (start + Math.floor(i / 3) + j * 3) % 5
        if (i % 3 === 1) {
          const offer = (start + i + j * 2) % 11 === 0
          if (offer) decal(u, y - 0.003, front + 0.032, 0.156, 0.038, sign(22))
          decal(
            u,
            y - (offer ? 0.05 : 0.009),
            front + 0.027,
            0.175,
            0.056,
            price(type, v),
            offer ? 0xffea63 : 0xffffff,
          )
        }
        const h = step * (0.609 + 0.035 * v + 0.083 * roll()),
          w = pitch * (0.855 + 0.108 * roll())
        const f = front - 0.048 - (roll() < 0.09 ? 0.107 : roll() * 0.017)
        const cy = y + 0.019 + h / 2
        const tint = [0xede2bf, 0x963739, 0x34705b, 0xead395, 0x396580][v]
        if (bottle || type === 'tins') {
          const px = x - nd * u + nx * (f - w * 0.47),
            pd = d + nx * u + nd * (f - w * 0.47)
          const col = type === 'oil' ? 0xfac53b : type === 'water' ? 0x98c7dd : tint
          cylinder(px, cy - h * 0.066, pd, w * 0.49, h * 0.85, col)
          if (bottle) {
            cylinder(px, cy + h * 0.379, pd, w * 0.318, h * 0.153, col)
            cylinder(px, cy + h * 0.49, pd, w * 0.24, 0.031, v % 2 ? red : 0x3171be)
          } else cylinder(px, cy + h * 0.355, pd, w * 0.5, 0.014, steel)
          decal(u, cy - h * 0.085, f + 0.005, w * 0.87, h * 0.53, item(type, v))
        } else {
          put(u, cy, f - 0.104, w, h, 0.201, tint)
          if (type === 'milk' || type === 'juice')
            put(u, cy + h / 2 + 0.009, f - 0.058, 0.026, 0.021, 0.026, white)
          decal(u, cy, f, w, h, item(type, v), j ? 0xfffcf2 : 0xddd4c9)
          if (i % 3 !== 1) put(u, cy - 0.005, front - 0.325, w, h - 0.018, 0.15, tint)
        }
      }
    }
  }
  function display({ kind, x, d, width: w, depth: l, stock }) {
    const cooler = kind === 'cooler',
      long = kind === 'shelf' || kind === 'case'
    const height = cooler ? 2.22 : 1.97
    box(x, 0.293, d, w, 0.236, l, 0x353437)
    box(x, 0.418, d, w + 0.014, 0.089, l + 0.012, cooler ? 0xd3dad8 : 0xeae3ce)
    box(x, 1.302, d, long ? 0.073 : w, height - 0.252, long ? l : 0.071, 0x48443d)
    for (const s of [-1, 1]) {
      if (long) box(x, 1.26, d + s * (l / 2 - 0.014), w + 0.008, height - 0.13, 0.034, 0xeadcb7)
      else box(x + s * (w / 2 - 0.014), 1.32, d, 0.034, height, l + 0.008, 0xcbc6b9)
    }
    const n = long ? Math.ceil(l / 1.24) : Math.ceil(w / 1.35)
    for (let j = 1; j < n; j++) {
      const t = j / n - 0.5
      box(
        x + (long ? 0 : t * w),
        1.3,
        d + (long ? t * l : 0),
        long ? 0.118 : 0.052,
        height - 0.26,
        long ? 0.047 : 0.17,
        0xc4bcb1,
      )
    }
    if (long) {
      for (const [j, type] of stock.entries()) {
        const dir = kind === 'case' ? (x < 3 ? 1 : -1) : j ? 1 : -1
        const count = ['oil', 'soda', 'water', 'juice', 'paper'].includes(type) ? 4 : 5
        goods(x, d, dir, 0, l - 0.106, type, count, 1.68 / count, 0.49, w / 2 - 0.03)
      }
      if (kind === 'shelf') {
        // End bays face the cross aisles.
        for (const dir of [-1, 1]) {
          const type =
            dir < 0 && x === shelfX(0)
              ? 'snack'
              : dir < 0 && x === shelfX(1)
                ? 'soda'
                : stock[dir === 1 ? 0 : 1]
          const at = d + dir * (l / 2 + 0.027)
          for (const s of [-1, 1]) box(x + s * 0.485, 1.23, at, 0.038, 1.74, 0.145, 0xeab633)
          const count = type === 'soda' ? 4 : 5
          goods(x, at, 0, dir, 0.92, type, count, 1.63 / count, 0.471, 0.191)
        }
      }
    } else {
      goods(
        x,
        d,
        0,
        cooler ? -1 : 1,
        w - 0.107,
        stock[0],
        cooler ? 5 : 4,
        cooler ? 0.335 : 0.406,
        0.497,
        l / 2 - 0.035,
      )
      if (cooler) {
        box(x, 2.313, d, w, 0.255, l, steel)
        box(x, 2.317, d - l / 2, w - 0.043, 0.184, 0.046, white)
        box(x, 2.171, d - l / 2, w - 0.07, 0.047, 0.054, 0xffffff)
        for (let j = 0; j < 5; j++) box(x, 0.269 + j * 0.026, d - l / 2, w - 0.056, 0.008, 0.015, 0x676b6a)
        for (let j = 0; j <= 4; j++)
          box(x + (j / 4 - 0.5) * w, 1.281, d - l / 2, 0.035, 1.777, 0.032, 0x605c5b)
      }
    }
  }

  function island({ x, d, width: l, depth: w }) {
    // Long edge runs across the front of the shop.
    const box = (u, y, v, width, height, depth, color) =>
      parts.box(x + (v - d), y, d - (u - x), depth, height, width, color)
    const produce = (u, y, v, width, height, depth, color) =>
      parts.produce(x + (v - d), y, d - (u - x), depth, height, width, color)
    const cylinder = (u, y, v, ...r) => parts.cylinder(x + (v - d), y, d - (u - x), ...r)
    const label = (map, u, y, v, width, height, nx, nd, uv) =>
      parts.label(map, x + (v - d), y, d - (u - x), width, height, nd, -nx, uv)
    box(x, 0.372, d, w - 0.12, 0.384, l - 0.09, 0x202624)
    box(x, 0.58, d, w, 0.094, l, 0x5d9741)
    const colors = [0xb23120, 0xf48b18, 0x86a93c, 0xe4c04b, 0x9c4724, 0xcb1821, 0xd8ac63, 0x508436]
    for (let i = 0; i < 4; i++)
      for (const side of [-1, 1]) {
        const u = x + side * 0.353,
          z = d + (i - 1.5) * l * 0.245
        const j = (i + (side > 0 ? 4 : 0) + (x > 10 ? 2 : 0)) % 8
        box(u, 0.728, z, 0.679, 0.205, 0.739, 0x344a2d)
        for (let k = 0; k < 3; k++) box(u + side * 0.34, 0.668 + k * 0.056, z, 0.016, 0.022, 0.725, 0x587446)
        for (let a = 0; a < 5; a++)
          for (let b = 0; b < 6; b++) {
            const r = 0.064 + roll() * 0.013
            const col = new T.Color(colors[j]).multiplyScalar(0.65 + roll() * 0.6)
            const X = u + (a - 2) * 0.122 + 0.021 * roll(),
              Z = z + (b - 2.5) * 0.115 + 0.026 * roll()
            const y = 0.856 + (side === 1 ? 4 - a : a) * 0.021 + 0.054 * roll()
            produce(X, y, Z, r, r * (j === 3 ? 1.42 : 1), r * 0.969, col)
            if (j === 0 || j === 2) cylinder(X, y + r, Z, 0.007, 0.028, 0x493426)
          }
        box(u + side * 0.31, 0.966, z, 0.026, 0.129, 0.251, 0x224625)
        label(print, u + side * 0.331, 0.96, z, 0.232, 0.091, side, 0, price('juice', j % 5))
      }
    for (const side of [-1, 1]) box(x, 0.698, d + side * (l / 2 - 0.061), w, 0.218, 0.092, 0x508838)
  }
  function bread({ x, d, depth: l }) {
    const box = (u, ...rest) => parts.box(2 * x - u, ...rest)
    const produce = (u, ...rest) => parts.produce(2 * x - u, ...rest)
    const label = (map, u, y, v, w, h, nx, nd, uv) => parts.label(map, 2 * x - u, y, v, w, h, -nx, nd, uv)
    box(x, 1.19, d, 0.785, 2.18, l, 0x805535)
    for (let j = 0; j < 5; j++) {
      const y = 0.398 + j * 0.383
      box(x, y, d, 1.037, 0.051, l, 0xbd8857)
      box(x + 0.489, y + 0.058, d, 0.061, 0.103, l, 0xc69159)
      for (let k = 0; k < 35; k++) {
        const z = d + l * ((k + 0.5) / 35 - 0.5)
        produce(x + 0.336, y + 0.143, z, 0.177, 0.093, 0.094, roll() > 0.55 ? 0xb4652c : 0xe6a455)
        if (k % 4 === 1)
          label(print, x + 0.524, y + 0.06, z, 0.197, 0.067, 1, 0, price('cereal', (k + j) % 5))
      }
      for (let i = 0; i <= 7; i++)
        box(x + 0.161, y + 0.112, d + (i / 7 - 0.5) * l, 0.722, 0.211, 0.025, 0xd8a067)
    }
    box(x, 2.279, d, 1.06, 0.232, l, 0x6b432e)
    box(x + 0.51, 2.158, d, 0.039, 0.041, l, 0xffe8a1)
  }
  const lid = new T.MeshBasicMaterial({
    color: 0xc0e9ef,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: T.DoubleSide,
  })
  function freezer({ x, d, width: w, depth: l }) {
    box(x, 0.593, d, w, 0.84, l, 0x83d3e1)
    box(x, 0.247, d, w + 0.012, 0.129, l + 0.015, 0x595b5a)
    box(x, 1, d, w + 0.036, 0.091, l + 0.034, steel)
    box(x, 1.047, d, w - 0.071, 0.027, l - 0.061, 0xa8b7b9)
    for (let k = 0; k < Math.floor(w / 0.166); k++)
      for (let j = 0; j < 5; j++) {
        const u = x - w / 2 + 0.183 + k * 0.158,
          z = d + (j - 2) * 0.184
        panel(
          print,
          [
            [u - 0.07, 1.066, z - 0.087],
            [u + 0.07, 1.066, z - 0.087],
            [u + 0.07, 1.066, z + 0.087],
            [u - 0.07, 1.066, z + 0.087],
          ],
          item('ice', (k + j) % 5),
          0xc7d9ed,
        )
      }
    const bays = Math.round(w / 0.81)
    for (let j = 0; j <= bays; j++) {
      const u = x + w * (j / bays - 0.5)
      box(u, 1.092, d, 0.039, 0.054, l, 0x636965)
      if (j === bays) break
      for (const s of [-1, 1]) {
        const a = u + 0.014,
          b = u + w / bays - 0.014,
          z = d + s * 0.52
        panel(lid, [
          [a, 1.101, d],
          [b, 1.101, d],
          [b, 1.101, z],
          [a, 1.101, z],
        ])
        box((a + b) / 2, 1.113, z - s * 0.062, 0.198, 0.024, 0.029, 0xe6ece7)
      }
    }
    for (let k = 2; k < Math.floor(w / 0.166); k += 3) {
      box(x - w / 2 + 0.104 + k * 0.158, 1.077, d, 0.009, 0.014, l - 0.12, white)
    }
    box(x, 1.09, d, w, 0.047, 0.048, steel)
    for (const side of [-1, 1]) {
      const z = d + (side * l) / 2
      box(x, 0.936, z, w, 0.091, 0.039, red)
      box(x, 1.084, z, w, 0.066, 0.047, white)
      box(x, 1.096, z - side * 0.028, w, 0.019, 0.01, new T.Color(1.91, 2.16, 2.22))
      const n = Math.round(w / 1.5)
      for (let j = 0; j < n; j++) {
        const u = x + w * ((j + 0.5) / n - 0.5)
        label(print, u, 0.604, z + 0.004 * side, w / n - 0.057, 0.426, 0, side, sign(4))
        for (let k = 0; k < 10; k++)
          label(
            print,
            u + (k - 4.5) * 0.134,
            0.367,
            z + 0.006 * side,
            0.104,
            0.104,
            0,
            side,
            atlas.disc,
            [red, white, 0x5ca043, 0x8abd45][(k + j) % 4],
          )
      }
      for (let i = 1; i < w; i++)
        label(
          print,
          x - w / 2 + i,
          0.936,
          d + side * (l / 2 + 0.021),
          0.2,
          0.067,
          0,
          side,
          price('ice', i % 5),
        )
    }
  }
  for (const f of fixtures) {
    const { x, d, kind } = f
    if (kind === 'lockers' || kind === 'guide') continue
    if (kind === 'checkout') till(f)
    else if (kind === 'chair') chair(x, d)
    else if (kind === 'produce') island(f)
    else if (kind === 'bakery') bread(f)
    else if (kind === 'pillar') {
      box(x, 2.46, d, 0.317, 4.79, 0.317, 0x83a07b)
      box(x, 0.486, d, 0.346, 0.68, 0.346, steel)
    } else if (kind === 'freezer') freezer(f)
    else if (kind === 'baskets') {
      for (const z of [d - 0.247, d + 0.247]) {
        box(x, 0.163, z, 0.541, 0.289, 0.404, charcoal)
        for (let i = 0; i < 12; i++) {
          box(x, 0.307 + i * 0.051, z, 0.531, 0.055, 0.398, red)
          box(x, 0.319 + i * 0.051, z, 0.555, 0.016, 0.426, 0xef2532)
        }
        box(x, 0.896, z, 0.487, 0.014, 0.348, 0x6e1720)
        for (const s of [-1, 1]) box(x + s * 0.215, 0.917, z, 0.033, 0.035, 0.419, 0x272525)
      }
    } else display(f)
  }
  const staff = checkoutStaff(parent, surface, parts)
  products.finish()
  shelves.finish()
  finish()
  return staff
}
