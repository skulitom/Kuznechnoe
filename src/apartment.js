import * as T from 'three'
import { batch } from './shopBatch.js'
import { flatHeight as H, flatEntry, furniture, walls, openings, rooms, yardWindows, cactusWindow } from './flatPlan.js'
import { cloth, flatPaint } from './flatPaint.js'
import { entrance, livingRoom, bedrooms } from './flatRooms.js'
import { prints, textiles } from './flatTextiles.js'
import { tvCabinet } from './tvCabinet.js'
import { flatWindows, pane, rearWindow } from './flatWindows.js'

const enamel = 0xfff7df, brass = 0xd69a45, iron = 0x393334, oak = 0x874528, dark = 0x583126,
  birch = 0xc18851, plaster = 0xefe1bb, steel = 0xa5adae, blue = 0x476b81
const half = Math.PI / 2
const palette = [0x813131, 0x52796d, 0xecc281, 0x395272, 0x927464, 0xe6ddc2, 0xac6c39]

// Keep the warm ceiling lights local to the apartment. Vary skylight at the
// windows and give the jambs, ceilings and furniture a soft contact shadow.
function floorShade(surface) {
  return surface(256, 512, g => {
    g.fillStyle = 'white'
    g.fillRect(0, 0, 256, 512)
    for (const blur of [6, 2]) {
      g.filter = 'blur(' + blur + 'px)'
      g.fillStyle = 'rgba(0,0,0,.24)'
      for (const [l, a, r, b] of Object.values(furniture))
        g.fillRect(30 + l * 34, 310 - b * 34, (r - l) * 34, (b - a) * 34)
    }
    // Keep a second, tileable field for the mottled wallpaper in the green
    // channel. Only the red channel is used for the floor contact shadow.
    const pixels = g.getImageData(0, 0, 256, 512)
    let seed = 89
    for (let i = 1; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      pixels.data[i] = seed >>> 24
    }
    g.putImageData(pixels, 0, 0)
  })
}
function lighting(material, lights) {
  material.userData.cabin = true
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, lights)
    shader.vertexShader = 'varying vec3 vFlat;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
        vFlat = (instanceMatrix * vec4(transformed,1.)).xyz;
      #else
        vFlat = transformed;
      #endif
      #include <project_vertex>
    `)
    shader.fragmentShader = 'varying vec3 vFlat; uniform float flatDay; uniform sampler2D shadeMap;\n' +
      shader.fragmentShader.replace('#include <opaque_fragment>', `
        vec3 p=vec3(vFlat.xy,-vFlat.z);
        float divider = p.z < -.62 ? 3.245 : ${rooms.foyer[2]};
        bool leftSide=p.x<divider;
        float turn=${rooms.hall[3].toFixed(2)};
        float front=leftSide ? ${rooms.living[1]} : turn;
        float left=p.z>=front ? ${rooms.living[0]} : 0.;
        float side=leftSide ? min(p.x-left,divider-p.x) : min(p.x-divider,6.37-p.x);
        float ends=min(abs(p.z+.62),abs(p.z-front));
        if(p.z>-.62 && p.z<front) {
          // The foyer widens beside the lounge. Measure to the corner
          // as the two wall runs end, keeping the plaster continuous.
          vec2 corner=vec2(divider,turn)-p.xz;
          side=min(min(p.x,6.37-p.x),length(vec2(corner.x,max(corner.y,0.))));
          ends=min(ends,length(vec2(max(corner.x,0.),corner.y)));
        }
        if(p.z<-.62) ends=min(ends, leftSide ? min(abs(p.z+3.16),abs(p.z+5.37)) : abs(p.z+4.38));
        if(p.z>front) ends=min(ends, leftSide ? abs(p.z-8.16) : min(abs(p.z-6.8),abs(p.z-4.)));
        float shade=.65+.35*smoothstep(.0,.34,min(p.y,${H}-p.y));
        if(p.y<.04 || p.y>${H}-.04) shade=.72+.28*smoothstep(.0,.38,min(side,ends));
        else shade*=.8+.2*smoothstep(.0,.25,max(side,ends));
        if(p.y<.04) shade*=texture2D(shadeMap,(vec2(30.,202.)+p.xz*34.)/vec2(256.,512.)).r;
        if(p.y>.12 && p.y<2.61 && min(side,ends)<.16) {
          vec2 wallUV=vec2(p.x+p.z,p.y*.5);
          float grain=texture2D(shadeMap,wallUV*.74).g;
          float fleck=texture2D(shadeMap,wallUV*.117).g;
          shade*=.962+.10*(grain-.35)+.075*(fleck-.35);
        }
        float reach=leftSide ? max(-p.z-2.9,p.z-4.3) : max(-p.z-1.75,p.z-4.4);
        if(!leftSide && p.z>1. && p.z<4.)
          reach=max(reach,p.x-3.45-.72*abs(p.z-${cactusWindow.d}));
        float sky=smoothstep(0.,3.1,reach)*flatDay;
        float glow=.88+.13*cos(2.02*(p.x-1.6))+.06*cos(2.8*p.z);
        vec3 warm=vec3(1.11,.96,.83)*glow;
        // Fade inside the partition. A hard cutoff at the plaster face
        // alternates between both lighting levels as the camera moves.
        float balcony=p.z-${rooms.balcony[1]};
        if(!leftSide) warm*=mix(1.,.34,smoothstep(-.035,.035,balcony));
        outgoingLight *= shade*(warm+sky*vec3(.54,.72,.96));
        #include <opaque_fragment>
      `)
  }
}

function fittings(root, map, lights, textileMap) {
  // The live scene captures the shader and its cache key on childadded.
  // Finish the room lighting first, so a nearby shop can't share this program.
  const fixtures = new T.Group()
  const b = batch(fixtures)
  const { box, cylinder, produce: oval, panel, label } = b
  const paint = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  const fabric = new T.MeshBasicMaterial({ map: textileMap, vertexColors: true, side: T.DoubleSide })
  const ink = key => prints[key] ? fabric : paint
  const uv = key => {
    if (prints[key]) return prints[key]
    const [x, y, w, h] = cloth[key]
    // Leave a gutter for the neighbouring patterns at oblique viewing angles.
    const inset = 6 / 1024
    return [x + inset, y + inset, w - 2 * inset, h - 2 * inset]
  }
  const face = (key, x, y, d, w, h, nx, nd, tint) => label(ink(key), x, y, d, w, h, nx, nd, uv(key), tint)
  const top = (key, x, y, d, w, l, tint) => {
    const a = x - w / 2, c = x + w / 2, s = d - l / 2, t = d + l / 2
    panel(ink(key), [[a, y, s], [c, y, s], [c, y, t], [a, y, t]], uv(key), tint)
  }
  function rod(x, y, d, dx, dy, dd, r, color) {
    cylinder(x + dx / 2, y + dy / 2, d + dd / 2, r, Math.hypot(dx, dy, dd), color,
      Math.atan2(-dd, dy), -Math.atan2(dx, Math.hypot(dy, dd)))
  }
  function finish() {
    b.finish()
    for (const mesh of fixtures.children) lighting(mesh.material, lights)
    root.add(fixtures)
  }
  return { ...b, oval, face, top, rod, finish, fabric }
}

function bedroomWindow(kit, glass) {
  const { box, panel, cylinder, face } = kit
  const { d, width, outside, sill, head, mullion } = cactusWindow
  const x = outside - 0.096, y = (head + sill) / 2, h = head - sill
  const l = d - width / 2, r = d + width / 2
  // The casement at the foot of the bed opens and carries its own glass.
  const fixed = d + mullion
  panel(glass, [[x, sill, l], [x, sill, fixed], [x, head, fixed], [x, head, l]])
  // A broad fixed pane between two narrower casements.
  for (const u of [l + 0.044, d - mullion, d + mullion, r - 0.044])
    box(x, y, u, 0.103, h, 0.076, enamel)
  for (const v of [sill + 0.046, head - 0.046])
    box(x, v, d, 0.108, 0.071, width, enamel)
  // Line the reveal up to the room face, covering the skew of the outer panel.
  box(x - 0.08, head - 0.008, d, 0.064, 0.112, width + 0.12, 0xf3ebdd)
  for (const u of [l, r]) box(x - 0.08, y - 0.01, u, 0.064, h - 0.106, 0.118, 0xf3ebdd)
  box(x - 0.069, y, d - mullion, 0.04, 0.045, 0.032, steel)
  box(x - 0.096, y - 0.043, d - mullion, 0.023, 0.126, 0.023, enamel)
  box(x - 0.119, sill, d, 0.341, 0.06, width + 0.133, enamel)
  plant(kit, x - 0.165, sill + 0.03, l + 0.291, 0.36, true)
  plant(kit, x - 0.165, sill + 0.03, l + 0.493, 0.258, true)

  const rail = rooms.cactus[2] - 0.216
  cylinder(rail, 2.46, d, 0.019, width + 0.67, brass, half)
  for (const sign of [-1, 1]) {
    const u = d + sign * (width / 2 + 0.064)
    cylinder(rail + 0.083, 2.46, u + sign * 0.189, 0.013, 0.168, brass, 0, half)
    kit.oval(rail, 2.46, u + sign * 0.271, 0.036, 0.036, 0.046, brass)
    const tint = 0x91b1a1
    box(rail, 1.733, u, 0.046, 1.414, 0.32, tint)
    for (const side of [-1, 1])
      face('drape', rail + side * 0.025, 1.733, u, 0.32, 1.414, side, 0, tint)
  }
}

function shell(kit) {
  const { box, face, top, cylinder, oval, panel } = kit
  const glass = kit.glass = pane()
  const head = flatEntry.height
  const [loungeLeft, loungeFront] = rooms.living
  // x = 0 is the painted face on the stairs. Bury the ends of the
  // slabs and cross walls inside the lining, including under the threshold.
  // The strip behind the landing belongs to the full width of the lounge.
  const lining = 0.088
  for (const [l, lo, r] of [
    [lining, rooms.kitchen[1], rooms.kitchen[2]],
    rooms.computer,
    [loungeLeft, loungeFront, lining],
  ]) {
    const back = rooms.balcony[3]
    box((l + r) / 2, -0.055, (lo + back) / 2, r - l, 0.103, back - lo, birch)
    box((l + r) / 2, H + 0.05, (lo + back) / 2, r - l, 0.1, back - lo, 0xfff7e8)
  }
  for (const [name, [l, a, r, b]] of Object.entries(rooms)) {
    const x = (l + r) / 2,
      d = (a + b) / 2
    const wet = name === 'bath' || name === 'toilet'
    const left = l === 0 ? lining : l
    top(wet ? 'mosaic' : 'oak', (left + r) / 2, 0, d, r - left, b - a, name === 'balcony' ? 0xd7c7b9 : 0xfff4ed)
    if (name === 'balcony' || name === 'living' || name === 'foyer') continue
    const lamps = name === 'hall' ? [1.5, 4.6] : [x]
    for (const u of lamps) {
      const drop = name === 'kitchen' ? 0.22 : 0.06
      cylinder(u, H - drop / 2, d, 0.022, drop, brass)
      cylinder(u, H - drop, d, 0.15, 0.05, 0xb5844b)
      oval(u, H - drop - 0.035, d, 0.157, 0.084, 0.157, 0xfffada)
    }
  }
  for (const { vertical, at, a: start, b, hinge } of [...walls, ...openings]) {
    const a = !vertical && start === 0 ? lining : start
    let color = plaster
    if (vertical && at === loungeLeft) color = 0xc9d9c7
    if (vertical && at === rooms.hall[2]) color = 0xf1dfbd
    if (vertical && at === 3.22) color = 0xc9d9cb
    if (!vertical && at > 3) color = at === 4 ? 0xf5e4dd : 0xd1e0d4
    const inner = vertical && at === 0
    // Butt the two runs at the projecting foyer corner. Continue the
    // hallway plaster, skirting and cornice around the short return.
    const corner = rooms.foyer[2], turn = rooms.hall[3]
    const wall = (low, high, y, h, t, c) => {
      if (!vertical && at === turn && a === corner) low = corner - t / 2
      if (vertical && at === corner && a === turn) {
        const end = turn + t / 2
        box(at, y, (end + loungeFront) / 2, t, h, loungeFront - end, c === color ? plaster : c)
        low = loungeFront
      }
      const m = (low + high) / 2,
        l = high - low
      if (vertical) box(inner ? lining : at, y, m, inner ? t + 0.023 : t, h, l, c)
      else box(m, y, at, l, h, t, c)
    }
    // Fit the lintel flush with the plaster and continue the ceiling trim.
    const inset = 0.004
    if (hinge != null) {
      wall(a, b, (head + H) / 2, H - head, 0.1, color)
      wall(a - inset, b + inset, H - 0.032, 0.061, 0.132, enamel)
      continue
    }
    const yard =
      !vertical &&
      (at === rooms.kitchen[1] ? yardWindows.kitchen : at === rooms.computer[1] ? yardWindows.computer : null)
    const rear = !vertical && at === rooms.balcony[3]
    const side = vertical && at === rooms.cactus[2]
    if (yard || rear || side) {
      const win = side ? cactusWindow : yard
      const { sill, head } = win || { sill: 0.92, head: 2.34 }
      const center = side ? cactusWindow.d : yard?.x
      const l = win ? center - win.width / 2 : a === loungeLeft ? 0.52 : 3.41
      const r = win ? center + win.width / 2 : a === loungeLeft ? 2.56 : 6.08
      const y = (sill + head) / 2,
        height = head - sill,
        x = (l + r) / 2
      wall(a, b, sill / 2, sill, 0.1, color)
      wall(a, b, (head + H) / 2, H - head, 0.1, color)
      for (const [u, v] of [
        [a, l],
        [r, b],
      ])
        wall(u, v, y, height, 0.1, color)
      if (side) bedroomWindow(kit, glass)
      else box(x, sill, at + (yard ? 0.052 : -0.055), r - l + 0.16, 0.06, 0.26, enamel)
      if (rear) rearWindow(kit, glass, a === loungeLeft ? 'living' : 'balcony')
      if (yard) {
        const d = yard.outside + 0.077,
          split = x - yard.width * 0.12
        // The narrow side is a casement with its own glass and handle.
        panel(glass, [
          [split, sill, d],
          [r, sill, d],
          [r, head, d],
          [split, head, d],
        ])
        for (const u of [l + 0.056, split, r - 0.056]) box(u, y, d, 0.074, height, 0.092, 0xeeeae0)
        for (const h of [sill + 0.052, head - 0.052]) box(x, h, d, yard.width - 0.064, 0.064, 0.097, enamel)
        // Low cast-iron radiator under the sill.
        for (let i = -6; i <= 6; i++) box(x + i * 0.084, 0.443, at + 0.112, 0.067, 0.549, 0.108, 0xede6d6)
        for (const h of [0.201, 0.671]) cylinder(x, h, at + 0.115, 0.026, 1.24, steel, 0, half)
      }
    } else wall(a, b, H / 2, H, 0.1, color)
    // Terminate inside the jambs, clear of the plaster end caps.
    wall(a + 0.008, b - 0.008, 0.052, 0.102, 0.144, oak)
    wall(a + inset, b - inset, H - 0.032, 0.061, 0.132, enamel)
  }

  for (const { vertical, at, a, b, leaf } of openings) {
    if (vertical && at === 0) continue // The stairwell supplies the moving door and frame.
    const w = b - a,
      middle = (a + b) / 2
    const bar = (u, y, v, width, h, depth, c) =>
      vertical ? box(at + v, y, u, depth, h, width, c) : box(u, y, at + v, width, h, depth, c)
    for (const u of [a, b]) bar(u, head / 2, 0, 0.067, head, 0.162, 0xf5f2ed)
    bar(middle, head, 0, w + 0.08, 0.073, 0.178, 0xf5f2ed)
    bar(middle, 0.009, 0, w - 0.067, 0.018, 0.107, brass)
    if (!leaf) continue
    const piece = (u, y, v, width, h, depth, c) =>
      leaf.vertical
        ? box(leaf.at + v, y, leaf.hinge + u, depth, h, width, c)
        : box(leaf.hinge + u, y, leaf.at + v, width, h, depth, c)
    const v = (leaf.swing * w) / 2
    // Keep the leaf clear of the brass threshold and adjacent rugs.
    piece(0, 1.036, v, 0.045, 2.022, w - 0.024, 0xefece5)
    for (const s of [-1, 1]) {
      piece(s * 0.024, 0.966, 1.76 * v, 0.007, 0.141, 0.044, steel)
      piece(s * 0.047, 0.968, 1.76 * v, 0.078, 0.038, 0.042, iron)
      piece(s * 0.086, 0.968, 1.65 * v, 0.027, 0.03, 0.145, steel)
    }
  }
  top('rug', 1.49, 0.014, -4.39, 1.37, 1.58)
  top('mosaicRug', 4.815, 0.012, -2.487, 2.915, 3.49)
  kit.veils = []
  const sheer = new T.MeshBasicMaterial({
    map: kit.fabric.map,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  for (const [x, d, w, c] of [
    [1.54, 7.94, 2.56, 0xb8946c],
    [4.98, -4.239, 2.255, 0x965e4d],
    [1.7, -5.21, 2.06, 0xe2b354],
  ]) {
    const front = d < 0 ? 1 : -1
    const long = x !== 1.7
    const h = long ? 2.378 : 1.54,
      y = 2.422 - h / 2
    cylinder(x, 2.46, d, 0.018, w + 0.184, iron, 0, half)
    if (long) {
      kit.label(sheer, x + w * 0.193, 1.62, d - front * 0.068, w * 0.385, 1.569, 0, front, prints.voile)
      kit.veils.push({ name: front < 0 ? 'living' : 'computer', map: sheer.map, x: x - w * 0.193, y: 1.62,
        d: d - front * 0.068, w: w * 0.385, h: 1.569, front, uv: prints.voile })
      for (let i = 0; i < 22; i++) cylinder(x - w * 0.473 + i * w * 0.045, 2.422, d, 0.009, 0.071, iron)
    }
    for (const sign of [-1, 1]) {
      const width = long ? 0.431 : 0.283
      const centre = x + ((w - width) / 2) * sign
      for (let i = 0; i < 10; i++) {
        const z = d + 0.027 * Math.sin(i * 2.5)
        const u = centre + (width * (i - 4.5)) / 10
        const tint = new T.Color(c).multiplyScalar(0.84 + 0.29 * Math.sin(i * 2.5))
        box(u, y, z, width * 0.105, h, 0.066, tint)
        face('drape', u, y, z + front * 0.035, width * 0.102, h, 0, front, tint)
      }
    }
  }
}


// The refrigerator, laundry and washing-up area form one continuous run.
// Cabinet fronts face across the room, the cooker turns the corner.
function kitchen({ box, face, cylinder, oval, rod, top }) {
  box(0.39, 0.934, -4.958, 0.562, 1.85, 0.572, 0xc1bbaa)
  for (const [y, h] of [[0.303, 0.543], [1.211, 1.235]]) {
    box(0.686, y, -4.958, 0.05, h, 0.564, enamel)
    box(0.736, y, -4.73, 0.041, 0.196, 0.028, steel)
  }
  for (let i = 0; i < 23; i++) {
    const y = 1.743 - Math.floor(i / 4) * 0.174 - 0.03 * Math.sin(i)
    const d = -5.153 + i % 4 * 0.128 + 0.014 * Math.sin(i * 5)
    if (!(i % 3)) oval(0.724, y, d, 0.016, 0.045, 0.043, palette[i % 7])
    else {
      box(0.72, y, d, 0.019, 0.117, 0.096, palette[i % 7], 0, Math.sin(i) / 8)
      box(0.731, y + 0.009, d, 0.005, 0.064, 0.075, palette[(i + 2) % 7])
      box(0.731, y - 0.037, d, 0.005, 0.01, 0.071, enamel)
    }
  }
  box(0.38, 0.458, -4.37, 0.57, 0.857, 0.565, enamel)
  for (const [x, r, c] of [[0.68, 0.217, steel], [0.701, 0.19, 0xe7dfcd], [0.718, 0.157, iron], [0.73, 0.128, 0x516265]])
    cylinder(x, 0.399, -4.37, r, 0.027, c, 0, half)
  box(0.673, 0.794, -4.491, 0.03, 0.073, 0.22, 0xadc0ba)
  for (const d of [-4.283, -4.166]) cylinder(0.691, 0.79, d, 0.046, 0.046, enamel, 0, half)
  box(0.324, 1.39, -4.37, 0.421, 0.309, 0.548, enamel)
  box(0.543, 1.387, -4.433, 0.021, 0.243, 0.354, 0x2d2c29)
  box(0.559, 1.387, -4.433, 0.019, 0.185, 0.286, 0x454545)
  box(0.546, 1.477, -4.175, 0.023, 0.057, 0.089, 0x505954)
  for (let i = 0; i < 9; i++)
    box(0.548, 1.408 - i % 3 * 0.041, -4.204 + Math.floor(i / 3) * 0.033, 0.02, 0.026, 0.023, steel)

  const board = (y, d, h, w, x = 0.653) => {
    box(x, y, d, 0.04, h, w, 0x713718)
    face('cherry', x + 0.022, y, d, w - 0.023, h - 0.024, 1, 0)
    box(x + 0.026, y, d, 0.014, h * 0.78, w * 0.74, 0x783814)
    face('cherry', x + 0.035, y, d, w * 0.7, h * 0.73, 1, 0)
    box(x + 0.06, y + 0.32 * h, d, 0.043, 0.022, w * 0.39, brass)
  }
  box(0.37, 0.469, -3.655, 0.535, 0.81, 0.85, dark)
  for (const d of [-3.868, -3.44]) {
    board(0.375, d, 0.584, 0.418)
    board(0.77, d, 0.177, 0.418)
  }
  box(0.392, 0.892, -3.655, 0.59, 0.056, 0.86, 0xd5b17c)
  face('tiles', 0.159, 1.251, -3.66, 0.885, 0.7, 1, 0)
  face('tiles', 0.71, 1.2, -3.229, 1.17, 0.729, 0, -1)
  box(0.28, 1.95, -3.94, 0.28, 0.742, 1.435, dark)
  for (const d of [-4.48, -3.4]) board(1.946, d, 0.736, 0.345, 0.428)
  for (const d of [-4.123, -3.762]) {
    box(0.432, 1.95, d, 0.019, 0.686, 0.344, 0x3f392e)
    for (const y of [1.605, 1.91, 2.29])
      box(0.461, y, d, 0.078, 0.028, 0.345, oak)
    for (const z of [d - 0.154, d + 0.154]) box(0.475, 1.95, z, 0.034, 0.736, 0.031, oak)
    box(0.51, 1.706, d + (d < -3.96 ? 0.11 : -0.11), 0.023, 0.122, 0.018, brass)
    for (let i = 0; i < 6; i++) oval(0.445, 1.634 + 0.026 * i, d, 0.03, 0.016, 0.121, 0xebe1c8)
    for (const z of [d - 0.063, d + 0.063]) {
      box(0.455, 2.049, z, 0.049, 0.221, 0.099, 0xae9774)
      box(0.46, 2.166, z, 0.055, 0.028, 0.1, brass)
    }
  }
  box(0.466, 0.925, -3.565, 0.368, 0.02, 0.398, steel)
  box(0.47, 0.937, -3.565, 0.319, 0.007, 0.339, 0x66665a)
  cylinder(0.258, 1.033, -3.56, 0.019, 0.226, steel)
  rod(0.258, 1.15, -3.56, 0.169, -0.026, 0, 0.018, steel)
  cylinder(0.428, 1.1, -3.56, 0.019, 0.063, steel)
  cylinder(0.241, 1.314, -3.867, 0.116, 0.06, steel, 0, half)
  cylinder(0.276, 1.314, -3.867, 0.093, 0.015, iron, 0, half)
  box(0.23, 1.477, -3.867, 0.025, 0.128, 0.031, iron)
  oval(0.461, 1.031, -3.957, 0.107, 0.125, 0.099, enamel)
  rod(0.46, 1.042, -3.89, 0, 0.064, 0.095, 0.034, enamel)
  cylinder(0.462, 1.164, -3.96, 0.055, 0.023, dark)
  oval(0.444, 0.937, -4.374, 0.175, 0.049, 0.16, 0xd59b49)
  for (let i = 0; i < 6; i++)
    oval(0.407 + 0.075 * Math.cos(i * 2), 0.984 + i % 2 * 0.061, -4.37 + 0.094 * Math.sin(i * 2), 0.055, 0.053, 0.057, i % 2 ? 0xf98512 : 0xa8b849)

  box(0.962, 0.47, -3.526, 0.539, 0.862, 0.534, enamel)
  box(0.962, 0.915, -3.529, 0.566, 0.056, 0.567, 0xfffbed)
  for (const x of [0.842, 1.087])
    for (const d of [-3.41, -3.65]) cylinder(x, 0.953, d, 0.101, 0.025, iron)
  for (let j = 0; j < 4; j++) cylinder(0.777 + j * 0.122, 0.801, -3.82, 0.034, 0.057, 0xe0d5bd, half)
  box(0.962, 0.44, -3.802, 0.444, 0.324, 0.032, iron)
  box(0.962, 0.44, -3.825, 0.387, 0.276, 0.021, 0x514944)
  box(0.962, 0.665, -3.851, 0.474, 0.049, 0.084, enamel)
  cylinder(0.856, 1.026, -3.445, 0.134, 0.134, iron)
  cylinder(0.856, 1.098, -3.445, 0.141, 0.021, steel)
  box(1.078, 1.064, -3.445, 0.23, 0.034, 0.042, iron)
  for (let i = 0; i < 3; i++) {
    const x = 0.839 + i * 0.142
    box(x, 1.499, -3.268, 0.128, 0.514, 0.057, [0xad3346, 0xe1ab48, blue][i])
    box(x, 1.332, -3.299, 0.12, 0.03, 0.009, enamel)
    oval(x, 1.774, -3.28, 0.022, 0.021, 0.032, brass)
  }

  // Breakfast table, tea service and a tucked-in spindle chair.
  const x = 2.68, d = -4.94
  box(x, 0.747, d, 0.975, 0.055, 0.641, birch)
  top('lace', x, 0.778, d, 0.973, 0.639, 0xffdfbb)
  for (const i of [-1, 1])
    for (const j of [-1, 1]) box(x + i * 0.411, 0.357, d + j * 0.265, 0.054, 0.718, 0.054, oak)
  for (const u of [2.38, 3]) {
    cylinder(u, 0.797, d, 0.118, 0.026, enamel)
    cylinder(u, 0.863, d, 0.055, 0.119, 0x76a2b6)
    cylinder(u, 0.925, d, 0.045, 0.006, dark)
  }
  oval(x, 0.89, d, 0.12, 0.11, 0.12, enamel)
  cylinder(x, 1.001, d, 0.064, 0.022, blue)
  rod(x, 0.876, d, 0.17, 0.086, 0, 0.031, enamel)
  box(2.63, 0.445, -4.572, 0.383, 0.056, 0.384, oak)
  for (const u of [2.47, 2.79]) {
    box(u, 0.455, -4.397, 0.036, 0.915, 0.04, oak)
    box(u, 0.225, -4.733, 0.036, 0.448, 0.04, oak)
  }
  for (const y of [0.74, 0.873]) box(2.63, y, -4.397, 0.284, 0.061, 0.032, birch)
}

function bookcase({ box, face, label, glass }) {
  const [l, a, r, b] = furniture.shelves
  const bay = (b - a) / 2
  const d = (a + b) / 2,
    w = r - l,
    x = (l + r) / 2
  const bindings = [0x815554, 0x536b62, 0xd1b589, 0x524b4c, 0x937055, 0xede2c8, 0xc69c70, 0x36596a]
  box(r - 0.017, 1.133, d, 0.032, 2.253, b - a - 0.014, 0x42291f)
  box(x, 0.246, d, w, 0.456, b - a, dark)
  for (const z of [a, d, b]) box(x + 0.014, 1.36, z, w - 0.04, 1.79, 0.031, oak)
  for (const j of [0, 1]) {
    const start = a + (j * (b - a)) / 2,
      mid = start + (b - a) / 4
    face('cherry', l - 0.005, 0.25, mid, (b - a) / 2 - 0.021, 0.411, -1, 0, 0xc49980)
    for (const y of [0.52, 0.81, 1.1, 1.39, 1.68, 1.97, 2.26]) {
      box(x, y, mid, w - 0.018, 0.031, bay - 0.027, oak)
      if (y > 2.25) break
      const row = Math.round((y - 0.52) / 0.29)
      let u = start + 0.025
      for (let k = 0; u < start + bay - 0.076; k++) {
        const i = k + row * 43 + j * 13
        if (row === 0 && k === 0) {
          for (let q = 0; q < 4; q++)
            box(x - 0.026, y + 0.041 + q * 0.046, u + 0.114, 0.183, 0.041, 0.229, bindings[(q + i) % 8], q * 0.045)
          u += 0.242
          continue
        }
        const h = 0.177 + 0.071 * Math.sin(i * 1.378) ** 2
        const width = 0.023 + 0.036 * Math.cos(i * 3.72) ** 2
        const front = l + 0.049 + 0.026 * Math.sin(i * 1.78)
        const color = bindings[(i * 5 + Math.floor(i / 7)) % 8]
        box(front + 0.093, y + 0.016 + h / 2, u + width / 2, 0.186, h, width - 0.0015, color)
        face('volume' + (i % 6), front - 0.002, y + 0.016 + h / 2, u + width / 2, width - 0.0018, h, -1, 0, color)
        u += width
      }
    }
    // Two overlapping sliding panes with a fine light-catching edge.
    for (const z of [mid - bay * 0.23, mid + bay * 0.23]) {
      label(glass, l + 0.006, 1.531, z, bay * 0.48, 1.406, -1, 0)
      box(l + 0.003, 1.531, z + bay * 0.226, 0.005, 1.398, 0.003, 0x9eaaaa)
    }
  }
  // Portfolio leaning beside the bookcase, and a small dark carrying case.
  box(6.137, 0.197, -4.035, 0.163, 0.389, 0.423, iron)
  box(6.138, 0.413, -4.035, 0.035, 0.073, 0.164, dark)
  box(6.023, 0.239, -4.034, 0.025, 0.481, 0.419, oak)
  face('painting', 6.005, 0.239, -4.034, 0.393, 0.459, -1, 0)
}

function plant({ cylinder, oval, rod }, x, y, d, size, cactus = false) {
  const r = size * (cactus ? 0.19 : 0.124)
  const soil = y + r * 1.7
  cylinder(x, y + r * 0.84, d, r, r * 1.67, cactus ? 0xb05d3b : enamel)
  cylinder(x, soil, d, r * 1.13, r * 0.27, cactus ? 0xe79558 : 0xe2cca6)
  cylinder(x, soil + r * 0.14, d, r * 0.91, 0.01, dark)
  if (cactus) {
    oval(x, soil + r * 1.25, d, r * 0.67, r * 1.6, r * 0.67, 0x4a8051)
    for (const side of [-1, 1])
      oval(x + side * r * 0.79, soil + r, d, r * 0.34, r, r * 0.37, 0x729142, 0, -side * 0.47)
    oval(x, soil + 2.84 * r, d, 0.031, 0.027, 0.032, 0xdf5283)
    return
  }
  rod(x, soil, d, 0, size * 0.78, 0, 0.011, 0x4f6732)
  for (let i = 0; i < 17; i++) {
    const dx = Math.cos(i * 2.4) * size * 0.157, dd = Math.sin(i * 2.4) * size * 0.157
    const h = soil + size * (0.18 + i * 0.037)
    rod(x, h, d, dx, 0.048, dd, 0.004, 0x567a39)
    oval(x + dx, h + 0.05, d + dd, 0.093 * size, 0.026 * size, 0.072 * size, i % 2 ? 0x497136 : 0x73953e, dd * 3, dx * 3)
  }
}

function lounge(kit) {
  entrance(kit)
  livingRoom(kit, plant)
  bedrooms(kit, plant)
  plant(kit, 5.75, 0, 7.58, 1.15)
  plant(kit, 3.574, 0, -3.91, 1.21)
  // Leave the middle of the balcony sill clear for the window that opens.
  for (let i = 0; i < 3; i++) plant(kit, 3.66 + i * 0.22, 0.95, 8.02, 0.43, true)
}

function study(kit) {
  const { box, cylinder, rod, oval } = kit
  bookcase(kit)
  box(3.729, 0.236, -2.115, 0.695, 0.345, 1.875, dark)
  box(3.729, 0.422, -2.115, 0.728, 0.172, 1.906, 0xc2a28a)
  box(3.461, 0.692, -2.115, 0.184, 0.537, 1.905, 0xb99372)
  cylinder(3.461, 0.958, -2.115, 0.092, 1.905, 0xc3a484, half)
  for (const z of [-2.984, -1.247]) {
    box(3.734, 0.528, z, 0.727, 0.427, 0.158, 0xb89983)
    cylinder(3.734, 0.739, z, 0.079, 0.728, 0xc4a489, 0, half)
  }
  for (let i = 0; i < 3; i++) {
    const c = i % 2 ? enamel : 0x926746
    box(3.793, 0.547 + i * 0.077, -2.611, 0.485, 0.076, 0.532, c)
    cylinder(4.034, 0.547 + i * 0.077, -2.611, 0.04, 0.531, c, half)
  }
  kit.top('kilim', 3.793, 0.742, -2.611, 0.481, 0.532)
  box(4.64, 0.758, -3.86, 1.8, 0.067, 0.634, dark)
  for (const x of [3.861, 5.42]) box(x, 0.367, -3.864, 0.064, 0.735, 0.58, dark)
  for (let i = 0; i < 3; i++) {
    const y = 0.178 + i * 0.212
    box(5.22, y, -3.873, 0.377, 0.195, 0.573, 0x71412d)
    box(5.22, y, -3.571, 0.142, 0.019, 0.03, brass)
  }
  box(4.641, 1.129, -3.987, 0.555, 0.353, 0.05, 0x191b1d)
  box(4.641, 1.136, -3.955, 0.523, 0.319, 0.018, 0x272932)
  box(4.641, 1.136, -3.941, 0.486, 0.31, 0.006, 0x1d2429)
  cylinder(4.641, 0.875, -3.99, 0.04, 0.182, iron)
  cylinder(4.641, 0.807, -3.99, 0.123, 0.031, iron)
  box(4.631, 0.817, -3.711, 0.451, 0.041, 0.156, 0xd9d6c9)
  for (let j = 0; j < 4; j++)
    for (let i = 0; i < 14; i++) box(4.44 + i * 0.029, 0.843, -3.764 + 0.03 * j, 0.025, 0.01, 0.023, steel)
  oval(5.006, 0.816, -3.679, 0.043, 0.028, 0.066, iron)
  for (const u of [4.257, 5.021]) {
    box(u, 0.954, -3.971, 0.136, 0.321, 0.171, dark)
    for (const y of [0.892, 1.031]) cylinder(u, y, -3.874, 0.049, 0.026, iron, half)
  }
  box(3.977, 0.892, -3.863, 0.33, 0.188, 0.366, 0xd4caba)
  box(3.977, 0.868, -3.677, 0.294, 0.051, 0.017, iron)
  box(3.977, 0.855, -3.604, 0.247, 0.009, 0.155, enamel)
  cylinder(4.037, 1, -3.818, 0.057, 0.023, steel)
  rod(4.037, 1, -3.818, -0.024, 0.284, -0.097, 0.011, iron)
  rod(4.013, 1.284, -3.915, 0.149, 0.048, 0.081, 0.012, iron)
  oval(4.162, 1.289, -3.834, 0.078, 0.081, 0.084, steel, 0, 0.23)
  cylinder(4.18, 1.237, -3.834, 0.082, 0.019, steel, 0, 0.23)
  box(4.975, 0.824, -3.882, 0.102, 0.065, 0.097, 0x9e7642)
  for (let i = 0; i < 3; i++) {
    const dx = 0.177 * Math.cos(i * 4),
      dy = 0.787 + 0.218 * i,
      dz = 0.13 * Math.sin(i)
    rod(3.574, 0.36, -3.894, dx, dy, dz, 0.007, 0x665c38)
    for (let k = 0; k < 6; k++) {
      const t = 0.69 + k * 0.061
      oval(
        3.574 + t * dx + (k % 2 ? 0.036 : -0.036),
        0.36 + t * dy,
        -3.894 + t * dz,
        0.052,
        0.018,
        0.028,
        0x5e7337,
        0,
        k % 2 ? 0.46 : -0.46,
      )
    }
  }
  cylinder(3.412, 1.329, -4.161, 0.022, 2.658, enamel)
  cylinder(4.611, 0.234, -3.451, 0.052, 0.444, iron)
  for (let i = 0; i < 5; i++)
    rod(4.611, 0.102, -3.451, 0.303 * Math.cos(i * 1.257), -0.059, 0.303 * Math.sin(i * 1.257), 0.025, iron)
  oval(4.611, 0.475, -3.439, 0.277, 0.082, 0.263, 0x29272a)
  box(4.611, 0.738, -3.242, 0.14, 0.523, 0.044, iron)
  oval(4.611, 0.932, -3.228, 0.258, 0.322, 0.077, 0x272629)
}


function bathroom({ box, cylinder, oval, rod, face, panel }) {
  for (const [l, a, r, b] of [rooms.bath, rooms.toilet]) {
    const mid = (a + b) / 2, span = b - a - 0.1
    face('porcelain', 0.166, 1.027, mid, span, 2.046, 1, 0)
    for (const side of [-1, 1])
      face('porcelain', 1.077, 1.027, mid - side * (span / 2 - 0.004), 1.83, 2.046, 0, side)
    box(0.165, 2.051, mid, 0.032, 0.035, span, 0x467c7a)
    for (const z of [a + 0.06, b - 0.06]) box(1.077, 2.051, z, 1.83, 0.035, 0.032, 0x467c7a)
  }

  // A rolled rim, sloping enamel sides and a flat bottom for both fixtures.
  // Join rounded rectangles in one batch so the bowls have depth up close.
  const ceramic = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide })
  function bowl(x, d, profiles) {
    let previous
    for (const [y, w, length, r, color] of profiles) {
      const ring = []
      for (let i = 0; i < 4; i++) {
        const cx = x + (i === 0 || i === 3 ? 1 : -1) * (w / 2 - r)
        const cz = d + (i < 2 ? 1 : -1) * (length / 2 - r)
        for (let j = 0; j <= 5; j++) {
          const a = (i + j / 5) * half
          ring.push([cx + r * Math.cos(a), y, cz + r * Math.sin(a)])
        }
      }
      if (previous) for (let i = 0; i < ring.length; i++) {
        const j = (i + 1) % ring.length
        panel(ceramic, [previous[i], previous[j], ring[j], ring[i]], undefined, color)
      }
      previous = ring
    }
  }
  const centre = ([x, a, r, b]) => [(x + r) / 2, (a + b) / 2]
  const [tx, td] = centre(furniture.bath)
  // The door faces -x, so the long side of the bath is on the +d wall.
  for (const sign of [-1, 1]) {
    box(tx, 0.279, td + sign * 0.305, 1.74, 0.504, 0.019, 0xf0eee5)
    box(tx, 0.536, td + sign * 0.305, 1.75, 0.036, 0.03, 0x9faeaa)
    box(tx + sign * 0.866, 0.29, td, 0.019, 0.52, 0.624, 0xe4e5da)
  }
  bowl(tx, td, [
    [0.55, 1.79, 0.66, 0.03], [0.579, 1.79, 0.66, 0.03, 0xdbded7],
    [0.59, 1.77, 0.642, 0.032, 0xffffff], [0.59, 1.596, 0.532, 0.126, enamel],
    [0.576, 1.565, 0.506, 0.13, 0xf5f5e8], [0.269, 1.38, 0.45, 0.16, 0xb0c6c6],
    [0.21, 1.294, 0.4, 0.17, 0xc2d5d4], [0.182, 1.24, 0.35, 0.17, 0xd6e2dc],
    [0.182, 0, 0, 0, 0xe1eee7],
  ])
  cylinder(0.59, 0.184, td, 0.037, 0.006, steel)
  cylinder(0.59, 0.188, td, 0.023, 0.005, iron)
  // Short wall-mounted mixer with two cross handles.
  box(0.537, 0.77, -1.718, 0.291, 0.052, 0.057, steel)
  for (const x of [0.429, 0.645]) {
    cylinder(x, 0.77, -1.702, 0.037, 0.14, steel, half)
    box(x, 0.77, -1.778, 0.095, 0.018, 0.019, enamel)
    box(x, 0.77, -1.778, 0.018, 0.095, 0.019, enamel)
    cylinder(x, 0.77, -1.792, 0.017, 0.02, x < 0.5 ? 0xb44932 : blue, half)
  }
  rod(0.537, 0.77, -1.718, 0, -0.026, -0.196, 0.021, steel)
  cylinder(0.537, 0.716, -1.913, 0.022, 0.063, steel)

  // Soap dish and two small bottles on the ledge at the foot of the bath.
  box(1.538, 0.84, -1.718, 0.427, 0.021, 0.15, enamel)
  oval(1.425, 0.868, -1.716, 0.061, 0.02, 0.041, 0xe8bfa2)
  for (const [x, h, c] of [[1.57, 0.19, 0x589796], [1.672, 0.149, 0xf8f3e9]]) {
    cylinder(x, 0.85 + h / 2, -1.721, 0.037, h, c)
    cylinder(x, 0.86 + h, -1.721, 0.019, 0.025, blue)
    cylinder(x, 0.918, -1.721, 0.038, 0.058, 0xdad5bc)
  }

  // Basin directly opposite the door, with a mirror, shelf and globe light.
  const [bx, bd] = centre(furniture.basin)
  cylinder(bx, 0.359, bd, 0.094, 0.705, 0xf7f4ed)
  cylinder(bx, 0.043, bd, 0.125, 0.08, enamel)
  bowl(bx, bd, [
    [0.623, 0.226, 0.265, 0.11], [0.72, 0.419, 0.56, 0.165, 0xbfcfce],
    [0.837, 0.48, 0.62, 0.133, 0xedece4], [0.858, 0.458, 0.601, 0.13, 0xffffff],
    [0.858, 0.35, 0.48, 0.167, enamel], [0.748, 0.235, 0.341, 0.116, 0xa9bfbe],
    [0.701, 0.11, 0.124, 0.054, 0xccdad5], [0.701, 0, 0, 0, 0xc3d7d3],
  ])
  cylinder(bx, 0.708, bd, 0.026, 0.018, iron)
  box(0.219, 0.831, bd, 0.104, 0.051, 0.524, enamel)
  cylinder(0.237, 0.946, bd, 0.029, 0.181, steel)
  rod(0.237, 1.018, bd, 0.138, -0.031, 0, 0.017, steel)
  box(0.249, 1.045, bd, 0.089, 0.014, 0.031, enamel)
  box(0.192, 1.564, bd, 0.048, 0.809, 0.613, 0xf1eee1)
  box(0.221, 1.563, bd, 0.014, 0.751, 0.561, 0xabc1c3)
  for (const [z, w] of [[bd - 0.246, 0.072], [bd - 0.145, 0.023]])
    panel(ceramic, [[0.23, 1.19, z], [0.23, 1.19, z + w],
      [0.23, 1.932, z + w + 0.31], [0.23, 1.932, z + 0.31]], undefined, 0xc2d4d3)
  box(0.25, 1.158, bd, 0.17, 0.031, 0.652, enamel)
  oval(0.253, 2.106, bd, 0.091, 0.082, 0.135, 0xfffada)
  cylinder(0.266, 1.229, bd - 0.218, 0.037, 0.112, blue)
  for (const z of [bd - 0.227, bd - 0.207])
    rod(0.265, 1.273, z, 0.018, 0.119, (z - bd + 0.218) * 2, 0.008, enamel)
  const d = (rooms.toilet[1] + rooms.toilet[3]) / 2
  box(0.292, 0.625, d, 0.182, 0.375, 0.415, enamel)
  cylinder(0.288, 0.817, d, 0.032, 0.016, steel)
  cylinder(0.487, 0.168, d, 0.134, 0.33, enamel)
  oval(0.518, 0.336, d, 0.285, 0.114, 0.207, enamel)
  oval(0.547, 0.427, d, 0.241, 0.04, 0.192, 0x87a3a0)
  oval(0.547, 0.451, d, 0.183, 0.025, 0.129, 0xdde4d8)
  cylinder(0.934, 0.704, -0.744, 0.071, 0.127, enamel, 0, half)
  box(0.935, 0.616, -0.814, 0.124, 0.183, 0.005, enamel)
}

// A little fir with layered branches, coloured lights and a Ded Moroz
// figurine. All ornaments share the same three draw calls as the tree.
function winter(kit) {
  const { box, cylinder, rod, oval } = kit
  const x = 2.52, d = 7.521
  cylinder(x, 1.015, d, 0.039, 2.03, dark)
  const lights = [0xf52838, 0xffbe4f, 0x2bdb90, 0x7196ff, 0xe0a1ff].map(c => new T.Color(c).multiplyScalar(3))
  for (let i = 0; i < 12; i++) {
    const y = 0.36 + i * 0.141, size = 0.573 - i * 0.039
    for (let k = 0; k < 11; k++) {
      const angle = i * 1.381 + k * 2 * Math.PI / 11
      const du = Math.sin(angle) * size, dv = Math.cos(angle) * size
      rod(x, y + 0.135, d, du, -0.161, dv, 0.043 + size * 0.062, k % 2 ? 0x184233 : 0x113328)
      oval(x + du * 0.56, y + 0.068, d + dv * 0.56, size * 0.43, 0.15, size * 0.43, k % 3 ? 0x103625 : 0x205139)
      if (k % 3 === 0) {
        const r = (i + k) % 3 ? 0.028 : 0.058
        oval(x + du, y - 0.048, d + dv, r, r * 1.12, r, lights[(k * 2 + i) % lights.length])
      }
    }
  }
  for (let i = 0; i < 5; i++) {
    const a = i * 2 * Math.PI / 5
    box(x + Math.sin(a) * 0.064, 2.108 + Math.cos(a) * 0.064, d, 0.065, 0.179, 0.055, lights[0], 0, 0, -a)
  }
  oval(x, 2.108, d - 0.034, 0.065, 0.065, 0.034, lights[1])
  const u = x - 0.185, z = d - 0.43, red = 0xb6232b
  cylinder(u, 0.018, z, 0.195, 0.03, enamel)
  oval(u, 0.278, z, 0.158, 0.292, 0.139, enamel)
  oval(u, 0.61, z, 0.109, 0.121, 0.104, 0xeab88e)
  oval(u, 0.521, z - 0.076, 0.1, 0.121, 0.068, enamel)
  cylinder(u, 0.725, z, 0.098, 0.094, red)
  cylinder(u, 0.689, z, 0.124, 0.04, enamel)
  for (const s of [-1, 1]) {
    oval(u + s * 0.037, 0.632, z - 0.098, 0.01, 0.01, 0.01, iron)
    oval(u + s * 0.14, 0.405, z, 0.053, 0.132, 0.065, enamel, 0, s * 0.38)
  }
  oval(u + 0.163, 0.187, z - 0.063, 0.083, 0.13, 0.088, red)
}

export function apartment(root, surface) {
  const lights = { flatDay: { value: 1 }, shadeMap: { value: floorShade(surface) } }
  lights.shadeMap.value.wrapS = lights.shadeMap.value.wrapT = T.RepeatWrapping
  const map = flatPaint(surface)
  const kit = fittings(root, map, lights, textiles(surface))
  shell(kit)
  kitchen(kit)
  lounge(kit)
  study(kit)
  tvCabinet(kit, surface)
  bathroom(kit)
  kit.finish()
  const showWindows = flatWindows(root, group => fittings(group, map, lights, kit.fabric.map), kit.veils)
  const tree = new T.Group(), ficus = new T.Group()
  root.add(tree, ficus)
  return state => {
    tree.visible = state.season === 3
    ficus.visible = !tree.visible
    const corner = tree.visible ? tree : ficus
    if (!corner.children.length) {
      const plants = fittings(corner, map, lights, kit.fabric.map)
      if (tree.visible) winter(plants)
      else plant(plants, 2.52, 0, 7.521, 1.42)
      plants.finish()
    }
    showWindows(state)
    lights.flatDay.value = { night: 0, evening: 0.36, morning: 0.67 }[state.timeOfDay] ?? 1
  }
}
