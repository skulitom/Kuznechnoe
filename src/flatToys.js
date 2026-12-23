// Toys and figures that stand on the shelves of the living room.
const { sin, cos, PI, max, sqrt } = Math

const ink = 0x1f1a1a, cream = 0xf3ead8, tan = 0xa8917a

// A stuffed ball. `at` turns its own [across, up, forward] into the room.
function ball({ sheet, print, glaze }, at, [u, v, w], [ru, rv, rw], color, { key, size, n = 12 } = {}) {
  const [map, uv] = key ? print(key) : [glaze]
  sheet(map, Array.from({ length: n + 1 }, (_, i) => Array.from({ length: 2 * n + 1 }, (_, j) => {
    const a = (i * PI) / n, b = (j * PI) / n
    return at(u + ru * sin(a) * sin(b), v + rv * cos(a), w - rw * sin(a) * cos(b))
  })), { uv, color, closed: true, size })
}

// A white plush lamb. It stands three quarters on, with its head turned to the
// room and tipped to one side, and smiles with a line of brown thread.
export function lamb(kit, x, y, d) {
  const { tube, lathe } = kit
  const wool = { key: 'wool', size: 0.06 }, white = 0xffffff
  const body = (f, s, h) => [x + 0.34 * f + 0.94 * s, y + h, d + 0.94 * f - 0.34 * s]
  // The back slopes a little towards the tail.
  const spine = Array.from({ length: 13 }, (_, i) => -1 + i / 6)
  tube(spine.map(t => body(-0.024 + 0.092 * t, 0, 0.124 + 0.008 * t)), spine.map(t => 0.064 * max(0, 1 - t * t) ** 0.42), white, { ...wool, segments: 22 })
  for (const f of [0.032, -0.072]) for (const s of [-1, 1]) {
    const to = body(f + 0.004, s * 0.043, 0.04)
    tube([body(f, s * 0.02, 0.112), body(f + 0.002, s * 0.036, 0.075), to], [0.012, 0.027, 0.025], cream, { segments: 14 })
    lathe(to[0], y, to[2], [[0.012, 0.056], [0.027, 0.05], [0.032, 0.036], [0.036, 0.016], [0.034, 0.003], [0, 0]], 0x8f7a66, { segments: 18 })
  }
  const yaw = -0.22, roll = -0.17, nod = 0.1
  const [hx, hy, hd] = body(0.092, 0.006, 0.207)
  const head = (u, v, w) => {
    const a = u * cos(roll) - v * sin(roll), b = u * sin(roll) + v * cos(roll)
    const up = b * cos(nod) - w * sin(nod), out = w * cos(nod) + b * sin(nod)
    return [hx + a * cos(yaw) + out * sin(yaw), hy + up, hd - a * sin(yaw) + out * cos(yaw)]
  }
  ball(kit, head, [0, 0, 0], [0.056, 0.063, 0.054], white, wool)
  ball(kit, head, [0, 0.052, 0.012], [0.036, 0.021, 0.034], white, wool)
  // A tan face: narrow between the eyes, with a broad soft muzzle below.
  const muzzle = { v: -0.021, w: 0.028, r: [0.045, 0.041, 0.04] }
  ball(kit, head, [0, 0.022, 0.028], [0.026, 0.034, 0.031], tan)
  ball(kit, head, [0, muzzle.v, muzzle.w], muzzle.r, tan)
  const thread = points => tube(points.map(([u, v]) => {
    const [a, b, c] = muzzle.r
    return head(u, v, muzzle.w + 0.0006 + c * sqrt(max(0, 1 - (u / a) ** 2 - ((v - muzzle.v) / b) ** 2)))
  }), 0.0013, 0x3a2a22, { segments: 6 })
  thread([[-0.013, -0.004], [-0.007, -0.0085], [0, -0.011], [0.007, -0.0085], [0.013, -0.004]])
  thread([[0, -0.011], [0, -0.019], [0, -0.027], [0, -0.036]])
  thread(Array.from({ length: 11 }, (_, i) => [0.0255 * (i / 5 - 1), -0.0225 - 0.0135 * (1 - (i / 5 - 1) ** 2)]))
  for (const s of [-1, 1]) {
    ball(kit, head, [s * 0.0135, 0.034, 0.0525], [0.0046, 0.0052, 0.004], ink, { n: 6 })
    ball(kit, head, [s * 0.0135 + 0.0014, 0.0358, 0.0562], [0.0012, 0.0012, 0.001], 0xffffff, { n: 4 })
    // One ear hangs, the other stands out. Both are lined with tan felt.
    const drop = s > 0 ? 1 : 0.12
    const ear = [[0.04, 0.034], [0.056, 0.032], [0.076, 0.024 - 0.006 * drop], [0.094, 0.018 - 0.022 * drop], [0.106, 0.014 - 0.038 * drop], [0.11, 0.012 - 0.046 * drop]]
    const wide = [0.009, 0.0145, 0.0175, 0.0155, 0.009, 0]
    tube(ear.map(([u, v]) => head(s * u, v, 0.004)), wide, white, { ...wool, flat: 0.3, segments: 14 })
    tube(ear.map(([u, v]) => head(s * u, v, 0.0078)), wide.map(r => r * 0.68), 0xc9b39a, { flat: 0.16, segments: 12 })
  }
}

// A glazed brown bear with its paws in the air and a small mirror on its belly.
export function bear(kit, x, y, d) {
  const { tube, lathe, box } = kit
  const at = (u, v, w) => [x + u, y + v, d + w], fur = 0x8c4c2a, gold = 0xd3a258
  lathe(x, y, d, [[0, 0.011], [0.036, 0.011], [0.039, 0.007], [0.039, 0]], 0xb97a48)
  for (const s of [-1, 1]) {
    tube([at(s * 0.013, 0.012, 0), at(s * 0.014, 0.034, 0.001), at(s * 0.012, 0.062, 0)], [0.012, 0.0125, 0.014], fur, { segments: 12 })
    ball(kit, at, [s * 0.015, 0.0165, 0.008], [0.0105, 0.007, 0.014], gold, { n: 7 })
    tube([at(s * 0.018, 0.103, 0), at(s * 0.032, 0.112, 0.003), at(s * 0.036, 0.13, 0.005), at(s * 0.031, 0.148, 0.006), at(s * 0.029, 0.152, 0.006)], [0.0095, 0.0095, 0.0085, 0.0075, 0], fur, { segments: 10 })
    ball(kit, at, [s * 0.0145, 0.1515, -0.002], [0.007, 0.007, 0.005], fur, { n: 7 })
  }
  ball(kit, at, [0, 0.081, 0], [0.026, 0.034, 0.021], fur)
  ball(kit, at, [0, 0.135, 0.001], [0.0205, 0.0195, 0.019], fur)
  ball(kit, at, [0, 0.129, 0.0165], [0.0105, 0.0085, 0.009], 0xb5773f, { n: 8 })
  ball(kit, at, [0, 0.1325, 0.0248], [0.0034, 0.0026, 0.002], ink, { n: 5 })
  for (const s of [-1, 1]) ball(kit, at, [s * 0.008, 0.1405, 0.0172], [0.0021, 0.0025, 0.002], ink, { n: 5 })
  box(x, y + 0.087, d + 0.0205, 0.021, 0.021, 0.004, gold)
  box(x, y + 0.087, d + 0.0228, 0.016, 0.016, 0.002, 0xdfe6ea)
}

