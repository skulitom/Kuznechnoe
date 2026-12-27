import * as T from 'three'
import { pastryPrices } from './classicRange.js'
import { reflections } from './sunGlass.js'
import { retailCourt } from './retailCourt.js'
import { paving } from './paving.js'
import {
  fairPaving,
  pavingHeight,
  shopFront,
  pavilions,
  thresholds,
  breadDoor,
  counters,
  parasol,
  tentPosts,
  porchPiers,
  entranceSteps,
  shopFloor,
} from './fairPlan.js'
import { boundInstances, edgeDetail, onTrim } from './spatialBatches.js'

// Share one sheet of lettering between the permanent shops, the tent
// valances and the small handwritten price tickets on the boxes.
function lettering({ scene, surface, Batch }) {
  const print = new Batch()
  let pen
  const heightPx = 3072
  const atlas = surface(1024, heightPx, (c) => {
    pen = c
  })
  let left = 0,
    top = 0,
    row = 0
  function sign(local, u, h, v, w, d, caption, bg, ink, font = 'bold 82px Arial', size = 1) {
    const width = size * 256,
      height = font === 'poster' ? 384 : size === 4 ? 156 : 96
    if (left + width > 1024) {
      top += row
      left = 0
      row = 0
    }
    row = Math.max(row, height)
    pen.fillStyle = bg
    pen.fillRect(left, top, width, height)
    pen.textBaseline = 'middle'
    pen.textAlign = 'center'
    if (top + height > heightPx) throw new Error('Market signs exceed atlas')
    pen.save()
    pen.translate(left, top)
    pen.fillStyle = ink
    if (font === 'poster') {
      const glaze = pen.createLinearGradient(0, 0, 0, height)
      glaze.addColorStop(0, '#3e241b')
      glaze.addColorStop(0.54, '#741e13')
      glaze.addColorStop(1, '#2e571c')
      pen.fillStyle = glaze
      pen.fillRect(0, 0, width, height)
      pen.fillStyle = '#ffe9b7'
      pen.font = 'bold 37px Georgia'
      pen.fillText(caption === 'ПИРОЖКИ' ? 'СВЕЖИЕ' : 'СВЕЖАЯ', 128, 36, 222)
      pen.fillText(caption, 128, 79, 221)
      pen.beginPath()
      pen.ellipse(128, 207, 114, 53, 0, 0, Math.PI * 2)
      pen.fill()
      for (let i = 0; i < 6; i++) {
        pen.save()
        pen.translate(66 + (i % 3) * 59, 159 + Math.floor(i / 3) * 48)
        pen.rotate(-0.37 + i * 0.103)
        const bun = pen.createRadialGradient(2, -11, 5, 0, 0, 39)
        bun.addColorStop(0, '#ffdd84')
        bun.addColorStop(0.61, '#d47a22')
        bun.addColorStop(1, '#632403')
        pen.fillStyle = bun
        pen.beginPath()
        pen.ellipse(0, 0, 44, 28, 0, 0, Math.PI * 2)
        pen.fill()
        pen.fillStyle = '#f1c174'
        for (let k = -1; k <= 1; k++) pen.fillRect(13 * k, -19, 4, 21)
        pen.restore()
      }
      pen.fillStyle = '#e7edbe'
      pen.fillText('ПРИЯТНОГО', 128, 298, 231)
      pen.fillText('АППЕТИТА!', 128, 339, 222)
    } else if (caption === 'МАГНИТ') {
      // Open corners on the white M monogram on the red fascia.
      pen.lineWidth = 16
      pen.strokeStyle = ink
      for (let i = 0; i < 2; i++) {
        pen.beginPath()
        pen.moveTo(37, 97)
        pen.lineTo(37, 62)
        pen.quadraticCurveTo(37, 29, 71, 29)
        pen.lineTo(159, 29)
        pen.stroke()
        pen.translate(195, 156)
        pen.rotate(Math.PI)
      }
      pen.font = '900 79px Arial'
      pen.fillText('М', 98, 84)
      pen.font = font
      pen.fillText(caption, 591, 83, 805)
    } else {
      pen.font = font
      pen.fillText(caption, width / 2, height * 0.54, width * 0.91)
    }
    pen.restore()
    const l = (left + 2) / 1024,
      r = (left + width - 2) / 1024,
      a = 1 - (top + height - 2) / heightPx,
      b = 1 - (top + 2) / heightPx
    print.face(
      [
        local(u - w / 2, h - d / 2, v),
        local(u + w / 2, h - d / 2, v),
        local(u + w / 2, h + d / 2, v),
        local(u - w / 2, h + d / 2, v),
      ],
      0xffffff,
      [l, a, r, a, r, b, l, b],
    )
    left += width
  }
  return { sign, finish: () => print.finish(scene, atlas, onTrim) }
}

