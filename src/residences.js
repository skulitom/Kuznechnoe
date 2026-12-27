import { tiledBlock } from './tiledBlock.js'
import { pioneerGable, pioneerHomes, pionerEaves } from './pioneerHomes.js'
import { house23, house23Front } from './house23.js'
import { bathhouse } from './bathhouse.js'
import { wingId, upperOutline } from './novostroyekPlan.js'
import { gagarinaPanel } from './tiledPlan.js'
import { brickWing } from './novostroyekWing.js'
import { schoolRow, schoolRoof } from './schoolHomes.js'
import { schoolVents, schoolWing } from './stadium.js'
import { schoolWall, schoolStairs } from './schoolFront.js'
import { storey, firstFloor, parapet } from './schoolFrontPlan.js'
import { cellKey, propMesh } from './spatialBatches.js'
import { upperHouses } from './upperHouses.js'
import * as T from 'three'
import { cornerHome } from './cornerHomes.js'
import { dormId } from './crossroads.js'
import { elevations, windowBays, landings } from './frontage.js'
import { fittings, masonry } from './masonry.js'
import { oldFinish, oldHouses, oldPlaster, panelHouse, longHouse, historicBays, archedBays } from './pionerskaya.js'
import { cornerHouse } from './cornerHouse.js'
import { terraces } from './terracePlan.js'
import { pharmacySteps } from './terraceHomes.js'
import { shopFronts } from './shopFronts.js'
import { pierced } from './shopKit.js'
import { localFrontages } from './shops.js'
import { doorParts } from './doorParts.js'
import { windowAspect } from './windowShadows.js'
import { balconyDetails } from './balconyDetails.js'
import { railHip as stationHips } from './eastLayout.js'
import { eastHomes, easternHeights } from './eastHomes.js'
import { brickBlocks } from './gagarinaOne.js'
import { shopRuns, yubileynayaNine } from './yubileynayaNine.js'
import { courts } from './courts.js'
import { westHomes } from './westHomes.js'
import { paving } from './paving.js'
import { nurseryWall, nurseryRoof } from './central.js'
import { dormitoryId } from './ladozhskayaPlan.js'

const { sin, cos, round, min, max, abs } = Math
const white = 0xffffff

// Keep the window glass on distant blocks and cull small projecting details
// together by district. Hardware uses a shared box geometry and material.
function hardware(scene, span) {
  const cells = new Map()
  const m = new T.Matrix4()
  const unit = new T.BoxGeometry()
  const material = new T.MeshLambertMaterial()
  material.userData.streetObjects = true
  function at(local, angle) {
    return (u, v, w, width, height, depth, color) => {
      const p = local(u, v, w)
      const key = cellKey(p.x, p.z, span)
      if (!cells.has(key)) cells.set(key, [])
      const a = cos(angle),
        b = sin(angle)
      m.set(a * width, 0, -b * depth, p.x, 0, height, 0, p.y, b * width, 0, a * depth, p.z, 0, 0, 0, 1)
      cells.get(key).push([m.clone(), color])
    }
  }
  function finish() {
    for (const parts of cells.values()) {
      const mesh = propMesh(unit, material, parts)
      mesh.receiveShadow = mesh.castShadow = true
      scene.add(mesh)
    }
    cells.clear()
  }
  return { at, finish }
}

