import * as T from 'three'

// All the roads of the town are one shape, and so are its fences and its roofs, because each shape
// costs time to draw. But from any one place most of them lie behind the walker, off to the side,
// or behind a hill or a house. Their faces were made place by place, so a thousand that follow each
// other also stand next to each other. Note how much room each such stretch takes up, and have the
// graphics card begin with the first one that can be seen and stop after the last.
//
// The choice leaves some room, so it holds until the walker has gone on or turned a little. Most
// pictures cost next to nothing this way.
// The ground goes back and forth in narrow strips. A quarter as many triangles
// in each stretch keep the bounds close to a patch of 8 by 16 cells.
const ordinary = 3 * 1024, groundStep = 3 * 256, least = 2 * ordinary
// Distant tiles have fewer than 2,048 triangles. They still span 400 m.
// Smaller stretches let the same hill and frustum checks reject them.
export const coarseStep = 3 * 64
// How far the walker may go and the view may turn before the next choice.
const stride = 1, turn = 2 * Math.PI / 180, straight = 1 + 2 * Math.cos(turn)
// Room for raised snow and for what sways in the wind.
const slack = .5

// Six numbers for each stretch, and at the end the room of all of them.
export function roomsAlong(list, { array, itemSize }, step = groundStep) {
  const length = list ? list.length : array.length / itemSize
  const whole = 6 * Math.ceil(length / step), boxes = new Float32Array(whole + 6)
  boxes.set([Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity], whole)
  for (let at = 0, i = 0; at < whole; at += 6) {
    let west = Infinity, low = Infinity, north = Infinity, east = -Infinity, high = -Infinity, south = -Infinity
    for (const end = Math.min(length, i + step); i < end; i++) {
      const k = (list ? list[i] : i) * itemSize, x = array[k], y = array[k + 1], z = array[k + 2]
      if (x < west) west = x
      if (x > east) east = x
      if (y < low) low = y
      if (y > high) high = y
      if (z < north) north = z
      if (z > south) south = z
    }
    boxes[at] = west; boxes[at + 1] = low; boxes[at + 2] = north
    boxes[at + 3] = east; boxes[at + 4] = high; boxes[at + 5] = south
    for (let k = 0; k < 3; k++) {
      boxes[whole + k] = Math.min(boxes[whole + k], boxes[at + k])
      boxes[whole + k + 3] = Math.max(boxes[whole + k + 3], boxes[at + k + 3])
    }
  }
  return boxes
}
// Shapes may share a list of faces, and some take another one from further away.
const rooms = new WeakMap()
export function remember(geometry, boxes, step = groundStep, index = geometry.index) {
  if (!rooms.has(geometry)) rooms.set(geometry, new Map())
  rooms.get(geometry).set(index, { boxes, step, behind: new Int32Array(boxes.length / 6 - 1) })
}
export function measure(geometry, step = ordinary) {
  const boxes = roomsAlong(geometry.index.array, geometry.attributes.position, step), whole = boxes.length - 6
  remember(geometry, boxes, step)
  return new T.Box3(new T.Vector3().fromArray(boxes, whole), new T.Vector3().fromArray(boxes, whole + 3))
}

// Street cables are transparent. Keep the line pairs in their original
// order, sharing one vertex buffer and the same place in the draw order.
// Measure these before a phone can release the positions after upload.
export function measureCables(geometry) {
  const step = 2 * 512, { position } = geometry.attributes
  if (position.count >= 2 * step) remember(geometry, roomsAlong(null, position, step), step)
}

function fits({ isMesh, isInstancedMesh, isSkinnedMesh, geometry, material }) {
  if (!isMesh || isInstancedMesh || isSkinnedMesh || geometry.isInstancedBufferGeometry || !(geometry.index?.count >= least)) return false
  const { attributes: { position }, drawRange } = geometry
  if ((drawRange.count !== Infinity && !(material.userData?.terrain && drawRange.count === geometry.index.count)) ||
      position.isInterleavedBufferAttribute || !(position.array instanceof Float32Array)) return false
  // A shader of its own may put the corners elsewhere.
  return !Array.isArray(material) && (!material.isShaderMaterial || material.userData.still)
}
const unmoved = ({ matrixWorld: { elements: e } }) => e[0] === 1 && e[5] === 1 && e[10] === 1 && e[12] === 0 && e[13] === 0 && e[14] === 0
// A phone has let go of the numbers by now.
const atHand = holder => !!Object.getOwnPropertyDescriptor(holder, 'array').value