// The grey pavilions have separate display windows, one shallow door
// recess, and corrugated cladding. The taller centre booth is panelled.
export function shopPavilions({ frame, tops, glass, rod }, sign) {
  for (const step of thresholds) {
    const { box } = frame(step.x, step.top, step.z, step.a)
    box(0, -0.267, 0, step.w, 0.434, step.d, 0x817b73)
    box(0, -0.025, 0, step.w + 0.012, 0.05, step.d + 0.023, 0xa9a49a)
  }
  for (const [i, P] of pavilions.entries()) {
    const { w, d, height: h, a } = P
    const [x, z] = P.point(0, d / 2)
    const { box: b, local: p } = frame(x, 14.565, z, a)
    const wood = i === 1,
      trim = wood ? 0x855c46 : 0x493c3c,
      frameCol = wood ? 0x5c3a31 : 0xd7d6d1,
      fill = wood ? 0x5e3d35 : 0xa5a5a6
    b(0, h / 2 - 0.265, -d / 2, w, h + 0.53, d, fill)
    b(0, 0.015, -d / 2, w + 0.04, 0.215, d + 0.03, 0x72716d)
    const lip = wood ? 0.32 : 0.067
    b(0, h, -d / 2, w + lip, 0.105, d + lip, 0x443a38)
    const corner = (u, v) => p((u * (w + lip)) / 2, h + 0.075, -d / 2 + (v * (d + lip)) / 2)
    tops.face([corner(-1, -1), corner(-1, 1), corner(1, 1), corner(1, -1)], 0x75736f)
    if (wood) {
      for (const y of [0.79, 2.6, 3.08]) b(0, y, 0.039, w, 0.041, 0.07, trim)
      b(0, h - 0.082, 0.037, w + 0.56, 0.073, 0.52, 0x3c302b)
      b(0, h - 0.139, 0.045, w + 0.39, 0.04, 0.415, 0x967359)
      for (const x of [-2.43, -1.98, -0.87, -0.546, 0.546, 0.87, 1.98, 2.43])
        b(x, 1.65, 0.019, 0.04, 3.05, 0.084, trim)
      b(0, 2.796, 0.046, 1.65, 0.395, 0.08, 0x63412f)
      for (const s of [-1, 1]) {
        b(s * 0.57, 2.691, 0.154, 0.224, 0.183, 0.27, 0x332c29)
        b(s * 0.57, 2.58, 0.196, 0.105, 0.115, 0.125, 0xe1d2a2)
      }
    } else {
      for (let j = 1; j < 39; j++) {
        b(w * (j / 39 - 0.5), 1.45, 0.006, 0.023, 2.75, 0.027, 0x929294)
        for (const s of [-1, 1]) b((s * w) / 2, 1.44, (-j * d) / 39, 0.028, 2.77, 0.019, 0x868789)
      }
      for (const s of [-1, 1]) b(s * (w / 2 - 0.2), 1.578, 0.047, 0.39, 2.89, 0.18, trim)
      b(0, 2.903, 0.053, w, 0.265, 0.208, trim)
      b(0, 2.469, 0.106, 1.085, 0.163, 0.233, trim)
    }
    function pane(u, y, w, h, open = false) {
      const off = 0.084
      const l = u - w / 2,
        r = u + w / 2
      b(u, y + h / 2, off - 0.047, w + 0.12, h + 0.12, 0.044, open ? 0x241f1b : 0x413735)
      if (!open)
        glass.face(
          [p(l, y, off), p(r, y, off), p(r, y + h, off), p(l, y + h, off)],
          0xacb4b8,
          reflections(0, 0, .75),
        )
      for (const j of [l, r]) b(j, y + h / 2, off + 0.018, 0.056, h + 0.087, 0.085, frameCol)
      for (const j of [y, y + h]) b(u, j, off + 0.018, w, 0.057, 0.085, frameCol)
    }
    function shutter(u, top, height, width, sill) {
      b(u, top, 0.124, width + 0.104, 0.156, 0.165, 0x463c36)
      for (const s of [-1, 1]) {
        const end = u + s * (width / 2 + 0.019)
        const run = top - 0.078 - sill
        b(end, sill + run / 2, 0.114, 0.046, run, 0.153, 0x584e4a)
        b(end + s * 0.02, top, 0.121, 0.041, 0.174, 0.191, 0x756a64)
      }
      for (let j = 0; j < height; j++)
        b(u, top - 0.093 - j * 0.052, 0.151, width, 0.048, 0.056, j % 3 === 2 ? 0x635958 : 0x706764)
      b(u, top - 0.067 - height * 0.052, 0.152, width, 0.048, 0.066, 0x383436)
    }
    const threshold = wood ? 0.33 : 0.122
    pane(0, threshold + 0.064, 0.876, 2.256 - threshold, i === 0)
    b(0, threshold + 0.022, 0.126, 0.918, 0.044, 0.19, 0x807a73)
    if (i) b(0, threshold + 0.418, 0.114, 0.82, 0.735, 0.055, wood ? 0x483936 : 0xb8baba)
    for (const s of [-1, 1]) {
      const u = s * (wood ? 1.42 : 1.078)
      pane(u, 0.826, 0.884, wood ? 1.57 : 1.39)
      b(u, 0.773, 0.143, 1.015, 0.064, 0.221, wood ? 0x77513e : 0xb9b6b0)
      if (wood) {
        for (let j = 0; j < 7; j++)
          b(u + (j - 3) * 0.115, 1.6, 0.098, 0.102, 1.49, 0.012, j % 2 ? 0xb5b198 : 0x938d7b)
        if (s === 1) b(u, 0.982, 0.112, 0.282, 0.258, 0.015, 0xcfcebc)
      } else {
        shutter(u, 2.308, i === 2 ? 12 : 1, 0.966, 0.805)
        if (i === 0)
          sign(p, u, 1.487, 0.132, 0.838, 1.253, s < 0 ? 'ПИРОЖКИ' : 'ВЫПЕЧКА', '#382923', '#ffefbd', 'poster')
        else
          for (let j = 0; j < 5; j++)
            b(
              u + (j - 2) * 0.157,
              1.016,
              0.111,
              0.129,
              0.34 + 0.09 * Math.cos(j * 4),
              0.031,
              [0x907673, 0x988987, 0x51403a, 0x526473, 0x667080][j],
            )
      }
    }
    if (wood) shutter(0, 2.406, 24, 1.012, threshold)
    else {
      b(0.28, 2.647, 0.095, 0.156, 0.105, 0.171, 0xd6d3c5)
      if (!i) {
        // Fit the whole leaf to the hinge from the walk plan, including the
        // pull. The recessed opening behind it has no second door.
        const [ex, ez] = breadDoor.point(0.42, 0)
        const door = frame(ex, 14.565, ez, breadDoor.a)
        const pane = door.local
        glass.face(
          [pane(-0.82, 0.97, 0), pane(-0.02, 0.97, 0), pane(-0.02, 2.24, 0), pane(-0.82, 2.24, 0)],
          0xc4c2b5,
          reflections(.1, .28, .48, .9),
        )
        for (const s of [-1, 1])
          rod(pane(-0.42, 2.24, 0.026), pane(-0.42 + s * 0.167, 1.72, 0.022), 0.005, 0x403533)
        door.box(-0.42, 1.66, 0.022, 0.43, 0.142, 0.02, 0x422c26)
        sign(pane, -0.42, 1.66, 0.037, 0.416, 0.127, 'ОТКРЫТО', '#782c20', '#f3dfae')
        for (const u of [-0.84, 0]) door.box(u, 1.198, 0, 0.066, 2.132, 0.065, frameCol)
        for (const y of [0.191, 0.951, 2.257]) door.box(-0.42, y, 0, 0.87, 0.067, 0.065, frameCol)
        door.box(-0.42, 0.57, 0, 0.813, 0.71, 0.055, 0xb7b7b1)
        for (const y of [0.368, 2.046]) b(0.439, y, 0.16, 0.048, 0.137, 0.086, 0x85847e)
        for (const y of [1.068, 1.408]) door.box(-0.792, y, 0.058, 0.103, 0.036, 0.084, 0x757573)
        door.box(-0.756, 1.238, 0.097, 0.043, 0.389, 0.054, 0xa7a8a4)
        b(-w / 2 - 0.017, 1.813, -d / 2, 0.029, 1.408, 3.362, 0x575254)
        const side = (u, y, v) => p(-v - w / 2, y, u - d / 2)
        for (const [j, title] of ['КУПИТЕ ЗДЕСЬ', 'ПРИОЗЕРСКИЙ', 'ХЛЕБ', 'ВКУСНЫЕ ПИРОЖКИ'].entries()) {
          sign(
            side,
            0,
            2.326 - j * 0.342,
            0.036,
            3.33,
            0.345,
            title,
            ['#495188', '#e7c044', '#b34637', '#487342'][j],
            j === 1 ? '#b42b26' : '#fff6ad',
            'bold 91px Arial',
            2,
          )
        }
      } else {
        for (const y of [1.003, 1.245]) b(-0.366, y, 0.149, 0.143, 0.035, 0.08, 0x424142)
        b(-0.308, 1.124, 0.189, 0.043, 0.297, 0.054, 0x55565b)
        b(0.084, 1.477, 0.09, 0.191, 0.313, 0.015, 0xdbdbd9)
        shutter(0, 2.387, 2, 1, threshold)
      }
    }
  }
}