// A nutcracker guardsman in white and red, with a staff.
export function nutcracker(kit, x, y, d) {
  const { tube, lathe, box, rod } = kit
  const at = (u, v, w) => [x + u, y + v, d + w]
  const red = 0xa92832, white = 0xf4f1ea, gold = 0xd8b060, skin = 0xeabf9d
  lathe(x, y, d, [[0, 0.016], [0.031, 0.016], [0.034, 0.012], [0.034, 0]], red)
  for (const s of [-1, 1]) {
    tube([at(s * 0.0115, 0.016, 0.002), at(s * 0.0115, 0.052, 0)], [0.0098, 0.0094], white, { segments: 12 })
    ball(kit, at, [s * 0.012, 0.021, 0.008], [0.0095, 0.006, 0.013], white, { n: 7 })
    tube([at(s * 0.0115, 0.05, 0), at(s * 0.0115, 0.084, 0)], [0.0105, 0.0125], red, { segments: 12 })
    tube([at(s * 0.024, 0.138, 0), at(s * 0.032, 0.115, 0.002), at(s * 0.031, 0.09, 0.008)], [0.0095, 0.0085, 0.0075], white, { segments: 10 })
    ball(kit, at, [s * 0.024, 0.142, 0], [0.012, 0.0055, 0.011], gold, { n: 7 })
    ball(kit, at, [s * 0.031, 0.084, 0.01], [0.0066, 0.0066, 0.0066], skin, { n: 6 })
  }
  lathe(x, y, d, [[0.012, 0.15], [0.023, 0.143], [0.0225, 0.118], [0.0195, 0.1], [0.027, 0.076], [0, 0.076]], white, { stretch: 0.8 })
  box(x, y + 0.121, d + 0.0172, 0.018, 0.034, 0.004, red)
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) ball(kit, at, [s * 0.0055, 0.112 + i * 0.01, 0.0196], [0.0017, 0.0017, 0.0014], gold, { n: 4 })
  box(x, y + 0.099, d + 0.001, 0.041, 0.0065, 0.0335, ink)
  ball(kit, at, [0, 0.166, 0], [0.0175, 0.019, 0.0165], skin)
  // White hair and beard round the open jaw.
  ball(kit, at, [0, 0.166, -0.005], [0.0205, 0.0185, 0.0155], white)
  ball(kit, at, [0, 0.151, 0.0135], [0.0095, 0.0115, 0.006], white, { n: 8 })
  for (const s of [-1, 1]) {
    tube([at(0, 0.1625, 0.0172), at(s * 0.006, 0.1635, 0.0166), at(s * 0.0115, 0.1605, 0.0135)], [0.0022, 0.0024, 0.0008], white, { segments: 6 })
    ball(kit, at, [s * 0.0058, 0.1725, 0.0152], [0.0021, 0.0026, 0.0016], ink, { n: 5 })
  }
  ball(kit, at, [0, 0.168, 0.0168], [0.0026, 0.0034, 0.003], 0xe0a283, { n: 5 })
  lathe(x, y, d, [[0, 0.209], [0.017, 0.207], [0.0225, 0.198], [0.0215, 0.182], [0.019, 0.179]], white)
  lathe(x, y, d, [[0.0216, 0.187], [0.0225, 0.1845], [0.0216, 0.18]], gold)
  for (const u of [-0.0105, 0, 0.0105]) ball(kit, at, [u, 0.209, 0.004], [0.0068, 0.0068, 0.0068], red, { n: 7 })
  rod(...at(0.036, 0.016, 0.012), 0, 0.118, 0, 0.0028, white)
  ball(kit, at, [0.036, 0.139, 0.012], [0.0068, 0.0085, 0.0068], gold, { n: 7 })
}

// A cloth animal in a fluffy dress sits on the edge of a shelf and dangles its
// striped stockings.
export function doll(kit, x, y, d) {
  const { tube, lathe, cylinder } = kit
  const at = (u, v, w) => [x + u, y + v, d + w], felt = 0xb3a48c, dress = 0xd9c6a6
  const striped = (points, r) => {
    for (let i = 1; i < points.length; i++) tube([points[i - 1], points[i]], r, i % 2 ? 0x26242a : 0xf0ede6, { segments: 9 })
  }
  for (const s of [-1, 1]) {
    striped(Array.from({ length: 11 }, (_, i) => at(s * 0.017, 0.004 - i * 0.0082, 0.03)), 0.0078)
    lathe(x + s * 0.017, y - 0.124, d + 0.032, [[0.0095, 0.046], [0.0115, 0.04], [0.0125, 0.012], [0.012, 0], [0, 0]], 0xcbb898, { segments: 12, stretch: 1.25 })
    tube([at(s * 0.02, 0.074, 0), at(s * 0.036, 0.068, 0.004), at(s * 0.052, 0.063, 0.008)], [0.012, 0.015, 0.0155], dress, { key: 'wool', size: 0.06, segments: 12 })
    ball(kit, at, [s * 0.057, 0.062, 0.009], [0.0075, 0.007, 0.007], felt, { n: 6 })
    // Ears stand out sideways and a striped plait hangs under each.
    tube([at(s * 0.018, 0.124, 0), at(s * 0.03, 0.128, 0.001), at(s * 0.041, 0.126, 0.002)], [0.006, 0.0075, 0], felt, { flat: 0.45, segments: 9 })
    striped(Array.from({ length: 8 }, (_, i) => at(s * (0.026 + 0.004 * sin(i * 0.45)), 0.117 - i * 0.0068, 0.004)), 0.0045)
    ball(kit, at, [s * 0.0085, 0.114, 0.0185], [0.002, 0.0024, 0.002], ink, { n: 5 })
  }
  lathe(x, y, d, [[0.013, 0.085], [0.021, 0.074], [0.03, 0.05], [0.043, 0.02], [0.045, 0.004], [0, 0.004]], dress, { key: 'wool', size: 0.07 })
  ball(kit, at, [0, 0.107, 0.001], [0.0235, 0.0245, 0.021], felt)
  ball(kit, at, [0, 0.099, 0.0165], [0.012, 0.0095, 0.0085], 0xc7b99f, { n: 8 })
  ball(kit, at, [0, 0.1035, 0.0246], [0.0033, 0.0025, 0.002], 0x4a3a34, { n: 5 })
  cylinder(x, y + 0.0815, d, 0.0145, 0.004, 0xf0ede6)
}

// Frames for things that face the window, the door, or either side wall.
const turned = {
  d: (x, y, d) => (u, v, w) => [x + u, y + v, d + w],
  '-d': (x, y, d) => (u, v, w) => [x - u, y + v, d - w],
  x: (x, y, d) => (u, v, w) => [x + w, y + v, d - u],
  '-x': (x, y, d) => (u, v, w) => [x - w, y + v, d + u],
}

// A round piece of cloth or a picture, cut from the middle of its print.
export function disc({ sheet, print }, key, at, r, { n = 10, color, size } = {}) {
  const [map, uv] = print(key)
  sheet(map, Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => {
    const u = (2 * j) / n - 1, v = 1 - (2 * i) / n
    return at(r * u * sqrt(1 - (v * v) / 2), r * v * sqrt(1 - (u * u) / 2))
  })), { uv, color, size })
}