// The squares of a tile of ground in strips, up one and down the next. In rows across the whole
// tile every stretch would be as wide as the tile. Here it is a compact piece, and the graphics
// card also has most corners still at hand from the squares beside them.
export function inStrips(n, stride = 1, wide = 8 * stride) {
  const squares = []
  for (let west = 0; west < n; west += wide)
    for (let k = 0; k < n; k += stride)
      for (let x = west; x < Math.min(n, west + wide); x += stride) squares.push([x, west / wide % 2 ? n - stride - k : k])
  return squares
}
export function gridFaces(n) {
  const faces = []
  for (const [x, z] of inStrips(n)) {
    const a = z * (n + 1) + x, c = a + n + 1
    faces.push(a, c, a + 1, a + 1, c, c + 1)
  }
  return faces
}

// Reuse the same index buffers across the survey. Distant cells have a full set of boundary
// vertices so they meet high resolution tiles without cracks.
function terrainIndex(n, stride) {
  const indices = [],
    row = n + 1
  for (const [x, z] of inStrips(n, stride)) {
    const a = z * row + x,
      b = a + stride,
      c = a + stride * row,
      d = c + stride
    if (x > 0 && x + stride < n && z > 0 && z + stride < n) {
      indices.push(a, c, b, b, c, d)
    } else {
      const center = (a + d) / 2
      for (const [u, v, step, split] of [
        [a, c, row, x === 0],
        [c, d, 1, z + stride === n],
        [d, b, -row, x + stride === n],
        [b, a, -1, z === 0],
      ]) {
        if (split) for (let j = u; j !== v; j += step) indices.push(j, j + step, center)
        else indices.push(u, v, center)
      }
    }
  }
  return new T.Uint16BufferAttribute(indices, 1)
}

// The worker measures the same two stitched grids that the renderer draws.
export function terrainLevels(n) {
  const middle = terrainIndex(n, 2)
  return { middle, coarse: n % 4 ? middle : terrainIndex(n, 4) }
}

