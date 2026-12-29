import assert from 'node:assert/strict'
import test from 'node:test'
import { PerspectiveCamera, Vector3 } from 'three'
import { ankleHeight } from '../src/bodyShape.js'
import { rideGrip } from '../src/rideBody.js'
import { rides, seatAt, slideAt, slideTime, deckTime } from '../src/ridePlan.js'
import { trailWalker } from '../src/trailWalker.js'
import { worldCamera } from '../src/worldCamera.js'
import { installCanvas } from './pageParts.mjs'

installCanvas()
const pose = play => {
  const p = seatAt(play, 20)
  return { ...p, seatYaw: p.yaw, pitch: .33, crouch: 0, depth: 0, play }
}

test('both views follow the pivot without a frame of drift, keeping both fists on the rail', () => {
  const point = new Vector3(), grip = new Vector3()
  for (const own of [false, true]) {
    const avatar = trailWalker(false, own)
    const { root } = avatar
    for (const [key, ride] of Object.entries(rides)) {
      if (ride.track) continue
      for (let i = 0; i < 48; i++) {
        const a = i * Math.PI / 24, seat = i % ride.count
        const play = { key, seat, q: .98 * ride.limit * Math.sin(a), v: ride.fastest * Math.cos(a), input: 1 }
        const p = pose(play)
        avatar.update(p, 1 / 60, 1)
        root.updateMatrixWorld(true)
        assert.ok(root.position.distanceTo(p) < 1e-6)
        assert.ok(Math.abs(Math.cos(root.rotation.y - p.seatYaw) - 1) < 1e-6)
        for (const { side, fist, foot } of avatar.limbs) {
          const hand = root.worldToLocal(fist.getWorldPosition(point))
          const error = hand.distanceTo(rideGrip(play, side, grip))
          assert.ok(error < .001 && fist.visible, `${key} hand off by ${error} m`)
          const sole = foot.localToWorld(point.set(0, -ankleHeight, 0))
          assert.ok(sole.y > 19.94, `${key} heel below ground at ${play.q} (${sole.y})`)
          if (key === 'roundabout') assert.ok(Math.abs(sole.y - 20.231) < .004)
        }
      }
    }
    avatar.update({ ...pose({ key: 'street', q: 0 }), play: null, seatYaw: null }, .1, 1)
    assert.equal(root.rotation.x, 0)
  }
})

test('swing riders keep their elbows down and tuck them behind the shoulder through each stroke', () => {
  for (const own of [false, true]) {
    const avatar = trailWalker(false, own)
    const local = joint => avatar.root.worldToLocal(joint.getWorldPosition(new Vector3()))
    for (const [key, ride] of Object.entries(rides)) if (ride.kind === 'swing') {
      for (const input of [-1, 0, 1]) for (let i = 0; i < 36; i++) {
        const t = i * Math.PI / 18
        const play = { key, seat: 0, q: ride.limit * Math.sin(t), v: ride.fastest * Math.cos(t), input }
        avatar.update(pose(play), 1 / 60, 0)
        avatar.root.updateMatrixWorld(true)
        for (const { arm, fore, fist } of avatar.limbs) {
          const shoulder = local(arm), elbow = local(fore), hand = local(fist)
          assert.ok(elbow.y < shoulder.y - .08 && elbow.z > shoulder.z, key)
          assert.ok(Math.abs(elbow.x) < .38 && hand.y > shoulder.y, key)
        }
      }
    }
  }
})

test('the shared ride starts with both grips and the opposite rider in view', () => {
  const own = trailWalker(false, true), other = trailWalker(false)
  for (const key of ['seesaw', 'roundabout']) {
    const ride = rides[key]
    const camera = new PerspectiveCamera(65, 9 / 16)
    const view = worldCamera(camera, { cats: { draw: () => 65 } })
    for (let seat = 0; seat < ride.count; seat++) for (const q of [-ride.limit, 0, ride.limit]) {
      const p = pose({ key, seat, q, v: 0, input: 0 })
      const opposite = (seat + ride.count / 2) % ride.count
      const friend = pose({ ...p.play, seat: opposite })
      own.update(p, 1 / 60, 0)
      other.update(friend, 1 / 60, 1)
      view.place({ ...p, mode: 'walk', jump: 0, seat: p, pitch: ride.pitch }, 0, { walkSurface: () => p.y })
      camera.updateMatrixWorld(true)
      const check = point => {
        const { x, y, z } = point.project(camera)
        assert.ok(Math.abs(x) < .96 && Math.abs(y) < .96 && z < 1, `${key} at ${q} · ${x} ${y} ${z}`)
      }
      check(other.head.localToWorld(new Vector3(0, .34, 0)))
      for (const { fist } of own.limbs) check(fist.getWorldPosition(new Vector3()))
    }
  }
})

test('on each slide the boots alternate up the steps and the body stays under the roof', () => {
  const avatar = trailWalker(false), point = new Vector3()
  for (const [key, ride] of Object.entries(rides)) {
    if (!ride.track) continue
    let previous
    for (let i = 0; i <= 180; i++) {
      const q = slideTime * i / 180, play = { key, seat: 0, q, v: 0, input: 0 }
      avatar.update(pose(play), 1 / 45, 0)
      avatar.root.updateMatrixWorld(true)
      const feet = avatar.limbs.map(({ foot }) => foot.localToWorld(point.set(0, -ankleHeight, -.055)).clone())
      if (previous) for (let j = 0; j < 2; j++) assert.ok(previous[j].distanceTo(feet[j]) < .18, `${key} foot jumped at ${q}`)
      previous = feet
      if (key === 'tower') assert.ok(avatar.head.getWorldPosition(point).y < 22.65)
      if (q < deckTime && q > .31) {
        const { step } = slideAt(ride, q)
        const rung = ride.track.steps[Math.floor(step) - 1]
        const planted = feet[Math.floor(step) % 2 ? 1 : 0]
        const y = 20 + ride.lift + rung[1] + rung[4] / 2
        assert.ok(Math.abs(planted.y - y) < .08, `${key} missed rung ${step} at ${planted.y} vs ${y}`)
      }
    }
  }
})