function shopRow(ctx, sign) {
  const { frame, tops, glass, rod } = ctx
  const steel = 0x514942,
    white = 0xe7e6e1,
    red = 0xb52a29
  function shop(plan, y, high, colour) {
    const { x, z, a, w, d } = plan
    const { box, local } = frame(x, y, z, a)
    function shell(u, v, width, depth) {
      box(u, high / 2 - 0.48, v, width, high + 0.96, depth, colour)
      box(u, -0.41, v, width + 0.046, 1.06, depth + 0.046, 0x787978)
      box(u, high - 0.04, v, width + 0.17, 0.12, depth + 0.17, steel)
      const p = (i, j) => local(u + (i * width) / 2, high + 0.045, v + (j * depth) / 2)
      tops.face([p(-1, -1), p(-1, 1), p(1, 1), p(1, -1)], 0x787976)
    }
    shell(w / 2, -d / 2, w, d)
    function windowBay(u, width, sill, height, panes, door = false) {
      const l = u - width / 2,
        r = u + width / 2,
        h = sill + height
      box(u, sill + height / 2, 0.018, width + 0.13, height + 0.13, 0.046, 0x565656)
      glass.face(
        [local(l, sill, 0.064), local(r, sill, 0.064), local(r, h, 0.064), local(l, h, 0.064)],
        0xffffff,
        reflections(),
      )
      for (let i = 0; i <= panes; i++)
        box(l + (width * i) / panes, sill + height / 2, 0.09, 0.081, height, 0.094, white)
      for (const t of [sill, h]) box(u, t, 0.092, width + 0.085, 0.085, 0.109, white)
      if (height > 1.3) box(u, h - 0.74, 0.093, width, 0.07, 0.09, white)
      if (door) {
        for (const k of [-1, 1]) {
          box(u + k * 0.085, 1.18, 0.181, 0.029, 0.67, 0.048, steel)
          box(u + k * width * 0.3, 1.17, 0.078, 0.13, 0.13, 0.019, 0xf3ca3f)
        }
        box(u, 0.24, 0.086, width, 0.21, 0.07, white)
      } else box(u, sill - 0.074, 0.13, width + 0.24, 0.068, 0.28, 0x898989)
    }
    return { box, local, shell, windowBay }
  }

  // The two OSM outlines meet the street at different bearings.
  const { box, local, shell, windowBay } = shop(shopFront, shopFloor, 5.32, 0xcbd0d6)
  shell(30.64, -9.8, 9.35, 3.93)
  for (let i = 1; i < 28; i++) box(i * 1.375, 2.05, 0.003, 0.014, 3.8, 0.014, 0x8d9399)
  for (const h of [1.03, 2.01, 2.99, 3.99]) box(19.255, h, 0.009, 38.51, 0.014, 0.015, 0xa5acb0)
  box(19.255, 4.61, 0.073, 38.54, 1.26, 0.183, red)
  box(19.255, 3.965, 0.076, 38.6, 0.065, 0.19, 0x80352d)
  for (const u of [0, 38.51]) box(u, 4.61, -3.88, 0.16, 1.26, 7.9, red)
  sign(local, 12.05, 4.61, 0.174, 4.11, 0.78, 'МАГНИТ', '#b52a29', '#fffdf6', '900 124px Arial', 4)
  for (let j = 0; j < 32; j++) box(0.052 + j * 1.23, 4.61, 0.163, 0.012, 1.21, 0.012, 0x8c2925)
  for (const u of [8.2, 14.32, 20.26])
    for (let j = 0; j < 3; j++) {
      const t = u + 1.32 * (j - 1)
      if (u === 20.26 && j === 1) continue
      box(t, 1.285, 0.075, 1.16, 0.85, 0.014, 0x505c59)
      for (let k = 0; k < 9; k++)
        box(
          t + (k - 4) * 0.112,
          1.1 + 0.081 * Math.cos(k),
          0.087,
          0.084,
          0.257,
          0.014,
          [0xa88343, 0x7f3128, 0x88926a, 0x879c9e][(j + k) % 4],
        )
    }
  windowBay(2.45, 3.43, 0.12, 3.05, 4, true)
  windowBay(8.2, 4.03, 0.76, 2.67, 3)
  windowBay(14.32, 4.03, 0.76, 2.67, 3)
  windowBay(20.26, 4.12, 0.14, 3.29, 4, true)
  for (const u of [25.91, 31.72]) box(u, 1.31, 0.013, 0.022, 2.42, 0.026, 0xa8a6aa)
  for (const u of [26.46, 32.75]) windowBay(u, 4.42, 2.66, 0.81, 4)
  for (const [x, z] of porchPiers) frame(x, shopFloor, z, shopFront.a).box(0, 1.46, 0, 0.32, 4.23, 0.32, red)
  box(2.45, 3.4, 0.8, 4.99, 0.4, 1.68, white)
  box(2.45, 3.17, 0.81, 4.88, 0.068, 1.56, 0x888582)
  tops.roof.awning(local, 2.45, 3.61, 0.8, 4.99, 1.68)
  for (const { x, z, w, d, a, top } of entranceSteps) frame(x, top, z, a).box(0, -0.27, 0, w, 0.54, d, 0xa4a19b)
  sign(local, 3.513, 1.98, 0.17, 0.672, 0.394, 'ВХОД', '#ba2528', '#fff')
  for (const u of [5.12, 23.45, 37.62]) {
    rod(local(u, -0.25, 0.12), local(u, 5.23, 0.12), 0.061, 0xbebdb6)
    for (const h of [0.27, 1.9, 3.78]) box(u, h, 0.134, 0.16, 0.052, 0.16, 0x64666a)
  }
  shopPavilions(ctx, sign)
}

