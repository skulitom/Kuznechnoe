import { panels, photoPlane } from './projection.js'

// Public DomoPhoto photographs (3dfxVoodoo3, CC BY-SA 4.0) with corresponding
// house numbers and credits in public/licenses.txt. Points use a 600x400 grid.
export const pionerEaves = new Map([
  [183583318, 9.42],
  [183583315, 7.35],
  [183583321, 8.29],
])
const iron = 0x403933,
  limestone = 0xd4cec2
export function pioneerHomes({ scene, assets, rod, solid, steps, Batch, surface }) {
  const art = new Map(),
    lime = new Batch(),
    bricks = new Batch()
  function project(number, local, pts, x, w, low, high, z = 0.024, glass = null) {
    if (!art.has(number)) art.set(number, panels(scene, assets['pioner' + number]))
    const sample = photoPlane(...pts)
    art.get(number).add(
      (u, v) => local(x + w * u, high - (high - low) * v, z),
      (s, t) => sample(s, t).map((a) => a * 2.5),
      Math.max(4, Math.ceil(w * 1.6)),
      12,
      glass,
    )
  }
  function draw({ id, sides, side, box, local, image, base, at, terrace, shadow, eaves, numberTile }) {
    const {length: L, angle, doors} = side
    const end = angle > 1.9 && angle < 1.99
    if (id === 170846912 && end && L > 10) {
      project(
        3,
        local,
        [
          [64, 84],
          [214, 5],
          [216, 337],
          [62, 337],
        ],
        0,
        L,
        0.04,
        eaves - 0.09,
      )
      box(L - 0.86, 1.78, 0.13, 0.64, 0.81, 0.27, 0x827f76)
      return true
    }
    if (!pionerEaves.has(id)) return false
    const ten = id === 183583318,
      twelve = id === 183583315
    const short = L < 15,
      front = doors.length > 0,
      upper = ten ? 7.89 : eaves
    const bar = (a, b, r = 0.019, tint = iron) => rod(local(...a), local(...b), r, tint)
    const skin = (points, u, w, h0 = 0.67, h1 = upper - 0.12, z = 0.022) =>
      project(ten ? 10 : twelve ? 12 : 14, local, points, u, w, h0, h1, z)
    const plaster = ten ? 0xddd9cd : twelve ? 0xe2dcd0 : 0xd7c5ad
    function render(l, h, d, tint) {
      lime.face([local(0, l, d), local(L, l, d), local(L, h, d), local(0, h, d)], tint, [
        0,
        l / 5,
        L / 6,
        l / 5,
        L / 6,
        h / 5,
        0,
        h / 5,
      ])
    }
    render(-1.19, 0.889, 0.042, ten ? 0x817264 : 0x746b5e)
    render(0.865, upper - 0.26, 0.019, plaster)
    for (const [h, d] of [
      [0.045, 0.381],
      [0.19, 0.253],
      [0.28, 0.176],
    ])
      box(L / 2, upper - h, d / 2, L + 0.11, 0.12, d, plaster)
    if (ten) {
      // No. 10 has a band of silicate brick above the original cornice.
      // Mitre the skirt into both returns of the recessed middle section.
      const i = sides.indexOf(side)
      const turn = (k) => Math.tan((angle - sides[(i + k + sides.length) % sides.length].angle) / 2)
      const left = turn(-1), right = turn(1)
      const edge = (t, d, h) => local(left * d * (1 - t) + (L + right * d) * t, upper + h, d)
      const strip = (d, h, z, y, colour) =>
        solid.face([edge(0, d, h), edge(1, d, h), edge(1, z, y), edge(0, z, y)], colour)
      strip(0, -.03, .91, -.03, 0x5c5146)
      strip(.91, -.03, .91, .046, 0x746f65)
      strip(.91, .046, .036, .37, 0xa9a69b)
      rod(edge(0, .93, .052), edge(0, .034, .38), .047, 0x955e46)
      const repeat = L / 2.08
      bricks.face([edge(0, .036, .32), edge(1, .036, .32), edge(1, .036, 1.4), edge(0, .036, 1.4)],
        0xffffff, [0, 0, repeat, 0, repeat, 1, 0, 1])
      // Two groups on each projecting wing, set towards the corners on the ends.
      const count = L < 3 ? 0 : short ? 2 : Math.round(L / 5)
      for (let j = 0; j < count; j++) {
        const u = short && L > 10 ? (j ? L - 2.42 : 2.42) : L * (j + .5) / count
        const trim = j % 3 === 2 ? 0x77523c : 0xb5ae98
        box(u, upper + .838, .063, 2.22, 1.004, .08, 0x51493d)
        box(u, upper + .84, .108, 2.108, .94, .04, trim)
        for (let pane = -1; pane <= 1; pane++)
          box(u + .682 * pane, upper + .838, .132, .621, .814, .02,
            [0x33383f, 0x43526a, 0x555963, 0x353c4d][(pane + 1 + j) % 4])
        box(u, upper + .382, .148, 2.21, .058, .264, 0x878578)
      }
    }
    if (L < 3) return true
    if (twelve && front)
      skin(
        [
          [341, 82],
          [558, 171],
          [559, 311],
          [341, 321],
        ],
        0,
        L,
        0.83,
        upper - 0.34,
      )
    else if (twelve && end)
      skin(
        [
          [44, 150],
          [337, 82],
          [337, 320],
          [47, 317],
        ],
        0,
        L,
        0.83,
        upper - 0.34,
      )
    else if (!ten && !twelve && front)
      skin(
        [
          [316, 106],
          [533, 199],
          [536, 313],
          [316, 330],
        ],
        0,
        L,
        0.84,
        upper - 0.36,
      )
    else if (!ten && !twelve && end)
      skin(
        [
          [70, 184],
          [307, 105],
          [307, 310],
          [73, 296],
        ],
        0,
        L,
        1.19,
        upper - 0.31,
      )
    else {
      const wing = ten && short && Math.cos(angle) > 0.9
      for (let level = 0; level < 2; level++) {
        // Four lower bays between the two staircases and five above.
        // Out on the wings the upper pair opens onto one shared balcony.
        const n = front ? 4 + level : wing ? 2 : short ? 1 : Math.round(L / 3.48)
        const gap = front && !level ? 2.72 : 0
        for (let j = 0; j < n; j++) {
          const u = wing ? L / 2 + (j ? 1.48 : -1.48) : gap + (L - gap * 2) * (.5 + j) / n
          const door = wing && level && j === 0
          const sill = (ten ? 1.87 : 1.1) + level * 3.15
          if (ten) {
            const pts = level
              ? [[389, 162], [403, 164], [403, 197], [389, 195]]
              : [[389, 226], [403, 227], [403, 258], [389, 257]]
            project(10, local, pts, u - .653, 1.306, sill, sill + 1.74, .069, [.49, .5, .88, .88])
          } else image(3 + (j % 3), u, sill, 1.32, 1.74, 0.07)
          if (door) {
            box(u, 4.825, .057, 1.42, .397, .114, limestone)
            box(u - .29, 4.84, .116, .61, .29, .034, 0xbab8ad)
            box(u + .34, 4.84, .116, .48, .29, .034, 0xbab8ad)
          } else {
            box(u, sill - 0.035, 0.142, 1.51, 0.108, 0.264, limestone)
            shadow(u, sill, 1.61, 0.38)
          }
          for (const s of [-1, 1]) box(u + 0.686 * s, sill + 0.86, 0.062, 0.071, 1.849, 0.088, limestone)
          if (ten) {
            box(u, sill + 1.734, .07, 1.44, .072, .108, limestone)
            box(u - .232, sill + .87, .08, .047, 1.74, .043, 0xccc9bf)
            if (wing && !level) railing(u, 1.819, 1.5, .214, 4)
          }
        }
      }
      if (wing) {
        const u = L / 2
        box(u, 4.534, 0.693, 4.53, 0.19, 1.489, 0x6b4a3a)
        railing(u, 4.63, 4.48, 1.369)
        const x = L * 0.112
        bar([x, 4.23, 0.057], [x, 4.46, 0.57], 0.031)
        bar([x, 4.51, 0.55], [x + 0.039, 4.58, 0.643], 0.399, 0xb8b5aa)
        bar([x, 4.226, 0.551], [x + 0.03, 4.47, 1.05], 0.024)
        for (let j = 0; j < 14; j++) box(u - 2.109 + 0.323 * j, 4.411, 0.708, 0.068, 0.076, 1.364, iron)
      }
    }
    function railing(u, y, w, d, count = 11) {
      for (const h of [0.04, 0.233, 0.84, 0.982]) bar([u - w / 2, y + h, d], [u + w / 2, y + h, d], 0.022)
      for (const s of [-1, 1]) {
        const x = u + (s * w) / 2
        bar([x, y + 0.98, d], [x, y + 0.98, 0.04], 0.029)
        for (let i = 1; i < d / 0.19; i++) bar([x, y, 0.19 * i], [x, y + 0.98, 0.19 * i])
      }
      for (let j = 0; j <= count; j++) {
        const x = u - w / 2 + (j * w) / count
        bar([x, y, d], [x, y + 1, d])
        if (j === count) continue
        for (const h of [0.137, 0.878]) {
          const point = (i) => [
            x + (w / count) * (0.42 + 0.31 * Math.cos((i * Math.PI) / 4)),
            y + h + 0.079 * Math.sin((i * Math.PI) / 4),
            d + 0.008,
          ]
          for (let i = 0; i < 8; i++) bar(point(i), point(i + 1), 0.012)
        }
      }
    }
    if (!front) return true
    if (ten) {
      for (let i = 0; i < 14; i++) {
        const wire = (j) => [(L * j) / 14, 3.879 - 0.191 * Math.sin((Math.PI * j) / 14), 0.247]
        bar(wire(i), wire(i + 1), 0.019)
      }
      for (let j = 0; j < 12; j++) box(4.48 + 0.898 * j, 4.19, 1.16, 0.118, 0.142, 2.39, iron)
      // Faded red cellar shutters, clear of the sloping cheeks of the stairs.
      for (const u of [4.5, L - 4.5]) {
        box(u, .713, .069, 1.94, 1.1, .159, 0x59423b)
        for (const k of [-1, 1]) {
          box(u + k * .466, .71, .154, .91, 1.02, .048, k < 0 ? 0x92554d : 0x995d51)
          box(u + k * .066, .73, .192, .038, .126, .053, iron)
          for (const y of [.38, 1.028]) box(u + k * .82, y, .183, .17, .058, .02, 0x613e36)
        }
      }
      for (const u of [6.45, L - 6.45]) {
        box(u, .73, .059, .42, .33, .07, limestone)
        box(u, .73, .098, .314, .246, .028, 0x342f2b)
        for (const k of [-1, 0, 1]) box(u + k * .08, .73, .124, .018, .26, .018, iron)
      }
    } else if (!twelve) {
      box(L / 2, 4.267, 0.873, L - 0.92, 0.227, 1.81, 0x905747)
      for (let i = 0; i < 9; i++) {
        box(L * 0.359, 4.439 + 0.117 * i, 1.71, L * 0.671, 0.102, 0.086, 0xc2c5be)
        box(L * 0.835, 4.439 + 0.117 * i, 1.71, L * 0.284, 0.102, 0.086, 0x885e4c)
      }
      for (const a of [0.025, 0.976]) box(a * L, 4.88, 0.84, 0.107, 1.11, 1.748, 0x92887d)
      for (let i = 0; i < L; i += 0.75) box(i, upper - 0.228, 0.49, 0.19, 0.256, 1.09, 0x584233)
    }
    const line = ten ? 3.79 : 3.61
    bar([0, line, 0.169], [L, line, 0.169], 0.044, ten ? iron : 0x764934)
    for (let i = 0; i < L; i += 2.86) box(i, line, 0.107, 0.074, 0.192, 0.231, iron)
    for (const { u } of doors) {
      if (twelve) {
        skin(
          [
            [371, 228],
            [395, 229],
            [397, 297],
            [371, 297],
          ],
          u + 2.536,
          1.39,
          1.471,
          3.143,
          0.052,
        )
        box(u + 3.24, 1.438, 0.118, 1.46, 0.113, 0.21, limestone)
        // Cover the recess photographed obliquely before projecting the canopy outward.
        skin(
          [
            [349, 226],
            [365, 228],
            [365, 312],
            [349, 313],
          ],
          u - 0.976,
          4.79,
          0.82,
          3.516,
          0.047,
        )
      }
      const landing = ten ? 1.04 : 0.22
      const d = ten ? 2.97 : 1.45
      const low = at(u, d) + 0.045,
        count = Math.max(1, Math.round((landing - low) / 0.174))
      terrace(u, 0, 3.15, 4.49)
      for (let i = 0; i < count; i++) {
        const depth = d - i * 0.33,
          top = low + ((landing - low) * (i + 1)) / count
        box(u, top - 0.139, depth * 0.5, 2.095, 0.275, depth, 0x8c8072)
        steps.add(local(u, 0, depth / 2), angle, 2.095, depth, base + top)
      }
      box(u, landing + 1.18, 0.082, 1.52, 2.463, 0.124, 0x463631)
      image(22, u, landing + 0.009, 1.27, 2.26, 0.162)
      if (numberTile != null) image(numberTile, u + (ten && u > L / 2 ? -1.22 : 1.22), landing + 1.61, 0.58, 0.412, 0.119)
      for (const s of [-1, 1]) {
        const x = u + s * 0.98
        if (ten) {
          const side = (z, h) => local(x, h, z)
          solid.face(
            [side(1.19, landing), side(d + 0.47, low), side(d + 0.47, low - 0.15), side(1.19, low - 0.19)],
            0x726050,
          )
          solid.face(
            [
              side(1.19, landing),
              local(x + s * 0.57, landing, 1.19),
              local(x + s * 0.57, low, d + 0.47),
              side(d + 0.47, low),
            ],
            0x997b6a,
          )
          bar([x, landing + 0.916, 0.17], [x, landing + 0.916, 1.19], 0.029)
          bar([x, landing + 0.916, 1.19], [x, low + 0.96, d], 0.033)
          for (let i = 0; i < 6; i++) {
            const z = 1.19 + ((d - 1.19) * i) / 5,
              y = landing + ((low - landing) * i) / 5
            bar([x, y, z], [x, y + 0.944, z], 0.024)
          }
        } else if (twelve) {
          bar([x, 2.03, 0.095], [x, 2.72, 1.079], 0.03)
          bar([x, 1.717, 0.113], [x, 2.921, 0.113], 0.032)
        }
      }
      if (twelve) {
        for (let i = 0; i < 8; i++) {
          const p = (k, z) => local(u - 0.99 + 0.2475 * k, 2.722 + 0.333 * Math.sin((k * Math.PI) / 8), z)
          solid.face([p(i, 0), p(i, 1.19), p(i + 1, 1.19), p(i + 1, 0)], 0x65676a)
          bar(
            [u - 0.99 + 0.2475 * i, 2.722 + 0.333 * Math.sin((i * Math.PI) / 8), 1.19],
            [u - 0.99 + 0.2475 * (i + 1), 2.722 + 0.333 * Math.sin(((i + 1) * Math.PI) / 8), 1.19],
          )
        }
      }
    }
    return true
  }
  return {
    draw,
    finish() {
      for (const a of art.values()) a.finish()
      // The two red courses enclose a row of alternating headers in pioner10.jpg.
      const bond = surface(256, 168, (g) => {
        g.fillStyle = '#848076'
        g.fillRect(0, 0, 256, 168)
        for (let row = 0; row < 14; row++) {
          const step = row === 7 ? 16 : 32
          for (let x = row % 2 ? 0 : -16; x < 256; x += step) {
            const red = row === 5 || row === 9 || (row === 7 && x % 32 === 0)
            const pale = ['#dad7cc', '#c6c4bd', '#d2cec5', '#e1ded5', '#c8cbc7']
            g.fillStyle = red ? '#a45940' : pale[(row * 3 + (x + 16) / 16) % pale.length]
            g.fillRect(x, row * 12, step - 1, 10.8)
          }
        }
        const shadow = g.createLinearGradient(0, 0, 0, 63)
        shadow.addColorStop(0, '#1b140dbb')
        shadow.addColorStop(1, '#1b140d00')
        g.fillStyle = shadow
        g.fillRect(0, 0, 256, 63)
      })
      bricks.finish(scene, bond)
      // Damp bands at ground level, broken patches of older limewash and roughcast.
      const walls = lime.finish(scene, assets.concrete_wall_004)
      walls.material.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
       vec3 stucco=texture2D(map,vMapUv).rgb;
       float wear=texture2D(map,vec2(.3,.71)-1.82*vMapUv.yx).r;
       float dirt=1.-smoothstep(.02,.31,vMapUv.y+.093*wear);
       float flake=1.-smoothstep(.25,.48,wear+.21*stucco.g);
       diffuseColor.rgb*=clamp(vec3(.32)+.83*stucco+.44*wear,vec3(.36),vec3(1.09));
       diffuseColor.rgb*=1.-.38*dirt-.31*flake;
     `,
        )
      }
    },
  }
}
