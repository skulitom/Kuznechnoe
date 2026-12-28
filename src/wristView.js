import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { dialId } from './dialPlan.js'
import { gestureGlove } from './handModel.js'
import { shortSleeves, woolColor } from './handWool.js'
import { english, tr } from './language.js'
import { storyDate } from './storyClock.js'
import { sleeveView } from './wave.js'

// Seven-segment glass with the unlit bars just visible. The minute hand of
// the game clock advances often enough that a texture only changes on ticks.
const segments = {
  0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc',
  5: 'afgcd', 6: 'afgcde', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg', '-': 'g',
}
const bars = [
  ['a', 10, 0, 63, 17], ['b', 67, 11, 17, 61], ['c', 67, 81, 17, 61],
  ['d', 10, 136, 63, 17], ['e', 0, 81, 17, 61], ['f', 0, 11, 17, 61], ['g', 10, 68, 63, 17],
]
function paint(ctx, { wrist, time, day, beats, tick }) {
  const forecast = wrist === dialId
  const ink = forecast ? '#b7fce7' : '#ffd991'
  ctx.fillStyle = forecast ? '#0a292a' : '#231f20'
  ctx.fillRect(0, 0, 512, 300)
  ctx.fillStyle = ink
  ctx.font = 'bold 33px sans-serif'
  ctx.fillText(forecast ? tr('ПРОГНОЗ', 'FORECAST') : tr('КВАРЦ', 'QUARTZ'), 30, 47)
  ctx.textAlign = 'right'
  if (time !== '--:--') ctx.fillText(day ? storyDate(true) : tr('МЕСТН.', 'LOCAL'), 480, 47)
  ctx.textAlign = 'left'
  for (const y of [115, 176]) ctx.fillRect(247, y, 18, 18)
  if (beats) {
    const step = 456 / beats, lit = Number.isFinite(tick) ? tick % beats : -1
    for (let i = 0; i < beats; i++) {
      const x = 34 + i * step
      ctx.fillStyle = ink
      ctx.fillRect(x, 249, step - 12, 30)
      if (i !== lit) {
        ctx.fillStyle = '#231f20'
        ctx.fillRect(x + 4, 253, step - 20, 22)
      }
    }
  } else {
    for (let i = 0; i <= 30; i++) ctx.fillRect(29 + i * 15, 256, 5, i % 5 ? 10 : 20)
  }
  for (const [i, x] of [[0, 30], [1, 132], [3, 296], [4, 398]]) {
    for (const [bar, left, top, width, height] of bars) {
      ctx.fillStyle = segments[time[i]].includes(bar) ? ink : '#ffffff0e'
      ctx.fillRect(x + left, 72 + top, width, height)
    }
  }
}

const matte = color => new T.MeshLambertMaterial({ color, userData: { held: true } })
export function watchCase(sleeve, canvas) {
  const band = new T.Group()
  band.position.y = -.084
  sleeve.add(band)
  const strap = matte(0x2b3038), metal = matte(0xbfc3bc), crown = matte(0xeea44e)
  const rings = []
  for (const y of [0, -.024, .024]) {
    const ring = new T.Mesh(new T.CylinderGeometry(.063, .066, y ? .003 : .047, 30), y ? metal : strap)
    ring.position.y = y
    rings.push(ring)
    band.add(ring)
  }
  const body = new T.Group()
  body.rotation.z = 1.39
  band.add(body)
  function block(w, h, d, r, x, y, z, material) {
    const part = new T.Mesh(new RoundedBoxGeometry(w, h, d, 2, r), material)
    part.position.set(x, y, z)
    body.add(part)
  }
  block(.086, .064, .023, .008, 0, 0, 0, metal)
  block(.080, .058, .012, .006, 0, 0, .008, strap)
  for (const y of [-.014, .014]) block(.007, .014, .009, .002, -.043, y, .003, metal)
  block(.007, .021, .009, .002, .043, 0, .003, crown)

  canvas.width = 512
  canvas.height = 300
  const ctx = canvas.getContext('2d'), map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const glass = new T.Mesh(new T.PlaneGeometry(.07, .041),
    new T.MeshBasicMaterial({ map, toneMapped: false, userData: { held: true } }))
  glass.position.z = .0145
  body.add(glass)
  let last, lastEnglish
  return (pose, radius = .063) => {
    // The strap tightens around a bare arm without shrinking the glass.
    body.position.z = radius
    for (const ring of rings) ring.scale.x = ring.scale.z = radius / .063
    band.visible = pose.wrist !== 'empty'
    if (!band.visible || (last?.wrist === pose.wrist && last.time === pose.time && last.day === pose.day &&
        last.beats === pose.beats && last.tick === pose.tick && lastEnglish === english)) return
    paint(ctx, pose)
    map.needsUpdate = true
    crown.color.setHex(pose.wrist === dialId ? 0x8ed8bd : 0xeea44e)
    last = pose
    lastEnglish = english
  }
}

export function wristView(camera) {
  const hand = new T.Mesh(gestureGlove({
    fingers: [[.44, .73, .41, .07], [.55, .88, .5, .02], [.67, .97, .67, -.02], [.74, 1.1, .84, -.07]],
    thumb: [.22, .33, .55, .32, .36],
  }), matte(woolColor))
  hand.scale.x = -1
  const { sleeve, dress } = sleeveView(camera, hand)
  const display = watchCase(sleeve, document.createElement('canvas'))
  const middle = new T.Vector3(0, -.084, .0775), to = new T.Vector3()
  return (pose, slot, state) => {
    sleeve.visible = !!pose
    if (!pose) return
    const color = dress(slot, state)
    hand.material.color.setHex(state.gloves ? 0xdb8840 : color)
    const radius = shortSleeves(state) ? .045 : .063
    display(pose, radius)
    middle.z = radius + .0145
    // Rotate the forearm about the watch glass, keeping every digit inside
    // the view as the lens changes. It swings up first, then turns to face us.
    const h = .23 / camera.projectionMatrix.elements[5]
    const size = h * Math.min(5.5, camera.aspect * 7)
    const away = 1 - pose.lift
    sleeve.scale.setScalar(size)
    sleeve.rotation.set(-.19, .1 + .96 * away, -1.25 + .35 * away, 'ZXY')
    to.set(-.17 * h * Math.min(camera.aspect, 1.45), -h * (.24 + 1.8 * away), -.23)
    sleeve.position.copy(middle).multiplyScalar(-size).applyQuaternion(sleeve.quaternion).add(to)
  }
}
