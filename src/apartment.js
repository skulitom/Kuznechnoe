import * as T from 'three'
import { batch } from './shopBatch.js'
import { flatHeight as H, flatEntry, furniture, walls, openings, rooms, roomAt, yardWindows, cactusWindow } from './flatPlan.js'
import { fabrics, weaves } from './flatFabrics.js'
import { kitchen } from './flatKitchen.js'
import { cloth, flatPaint } from './flatPaint.js'
import { armchair, bedrooms, books, chair, entrance, livingRoom } from './flatRooms.js'
import { softShapes } from './flatSoft.js'
import { study } from './flatStudy.js'
import { prints, textiles } from './flatTextiles.js'
import { tvCabinet } from './tvCabinet.js'
import { flatWindows, pane, rearWindow } from './flatWindows.js'

const enamel = 0xfff7df, brass = 0xd69a45, iron = 0x393334, skirting = 0xb27c4c, dark = 0x583126,
  birch = 0xc18851, plaster = 0xefe1bb, steel = 0xa5adae, blue = 0x476b81
const half = Math.PI / 2
// Wallpaper by room. Both sides of a partition keep their own colour.
const papers = { hall: 0xe5d8bf, passage: 0xe5d8bf, living: 0xc9d9c7, cactus: 0xf2ddd6, nyusha: 0xcfe0d3,
  computer: 0xf3e0b0, kitchen: 0xe9e4b6 }

// Papers by relief, as the shader sees their hue: green and blue over red.
// The batch shades box faces a touch warm, which takes 2.5% off the blue.
const hues = Object.fromEntries(Object.entries({ 1: ['hall'], 2: ['nyusha'], 3: ['cactus'], 4: ['living', 'computer', 'kitchen'] })
  .map(([kind, names]) => [kind, names.map(name => {
    const { r, g, b } = new T.Color(papers[name])
    return `vec2(${(g / r).toFixed(4)},${(0.975 * b / r).toFixed(4)})`
  })]))

// Linoleum by room, under the rugs. The study has patterned flagstones.
const floors = { hall: 0x8d8171, foyer: 0x8d8171, passage: 0x8d8171, living: 0xb89f8a, cactus: 0xb8a07e,
  nyusha: 0xab9079, kitchen: 0xa06a45 }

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
    // channel, and small pearly flakes for the hall in the blue one. Only
    // the red channel is used for the floor contact shadow.
    const pixels = g.getImageData(0, 0, 256, 512)
    const { sin, abs, min, max, PI } = Math
    let seed = 89
    for (let i = 1; i < pixels.data.length; i += 4) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      pixels.data[i] = seed >>> 24
      const u = (((i >> 2) % 256) * PI) / 128, v = ((i >> 10) * PI) / 128
      const curl = sin(11 * u + 2.3 * sin(9 * v + 1.7 * sin(5 * u)) + 1.4 * sin(7 * u - 8 * v))
      const flake = sin(10 * u + 2 * sin(8 * v)) * sin(11 * v + 2.1 * sin(9 * u + sin(4 * v)))
      const rim = 1 - min(1, abs(flake - 0.16) / 0.13)
      pixels.data[i + 1] = 118 + 62 * min(1, max(0, flake * 3 - 0.4)) + 26 * curl - 34 * rim
    }
    g.putImageData(pixels, 0, 0)
  }, { willReadFrequently: true })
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
        #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
        // Raised wallpapers, told apart by the hue of the paper: pearly flakes
        // in the hall, combed swirls in Nyusha's room, a woven grid by the
        // cacti and a faint relief elsewhere. Painted wood stays smooth.
        vec2 hue=vColor.gb/max(vColor.r,.001);
        float relief=${Object.entries(hues).map(([kind, list]) => list.map(q => `distance(hue,${q})<.012`).join(' || ') + ` ? ${kind}.`).join(' : ')} : 0.;
        if(relief>0. && p.y>.12 && p.y<2.61) {
          vec2 wallUV=vec2(p.x+p.z,p.y*.5);
          shade*=.985+.05*(texture2D(shadeMap,wallUV*.74).g-.35);
          if(relief==3.) {
            vec2 mesh=vec2(p.x+p.z,p.y)*46.;
            vec2 line=abs(fract(mesh)-.5);
            float fade=1.-smoothstep(.2,.6,max(fwidth(mesh.x),fwidth(mesh.y)));
            shade*=1.+fade*(.085*smoothstep(.32,.5,max(line.x,line.y))-.03);
          } else {
            vec2 fine=relief==2. ? vec2(1.5,.8) : vec2(1.3);
            float depth=relief==1. ? .3 : relief==2. ? .27 : .07;
            shade*=1.+depth*(texture2D(shadeMap,wallUV*fine).b-.5);
          }
        }
        #endif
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