// Folding steel frames, piped fabric edges and a shallow sag in each panel.
function awning(stall, { local, box }, { rod, tops }, cloth, colour, trim) {
  const metal = 0xa6a5a0
  const pole = (a, b, r = 0.018, c = metal) => rod(local(...a), local(...b), r, c)
  const umbrella = stall === parasol
  const eave = umbrella ? 2.11 : 2.28
  for (const [u, v] of tentPosts(stall)) {
    pole([u, -0.095, v], [u, umbrella ? 2.62 : eave, v], umbrella ? 0.032 : 0.023)
    box(u, 0.079, v, 0.079, 0.181, 0.079, 0x514d43)
  }
  if (umbrella) {
    const point = (i, h = 2.13) =>
      local(1.62 * Math.cos((i * Math.PI) / 6), h, -0.64 + 1.62 * Math.sin((i * Math.PI) / 6))
    const cap = local(0, 2.65, -0.64)
    for (let i = 0; i < 12; i++) {
      const tint = i % 2 ? colour : trim
      const a = point(i),
        b = point(i + 1),
        m = point(i + 0.5, 2.07)
      for (const [l, r] of [
        [a, m],
        [m, b],
      ])
        tops.face([cap, l, r], tint, null, [0, 1, 2])
      rod(cap, a, 0.012, metal)
      cloth.face([a, m, point(i + 0.5, 1.96), point(i, 2.03)], tint)
      cloth.face([m, b, point(i + 1, 2.03), point(i + 0.5, 1.96)], tint)
    }
    pole([0, 2.63, -0.64], [0, 2.71, -0.64], 0.054, trim)
    return
  }
  const edge = stall.w / 2 + 0.16
  for (const s of [-1, 1]) {
    const v = -0.49 + s * 1.19
    pole([-edge, 2.24, v], [edge, 2.24, v])
    pole([s * (edge - 0.11), 2.21, -1.52], [s * (edge - 0.11), 2.21, 0.54])
    pole([s * edge, 2.28, -0.49], [s * edge, 2.9, -0.49])
    cloth.face(
      [local(s * edge, 2.28, -1.68), local(s * edge, 2.28, 0.7), local(s * edge, 2.9, -0.49)],
      colour,
      null,
      [0, 1, 2],
    )
    const bands = 11
    function at(i, y, t) {
      const u = edge * ((2 * i) / bands - 1)
      const sag = 0.042 * (1 - Math.abs(u / edge))
      return local(u, y - sag, t)
    }
    for (let i = 0; i < bands; i++) {
      const c = i % 2 ? trim : colour
      const peak = (j) => at(j, 2.9, -0.49),
        mid = (j) => at(j, 2.532, (v - 0.49) / 2),
        low = (j) => at(j, 2.28, v)
      tops.face([peak(i), peak(i + 1), mid(i + 1), mid(i)], c)
      tops.face([mid(i), mid(i + 1), low(i + 1), low(i)], c)
      for (let j = 0; j < 4; j++) {
        const cut = (k) => at(i + k / 4, 2.115 - 0.074 * Math.sin((k * Math.PI) / 4), v)
        cloth.face([low(i + j / 4), low(i + (j + 1) / 4), cut(j + 1), cut(j)], c)
      }
    }
  }
  // Low canvas windbreak behind the seller, open above the rail.
  pole([-edge + 0.1, 1.24, -1.52], [edge - 0.1, 1.24, -1.52], 0.022)
  for (let i = 0; i < 14; i++) {
    const side = (j, h) => local((edge - 0.12) * (j / 7 - 1), h, -1.53 + (j % 2) * 0.043)
    cloth.face([side(i, 0.14), side(i, 1.23), side(i + 1, 1.23), side(i + 1, 0.14)], colour)
  }
}

