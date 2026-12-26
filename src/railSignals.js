import * as T from 'three'

// First points beyond the station at either end, followed by the setback
// on the open line. Leave the longer approach on the electrified side.
const entrances = [
  { x: 496.1, z: 578.2, direction: 1, setback: 110 },
  { x: 1571, z: 1761.2, direction: -1, setback: 370 },
]

const black = 0x171919, iron = 0x423e39
const heights = [6.56, 6.05, 5.54, 4.5, 3.99]

function mast({ box, local }, rod, direction) {
  // Concrete footing, cable box and the ladder on the back of the mast.
  box(0, .18, 0, .63, .89, .66, 0x898278)
  box(0, .666, 0, .49, .096, .5, iron)
  rod(local(0, .69, 0), local(0, 6.7, 0), .128, 0x888278)
  box(0, 1.04, -.317, .33, .65, .3, 0x56564d)
  box(0, 1.376, -.317, .367, .055, .34, iron)
  rod(local(0, 1.38, -.25), local(0, 4.28, -.15), .018, iron)
  for (const side of [-1, 1]) {
    const w = .166 * side
    rod(local(-.385, .84, w), local(-.385, 6.72, w), .021, iron)
    for (const h of [1.26, 3.72, 5.8])
      rod(local(-.385, h, w), local(-.03, h, .07 * side), .025, iron)
  }
  for (let i = 0; i < 18; i++)
    box(-.385, 1.06 + i * .323, 0, .034, .03, .36, 0x584e43)

  // White identification plate, Ч towards Petersburg, Н away from it.
  box(.139, 2.97, 0, .032, .445, .288, 0xeee9d9)
  box(.16, 2.97, -.079, .015, .303, .033, black)
  box(.16, 2.97, 0, .015, .035, .178, black)
  box(.16, direction > 0 ? 3.04 : 2.97, .079, .015, direction > 0 ? .163 : .303, .033, black)

  // Rounded black backing boards, cast lens housings and retaining rings.
  for (const [low, high] of [[5.54, 6.56], [3.99, 4.5]]) {
    box(.206, (low + high) / 2, 0, .073, high - low, .876, black)
    for (const h of [low, high]) rod(local(.168, h, 0), local(.241, h, 0), .438, black)
  }
  for (const h of heights) {
    rod(local(.046, h, 0), local(.346, h, 0), .217, 0x282829)
    rod(local(.345, h, 0), local(.402, h, 0), .172, 0x101011)
  }
}

const stop = new T.Color(0xff2408), yellow = new T.Color(0xffb921)
const dark = [0x282117, 0x16221b, 0x2d1511, 0x282117, 0x202224].map(c => new T.Color(c))

// The freight takes a diverging route at reduced speed with the onward
// route open. Two yellows, upper flashing (ЖмЖ), as in the Russian
// signalling instruction, «Входные светофоры». See also
// https://ru.wikipedia.org/wiki/Железнодорожный_светофор
export function railSignals({ scene, route, H, frame, rod, plants, reduced }) {
  if (!route) return { signals: [], update: () => false }
  const hood = new T.CylinderGeometry(.183, .183, .345, 12, 1, true, -Math.PI, Math.PI)
    .rotateZ(-Math.PI / 2).translate(.533, 0, 0)
  const enamel = new T.MeshLambertMaterial({ color: black, side: T.DoubleSide })
  const glass = new T.CircleGeometry(.144, 20)
  glass.attributes.position.setZ(0, .028)
  glass.rotateY(Math.PI / 2).translate(.407, 0, 0)
  const rgb = new Float32Array(3 * glass.attributes.position.count).fill(.73)
  rgb.set([2, 1.55, 1.35])
  glass.setAttribute('color', new T.BufferAttribute(rgb, 3))
  const bulb = new T.MeshBasicMaterial({ vertexColors: true })
  // Like the lit carriage interior, the lenses supply their own colour.
  // Keep the night sky's blue tint on the castings alone.
  bulb.userData.cabin = true

  const signals = entrances.map(({ x: a, z: b, direction, setback }) => {
    const s = route.nearest(a, b).s - direction * setback
    const centre = route.sample(s, new T.Vector3())
    const tangent = route.sample(s + direction, new T.Vector3()).sub(centre).setY(0).normalize()
    // Stand on the driver's right. The local X axis looks back up the line.
    const x = centre.x - tangent.z * 3.55, z = centre.z + tangent.x * 3.55, y = H(x, z)
    const angle = Math.atan2(-tangent.z, -tangent.x)
    mast(frame(x, y, z, angle), rod, direction)
    plants.posts.push(x, y + 6.7, z, .319)
    const shades = new T.InstancedMesh(hood, enamel, heights.length)
    const lamps = new T.InstancedMesh(glass, bulb, heights.length)
    const matrix = new T.Matrix4()
    for (const [i, height] of heights.entries()) {
      matrix.makeRotationY(-angle).setPosition(x, y + height, z)
      shades.setMatrixAt(i, matrix)
      lamps.setMatrixAt(i, matrix)
      lamps.setColorAt(i, i === 2 ? stop : dark[i])
    }
    lamps.instanceColor.setUsage(T.DynamicDrawUsage)
    scene.add(shades, lamps)
    const bounds = new T.Sphere(new T.Vector3(x, y + 5.28, z), 2)
    return { x, y, z, s, direction, bounds, lamps, clear: false, upper: false }
  })

  // Use distance so the aspect remains valid if the engine brakes to a
  // stand. Both entrances protect the train throughout the passage.
  function update(head, direction, seconds) {
    let changed = false
    for (const signal of signals) {
      const ahead = (signal.s - head) * direction
      const clear = direction === signal.direction && ahead > 0 && ahead <= 480
      const upper = clear && (reduced || seconds == null || seconds % 1.2 < .6)
      if (clear === signal.clear && upper === signal.upper) continue
      signal.clear = clear
      signal.upper = upper
      const { lamps } = signal
      lamps.setColorAt(0, upper ? yellow : dark[0])
      lamps.setColorAt(2, clear ? dark[2] : stop)
      lamps.setColorAt(3, clear ? yellow : dark[3])
      lamps.instanceColor.needsUpdate = true
      changed = true
    }
    return changed
  }
  return { signals, update }
}