// A fashion doll in a long satin gown and a yellow overskirt. She has brown
// hair to her knees and wears a pair of golden antlers.
export function princess(kit, x, y, d) {
  const { sheet, glaze, tube, lathe } = kit
  const at = turned['-d'](x, y, d), skin = 0xf2cdb2, hair = 0x3b2018, gold = 0xc99a3e
  const cloth = (rows, waves, color, deep) => sheet(glaze, rows.map(([h, r, f]) => Array.from({ length: 49 }, (_, i) => {
    const a = (i * PI) / 24, q = r * (1 + f * sin(waves * a + 0.7))
    return at(q * sin(a), h, -0.86 * q * cos(a))
  })), { color, closed: true, shade: (i, j) => 0.97 + deep * rows[i][2] * sin((waves * j * PI) / 24 + 0.7) })
  cloth([[0.2, 0.026, 0], [0.165, 0.024, 0.05], [0.125, 0.025, 0.08], [0.085, 0.034, 0.14], [0.045, 0.049, 0.18], [0.012, 0.063, 0.2], [0, 0.068, 0.22]], 7, 0xe6dabb, 1.1)
  cloth([[0.246, 0.021, 0], [0.236, 0.034, 0.04], [0.21, 0.046, 0.07], [0.182, 0.047, 0.09], [0.163, 0.043, 0.12]], 9, 0xe0c04a, 1.6)
  cloth([[0.168, 0.041, 0.05], [0.154, 0.044, 0.09]], 12, 0xe9dfb8, 1.2)
  lathe(x, y, d, [[0.0205, 0.281], [0.0235, 0.272], [0.0205, 0.258], [0.0195, 0.244]], 0xd9b55a, { stretch: 0.74 })
  lathe(x, y, d, [[0.0205, 0.25], [0.0218, 0.2465], [0.0205, 0.243]], 0xe9dcae, { stretch: 0.76 })
  // Shoulders, neck and thin arms that hang a little away from the skirt.
  lathe(x, y, d, [[0.0068, 0.318], [0.0072, 0.3], [0.018, 0.293], [0.0245, 0.285], [0.021, 0.272]], skin, { stretch: 0.62 })
  for (const s of [-1, 1]) {
    tube([at(s * 0.022, 0.288, 0), at(s * 0.029, 0.279, 0), at(s * 0.0375, 0.236, 0.002), at(s * 0.046, 0.2, 0.01)], [0.0045, 0.0062, 0.0048, 0.0036], skin, { segments: 8 })
    ball(kit, at, [s * 0.0475, 0.192, 0.012], [0.0036, 0.0085, 0.0048], skin, { n: 6 })
    tube([at(s * 0.0435, 0.209, 0.0075), at(s * 0.0448, 0.204, 0.009)], 0.005, gold, { segments: 8 })
  }
  ball(kit, at, [0, 0.334, 0.002], [0.0192, 0.0255, 0.0192], skin)
  ball(kit, at, [0, 0.3135, 0.008], [0.0095, 0.0075, 0.0095], skin, { n: 8 })
  // Painted face: almond eyes under heavy lashes, and small red lips.
  const face = (u, v) => at(u, 0.334 + v, 0.0026 + 0.0192 * sqrt(max(0, 1 - (u / 0.0192) ** 2 - (v / 0.0255) ** 2)))
  for (const s of [-1, 1]) {
    ball(kit, at, [s * 0.0076, 0.3312, 0.0184], [0.0046, 0.0036, 0.0019], 0xfffaf4, { n: 6 })
    ball(kit, at, [s * 0.0076, 0.3312, 0.0194], [0.0026, 0.0033, 0.0015], 0x5a3423, { n: 6 })
    ball(kit, at, [s * 0.0068, 0.3324, 0.0208], [0.0007, 0.0007, 0.0005], 0xffffff, { n: 4 })
    tube([face(s * 0.0036, -0.0002), face(s * 0.0062, 0.0013), face(s * 0.0094, 0.001), face(s * 0.0128, -0.0014)], [0.0004, 0.0009, 0.0011, 0.0003], 0x1d1312, { segments: 5 })
    tube([face(s * 0.0042, 0.0086), face(s * 0.0078, 0.0092), face(s * 0.0122, 0.0068)], [0.0005, 0.0008, 0.0002], 0x4a2a1f, { segments: 5 })
  }
  ball(kit, at, [0, 0.3262, 0.0212], [0.0014, 0.0024, 0.0016], 0xe9bfa2, { n: 5 })
  for (const s of [-1, 1]) ball(kit, at, [s * 0.0014, 0.3191, 0.0182], [0.0024, 0.0012, 0.0012], 0xd0586a, { n: 5 })
  // Hair parted in the middle. It covers the back and falls in front of one shoulder.
  ball(kit, at, [0, 0.3405, -0.0045], [0.0228, 0.0262, 0.0205], hair)
  for (const s of [-1, 1]) {
    tube([at(0, 0.3655, 0.0075), at(s * 0.0115, 0.3595, 0.0125), at(s * 0.0195, 0.345, 0.009), at(s * 0.0225, 0.325, 0.003), at(s * 0.026, 0.3, 0.001)], [0.003, 0.0052, 0.0058, 0.0062, 0.0074], hair, { segments: 8 })
    for (const [i, c] of [hair, 0x4a2a1e, 0x331b14].entries()) {
      const out = 0.012 + 0.0075 * i, low = s < 0 ? 0.165 + 0.012 * i : 0.2 + 0.014 * i
      tube(Array.from({ length: 8 }, (_, k) => {
        const t = k / 7
        return at(s * (out + 0.012 * t + 0.0028 * sin(7 * t + i * 2)), 0.33 + (low - 0.33) * t, -0.013 + 0.004 * i + 0.004 * sin(5 * t + i))
      }), [0.007, 0.0088, 0.0092, 0.009, 0.0084, 0.0074, 0.0052, 0], c, { segments: 8 })
    }
    // Antlers with one short tine, joined by a chain across the brow.
    tube([at(s * 0.0095, 0.357, 0.004), at(s * 0.018, 0.3685, 0.005), at(s * 0.03, 0.3735, 0.006), at(s * 0.0385, 0.386, 0.005), at(s * 0.041, 0.3935, 0.004)], [0.0032, 0.0034, 0.0031, 0.0026, 0], gold, { metal: true, segments: 8 })
    tube([at(s * 0.0275, 0.3725, 0.006), at(s * 0.0272, 0.3835, 0.008), at(s * 0.0255, 0.39, 0.009)], [0.0026, 0.0022, 0], gold, { metal: true, segments: 7 })
  }
  tube(Array.from({ length: 9 }, (_, i) => { const u = (i / 4 - 1) * 0.0145; return at(u, 0.3545 - 26 * u * u * 0.35, 0.0145 + 0.004 * (1 - (u / 0.0145) ** 2)) }), 0.0009, gold, { metal: true, segments: 6 })
}

// The white ring lamp beside her, on a round foot and a bent stalk.
export function ringLamp({ lathe, tube }, x, y, d) {
  const milk = 0xf2efe8
  lathe(x, y, d, [[0, 0.042], [0.02, 0.041], [0.048, 0.034], [0.069, 0.023], [0.076, 0.013], [0.072, 0.003], [0, 0]], milk, { segments: 30 })
  lathe(x, y, d, [[0.009, 0.056], [0.0115, 0.05], [0.013, 0.038]], milk, { segments: 14 })
  tube([[0, 0.045], [0.003, 0.09], [0.009, 0.135], [0.018, 0.178], [0.031, 0.212], [0.048, 0.23], [0.064, 0.228], [0.076, 0.219]].map(([u, v]) => [x + u, y + v, d]), 0.0064, milk, { segments: 10 })
  lathe(x + 0.118, y + 0.209, d, [[0.012, 0.0045], [0.019, 0.0088], [0.036, 0.0105], [0.052, 0.0075], [0.0605, 0], [0.057, -0.007], [0.05, -0.0085], [0.02, -0.0085], [0.013, -0.004], [0.012, 0.0045]], milk, { segments: 30 })
  lathe(x + 0.118, y + 0.2, d, [[0.021, 0], [0.049, 0]], 0xfffbe8, { segments: 26 })
}

// A head of branching coral on a white block, about a hand wide.
export function coral(kit, x, y, d) {
  const { tube, box } = kit, at = turned.x(x, y, d)
  box(x, y + 0.014, d, 0.085, 0.028, 0.125, 0xf1ebdf)
  let seed = 7
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const grow = ([u, v, w], angle, up, long, r, k) => {
    const go = t => [u + long * t * cos(up) * sin(angle), v + long * t * sin(up), w + 0.62 * long * t * cos(up) * cos(angle)]
    const end = go(1)
    tube([go(0), go(0.5), go(0.9), go(1.04), go(1.1)].map(p => at(...p)), [r, r * 0.9, r * 1.02, r * 0.72, 0], [0xe9dcbf, 0xe2d2b2, 0xf0e5cd][Math.floor(rand() * 3)], { segments: 7 })
    if (k) for (let i = 0; i < 3; i++) grow(end, angle + (i - 1) * 0.95 + 0.5 * (rand() - 0.5), max(0.12, up + 0.7 * (rand() - 0.42)), long * (0.6 + 0.2 * rand()), r * 0.84, k - 1)
  }
  for (let i = 0; i < 8; i++) grow([0, 0.026, 0], i * 0.785 + 0.3 * rand(), 0.42 + 0.3 * (i % 2) + 0.12 * rand(), 0.052 + 0.01 * rand(), 0.0088, 2)
  grow([0, 0.026, 0], 0, 1.5, 0.066, 0.0095, 2)
}

// A lacquered vase with a gilt band, a spray of leaves and white blossom.
export function flowerVase(kit, x, y, d) {
  const { tube, lathe } = kit, at = turned.x(x, y, d)
  lathe(x, y, d, [[0.012, 0.098], [0.0185, 0.1], [0.0195, 0.096], [0.0135, 0.084], [0.017, 0.074], [0.0295, 0.058]], 0x2a1c18, { segments: 22 })
  lathe(x, y, d, [[0.0295, 0.058], [0.0325, 0.046], [0.0305, 0.03]], 0xc27a2e, { segments: 22 })
  lathe(x, y, d, [[0.0305, 0.03], [0.022, 0.012], [0.017, 0.006], [0.021, 0], [0, 0]], 0x2a1c18, { segments: 22 })
  for (const v of [0.0585, 0.0305]) lathe(x, y, d, [[0.0296, v + 0.0022], [0.0314, v], [0.0296, v - 0.0022]], 0xe3bd6a, { segments: 22 })
  for (let i = 0; i < 13; i++) {
    const a = i * 2.4, out = 0.016 + 0.034 * sin(i * 1.7) ** 2, high = 0.128 + 0.045 * cos(i * 1.1) ** 2
    const tip = at(out * sin(a), high, 0.7 * out * cos(a))
    tube([at(0.004 * sin(a), 0.09, 0.004 * cos(a)), at(0.4 * out * sin(a), 0.6 * high + 0.036, 0.3 * out * cos(a)), tip], 0.0011, 0x4c6b3a, { segments: 5 })
    const near = (u, v, w) => [tip[0] + u, tip[1] + v, tip[2] + w]
    if (i % 3) for (const s of [-1, 1]) tube([near(0, -0.006, 0), near(0.006 * cos(a) * s, 0.002, 0.008 * s), near(0.01 * cos(a) * s, 0.001, 0.017 * s)], [0.0014, 0.0058, 0], [0x3f6b3a, 0x5b8a48][i % 2], { flat: 0.2, segments: 7 })
    else {
      for (let k = 0; k < 5; k++) ball(kit, near, [0.004, 0.0052 * cos(k * 1.257), 0.0052 * sin(k * 1.257)], [0.0024, 0.0036, 0.0036], 0xfbf7ee, { n: 5 })
      ball(kit, near, [0.0064, 0, 0], [0.0016, 0.0019, 0.0019], 0xe6bd4a, { n: 4 })
    }
  }
}

