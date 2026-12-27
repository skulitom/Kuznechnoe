import { candles } from './candles.js'
import * as T from 'three'
import { atOnce, stepwise } from './frameBudget.js'
import { batch } from './shopBatch.js'
import { cullByBox } from './spatialBatches.js'
import { bathroom, curtain, toilet } from './flatBath.js'
import { flatHeight as H, flatEntry, balconyPlant, ficus as loungePlant, radiatorFin, winterTree, walls, openings, rooms, roomAt, yardWindows, cactusWindow } from './flatPlan.js'
import { fabrics, weaves } from './flatFabrics.js'
import { kitchen, passage } from './flatKitchen.js'
import { cloth, flatPaint } from './flatPaint.js'
import { armchair, bedrooms, books, chair, entrance, livingRoom } from './flatRooms.js'
import { softShapes } from './flatSoft.js'
import { floorShade } from './flatShade.js'
import { study, studyBedding } from './flatStudy.js'
import { prints, textiles } from './flatTextiles.js'
import { tiles, wetPatterns } from './flatTiles.js'
import { tvCabinet } from './tvCabinet.js'
import { flatWindows, pane, rearWindow } from './flatWindows.js'
import { sofaCushions } from './fortView.js'
import { teaThings } from './teaView.js'
import { kitchenStoreModel } from './kitchenStoreModel.js'
import { waterThings } from './waterView.js'
import { flatLight, flatLightGLSL, survey } from './flatLight.js'
import { lamps } from './flatLamps.js'

const enamel = 0xfff7df, brass = 0xd69a45, iron = 0x393334, skirting = 0xb27c4c, dark = 0x583126,
  birch = 0xc18851, plaster = 0xefe1bb, steel = 0xa5adae
const half = Math.PI / 2
// Wallpaper by room. Both sides of a partition keep their own colour.
const papers = { hall: 0xe7dcc7, passage: 0xbca492, toilet: 0xe2c698, living: 0xcfdcd6, cactus: 0xf2ddd6, nyusha: 0xd0dfca,
  computer: 0xf3e6cb, kitchen: 0xdde6bd }

// Papers by relief, as the shader sees their hue: green and blue over red.
// The batch shades box faces a touch warm, which takes 2.5% off the blue.
const hues = Object.fromEntries(Object.entries({ 1: ['hall'], 2: ['nyusha'], 3: ['cactus'], 4: ['living', 'computer', 'kitchen', 'toilet'], 5: ['passage'] })
  .map(([kind, names]) => [kind, names.map(name => {
    const { r, g, b } = new T.Color(papers[name])
    return `vec2(${(g / r).toFixed(4)},${(0.975 * b / r).toFixed(4)})`
  })]))

// Linoleum by room, under the rugs. The study has patterned flagstones.
const floors = { hall: 0x8d8171, foyer: 0x8d8171, passage: 0x8d8171, toilet: 0xf8f4ec, living: 0xb89f8a, cactus: 0xb8a07e,
  nyusha: 0xab9079, kitchen: 0xa06a45 }

// Light comes from the lamps that are on, from the windows and, on a clear day, from the sun
// itself. Jambs, ceilings and furniture get a soft contact shadow. `bulb` is 1 for
// what shines while the lamp of its room is on, and 2 for what always does.