function fittings(root, { map, textile, weave }, lights, detail) {
  // The live scene captures the shader and its cache key on childadded.
  // Finish the room lighting first, so a nearby shop can't share this program.
  const fixtures = new T.Group()
  const b = batch(fixtures, detail)
  const { cylinder, produce: oval, panel, sheet, label } = b
  const paint = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  const fabric = new T.MeshBasicMaterial({ map: textile, vertexColors: true, side: T.DoubleSide })
  const woven = new T.MeshBasicMaterial({ map: weave, vertexColors: true, side: T.DoubleSide, alphaTest: 0.5 })
  const ink = key => weaves[key] ? woven : prints[key] ? fabric : paint
  const uv = key => {
    if (weaves[key]) return weaves[key]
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
  // Rugs and floor coverings, evenly lit. A floor repeats at its own scale.
  function mat(key, x, y, d, w, l, tint, size) {
    const stops = n => (size ? [...Array.from({ length: Math.ceil(n / size - 1e-6) }, (_, i) => i * size), n] : [0, n])
    sheet(ink(key), stops(l).map(v => stops(w).map(u => [x - w / 2 + u, y, d + l / 2 - v])), { uv: uv(key), color: tint, size })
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
  const print = key => [ink(key), uv(key)]
  return { ...b, ...softShapes({ sheet, print, rod, oval }), oval, face, top, mat, rod, print, finish, fabric }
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
  box(x - 0.096, sill, d, 0.295, 0.06, width + 0.133, enamel)

  const rail = rooms.cactus[2] - 0.216
  cylinder(rail, 2.46, d, 0.019, width + 0.67, brass, half)
  for (const sign of [-1, 1]) {
    const u = d + sign * (width / 2 + 0.253)
    cylinder(rail + 0.083, 2.46, u, 0.013, 0.168, brass, 0, half)
    kit.oval(rail, 2.46, u + sign * 0.082, 0.036, 0.036, 0.046, brass)
  }
  // Flowered drapes stand clear of the sash. Behind them a frill covers the
  // rings, and the long net hangs past the sill beside the opening casement.
  kit.drape('damask', [rail - 0.05, r - 0.075], [rail - 0.05, r + 0.27], 2.44, 1.03, { folds: 5, depth: 0.024 })
  kit.drape('damask', [rail - 0.05, l - 0.27], [rail - 0.05, l + 0.05], 2.44, 0.8, { folds: 5, depth: 0.024 })
  const net = kit.sheer
  kit.drape('greek', [rail, l + 0.09], [rail, l + 0.72], 2.43, 0.3, { folds: 9, depth: 0.011, map: net })
  kit.drape('frill', [rail - 0.02, l - 0.06], [rail - 0.02, r + 0.06], 2.47, 2.265, { folds: 26, depth: 0.009, map: net, flare: 0 })
}

function shell(kit) {
  const { box, face, top, cylinder, oval, panel } = kit
  const glass = kit.glass = pane()
  kit.sheer = new T.MeshBasicMaterial({ map: kit.weave, vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })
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
    if (wet || name === 'balcony') top(wet ? 'mosaic' : 'oak', (left + r) / 2, 0, d, r - left, b - a, wet ? 0xfff4ed : 0xd7c7b9)
    else if (name === 'computer') kit.mat('stones', x, 0, d, r - l, b - a, 0xd9cfc6)
    else kit.mat('lino', (left + r) / 2, 0, d, r - left, b - a, floors[name], 1.3)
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
    const inner = vertical && at === 0
    // Paper each face of the partition with the colour of its own room.
    const papered = (low, high, y, h, t) => {
      const cuts = [...new Set(Object.values(rooms).flatMap(q => (vertical ? [q[1], q[3]] : [q[0], q[2]])))]
        .filter(v => v > low + 0.03 && v < high - 0.03).sort((u, v) => u - v)
      for (const side of inner ? [1] : [-1, 1]) {
        let from = low, last
        for (const to of [...cuts, high]) {
          const u = (from + to) / 2, v = at + side * 0.12
          const color = papers[vertical ? roomAt(v, u) : roomAt(u, v)] ?? plaster
          const next = cuts.find(q => q > to - 1e-9 && q > to)
          const beyond = to === high ? undefined : (to + (next ?? high)) / 2
          const following = beyond === undefined ? undefined : papers[vertical ? roomAt(v, beyond) : roomAt(beyond, v)] ?? plaster
          if (last === undefined) last = from
          from = to
          if (following === color) continue
          const m = (last + to) / 2, l = to - last
          last = undefined
          if (inner) box(lining, y, m, t + 0.023, h, l, color)
          else if (vertical) box(at + (side * t) / 4, y, m, t / 2, h, l, color)
          else box(m, y, at + (side * t) / 4, l, h, t / 2, color)
        }
      }
    }
    // Butt the two runs at the projecting foyer corner. Continue the
    // hallway plaster, skirting and cornice around the short return.
    const corner = rooms.foyer[2], turn = rooms.hall[3]
    const wall = (low, high, y, h, t, c) => {
      if (!vertical && at === turn && a === corner) low = corner - t / 2
      if (vertical && at === corner && a === turn) {
        const end = turn + t / 2
        box(at, y, (end + loungeFront) / 2, t, h, loungeFront - end, c ?? papers.hall)
        low = loungeFront
      }
      if (c === undefined) return papered(low, high, y, h, t)
      const m = (low + high) / 2,
        l = high - low
      if (vertical) box(inner ? lining : at, y, m, inner ? t + 0.023 : t, h, l, c)
      else box(m, y, at, l, h, t, c)
    }
    // Fit the lintel flush with the plaster and continue the ceiling trim.
    const inset = 0.004
    if (hinge != null) {
      wall(a, b, (head + H) / 2, H - head, 0.1)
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
      wall(a, b, sill / 2, sill, 0.1)
      wall(a, b, (head + H) / 2, H - head, 0.1)
      for (const [u, v] of [
        [a, l],
        [r, b],
      ])
        wall(u, v, y, height, 0.1)
      if (side) bedroomWindow(kit, glass)
      else box(x, sill, at + (yard ? 0.01 : -0.04), r - l + 0.16, 0.06, 0.18, enamel)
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
        for (const [h, tall] of [[sill + 0.052, 0.064], [head - 0.042, 0.084]]) box(x, h, d, yard.width - 0.064, tall, 0.097, enamel)
        // Paint the soffit lighter than its angle would, like the frame below.
        box(x, head - 0.006, at, r - l, 0.012, 0.112, new T.Color(0xf4efe4).multiplyScalar(1.6))
        // Low cast-iron radiator under the sill.
        for (let i = -6; i <= 6; i++) box(x + i * 0.084, 0.443, at + 0.112, 0.067, 0.549, 0.108, 0xede6d6)
        for (const h of [0.201, 0.671]) cylinder(x, h, at + 0.115, 0.026, 1.24, steel, 0, half)
      }
    } else wall(a, b, H / 2, H, 0.1)
    // Terminate inside the jambs, clear of the plaster end caps.
    wall(a + 0.008, b - 0.008, 0.043, 0.084, 0.144, skirting)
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
    bar(middle, 0.009, 0, w - 0.067, 0.018, 0.107, 0x86613f)
    if (!leaf) continue
    const piece = (u, y, v, width, h, depth, c) =>
      leaf.vertical
        ? box(leaf.at + v, y, leaf.hinge + u, depth, h, width, c)
        : box(leaf.hinge + u, y, leaf.at + v, width, h, depth, c)
    const v = (leaf.swing * w) / 2
    // Keep the leaf clear of the brass threshold and adjacent rugs.
    piece(0, 1.036, v, 0.045, 2.022, w - 0.024, 0xefece5)
    // Plain gloss leaves. Only the kitchen door has a glazed upper half.
    const glazed = at === rooms.kitchen[3], reach = w - 0.25
    if (glazed) for (const s of [-1, 1]) {
      piece(s * 0.0235, 1.46, v, 0.003, 0.88, reach, 0x6f8288)
      for (const y of [1.02, 1.9]) piece(s * 0.025, y, v, 0.009, 0.022, reach + 0.022, 0xfaf8f2)
      for (const q of [-1, 1]) piece(s * 0.025, 1.46, v + (q * reach) / 2, 0.009, 0.88, 0.022, 0xfaf8f2)
    }
    if (glazed) face('coral', leaf.hinge - 0.027, 1.48, leaf.at + v, w - 0.28, 0.84, -1, 0)
    for (const s of [-1, 1]) {
      piece(s * 0.024, 0.966, 1.76 * v, 0.007, 0.141, 0.044, steel)
      piece(s * 0.047, 0.968, 1.76 * v, 0.078, 0.038, 0.042, iron)
      piece(s * 0.086, 0.968, 1.65 * v, 0.027, 0.03, 0.145, steel)
    }
  }
  kit.veils = []
  const sheer = new T.MeshBasicMaterial({
    map: kit.fabric.map,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  // Bronze panels in the lounge, rust damask in the study and the printed
  // yellow curtains of the kitchen. Each is [cloth, folds, from, to, hem].
  for (const [x, d, w, panels] of [
    [1.54, 7.94, 3, [['drape', 7, 0.02, 0.69, 0.05, 0x9f8468], ['drape', 7, 2.4, 3.08, 0.05, 0x9f8468]]],
    [4.98, -4.239, 2.5, [['brocade', 6, 3.72, 4.27, 0.045], ['brocade', 6, 5.7, 6.24, 0.045]]],
    [1.7, -5.175, 2.06, [['suns', 2, 0.76, 0.935, 0.05], ['suns', 6, 2.16, 2.72, 0.05]]],
  ]) {
    const front = d < 0 ? 1 : -1
    cylinder(x, 2.46, d, 0.018, w + 0.1, iron, 0, half)
    for (const s of [-1, 1]) oval(x + s * (w / 2 + 0.06), 2.46, d, 0.034, 0.03, 0.03, iron)
    if (x !== 1.7) {
      // Plain tulle: to the floor in the lounge, to the desk in the study.
      const net = d < 0 ? 2.255 : 2.56, low = d < 0 ? 0.835 : 0.07, h = 2.405 - low, y = low + h / 2
      kit.label(sheer, x + net * 0.193, y, d - front * 0.068, net * 0.385, h, 0, front, prints.voile)
      kit.veils.push({ name: front < 0 ? 'living' : 'computer', map: sheer.map, x: x - net * 0.193, y,
        d: d - front * 0.068, w: net * 0.385, h, front, uv: prints.voile })
    }
    for (const [key, folds, from, to, hem, tint] of panels) {
      // Run the cloth so that its face looks into the room.
      const [u, v] = front > 0 ? [to, from] : [from, to]
      const width = Math.abs(to - from)
      kit.drape(key, [u, d], [v, d], 2.43, hem, { folds, depth: 0.032, tint, part: key === 'suns' ? [0, Math.min(1, width * 1.7)] : [0, 1] })
      for (let i = 0; i <= folds; i++) cylinder(from + (width * i) / folds, 2.445, d, 0.024, 0.009, iron, 0, half)
    }
  }
}

function plant({ lathe, board, oval, rod }, x, y, d, size, cactus = false) {
  const r = size * (cactus ? 0.17 : 0.13)
  const soil = y + r * 1.55
  const clay = cactus ? 0xb8643e : enamel
  lathe(x, y, d, [[r * 0.92, r * 1.62], [r * 1.14, r * 1.7], [r * 1.14, r * 1.35], [r, r * 1.33], [r * 0.74, 0]], clay, { segments: 16 })
  board(x, soil, d, r * 0.95, r * 0.95, 0.006, dark, 14)
  if (cactus) {
    // Ribbed columns, or a round spiny ball for every other pot.
    const k = Math.round((x + d) * 50) % 3
    if (k) {
      const h = r * (k === 1 ? 3.6 : 2.7)
      lathe(x, soil, d, [[0, h], [r * 0.36, h * 0.95], [r * 0.56, h * 0.75], [r * 0.6, h * 0.4], [r * 0.48, 0]], 0x4a7d4c, { segments: 14 })
      for (let i = 0; i < 9; i++) {
        const a = i * 0.698
        rod(x + r * 0.58 * Math.cos(a), soil, d + r * 0.58 * Math.sin(a), 0, h * 0.86, 0, r * 0.09, 0x6b9a58)
      }
      for (const side of [-1, 1]) oval(x + side * r * 0.78, soil + r * (1.1 + side * 0.3), d, r * 0.3, r * 0.75, r * 0.3, 0x5d8d50, 0, -side * 0.4)
    } else {
      oval(x, soil + r * 0.75, d, r * 0.86, r * 0.84, r * 0.86, 0x5d8a55)
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4, q = Math.sqrt(i / 26) * 0.94, h = Math.sqrt(1 - q * q)
        oval(x + r * 0.87 * q * Math.cos(a), soil + r * (0.75 + 0.85 * h), d + r * 0.87 * q * Math.sin(a), r * 0.05, r * 0.05, r * 0.05, 0xf2ecd2)
      }
      for (let i = 0; i < 5; i++) oval(x + r * 0.16 * Math.cos(i * 1.26), soil + r * 1.68, d + r * 0.16 * Math.sin(i * 1.26), r * 0.13, r * 0.08, r * 0.13, 0xe0678f)
    }
    return
  }
  // Arching stems with pairs of broad leaves.
  const greens = [0x497136, 0x73953e, 0x3c6430, 0x5d8439]
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4, lean = size * (0.1 + 0.05 * (i % 3)), h = size * (0.62 + 0.09 * ((i * 5) % 4))
    let [u, v, w] = [x, soil, d]
    for (let k = 1; k <= 5; k++) {
      const t = k / 5, U = x + lean * t * t * Math.cos(a) * 2, V = soil + h * (1.25 * t - 0.25 * t * t), W = d + lean * t * t * Math.sin(a) * 2
      rod(u, v, w, U - u, V - v, W - w, 0.0045, 0x567a39)
      if (k > 1) for (const s of [-1, 1]) {
        const b = a + s * 1.1, q = size * 0.062
        oval(U + q * Math.cos(b), V + 0.01, W + q * Math.sin(b), size * 0.078, size * 0.014, size * 0.036, greens[(i + k) % 4], -0.35 * Math.sin(b), 0.35 * Math.cos(b))
      }
      ;[u, v, w] = [U, V, W]
    }
  }
}

