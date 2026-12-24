import * as T from 'three'
import { bearing, railPoint, yardPanels, yardCars } from './stationPlan.js'
import { paving } from './paving.js'
import { entry, lot, shell, sill } from './grocerPlan.js'
import { grocer } from './grocer.js'
import { openBin } from './openBin.js'
import { roadPoles } from './stationRoadsPlan.js'

const tau = Math.PI * 2

// August 2013, both directions along Privokzalnaya. Shop locations and
// orientations follow the mapped outlines. Rear elevations are estimates.
export function forecourt({
  frame,
  scene,
  H,
  rod,
  cable,
  solid,
  tops,
  assets,
  apron,
  footway,
  plants,
  gravel,
  gravelProfile,
  roadLookup,
  Batch,
  surface,
}) {
  let seed = 178027907
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const grey = 0x83817b,
    white = 0xe4dfcd,
    metal = 0x575755,
    brown = 0x533e31
  const site = (u, w, level = null, rot = 0) => {
    const [x, z] = railPoint(u, w)
    return { ...frame(x, level ?? H(x, z), z, bearing + rot), rot }
  }
  const ground = (u, w) => H(...railPoint(u, w))
  const panels = new Batch()
  // Silicate brick, painted sheet and aged vertical lining. Use the
  // same physical repeat distances for long sides and gable ends.
  const skin = surface(1024, 1024, (g, W, h) => {
    g.fillStyle = '#aaa698'
    g.fillRect(0, 0, W, h / 2)
    for (let j = 0; j < 32; j++)
      for (let i = -1; i < 16; i++) {
        const x = i * 64 + (j % 2) * 32,
          y = j * 16
        g.fillStyle =
          'hsl(' + (36 + random() * 13) + ' ' + (4 + random() * 9) + '% ' + (83 + random() * 14) + '%)'
        g.fillRect(x, y, 62, 14)
        g.fillStyle = '#fffffc67'
        g.fillRect(x, y, 62, 1.8)
        g.fillStyle = '#382e1b39'
        g.fillRect(x, y + 13, 62, 1)
      }
    g.fillStyle = '#eeeae3'
    g.fillRect(0, 512, 1024, 512)
    for (let i = 0; i < 32; i++) {
      g.fillStyle = 'rgba(58,48,38,' + (0.013 + random() * 0.085) + ')'
      g.fillRect(i * 32, 512, 32, 512)
      g.fillStyle = '#fbfaf6'
      g.fillRect(i * 32, 512, 1.7, 512)
      g.fillStyle = '#4c454066'
      g.fillRect(i * 32 + 2, 512, 2, 512)
      g.fillStyle = '#765e4736'
      g.fillRect(i * 32 + 4, 512, 2, 512)
    }
    g.globalCompositeOperation = 'multiply'
    g.globalAlpha = 0.32
    g.drawImage(assets.concrete_wall_004.image, 0, 0, W, h)
  })
  // A building that people can enter has a doorway [left, right, top] in the
  // side facing -w, and four thin walls in place of one solid block.
  function facade(f, l, d, h, col, brick = false, doorway) {
    const { box, local } = f
    function walls(y, height, extra, tint) {
      const L = l + extra, D = d + extra, t = 0.17
      if (!doorway) return box(0, y, 0, L, height, D, tint)
      const [left, right] = doorway
      for (const s of [-1, 1]) box((s * (L - t)) / 2, y, 0, t, height, D, tint)
      box(0, y, (D - t) / 2, L - 2 * t, height, t, tint)
      for (const [a, b] of [[t - L / 2, left], [right, L / 2 - t]]) box((a + b) / 2, y, (t - D) / 2, b - a, height, t, tint)
    }
    walls(-0.415, 1.4, 0.094, 0x7c7366)
    walls(h / 2, h, -0.03, col)
    if (doorway) {
      const [left, right, top] = doorway
      box((left + right) / 2, (top + h) / 2, 0.1 - d / 2, right - left, h - top, 0.17, col)
    }
    for (const side of [-1, 1]) {
      function panel(len, point, gap) {
        const rows = brick ? 2.56 : 5
        const pieces = gap ? [[-len / 2, gap[0], 0], [...gap], [gap[1], len / 2, 0]] : [[-len / 2, len / 2, 0]]
        for (const [from, to, foot] of pieces) for (let y = 0.272; y < h; y += rows) {
          const top = Math.min(y + rows, h), bottom = Math.max(y, foot),
            v = brick ? 1 : 0.5
          if (bottom >= top) continue
          const a = v - 0.001,
            b = v - 0.001 - ((top - bottom) / rows) * 0.498
          const s = (from + len / 2) / 4.16, t = (to + len / 2) / 4.16
          panels.face(
            [point(from, top), point(to, top), point(to, bottom), point(from, bottom)],
            col,
            [s, a, t, a, t, b, s, b],
          )
        }
      }
      const gap = side < 0 && doorway && [-doorway[1], -doorway[0], doorway[2]]
      panel(l, (x, y) => local(x * side, y, (d / 2) * side), gap)
      panel(d, (x, y) => local((l / 2) * side, y, -x * side))
      box((side * l) / 2, h / 2, d / 2, 0.075, h, 0.075, white)
      box((side * l) / 2, h / 2, -d / 2, 0.075, h, 0.075, white)
    }
  }
  function roof(f, l, d, h, rise, col, gableColor = white) {
    const { box, local } = f
    const x = l / 2 + 0.39,
      z = d / 2 + 0.35
    for (const s of [-1, 1]) {
      solid.face(
        [
          local((s * l) / 2, h - 0.02, -d / 2),
          local((s * l) / 2, h + rise - 0.025, 0),
          local((s * l) / 2, h - 0.02, d / 2),
        ],
        gableColor,
        null,
        [0, 1, 2],
      )
      tops.face([local(-x, h + rise, 0), local(x, h + rise, 0), local(x, h, s * z), local(-x, h, s * z)], col)
      box(0, h - 0.039, z * s, l + 0.81, 0.142, 0.116, col)
      box(0, h - 0.143, (d / 2 + 0.062) * s, l + 0.31, 0.093, 0.146, metal)
      box(0, h - 0.021, z * s * 0.99, l + 0.75, 0.044, 0.74, metal)
      for (let i = -x; i <= x; i += 0.722) rod(local(i, h + rise + 0.004, 0), local(i, h, s * z), 0.024, col)
      for (const t of [-x, x]) rod(local(t, h + rise, 0), local(t, h, s * z), 0.072, col)
    }
    box(0, h + rise, 0, l + 0.89, 0.122, 0.191, col)
  }
  function glass(f, x, z, y, width, h, side = 1) {
    const { box } = f
    box(x, y, z, width + 0.158, h + 0.164, 0.099, 0x555449)
    box(x, y, z + 0.04 * side, width + 0.107, h + 0.111, 0.098, white)
    box(x, y, z + 0.082 * side, width - 0.05, h - 0.046, 0.051, 0x344144)
    box(x, y + 0.279 * h, z + 0.111 * side, width - 0.07, 0.31 * h, 0.016, 0x536266)
    box(x, y + 0.116 * h, z + 0.118 * side, width, 0.047, 0.063, white)
    box(x, y, z + 0.122 * side, 0.052, h, 0.055, white)
    box(x, y - h / 2 - 0.052, z + 0.14 * side, width + 0.24, 0.085, 0.23, 0xd2cfc5)
  }
  function entrance(f, x, z, y, color, hood, side = 1) {
    const { box, local } = f
    box(x, y + 1.09, z, 1.309, 2.248, 0.174, 0x322b27)
    box(x, y + 1.076, z + side * 0.063, 1.119, 2.112, 0.126, color)
    box(x - 0.44, y + 1.041, z + side * 0.179, 0.041, 0.26, 0.067, 0xa59776)
    box(x, y - 0.109, z + side * 0.42, 1.6, 0.235, 0.92, grey)
    for (const t of [-0.72, 0.72])
      rod(local(x + t, y + 1.86, z), local(x + t, y + 2.341, z + side * 0.942), 0.037, brown)
    for (let j = 0; j < 10; j++)
      box(x, y + 2.486 - j * 0.022, z + side * (0.061 + 0.117 * j), 1.976, 0.112, 0.138, hood)
    box(x, y + 2.212, z + side * 1.15, 2.011, 0.125, 0.107, hood)
  }
  function sign(f, x, y, z, width, height, bg, fg, lines, side = 1) {
    const texture = surface(768, 256, (g, w, h) => {
      g.fillStyle = bg
      g.fillRect(0, 0, w, h)
      g.font = 'bold ' + Math.floor(183 / lines.length) + 'px Arial'
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillStyle = fg
      g.strokeStyle = fg
      g.lineWidth = 4
      g.strokeRect(9, 9, w - 18, h - 18)
      lines.forEach((txt, i) => g.fillText(txt, w / 2, 21 + ((i + 0.52) * 215) / lines.length, 710))
    })
    const mesh = new T.Mesh(
      new T.PlaneGeometry(width, height),
      new T.MeshLambertMaterial({
        map: texture,
        emissiveMap: texture,
        emissive: 0xffffff,
        emissiveIntensity: 0.33,
      }),
    )
    mesh.position.copy(f.local(x, y, z))
    mesh.rotation.y = -(bearing + f.rot) + (side === 1 ? 0 : Math.PI)
    scene.add(mesh)
  }
  // Pale green railway office, white masonry extension and service doors.
  const office = site(-1.58, -34.826, 10.9, Math.PI / 2 - 0.024)
  facade(office, 19.81, 12.35, 3.47, 0xc9e4d3)
  roof(office, 19.81, 12.35, 3.47, 2.42, 0x909698, 0xa5c6ae)
  for (const x of [-7.29, -4.54, -1.81, 1.16, 4.14, 6.93]) {
    glass(office, x, -6.18, 1.91, 1.29, 1.59, -1)
    glass(office, x, 6.18, 1.91, 1.29, 1.59)
  }
  const officeEnd = site(-1.85, -44.7, 10.9, -0.024)
  entrance(officeEnd, -1.045, 0, 0.25, brown, 0x62635e, -1)
  officeEnd.box(-1.046, 0.078, -1.167, 1.836, 0.171, 0.61, grey)
  officeEnd.box(1.89, 2.245, -0.054, 0.42, 0.299, 0.068, 0x37537c)
  const bay = site(-6.04, -46.23, 10.97, -0.024)
  facade(bay, 4.01, 3.42, 3.03, 0xeaddca, true)
  bay.box(0, 3.015, 0, 4.44, 0.199, 3.773, 0x6a5950)
  glass(bay, -0.13, -1.738, 1.786, 1.055, 0.741, -1)
  // Privokzalnaya, 2025. The shop has a faded panel on the end that
  // faces arriving passengers. Retain the plank door from the older view.
  const shop = site(lot.u, lot.w, lot.level, lot.turn)
  const across = shell.width / 2 - entry.x, half = entry.width / 2 + 0.1
  facade(shop, shell.width, shell.depth, 2.99, 0x974142, false, [across - half, across + half, sill + entry.height + 0.09])
  const eave = (u, w, dy = 0) => shop.local(u, 3.261 + w * 0.091 + dy, w)
  tops.face([eave(-6.18, -3.15), eave(6.18, -3.15), eave(6.18, 2.84), eave(-6.18, 2.84)], 0x887972)
  for (const s of [-1, 1]) {
    const u = 5.935 * s
    solid.face([shop.local(u, 2.99, -2.573), shop.local(u, 2.99, 2.573), eave(u, 2.573), eave(u, -2.573)], 0x803635)
    rod(eave(s * 6.18, -3.15), eave(s * 6.18, 2.84), 0.055, 0xa79f93)
    shop.box(u, 1.68, 2.581, 0.095, 3.34, 0.088, 0x723736)
  }
  shop.box(0, 3.234, 2.54, 11.84, 0.49, 0.06, 0x803635)
  shop.box(0, 2.937, -3.139, 12.42, 0.117, 0.09, 0xab9c8f)
  shop.box(0, 2.868, -2.687, 12.24, 0.121, 0.171, brown)
  for (let i = 0; i < 18; i++) rod(eave(-5.95 + i * 0.7, -3.15), eave(-5.95 + i * 0.7, 2.84), 0.018, 0xa6998a)
  const shopEnd = site(-36.312, -54.87, 11.077, Math.PI / 2 - 0.032)
  shopEnd.box(-1.17, 1.17, 0.035, 1.12, 2.34, 0.092, 0x652c30)
  shopEnd.box(-1.17, 1.14, 0.089, 1.025, 2.268, 0.042, 0xa85554)
  for (const y of [0.36, 1.84]) shopEnd.box(-1.69, y, 0.119, 0.038, 0.17, 0.035, metal)
  shopEnd.box(-0.747, 1.08, 0.129, 0.094, 0.078, 0.069, metal)
  shopEnd.box(-0.42, 2.689, 0.094, 3.16, 0.598, 0.134, 0x7d5433)
  sign(shopEnd, -0.42, 2.689, 0.17, 3.11, 0.552, '#dbb970', '#7d3928', ['ПРОДУКТЫ'])
  // Low weathered return against the garage wall, with lapped metal sheets.
  for (let i = 0; i < 5; i++) {
    const w = 2.86 + i * 0.61
    shop.box(-5.747, 0.937, w, 0.071, 2.27, 0.606, i % 2 ? 0x673937 : 0x714341)
    shop.box(-5.789, 0.937, w + 0.29, 0.061, 2.28, 0.039, 0x523430)
  }
  shop.box(-5.74, 2.112, 4.067, 0.32, 0.09, 3.13, 0x948d82)
  const updateGrocer = grocer({ shop, scene, surface, Batch })
  shop.box(2.737, 0.035, -2.967, 1.81, 0.135, 0.712, 0x989085)
  shop.box(2.724, 2.68, -2.62, 0.17, 0.17, 0.1, metal)
  shop.lamp([2.724, 2.67, -2.8], [2.724, 2.7, -2.99], 0.4)
  openBin(shop.box, 3.838, -3.139, 0.5, 0.488, -0.04, 0.67, 0x635447, { rim: 0x27292b, edge: 0.11 })
  shop.box(6.219, 2.487, -1.461, 0.494, 0.668, 0.935, 0xe2e1d3)
  for (let j = 0; j < 9; j++) shop.box(6.47, 2.244 + j * 0.061, -1.461, 0.019, 0.023, 0.734, metal)
  const annex = site(-21.27, -55.24, 11.071, -0.032)
  facade(annex, 6.32, 4.75, 2.446, 0xeee9e1, true)
  for (let i = -12; i < 12; i++) {
    const p = (i, k) =>
      annex.local(k * 3.25, 2.41 + 0.52 * Math.cos((i * tau) / 48), 2.459 * Math.sin((i * tau) / 48))
    tops.face([p(i, -1), p(i, 1), p(i + 1, 1), p(i + 1, -1)], i % 7 === 0 ? 0x624336 : 0x785446)
    for (const t of [-1, 1])
      solid.face([p(i, t), p(i + 1, t), annex.local(t * 3.25, 2.39, 0)], 0x60402f, null, [0, 1, 2])
  }
  glass(annex, 0.52, -2.378, 1.824, 1.029, 0.51, -1)
  sign(
    site(-18.048, -55.19, 11.071, Math.PI / 2 - 0.032),
    0,
    2.049,
    -0.069,
    3.67,
    0.915,
    '#244b83',
    '#ffe871',
    ['ПИВО   СОКИ', 'ХЛЕБ   КОЛБАСА', 'ПЕЧЕНЬЕ   МОРОЖЕНОЕ'],
    -1,
  )
  const garage = site(-25.96, -47.51, 11.072, -0.022)
  facade(garage, 16.137, 7.543, 3.11, 0xe9e4da, true)
  roof(garage, 16.137, 7.543, 3.11, 1.921, 0x616260, 0x867154)
  const end = site(-17.89, -47.811, 11.072, -Math.PI / 2 - 0.022)
  glass(end, 0.18, 0.025, 2.01, 1.48, 0.641)
  for (const t of [-1, 1]) garage.box(-7.34, 3.86, t * 1.617, 0.477, 2.93, 0.487, brown)
  const kiosk = site(12.436, -75.772, 12.564, 0.162)
  facade(kiosk, 7.14, 4.769, 3.072, 0xb7b3a9)
  roof(kiosk, 7.14, 4.769, 3.072, 1.174, 0x7c2527, 0x71655e)
  entrance(kiosk, 1.94, 2.429, 0.21, 0x633829, 0x892623)
  kiosk.box(-1.285, 1.523, 2.45, 3.53, 1.612, 0.14, 0x473126)
  for (let j = 0; j < 22; j++) kiosk.box(-1.285, 0.796 + 0.068 * j, 2.533, 3.417, 0.065, 0.043, 0x6d4536)
  sign(kiosk, -1.28, 2.663, 2.553, 3.617, 0.591, '#216247', '#fffaec', ['МАГАЗИН'])
  for (const x of [-2.11, -0.39]) kiosk.box(x, 0.176, 3.767, 0.163, 0.595, 0.412, grey)
  kiosk.box(-1.24, 0.512, 3.767, 2.374, 0.117, 0.449, 0x886345)
  // The two-storey brick house has a long metal roof above its mapped setbacks.
  const flats = site(36.26, -106.62, 16.3, 0.092)
  roof(flats, 43.04, 14.47, 6.947, 2.079, 0x80817f, 0xc6baaa)
  for (const u of [-17.42, -9.23, -1.48, 7.25, 15.91]) {
    flats.box(u, 8.465, 0.673, 1.081, 2.079, 0.785, 0xb4a99a)
    flats.box(u, 9.54, 0.673, 1.212, 0.145, 0.904, metal)
  }
  // Unphotographed faces around the ticket office are provisional.
  const ticket = site(59.116, -18.224, 10.14, -0.005)
  facade(ticket, 11.928, 11.118, 3.57, 0xe3d9ba, true)
  roof(ticket, 11.928, 11.118, 3.57, 1.641, 0x676f72)
  entrance(ticket, -4.02, 5.603, 0.297, brown, 0x465463)
  for (const x of [-1.61, 0.991, 3.97]) glass(ticket, x, 5.589, 1.794, 1.41, 1.408)
  sign(ticket, -4.022, 2.373, 5.749, 1.762, 0.39, '#354e70', '#faf9f6', ['КАССЫ'])
  const rear = site(63.02, -25.14, 10.16)
  facade(rear, 4.194, 3.32, 3.11, 0xd5cbbb, true)
  rear.box(0, 3.11, 0, 4.56, 0.184, 3.93, metal)
  const lid = (hut, y, w, d) => tops.roof?.face([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => hut.local(i * w / 2, y, j * d / 2)))
  lid(rear, 3.202, 4.56, 3.93)
  const wc = site(50.23, -31.89, 10.7)
  facade(wc, 6.056, 3.371, 2.83, 0xcecbc2)
  wc.box(0, 2.859, 0, 6.46, 0.198, 3.89, 0x545a5b)
  lid(wc, 2.958, 6.46, 3.89)
  for (const x of [-1.45, 1.45]) entrance(wc, x, 1.72, 0.091, 0x565f67, 0x495763)
  // Low brick service building south of the ticket office. The winter
  // view shows the sloping fascia through the trees, with a dark opening.
  const store = site(81.78, -21.46, 10.12, -0.005)
  facade(store, 6, 8.36, 3.13, 0xbcb9a6, true)
  const lean = x => 3.44 + x * 0.08
  for (const x of [-3.06, 3.06]) {
    const h = lean(x) - 3.08
    store.box(x, 3.08 + h / 2, 0, 0.14, h, 9.14, 0x645e55)
  }
  for (const side of [-1, 1]) {
    const a = side * 4.58
    solid.face([store.local(-3.28, 3.07, a), store.local(3.28, 3.07, a),
      store.local(3.28, lean(3.28), a), store.local(-3.28, lean(-3.28), a)], 0x555655)
    rod(store.local(-3.39, lean(-3.39), a), store.local(3.39, lean(3.39), a), 0.069, metal)
    store.box(0, 1.28, side * 4.2, 2.78, 2.57, 0.093, 0x484b48)
    for (const j of [-1, 1]) {
      store.box(j * 0.67, 1.27, side * 4.267, 1.3, 2.46, 0.048, 0x50615b)
      store.box(j * 0.12, 1.11, side * 4.31, 0.047, 0.21, 0.052, metal)
    }
  }
  tops.face([[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j]) => store.local(3.35*i, lean(3.35*i), 4.58*j)), 0x787976)
  roundServiceHouse({ site, rod, panels, tops, solid })
  const facadeMesh = panels.finish(scene, skin, {}, true)
  facadeMesh.material.emissiveMap = skin
  facadeMesh.material.emissive.set(0x28251f)
  // The lamp over the shop door lights the wall around it.
  facadeMesh.material.userData.streetObjects = true
  landscape({ site, ground, H, rod, cable, solid, apron, footway, gravel, gravelProfile, plants, random, roadLookup })
  return updateGrocer
}

