import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pieces } from './pickerModel.js'
import { footAt } from './gait.js'
import { courtPoint, handAhead, handHeight, tuck } from './courtyardPass.js'

const { sin, cos, atan2, hypot, PI, sqrt, max } = Math
const { lerp, smoothstep, clamp } = T.MathUtils
const sides = [-1, 1], cream = 0xffefd1, ink = 0x352529, stripe = 0xffc65e
const down = new T.Vector3(0, -1, 0), q = new T.Quaternion(), scale = new T.Vector3()
const start = new T.Vector3(), end = new T.Vector3(), mid = new T.Vector3()
const dir = new T.Vector3(), pole = new T.Vector3()
const roll = new T.Matrix4()
const pace = { long: 1.14 / .67, ground: .48, lift: .17, push: .62, land: -.18 }

function segment(m, a, b, length) {
  dir.subVectors(b, a)
  scale.set(1, dir.length() / length, 1)
  m.compose(a, q.setFromUnitVectors(down, dir.normalize()), scale)
}

// Anchor both ends. A knee bends forward, elbows bend out and back.
function bend(upper, lower, a, b) {
  const d = dir.subVectors(end, start).length()
  dir.normalize()
  const along = (a * a - b * b + d * d) / (2 * d)
  pole.addScaledVector(dir, -pole.dot(dir)).normalize()
  mid.copy(start).addScaledVector(dir, along).addScaledVector(pole, sqrt(max(0, a * a - along * along)))
  segment(upper, start, mid, a)
  segment(lower, mid, end, b)
}