const goods = [
  [
    'ОВОЩИ',
    0x287664,
    0xfff3d0,
    [
      ['Огурцы', 85, 0x397633],
      ['Томаты', 120, 0xd74121],
      ['Перец', 150, 0xf3b522],
      ['Свёкла', 65, 0x8b3541],
    ],
  ],
  [
    'ФРУКТЫ',
    0xb93138,
    0xffebca,
    [
      ['Груши', 140, 0xbfc843],
      ['Яблоки', 90, 0xbf3420],
      ['Сливы', 130, 0x583b76],
      ['Апельсины', 125, 0xf18117],
    ],
  ],
  [
    'МЁД',
    0xe39a32,
    0xffedbb,
    [
      ['Липовый', 350, 0xe49429],
      ['Гречишный', 320, 0x9c4819],
      ['Цветочный', 280, 0xe7af40],
    ],
  ],
  [
    'ВЫПЕЧКА',
    0x335b87,
    0xa6bed3,
    [
      ['Батон', 42, 0xe59b50],
      ['Калач', 55, 0xc47932],
      ['Ржаной', 47, 0x8b4b22],
      ['Булочки', pastryPrices.bulochka, 0xdb853f],
    ],
  ],
]

export function streetMarket(ctx) {
  const { frame, H, Batch, scene, asphalt, rod } = ctx
  for (const section of fairPaving)
    paving(
      asphalt,
      section.map(([x, z]) => [x, z, x / 5, z / 5]),
      pavingHeight,
      new T.Color(0x99928d),
      H,
    )
  const { sign, finish } = lettering(ctx)
  shopRow(ctx, sign)
  retailCourt(ctx, sign)
  const cloth = new Batch()
  const rolls = []
  function breadRing(x, y, z, rx, ry, turn, tilt, tint) {
    const transform = new T.Matrix4().compose(
      new T.Vector3(x, y, z),
      new T.Quaternion().setFromEuler(new T.Euler(tilt, -turn, 0, 'YXZ')),
      new T.Vector3(rx, ry, ry),
    )
    rolls.push([transform, tint])
  }
  // Keep small produce in one locally culled instance batch.
  const stock = []
  const dummy = new T.Object3D()
  let state = 69
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [i, stall] of counters.entries()) {
    const [name, colour, trim, items] = goods[i]
    const base = H(stall.x, stall.z) + pavingHeight
    const f = frame(stall.x, base, stall.z, stall.a)
    const { box, local } = f
    awning(stall, f, ctx, cloth, colour, trim)
    const width = stall.w
    const table = 0.804
    for (const s of [-1, 1]) {
      for (const k of [-1, 1]) {
        const u = s * (width / 2 - 0.13),
          v = k * 0.34
        const dy = H(...stall.point(u, v)) - H(stall.x, stall.z)
        box(u, (table + dy) / 2, v, 0.064, table - dy + 0.02, 0.064, 0x66574b)
      }
      box(0, 0.34, s * 0.33, width - 0.19, 0.054, 0.052, 0x826348)
    }
    box(0, table - 0.05, 0, width, 0.092, 0.91, 0x906f50)
    box(0, table - 0.008, 0, width + 0.022, 0.02, 0.938, trim)
    // Separate panels for the hem so the cream trim never fights the fabric.
    for (let j = 0; j < 36; j++) {
      const p = (k, y) => local(width * (k / 36 - 0.5), y, 0.467 + 0.016 * (table - y) * Math.cos(k * 2.5))
      const bottom = (k) => p(k, 0.15 + 0.033 * Math.sin(k * 0.77))
      cloth.face([p(j, table), p(j + 1, table), p(j + 1, 0.295), p(j, 0.295)], colour)
      cloth.face([p(j, 0.266), p(j + 1, 0.266), bottom(j + 1), bottom(j)], colour)
      cloth.face([p(j, 0.266), p(j + 1, 0.266), p(j + 1, 0.295), p(j, 0.295)], trim)
    }
    const ink = new T.Color(colour).multiplyScalar(0.62).getStyle()
    if (stall !== parasol) {
      for (const k of [-0.61, 0.61]) rod(local(k, 2.07, 0.713), local(k, 2.27, 0.713), 0.009, 0x51412c)
      box(0, 2.115, 0.72, 1.62, 0.316, 0.045, 0x614431)
      sign(local, 0, 2.115, 0.747, 1.58, 0.282, name, '#fff1ce', ink, 'bold 78px Georgia', 2)
    } else sign(local, 0, 0.53, 0.5, 1.06, 0.335, 'МЁД', '#fff2c2', '#71300e', 'bold 80px Georgia')
    const piece = (u, y, v, rx, ry, rz, c, turn = 0) => {
      dummy.position.copy(local(u, y, v))
      dummy.rotation.set(random() * 0.17 - 0.085, -stall.a + turn, random() * 0.2 - 0.1, 'YXZ')
      dummy.scale.set(rx, ry, rz)
      dummy.updateMatrix()
      stock.push([dummy.matrix.clone(), new T.Color(c).multiplyScalar(0.69 + random() * 0.49)])
    }
    if (i === 0) {
      // Bulbs of garlic hung in braids under the vegetable stall.
      for (const x of [-1.07, -0.87, 1.12]) {
        const n = x < -1 ? 8 : 6
        rod(local(x, 2.26, 0.47), local(x, 1.86 - n * 0.045, 0.47), 0.009, 0xb39356)
        for (let k = 0; k < n; k++) {
          const y = 1.895 - k * 0.045,
            t = x + Math.cos(k * 2.36) * 0.039
          piece(t, y, 0.47 + Math.sin(k * 2.36) * 0.036, 0.045, 0.039, 0.047, 0xf7e6bb)
          rod(local(t, y + 0.012, 0.47), local(x, y + 0.064, 0.47), 0.012, 0xd1b777)
        }
      }
    }
    if (i === 1) {
      // Hanging pan and green dial inside the fruit counter.
      const x = -0.991,
        v = 0.29
      rod(local(x, 2.27, v), local(x, 1.88, v), 0.01, 0x585550)
      rod(local(x, 1.803, v - 0.05), local(x, 1.803, v + 0.034), 0.129, 0x41665c)
      rod(local(x, 1.803, v + 0.033), local(x, 1.803, v + 0.041), 0.11, 0xe2dece)
      for (let k = 0; k < 16; k++) {
        const tip = (r) => local(x + r * Math.cos(k * 0.3927), 1.803 + r * Math.sin(k * 0.3927), v + 0.044)
        rod(tip(0.077), tip(0.097), 0.0036, 0x232323)
      }
      rod(local(x, 1.803, v + 0.047), local(x - 0.045, 1.873, v + 0.047), 0.006, 0xd53920)
      for (const side of [-1, 1]) rod(local(x, 1.69, v), local(x + side * 0.17, 1.394, v), 0.004, 0x534a44)
      piece(x, 1.385, v, 0.188, 0.031, 0.16, 0x9d9da0)
    }
    if (i === 3) {
      for (const x of [-1.1, 1.1]) {
        rod(local(x, 2.215, 0.41), local(x, 1.42, 0.41), 0.009, 0xccac69)
        for (let k = 0; k < 7; k++) {
          const y = 1.925 - 0.072 * k
          breadRing(
            ...local(x, y, 0.41 + 0.034 * Math.cos(k)),
            0.054,
            0.048,
            stall.a,
            0.9 + 0.24 * Math.sin(k),
            0xc77726,
          )
        }
      }
    }
    const span = (width - 0.08) / items.length
    for (const [j, [label, price, c]] of items.entries()) {
      const u = span * (j - (items.length - 1) / 2)
      const jar = stall === parasol
      const wood = i === 0 ? 0x775336 : 0xb68755
      box(u, table + 0.042, 0, span - 0.036, 0.083, 0.778, 0x6d4a30)
      for (const s of [-1, 1]) {
        for (const t of [0.062, 0.138]) {
          box(u, table + t, s * 0.39, span - 0.036, 0.061, 0.022, wood)
          box(u + s * (span / 2 - 0.029), table + t, 0, 0.023, 0.058, 0.76, wood)
        }
        for (const v of [-0.361, 0.361])
          box(u + s * (span / 2 - 0.055), table + 0.101, v, 0.039, 0.196, 0.039, 0xc49762)
        for (const h of [0.058, 0.135])
          rod(
            local(u + s * (span / 2 - 0.056), table + h, 0.388),
            local(u + s * (span / 2 - 0.056), table + h, 0.404),
            0.006,
            0x51483a,
          )
      }
      // Fruit in loose pyramids, round loaves with flour cuts, and
      // rows of preserves with pale paper bands and fluted tin lids.
      if (jar) {
        for (let r = 0; r < 4; r++)
          for (let k = 0; k < 4; k++) {
            const x = u + (k - 1.5) * 0.146,
              v = 0.295 - r * 0.186
            const y = table + 0.085
            const cyl = (from, to, rad, tint) => rod(local(x, y + from, v), local(x, y + to, v), rad, tint)
            cyl(0, 0.174, 0.067, c)
            cyl(0.04, 0.104, 0.068, 0xf4db9f)
            cyl(0.174, 0.195, 0.055, c)
            cyl(0.196, 0.214, 0.063, 0x963824)
            if (r === 3 || r === 2) {
              cyl(0.214, 0.38, 0.067, c)
              cyl(0.25, 0.309, 0.069, 0xffe6a8)
              cyl(0.38, 0.415, 0.058, 0xb35e21)
            }
          }
      } else if (i === 3) {
        for (let r = 0; r < 4; r++)
          for (let k = -1; k <= 1; k++) {
            const x = u + k * 0.173,
              v = r * 0.181 - 0.28,
              y = table + 0.143 + 0.012 * random()
            if (j === 1) {
              breadRing(...local(x, y - 0.016, v), 0.055, 0.055, stall.a, 1.47, c)
            } else {
              piece(x, y, v, 0.088, 0.064, 0.094, c)
              for (const d of [-0.021, 0.024]) piece(x + d, y + 0.058, v, 0.008, 0.006, 0.043, 0xffc580, -0.45)
            }
          }
      } else {
        const long = i === 0 && j === 0
        const nx = long ? 7 : 5,
          nz = long ? 3 : 7
        for (let layer = 0; layer < 3; layer++)
          for (let r = 0; r < nz - layer; r++)
            for (let k = 0; k < nx - layer; k++) {
              const x = u + ((k - (nx - layer - 1) / 2) * (span - 0.093)) / nx + 0.017 * (random() - 0.5)
              const v = ((r - (nz - layer - 1) / 2) * 0.742) / nz + 0.02 * (random() - 0.5)
              const y = table + 0.128 + layer * (long ? 0.059 : 0.077) + random() * 0.025
              const rad = 0.046 + 0.012 * random()
              const pear = i === 1 && j === 0,
                pepper = i === 0 && j === 2
              const tint = new T.Color(c).offsetHSL(random() * 0.046 - 0.023, 0, random() * 0.11 - 0.055)
              piece(
                x,
                y,
                v,
                long ? 0.038 : rad,
                long ? 0.034 : pepper ? 0.061 : rad,
                long ? 0.119 : rad,
                tint,
                random() * 0.61 - 0.305,
              )
              if (pear) piece(x + 0.009, y + 0.037, v, 0.037, 0.045, 0.037, tint)
              if (layer === 2 && (pear || pepper))
                rod(
                  local(x, y + 0.052, v),
                  local(x + 0.019, y + (pear ? 0.098 : 0.078), v + 0.007),
                  0.006,
                  0x555324,
                )
              if (!long && layer === 2 && random() < 0.65)
                piece(x + 0.013, y + rad, v, 0.028, 0.007, 0.013, 0x647327, random() * 3)
            }
      }
      box(u, 0.931, 0.426, 0.337, 0.177, 0.017, 0x735838, -0.009)
      sign(local, u, 0.968, 0.439, 0.326, 0.085, label, '#fff1c3', '#302111', 'italic bold 70px Georgia')
      sign(
        local,
        u,
        0.888,
        0.439,
        0.326,
        0.08,
        price + ' ₽' + (i < 2 ? '/кг' : ''),
        '#fff1c3',
        '#941d17',
        'italic bold 71px Georgia',
      )
    }
  }
  cloth.finish(scene, null, {}, true)
  finish()
  const bread = new T.InstancedMesh(
    new T.TorusGeometry(1, 0.49, 8, 20),
    new T.MeshLambertMaterial(),
    rolls.length,
  )
  for (const [i, [matrix, colour]] of rolls.entries()) {
    bread.setMatrixAt(i, matrix)
    bread.setColorAt(i, new T.Color(colour))
  }
  bread.castShadow = bread.receiveShadow = true
  scene.add(bread)
  scene.add(marketFruit(stock))
}