// Nine mapped corners define a nearly circular, flat-roofed building.
// The vent and blue-grey door are visible from above the road in 2021.
function roundServiceHouse({ site, rod, panels, tops, solid }) {
  const { local, box } = site(-53.08, -33.95, 10.12)
  const rim = (i, r, y) => local(r * Math.cos(i * tau / 36), y, r * Math.sin(i * tau / 36))
  for (let i = 0; i < 36; i++) {
    const a = i / 7.2, b = (i + 1) / 7.2
    const band = (r, low, high) => [rim(i, r, high), rim(i + 1, r, high), rim(i + 1, r, low), rim(i, r, low)]
    solid.face(band(3.24, -0.25, 0.45), 0x766f64)
    panels.face(band(3.19, 0.44, 2.97), 0xe5e4d4, [a, 0.999, b, 0.999, b, 0.506, a, 0.506])
    solid.face(band(3.34, 2.91, 3.09), 0x535557)
    tops.face([rim(i, 3.34, 3.09), rim(i + 1, 3.34, 3.09), local(0, 3.21, 0)], 0x828383, null, [0, 1, 2])
  }
  const door = site(-53.08, -33.95, 10.12, 1.05)
  door.box(0, 1.15, -3.12, 1.45, 2.34, 0.28, 0x4f5c58)
  door.box(0, 1.14, -3.275, 1.28, 2.16, 0.052, 0x627d80)
  door.box(0.47, 1.06, -3.342, 0.053, 0.228, 0.07, 0x403e37)
  for (let j = 0; j < 5; j++) door.box(0, 1.71 + j * 0.072, -3.31, 0.83, 0.041, 0.047, 0x374344)
  box(0, 3.77, 0, 0.79, 1.29, 0.79, 0x454c49)
  for (let j = 0; j < 6; j++) box(0, 4.02 + 0.092 * j, 0, 1.06, 0.048, 1.06, 0x6b7373)
  box(0, 4.59, 0, 1.26, 0.13, 1.26, 0x526665)
  rod(local(-0.76, 3.13, 0), local(-0.76, 4.75, 0), 0.059, 0x343531)
}