// What stands on the television cabinet: a gilt statuette, a painted plate on
// its rest, a wood grouse and a white puppy, with a loose white cable between.
export function cabinetTop(kit, x, y, d) {
  const { tube, lathe, box, sheet, glaze } = kit
  const gilt = 0xb98a3c
  {
    const z = d + 0.16, at = turned['-x'](x, y, z)
    lathe(x, y, z, [[0, 0.02], [0.019, 0.02], [0.021, 0.014], [0.025, 0.01], [0.025, 0], [0, 0]], 0x6d4a24)
    lathe(x, y, z, [[0.0065, 0.108], [0.0125, 0.102], [0.0145, 0.09], [0.0115, 0.072], [0.0135, 0.052], [0.0165, 0.03], [0.0175, 0.02]], gilt, { segments: 16 })
    for (let i = 0; i < 6; i++) tube([at(0.0118 * sin(i), 0.074, 0.0118 * cos(i)), at(0.0155 * sin(i), 0.045, 0.0155 * cos(i)), at(0.0182 * sin(i), 0.021, 0.0182 * cos(i))], 0.0014, 0xd9b05c, { segments: 5 })
    ball(kit, at, [0, 0.12, 0.001], [0.0078, 0.0098, 0.0082], gilt, { n: 9 })
    lathe(x, y, z, [[0, 0.142], [0.003, 0.138], [0.0088, 0.129], [0.0092, 0.125]], 0xd9b05c, { segments: 12 })
    for (const s of [-1, 1]) tube([at(s * 0.0125, 0.101, 0), at(s * 0.0185, 0.084, 0.004), at(s * 0.006, 0.079, 0.0145)], [0.0042, 0.0042, 0.003], 0xd9b05c, { segments: 8 })
  }
  {
    // The plate leans back on a small wooden rest.
    const z = d + 0.01, lean = 0.2, up = 0.088
    const on = out => (u, v) => turned['-x'](x, y, z)(u, up + v * cos(lean) + out * sin(lean), out * cos(lean) - v * sin(lean))
    const ring = (r, out) => Array.from({ length: 37 }, (_, i) => on(out)(-r * sin((i * PI) / 18), r * cos((i * PI) / 18)))
    sheet(glaze, [ring(0.056, 0), ring(0.062, 0.0035), ring(0.0745, 0.0085), ring(0.0765, 0.008)], { color: 0x3f86b4, closed: true })
    sheet(glaze, [ring(0.0735, 0.0092), ring(0.0768, 0.0092)], { color: 0xe0bd6a, closed: true })
    sheet(glaze, [ring(0.0765, 0.006), ring(0.045, -0.006), ring(0.0005, -0.006)], { color: 0xdfe8ec, closed: true })
    disc(kit, 'pines', (u, v) => on(0.001)(-u, v), 0.0575, { color: 0xb8dcf6 })
    for (const s of [-1, 1]) tube([on(0.016)(s * 0.034, -0.062), on(0.013)(s * 0.034, -0.078), on(-0.012)(s * 0.034, -0.082), on(-0.02)(s * 0.026, 0.01)], 0.0032, 0x4a2c1c, { segments: 7 })
    tube([on(-0.013)(-0.034, -0.082), on(-0.013)(0.034, -0.082)], 0.0032, 0x4a2c1c, { segments: 7 })
  }
  {
    // The grouse holds its tail up like a fan and has red brows.
    const z = d - 0.145, at = turned['-x'](x + 0.02, y, z), coal = 0x2a2730
    lathe(x + 0.02, y, z, [[0, 0.013], [0.032, 0.013], [0.036, 0.009], [0.036, 0], [0, 0]], 0x8a6238)
    for (const s of [-1, 1]) {
      tube([at(s * 0.011, 0.012, 0.006), at(s * 0.011, 0.034, 0.002)], [0.0028, 0.006], 0xcfc2ac, { segments: 7 })
      ball(kit, at, [s * 0.0225, 0.056, -0.005], [0.008, 0.017, 0.03], 0x54402f, { n: 9 })
      ball(kit, at, [s * 0.0255, 0.062, 0.011], [0.0045, 0.0055, 0.0065], 0xf2ede2, { n: 6 })
      ball(kit, at, [s * 0.0072, 0.1165, 0.0355], [0.0036, 0.0036, 0.0052], 0xc93228, { n: 6 })
      ball(kit, at, [s * 0.0092, 0.1105, 0.0372], [0.0016, 0.002, 0.002], 0x0d0b0c, { n: 5 })
    }
    ball(kit, at, [0, 0.053, 0], [0.0245, 0.0255, 0.036], coal)
    ball(kit, at, [0, 0.06, 0.017], [0.0195, 0.0225, 0.021], 0x2b3a4c)
    tube([at(0, 0.066, 0.018), at(0, 0.09, 0.028), at(0, 0.11, 0.032)], [0.017, 0.0128, 0.0102], coal, { segments: 12 })
    ball(kit, at, [0, 0.11, 0.034], [0.0108, 0.0105, 0.0134], coal, { n: 9 })
    tube([at(0, 0.109, 0.045), at(0, 0.1075, 0.052), at(0, 0.1035, 0.057)], [0.0046, 0.0034, 0], 0xd8cfb8, { segments: 7 })
    for (let i = 0; i < 9; i++) {
      const a = (i - 4) * 0.27
      tube([at(0.004 * sin(a), 0.058, -0.027), at(0.034 * sin(a), 0.058 + 0.034 * cos(a), -0.046), at(0.066 * sin(a), 0.058 + 0.062 * cos(a), -0.056)], [0.0012, 0.0024, 0.0022], i % 2 ? 0x1d1b22 : 0x3a343f, { flat: 5, segments: 8 })
    }
  }
  {
    const z = d - 0.265, at = turned['-x'](x - 0.012, y, z), white = 0xf4f0e6, brown = 0x7a4a2c
    ball(kit, at, [0, 0.036, -0.006], [0.0245, 0.036, 0.0265], white)
    ball(kit, at, [0, 0.053, 0.008], [0.0188, 0.025, 0.0175], white)
    for (const s of [-1, 1]) {
      ball(kit, at, [s * 0.019, 0.015, 0.004], [0.0125, 0.015, 0.0215], white, { n: 9 })
      tube([at(s * 0.0105, 0.05, 0.0155), at(s * 0.0115, 0.02, 0.0235), at(s * 0.0115, 0.006, 0.026)], [0.0088, 0.0072, 0.0068], white, { segments: 9 })
      ball(kit, at, [s * 0.0115, 0.0055, 0.0295], [0.0074, 0.0055, 0.0098], white, { n: 7 })
      ball(kit, at, [s * 0.02, 0.0925, 0.0045], [0.0058, 0.0165, 0.0105], brown, { n: 9 })
      ball(kit, at, [s * 0.008, 0.1005, 0.0252], [0.0022, 0.0027, 0.0018], ink, { n: 5 })
    }
    ball(kit, at, [0, 0.097, 0.009], [0.0205, 0.0195, 0.0195], white)
    ball(kit, at, [0.0085, 0.1045, 0.0098], [0.0125, 0.0125, 0.0165], brown, { n: 9 })
    ball(kit, at, [0, 0.0905, 0.0265], [0.0108, 0.0085, 0.0115], white, { n: 9 })
    ball(kit, at, [0, 0.0945, 0.0365], [0.0036, 0.0028, 0.0026], ink, { n: 6 })
    tube([at(0, 0.014, -0.028), at(0.012, 0.012, -0.042), at(0.022, 0.018, -0.045)], [0.0062, 0.0055, 0], white, { segments: 8 })
  }
  // The cable makes one loose loop in front of them.
  const loop = [[0.11, 0.004, -0.02], [0.03, 0.004, -0.09], [-0.055, 0.02, -0.12], [-0.095, 0.052, -0.07], [-0.088, 0.062, 0.0], [-0.07, 0.035, 0.055], [-0.085, 0.006, 0.07], [-0.11, 0.004, 0.02], [-0.118, 0.004, -0.06], [-0.1, 0.004, -0.15], [-0.075, 0.004, -0.2]]
  tube(smooth(loop).map(([u, v, w]) => [x + u, y + v, d + w]), 0.0026, 0xf5f2ea, { segments: 7 })
  box(x - 0.07, y + 0.004, d - 0.21, 0.02, 0.008, 0.012, 0xf5f2ea)
}

// Round off a line of points for cords and straps.
function smooth(points, n = 4) {
  const p = i => points[max(0, Math.min(points.length - 1, i))]
  return points.flatMap((_, i) => i === points.length - 1 ? [p(i)] : Array.from({ length: n }, (_, k) => {
    const t = k / n
    return p(i).map((b, q) => {
      const a = p(i - 1)[q], c = p(i + 1)[q], e = p(i + 2)[q]
      return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - e) * t * t + (3 * b - a - 3 * c + e) * t ** 3)
    })
  }))
}

