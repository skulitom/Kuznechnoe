import * as T from 'three'
import { lidMounts, tiltLid } from './binLids.js'
import { carbonInk } from './carbonInk.js'
import { binKey, marks } from './claimPlan.js'
import { merge, part, plain } from './foodParts.js'
import { story } from './gameMode.js'
import { oldSet } from './litterPlan.js'

// After the slide on the old set has moved, the nearest two covers
// answer in turn. Each clack lands on the frame the cover drops shut.
export function clockInLids(bins, at) {
  if (!story() || !bins) return null
  const distance = b => Math.hypot(b.x - at.x, b.z - at.z)
  const taps = bins.filter(b => distance(b) < 8).sort((a, b) => distance(a) - distance(b))
    .slice(0, 2).map((bin, i) => ({ bin, key: binKey(bin), beat: i ? 1.45 : .88 }))
  return taps.length ? { taps, age: 0 } : null
}

export function tickLids(response, dt, clack) {
  if (!story()) return null
  const before = response.age
  response.age += dt
  for (const { beat, bin } of response.taps) if (before < beat && response.age >= beat) clack(bin)
  return response.age < 1.56 ? response : null
}

export const knockBeats = [.16, .38]

// The paper lifts a little as you approach. Use the actual out-facing rim,
// so that turning toward one cover doesn't move the whole row.
function approach(scene, s, source, only) {
  if (!Number.isFinite(s.yaw)) return
  const lookX = -Math.sin(s.yaw), lookZ = -Math.cos(s.yaw)
  let best, lift = 0
  for (const m of lidMounts(scene) ?? []) {
    if (only && m !== only) continue
    const x = m.pose.elements[12] - s.x, z = m.pose.elements[14] - s.z
    const d2 = x * x + z * z
    if (d2 >= 25 || !d2 || m.key === source) continue
    const d = Math.sqrt(d2), facing = (lookX * x + lookZ * z) / d
    const up = T.MathUtils.smoothstep(facing, .86, .99) * T.MathUtils.smoothstep(5 - d, 0, 3.5)
    if (up > lift) {
      best = m
      lift = up
    }
  }
  if (best && !s.sheltered) return { mount: best, angle: .38 * lift }
}

function coverView(scene, reduced) {
  const frame = { raised: undefined, angle: 0, changed: false }
  return (s, source, ride, near) => {
    const response = s && !source && !ride ? s.lidResponse : null
    const tap = response?.taps.find(({ beat }) => response.age >= beat - .52 && response.age < beat)
    let mount, angle = 0
    if (tap) {
      mount = lidMounts(scene)?.find(m => m.key === tap.key)
      const t = tap.beat - response.age
      const lift = T.MathUtils.smoothstep(.52 - t, 0, .24)
      const drop = Math.max(0, 1 - t / .16)
      angle = reduced ? .62 : .92 * lift * (1 - drop * drop)
    } else if (s && !reduced) {
      const [one, two] = knockBeats
      if (source && s.knock && s.knock.age < two) {
        // The two impacts come from just one hinge, even though a duplicate
        // may be collected elsewhere. The second kick is the stronger one.
        const { key, age } = s.knock
        if (key && key !== source) {
          mount = lidMounts(scene)?.find(m => m.key === key)
          const first = age < one, t = first ? age / one : (age - one) / (two - one)
          angle = (first ? .35 : .61) * 4 * t * (1 - t)
        }
      } else if (near) {
        mount = near.mount
        angle = near.angle * (s.knock ? T.MathUtils.smoothstep(s.knock.age, two, .82) : 1)
      }
    }
    if (!angle) mount = undefined
    frame.changed = frame.raised !== mount || frame.angle !== angle
    if (frame.changed) {
      if (frame.raised && frame.raised !== mount) tiltLid(frame.raised, 0)
      if (mount) tiltLid(mount, angle)
      frame.raised = mount
      frame.angle = angle
    }
    return frame
  }
}