export function drawStretches(renderer, scene, land, software = false, lake = null, visibility = null) {
  // On software, checking the shorter road sections and the streets
  // beyond them on the first frame costs less than drawing hidden
  // triangles for several frames.
  const interiorQuestions = software ? 4700 : 72
  const measurements = software ? 24 : 1
  const frustum = new T.Frustum(), view = new T.Matrix4(), hull = new T.Box3(), eye = new T.Vector3()
  // Four numbers for each side of the view, and which of them cut through the shape in question.
  const sides = new Float64Array(28), cutting = new Int32Array(7)
  // How the walker stood and looked when the present round of choices began, and the number of the round.
  const place = new T.Matrix4(), lens = new T.Matrix4()
  let round = 0, revision = 0, cuts = 0, haze = 0, reflected = false
  // The picture that is being drawn, and what has been done for it.
  let questions
  let camera = null, frame = -1, apart = false, asked = 0, interior = 0, measured = 0, open = false

  function holds({ matrixWorld: { elements: a }, projectionMatrix }) {
    const b = place.elements
    return revision === land.revision && Math.abs(a[12] - b[12]) + Math.abs(a[13] - b[13]) + Math.abs(a[14] - b[14]) < stride &&
      a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[4] * b[4] + a[5] * b[5] + a[6] * b[6] + a[8] * b[8] + a[9] * b[9] + a[10] * b[10] > straight &&
      lens.equals(projectionMatrix)
  }
  function begin(next) {
    camera = next
    frame = renderer.info.render.frame
    // Trim the second landscape against the reflected lens and its oblique clip plane.
    // Only the direct view can reuse the walker's hill and house tests.
    const target = renderer.getRenderTarget()
    apart = !!target && target !== lake
    if (apart) return
    asked = interior = 0
    // After repeated stalls on a walk, spend more of the first
    // picture finding roads behind hills instead of drawing them.
    questions = software ? 7800 : visibility?.slow ? 1500 : 300
    // On hardware reuse measurements from the worker and direct draws.
    // Never start scanning a new shape just to reflect it.
    measured = target && !software ? measurements : 0
    const density = !target && land.revision && visibility ? visibility.haze(camera) : 0
    if (!target && !reflected && round && density === haze && holds(camera)) return
    reflected = !!target
    haze = density
    round++
    revision = target ? 0 : land.revision
    eye.setFromMatrixPosition(place.copy(camera.matrixWorld))
    view.multiplyMatrices(lens.copy(camera.projectionMatrix), camera.matrixWorldInverse)
    frustum.setFromProjectionMatrix(view, camera.coordinateSystem, camera.reversedDepth)
    // The outdoor shader leaves under 0.05% of the source colour after
    // 2.6 optical depths. A path may stretch far past that even when its
    // first corner is underfoot. Measure along the view axis, as the
    // shader does, so the corners of wide views stay in the picture.
    if (haze) {
      const e = place.elements, x = e[8], y = e[9], z = e[10]
      const distance = 2.6 / haze - (eye.x * x + eye.y * y + eye.z * z)
      sides.set([x, y, z, distance + stride + slack * (Math.abs(x) + Math.abs(y) + Math.abs(z))], 24)
    }
    // A new reflection always gets a fresh choice. Leave room for sway
    // and snow, but no extra metre or turn below the waterline.
    const advance = reflected ? 0 : stride
    frustum.planes.forEach(({ normal: { x, y, z }, constant }, i) => {
      sides.set([x, y, z, constant + advance + slack * (Math.abs(x) + Math.abs(y) + Math.abs(z))], 4 * i)
    })
  }

  // How far inside this side of the view the box lies, at its innermost corner and at its outermost.
  function inmost(boxes, at, side) {
    const x = sides[side], y = sides[side + 1], z = sides[side + 2]
    return x * boxes[x > 0 ? at + 3 : at] + y * boxes[y > 0 ? at + 4 : at + 1] + z * boxes[z > 0 ? at + 5 : at + 2] + sides[side + 3]
  }
  function outmost(boxes, at, side) {
    const x = sides[side], y = sides[side + 1], z = sides[side + 2]
    return x * boxes[x > 0 ? at : at + 3] + y * boxes[y > 0 ? at + 1 : at + 4] + z * boxes[z > 0 ? at + 2 : at + 5] + sides[side + 3]
  }
  // The further away, the more a turn of the view moves its sides.
  function moves(boxes, at) {
    const x = Math.max(eye.x - boxes[at], boxes[at + 3] - eye.x)
    const y = Math.max(eye.y - boxes[at + 1], boxes[at + 4] - eye.y)
    const z = Math.max(eye.z - boxes[at + 2], boxes[at + 5] - eye.z)
    return turn * Math.sqrt(x * x + y * y + z * z)
  }
  // Behind a hill or a house, as far as the land knows. The answer holds until the walker has gone on
  // a little. Then only a few hundred are asked about again for each picture, and the others are drawn.
  function covered({ boxes, behind }, i, mesh, inside) {
    if (behind[i] !== revision && behind[i] !== -revision) {
      // Reserve most of the budget for trimming the ends of later shapes.
      // During repeated turns, spend a few queries on the middle of a tile
      // too. Once known, these answers hold in every direction.
      if (asked === questions || (inside && interior === interiorQuestions)) {
        open = true
        return false
      }
      if (inside) interior++
      asked++
      hull.min.fromArray(boxes, 6 * i).addScalar(-slack)
      hull.max.fromArray(boxes, 6 * i + 3).addScalar(slack)
      behind[i] = land.hidden(hull, mesh) ? -revision : revision
    }
    return behind[i] < 0
  }
  function seen(room, i, mesh, inside = false) {
    const { boxes } = room, margin = cuts && !reflected ? moves(boxes, 6 * i) : 0
    for (let k = 0; k < cuts; k++) if (inmost(boxes, 6 * i, cutting[k]) + margin < 0) return false
    // Keep the hardware hill-query budget for the solid surfaces.
    return !revision || mesh.isLineSegments || (inside && !software && mesh.material.transparent) || !covered(room, i, mesh, inside)
  }
  // Bound the work of measuring newly encountered lists, even on software.
  function roomOf(geometry, ground, strips) {
    const { index, attributes: { position } } = geometry, room = rooms.get(geometry)?.get(index)
    const step = ground ? (index.count < least ? coarseStep : groundStep) : (software || strips ? groundStep : ordinary)
    if (room || index.count < 2 * step || !atHand(position) || !atHand(index)) return room
    if (measured >= measurements) open = true
    else {
      measured++
      measure(geometry, step)
      return rooms.get(geometry).get(index)
    }
  }

  function follow(mesh, cables) {
    const { geometry, onBeforeRender: before, onAfterRender: after } = mesh, { drawRange, attributes: { position } } = geometry
    const { material } = mesh, ground = material.userData.terrain
    // Footpaths, junctions and streams each span the map. Draw their
    // visible runs in order, still inside the same transparency pass and
    // any stream visibility query. Keep two-pass glass in one piece.
    const strips = material.transparent && (material.userData.pavement || material.userData.still) &&
      (material.side !== T.DoubleSide || material.forceSinglePass) && !geometry.groups.length
    // A single view can reveal many long paths at once. Measure their
    // runs while loading, before the first reflection or a phone upload.
    const { index } = geometry
    if (strips && material.userData.pavement && index && !position.version && !index.version &&
        !rooms.get(geometry)?.has(index) && atHand(position) && atHand(index)) {
      remember(geometry, roomsAlong(index.array, position))
    }
    // What was chosen, from which list of faces, and in which round.
    let list, room, chosen = 0, start = 0, count = Infinity, original
    const split = ground || strips || (software && !material.transparent && !geometry.groups.length)
    // Long street batches can cross the view many times. On software
    // a few more draws cost less than transforming the hidden blocks.
    const gaps = cables ? 2 : !split ? 0 : software ? 8 : strips ? 4 : 1
    const extra = gaps ? new Int32Array(2 * gaps) : null
    let used = 0
    // Keep the longest gaps in street order without allocating per view.
    function skip(from, to) {
      if (used === extra.length) {
        let shortest = 0
        for (let k = 2; k < used; k += 2)
          if (extra[k + 1] - extra[k] <= extra[shortest + 1] - extra[shortest]) shortest = k
        if (to - from <= extra[shortest + 1] - extra[shortest]) return
        extra.copyWithin(shortest, shortest + 2)
        used -= 2
      }
      extra[used++] = from
      extra[used++] = to
    }
    function choose() {
      open = false
      if (list !== geometry.index || !room) room = cables || roomOf(geometry, ground, strips)
      list = geometry.index
      const all = room ? room.behind.length : 0, step = room?.step ?? ordinary
      let first = 0, last = all
      cuts = 0
      if (room) for (let side = 0; side < 24; side += 4) if (outmost(room.boxes, 6 * all, side) < 0) cutting[cuts++] = side
      // Keep the terrain and horizon as a backdrop. Test only surfaces
      // that actually receive the outdoor fog, never cabins or shadows.
      if (room && haze && !ground && mesh.frustumCulled && visibility.outdoors(mesh.material) &&
          outmost(room.boxes, 6 * all, 24) < 0) cutting[cuts++] = 24
      if (cuts || revision) {
        while (first < last && !seen(room, first, mesh)) first++
        while (first < last && !seen(room, last - 1, mesh)) last--
      }
      // Beyond the end there is nothing to draw.
      start = first < last || !room ? first * step : Infinity
      count = last - first < all ? (last - first) * step : Infinity
      used = 0
      // Terrain already has 256-triangle strips. On software even two
      // consecutive hidden strips justify a break, as on the streets.
      const minimum = cables ? 4 : Math.ceil((software ? least / 4 : least) / step)
      if (extra && renderer.renderBufferDirect && (cuts || revision) && last - first >= minimum + 2 &&
          (cables || list.count >= least)) {
        for (let i = first + 1; i < last - 1;) {
          const from = i
          while (i < last - 1 && !seen(room, i, mesh, true)) i++
          if (i - from >= minimum) skip(from, i)
          i++
        }
        // Reuse the gap storage for the visible ranges after the first.
        if (used) count = (extra[0] - first) * step
        for (let i = 0; i < used; i += 2) {
          const from = extra[i + 1], to = i + 2 < used ? extra[i + 2] : last
          extra[i] = from * step
          extra[i + 1] = (to - from) * step
        }
      }
      // What was not found out is asked about again for the next picture.
      chosen = open ? 0 : round
    }
    mesh.onBeforeRender = function (its, scene, eye, shape, material, group) {
      before.call(this, its, scene, eye, shape, material, group)
      if (camera !== eye || frame !== renderer.info.render.frame) begin(eye)
      original = null
      if (apart || position.version || (cables ? geometry.index : geometry.index.version) || !unmoved(this)) return
      if (drawRange.start || (drawRange.count !== Infinity && drawRange.count !== (geometry.index ?? position).count)) return
      if (chosen !== round || list !== geometry.index) choose()
      original = drawRange.count
      drawRange.start = start
      drawRange.count = count
    }
    // Between two pictures a snowball or a click has to find every face.
    mesh.onAfterRender = function (its, scene, eye, shape, material, group) {
      if (original !== null) {
        try {
          for (let i = 0; i < used; i += 2) {
            drawRange.start = extra[i]
            drawRange.count = extra[i + 1]
            its.renderBufferDirect(eye, scene, shape, material, this, group)
          }
        } finally {
          drawRange.start = 0
          drawRange.count = original
        }
      }
      after.call(this, its, scene, eye, shape, material, group)
    }
  }
  scene.traverse(mesh => {
    if (mesh.isLineSegments && !mesh.geometry.index) {
      const cables = rooms.get(mesh.geometry)?.get(null)
      if (cables) follow(mesh, cables)
    } else if (mesh.geometry && fits(mesh)) follow(mesh)
  })
}