function landscape({ site, ground, H, rod, cable, solid, apron, footway, gravel, gravelProfile, plants, random, roadLookup }) {
  const repeat = 4.72
  const pave = (coords, material = apron, col = 0xd4cbbf, dy = 0.099) => {
    paving(
      material,
      coords.map(([u, w]) => [...railPoint(u, w), u / repeat, w / repeat]),
      dy,
      new T.Color(col),
      H,
    )
  }
  const rect = (a, b, c, d, ...style) =>
    pave(
      [
        [a, b],
        [a, d],
        [c, d],
        [c, b],
      ],
      ...style,
    )
  // The entrance opens into two paths, one past the end of the office
  // and one along the back of the station building.
  pave(
    [
      [4.85, -57.99],
      [4.86, -24.78],
      [12.84, -24.7],
      [11.87, -58.65],
    ],
    apron,
    0xc1b7a5,
    0.106,
  )
  pave(
    [
      [9, -47.19],
      [9, -42.09],
      [26, -28],
      [26, -32.57],
    ],
    footway,
    0xaca18f,
    0.09,
  )
  rect(4.86, -24.78, 10.45, -6.72)
  rect(-1.74, -11.7, 7.71, -2.33)
  rect(26.1, -7.02, 72.28, -2.58)
  rect(49.51, -12.91, 69.83, -7.02)
  rect(28.15, -28.04, 61.53, -25.78)
  // Follow the skewed shop wall, with a continuous hard shoulder to the
  // road. Opposite, the hedge opens around a gravel parking bay.
  // On this apron UVs hold the station coordinates. Pass their scale
  // to the gravel shader so the tyre tracks line up with the gate.
  const start = gravel.vertices.length / 3
  pave([[-60.2, -60.22], [-57.6, -46.7], [-54.38, -39.75], [-42, -39.75],
    [-36.24, -46], [-36.24, -60.22]], gravel, 0xa2988c, 0.105)
  gravelProfile.record(start, gravel.vertices.length / 3, 0, repeat)
  for (const [u, w, v, z, tint, gate] of yardPanels) {
    const length = Math.hypot(v - u, z - w)
    const fence = site(u, w, ground((u + v) / 2, (w + z) / 2), Math.atan2(z - w, v - u))
    const count = gate ? 1 : Math.ceil(length / 2)
    const span = length / count
    for (let i = 0; i <= count; i++) {
      const at = i * span
      if (!gate) fence.box(at, 0.99, 0, 0.132, 2.55, 0.136, 0x515354)
      if (i === count) break
      const mid = at + span / 2
      fence.box(mid, gate ? 1.16 : 0.99, 0, span - 0.021, gate ? 2.02 : 2.34, 0.07, tint)
      fence.box(mid, 2.175, 0, span, 0.049, 0.106, 0x555655)
      for (let j = 0.11; j < span; j += 0.215)
        fence.box(at + j, gate ? 1.16 : 0.99, 0, 0.047, gate ? 2.01 : 2.33, 0.11, tint)
      if (gate) {
        const inside = Math.sign(v - u)
        fence.box(mid, 0.23, 0, span - 0.02, 0.13, 0.13, 0x51342e)
        fence.box(span - 0.043, 1.16, 0, 0.08, 2.03, 0.128, 0x633632)
        fence.box(span - 0.17, 1.13, -inside * 0.07, 0.044, 0.29, 0.085, 0x575755)
        rod(fence.local(0.08, 0.3, inside * 0.064),
          fence.local(span - 0.08, 2.125, inside * 0.064), 0.038, 0x693c36)
      }
    }
  }
  rect(-36.24, -60.22, -18.09, -57.27, apron, 0xa39889)
  pave([[-32.7, -65.65], [-11.6, -65.65], [-14.5, -73.74], [-27.6, -74.2], [-32.3, -69.99]],
    gravel, 0xb6aa9a, 0.105)
  rect(-18.09, -60.14, -8.49, -35.4, footway, 0xb3a99a)
  rect(-17.2, -35.4, -8.65, -22.12, footway, 0xb2a291)
  pave(
    [
      [7.59, -75],
      [4.82, -63.89],
      [18.58, -64.42],
      [19.07, -73.62],
    ],
    apron,
    0xac9c84,
    0.093,
  )
  // A pair of rough granite blocks mark the start of the parking bay.
  for (const [u, w, r] of [[-33.55, -69.2, 0.86], [-32.78, -70.33, 0.56]]) {
    const { local } = site(u, w)
    const rim = (i, top) => {
      const angle = i * tau / 7
      const scale = r * (top ? 0.63 : 1.24) * (1 + 0.14 * Math.sin(i * 4))
      return local(Math.cos(angle) * scale, top ? r * (0.52 + 0.16 * Math.cos(angle)) : -0.19,
        Math.sin(angle) * scale * 0.82)
    }
    for (let i = 0; i < 7; i++) {
      const k = (i + 1) % 7
      solid.face([rim(i, false), rim(i, true), rim(k, true), rim(k, false)], 0x82786f)
      solid.face([rim(i, true), local(0, r * 0.67, 0), rim(k, true)], 0x988f82, null, [0, 1, 2])
    }
  }
  const shrub = (u, w, h) => {
    const [x, z] = railPoint(u, w)
    const foliage = [h, 4 + Math.floor(random() * 4), random(), random(), random()]
    // Break the hedge where the side lanes meet Privokzalnaya.
    if (u < -46 && ((u > -62 && w > -61) || roadLookup.blocked(x, z, null, h * 0.94))) return
    if (u > -34.7 && u < -10.2 && w < -63) return
    plants.shrubs.push(x, H(x, z), z, ...foliage)
  }
  const tree = (u, w, h, k, paint = false, hue, light) => {
    plants.trees.push([...railPoint(u, w), h, k, 0, undefined, undefined, hue, light])
    if (paint) {
      const f = site(u, w)
      rod(f.local(0, -0.14, 0), f.local(0, 1.278, 0), 0.152, 0xd1cdba)
      plants.posts.push(...f.local(0, 3.69, 0), .16)
      rod(f.local(0, 1.259, 0), f.local(0.073, 3.69, 0.114), 0.112, 0x544836)
    }
  }
  for (const [u, w, h, k, hue, light] of [
    [-60.1, -45.3, 9.82, 0], [-58.87, -42.6, 8.44, 2],
    [-47.8, -36.67, 8.41, 0],
    [-5.1, -53.34, 12, 1],
    [0.54, -49.12, 8.35, 3],
    [17.04, -50.92, 10, 0],
    [28.24, -54.83, 14, 1],
    [35.4, -56.26, 12.5, 0],
    [40.6, -54.17, 15, -3],
    [46.7, -53.6, 14.6, 2],
    [53.13, -55.29, 15, 2],
    [41.5, -41.2, 9.2, 0],
    // The old round willow behind the gable, across the diagonal path.
    [28.4, -37, 16.2, 2, .42, .9],
    [6.46, -16.18, 11, 3],
    [-9.3, -18.92, 15, 1],
    [4.9, -71.69, 11, 0],
    [32.79, -82.84, 9.32, -3],
    [47.98, -69.82, 14, -2],
    [-47.8, -67.21, 14, 1],
    [-60.1, -68, 12, 3],
    [-3.6, -82.13, 10, 2],
    [13.14, -95.91, 8.94, 0],
  ]) {
    tree(u, w, h, k, w < -60, hue, light)
  }
  for (const u of [-8.1, -2.1, 3.47, 7.99, 18.29, 20.57])
    tree(u, -66.78 + random() * 0.62, 5.66 + random() * 2, 2, true)
  for (let j = 0; j < 190; j++) {
    const u = -124 + random() * 125
    shrub(u, -66.86 - random() * 4.55, 1.08 + random() * 1.47)
  }
  for (let j = 0; j < 151; j++) {
    const u = -151 + random() * 99.9
    shrub(u, -56.79 + random() * 7.44, 1.35 + random() * 2.69)
  }
  for (const [a, b, c, d, n] of [
    [-7.56, -56.52, 3.51, -48.58, 33],
    [23, -58, 59, -50.7, 67],
    [28, -71, 80, -65.92, 48],
    [-6.12, -23, 2.91, -12.3, 22],
    [4.96, -21.2, 7.6, -13.5, 12],
    [21, -95, 48, -81, 26],
    [33, -24.42, 44, -11.86, 12],
  ]) {
    for (let i = 0; i < n; i++) shrub(a + random() * (c - a), b + random() * (d - b), 0.65 + random() * 1.73)
  }
  for (const [a, b, c, d, count] of [
    [-59, -72.6, 4, -66.2, 2800],
    [4, -66.6, 22, -64.92, 590],
    [-7.44, -57.85, 4.69, -48.43, 1630],
    [12.58, -58.12, 46, -47.71, 2975],
    [17, -44, 52, -34.1, 1890],
    [28, -88, 64, -65, 2240],
    [-100, -56, -50, -49, 1303],
  ]) {
    for (let j = 0; j < count; j++) {
      const u = a + (c - a) * random(), w = b + (d - b) * random()
      const h = 0.158 + random() ** 2 * 0.371
      if ((u > -33 && u < -11 && w < -63) || (u > -60 && u < -50 && w > -61)) continue
      const [x, z] = railPoint(u, w)
      plants.meadow.push(x, H(x, z) - 0.038, z, h)
    }
  }
  let prior
  for (const [u, w, lit] of roadPoles) {
    const { local, box, lamp } = site(u, w)
    rod(local(0, -0.17, 0), local(0, 8.31, 0), 0.14, 0xa5a49b)
    rod(local(0, -0.12, 0), local(0, 1.879, 0), 0.151, 0xe3dfd2)
    box(0, 2.156, 0, 0.29, 0.307, 0.288, 0x6a6b61)
    if (lit) lamp([0, 7.846, 0], [0, 8.707, 1.665], 0.94)
    if (prior) {
      for (const y of [7.18, 7.537, 7.894]) {
        let start = prior(0, y, 0),
          end = local(0, y, 0),
          p = start
        for (let j = 1; j <= 6; j++) {
          const q = start.clone().lerp(end, j / 6)
          q.y -= 0.62 * Math.sin((Math.PI * j) / 6)
          cable(p, q, 0x362f26)
          p = q
        }
      }
    }
    prior = local
  }
  const post = site(19.13, -71.638)
  post.box(0, 3.47, 0, 0.282, 7.41, 0.269, 0x74634e)
  post.box(0.12, 1.87, 0, 0.311, 1.136, 0.32, 0x3d628b)
  cable(post.local(0, 6.91, 0), site(18.61, -65.59).local(0, 7.52, 0))
  cable(post.local(0, 6.91, 0), site(4.35, -48.25).local(0, 6.394, 0))
  const gate = site(4.35, -48.25)
  rod(gate.local(0, -0.15, 0), gate.local(0, 6.93, 0), 0.122, 0x635342)
  cable(gate.local(0, 6.42, 0), gate.local(-5.44, 3.146, 3.651))
  for (const u of [4.65, 6.03, 12.04, 13.48]) {
    const { local, box } = site(u, -55.09, null, random() * 0.21)
    box(0, 0.307, 0, 1.357, 0.838, 0.946, 0x88827a)
    const p = [
      [-0.676, -0.475],
      [-0.676, 0.475],
      [0.676, 0.475],
      [0.676, -0.475],
    ].map(([x, z]) => local(x, 0.73 + random() * 0.211, z))
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      solid.face([p[i], p[j], local(0, 0.992, 0)], 0x999184, null, [0, 1, 2])
      solid.face([p[i], p[j], p[j].clone().setY(p[j].y - 0.325), p[i].clone().setY(p[i].y - 0.325)], 0x857e73)
    }
  }
  for (const u of [-17.91, -9.49]) {
    for (let w = -43; w < -22; w += 1.826) {
      const f = site(u, w)
      f.box(0, 0.82, 0, 0.13, 2.24, 1.826, random() > 0.47 ? 0x795341 : 0x695448)
      f.box(0, 0.937, -0.912, 0.164, 2.198, 0.083, 0x494139)
    }
  }
  // Tufts along the garage wall and on the splayed gravel margins.
  for (let i = 0; i < 430; i++) {
    const t = random(), v = random()
    const u = i < 250 ? -36.54 - t * 5.2 : -58.24 + 3.36 * t - v
    const w = i < 250 ? -48.95 + 6.1 * t + v * 1.74 : -46.68 + t * 7
    const [x, z] = railPoint(u, w)
    plants.meadow.push(x, H(x,z) + .025, z, .15 + .21 * random())
  }
  // Whitewashed brick below a dark plank gable and a rusty double door.
  const garageEnd = site(-34.05, -47.37, 11.072, Math.PI / 2 - 0.022)
  for (let i = -17; i <= 17; i++) {
    const h = 1.84 * (1 - Math.abs(i) / 18)
    garageEnd.box(i * 0.209, 3.11 + h / 2, 0.045, 0.206, h, 0.057, i % 3 ? 0x565451 : 0x484845)
  }
  garageEnd.box(0, 4.11, 0.082, 0.553, 0.318, 0.062, 0x99603f)
  const lockup = site(-36.1, -50.775, 10.88, Math.PI / 2 - 0.032)
  lockup.box(0, 0.94, -1.11, 3.08, 2.27, 2.17, 0x794a39)
  lockup.box(0, 2.118, -1.11, 3.25, 0.107, 2.51, 0x57514b)
  for (let i = 0; i < 13; i++)
    lockup.box(1.55, 0.95, -0.09 - i * 0.164, 0.038, 2.19, 0.06, i % 3 ? 0x674233 : 0x7f4e33)
  for (const s of [-1, 1]) {
    lockup.box(s * 0.7, 0.96, 0, 1.377, 2.07, 0.118, 0x72483b)
    for (const y of [0.32, 1.61]) lockup.box(s * 1.25, y, 0.088, 0.218, 0.095, 0.057, 0x45332a)
    for (let i = 0; i < 7; i++) {
      const h = 0.39 + 0.267 * Math.sin(i * 1.73 + s)
      lockup.box(s * (0.14 + i * 0.161), 1.43 - h * 0.5, 0.062, 0.136, h, 0.008, 0x606362)
    }
    lockup.box(s * 0.141, 1.01, 0.084, 0.048, 0.24, 0.074, 0x514a40)
  }
  for (const [u, w, color, angle] of yardCars) {
    const { local, box } = site(u, w, ground(u, w) + 0.085, angle)
    box(0, 0.491, 0, 4.181, 0.573, 1.733, color)
    box(-0.291, 0.85, 0, 2.851, 0.282, 1.679, color)
    box(-0.28, 1.116, 0, 2.541, 0.511, 1.53, 0x34444a)
    box(-0.264, 1.415, 0, 2.443, 0.115, 1.561, color)
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        rod(local(k * 1.294, 0.329, s * 0.692), local(k * 1.294, 0.329, s * 0.909), 0.329, 0x262626)
        rod(local(k * 1.294, 0.329, s * 0.911), local(k * 1.294, 0.329, s * 0.921), 0.214, 0x838588)
        box(k * 2.11, 0.596, s * 0.527, 0.046, 0.194, 0.441, k > 0 ? 0xe2dbc5 : 0xa33323)
        if (s > 0) box(k * 2.116, 0.343, 0, 0.074, 0.189, 1.741, 0x383839)
      }
      for (const k of [-1.508, -0.095, 0.967]) box(k, 1.139, 0.769 * s, 0.079, 0.518, 0.068, color)
      solid.face(
        [
          local(-1.514, 1.395, 0.766 * s),
          local(0.94, 1.396, 0.766 * s),
          local(1.469, 0.774, 0.84 * s),
          local(-1.819, 0.82, 0.842 * s),
        ],
        0x3b4b51,
      )
      rod(local(0.94, 1.393, s * 0.772), local(1.469, 0.774, 0.84 * s), 0.046, color)
      box(1.146, 0.981, s * 0.91, 0.136, 0.108, 0.199, color)
    }
    solid.face(
      [
        local(0.94, 1.396, -0.766),
        local(0.94, 1.396, 0.766),
        local(1.469, 0.774, 0.84),
        local(1.469, 0.774, -0.84),
      ],
      0x415155,
    )
    box(2.108, 0.568, 0, 0.065, 0.226, 0.67, 0x272829)
    box(2.156, 0.355, 0, 0.024, 0.118, 0.516, 0xdedcd6)
  }
}