// Millimetres from the little hinge. Both sides take a carbon impression.
function ticket(mark, parcel, chair = false) {
  const stock = new T.Shape().moveTo(-95, 0).lineTo(95, 0).lineTo(95, 101)
    .lineTo(77, 119).lineTo(-95, 119).closePath()
  for (const x of [-82, 82]) for (let j = 0; j < 5; j++)
    stock.holes.push(new T.Path().absarc(x, 18 + j * 18, 3.6, 0, Math.PI * 2))
  const parts = [part(new T.ExtrudeGeometry(stock, { depth: 1.7, bevelEnabled: false, curveSegments: 4 }), chair ? 0xc0e0df : 0xffedc2)]
  const blue = 0x304775, red = 0xab3c29
  for (const [side, z] of [[1, 2.1], [-1, -.4]]) {
    const line = (x, y, w, h, color, relief = 0) =>
      parts.push(part(new T.BoxGeometry(w, h, .5), color).translate(side * x, y, z + side * relief))
    line(0, 108, 132, 7, parcel ? red : blue)
    line(0, 15, 132, 2, blue)
    if (marks.includes(mark)) parts.push(carbonInk(mark).scale(1.2 * side, 1.2, 1).translate(-33 * side, 62, z))
    if (!mark && !parcel && !chair) {
      // Same flap as the envelope hanging directly below. No personal mark.
      line(0, 61, 90, 52, blue)
      line(0, 61, 79, 41, 0xffedc2, .55)
      for (const sign of [-1, 1])
        parts.push(part(new T.BoxGeometry(53, 6, .5), blue).rotateZ(.62 * sign)
          .translate(21 * sign, 70, z + side * 1.1))
      line(0, 55, 12, 12, red, 1.7)
    } else if (chair) {
      line(18, 62, 6, 62, blue)
      line(36, 82, 36, 20, 0xa8723c)
      line(36, 82, 36, 4, red, .4)
      line(39, 54, 50, 9, blue)
      line(59, 41, 6, 23, blue)
      line(19, 28, 23, 4, red)
      line(58, 28, 23, 4, red)
    } else if (parcel) {
      line(37, 58, 52, 43, 0xb8733e)
      line(37, 79, 57, 9, 0xe2ab62, .24)
      line(37, 56, 53, 5, red, .35)
      line(37, 60, 6, 48, red, .55)
    } else {
      for (let i = 0; i < 3; i++) line(33 - i * 3, 84 - 10 * i, 58 - i * 6, 3, blue)
      for (let i = 0; i < 11; i++) line(6 + i * 5, 42, 1.5 + i % 3, 19, red)
    }
  }
  return merge(parts).scale(.001, .001, .001).translate(-.009, .014, -.012)
}

// The first lid swallows the sample as it shuts. The second keeps it in
// view for late arrivals, until this walker posts their own drawing.
function lidsAndCollection(scene, reduced) {
  let pair, sheet
  const cover = coverView(scene, reduced)
  const tilt = new T.Matrix4()
  return (s, source, ride) => {
    const response = s && s.lidResponse
    const ready = s && s.routine?.collection && !source && !s.benchFare && !s.knock &&
      (!s.claimStage || s.claimStage === 'slip') && !s.hasToken && !s.neural &&
      (!response || response.scheduled) && (s.x - oldSet.x) ** 2 + (s.z - oldSet.z) ** 2 < 32 ** 2
    if (ready) pair ??= clockInLids(lidMounts(scene), oldSet)?.taps
    let mount, lift = 1
    if (ready && pair?.length === 2) {
      const [first, second] = pair
      const age = response?.age ?? Infinity
      const start = age < first.beat ? first : second
      const elapsed = age - (start.beat - .52)
      if (elapsed >= 0) {
        mount = start.bin
        if (!reduced) {
          lift = T.MathUtils.smoothstep(elapsed, 0, .24)
          if (start === first) lift *= 1 - T.MathUtils.smoothstep(elapsed, .35, .52)
        }
      }
    }
    const slip = s && (!s.claimStage || s.claimStage === 'slip') && !s.stairStep && !s.hasToken && !s.neural && !s.hasEnvelope
    const near = s && !ride && !response?.scheduled && (mount || (slip && !ready) || s.claimStage === 'posted') &&
      approach(scene, s, source)
    const frame = cover(s, source, ride, near)
    // The first bin faces away from the front steps. On the blind side the
    // folded flap peeks over the rim, with the seal facing up the stairs.
    let folded = false
    if (!mount && near && slip && !source && !response && !s.knock) {
      const { pose, x, z } = near.mount
      if ((s.x - x) * pose.elements[8] + (s.z - z) * pose.elements[10] < 0) {
        mount = near.mount
        folded = true
        lift = reduced ? 1 : T.MathUtils.smoothstep(near.angle, 0, .085)
      }
    }
    if (sheet) sheet.visible = !!mount
    if (!mount) return frame
    if (!sheet) {
      sheet = new T.Mesh(ticket(), plain())
      sheet.name = 'collection sheet'
      sheet.matrixAutoUpdate = false
      scene.add(sheet)
    }
    const raised = mount === frame.raised
    if (raised) mount.mesh.getMatrixAt(mount.index, sheet.matrix)
    else sheet.matrix.copy(mount.pose)
    const roll = folded ? 1.4 - 1.15 * lift + frame.angle : -1.49 + 1.14 * lift + (raised ? frame.angle * .55 : 0)
    sheet.matrix.multiply(tilt.makeRotationX(roll))
    sheet.matrixWorldNeedsUpdate = true
    return frame
  }
}