export function marketFruit(stock) {
  // Darken the undersides where fruit touch and light cannot reach.
  const sphere = new T.SphereGeometry(1, 10, 7)
  const colours = []
  for (let i = 0; i < sphere.attributes.position.count; i++) {
    const y = sphere.attributes.position.getY(i)
    const shade = 0.32 + 0.74 * (y * 0.5 + 0.5)
    colours.push(shade, shade, shade)
  }
  sphere.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  const fruit = new T.InstancedMesh(
    sphere,
    new T.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: 0x373633 }),
    stock.length,
  )
  stock.forEach(([m, c], i) => {
    fruit.setMatrixAt(i, m)
    fruit.setColorAt(i, c)
  })
  fruit.castShadow = fruit.receiveShadow = true
  // From across town each piece spans only a couple of pixels. Join
  // two staggered pentagons to the original poles, keeping the shading
  // at each vertex and the full shape for paint and thrown objects.
  const outline = [], row = sphere.parameters.widthSegments + 1
  for (let i = 0; i < 10; i += 2) {
    const a = 2 * row + i, b = 2 * row + (i + 2) % 10
    const c = 5 * row + i + 1, d = 5 * row + (i + 3) % 10
    outline.push(0, a, b, b, a, c, b, c, d, c, 7 * row, d)
  }
  sphere.userData.full = sphere.index
  boundInstances(fruit)
  edgeDetail(fruit, new T.Uint16BufferAttribute(outline, 1), 65)
  return fruit
}