export function residences({
  software = false,
  redWalls,
  season,
  data,
  scene,
  H,
  frame,
  rod,
  solid,
  tops,
  apron,
  Batch,
  surface,
  assets,
}) {
  const materials = masonry(surface, assets)
  const atlas = fittings(surface, assets, data.buildings, data.architecture)
  const steps = landings()
  const enclosedBalconies = [], apartments = []
  const tiled = tiledBlock({ scene, surface, Batch })
  const pioneer = pioneerHomes({ scene, assets, rod, solid, steps, Batch, surface, tiled })
  const east = eastHomes(scene, assets, rod, steps, tiled)
  const court = courts(scene, assets, rod, steps)
  const west = westHomes(scene, assets, rod, steps)
  const bricks = new Batch(),
    // Brick faces on piers that are boxes, a few millimetres in front of them.
    facings = new Batch(),
    concrete = new Batch(),
    glazing = new Batch()
  // Contact shade for ledges and overhangs on the wall behind them.
  // This still works on devices that disable directional shadow maps.
  const contacts = new Batch()
  const shade = surface(128, 128, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, 'rgba(16,15,19,.55)')
    grad.addColorStop(0.29, 'rgba(29,25,26,.25)')
    grad.addColorStop(1, 'rgba(29,28,26,0)')
    g.fillStyle = grad
    g.fillRect(0, 0, w, h)
    g.globalCompositeOperation = 'destination-in'
    const side = g.createLinearGradient(0, 0, w, 0)
    for (const [t, a] of [
      [0, 0],
      [0.1, 1],
      [0.9, 1],
      [1, 0],
    ])
      side.addColorStop(t, 'rgba(0,0,0,' + a + ')')
    g.fillStyle = side
    g.fillRect(0, 0, w, h)
  })
  shade.wrapS = shade.wrapT = T.ClampToEdgeWrapping
  const parts = hardware(scene, software ? 52 : 208)
  const updateShops = []
  const pavingColor = new T.Color(0xcac4b9)

  function building([id, ring, kind, levels, cladding]) {
    const nursery = kind === 'kindergarten'
    const info = data.architecture[id] ?? (nursery ? { entrances: [] } : null)
    // The dormitory on Ladozhskaya brings its own walls, see dormitory.js.
    if (!info || id === dormitoryId) return
    let seed = id
    const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    const pick = (a) => a[Math.floor(random() * a.length)]
    let entries = info.entrances
    if (id === wingId) {
      const upper = upperOutline(ring, entries)
      ring = upper.ring
      entries = upper.entrances
    }
    const sides = elevations(ring, entries)
    const panel =
      info['design:ref'] === '121ЛО' || (cladding === 'panel' && info['building:material'] !== 'brick')
    const school = kind === 'school'
    const series = info['design:ref']?.startsWith('1-528')
    const historical = oldHouses.has(id)
    const railHip = stationHips.has(id)
    const pitched =
      id !== 23984016 &&
      id !== 60382270 &&
      id !== 223392936 &&
      id !== house23 &&
      (!west.flat.has(id) || id === 24877938) &&
      (historical || (!panel && !school && sides.length === 4 && (series || levels <= 3)))
    const finish = panel || historical ? concrete : bricks
    const tint = historical
      ? oldFinish.get(id)?.tint ?? 0xf6edd8
      : panel
        ? 0xe2e5e5
        : cladding === 'plaster'
          ? 0xf1d9b0
          : 0xfffdf5
    const n = levels || 3
    const heights = entries.map(([j]) => H(...ring[j])).sort((a, b) => a - b)
    const base = nursery
      ? max(...ring.map(p => H(...p)))
      : heights[Math.floor(heights.length / 2)] ?? H(...ring[0])
    const bottom = Math.min(...ring.map((p) => H(...p))) - base - 1.2
    const roofRise =
      id === 138475038
        ? 1.21
        : railHip
          ? 0.82
          : pitched
            ? Number(info['roof:height'] || (series || id === 24877938 || id === dormId ? 0.85 : 1.75))
            : 0
    const pitch = school
      ? storey
      : panel
        ? 2.88
        : id === 38615526
          ? 3.127
          : id === 34071611 || id === 60770957
            ? 3.058
            : 2.96
    const floor = id === house23 ? 1.11 : school ? firstFloor : 0.56
    const eaves =
      (nursery ? (levels === 1 ? 4.45 : 7.3) : school ? parapet : undefined) ??
      pionerEaves.get(id) ??
      easternHeights.get(id) ??
      court.heights.get(id) ??
      Number(info.height || floor + n * pitch + (panel ? 1.19 : 0.48) + roofRise) - roofRise
    const roof = railHip
      ? 0x594f4c
      : historical
        ? id === longHouse
          ? 0x874d43
          : oldFinish.get(id)?.roof ?? 0x845950
        : panel
          ? 0x727278
          : school
            ? 0x939495
            : 0x686965
    const front = schoolRow.has(id)
      ? sides.find((side) => side.doors.length)
      : sides.reduce((p, q) => (p.length > q.length ? p : q))
    const end9 = id === 23155801
    const recessed = gagarinaPanel(id) || brickBlocks.has(id) || id === 60382270 || end9 || schoolRow.has(id)
      || id === 75039773 || id === 23984016 || terraces.has(id) || pionerEaves.has(id)

    for (const side of sides) {
      const { x, z, length: L, angle, doors } = side
      const { local, lamp } = frame(x, base, z, angle)
      const porchLight = (u, y) => lamp([u, y, .2], [u, y, .65], .37)
      const box = parts.at(local, angle)
      const face = (left, right, lo, hi, w = 0) => [
        local(left, lo, w),
        local(right, lo, w),
        local(right, hi, w),
        local(left, hi, w),
      ]
      const image = (i, u, y, width, h, w = 0.048, color = white) => {
        glazing.face(face(u - width * 0.5, u + width * 0.5, y, y + h, w), color, atlas.uv(i))
      }
      const roomImage = (i, u, y, width, h, w, color) => {
        apartments.push([glazing.vertices.length / 3, windowAspect(width, h)])
        image(i, u, y, width, h, w, color)
      }
      function windowFrame(u, y, w, h, paint) {
        for (const sign of [-1, 1])
          box(u + sign * w * .5, y + h / 2, .05, .059, h, .128, paint)
        box(u, y + h + .022, .059, w + .08, .081, .152, paint)
      }
      function shadow(u, top, width, drop) {
        const l = max(0.018, u - width * 0.5),
          r = min(L - 0.018, u + width * 0.5)
        if (r > l) contacts.face(face(l, r, top - drop, top, 0.036), white, [0, 0, 1, 0, 1, 1, 0, 1])
      }
      if (!school) shadow(L * 0.5, eaves - 0.148, L, pitched ? 0.76 : 0.48)
      const at = (u, w) => {
        const p = local(u, 0, w)
        return H(p.x, p.z) - base
      }
      const terrace = (u, w, width, depth) => {
        const xy = (a, b) => {
          const p = local(a, 0, b)
          return [p.x, p.z, a / 3, b / 3]
        }
        const l = u - width * 0.5,
          r = u + width * 0.5
        paving(apron, [xy(l, 0), xy(l, w + depth), xy(r, w + depth), xy(r, 0)], 0.052, pavingColor, H)
      }

      if (nursery) {
        nurseryWall({
          index: sides.indexOf(side), L, angle, base, bottom, eaves, levels,
          local, box, face, image, windowFrame, porchLight, at, shadow, terrace, bricks, concrete, steps, rod, tops,
        })
        continue
      }
      // Panel joints are tied to storeys, brick courses to real wall length.
      const repeat = historical ? L / 9 : panel ? max(1, round(L / 3.16)) : L / 5.08
      const v = historical ? 0.956 : (eaves - floor) / (panel ? pitch : 1.19)
      if (id === house23 && doors.length === 2) {
        house23Front({
          L, base, bottom, floor, pitch, eaves, angle, doors, local, box, rod, at, face, apron, H,
          image, shadow, bricks, facings, solid, tops, steps, numberTile: atlas.ids.get(id),
        })
        continue
      }
      // The doors of the open shops are real openings in the wall.
      const open = shopFronts.filter(({ plan }) => plan.id === id && plan.corner[0] === x && plan.corner[1] === z)
      const ownDoor = new Set(doors.filter(d => open.some(({ plan }) => d.u > plan.along + plan.door.opening.left && d.u < plan.along + plan.door.opening.right)))
      const gaps = open.flatMap(({ plan: { along, sill, door: { opening } }, glazed = [] }) => [{ ...opening, low: 0, high: opening.top }, ...glazed]
        .map(({ left, right, low, high }) => ({ left: along + left, right: along + right, sill: sill + low, top: sill + high })))
      const course = open.length ? 1.19 : pitch
      const openUp = () => {
        for (const { plan, draw } of open) updateShops.push(draw({
          ground: at(plan.along + plan.door.entry.x + 3, 0.4), scene, surface, Batch, local, box, rod, steps, roof: tops.roof, angle, base, porchLight, terrace,
        }))
      }
      if (school && x === 951 && z === -478.1) {
        solid.face(face(0, L, bottom, floor), 0x85817a)
        schoolWing({ L, box, face, bricks, image, eaves, floor, pitch })
        continue
      }
      if (school) {
        schoolWall(side, { bottom, ground: at, box, rod, local, face, image, bricks, solid, shadow, steps, angle, base, porchLight })
        continue
      }
      // Novostroyek 4 supplies the entire wall. Blocks with
      // recessed windows use this plinth and build the masonry above it.
      if (id !== wingId) {
        const plinth = id === house23 ? 0x894733 : 0x85817a, foot = floor + 0.025
        pierced(0, L, bottom, foot, gaps.filter(g => g.sill < floor).map(g => ({ ...g, top: Infinity })), (...at) => solid.face(face(...at), plinth))
        if (gaps.length && !recessed) {
          pierced(0, L, foot, eaves, gaps, (left, right, lo, hi) => {
            const s = repeat * left / L, t = repeat * right / L
            const y = (lo - floor) / course, top = (hi - floor) / course
            finish.face(face(left, right, lo, hi), tint, [s, y, t, y, t, top, s, top])
          })
        } else if (oldFinish.has(id)) oldPlaster(oldFinish.get(id), { L, low: foot, high: eaves, local, concrete, solid })
        else if (!recessed) finish.face(face(0, L, foot, eaves), tint, [0, 0, repeat, 0, repeat, v, 0, v])
      }
      const over = pitched ? 0.48 : 0.14
      box(L / 2, eaves - 0.035, over * 0.38, L + over * 2, 0.19, over * 1.32, roof)
      box(L / 2, eaves - 0.17, over * 0.31, L + 0.03, 0.092, over * 0.9, 0x444342)
      if (pitched && L > 8) tops.roof?.ledges?.push([local(0, eaves - .12, .51), local(L, eaves - .12, .51)])
      if (
        pioneer.draw({
          id,
          sides,
          side,
          box,
          local,
          image,
          base,
          at,
          terrace,
          shadow,
          eaves,
          numberTile: atlas.ids.get(id),
        })
      )
        continue
      if (
        east.decorate({
          bricks, numberTile: atlas.ids.get(id),
          tops,
          apron,
          concrete,
          id,
          x,
          z,
          bottom,
          L,
          angle,
          doors,
          box,
          local,
          at,
          terrace,
          image,
          shadow,
          base,
          eaves,
          solid,
          gaps,
        })
      ) {
        openUp()
        continue
      }
      if (cornerHome({ id, side, box, local, at, terrace, image, shadow, base, rod, steps, solid, bricks }))
        continue
      if (court.decorate({ id, L, angle, doors, box, local, at, terrace, image, shadow, base, eaves, solid }))
        continue
      if (west.decorate({ id, L, angle, doors, box, local, at, terrace, image, roomImage, shadow, base, eaves, solid, gaps })) {
        openUp()
        continue
      }
      if (panel) box(L / 2, eaves - 0.36, 0.045, L, 0.25, 0.106, id === 175525466 ? 0x844d4b : 0x5c6574)
      if (pitched && L > 4) {
        for (let u = 0.55; u < L - 0.3; u += 1.54) box(u, eaves - 0.26, 0.18, 0.109, 0.15, 0.41, 0x46403b)
        const pipes = max(1, round(L / 19))
        for (let j = 0; j <= pipes; j++) {
          const u = 0.21 + (j * (L - 0.42)) / pipes
          if (doors.some((d) => abs(d.u - u) < 1.15)) continue
          const low = at(u, 0.2) + 0.45
          rod(local(u, low, 0.14), local(u, eaves - 0.23, 0.14), 0.079, 0x83898a)
          rod(local(u, low, 0.14), local(u, low - 0.17, 0.42), 0.085, 0x71787b)
          for (let y = low + 0.54; y < eaves; y += 2.85) box(u, y, 0.13, 0.2, 0.055, 0.22, 0x4a5051)
        }
      }
      const bays = historical ? historicBays(side, id) : windowBays(side, { panel, id })
      const nine = end9 && yubileynayaNine({
        L, floor, n, pitch, eaves, local, face, solid, bricks, image, roomImage, shadow, box, numberTile: atlas.ids.get(id),
      })
      const shopEnd = end9 && L < 14 && x > 1050
      const retail = doors.filter((d) => !ownDoor.has(d) && (d.type === 'shop' || (end9 && d.type === 'yes')))
      // The green corner canopy and trading frontage at 9 wrap onto both
      // long walls. The street-side shop doorway is visible in the panoramas.
      let shops = retail.map((d) => [max(0, d.u - 2.7), min(L, d.u + 2.7)])
      const entries = [...doors]
      if (end9) {
        if (shopEnd) shops.push([0, L])
        else if (L > 45 && doors.some((d) => d.type === 'staircase')) {
          shops.push([0, 6.7])
          entries.push({ u: 1.34, type: 'shop' })
        } else if (L > 45) shops.push([L - 7.5, L])
        shops = shopRuns(shops, bays, L)
      }
      function canopy(l, r) {
        const span = r - l,
          mid = (l + r) / 2
        if (span <= 0.4) return
        if (!nine) for (let y = 0.52; y < 3.16; y += 0.271) {
          bricks.face(face(l, r, y, y + 0.124, 0.026), 0xde9780, [
            0,
            0,
            span / 5.08,
            0,
            span / 5.08,
            0.104,
            0,
            0.104,
          ])
        }
        box(mid, 3.26, 0.422, span + 0.12, 0.176, 0.94, 0x454d43)
        tops.roof.awning(local, mid, 3.348, 0.422, span + 0.12, 0.94)
        box(mid, 3.29, 0.89, span + 0.12, 0.305, 0.092, end9 ? 0x1c5c41 : 0x686059)
        if (end9) box(mid, 3.425, 0.893, span + 0.12, 0.036, 0.102, 0x62946a)
        terrace(mid, 0.6, span, 1.74)
      }
      const cornerStore = id === 23984021 || id === 23984018, tiledShop = id === 23984021
      if (tiledShop) east.shop({ id, L, angle, box, local, doors, gaps })
      else for (const [l, r] of shops) canopy(l, r)
      if (shopEnd) nine.shopEnd()
      if (id === panelHouse && L > 12 && cos(angle) > 0.9) {
        archedBays({ L, box, face, solid, image, shadow, pitch, n, floor })
        continue
      }
      if (historical) {
        box(L * 0.5, eaves - 0.28, 0.09, L, 0.145, 0.19, 0xe0d9c7)
        box(L * 0.5, eaves - 0.44, 0.07, L, 0.052, 0.144, 0x8b8474)
        if (L > 10) rod(local(0, 3.45, 0.106), local(L, 3.45, 0.106), 0.022, oldFinish.get(id)?.pipe ?? 0x564e3d)
      }
      const pharmacy = bays.find(b => b.pharmacy)?.u
      if (pharmacy) {
        pharmacySteps({ u: pharmacy, at, base, local, angle, box, rod, steps, terrace, porchLight })
        // End the conduits at the junction box before the stair window.
        const junction = L - 7
        box(junction, 3.46, .079, .24, .297, .18, 0x716f66)
        for (const y of [3.42, 3.5])
          rod(local(junction, y, .108), local(L, y, .108), .023, 0x494039)
      }
      for (const { u, stair, wide, balcony, span, end, loggia, vent, hood } of bays) {
        for (let i = 0; i < n; i++) {
          const y = floor + i * pitch
          if (
            !i &&
            tiledShop &&
            ((L < 14 && angle > 1.8) || (L > 40 && !doors.length && u < 9) || (doors.length && (u < 6 || u > L - 6)))
          )
            continue
          // Windows that an open shop draws for itself, and the wall behind its sign.
          if (!i && (open.some(({ plan, windows }) => windows?.some(x => abs(plan.along + x - u) < .3)) || (id === 23984018 && end && angle < -2 && u > L / 2))) continue
          if (!i && (stair || shopEnd || entries.some((d) => abs(d.u - u) < 1.86))) continue
          let sill = y + (stair ? -0.28 : 0.84)
          let width = stair ? 1.19 : wide ? 2.13 : 1.58
          let height = stair ? 1.25 : 1.59
          const shopWindow = !i && shops.some(([l, r]) => u >= l - 0.4 && u <= r + 0.4)
          if (shopWindow) {
            width = 2.18
            sill = 0.88
            height = 1.93
          }
          if (historical && !stair) {
            width = vent ? 0.48 : 1.42
            height = vent ? 0.68 : 1.69
            if (vent) sill += 0.91
            if (!i && hood) {
              shadow(u, 3.68, 3.73, 1.16)
              box(u, 3.72, 0.683, 3.29, 0.147, 1.42, 0x79524a)
              box(u, 3.59, 0.67, 3.1, 0.173, 1.34, 0xb8ae9e)
              for (const sign of [-1, 1])
                rod(local(u + sign * 1.16, 2.82, 0.075), local(u + sign * 1.16, 3.56, 1.18), 0.112, 0xb5b0a2)
            }
          }
          const onBalcony = balcony && i >= (end ? 2 : 1)
          if (onBalcony) width = 2.13
          const variant = Math.floor(random() * 8)
          if (!i && (u === pharmacy || open.some(({ plan, glazed }) => glazed?.some(({ left, right }) => abs(plan.along + (left + right) / 2 - u) < .3)))) continue
          const pane = stair ? 3 : (wide || onBalcony ? 8 : 0) + variant
          if (nine) nine.window({ i, u, pane, sill, width, height, stair, onBalcony, shopWindow })
          else {
            const trim =
              historical && pane % 3 === 0 ? 0x779d97 : historical && pane % 3 === 1 ? 0x957d69 : 0xfffdf5
            const paint = stair || vent || shopWindow ? image : roomImage
            paint(pane, u, sill, width, height, 0.065, stair ? 0xbdb6ac : trim)
            if (!vent) windowFrame(u, sill, width, height, historical ? oldFinish.get(id)?.frames ?? 0xc0af99 : 0xaaa89e)
            if (onBalcony) {
              // Extend the left sash down to the balcony threshold as a door.
              const door = u - width * .312
              box(door, y + .46, .061, .76, .78, .14, 0xd5d3c8)
              box(door, y + .47, .137, .6, .53, .033, 0xabaea6)
              box(u + .37, sill - .028, .104, width - .7, .066, .25, 0xb6b1a8)
            } else box(u, sill - .034, .104, width + .095, .078, .26, 0xc5bfb2)
            shadow(u, sill, width + 0.33, 0.33)
          }
          if (onBalcony) {
            let glass =
              end && cornerStore
                ? id === 23984021
                  ? u < L / 2 && i === 2
                  : u > L / 2 ? i === 1 : i < 3
                : !end && (loggia || random() < 0.48)
            let rail = pick([0xd3d4cd, 0xbbc2b6, 0x8f9d94, 0xa3b3b9, 0x7b756c])
            // Green top and lower enclosures either side of the pharmacy.
            if (pharmacy && abs(u - pharmacy) < 3) {
              glass = u === pharmacy || i === 1
              rail = (u === pharmacy ? i === 3 : i === 1) ? 0x7eaa81 : 0xd2cfc1
            }
            if (id === 23984021 && end) rail = 0xbcc2cd
            if (id === 23984018 && end) rail = 0xd8c8a2
            const depth = loggia ? 1.23 : 1.059
            const slab = y + 0.02
            shadow(u, slab, span + 0.48, 0.93)
            box(u, slab, depth * 0.48, span + 0.12, 0.147, depth + 0.08, 0xada89c)
            box(u, slab + 0.98, depth, span + 0.055, 0.061, 0.067, 0x484949)
            if (glass) {
              const first = glazing.vertices.length / 3
              box(u, slab + 0.53, depth, span, 0.88, 0.085, rail)
              if (id === 23984021) {
                for (let j = 1; j <= 5; j++)
                  box(u, slab + .09 + j * .146, depth + .047, span, .019, .022, 0x878882)
              } else for (let j = .11; j < span; j += .23)
                box(u - span / 2 + j, slab + .54, depth + .049, .022, .84, .023, 0x77766c)
              const count = loggia ? 2 : 1
              for (let j = 0; j < count; j++)
                image(
                  16 + Math.floor(random() * 4),
                  u + span * ((j + 0.5) / count - 0.5),
                  slab + 1,
                  span / count,
                  1.72,
                  depth,
                  0xd8e2e2,
                )
              for (const sign of [-1, 1]) {
                const edge = u + sign * (span / 2 - .033)
                box(edge, slab + .54, depth / 2, .07, .93, depth, rail)
                box(edge, slab + 1.85, depth, .094, 1.77, .105, 0xd0d1c6)
                const point = (h, w) => local(edge, slab + h, w)
                glazing.face(
                  [point(1, .02), point(1, depth), point(2.72, depth), point(2.72, .02)],
                  0xbec9cc, atlas.uv((pane + 3) % 8),
                )
              }
              enclosedBalconies.push([first, glazing.vertices.length / 3])
              box(u, slab + 2.77, depth * 0.48, span + 0.14, 0.117, depth + 0.14, 0xb8b8ad)
            } else {
              for (const sign of [-1, 1]) {
                const edge = u + sign * (span / 2 - .016)
                for (const h of [.19, .98])
                  box(edge, slab + h, depth / 2, .049, .05, depth, 0x404846)
                for (let j = 0; j < 6; j++)
                  box(edge, slab + .53, depth * (j + .22) / 6, .034, .92, .034, 0x3d4444)
              }
              for (let j = 0; j <= 17; j++)
                box(u + span * (j / 17 - 0.5), slab + 0.5, depth, 0.029, 0.92, 0.038, 0x3d4444)
              box(u, slab + 0.19, depth, span, 0.046, 0.045, 0x333b3c)
              balconyDetails({ solid, local, box, u, slab, depth, span })
            }
          }
        }
      }

      if (nine) nine.finish(shops)
      openUp()
      for (const entry of entries) {
        if (ownDoor.has(entry)) continue
        const { u, type } = entry
        const shop = type === 'shop' || (end9 && type === 'yes')
        const width = shop ? 1.48 : 1.61
        const level = at(u, 0.74)
        const landing = level + (shop ? 0.45 : 0.245)
        const head = landing + 2.22
        box(u, landing + 1.1, 0.061, width + 0.22, 2.33, 0.22, 0x49433f)
        const style =
          cornerStore && (id === 23984021 || !shop) ? 21 : shop ? 26 : 20 + Math.floor(random() * 4)
        image(style, u, landing, width, 2.22, 0.197)
        if (cornerStore && shop && style === 21) doorParts(box, u, landing, 0.197, width, 2.22, style)
        if (!shop) doorParts(box, u, landing, 0.197, width, 2.22, style)
        if (!shop) {
          shadow(u, head + 0.09, width + 1.86, 1.36)
          box(u, head + 0.13, 0.751, width + 1.21, 0.16, 1.68, 0x56514c)
          box(u, head + 0.21, 0.75, width + 1.33, 0.065, 1.78, 0x7f817b)
          tops.roof.awning(local, u, head + 0.2425, 0.75, width + 1.33, 1.78)
          porchLight(u, head - .011)
          for (const dir of [-1, 1]) {
            const s = u + dir * (width * 0.5 + 0.32)
            rod(local(s, head - 0.55, 0.07), local(s, head + 0.03, 1.22), 0.033, 0x565555)
          }
          if (type === 'staircase') {
            // Painted door surround, enamel address plate and communal noticeboard.
            const casing = panel ? 0x657380 : 0x727368
            for (const s of [-1, 1])
              box(u + s * (width / 2 + .282), landing + 1.11, .035, .52, 2.27, .087, casing)
            if (atlas.ids.has(id))
              image(atlas.ids.get(id), u + width / 2 + .327, landing + 1.17, .444, .333, .098)
            const left = u - width / 2 - .327
            box(left, landing + 1.24, .106, .49, .4, .072, 0x393c3e)
            image(atlas.notices, left, landing + 1.06, .467, .357, .151)
          }
        }
        const count = max(1, min(6, round((landing - at(u, 1.6)) / 0.15)))
        const stairWidth = width + 0.68
        for (let i = 0; i < count; i++) {
          const rise = landing - i * 0.15
          const depth = 1.12 + 0.304 * i
          const run = i ? .304 : 1.12
          const center = depth - run / 2
          const low = min(at(u, depth), at(u, 0), rise) - 0.58
          box(u, (low + rise) / 2, center, stairWidth, rise - low, run, 0x908a81)
          box(u, rise - 0.04, depth - 0.104, stairWidth + 0.055, 0.082, 0.275, 0xb7afa0)
          steps.add(local(u, 0, center), angle, stairWidth, run + .001, base + rise)
        }
        terrace(u, 1.65, stairWidth + 0.31, 1.24)
      }
      if (L > 15) {
        for (let u = 1.6; u < L - 1; u += 6.1) {
          if (entries.some((d) => abs(d.u - u) < 1.9) || at(u, 0.25) > 0.128) continue
          box(u, 0.305, 0.043, 0.58, 0.234, 0.102, 0x363736)
          for (let j = -2; j <= 2; j++) box(u + j * 0.096, 0.31, 0.095, 0.024, 0.21, 0.026, 0x837e76)
        }
      }
    }

    if (nursery) {
      nurseryRoof({ ring, levels, y: base + eaves, frame, rod, tops })
    } else if (pitched || id === 138475038) {
      const { local, box } = frame(front.x, base, front.z, front.angle)
      const L = front.length
      const width = id === 138475038 ? 14.74 : sides[(sides.indexOf(front) + 1) % sides.length].length
      const l = id === 138475038 ? -0.91 : -0.49,
        r = L + (id === 138475038 ? 1.36 : 0.49)
      const a = local(l, eaves, 0.49),
        b = local(r, eaves, 0.49),
        c = local(r, eaves, -width - 0.49),
        d = local(l, eaves, -width - 0.49)
      if (id === longHouse) {
        // Recess in the back wall under the eaves and the small central
        // cross gable above the street-facing section of no. 8.
        solid.face(
          [
            local(8.7, eaves, -width),
            local(L - 8.7, eaves, -width),
            local(L - 8.7, eaves, -width + 2.2),
            local(8.7, eaves, -width + 2.2),
          ],
          0x67625e,
        )
        const left = local(L * 0.5 - 3.8, eaves, 0.59),
          right = local(L * 0.5 + 3.8, eaves, 0.59),
          peak = local(L * 0.5, eaves + 1.59, 0.59)
        const back = local(L * 0.5, eaves + 1.59, -width * 0.45)
        solid.face([left, right, peak], tint, null, [0, 1, 2])
        for (const point of [left, right]) tops.face([point, peak, back], 0x9c493c, null, [0, 1, 2])
      }
      const hip =
        id === dormId ||
        id === 183583321 ||
        schoolRow.has(id) ||
        railHip ||
        end9 ||
        id === 183583310 ||
        info['roof:shape'] === 'hipped'
      const p = local(hip ? width * 0.43 : l, eaves + roofRise, -width / 2)
      const q = local(hip ? L - width * 0.43 : r, eaves + roofRise, -width / 2)
      tops.face([a, b, q, p], roof)
      tops.face([c, d, p, q], roof)
      if (id === 183583315) {
        for (const [x, out] of [[l, -1], [r, 1]])
          pioneerGable({ local, box, solid, eaves, width, rise: roofRise, x, out })
      } else {
        const ends = hip ? tops : solid
        ends.face([a, p, d], hip ? roof : tint, null, [0, 1, 2])
        ends.face([b, c, q], hip ? roof : tint, null, [0, 1, 2])
      }
      if (schoolRow.has(id)) {
        schoolRoof(schoolRow.get(id), { local, box, rod, solid, L, width, eaves, rise: roofRise })
        return
      }
      // These two have their own offset stacks, set out from the end wall.
      if (id === 138475045 || id === 138475048) return
      for (let i = 6; i < L - 4; i += 10) {
        box(i, eaves + roofRise * 0.97, -width * 0.39, 1.08, railHip ? 2.64 : 1.55, 0.69, 0xaba494)
        box(i, eaves + roofRise * 0.97 + (railHip ? 1.356 : 0.81), -width * 0.39, 1.28, 0.117, 0.88, 0x42484b)
        tops.roof?.vents?.push(local(i, eaves + roofRise * .97 + (railHip ? 1.42 : .88), -width * .39))
      }
    } else {
      tops.face(
        ring.map(([x, z]) => [x, base + eaves, z]),
        roof,
        null,
        T.ShapeUtils.triangulateShape(
          ring.map((p) => new T.Vector2(...p)),
          [],
        ).flat(),
      )
      if (school) {
        schoolVents(frame, base + eaves)
        schoolStairs({ frame, base, bricks, tops })
      }
      if (panel && !easternHeights.has(id))
        for (const { x, z, angle, doors } of sides) {
          const { box } = frame(x, base + eaves, z, angle)
          for (const door of doors)
            if (door.type === 'staircase') {
              box(door.u, 0.81, -3.1, 3.38, 1.62, 2.94, 0xb9b5aa)
              box(door.u, 1.67, -3.1, 3.73, 0.17, 3.25, 0x6e6b66)
            }
        }
    }
  }
  data.buildings.forEach(building)
  brickWing({ frame, rod, scene, Batch, surface, bricks, facings, concrete, redWalls, tops, solid, glazing, atlas, apron })
  bathhouse({ data, frame, rod, solid, tops, apron, redWalls, glazing, atlas, steps, scene, Batch, surface })
  localFrontages({ data, H, frame, rod, tops, solid, apron, glazing, atlas, steps })
  cornerHouse({
    east,
    scene,
    H,
    frame,
    rod,
    tops,
    solid,
    glazing,
    atlas,
    steps,
    assets,
    surface,
    Batch,
    contacts,
  })
  upperHouses({
    tops,
    scene,
    data,
    surface,
    Batch,
    assets,
    H,
    frame,
    parts,
    rod,
    glazing,
    atlas,
    contacts,
    steps,
    season,
  })
  pioneer.finish()
  east.finish()
  tiled.finish()
  court.finish()
  west.finish()
  parts.finish()
  for (const [batch, map, options] of [
    [bricks, materials.brick],
    // More than the bias of the boxes.
    [facings, materials.brick, { polygonOffset: true, polygonOffsetUnits: -4 }],
    [concrete, materials.concrete],
  ]) {
    // Cool diffuse fill on the shaded side. Keep the local brick and joint
    // colours in the bounce light, including the two-tone school masonry.
    const facade = batch.finish(scene, map, options, true)
    facade.material.onBeforeCompile = (shader) => {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        'outgoingLight += diffuseColor.rgb * vec3(.154,.179,.205);\n#include <opaque_fragment>',
      )
    }
  }
  const shadow = contacts.finish(scene, shade)
  shadow.material = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
  })
  // Panes lie a centimetre in front of their frames, which are boxes.
  const windows = glazing.finish(scene, atlas.texture, {
    polygonOffset: true,
    polygonOffsetUnits: -4,
    emissive: white,
    emissiveMap: atlas.texture,
    emissiveIntensity: 0.27,
  })
  // One stable light level per window, independent of camera or season.
  const panes = windows.geometry.getAttribute('position')
  const room = new Float32Array(panes.count)
  for (let i = 0; i < panes.count; i += 4) {
    const n = Math.sin(panes.getX(i) * 12.89 + panes.getY(i) * 3.3 + panes.getZ(i) * 7.41) * 44752
    room.fill(n - Math.floor(n), i, i + 4)
  }
  // Front and side panes of an enclosure belong to the same room.
  for (const [first, end] of enclosedBalconies) room.fill(room[first], first, end)
  windows.geometry.setAttribute('room', new T.BufferAttribute(room, 1))
  // Ordinary windows only. The outer glass of an enclosed balcony
  // borrows the window light, but never a second copy of its occupant.
  const aspects = new Float32Array(panes.count)
  for (const [first, aspect] of apartments) aspects.fill(aspect, first, first + 4)
  windows.geometry.setAttribute('roomAspect', new T.BufferAttribute(aspects, 1))
  windows.material.userData.homeWindows = 'atlas'
  // Only the upper atlas cells are glazing. A grazing view catches more
  // skylight, fading towards the ground and leaving opaque signs unchanged.
  windows.material.onBeforeCompile = (shader) => {
    shader.uniforms.atlasRows = { value: atlas.rows }
    shader.fragmentShader =
      'uniform float atlasRows;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
      vec2 cell=vec2(vMapUv.x*8.,(1.-vMapUv.y)*atlasRows);
      // Match the 256 x 192 fittings atlas. Keep reflections and room
      // lighting inside the glazing, clear of dividers and transoms.
      float tile=floor(cell.x)+floor(cell.y)*8.;
      vec2 px=fract(cell)*vec2(256.,192.);
      float leaves=2.+floor(tile/8.);
      float sash=abs(fract((px.x-26.)*leaves/204.)-.5);
      float glass=(1.-step(20.,tile))*smoothstep(0.,2.,69.-abs(px.y-96.))
                 *step(abs(px.x-128.),102.)*smoothstep(2.,5.,(.5-sash)*204./leaves);
      if(mod(tile,4.)==2. || tile>=16.) glass*=smoothstep(2.,4.,abs(px.y-67.));
      vec3 toEye=normalize(vViewPosition);
      float incidence=1.-abs(dot(toEye,normal));
      float up=inverseTransformDirection(-toEye,viewMatrix).y;
      vec3 light=mix(vec3(.11,.14,.12),vec3(.59,.76,.92),smoothstep(-.16,.37,up));
      outgoingLight=mix(outgoingLight,light,glass*(.045+.51*pow(incidence,3.5)));
      #include <opaque_fragment>
    `,
      )
  }
  return {
    height: steps.height, rooms: updateShops.map(update => update.furnish),
    updateShops: (eye, state) => { for (const update of updateShops) update(eye, state) },
  }
}