// The paper travels with the actual cover, including the raised railway
// platform. Copies are local to a walker, just like the contents of the bin.
export function binReplyView(scene, reduced) {
  const copies = [], tilt = new T.Matrix4()
  const cover = lidsAndCollection(scene, reduced)
  const still = new T.Matrix4().makeRotationX(-.35)
  let shape, fare, lastMark, lastParcel, from, x, z, animated, boarding
  return s => {
    const active = s.mode === 'walk' && story()
    const source = active && s.replyFrom, ride = active && s.benchFare === 'held'
    const { changed, raised } = cover(active && s, source, ride)
    if (!source && !ride) {
      if (from || boarding) for (const copy of copies) copy.visible = false
      from = boarding = undefined
      return
    }
    const parcel = s.claimStage !== 'posted', mark = s.claimMark
    const moving = !reduced && !!s.knock
    if (!changed && !moving && !animated && source === from && ride === boarding && parcel === lastParcel && mark === lastMark &&
        Math.abs(x - s.x) < 2 && Math.abs(z - s.z) < 2) return
    x = s.x
    z = s.z
    boarding = ride
    from = source
    if (lastMark !== mark || lastParcel !== parcel) {
      shape?.dispose()
      fare?.dispose()
      shape = fare = undefined
      lastMark = mark
      lastParcel = parcel
    }
    animated = moving
    const age = moving ? s.knock.age : 1
    const lift = T.MathUtils.smoothstep(age, .12, .32) * .44 + T.MathUtils.smoothstep(age, .34, .62) * .56
    tilt.makeRotationX(-1.49 + lift * 1.14 + .2 * Math.sin(age * 33) * lift * (1 - age))
    let n = 0
    for (const mount of lidMounts(scene) ?? []) {
      if ((x - mount.x) ** 2 + (z - mount.z) ** 2 > 18 ** 2) continue
      // A delivery takes precedence on its own lid. The other lids still
      // show the ticket, including the bin that sent the parcel.
      const delivery = source && mount.key !== source
      if (!delivery && !ride) continue
      const paper = delivery ? (shape ??= ticket(mark, parcel)) : (fare ??= ticket(mark, false, true))
      if (!copies[n]) {
        const sheet = new T.Mesh(paper, plain())
        sheet.name = 'bin reply'
        sheet.matrixAutoUpdate = false
        copies.push(sheet)
        scene.add(sheet)
      }
      const copy = copies[n++]
      copy.geometry = paper
      copy.visible = true
      if (mount === raised) mount.mesh.getMatrixAt(mount.index, copy.matrix)
      else copy.matrix.copy(mount.pose)
      const answers = moving && delivery && s.knock.key === mount.key
      copy.matrix.multiply(answers ? tilt : still)
      copy.matrixWorldNeedsUpdate = true
    }
    for (; n < copies.length; n++) copies[n].visible = false
  }
}
