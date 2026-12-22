import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { rocketModel } from './rocketModel.js'
import { sparklerModel } from './sparklerView.js'
import { jacketColor } from './partyPlayers.js'

const wool = new T.MeshLambertMaterial({ color: 0x334b64 })
const trim = new T.MeshLambertMaterial({ color: 0xffbf54 })
const grips = {}

// Local -Z points away from the walker. Shape the glove around the actual
// stick or ball, then use the same mesh at the camera and on other walkers.
function glove(rocket) {
  const parts = []
  function oval(x, y, z, w, h, d) {
    parts.push(new T.SphereGeometry(1, 16, 10).scale(w, h, d).translate(x, y, z))
  }
  function finger(radius, ...points) {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    parts.push(new T.TubeGeometry(curve, 14, radius, 10))
    oval(...points.at(-1), radius, radius, radius)
  }
  if (rocket) {
    oval(.035, 0, 0, .028, .055, .049)
    oval(.034, -.01, .035, .034, .043, .042)
    for (let i = 0; i < 4; i++) {
      const y = .039 - .026 * i
      const x = i === 3 ? -.021 : -.024
      finger(i === 3 ? .012 : .0135, [.036, y, -.008], [.012, y, -.025],
        [x, y, -.018], [x, y - .002, .012], [-.005, y - .003, .022])
    }
    // Thumb crosses the curled index and middle fingers on the near side.
    finger(.017, [.044, .003, .032], [.024, .029, .043], [-.005, .024, .044], [-.026, .01, .032])
  } else {
    oval(.014, -.076, .005, .062, .031, .059)
    oval(.03, -.074, .042, .043, .033, .047)
    for (let i = 0; i < 4; i++) {
      const a = -.88 + i * .52
      const arc = (r, y) => [r * Math.cos(a), y, r * Math.sin(a)]
      finger(.016, arc(.035, -.077), arc(.069, -.056), arc(.089, -.019), arc(.084, .043 - .01 * i))
    }
    finger(.02, [.018, -.074, .036], [-.02, -.055, .063], [-.05, -.029, .066], [-.066, 0, .056])
  }
  return mergeGeometries(parts)
}

export function carryHand(rocket, item) {
  const hand = new T.Group()
  grips[rocket] ??= glove(rocket)
  hand.add(new T.Mesh(grips[rocket], wool), item ?? rocketModel())
  return hand
}

export function carryView(camera, ball) {
  const sleeve = new T.MeshLambertMaterial()
  const group = new T.Group()
  const arm = new T.Group()
  group.add(arm)
  camera.add(group)
  function band(y, length, top, bottom, material) {
    const mesh = new T.Mesh(new T.CylinderGeometry(top, bottom, length, 24), material)
    mesh.position.y = y
    arm.add(mesh)
  }
  band(-.18, .27, .057, .084, sleeve)
  band(-.49, .352, .084, .098, sleeve)
  band(-.019, .067, .044, .057, wool)
  band(-.015, .006, .052, .053, trim)
  band(-.028, .004, .054, .055, trim)
  arm.rotation.set(-.82, 0, .48)
  let fist, palm, wand, spark
  return (s, play, visible, slot, reduced) => {
    const rocket = !!s.rocket, sparkler = !!s.sparkler
    const follow = !reduced && play?.release < .23
    group.visible = visible && (rocket || sparkler || !!s.snowball || follow)
    if (!group.visible) return
    if (rocket && !fist) {
      fist = carryHand(true)
      group.add(fist)
    }
    if (sparkler && !wand) {
      spark = sparklerModel()
      wand = carryHand(true, spark.stick)
      group.add(wand)
    }
    if (!rocket && !sparkler && !palm) {
      palm = carryHand(false, ball)
      group.add(palm)
    }
    if (fist) fist.visible = rocket
    if (wand) wand.visible = sparkler
    if (palm) palm.visible = !rocket && !sparkler
    ball.visible = !!s.snowball
    sleeve.color.setHex(jacketColor(slot))
    if (rocket || sparkler) arm.position.set(.039, -.023, .05)
    else arm.position.set(.033, -.081, .052)

    // Bring the new item up from below the frame, briefly towards the
    // centre of view, then settle the wrist back into the carrying pose.
    const reach = follow && !s.snowball ? 1 - play.release / .23 : 0
    const age = reduced || s.reaching || follow ? 1 : play.lift
    const lift = T.MathUtils.smoothstep(age, 0, .24)
    const present = lift * (1 - T.MathUtils.smoothstep(age, .15, .36))
    // Keep the grip just above the Jump button on portrait displays.
    const h = .43 / camera.projectionMatrix.elements[5]
    const narrow = 1 - T.MathUtils.smoothstep(camera.aspect, .52, .94)
    if (sparkler) {
      const extend = reduced ? Number(!!s.reaching) : s.sparkReach || 0
      const scale = Math.min(2.18, camera.aspect * 2.83)
      group.scale.setScalar(h * scale)
      group.rotation.set(-.18 - .23 * extend, 0, .28 + .44 * extend)
      arm.rotation.set(-.82 - .24 * extend, 0, .48 - .49 * extend)
      // Keep the burning end under the reticle as the coating burns down.
      const tip = spark.update(s.sparkTime, reduced) * scale
      group.position.set(h * (.62 * camera.aspect * (1 - extend) + Math.sin(.72) * tip * extend),
        h * ((-.66 + .18 * narrow) * (1 - extend) - Math.cos(.72) * Math.cos(.41) * tip * extend),
        -.43 - .079 * extend)
    } else {
      arm.rotation.set(-.82, 0, .48)
      const rest = rocket ? .79 + .22 * narrow : .91 + .16 * narrow
      group.scale.setScalar(h * Math.min(rocket ? 2.15 : 2.65, camera.aspect * (rocket ? 2.95 : 3.4)))
      group.position.set(h * camera.aspect * (.56 - .06 * narrow - .33 * reach),
        h * (-1.44 + rest * (follow ? reach : 1) + .29 * reach), -.43 - .09 * reach)
      group.rotation.set(-.55 * reach, 0, rocket ? .22 - .08 * narrow : .06)
    }
    group.position.x -= h * camera.aspect * (.12 * (1 - lift) + .065 * present)
    group.position.y += h * (.09 * present - .59 * (1 - lift))
    group.rotation.x -= .36 * (1 - lift)
    group.rotation.z += .08 * present
  }
}