// White porcelain lady in a skirt of ruffles, for the niche of the cabinet.
export function porcelain(kit, x, y, d) {
  const { tube, lathe } = kit, at = turned['-x'](x, y, d), white = 0xf3efe6
  lathe(x, y, d, [[0, 0.012], [0.05, 0.012], [0.054, 0.008], [0.054, 0], [0, 0]], white, { segments: 24 })
  for (const [h, r, k] of [[0.012, 0.05, 0.034], [0.044, 0.042, 0.028], [0.075, 0.034, 0.021]]) kit.sheet(kit.glaze, [[1, k], [0.62, 0.7 * r + 0.3 * k], [0.16, r], [0, r * 0.96]].map(([t, q]) => Array.from({ length: 41 }, (_, i) => {
    const a = (i * PI) / 20, s = q * (1 + 0.075 * (1 - t) * sin(10 * a))
    return at(s * sin(a), h + 0.038 * t + 0.003 * (1 - t) * sin(10 * a), -s * cos(a))
  })), { color: white, closed: true, shade: (i, j) => 0.96 + 0.07 * (i / 3) * sin((j * PI) / 2) })
  lathe(x, y, d, [[0.0075, 0.176], [0.0085, 0.168], [0.019, 0.161], [0.0205, 0.15], [0.0145, 0.127], [0.019, 0.108]], white, { segments: 18 })
  for (const s of [-1, 1]) {
    ball(kit, at, [s * 0.021, 0.156, 0], [0.0098, 0.0092, 0.0098], white, { n: 8 })
    tube([at(s * 0.023, 0.152, 0), at(s * 0.032, 0.134, 0.006), at(s * 0.012, 0.122, 0.024)], [0.0066, 0.0062, 0.0044], white, { segments: 8 })
  }
  // She carries a basket of roses, and has more of them on her wide hat.
  ball(kit, at, [0, 0.118, 0.027], [0.0165, 0.0095, 0.0115], 0xe9e2d2, { n: 9 })
  for (let i = 0; i < 6; i++) ball(kit, at, [0.0105 * sin(i * 1.05), 0.1265, 0.027 + 0.0065 * cos(i * 1.05)], [0.0048, 0.0044, 0.0048], white, { n: 6 })
  ball(kit, at, [0, 0.19, 0.001], [0.0132, 0.0162, 0.0138], white)
  for (const s of [-1, 1]) ball(kit, at, [s * 0.0128, 0.186, -0.002], [0.0055, 0.0105, 0.0085], 0xe9e4d8, { n: 7 })
  lathe(x, y, d, [[0, 0.222], [0.0115, 0.219], [0.0138, 0.206], [0.0285, 0.202], [0.0295, 0.2], [0.0128, 0.2]], white, { segments: 22 })
  for (let i = 0; i < 7; i++) ball(kit, at, [0.0148 * sin(i * 0.9), 0.2075, 0.0148 * cos(i * 0.9)], [0.0046, 0.0042, 0.0046], white, { n: 6 })
}

