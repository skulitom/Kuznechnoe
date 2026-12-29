import * as T from 'three'
import { Numbers } from './numbers.js'
import { propCells, propMesh } from './spatialBatches.js'
import { hangLamp } from './lampPosts.js'
import { measureCables } from './stretches.js'

const { sin, cos } = Math
const V = (x, y, z) => new T.Vector3(x, y, z)

// Buildings and roads share these fittings. Keep the collision posts and light
// positions in the same coordinate system as their visible parts.
export function streetProps(scene, H, posts, software = false) {
  function instances(parent, geometry, collection) {
    const material = new T.MeshLambertMaterial()
    material.userData.streetObjects = true
    for (const list of propCells(collection, 320, software)) {
      const mesh = propMesh(geometry, material, list)
      mesh.castShadow = mesh.receiveShadow = true
      parent.add(mesh)
    }
  }

  const boxes = [], rods = [], lamps = [], hinges = new Map()
  const cables = new Numbers(), cableColors = new Numbers()
  const rotation = new T.Quaternion(), up = V(0, 1, 0)

  // Poles, masts, signs and the legs of pylons stop a person like trunks: whatever is as thick as a
  // wrist, stands on the ground and is taller than he is. A piece that goes on where the one before
  // it ends, at `top` over X, Z, belongs to the same pole.
  let pole = {}
  function stand(x, low, z, top, r, X = x, Z = z) {
    if (r < .035 || r > .3 || top - low < .5) return
    if (low > pole.low + .3 && low < pole.top + .1 && top > pole.top && Math.hypot(x - pole.X, z - pole.Z) < .2) Object.assign(pole, { top, X, Z, r: Math.max(pole.r, r) })
    else pole = { x, z, low, top, r, X, Z }
    if (pole.at) posts[pole.at] = top
    else if (top - pole.low > 2) {
      const ground = H(pole.x, pole.z)
      if (pole.low < ground + .45 && top > ground + 2.5) pole.at = posts.push(pole.x, top, pole.z, pole.r) - 3
    }
  }
  function block(x, y, z, w, h, d, color, yaw = 0) {
    stand(x, y - h / 2, z, y + h / 2, Math.max(w, d) / 2)
    rotation.setFromAxisAngle(up, -yaw)
    boxes.push([new T.Matrix4().compose(V(x, y, z), rotation, V(w, h, d)), color])
  }
  function rod(a, b, r, c) {
    const d = b.clone().sub(a), [foot, head] = d.y < 0 ? [b, a] : [a, b]
    if (Math.abs(d.y) > 2 * Math.hypot(d.x, d.z)) stand(foot.x, foot.y, foot.z, head.y, r, head.x, head.z)
    rotation.setFromUnitVectors(up, d.clone().normalize())
    rods.push([new T.Matrix4().compose(a.clone().lerp(b, 0.5), rotation, V(r, d.length(), r)), c])
  }
  function cable(a, b, c = 0x605a51) {
    const col = new T.Color(c)
    // The ends are vectors or plain triples.
    for (const end of [a, b]) {
      if (end.isVector3) cables.push(end.x, end.y, end.z)
      else cables.push(...end)
    }
    cableColors.push(col.r, col.g, col.b, col.r, col.g, col.b)
  }
  function frame(x, y, z, a) {
    const c = cos(a), s = sin(a), local = (u, v, w) => V(x + c * u - s * w, y + v, z + s * u + c * w)
    const box = (u, v, w, width, height, depth, colour, turn = 0) =>
      block(x + c * u - s * w, y + v, z + s * u + c * w, width, height, depth, colour, a + turn)
    const lamp = (from, to, size) => hangLamp(lamps, rod, local(...from), local(...to), size)
    const flood = (u, v, w, side, size = 1) => {
      lamps.push({ bulb: local(u, v, w), angle: a + side * Math.PI / 2, size, flood: true })
    }
    // These keep their height above the ground beneath them, for things that lie along a slope.
    // A box leans with its ground, and its sides stay upright.
    const on = (u, v, w) => { const p = local(u, 0, w); return p.setY(H(p.x, p.z) + v) }
    const laid = (u, v, w, width, height, depth, colour) => {
      const [l, r, b, f] = [[-width, 0], [width, 0], [0, -depth], [0, depth]].map(([m, n]) => on(u + m / 2, v, w + n / 2).y)
      box(u, (l + r + b + f) / 4 - y, w, width, height, depth, colour)
      const { elements } = boxes.at(-1)[0]
      elements[1] = r - l
      elements[9] = f - b
    }
    // The instances are already in town coordinates. Transform just this
    // batch around its local pivot, keeping poles and worn paths still.
    function hinge(key, pivot, axis, draw) {
      const group = fixtureGroup(draw)
      group.name = key
      group.matrixAutoUpdate = false
      const basis = new T.Matrix4().makeRotationY(-a).setPosition(local(...pivot))
      const inverse = basis.clone().invert(), turn = new T.Matrix4(), normal = V(...axis)
      let angle = 0
      hinges.set(key, next => {
        if (angle === next) return
        angle = next
        group.matrix.multiplyMatrices(basis, turn.makeRotationAxis(normal, angle)).multiply(inverse)
        group.matrixWorldNeedsUpdate = true
      })
    }
    return { local, box, on, laid, lamp, flood, hinge }
  }

  // Separate the next run of fittings for culling, even across pauses in
  // construction. Leave earlier work and the shared cable lines in place.
  function beginBatch(parent = scene) {
    const fromBox = boxes.length, fromRod = rods.length
    return () => {
      if (boxes.length > fromBox) instances(parent, new T.BoxGeometry(), boxes.splice(fromBox))
      if (rods.length > fromRod) instances(parent, new T.CylinderGeometry(1, 1, 1, 6), rods.splice(fromRod))
    }
  }

  // Keep removable beach fittings out of year-round street batches.
  function fixtureGroup(build) {
    const group = new T.Group()
    const finishGroup = beginBatch(group)
    build(group)
    finishGroup()
    scene.add(group)
    return group
  }

  function finish() {
    instances(scene, new T.BoxGeometry(), boxes)
    instances(scene, new T.CylinderGeometry(1, 1, 1, 6), rods)
    // The meshes now have copies of the transforms.
    boxes.length = rods.length = 0
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.BufferAttribute(cables.used, 3))
    geometry.setAttribute('color', new T.BufferAttribute(cableColors.used, 3))
    measureCables(geometry)
    scene.add(new T.LineSegments(geometry, new T.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.58 })))
  }

  return { block, rod, cable, frame, lamps, beginBatch, fixtureGroup, hinges, finish }
}