function lighting(material, lights, bulb = 0) {
  material.userData.cabin = true
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, lights, { flatBulb: { value: bulb } })
    shader.vertexShader = 'varying vec3 vFlat;\n' + shader.vertexShader.replace('#include <project_vertex>', `
      #ifdef USE_INSTANCING
        vFlat = (instanceMatrix * vec4(transformed,1.)).xyz;
      #else
        vFlat = transformed;
      #endif
      #include <project_vertex>
    `)
    shader.fragmentShader = 'varying vec3 vFlat; uniform sampler2D shadeMap;\n' + flatLightGLSL.head +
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
        // The partitions around the bathroom and the toilet.
        if(leftSide && p.z<-.62 && p.z>-3.16) {
          side=min(side,abs(p.x-${rooms.bath[2]}));
          if(p.x<${rooms.bath[2]}) ends=min(ends,abs(p.z+${-rooms.bath[3]}));
        }
        if(p.z>front) ends=min(ends, leftSide ? abs(p.z-8.16) : min(abs(p.z-6.8),abs(p.z-4.)));
        float shade=.65+.35*smoothstep(.0,.34,min(p.y,${H}-p.y));
        if(p.y<.04 || p.y>${H}-.04) shade=.72+.28*smoothstep(.0,.38,min(side,ends));
        else shade*=.8+.2*smoothstep(.0,.25,max(side,ends));
        if(p.y<.04) shade*=texture2D(shadeMap,(vec2(30.,202.)+p.xz*34.)/vec2(256.,512.)).r;
        #if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
        // Raised wallpapers, told apart by the hue of the paper: fine squiggles
        // in the hall, combed swirls in Nyusha's room, a woven grid by the
        // cacti, brown grit in the passage and a faint relief elsewhere. Painted wood stays smooth.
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
          } else if(relief==5.) {
            float fine=texture2D(shadeMap,wallUV*1.37).g, grit=.6*texture2D(shadeMap,wallUV*.83).g+.4*texture2D(shadeMap,wallUV*.47+.37).g;
            shade*=1.2-.3*smoothstep(.2,.75,fine)-.3*smoothstep(.4,.72,grit);
          } else if(relief==1.) {
            // Pearly squiggles with ochre hollows between them.
            float curl=texture2D(shadeMap,wallUV*1.7).b, hollow=smoothstep(.46,.2,curl);
            shade*=1.+.1*smoothstep(.5,.8,curl)-.1*hollow;
            outgoingLight*=mix(vec3(1.),vec3(1.,.96,.88),hollow);
          } else {
            shade*=1.+(relief==2. ? .3 : .06)*(texture2D(shadeMap,wallUV*(relief==2. ? .86 : 1.3)).b-.5);
          }
        }
        #endif
        ${flatLightGLSL.body}
        if(flatBulb<.5) outgoingLight*=shade*lit;
        else if(flatBulb<1.5) outgoingLight*=mix(.5*lit,vec3(1.),field.a);
        #include <opaque_fragment>
      `)
  }
}

function fittings(root, { map, textile, weave, glaze }, lights, detail, pending) {
  // The live scene captures the shader and its cache key on childadded.
  // Finish the room lighting first, so a nearby shop can't share this program.
  const fixtures = new T.Group()
  const b = batch(fixtures, detail), fine = batch(fixtures, { sides: 32, ball: [22, 15] })
  const { panel, label } = b
  // The small round fittings and curved surfaces span the entire flat.
  // Group the fixed ones on either side of the hall, keeping each piece
  // whole. A piece crossing a partition extends its own batch's bounds.
  const sections = pending ? Array.from({ length: 6 }, () => batch(fixtures, detail)) : []
  function section(x, d) {
    if (!pending) return b
    const row = d < rooms.hall[1] ? 0 : d < rooms.living[1] ? 1 : 2
    return sections[2 * row + Number(x >= rooms.foyer[2])]
  }
  function sheet(material, rows, options) {
    const [x, , d] = rows[0][0]
    const group = material === soft.glaze ? section(x, d) : b
    group.sheet(material, rows, options)
  }
  // Plates, lids and dials need smoother edges than rods and buttons.
  const cylinder = (x, y, d, r, ...rest) => (r > 0.042 ? fine : section(x, d)).cylinder(x, y, d, r, ...rest)
  const oval = (x, y, d, w, h, l, ...rest) => (Math.max(w, h, l) > 0.06 ? fine : section(x, d)).produce(x, y, d, w, h, l, ...rest)
  const paint = new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide })
  const fabric = new T.MeshBasicMaterial({ map: textile, vertexColors: true, side: T.DoubleSide })
  const woven = new T.MeshBasicMaterial({ map: weave, vertexColors: true, side: T.DoubleSide, alphaTest: 0.5 })
  const tiled = new T.MeshBasicMaterial({ map: glaze, vertexColors: true, side: T.DoubleSide, alphaTest: 0.5 })
  // Glass that shines by itself. The first follows the lamp of its room.
  const shining = [1, 2].map(() => new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  const ink = key => key === 'bulb' ? shining[0] : key === 'spark' ? shining[1] : weaves[key] ? woven : prints[key] ? fabric : tiles[key] ? tiled : paint
  const uv = key => {
    if (key === 'bulb' || key === 'spark') return [0, 0, 1, 1]
    if (weaves[key]) return weaves[key]
    if (prints[key]) return prints[key]
    if (tiles[key]) return tiles[key]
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
  function* finishSteps() {
    // Keep the batches off the scene until all have their room lighting.
    yield* b.steps()
    yield* fine.steps()
    const first = fixtures.children.length
    for (const group of sections) yield* group.steps()
    for (const mesh of fixtures.children.slice(first)) {
      const shape = mesh.isInstancedMesh ? mesh : mesh.geometry
      shape.computeBoundingBox()
      cullByBox(mesh, shape.boundingBox)
    }
    for (const mesh of fixtures.children) lighting(mesh.material, lights, shining.indexOf(mesh.material) + 1)
    root.add(fixtures)
    if (pending) {
      root.wallBoxes = b.boxMesh
      // Write the opaque rooms to the depth buffer before the landscape.
      // Even a view through a window is mostly plaster and furniture.
      root.wallBoxes.renderOrder = -5
    }
  }
  const print = key => [ink(key), uv(key)]
  // A single piece of furniture can contain dozens of curved surfaces. Keep
  // their order within each material when spreading them over several frames.
  const soft = softShapes({ sheet, print, rod, oval })
  const surfaces = { panel, sheet, label, face, top, mat, ...soft }
  if (pending) for (const [name, draw] of Object.entries(surfaces)) {
    if (typeof draw === 'function') surfaces[name] = (...args) => { pending.push(() => draw(...args)) }
  }
  return { ...b, cylinder, ...surfaces, oval, rod, print, finishSteps, finish: () => atOnce(finishSteps()), fabric }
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
  // Two lengths of net meet over the fixed pane, clear of the opening sash.
  kit.drape('greek', [rail, l + 0.05], [rail, l + 0.75], 2.43, 0.3, { folds: 6, depth: 0.02, map: net })
  kit.drape('greek', [rail + 0.012, l + 0.73], [rail + 0.012, d + mullion - 0.03], 2.43, 0.3, { folds: 6, depth: 0.02, map: net })
  kit.drape('frill', [rail - 0.03, l + 0.04], [rail - 0.03, r - 0.07], 2.47, 2.272, { folds: 13, depth: 0.024, map: net, flare: 0, hem: 0.012 })
}

function* shell(kit) {
  const { box, face, top, cylinder, oval, panel } = kit
  const glass = kit.glass = pane()
  kit.papers = papers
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
  const glow = new T.Color(0xfff4d6).multiplyScalar(1.75)
  for (const [name, [l, a, r, b]] of Object.entries(rooms)) {
    const x = (l + r) / 2,
      d = (a + b) / 2
    const left = l === 0 ? lining : l
    if (name === 'balcony') top('oak', x, 0, d, r - left, b - a, 0xd7c7b9)
    else if (name === 'computer') kit.mat('stones', x, 0, d, r - l, b - a, 0xd9cfc6)
    else if (name !== 'bath') kit.mat('lino', (left + r) / 2, 0, d, r - left, b - a, floors[name], 1.3)
    if (name === 'balcony' || name === 'living' || name === 'foyer') continue
    const lamps = name === 'hall' ? [1.5, 4.6] : [x]
    for (const u of lamps) {
      const drop = name === 'kitchen' ? 0.22 : 0.06
      cylinder(u, H - drop / 2, d, 0.022, drop, brass)
      kit.lathe(u, H - drop, d, [[0, 0.02], [0.158, 0.02], [0.166, 0.012], [0.164, -0.012], [0.15, -0.014]], 0xc99457, { segments: 28 })
      // A frosted bowl, bright right to its lowest point.
      kit.lathe(u, H - drop - 0.012, d, [[0.153, 0], [0.147, -0.03], [0.122, -0.06], [0.078, -0.082], [0.03, -0.091], [0, -0.092]], glow, { segments: 28, key: 'bulb' })
    }
  }
  yield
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
        const { count, spacing, offset, width, depth } = radiatorFin
        for (let i = 0; i < count; i++) box(x + (i - (count - 1) / 2) * spacing, 0.443, at + offset, width, 0.549, depth, 0xede6d6)
        for (const h of [0.201, 0.671]) cylinder(x, h, at + 0.115, 0.026, 1.24, steel, 0, half)
      }
    } else wall(a, b, H / 2, H, 0.1)
    // Terminate inside the jambs, clear of the plaster end caps.
    wall(a + 0.008, b - 0.008, 0.043, 0.084, 0.144, skirting)
    wall(a + inset, b - inset, H - 0.032, 0.061, 0.132, enamel)
  }

  yield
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
    // Plain gloss leaves. Only the kitchen door has a long pane.
    const glazed = at === rooms.kitchen[3], reach = w - 0.25
    if (glazed) for (const s of [-1, 1]) {
      for (const y of [0.74, 1.92]) piece(s * 0.025, y, v, 0.009, 0.022, reach + 0.022, 0xfaf8f2)
      for (const q of [-1, 1]) piece(s * 0.025, 1.33, v + (q * reach) / 2, 0.009, 1.18, 0.022, 0xfaf8f2)
      face('reeds', leaf.hinge + s * 0.0245, 1.33, leaf.at + v, reach, 1.18, s, 0, 0xe8ece6)
    }
    // The lounge door is made of narrow boards. All of them shine a little.
    if (at === loungeFront) for (const s of [-1, 1]) for (let i = 1; i < 12; i++)
      piece(s * 0.0226, 1.036, (leaf.swing * i * w) / 12, 0.002, 2.0, 0.005, 0xc9c4b8)
    const spot = (u, y, q) => (leaf.vertical ? [leaf.at + q, y, leaf.hinge + u] : [leaf.hinge + u, y, leaf.at + q])
    for (const s of [-1, 1]) {
      if (!glazed) {
        const [gx, gy, gd] = spot(s * 0.0245, 1.1, v)
        kit.label(kit.sheer, gx, gy, gd, w - 0.05, 1.8, leaf.vertical ? 0 : s, leaf.vertical ? s : 0, weaves.gloss)
      }
      // A steel plate with a round lever that points back at the hinge.
      const q = 1.78 * v, way = -leaf.swing
      piece(s * 0.0245, 0.975, q, 0.005, 0.165, 0.038, steel)
      oval(...spot(s * 0.028, 0.925, q), 0.006, 0.013, 0.006, iron)
      kit.tube([spot(s * 0.024, 1.005, q), spot(s * 0.058, 1.005, q), spot(s * 0.07, 1.005, q + way * 0.012), spot(s * 0.072, 1.004, q + way * 0.05), spot(s * 0.07, 1.001, q + way * 0.115)], 0.0095, 0xaab0b2, { metal: true })
      oval(...spot(s * 0.07, 1.001, q + way * 0.115), 0.0095, 0.0095, 0.0095, 0xb4babc)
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
    [1.54, 7.94, 3, [['bronze', 8, -0.02, 0.72, 0.025], ['bronze', 8, 2.37, 3.1, 0.025]]],
    [4.98, -4.239, 2.5, [['brocade', 6, 3.72, 4.27, 0.045], ['brocade', 6, 5.7, 6.24, 0.045]]],
    [1.7, -5.175, 2.06, [['suns', 2, 0.76, 0.935, 0.36], ['suns', 9, 1.8, 2.73, 0.36]]],
  ]) {
    yield
    // The rail of the lounge hangs right under the ceiling.
    const front = d < 0 ? 1 : -1, rail = front < 0 ? 2.57 : 2.46
    cylinder(x, rail, d, 0.018, w + 0.1, iron, 0, half)
    for (const s of [-1, 1]) oval(x + s * (w / 2 + 0.06), rail, d, 0.034, 0.03, 0.03, iron)
    if (x !== 1.7) {
      // Plain tulle: to the floor in the lounge, to the desk in the study.
      const net = d < 0 ? 2.255 : 2.56, low = d < 0 ? 0.835 : 0.07, h = rail - 0.055 - low, y = low + h / 2
      if (front < 0) {
        // The lounge has a second rail behind, and clips along the net.
        cylinder(x, rail - 0.028, d + 0.068, 0.012, w + 0.04, iron, 0, half)
        for (let i = 0; i <= 13; i++) {
          const u = x + net * 0.385 * ((i * 2) / 13 - 1) * 0.985
          cylinder(u, rail - 0.03, d + 0.068, 0.02, 0.006, iron, 0, half)
          box(u, rail - 0.062, d + 0.066, 0.008, 0.024, 0.008, iron)
        }
      }
      kit.label(sheer, x + net * 0.193, y, d - front * 0.068, net * 0.385, h, 0, front, prints.voile)
      kit.veils.push({ name: front < 0 ? 'living' : 'computer', map: sheer.map, x: x - net * 0.193, y,
        d: d - front * 0.068, w: net * 0.385, h, front, uv: prints.voile })
    }
    for (const [key, folds, from, to, hem, tint] of panels) {
      // Run the cloth so that its face looks into the room.
      const [u, v] = front > 0 ? [to, from] : [from, to]
      const width = Math.abs(to - from)
      kit.drape(key, [u, d], [v, d], rail - 0.03, hem, { folds, depth: 0.032, tint, loose: key === 'bronze' ? 1 : 0, part: key === 'suns' ? [0, Math.min(1, width * 1.07)] : [0, 1] })
      for (let i = 0; i <= folds; i++) cylinder(from + (width * i) / folds, rail - 0.015, d, 0.024, 0.009, iron, 0, half)
    }
  }
}

// No photograph shows the switches of these four rooms. They follow the others: a square
// plate with one wide key, beside the handle of the door.
function switches({ box }) {
  for (const name of ['nyusha', 'computer', 'passage', 'kitchen']) {
    const [x, y, d, nx, nd] = lamps[name].key
    const plate = (out, w, h, t, c) => box(x - nx * out, y, d - nd * out, nx ? t : w, h, nx ? w : t, c)
    plate(0.012, 0.082, 0.082, 0.02, 0xf4f1e8)
    plate(0.002, 0.05, 0.05, 0.012, 0xfffdf6)
  }
}

function plant({ lathe, board, oval, rod, twig }, x, y, d, size, cactus = false) {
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
  // Arching stems, bushier towards the middle.
  for (let i = 0; i < 13; i++) {
    const inner = i > 8, t = (i * 0.618) % 1
    twig('sprig', [x, soil, d], i * 2.4, { long: size * ((inner ? 0.68 : 0.5) + 0.2 * t), wide: size * 0.36, up: (inner ? 1.56 : 1.42) - 0.12 * t, droop: (inner ? 0.35 : 1) + 0.5 * t,
      roll: 0.6 * (t - 0.5), tint: [0xffffff, 0xeaf5d2, 0xdcebc4][i % 3] })
  }
}

function* lounge(kit) {
  entrance(kit)
  yield
  yield* livingRoom(kit, plant)
  yield
  yield* bedrooms(kit, plant)
  yield
  plant(kit, balconyPlant.x, 0, balconyPlant.d, balconyPlant.size)
  // Leave the middle of the balcony sill clear for the window that opens.
  for (let i = 0; i < 3; i++) plant(kit, 3.66 + i * 0.22, 0.95, 8.02, 0.43, true)
}

// The New Year tree: dense dark tiers of boughs, glass balls, clear bulbs, a red
// star under silver rain. Ded Moroz stands before it, looking into the room.
function winter(kit) {
  const { cylinder, rod, oval, lathe, sheet, print, face } = kit
  const { x, d, spread } = winterTree
  const { sin, cos, abs, PI, hypot } = Math
  const [needles, uv] = print('bough')
  const glow = (c, k = 2.4) => new T.Color(c).multiplyScalar(k)
  // Both face a point between the door and the sofa.
  const way = [-0.95, 0.312], side = [-0.312, -0.95]
  const at = (f, s) => [x + way[0] * f + side[0] * s, d + way[1] * f + side[1] * s]
  const [u, z] = at(0.37, 0.02)
  cylinder(x, 0.76, d, 0.022, 1.5, dark)
  lathe(x, 0, d, [[0.05, 0.1], [0.2, 0.07], [0.22, 0]], 0x2c3a30)
  lathe(x, 0.3, d, [[0.006, 1.3], [0.05, 0.98], [0.17, 0.24], [0.12, 0.02], [0, 0]], 0x0a1a10, { segments: 12 })
  // Height and spread from the lowest tier to the tip.
  const tier = t => [0.34 + 1.25 * t, (spread - 0.1) * (1 - t) ** 0.8 + 0.1]
  const tiers = 14
  for (let i = 0; i < tiers; i++) {
    const [y, size] = tier(i / (tiers - 1)), n = Math.round(13 - 0.5 * i)
    for (let k = 0; k < n; k++) {
      const angle = i * 1.1 + (k * 2 * PI) / n + 0.2 * sin(i * 7 + k * 3)
      const c = cos(angle), s = sin(angle)
      // The lowest boughs part around the figure.
      const near = y < 0.95 && c * way[0] + s * way[1] > 0.8 ? 0.45 : 1
      const long = near * size * (0.92 + 0.16 * sin(k * 5 + i * 3)), wide = 0.13 + size * 0.46
      const lift = 0.035 * sin(k * 3.1 + i * 2)
      const tone = [0xf0f6ee, 0xcbd8c9, 0xdde8d9][(i + k) % 3]
      // Every bough is two crossed fans of needles, so that it stays bushy
      // from the side.
      for (const [flat, up, w] of [[1, 0.05, 1], [0.3, 0.8, 0.62]]) {
        const point = (p, q) => [
          x + c * long * p - s * wide * w * flat * q * (0.6 + 0.4 * p),
          y + 0.1 + lift - 0.16 * long * p - 0.09 * p * p + 0.07 * p ** 4 + (up < 0.5 ? -up * abs(q) * wide * 4 * p : up * q * wide * w),
          d + s * long * p + c * wide * w * flat * q * (0.6 + 0.4 * p),
        ]
        sheet(needles, [0.5, 0, -0.5].map(q => [0.04, 0.4, 0.75, 1.06].map(p => point(p, q))), {
          uv, color: tone, shade: (_, q) => 0.42 + 0.2 * q,
        })
      }
    }
  }
  const free = (X, Y, D, q) => Y > 0.78 || hypot(X - u, D - z) > 0.19 + q
  const balls = [0xd3a03c, 0xd3d6da, 0xb8262f, 0xf0ede4, 0xc03c7c, 0x9a6230, 0xd3d6da]
  for (let i = 0; i < 34; i++) {
    const t = ((i + 0.5) / 34) ** 1.15 * 0.93, angle = i * 2.4, [y, size] = tier(t), q = 0.023 + 0.009 * (i % 3)
    const X = x + size * 0.96 * cos(angle), Y = y - 0.02 - 0.1 * size, D = d + size * 0.96 * sin(angle)
    if (!free(X, Y, D, q)) continue
    if (i % 5 === 4) {
      // A glass strawberry or a cone, narrowing downwards.
      lathe(X, Y - 0.045, D, [[0.006, 0.076], [0.022, 0.066], [0.026, 0.048], [0.017, 0.018], [0, 0]], balls[i % 7], { segments: 12 })
      for (let j = 0; j < 10; j++) oval(X + 0.0235 * cos(j * 2.4), Y - 0.02 + 0.0045 * j, D + 0.0235 * sin(j * 2.4), 0.0035, 0.0035, 0.0035, 0xf6e6c4)
    } else {
      oval(X, Y, D, q, q, q, balls[i % 7])
      // A painted belt on some of them.
      if (i % 3 === 1) lathe(X, Y, D, [[q * 0.98, q * 0.26], [q * 1.02, 0], [q * 0.98, -q * 0.26]], i % 2 ? 0xb58a35 : 0xf4f2ea, { segments: 14 })
    }
    cylinder(X, Y + q, D, 0.006, 0.014, 0xe3c987)
  }
  // Clear bulbs in white holders wind down from the star.
  for (let i = 0; i <= 44; i++) {
    const t = i / 44, angle = t * 31, [y, size] = tier(0.96 - 0.94 * t), X = x + size * sin(angle), Y = y - 0.02 - 0.16 * size, D = d + size * cos(angle)
    if (!free(X, Y, D, 0.02)) continue
    rod(X, Y, D, 0, 0.03, 0, 0.005, 0xf4f1e6)
    lathe(X, Y - 0.01, D, [[0, 0.018], [0.0087, 0.009], [0.01, 0], [0.0087, -0.009], [0, -0.018]], glow([0xfff0c4, 0xfff0c4, 0xffd27a][i % 3]), { segments: 8, key: 'spark' })
  }
  // Under the star hangs a gilt clock.
  const [cx, cd] = at(0.2, 0)
  oval(cx, 1.3, cd, 0.03, 0.052, 0.03, 0xc79636)
  face('dial', cx + way[0] * 0.031, 1.3, cd + way[1] * 0.031, 0.085, 0.085, ...way)
  // Five hollow points with a crease down the middle of each.
  const top = 1.63, [sx0, sd0] = at(0.09, 0)
  const star = Array.from({ length: 11 }, (_, i) => {
    const q = i % 2 ? 0.052 : 0.13, p = (i * PI) / 5
    return [sx0 + side[0] * q * sin(p), top + q * cos(p), sd0 + side[1] * q * sin(p)]
  })
  for (const f of [0.034, -0.034]) {
    const heart = [sx0 + way[0] * f, top, sd0 + way[1] * f]
    for (let i = 0; i < 10; i++) sheet(kit.glaze, [[star[i], star[i + 1]], [heart, heart]], { color: 0xd42a30, shade: () => [1.25, 0.62, 1.05, 0.72, 0.86, 0.95, 0.66, 1.1, 0.7, 1.3][i] })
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
  dedMoroz(kit, u, z, way, side)
}

// The old papier-mache figure: a cotton-wool coat with a fluffy hem and cuffs,
// long hair spread over the shoulders, a round fur hat with a red crown, a
// staff in one hand, a silver sprig across his chest and a sack in the other.
function dedMoroz(kit, u, z, way, side) {
  const { rod, oval, lathe, sheet, tube, glaze } = kit
  const { sin, cos, abs, PI } = Math
  const coat = 0xf1ebe2, snow = 0xfdfbf5, red = 0xb3242c, wool = { segments: 28 }
  const by = (f, s, y) => [u + way[0] * f + side[0] * s, y, z + way[1] * f + side[1] * s]
  const dab = (f, s, y, rx, ry, c) => { const [X, , D] = by(f, s, 0); oval(X, y, D, rx, ry, rx, c) }
  // Cotton wool sits in soft tufts, `n` to a ring.
  const tufts = (y, q, r, n, turn = 0) => {
    for (let i = 0; i < n; i++) { const p = turn + (i * 2 * PI) / n; dab(q * cos(p), q * sin(p), y + 0.004 * sin(i * 2.7), r * (1 + 0.14 * sin(i * 1.9)), r * 0.92, i % 3 ? snow : 0xf4efe6) }
  }
  // Folds of the coat run down from the belt and open towards the hem.
  const skirt = [[0.088, 0.4], [0.1, 0.33], [0.108, 0.25], [0.122, 0.15], [0.136, 0.055]]
  sheet(glaze, skirt.map(([q, y], i) => Array.from({ length: 41 }, (_, j) => {
    const p = (j * PI) / 20, w = q * (1 + 0.02 * i * sin(p * 9))
    return by(w * cos(p) * 0.94, w * sin(p), y)
  })), { color: 0xf2ece4, closed: true, shade: (i, j) => 1.02 + 0.05 * i * sin((j * PI * 9) / 20) })
  lathe(u, 0, z, [[0.128, 0.086], [0.146, 0.078], [0.152, 0.05], [0.146, 0.012], [0.14, 0]], snow, wool)
  for (const [y, t] of [[0.066, 0], [0.036, 0.13], [0.016, 0.02]]) tufts(y, 0.142, 0.02, 24, t)
  // Wool cape of the shoulders under a mane that covers the ears.
  lathe(u, 0, z, [[0.045, 0.52], [0.078, 0.495], [0.104, 0.455], [0.11, 0.41], [0.098, 0.378]], coat, wool)
  for (const s of [-1, 1]) {
    tube([by(0.0, s * 0.085, 0.465), by(0.004, s * 0.125, 0.41), by(0.02, s * 0.138, 0.345), by(0.055, s * 0.128, 0.3)], [0.034, 0.045, 0.047, 0.044], 0xf5f0e8, { segments: 14 })
    tube([by(0.05, s * 0.13, 0.31), by(0.062, s * 0.127, 0.298), by(0.082, s * 0.12, 0.272), by(0.09, s * 0.118, 0.262)], [0.044, 0.053, 0.053, 0.04], snow, { segments: 14 })
    dab(0.102, s * 0.114, 0.25, 0.021, 0.024, 0xf0dccb)
    // Long hair falls straight from under the hat to the chest.
    sheet(glaze, [[0.6, 0.05, 0.035], [0.55, 0.068, 0.05], [0.49, 0.086, 0.066], [0.43, 0.094, 0.07], [0.39, 0.088, 0.04]].map(([y, out, w]) =>
      Array.from({ length: 9 }, (_, j) => { const q = j / 8 - 0.5; return by(0.062 + 0.5 * (0.092 - out) - 0.5 * w * abs(q * 2) ** 2.4 + (0.47 - y) * 0.12, s * (out - 0.018 + q * w * 1.5), y) })),
    { color: snow, shade: (i, j) => 0.98 + 0.07 * sin(j * 2.4 + i * 0.4) })
  }
  dab(0, 0, 0.572, 0.06, 0.066, 0xeab88e)
  dab(-0.02, 0, 0.56, 0.066, 0.076, snow)
  for (const s of [-1, 1]) {
    dab(0.05, s * 0.025, 0.565, 0.016, 0.014, 0xe39a80)
    dab(0.0565, s * 0.021, 0.582, 0.006, 0.0055, 0x2c3a52)
    tube([by(0.06, s * 0.006, 0.594), by(0.061, s * 0.022, 0.599), by(0.05, s * 0.038, 0.592)], [0.004, 0.007, 0.003], snow, { segments: 6 })
    tube([by(0.071, 0, 0.553), by(0.071, s * 0.018, 0.549), by(0.06, s * 0.038, 0.535), by(0.05, s * 0.047, 0.518)], [0.006, 0.0105, 0.009, 0.003], snow, { segments: 7 })
  }
  dab(0.066, 0, 0.568, 0.0095, 0.0105, 0xdb8a72)
  // A full beard, combed into strands and drawn to a point.
  const beard = [[0.556, 0.046, 0.05], [0.53, 0.052, 0.066], [0.49, 0.05, 0.082], [0.445, 0.042, 0.092], [0.4, 0.027, 0.095], [0.365, 0.007, 0.092]]
  sheet(glaze, beard.map(([y, w, f], i) => Array.from({ length: 13 }, (_, j) => {
    const q = j / 6 - 1
    return by(f + 0.012 * (1 - q * q) - 0.03 * abs(q) ** 2.5, q * w, y - 0.006 * cos(j * 2.6) * (i / 5))
  })), { color: snow, shade: (i, j) => 0.99 + 0.08 * sin(j * 2.2 + i * 0.35) })
  lathe(u, 0.598, z, [[0.052, 0.062], [0.068, 0.056], [0.074, 0.034], [0.072, 0.01], [0.062, 0]], snow, wool)
  for (const [y, t] of [[0.644, 0], [0.621, 0.2]]) tufts(y, 0.063, 0.0175, 15, t)
  lathe(u, 0.65, z, [[0, 0.034], [0.024, 0.032], [0.045, 0.022], [0.056, 0.002]], red)
  // The staff leans outwards from his right hand.
  tube([by(0.15, -0.185, 0.0), by(0.104, -0.114, 0.25), by(0.088, -0.09, 0.335)], 0.0085, 0xf3efe6, { segments: 8 })
  for (let i = 0; i < 26; i++) {
    // Silver threads spread at both ends of the sprig and are tied halfway.
    const t = i / 25, q = 0.075 * (t - 0.5), tone = [0xc3c7d2, 0xf4f6fb, 0xa9aebb][i % 3], bend = 0.02 * sin(i * 2.7)
    const [X, Y, D] = by(0.118, 0.0, 0.345)
    for (const [f, s, y] of [[0.02 * sin(i) + 0.012, 0.115 - 0.4 * q, 0.085 + q + bend], [0.02 * cos(i) + 0.004, -0.09 + 0.9 * q, -0.1 - 0.5 * abs(q) + bend]]) {
      const [A, , B] = by(0.118 + f, s, 0)
      rod(X, Y, D, A - X, y, B - D, 0.0015, tone)
    }
  }
  const [sx, , sd] = by(0.11, 0.118, 0)
  lathe(sx, 0.075, sd, [[0.026, 0.182], [0.012, 0.166], [0.03, 0.146], [0.047, 0.1], [0.052, 0.05], [0.042, 0.012], [0.01, 0]], red, { segments: 16 })
}

function cornerFicus(kit) {
  const { x, d, spread } = loungePlant
  kit.lathe(x, 0, d, [[0.18, 0.33], [0.195, 0.32], [0.195, 0.28], [0.13, 0]], 0xa4603c)
  kit.board(x, 0.3, d, 0.176, 0.176, 0.01, dark)
  kit.ficus(x, 0.3, d, 1.85, spread, { count: 104, from: 0.16, limits: [[2.12, 3.15], [2.05, 3.16]] })
}

// Let the desktop workers start the slow patterns while the streets
// are being built. The other editions paint them in idle slices on demand.
export const flatPatterns = surface => ({
  textile: textiles(surface), weave: fabrics(surface), glaze: wetPatterns(surface),
})

function* arrange(kit, root, surface, glass) {
  yield* shell(kit)
  switches(kit)
  yield
  yield* kitchen(kit)
  yield
  yield* lounge(kit)
  yield
  study(kit, { books, armchair })
  yield
  tvCabinet(kit, surface)
  yield
  passage(kit)
  yield
  bathroom(kit, root, glass)
  yield
  toilet(kit)
}

// The flat is furnished in steps, so that a walk can go on in between.
export function* furnishFlat(root, surface, patterns = flatPatterns(surface)) {
  const light = flatLight(), lights = { ...light.uniforms, shadeMap: { value: floorShade(surface) } }
  lights.shadeMap.value.wrapS = lights.shadeMap.value.wrapT = T.RepeatWrapping
  const maps = { map: flatPaint(surface), ...patterns }
  const glass = { mist: { value: 0 }, cloth: { value: curtain.from } }
  const pending = []
  const kit = fittings(root, maps, lights, { sides: 12, ball: [10, 7] }, pending)
  Object.assign(kit, { weave: maps.weave, wet: maps.glaze, light: material => lighting(material, lights), chair })
  const layout = arrange(kit, root, surface, glass)
  yield
  // Finish each group before laying out the next, so only one group of
  // unbuilt surfaces (and its grids of points) is held in memory at a time.
  for (;;) {
    const { done } = layout.next()
    yield
    for (let i = 0; i < pending.length; i++) {
      if (i && i % 8 === 0) yield
      pending[i]()
    }
    pending.length = 0
    if (done) break
  }
  yield* kit.finishSteps()
  yield
  const showWindows = flatWindows(root, group => fittings(group, maps, lights), kit.veils)
  yield
  const showTea = teaThings(root, group => fittings(group, maps, lights, { sides: 12, ball: [10, 7] }), material => lighting(material, lights))
  yield
  const showStores = kitchenStoreModel(root, group => fittings(group, maps, lights, { sides: 12, ball: [10, 7] }), material => lighting(material, lights))
  yield
  const showBeds = studyBedding(root, group => fittings(group, maps, lights))
  const showSofa = sofaCushions(root, group => fittings(group, maps, lights, { sides: 12, ball: [10, 7] }))
  yield
  const showWater = waterThings(root, group => fittings(group, maps, lights, { sides: 12, ball: [10, 7] }), material => lighting(material, lights), glass)
  yield
  const showCandles = candles(root, light, group => fittings(group, maps, lights, { sides: 12, ball: [10, 7] }))
  yield
  const tree = new T.Group(), ficus = new T.Group()
  root.add(tree, ficus)
  function update(state, time = 0, ray) {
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
    showStores(state)
    if (state.tea) showTea(state.tea, time)
    showSofa(state.fort, time)
    showBeds(state.sleepers)
    if (state.water) showWater(state, time)
    light.update(state, ray)
    showCandles(state, time)
  }
  yield* survey()
  return update
}
export const apartment = (...all) => stepwise(() => furnishFlat(...all))()