// Small things kept in front of the books, shelf by shelf from the top. The
// first of each row stands towards the window.
export function keepsakes(kit, d, [top, second, third, low]) {
  const { box, tube, lathe, print } = kit
  const oak = 0x5d3523
  // A picture in a card or a frame, leaning on the books behind it.
  const picture = (key, x, y, w, h, tint, frame) => {
    const back = 0.02, edge = frame ? 0.011 : 0.003
    const lie = (u, v, out) => [x - u, y + (v + h / 2) * 0.985 + 0.17 * out, d + 0.012 - (v + h / 2) * 0.17 + out]
    const [map, uv] = print(key)
    const flat = (map, k, out, options) => kit.sheet(map, [1, -1].map(v => [-1, 1].map(u => lie((u * w) / 2 - Math.sign(u) * k, (v * h) / 2 - Math.sign(v) * k, out))), options)
    flat(kit.glaze, 0, 0, { color: frame ?? 0xf3efe6 })
    flat(map, edge, 0.0012, { uv, color: tint })
    if (frame) for (const u of [-1, 1]) {
      tube([lie((u * (w - 0.008)) / 2, -h / 2, 0.002), lie((u * (w - 0.008)) / 2, h / 2, 0.002)], 0.0052, frame, { segments: 6 })
      tube([lie(-w / 2, (u * (h - 0.008)) / 2, 0.002), lie(w / 2, (u * (h - 0.008)) / 2, 0.002)], 0.0052, frame, { segments: 6 })
    }
    tube([lie(0, h * 0.3, -0.002), [x, y + 0.002, d - back]], 0.002, 0x6d5a48, { segments: 5 })
  }
  {
    // A lily in a clay cup.
    const x = 3.068, at = turned.d(x, top, d)
    lathe(x, top, d, [[0.017, 0.05], [0.0205, 0.05], [0.0195, 0.03], [0.0165, 0], [0, 0]], 0x8d7352)
    lathe(x, top, d, [[0, 0.045], [0.0185, 0.045]], 0x4c3a28)
    tube([at(0, 0.044, 0), at(0.004, 0.066, 0.002), at(0.003, 0.084, 0.006)], 0.0017, 0x5f7a45, { segments: 6 })
    for (const [u, w] of [[0.02, 0.004], [-0.018, 0.006]]) tube([at(0, 0.046, 0), at(u * 0.6, 0.066, w), at(u * 1.25, 0.068, w * 1.4)], [0.002, 0.0055, 0], 0x5f8a4c, { flat: 0.22, segments: 7 })
    for (let i = 0; i < 6; i++) {
      const a = i * 1.047
      tube([at(0.003, 0.084, 0.007), at(0.003 + 0.013 * sin(a), 0.087 + 0.011 * cos(a), 0.012), at(0.003 + 0.026 * sin(a), 0.086 + 0.022 * cos(a), 0.01)], [0.002, 0.0062, 0], 0xfaf6ec, { flat: 0.25, segments: 7 })
    }
    ball(kit, at, [0.003, 0.086, 0.013], [0.003, 0.003, 0.004], 0xe5b84a, { n: 5 })
  }
  picture('thistle', 3.0, top, 0.062, 0.095, 0xd6cdf6)
  picture('cathedral', 2.905, top, 0.086, 0.112, 0xb9ab98, oak)
  {
    // A glass bowl of blue sand and seashells.
    const x = 2.805, at = turned.d(x, top, d)
    lathe(x, top, d, [[0.0225, 0.052], [0.031, 0.037], [0.0315, 0.02], [0.022, 0.003], [0, 0.002]], 0xdcebee, { glass: true, segments: 22 })
    lathe(x, top, d, [[0, 0.0235], [0.027, 0.0225], [0.029, 0.016], [0.02, 0.004], [0, 0.003]], 0x4f9fc4, { segments: 20 })
    for (const [u, w, r, c] of [[-0.012, 0.006, 0.0092, 0xf2dcc0], [0.008, 0.012, 0.0078, 0xe8b99a], [0.011, -0.006, 0.009, 0xf6eee0], [-0.004, -0.011, 0.0078, 0xd9a988]]) ball(kit, at, [u, 0.028, w], [r, r * 0.72, r], c, { n: 7 })
  }
  box(2.735, top + 0.0095, d, 0.058, 0.019, 0.034, 0x5f93bd)
  box(2.735, top + 0.0205, d, 0.061, 0.004, 0.037, 0x83b1d4)
  picture('lane', 2.66, top, 0.074, 0.09, 0xf6ecf2)

  // A pile of thin volumes, a round box, a painted souvenir and a pill bottle.
  for (let i = 0; i < 10; i++) box(3.052 + 0.006 * sin(i * 2.3), second + 0.0095 + i * 0.019, d - 0.035, 0.135, 0.0175, 0.115 + 0.012 * cos(i * 1.7),
    [0xe6e0d2, 0x2f5a52, 0x9a7a52, 0x7d7566, 0xc9b58c, 0xe9e2d0, 0x8a4a34, 0xefe9dc, 0x6d5a4c, 0xd6c7a4][i], 0.035 * sin(i * 1.9))
  lathe(2.935, second, d, [[0, 0.041], [0.036, 0.041], [0.038, 0.037], [0.038, 0.027], [0.0362, 0.026], [0.0362, 0.002], [0, 0]], 0xa8967c, { segments: 26, stretch: 0.8 })
  {
    const x = 2.862, at = turned.d(x, second, d + 0.004)
    tube([at(-0.024, 0.033, 0), at(0.02, 0.031, 0)], 0.032, 0xe9d9a8, { flat: 0.1, segments: 16 })
    ball(kit, at, [0.017, 0.054, 0.002], [0.0165, 0.0125, 0.005], 0x3f9a7c, { n: 8 })
    ball(kit, at, [0.02, 0.066, 0.002], [0.0105, 0.0095, 0.005], 0x57b08c, { n: 8 })
    tube([at(0.016, 0.02, 0.004), at(0.018, 0.045, 0.004)], 0.0028, 0x7a4c2a, { segments: 6 })
    tube([at(-0.03, 0.012, 0.0036), at(-0.012, 0.0155, 0.0042), at(0.006, 0.0115, 0.0042), at(0.028, 0.0145, 0.0036)], 0.0035, 0x3b7fb8, { segments: 6 })
    ball(kit, at, [-0.017, 0.049, 0.003], [0.0062, 0.0062, 0.0036], 0xe2a53a, { n: 7 })
    for (const s of [-1, 1]) tube([at(s * 0.02, 0.008, 0), at(s * 0.022, 0.001, 0.006)], 0.004, 0xc79a5c, { segments: 6 })
  }
  lathe(2.778, second, d, [[0, 0.084], [0.0165, 0.084], [0.0178, 0.082], [0.0178, 0.0655], [0.0158, 0.064], [0.0205, 0.057], [0.021, 0.054], [0.021, 0.003], [0, 0]], 0xf4f2ec, { segments: 24 })
  lathe(2.778, second, d, [[0.02125, 0.049], [0.02125, 0.0435]], 0x23232a, { segments: 24 })
  lathe(2.778, second, d, [[0.02125, 0.034], [0.02125, 0.0305]], 0xd9b43a, { segments: 24 })

  {
    // A carved board leaning on the books, with a rosette in a diamond.
    const x = 3.075, lie = (u, v, out = 0.0085) => [x - u, third + 0.062 + v * 0.985 + out * 0.17, d + 0.004 - v * 0.17 + out]
    box(x, third + 0.062, d + 0.004, 0.066, 0.122, 0.014, 0x94602f, 0, 0, -0.17)
    for (const [w, h] of [[0.029, 0.057], [0.0255, 0.0535]]) for (const s of [-1, 1]) {
      tube([lie(-w, s * h), lie(w, s * h)], 0.0012, 0x5a3518, { segments: 5 })
      tube([lie(s * w, -h), lie(s * w, h)], 0.0012, 0x5a3518, { segments: 5 })
    }
    for (const [r, k] of [[0.018, 1.2], [0.0115, 1]]) tube(Array.from({ length: 21 }, (_, i) => lie(r * sin((i * PI) / 10), r * k * cos((i * PI) / 10))), 0.0016, 0x5f3a1c, { segments: 5 })
    for (let i = 0; i < 6; i++) tube([lie(0, 0), lie(0.0105 * sin(i * 1.047), 0.0105 * cos(i * 1.047))], [0.0034, 0.0012], 0x6d4420, { flat: 0.4, segments: 6 })
    for (const s of [-1, 1]) for (const q of [-1, 1]) tube([lie(q * 0.004, s * 0.027), lie(q * 0.015, s * 0.033), lie(q * 0.019, s * 0.043), lie(q * 0.01, s * 0.047), lie(q * 0.006, s * 0.04)], [0.0018, 0.002, 0.002, 0.0018, 0.001], 0x5f3a1c, { segments: 5 })
  }
  const casket = (x, w, h, l, wood, trim) => {
    box(x, third + 0.004 + h / 2, d, w, h, l, wood)
    box(x, third + 0.005 + h, d, w + 0.006, 0.004, l + 0.006, trim)
    kit.sheet(kit.glaze, Array.from({ length: 7 }, (_, i) => { const a = (i * PI) / 6; return [-1, 1].map(s => [x + (s * w) / 2, third + 0.007 + h + 0.3 * l * sin(a), d + (l / 2) * cos(a)]) }), { color: wood })
    for (const s of [-1, 1]) {
      kit.sheet(kit.glaze, [Array.from({ length: 7 }, (_, i) => { const a = (i * PI) / 6; return [x + (s * w) / 2, third + 0.007 + h + 0.3 * l * sin(a), d + (l / 2) * cos(a)] }), Array.from({ length: 7 }, () => [x + (s * w) / 2, third + 0.007 + h, d])], { color: wood })
      for (const q of [-1, 1]) ball(kit, turned.d(x, third, d), [(s * (w - 0.008)) / 2, 0.0035, (q * (l - 0.008)) / 2], [0.0045, 0.004, 0.0045], trim, { n: 5 })
    }
  }
  casket(2.985, 0.072, 0.024, 0.05, 0xa9682c, 0x7a451c)
  box(2.985, third + 0.0265, d + 0.0268, 0.01, 0.013, 0.003, 0xd9b45c)
  casket(2.892, 0.082, 0.03, 0.05, 0xdcc6a2, 0xb08c5c)
  for (let i = 0; i < 4; i++) {
    const at = turned.d(2.863 + i * 0.0193, third + 0.019, d + 0.0256)
    tube(Array.from({ length: 13 }, (_, k) => at(0.0075 * sin((k * PI) / 6), 0.0095 * cos((k * PI) / 6), 0)), 0.0011, 0x6f4a28, { segments: 5 })
    ball(kit, at, [0, 0, 0], [0.0028, 0.0042, 0.0011], 0x6f4a28, { n: 5 })
  }
  {
    // A rag doll sits under a wide straw hat.
    const x = 2.785, at = turned.d(x, third, d - 0.004), straw = 0xb98f5c
    lathe(x, third, d - 0.004, [[0.0095, 0.05], [0.0165, 0.04], [0.0255, 0.02], [0.0325, 0.005], [0, 0.004]], 0xa9cdd2, { segments: 20 })
    lathe(x, third, d - 0.004, [[0.0325, 0.009], [0.0345, 0.004], [0.032, 0.002]], 0xf3efe4, { segments: 20 })
    for (const s of [-1, 1]) {
      tube([at(s * 0.011, 0.049, 0), at(s * 0.024, 0.036, 0.008), at(s * 0.021, 0.021, 0.021)], [0.0062, 0.0068, 0.0042], 0xc2dde0, { segments: 8 })
      ball(kit, at, [s * 0.0205, 0.0185, 0.023], [0.0042, 0.0042, 0.0042], 0xefcaa8, { n: 5 })
      tube([at(s * 0.011, 0.01, 0.018), at(s * 0.014, 0.008, 0.042)], [0.0058, 0.0052], 0xf3efe4, { segments: 8 })
      ball(kit, at, [s * 0.0145, 0.0085, 0.046], [0.0066, 0.0066, 0.0088], 0x8a5a34, { n: 6 })
      tube([at(s * 0.014, 0.077, 0), at(s * 0.0205, 0.062, 0.006), at(s * 0.0205, 0.046, 0.012)], [0.005, 0.0062, 0], 0x7a4a26, { segments: 7 })
      ball(kit, at, [s * 0.0056, 0.0675, 0.0152], [0.0015, 0.0019, 0.0012], ink, { n: 4 })
      ball(kit, at, [s * 0.0088, 0.0618, 0.0132], [0.0027, 0.0022, 0.0016], 0xe59c88, { n: 5 })
    }
    ball(kit, at, [0, 0.065, 0.001], [0.0158, 0.0155, 0.0152], 0xf0cfae, { n: 10 })
    lathe(x, third, d - 0.004, [[0, 0.098], [0.0105, 0.097], [0.0155, 0.09], [0.0172, 0.079], [0.0295, 0.0745], [0.0385, 0.0695], [0.0372, 0.0685], [0.0165, 0.0755]], straw, { segments: 24 })
    lathe(x, third, d - 0.004, [[0.0168, 0.0855], [0.0184, 0.0815], [0.0186, 0.0785]], 0x8fb9c4, { segments: 24 })
  }
  lathe(2.69, third, d + 0.004, [[0.0195, 0.062], [0.0175, 0.02], [0.0165, 0.002], [0, 0.002]], 0xdcebee, { glass: true, segments: 18 })

  // A postcard of a lake, two wine glasses drying and a basket of shells.
  picture('pines', 2.905, low + 0.003, 0.125, 0.088, 0xc4e2ff)
  for (const [x, z] of [[2.93, 0.055], [2.845, 0.03]]) lathe(x, low + 0.004, d + z - 0.03, [[0, 0.175], [0.032, 0.174], [0.033, 0.171], [0.006, 0.164], [0.004, 0.15], [0.004, 0.1], [0.012, 0.088], [0.034, 0.066], [0.0415, 0.036], [0.037, 0]], 0xe4f0f2, { glass: true, segments: 22 })
  {
    const x = 2.72, at = turned.d(x, low + 0.003, d - 0.02)
    for (let i = 0; i < 5; i++) tube(Array.from({ length: 25 }, (_, k) => { const a = (k * PI) / 12, r = 0.04 + 0.0026 * i; return at(r * 1.25 * sin(a), 0.0045 + 0.0068 * i + 0.0009 * sin(12 * a + PI * i), 0.86 * r * cos(a)) }), 0.0038, i % 2 ? 0xb88a52 : 0xcda066, { segments: 6 })
    lathe(x, low, d - 0.02, [[0, 0.02], [0.047, 0.02]], 0x9a7040, { segments: 18 })
    for (const [u, w, c, k] of [[-0.022, 0.004, 0xf3e6d2, 1.15], [0.018, 0.012, 0xe6c3a2, 1], [0.012, -0.014, 0xf7f0e4, 1.1], [-0.006, -0.018, 0xd8b090, 0.9], [-0.003, 0.02, 0xefd8bf, 0.9]]) {
      // Each shell is a small cone of shrinking whorls.
      for (let i = 0; i < 4; i++) ball(kit, at, [u + 0.0075 * k * i, 0.034 + 0.002 * i, w - 0.003 * i], [0.0085 * k * 0.8 ** i, 0.0115 * k * 0.76 ** i, 0.0115 * k * 0.76 ** i], c, { n: 6 })
    }
  }
}