function lounge(kit) {
  entrance(kit)
  livingRoom(kit, plant)
  bedrooms(kit, plant)
  plant(kit, 5.75, 0, 7.58, 1.15)
  // Leave the middle of the balcony sill clear for the window that opens.
  for (let i = 0; i < 3; i++) plant(kit, 3.66 + i * 0.22, 0.95, 8.02, 0.43, true)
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

// A fir with loose tiers of boughs, glass balls, clear bulbs and a silver
// topper. Ded Moroz stands in front, between the desk and the bookcase.
function winter(kit) {
  const { cylinder, rod, oval, lathe, sheet, print, face } = kit
  const [l, a, r, b] = furniture.corner, x = (l + r) / 2 + 0.05, d = (a + b) / 2 + 0.03
  const { sin, cos, PI, hypot } = Math
  const [needles, uv] = print('bough')
  const glow = c => new T.Color(c).multiplyScalar(2.4)
  const u = x - 0.37, z = d - 0.37
  cylinder(x, 0.76, d, 0.022, 1.5, dark)
  lathe(x, 0, d, [[0.05, 0.1], [0.2, 0.07], [0.22, 0]], 0x8f2a2a)
  lathe(x, 0.3, d, [[0.006, 1.3], [0.045, 0.98], [0.15, 0.24], [0.12, 0.02], [0, 0]], 0x0d2316, { segments: 12 })
  // Height and spread from the lowest tier to the tip.
  const tier = t => [0.36 + 1.24 * t, 0.44 * (1 - t) ** 0.85 + 0.1]
  const tiers = 12
  for (let i = 0; i < tiers; i++) {
    const [y, size] = tier(i / (tiers - 1)), n = Math.round(12 - 0.55 * i)
    for (let k = 0; k < n; k++) {
      const angle = i * 1.1 + (k * 2 * PI) / n + 0.2 * sin(i * 7 + k * 3)
      const c = cos(angle), s = sin(angle), long = size * (0.9 + 0.2 * sin(k * 5 + i * 3)), wide = 0.12 + size * 0.45
      const lift = 0.035 * sin(k * 3.1 + i * 2)
      const point = (p, q) => [
        x + c * long * p - s * wide * q * (0.55 + 0.45 * p), y + 0.1 + lift - 0.3 * long * p - 0.1 * p * p + 0.05 * p ** 4 - 0.05 * Math.abs(q) * wide * 4 * p,
        d + s * long * p + c * wide * q * (0.55 + 0.45 * p),
      ]
      sheet(needles, [0.5, 0, -0.5].map(q => [0.04, 0.4, 0.75, 1.06].map(p => point(p, q))), {
        uv, color: [0xe4efe0, 0xc2d3bf, 0xd4e2cf][(i + k) % 3], shade: (_, q) => 0.5 + 0.17 * q,
      })
    }
  }
  const free = (X, Y, D, q) => Y > 0.8 || hypot(X - u, D - z) > 0.17 + q
  const balls = [0xd3a03c, 0xd3d6da, 0xb8262f, 0xf0ede4, 0xc03c7c, 0x9a6230, 0xd3d6da]
  for (let i = 0; i < 30; i++) {
    const t = ((i + 0.5) / 30) ** 1.15 * 0.93, angle = i * 2.4, [y, size] = tier(t), q = 0.023 + 0.009 * (i % 3)
    const X = x + size * 0.93 * cos(angle), Y = y - 0.04 - 0.16 * size, D = d + size * 0.93 * sin(angle)
    if (!free(X, Y, D, q)) continue
    oval(X, Y, D, q, q * (i % 5 === 4 ? 1.35 : 1), q, balls[i % 7])
    cylinder(X, Y + q, D, 0.006, 0.014, 0xe3c987)
  }
  // Clear bulbs in white holders wind down from the star.
  for (let i = 0; i <= 44; i++) {
    const t = i / 44, angle = t * 31, [y, size] = tier(0.96 - 0.94 * t), X = x + size * sin(angle), Y = y - 0.02 - 0.24 * size, D = d + size * cos(angle)
    if (!free(X, Y, D, 0.02)) continue
    rod(X, Y, D, 0, 0.03, 0, 0.005, 0xf4f1e6)
    oval(X, Y - 0.01, D, 0.01, 0.018, 0.01, glow([0xfff0c4, 0xfff0c4, 0xffd27a][i % 3]))
  }
  // Red star facing the room, a gilt clock below it and silver rain on top.
  const way = [-0.74, -0.67], side = [0.67, -0.74]
  const at = (f, s) => [x + way[0] * f + side[0] * s, d + way[1] * f + side[1] * s]
  const [cx, cd] = at(0.19, 0)
  oval(cx, 1.3, cd, 0.028, 0.05, 0.028, 0xc79636)
  face('dial', cx + way[0] * 0.029, 1.3, cd + way[1] * 0.029, 0.085, 0.085, ...way)
  const top = 1.64, [sx0, sd0] = at(0.07, 0)
  const star = Array.from({ length: 11 }, (_, i) => {
    const q = i % 2 ? 0.05 : 0.12, p = (i * PI) / 5
    return [sx0 + side[0] * q * sin(p), top + q * cos(p), sd0 + side[1] * q * sin(p)]
  })
  for (const f of [0.03, -0.03]) {
    const heart = [sx0 + way[0] * f, top, sd0 + way[1] * f]
    sheet(kit.glaze, [star, star.map(() => heart)], { color: glow(0xc9202c), shade: (_, j) => (j % 2 ? 0.62 : 1) })
  }
  lathe(x, 1.58, d, [[0.012, 0.27], [0.034, 0.22], [0.026, 0.16], [0.056, 0.09], [0.06, 0.03], [0.03, 0]], 0x8f959c, { segments: 9 })
  for (let i = 0; i < 90; i++) {
    // Strips of tinsel start on the topper, stand off it and curl down.
    const p = i * 2.4, t = i / 90, y = 1.86 - 0.22 * t, q = 0.02 + 0.045 * t, c = cos(p), s = sin(p), out = 0.03 + 0.022 * sin(i * 1.7)
    const tone = [0xf4f7f9, 0xb9bfc6, 0xdde2e7][i % 3], bend = 0.03 * sin(i * 2.9)
    const mid = [out * c - bend * s, 0.012 + 0.012 * sin(i), out * s + bend * c]
    rod(x + q * c, y, d + q * s, ...mid, 0.0017, tone)
    rod(x + q * c + mid[0], y + mid[1], d + q * s + mid[2], 0.3 * mid[0], -0.045 - 0.02 * sin(i * 1.1), 0.3 * mid[2], 0.0017, tone)
  }

  // White coat and shawl, long beard and a round red cap, a silver sheaf in
  // his arm, a staff, and a sack at his side.
  const red = 0xb3242c, wool = 0xfbf8ef, snow = 0xffffff
  const by = (f, s) => [u + way[0] * f + side[0] * s, z + way[1] * f + side[1] * s]
  const dab = (f, s, y, rx, ry, c) => { const [X, D] = by(f, s); oval(X, y, D, rx, ry, rx, c) }
  const stick = (f, s, y, F, S, Y, w, c) => { const [X, D] = by(f, s), [U, V] = by(F, S); rod(X, y, D, U - X, Y - y, V - D, w, c) }
  lathe(u, 0, z, [[0.07, 0.52], [0.115, 0.46], [0.128, 0.36], [0.135, 0.22], [0.155, 0.05], [0.155, 0]], wool)
  lathe(u, 0, z, [[0.14, 0.066], [0.172, 0.052], [0.178, 0.028], [0.165, 0.004]], snow)
  dab(0, 0, 0.585, 0.077, 0.086, 0xeab88e)
  for (const [y, f, w, h] of [[0.53, 0.05, 0.06, 0.06], [0.455, 0.075, 0.056, 0.085], [0.38, 0.1, 0.037, 0.07]]) dab(f, 0, y, w, h, snow)
  for (const s of [-1, 1]) {
    // Hair falls onto the shawl at either side of the face.
    for (const [y, q, w, h] of [[0.6, 0.074, 0.03, 0.06], [0.53, 0.088, 0.04, 0.062], [0.46, 0.1, 0.05, 0.06]]) dab(0.012, s * q, y, w, h, wool)
    dab(0.072, s * 0.028, 0.548, 0.024, 0.013, snow)
    dab(0.072, s * 0.03, 0.602, 0.008, 0.009, iron)
    dab(0.07, s * 0.032, 0.622, 0.014, 0.006, snow)
    stick(0.01, s * 0.11, 0.43, 0.085, s * 0.12, 0.285, 0.034, wool)
    dab(0.092, s * 0.122, 0.275, 0.032, 0.034, snow)
  }
  dab(0.084, 0, 0.58, 0.014, 0.013, 0xd98c72)
  lathe(u, 0.612, z, [[0, 0.1], [0.045, 0.097], [0.074, 0.076], [0.084, 0.03]], red)
  lathe(u, 0.61, z, [[0.078, 0.066], [0.099, 0.052], [0.103, 0.028], [0.096, 0.006], [0.07, 0]], snow)
  for (let i = 0; i < 16; i++) stick(0.125, 0.1, 0.27, 0.13 + 0.016 * sin(i * 2), -0.05 - 0.013 * i, 0.44 - 0.006 * i, 0.0024, i % 3 ? 0xc3c7d2 : 0xeef0f6)
  stick(0.14, 0.17, 0.0, 0.1, 0.125, 0.42, 0.009, 0xf3efe2)
  const [sx, sd] = by(0.09, -0.16)
  lathe(sx, 0.05, sd, [[0.012, 0.25], [0.034, 0.225], [0.02, 0.2], [0.066, 0.13], [0.074, 0.06], [0.05, 0]], red)
}

function cornerFicus(kit) {
  const [l, a, r, b] = furniture.corner, x = (l + r) / 2, d = (a + b) / 2
  kit.lathe(x, 0, d, [[0.18, 0.33], [0.195, 0.32], [0.195, 0.28], [0.13, 0]], 0xa4603c)
  kit.board(x, 0.3, d, 0.176, 0.176, 0.01, dark)
  kit.ficus(x, 0.3, d, 1.75, 0.48, { count: 170, from: 0.2, limits: [[2.16, 3.12], [2.08, 3.12]] })
}

export function apartment(root, surface) {
  const lights = { flatDay: { value: 1 }, shadeMap: { value: floorShade(surface) } }
  lights.shadeMap.value.wrapS = lights.shadeMap.value.wrapT = T.RepeatWrapping
  const cloth = textiles(surface), covers = fabrics(surface)
  const maps = { map: flatPaint(surface), textile: cloth.map, weave: covers.map }
  const kit = fittings(root, maps, lights, { sides: 12, ball: [10, 7] })
  Object.assign(kit, { weave: maps.weave, chair })
  shell(kit)
  kitchen(kit)
  lounge(kit)
  study(kit, { books, armchair })
  tvCabinet(kit, surface)
  bathroom(kit)
  kit.finish()
  const showWindows = flatWindows(root, group => fittings(group, maps, lights), kit.veils)
  const tree = new T.Group(), ficus = new T.Group()
  root.add(tree, ficus)
  // The two sheets take over a second to paint, so that is left until there
  // is time. Returns the textures to send again.
  function* paint() {
    for (const { map, steps } of [cloth, covers]) {
      if (steps) yield* steps
      map.needsUpdate = true
    }
    return [cloth.map, covers.map]
  }
  function update(state) {
    tree.visible = state.season === 3
    ficus.visible = !tree.visible
    const corner = tree.visible ? tree : ficus
    if (!corner.children.length) {
      const plants = fittings(corner, maps, lights)
      if (tree.visible) winter(plants)
      else cornerFicus(plants)
      plants.finish()
    }
    showWindows(state)
    lights.flatDay.value = { night: 0, evening: 0.36, morning: 0.67 }[state.timeOfDay] ?? 1
  }
  return Object.assign(update, { painting: paint() })
}