export function courtyardChild(index, winter) {
  const parts = [], bones = []
  function joint(draw) {
    const p = pieces()
    draw(p)
    const g = p.finish(), n = g.attributes.position.count
    const ids = new T.Uint16BufferAttribute(new Uint16Array(n * 4), 4)
    const weights = new T.Float32BufferAttribute(new Float32Array(n * 4), 4)
    for (let i = 0; i < n; i++) {
      ids.setX(i, bones.length)
      weights.setX(i, 1)
    }
    parts.push(g.setAttribute('skinIndex', ids).setAttribute('skinWeight', weights))
    const matrixWorld = new T.Matrix4()
    bones.push({ matrixWorld })
    return matrixWorld
  }
  const skin = index ? 0xe5a279 : 0xf7be92, hair = index ? 0x452a24 : 0x905033
  const jacket = index ? 0x1b797f : 0xc34145, trim = index ? stripe : cream
  const pants = index ? 0x26394b : 0x415284, hat = index ? 0xe28927 : 0xe6b458
  const torso = joint(({ turn, slab, oval }) => {
    oval(pants, 0, .002, 0, .144, .088, .095)
    const w = winter ? .172 : .151
    turn(jacket, 0, 0, 0, [[0, -.04], [w, -.035], [w + .013, .02], [w - .01, .2],
      [w + .01, .35], [w - .02, .39], [.073, .432], [0, .435]], .72, 12)
    turn(trim, 0, 0, 0, [[w, .299], [w + .017, .302], [w + .018, .331], [w + .012, .332]], .72, 12)
    slab(pants, 0, .195, w * .72, .009, .412, .013)
    slab(cream, 0, .369, w * .72 + .008, .012, .028, .009)
    for (const s of sides) slab(trim, s * .079, .089, w * .6, .011, .08, .01, s * -.43)
    oval(skin, 0, .43, .011, .055, .072, .055)
    if (winter) {
      oval(hat, 0, .41, .009, .145, .059, .13)
      slab(hat, .065, .35, .129, .07, .18, .03, .21)
    }
  })
  const head = joint(({ oval, slab, turn, wire }) => {
    oval(skin, 0, 0, 0, .122, .144, .125, 0, 14)
    oval(hair, 0, .043, -.025, .128, .118, .126)
    for (const s of sides) {
      oval(skin, s * .115, -.014, 0, .026, .036, .022, 0, 7)
      oval(ink, s * .045, -.006, .116, .009, .014, .007, 0, 7)
      slab(hair, s * .045, .019, .116, .031, .006, .007, -.14 * s)
      oval(0xe9927b, s * .067, -.036, .102, .02, .009, .007, 0, 7)
      oval(hair, s * .072, .067, .082, .048, .046, .033, s * .5)
      if (!index) {
        oval(hair, s * .14, -.026, -.081, .04, .107, .045, s * .45)
        oval(jacket, s * .12, .027, -.076, .041, .019, .047)
      }
    }
    oval(skin, 0, -.031, .121, .015, .015, .017, 0, 7)
    wire(0x943e38, .004, [-.027, -.058, .111], [0, -.068, .112], [.027, -.058, .111])
    if (winter) {
      oval(hat, 0, .095, -.012, .144, .104, .15)
      turn(jacket, 0, 0, -.012, [[.124, .031], [.146, .033], [.146, .09], [.128, .093]], 1.07)
      oval(trim, 0, .202, -.016, .044, .04, .044)
    } else if (index) {
      oval(hat, 0, .092, -.012, .139, .093, .138)
      oval(hat, 0, .064, .112, .128, .012, .094)
    } else oval(hair, -.027, .099, .078, .078, .06, .062, -.29)
  })
  const limbs = sides.map(s => {
    const sleeve = winter ? .066 : .055
    const link = (color, length, r, end, band) => joint(({ rod, oval }) => {
      rod(color, [0, 0, 0], [0, -length, 0], r, end)
      oval(color, 0, 0, 0, r, r, r, 0, 8)
      if (band) rod(band, [0, .05 - length, 0], [0, .022 - length, 0], end + .006, end + .005)
    })
    const arm = link(jacket, .226, sleeve, sleeve * .86, trim)
    const forearm = link(jacket, .22, sleeve * .86, .036, trim)
    const hand = joint(({ oval }) => {
      const color = winter ? hat : skin
      oval(color, 0, 0, .006, .032, .044, .052, 0, 8)
      oval(color, -s * .022, .023, -.013, .018, .024, .024, 0, 7)
    })
    const thigh = link(pants, .335, .077, .061)
    const shin = link(pants, .325, .061, .047, winter ? jacket : cream)
    const shoe = joint(({ oval, slab }) => {
      slab(winter ? ink : cream, 0, -.058, .035, .119, .029, .209)
      oval(winter ? 0x613f33 : jacket, 0, -.018, .03, .065, .059, .116)
      slab(trim, 0, .027, .077, .088, .014, .019)
    })
    return { s, arm, forearm, hand, thigh, shin, shoe }
  })

  // One draw for the entire child, with joint matrices in body space.
  const mesh = new T.SkinnedMesh(mergeGeometries(parts), new T.MeshLambertMaterial({ vertexColors: true }))
  mesh.bindMode = 'detached'
  mesh.bind(new T.Skeleton(bones, bones.map(() => new T.Matrix4())), new T.Matrix4())
  mesh.boundingSphere = new T.Sphere(new T.Vector3(0, .73, 0), 1)
  mesh.receiveShadow = true
  const gaze = new T.Euler(0, 0, 0, 'YXZ')

  function pose(k, { clock, radius, ground }, dt) {
    mesh.position.set(k.x, k.y, k.z)
    mesh.rotation.y = k.yaw
    mesh.scale.setScalar(k.scale)
    const breath = sin(3.3 * clock + index * 2.8), hips = .663 + .027 * k.reach + .006 * breath + k.bob
    torso.makeRotationX(.058 + .091 * k.reach + .104 * k.run + .38 * k.duck).setPosition(.016 * breath, hips, -.076 * k.duck)
    const target = k.look, x = target.x - k.x, z = target.z - k.z
    const yaw = atan2(x, z) - k.yaw, high = (target.y ?? ground(target.x, target.z)) + (target.isVector3 ? 0 : 1.47)
    const track = dt ? 1 - Math.exp(-12 * dt) : 1
    gaze.y = lerp(gaze.y, clamp(atan2(sin(yaw), cos(yaw)), -.97, .97), track)
    gaze.x = lerp(gaze.x, clamp(atan2(k.y + k.scale * (hips + .562) - high, hypot(x, z)), -.54, .47), track)
    head.makeRotationFromEuler(gaze).setPosition(start.set(0, .562, .02).applyMatrix4(torso))

    for (const { s, arm, forearm, hand, thigh, shin, shoe } of limbs) {
      const wave = s === 1 ? k.wave : 0
      start.set(s * .149, .348, 0).applyMatrix4(torso)
      const swing = s * k.run * cos(2 * PI * k.stride)
      // Free hands come up to shield the face. With the ball, keep one
      // palm under it and cradle it on the left while waving with the right.
      end.set(s * lerp(.214 - .07 * k.duck, radius / k.scale + .019, k.ready) + tuck(k) * k.ready,
        lerp(.733 + .009 * breath + .148 * k.run + .425 * k.duck, handHeight(k.reach), k.ready) + k.bob,
        lerp(.18 + .213 * swing, handAhead(k.reach), k.ready))
      if (wave) {
        end.x = lerp(end.x, .293 + .068 * sin(11 * clock + index * 2), wave)
        end.y = lerp(end.y, 1.293 + k.bob, wave)
      }
      pole.set(s * .85, -.82, -.64)
      bend(arm, forearm, .226, .22)
      hand.makeRotationX(-wave * 1.55).setPosition(end)

      // One sole stays planted while its partner advances on the cross slope.
      const side = s * (index ? 1 : -1)
      const t = clamp(k.shuffle * 2 - ((k.to - k.from) * side < 0 ? 1 : 0), 0, 1)
      const at = courtPoint(k.along + s * .058, side * .132 * k.scale + lerp(k.from, k.to, smoothstep(t, 0, 1)))
      const forward = at.z - k.z, across = at.x - k.x
      start.set(s * .073, 0, 0).applyMatrix4(torso)
      end.set((across * cos(k.yaw) - forward * sin(k.yaw)) / k.scale,
        .074 + .055 * sin(PI * t) + (ground(at.x, at.z) - k.y) / k.scale,
        (across * sin(k.yaw) + forward * cos(k.yaw)) / k.scale)
      let tilt = 0
      if (k.turn) {
        const foot = footAt((k.stride + (s > 0 ? .5 : 0)) % 1, pace)
        const lateral = s * .092, along = .67 * (foot.along + foot.shift) * k.run
        const floor = ground(k.x + k.scale * (lateral * cos(k.yaw) + along * sin(k.yaw)),
          k.z + k.scale * (along * cos(k.yaw) - lateral * sin(k.yaw)))
        end.set(lerp(end.x, lateral, k.turn), lerp(end.y, .074 + (floor - k.y) / k.scale + .67 * foot.up * k.run, k.turn),
          lerp(end.z, along, k.turn))
        tilt = foot.tip * k.run
      }
      pole.set(.08 * s, 0, 1)
      bend(thigh, shin, .335, .325)
      shoe.makeRotationY(.14 * s)
      if (tilt) shoe.multiply(roll.makeRotationX(tilt))
      shoe.setPosition(end)
    }
  }
  return { mesh, pose }
}