// A grey rucksack that hangs by its straps. `y` is the top of the bag.
export function rucksack(kit, x, y, d) {
  const { sheet, glaze, tube, box } = kit
  const at = turned.d(x, y, d), grey = 0x878d88, web = 0x5d625f, dark = 0x3b3f3e
  const round = (h, w, near, far, k = 0.72) => Array.from({ length: 33 }, (_, i) => {
    const a = (i * PI) / 16, s = sin(a), c = -cos(a)
    return at(w * Math.sign(s) * Math.abs(s) ** k, h, (c > 0 ? far : near) * Math.sign(c) * Math.abs(c) ** k)
  })
  const hull = [[0, 0.02, 0.01, 0.01], [-0.004, 0.055, 0.03, 0.026], [-0.02, 0.088, 0.036, 0.046], [-0.06, 0.115, 0.036, 0.066], [-0.13, 0.13, 0.036, 0.08], [-0.21, 0.138, 0.036, 0.09], [-0.3, 0.138, 0.036, 0.092], [-0.365, 0.13, 0.036, 0.086], [-0.395, 0.112, 0.03, 0.068], [-0.402, 0.08, 0.02, 0.04], [-0.402, 0.001, 0.001, 0.001]]
  // The cloth sags in shallow creases.
  sheet(glaze, hull.map(row => round(...row)), { color: grey, closed: true, shade: (i, j) => 0.97 + 0.05 * sin(j * 1.3 + i * 0.9) * sin(i * 1.7) })
  const front = v => { const i = max(1, hull.findIndex(([h]) => h <= v)), [a, , , p] = hull[i - 1], [b, , , q] = hull[i]; return p + ((q - p) * (v - a)) / (b - a) }
  const across = (v, w, out = 0.002) => Array.from({ length: 13 }, (_, i) => { const u = (i / 6 - 1) * w; return at(u, v - 0.012 * (1 - (u / w) ** 2), front(v) * (1 - Math.abs(u / 0.15) ** 3.4) + out) })
  // Lower pocket with its own zip, two bands of webbing and the main zip.
  const pocket = [[-0.2, 0.1, 0], [-0.206, 0.104, 0.012], [-0.25, 0.108, 0.021], [-0.32, 0.108, 0.022], [-0.36, 0.103, 0.014], [-0.375, 0.095, 0]]
  sheet(glaze, pocket.map(([v, w, out]) => Array.from({ length: 13 }, (_, i) => { const u = (i / 6 - 1) * w; return at(u, v, front(v) * (1 - Math.abs(u / 0.15) ** 3.4) + 0.001 + out * (1 - Math.abs(u / w) ** 6)) })), { color: 0x7b817d, shade: (i, j) => 0.98 + 0.03 * sin(j * 1.9 + i) })
  tube(across(-0.198, 0.098, 0.005), 0.0028, dark, { segments: 6 })
  for (const s of [-1, 1]) tube([-0.035, -0.08, -0.14, -0.196].map(v => at(s * 0.062, v, front(v) * 0.955 + 0.002)), 0.0125, web, { flat: 0.16, segments: 8 })
  tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * PI, k = 0.93; return at(0.136 * k * cos(a) * (1 - 0.1 * sin(a)), -0.17 + 0.15 * sin(a) ** 0.8, 0.045 - 0.012 * sin(a)) }), 0.003, dark, { segments: 6 })
  for (const u of [-0.052, 0.07]) box(...at(u, -0.212, front(-0.2) + 0.012), 0.005, 0.02, 0.004, 0xb9bdba)
  // A grab loop at the top, straps over the chair and loose ends below.
  tube(smooth([[-0.03, -0.006, 0], [-0.026, 0.026, 0.004], [0, 0.036, 0.004], [0.026, 0.026, 0.004], [0.03, -0.006, 0]]).map(p => at(...p)), 0.0055, web, { flat: 0.5, segments: 7 })
  for (const s of [-1, 1]) {
    tube(smooth([[s * 0.045, -0.02, -0.028], [s * 0.062, 0.05, -0.034], [s * 0.074, 0.098, -0.052], [s * 0.076, 0.108, -0.075], [s * 0.078, 0.085, -0.1], [s * 0.09, -0.06, -0.103], [s * 0.1, -0.21, -0.075], [s * 0.112, -0.32, -0.036]]).map(p => at(...p)), 0.018, 0x6d726e, { flat: 0.26, segments: 8 })
    box(...at(s * 0.1, -0.19, -0.081), 0.036, 0.024, 0.008, dark)
    tube(smooth([[s * 0.112, -0.33, -0.02], [s * 0.124, -0.41, -0.014], [s * 0.118, -0.5, -0.004], [s * 0.128, -0.565, 0.006]]).map(p => at(...p)), 0.0085, web, { flat: 0.18, segments: 7 })
  }
}

// An iron resting on its sole, with its braided cord wound beside it. The
// point looks along +d.
export function iron(kit, x, y, d) {
  const { sheet, glaze, tube, box } = kit, at = turned.d(x, y, d)
  const shape = (h, w, back, tip) => Array.from({ length: 29 }, (_, i) => {
    // Square at the heel and pointed at the toe.
    const a = (i * PI) / 14, s = sin(a), c = -cos(a)
    return at(w * Math.sign(s) * Math.abs(s) ** (c > 0 ? 1.25 : 0.5), h, c > 0 ? tip * c : -back * Math.abs(c) ** 0.6)
  })
  sheet(glaze, [shape(0.01, 0.054, 0.1, 0.13), shape(0.0, 0.055, 0.1, 0.132)], { color: 0xc3cbd0, closed: true })
  sheet(glaze, [shape(0.026, 0.05, 0.098, 0.12), shape(0.01, 0.0535, 0.1, 0.128)], { color: 0x7fb4c6, closed: true })
  sheet(glaze, [shape(0.074, 0.001, 0.001, 0.001), shape(0.073, 0.018, 0.07, 0.03), shape(0.062, 0.034, 0.09, 0.07), shape(0.044, 0.045, 0.096, 0.102), shape(0.026, 0.05, 0.098, 0.12)], { color: 0xe3dfd6, closed: true })
  tube(smooth([[0, 0.055, 0.055], [0, 0.088, 0.05], [0, 0.112, 0.022], [0, 0.116, -0.03], [0, 0.11, -0.072], [0, 0.08, -0.092], [0, 0.045, -0.092]]).map(p => at(...p)), 0.0128, 0xe3dfd6, { segments: 12 })
  tube([at(0, 0.127, 0.008), at(0, 0.1295, -0.03), at(0, 0.125, -0.062)], [0.006, 0.0075, 0.006], 0x7fb4c6, { segments: 8, flat: 1.2 })
  tube([at(0, 0.064, 0.046), at(0, 0.077, 0.04)], [0.0165, 0.014], 0x7fb4c6, { segments: 14 })
  // The cord leaves the heel, makes three turns and hangs over the edge.
  const cord = smooth([[0, 0.085, -0.1], [0.012, 0.115, -0.13], [0.03, 0.09, -0.165], [0.05, 0.012, -0.16], [0.02, 0.006, -0.125], [-0.03, 0.006, -0.135], [-0.045, 0.008, -0.18], [-0.01, 0.01, -0.21], [0.045, 0.012, -0.195], [0.052, 0.014, -0.15], [0.01, 0.015, -0.13], [-0.035, 0.015, -0.15], [-0.035, 0.016, -0.195], [0.02, 0.018, -0.215], [0.085, 0.018, -0.2], [0.136, 0.012, -0.185], [0.163, 0.002, -0.172], [0.168, -0.05, -0.165], [0.168, -0.1, -0.18], [0.168, -0.05, -0.2], [0.162, 0.003, -0.21], [0.12, 0.009, -0.222], [0.05, 0.008, -0.235]], 6).map(p => at(...p))
  tube(cord, 0.0042, 0xdcd7cc, { segments: 7 })
  // Dark threads run round it in a spiral.
  tube(cord.flatMap((p, i) => i === cord.length - 1 ? [p] : [0, 0.5].map(t => p.map((v, k) => v + (cord[i + 1][k] - v) * t)))
    .map(([a, b, c], i) => [a + 0.0032 * sin(i * 1.4), b + 0.0032 * cos(i * 1.4), c + 0.0016 * cos(i * 1.4)]), 0.0018, 0x6b6763, { segments: 4 })
  box(...at(0.036, 0.008, -0.24), 0.03, 0.014, 0.018, 0xdcd7cc)
}

// Things a cat has left on its tree: a felt mouse, feathers and a cork.
export function catToys(kit, x, y, d) {
  const { tube } = kit, at = turned['-x'](x, y, d)
  const quill = (u, w, a, c) => tube([[0, 0.004], [0.02, 0.006], [0.05, 0.009], [0.075, 0.008]].map(([t, h]) => at(u + t * cos(a), h, w + t * sin(a))), [0.001, 0.007, 0.0085, 0], c, { flat: 0.25, segments: 7 })
  for (const [u, w, a, c] of [[0.02, 0, 0.5, 0xc8302a], [0.015, 0.012, 0.15, 0xe0a53a], [0.02, 0.02, -0.25, 0xc8302a], [0.01, 0.026, -0.6, 0x4f8a4a]]) quill(u, w, a, c)
  ball(kit, at, [0.004, 0.011, 0.012], [0.012, 0.011, 0.012], 0xc8302a, { n: 8 })
  tube([at(-0.03, 0.013, 0.02), at(-0.055, 0.013, 0.025), at(-0.082, 0.013, 0.032)], [0.0115, 0.0135, 0.0105], 0xb88a5a, { segments: 10 })
}
export function feltMouse(kit, x, y, d) {
  const { tube } = kit, at = turned['-x'](x, y, d), grey = 0x77736f
  ball(kit, at, [0, 0.016, 0], [0.0165, 0.016, 0.028], grey, { n: 10 })
  ball(kit, at, [0, 0.0135, 0.022], [0.0098, 0.0095, 0.0145], grey, { n: 8 })
  ball(kit, at, [0, 0.013, 0.0368], [0.0024, 0.0024, 0.0024], 0xd88a86, { n: 5 })
  for (const s of [-1, 1]) {
    ball(kit, at, [s * 0.0112, 0.028, 0.0115], [0.0072, 0.008, 0.0026], 0xb99f98, { n: 7 })
    ball(kit, at, [s * 0.0062, 0.0185, 0.0305], [0.0015, 0.0015, 0.0015], ink, { n: 4 })
  }
  tube(smooth([[0, 0.008, -0.026], [0.012, 0.007, -0.045], [0.034, 0.01, -0.05], [0.045, 0.026, -0.038], [0.034, 0.036, -0.026]]).map(p => at(...p)), [...Array(12).fill(0.0022), 0.0018, 0.0014, 0.001, 0.0005, 0], grey, { segments: 6 })
}

// A small camera lying in a basket, lens towards the room.
export function camera(kit, x, y, d) {
  const { box, tube } = kit, at = turned['-d'](x, y, d), body = 0x25242a
  box(x, y + 0.036, d, 0.112, 0.066, 0.042, body)
  box(x, y + 0.075, d, 0.046, 0.018, 0.034, body)
  box(x + 0.043, y + 0.036, d - 0.006, 0.026, 0.062, 0.05, 0x34323a)
  tube([at(-0.006, 0.036, 0.018), at(-0.006, 0.036, 0.052), at(-0.006, 0.036, 0.0525), at(-0.006, 0.036, 0.047)], [0.0265, 0.0265, 0.0225, 0.02], 0x3a3940, { segments: 20 })
  ball(kit, at, [-0.006, 0.036, 0.042], [0.0195, 0.0195, 0.007], 0x4b5a78)
  ball(kit, at, [0.001, 0.043, 0.0478], [0.0045, 0.0045, 0.0014], 0xdfe8f4, { n: 5 })
  tube([at(0.04, 0.069, 0), at(0.04, 0.076, 0)], 0.0085, 0x9a9ca2, { segments: 12 })
  tube(smooth([[-0.056, 0.055, 0], [-0.085, 0.04, 0.02], [-0.082, 0.012, 0.05], [-0.03, 0.006, 0.066], [0.04, 0.01, 0.06], [0.076, 0.035, 0.03], [0.057, 0.055, 0]]).map(p => at(...p)), 0.0055, 0x1c1b20, { flat: 0.3, segments: 6 })
}

// A black television remote, turned by `angle` on the seat.
export function remote(kit, x, y, d, angle) {
  const { sheet, glaze } = kit, c = cos(angle), s = sin(angle)
  const at = (u, v, w) => [x + u * c + w * s, y + v, d - u * s + w * c]
  const rim = (v, k) => Array.from({ length: 25 }, (_, i) => {
    const a = (i * PI) / 12, p = sin(a), q = -cos(a)
    return at(0.024 * k * Math.sign(p) * Math.abs(p) ** 0.45, v, (0.085 - 0.024 * (1 - k)) * Math.sign(q) * Math.abs(q) ** 0.3)
  })
  sheet(glaze, [rim(0.0185, 0.01), rim(0.0185, 0.8), rim(0.0165, 0.96), rim(0.008, 1), rim(0, 0.9)], { color: 0x2c2b31, closed: true })
  ball(kit, at, [0.013, 0.0185, 0.072], [0.0036, 0.0018, 0.0036], 0xc9372f, { n: 6 })
  ball(kit, at, [0, 0.0183, -0.002], [0.0135, 0.0022, 0.0135], 0x55555e, { n: 9 })
  for (let i = 0; i < 4; i++) for (const u of [-0.0125, 0, 0.0125]) ball(kit, at, [u, 0.0183, 0.05 - 0.0105 * i], [0.0041, 0.0017, 0.0032], 0xb9bac2, { n: 5 })
  for (let i = 0; i < 3; i++) for (const u of [-0.0125, 0.0125]) ball(kit, at, [u, 0.0183, -0.03 - 0.0125 * i], [0.0046, 0.0017, 0.0036], [0x8b8c95, 0x8b8c95, 0x5f86b8][i], { n: 5 })
}

// Spectacles with thin dark rims, their case and a leather purse on the table.
export function tableThings(kit, x, y, d) {
  const { tube, sheet, glaze } = kit
  const turnedAt = (x, d, a) => (u, v, w) => [x + u * cos(a) + w * sin(a), y + v, d - u * sin(a) + w * cos(a)]
  const eye = turnedAt(x + 0.075, d - 0.13, 1.1), rim = 0x3b2c26
  for (const s of [-1, 1]) {
    // The lenses stand upright on the table, with the arms folded out behind.
    const loop = Array.from({ length: 25 }, (_, i) => { const a = (i * PI) / 12; return eye(s * (0.032 + 0.0245 * Math.sign(cos(a)) * Math.abs(cos(a)) ** 0.8), 0.0205 + 0.0185 * Math.sign(sin(a)) * Math.abs(sin(a)) ** 0.8, 0) })
    tube(loop, 0.0014, rim, { segments: 6 })
    tube(smooth([[s * 0.056, 0.027, 0], [s * 0.06, 0.028, -0.006], [s * 0.057, 0.026, -0.06], [s * 0.054, 0.019, -0.105], [s * 0.052, 0.004, -0.125]]).map(p => eye(...p)), 0.0015, rim, { segments: 6 })
  }
  tube(smooth([[-0.0085, 0.024, 0], [0, 0.029, 0.001], [0.0085, 0.024, 0]]).map(p => eye(...p)), 0.0013, rim, { segments: 6 })
  const slab = (at, w, l, h, color, k = 0.35) => {
    const ring = (v, q) => Array.from({ length: 29 }, (_, i) => {
      const a = (i * PI) / 14, s = sin(a), c = -cos(a)
      return at(w * q * Math.sign(s) * Math.abs(s) ** k, v, (l - w * (1 - q)) * Math.sign(c) * Math.abs(c) ** k)
    })
    sheet(glaze, [ring(h, 0.01), ring(h, 0.7), ring(h * 0.9, 0.92), ring(h * 0.5, 1), ring(0, 0.94)], { color, closed: true })
  }
  slab(turnedAt(x - 0.035, d + 0.03, 0.5), 0.034, 0.078, 0.034, 0x25232a, 0.55)
  const purse = turnedAt(x + 0.17, d + 0.2, 0.62)
  slab(purse, 0.052, 0.088, 0.021, 0x6b4a33)
  tube([-0.08, -0.04, 0, 0.04, 0.08].map(w => purse(0.0505, 0.0115, w)), 0.0022, 0xc9a45c, { segments: 6 })
  tube([[0.05, 0.0115, 0.08], [0.066, 0.006, 0.092], [0.07, 0.003, 0.11]].map(p => purse(...p)), [0.0022, 0.0045, 0.002], 0x4f3524, { segments: 6 })
}
