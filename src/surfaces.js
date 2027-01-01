import { DoubleSide, Matrix4, Sphere, Vector3 } from 'three'
import { shelfIndices, shelfPlaces, stockRevision } from './putAway.js'

// Paint has to land on the wall you see, not on the simplified outline used
// for walking. Search the triangles of everything that is fixed in place.
const faces = 64, few = 8
// Maximum work between time checks. One transformed copy costs roughly
// six triangles, and its box takes six floats.
const batch = 6000, copies = batch / 6
const preparationMs = 3
const fields = 22 // corners, their normals, the face normal, kind
export { fields as faceFields }
const twoSided = 1, unpainted = 2
const still = new Matrix4()
const spans = [9, 64]

// Reading .array can bring an entire distant mesh back from the graphics card.
function corners(g) {
  const { position } = g.attributes
  if (g.isInstancedBufferGeometry || position?.itemSize !== 3) return false
  const type = (position.data ?? position).arrayType
  return type ? type === Float32Array : position.array instanceof Float32Array
}

function solid({ isMesh, isSkinnedMesh, isInstancedMesh, frustumCulled, material: m, geometry: g }) {
  return !!isMesh && !isSkinnedMesh && frustumCulled && !Array.isArray(m) &&
    !!(m.isMeshLambertMaterial || m.isMeshPhongMaterial || m.isMeshStandardMaterial) &&
    (!!m.userData.net || !m.alphaTest && !m.userData.unpainted && (!m.transparent || !!m.userData.pavement)) &&
    corners(g) && (!isInstancedMesh || !!g.attributes.normal)
}
// Distant models swap in a shorter list of faces. Always search the full one.
const faceList = g => g.userData.lists?.every ?? g.userData.full ?? g.index
function shown(o, scene) {
  for (; o; o = o.parent) {
    if (!o.visible) return false
    if (o === scene) return true
  }
  return false
}
// In a hand, or lying about for anyone to take.
function held(o) {
  for (; o; o = o.parent) if (o.isCamera || o.userData.loose) return true
  return false
}
// Friends, cats and dogs.
function alive(o) {
  for (; o; o = o.parent) if (o.userData.alive) return true
  return false
}
// Shops and carriages come with their light painted in, on plain materials.
// They stop whatever hits them but hold no paint.
const roomy = ({ isMesh, isSkinnedMesh, frustumCulled, material: m, geometry: g }) =>
  !!isMesh && !isSkinnedMesh && frustumCulled && !!m.isMeshBasicMaterial && !m.transparent && corners(g)
// A jar on a shelf is as good as its box.
const sides = [0, 4, 6, 0, 6, 2, 1, 3, 7, 1, 7, 5, 0, 1, 5, 0, 5, 4, 2, 6, 7, 2, 7, 3, 0, 2, 3, 0, 3, 1, 4, 5, 7, 4, 7, 6]
const crate = ({ min, max }) => ({ attributes: { position: { count: 36, array: new Float32Array(sides.flatMap(c =>
  [c & 1 ? max.x : min.x, c & 2 ? max.y : min.y, c & 4 ? max.z : min.z])) } } })

// The box around some corners, from `i` up to `end`. Keep the six limits
// local until the whole block is measured, then write them just once.
function bound(box, b, { array: p }, index, e, i, end) {
  const list = shelfIndices(index)
  let west = Infinity, low = Infinity, north = Infinity, east = -Infinity, high = -Infinity, south = -Infinity
  for (; i < end; i++) {
    const v = 3 * (list ? list[i] : i), a = p[v], h = p[v + 1], c = p[v + 2]
    const x = e ? e[0] * a + e[4] * h + e[8] * c + e[12] : a
    const y = e ? e[1] * a + e[5] * h + e[9] * c + e[13] : h
    const z = e ? e[2] * a + e[6] * h + e[10] * c + e[14] : c
    if (x < west) west = x
    if (x > east) east = x
    if (y < low) low = y
    if (y > high) high = y
    if (z < north) north = z
    if (z > south) south = z
  }
  box[b] = west; box[b + 1] = low; box[b + 2] = north
  box[b + 3] = east; box[b + 4] = high; box[b + 5] = south
}

export function surfaces(scene, root = scene, shared = new WeakMap()) {
  // Doors, trains, cats and people have a transform of their own. They stop
  // the spray, but paint would stay behind in the air when they move.
  let known = new Map(), moving = new Map(), revision = 0
  // What has been found but not measured yet, with the middle of it and how far it reaches.
  const later = new Map()
  let work = null, ready = false, local = [], listed = false, round = null
  const m = new Matrix4(), middle = new Vector3()

  function* list() {
    // Keep measurements only for the same shape in the same place. A
    // whole room can leave the scene without its children losing a parent.
    const kept = new Map(), mobile = new Map()
    later.clear()
    let visited = 0
    function visit(o) {
      visited++
      if (!o.isMesh) return
      const old = known.get(o)
      if (old && old.geometry === o.geometry && o.matrixWorld.equals(old.place ?? still)) {
        kept.set(o, old)
        return
      }
      // Its corners move, though it stays where it is, like the cushions of a sofa.
      if (o.userData.shifts) return mobile.set(o, false)
      const fixed = o.matrixWorld.equals(still)
      if (!fixed && roomy(o) && !held(o)) return later.set(o, null)
      if (!solid(o)) return
      // Litter has a place of its own as well, and never leaves it.
      if (fixed || !o.matrixAutoUpdate) later.set(o, null)
      else if (!o.isInstancedMesh && !held(o)) mobile.set(o, alive(o))
    }
    // Include hidden rooms, but only update and visit a few groups at
    // a time. Keep each group together and publish the new list at once.
    if (scene.isScene) {
      scene.updateWorldMatrix(false, false, true)
      for (const child of scene.children.slice()) {
        if (child.parent !== scene) continue
        child.updateMatrixWorld(true)
        child.traverse(visit)
        if (visited >= 256) {
          visited = 0
          yield
        }
      }
    } else {
      // The filtered view from groundSheets supplies its own traversal.
      scene.updateMatrixWorld(true)
      scene.traverse(visit)
    }
    known = kept
    moving = mobile
    local = []
    listed = true
  }
  // Three normally does this union all at once on the first draw. The
  // walking search also visits hidden rows, sometimes thousands of copies
  // long. Keep the unfinished sphere private until every copy is included.
  function* measureRow(mesh) {
    const shape = mesh.geometry
    if (!shape.boundingSphere) shape.computeBoundingSphere()
    const row = new Sphere(), copy = new Sphere(), count = mesh.count
    for (let i = 0; i < count; i++) {
      mesh.getMatrixAt(i, m)
      row.union(copy.copy(shape.boundingSphere).applyMatrix4(m))
      if ((i + 1) % 512 === 0) {
        yield
        if (mesh.boundingSphere) return
      }
    }
    if (mesh.count === count) mesh.boundingSphere = row
  }
  function extent(mesh) {
    const owner = mesh.isInstancedMesh ? mesh : mesh.geometry
    if (!owner.boundingSphere) owner.computeBoundingSphere()
    const { center, radius } = owner.boundingSphere
    middle.copy(center).applyMatrix4(mesh.matrixWorld)
    return { x: middle.x, z: middle.z, r: radius * mesh.matrixWorld.getMaxScaleOnAxis() }
  }
  // Keep the arithmetic inside a batch independent of the generator.
  function boundCopies(box, mesh, place, i, end) {
    const { min, max } = mesh.geometry.boundingBox, e = m.elements
    const saved = shelfPlaces(mesh)
    for (; i < end; i++) {
      const original = saved?.get(i)
      if (original) m.copy(original)
      else m.fromArray(mesh.instanceMatrix.array, i * 16)
      if (place) m.premultiply(place)
      for (let k = 0; k < 3; k++) {
        const x = e[k], y = e[4 + k], z = e[8 + k], c = e[12 + k]
        box[i * 6 + k] = c + Math.min(x * min.x, x * max.x) + Math.min(y * min.y, y * max.y) + Math.min(z * min.z, z * max.z)
        box[i * 6 + 3 + k] = c + Math.max(x * min.x, x * max.x) + Math.max(y * min.y, y * max.y) + Math.max(z * min.z, z * max.z)
      }
    }
  }
  function include(all, box, b, end) {
    for (; b < end; b += 6) {
      for (let k = 0; k < 3; k++) {
        if (box[b + k] < all[k]) all[k] = box[b + k]
        if (box[b + 3 + k] > all[3 + k]) all[3 + k] = box[b + 3 + k]
      }
    }
  }
  // Everything, or only what reaches into a circle.
  function* measure(circle) {
    let done = 0
    if (!listed) {
      yield* list()
      yield
    }
    // These bounds work for any street. Someone can change destinations
    // while even the first row of trees is being measured.
    if (circle) {
      for (const [mesh, known] of later) {
        if (known) continue
        if (mesh.isInstancedMesh && !mesh.boundingSphere && mesh.count > 512) yield* measureRow(mesh)
        later.set(mesh, extent(mesh))
        if ((done += mesh.isInstancedMesh ? 1 + Math.min(mesh.count, 512) : 1) >= 512) {
          done = 0
          yield
        }
      }
      circle.started = true
    }
    done = 0
    for (const [mesh, at] of later) {
      if (circle && Math.hypot(at.x - circle.x, at.z - circle.z) > at.r + circle.r) continue
      const g = mesh.geometry, index = faceList(g)
      const place = mesh.matrixWorld.equals(still) ? null : mesh.matrixWorld.clone()
      let box, shape
      if (mesh.isInstancedMesh) {
        if (!g.boundingBox) g.computeBoundingBox()
        const n = mesh.instanceMatrix.count
        if (place && mesh.material.isMeshBasicMaterial && (index ?? g.attributes.position).count > 36) shape = crate(g.boundingBox)
        box = new Float32Array(n * 6)
        for (let i = 0; i < n; i += copies) {
          const end = Math.min(i + copies, n)
          boundCopies(box, mesh, place, i, end)
          if ((done += 6 * (end - i)) >= batch) {
            done = 0
            yield
          }
        }
      } else {
        // A road and its snow share a geometry. Ground tiles only share an index.
        box = place ? null : shared.get(g)
        if (!box) {
          const e = place?.elements, count = (index ?? g.attributes.position).count
          box = new Float32Array(Math.ceil(count / (3 * faces)) * 6)
          for (let b = 0, i = 0; i < count; b += 6) {
            bound(box, b, g.attributes.position, index, e, i, i = Math.min(count, i + 3 * faces))
            if ((done += faces) >= batch) {
              done = 0
              yield
            }
          }
          if (!place) shared.set(g, box)
        }
      }
      const all = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity]
      for (let b = 0; b < box.length; b += batch * 6) {
        const end = Math.min(b + batch * 6, box.length)
        include(all, box, b, end)
        if ((done += (end - b) / 6) >= batch) {
          done = 0
          yield
        }
      }
      const flipped = place && !mesh.isInstancedMesh && place.determinant() < 0
      known.set(mesh, { mesh, geometry: g, box, all, index, place, shape, flipped })
      later.delete(mesh)
      local = []
    }
  }
  // Measure before upload or in spare loading time after the first street.
  // Keep each completed box, without starting a whole-town search that
  // the first step would have to finish. A new search takes priority.
  function* ahead() {
    if (work || ready) return
    const start = revision
    for (const _ of measure()) {
      yield
      if (revision !== start || work || ready) return
    }
  }
  // Measure the town a few milliseconds at a time for throws and shared
  // paint. Finish any nearby search first so hands can already use it.
  function prepare(ms = preparationMs) {
    if (ready && !work) return true
    if (work?.circle) {
      const { circle } = work
      if (forward(ms)) round = circle
      return false
    }
    work ??= { steps: measure() }
    return forward(ms) ? ready = true : ready
  }
  // Let hands prepare nearby surfaces first. Throws and paint can spend
  // what remains in the same tick. Only count time spent measuring.
  let remaining = Infinity
  function limitPreparation(update) {
    return (dt, time, now) => {
      remaining = preparationMs
      try { return update(dt, time, now) }
      finally { remaining = Infinity }
    }
  }
  function forward(ms) {
    if (remaining <= 0) return false
    const start = performance.now(), end = start + Math.min(ms, remaining)
    do {
      if (work.steps.next().done) {
        if (work.refresh) revision++
        work = null
        break
      }
    } while (performance.now() < end)
    if (remaining !== Infinity) remaining -= performance.now() - start
    return !work
  }
  // Hands only need what is close. That takes a moment, and more follows on the way.
  function prepareNear(x, z, r = 32, ms = 2) {
    if (ready || (work && !work.circle)) return prepare(ms)
    const covers = circle => circle && circle.r >= r && Math.hypot(x - circle.x, z - circle.z) < circle.r / 2
    if (!work && listed && covers(round)) return true
    if (!work || !covers(work.circle)) {
      // Redirect the shared preparation in place. Once a street has
      // been chosen, keep only the boxes already measured there.
      const circle = { x, z, r }
      if (work && !work.circle.started) Object.assign(work.circle, circle)
      else work = { circle, steps: measure(circle) }
    }
    const { circle } = work
    if (!forward(ms)) return false
    round = circle
    return true
  }

  // Checking the whole town takes a few milliseconds. Remember the blocks of
  // this neighbourhood and look through those until the walk leaves it. Of these
  // remember the few around a throw in the same way. Blocks that were needed
  // once get finer boxes, as neighbours in the list may be far apart.
  function neighbourhood(x0, z0, x1, z1, wide = x1 - x0 > spans[0] || z1 - z0 > spans[0] ? 1 : 0) {
    const last = local[wide], span = spans[wide]
    if (last && x0 > last.x - span && x1 < last.x + span && z0 > last.z - span && z1 < last.z + span) return last.list
    const x = (x0 + x1) / 2, z = (z0 + z1) / 2, list = []
    const apart = (a, i) => a[i] > x + span || a[i + 3] < x - span || a[i + 2] > z + span || a[i + 5] < z - span
    for (const part of wide ? known.values() : neighbourhood(x - span, z - span, x + span, z + span, 1)) {
      const { box, all } = part
      if (apart(all, 0)) continue
      const blocks = []
      if (wide) for (let b = 0; b < box.length; b += 6) apart(box, b) || blocks.push(b)
      else for (const b of part.blocks) apart(box, b) || blocks.push(b)
      if (blocks.length) list.push({ fine: new Map(), ...part, blocks })
    }
    local[wide] = { x, z, list }
    return list
  }

  let out = new Float32Array(fields * 2048)
  // Wire fences and goal nets only count for `nets`: a ball does not get through, and paint does.
  // `rocky` is false for hands and boots. They have the rock from elsewhere, see climbable.js, and
  // never use a cat, a friend or an apple on a market stall as a step. `moved` hears of every thing
  // with a transform of its own. At street level doors and room interiors already
  // have their own rules. Skip their faces before transforming and copying them.
  function collect(x0, y0, z0, x1, y1, z1, nets, rocky, moved, street, crosses) {
    return gather(x0, y0, z0, x1, y1, z1, { nets, rocky, moved, street, crosses })
  }
  // Feet and collisions need the plane of each face. Only paint needs
  // the shading normals at its corners. On a phone, reading them back
  // can stall the walk until the graphics card finishes drawing.
  function contact(x0, y0, z0, x1, y1, z1, options) {
    return gather(x0, y0, z0, x1, y1, z1, { ...options, smooth: false })
  }
  // Keep a wall for many frames, but look again for a door, a cat or
  // someone passing in front of it without copying the entire street.
  function layers(x0, y0, z0, x1, y1, z1) {
    const part = options => gather(x0, y0, z0, x1, y1, z1, options)
    // A moving mesh can enter from outside the initial search. Test its
    // current translation against a sphere about its own origin first.
    const checks = []
    for (const mesh of moving.keys()) {
      const g = mesh.geometry
      if (!g.boundingSphere) g.computeBoundingSphere()
      const { center, radius } = g.boundingSphere
      checks.push({ mesh, g: mesh.userData.shifts ? null : g, e: mesh.matrixWorld.elements, square: (center.length() + radius) ** 2 })
    }
    function passing() {
      const near = []
      for (const { mesh, g, e, square } of checks) {
        if (mesh.geometry === g) {
          // Each matrix row scales the radius along one world axis.
          const x = Math.max(x0 - e[12], e[12] - x1, 0)
          if (x * x > square * (e[0] ** 2 + e[4] ** 2 + e[8] ** 2)) continue
          const z = Math.max(z0 - e[14], e[14] - z1, 0)
          if (z * z > square * (e[2] ** 2 + e[6] ** 2 + e[10] ** 2)) continue
        }
        near.push(mesh)
      }
      return part({ fixed: false, mobile: near })
    }
    return { fixed: part({ mobile: false }), moving: passing }
  }
  function gather(x0, y0, z0, x1, y1, z1, { nets, rocky = true, moved, street, crosses, smooth = true, fixed = true, mobile = moving.keys() }) {
    let n = 0
    const c = new Float32Array(9), v = [0, 0, 0]
    const apart = (a, i) => a[i] > x1 || a[i + 3] < x0 || a[i + 2] > z1 || a[i + 5] < z0 || a[i + 1] > y1 || a[i + 4] < y0 ||
      crosses && !crosses(a[i], a[i + 1], a[i + 2], a[i + 3], a[i + 4], a[i + 5])
    function face(g, i, index, matrix, flip, kind) {
      const { position, normal } = g.attributes
      for (let j = 0; j < 3; j++) {
        // A mirrored copy lists its corners the other way round.
        const corner = i + (flip ? (3 - j) % 3 : j)
        v[j] = index ? index.array[corner] : corner
        const x = position.array[v[j] * 3], y = position.array[v[j] * 3 + 1], z = position.array[v[j] * 3 + 2]
        if (matrix) for (let k = 0; k < 3; k++) c[j * 3 + k] = matrix[k] * x + matrix[4 + k] * y + matrix[8 + k] * z + matrix[12 + k]
        else {
          c[j * 3] = x
          c[j * 3 + 1] = y
          c[j * 3 + 2] = z
        }
      }
      if (Math.min(c[0], c[3], c[6]) > x1 || Math.max(c[0], c[3], c[6]) < x0 ||
          Math.min(c[1], c[4], c[7]) > y1 || Math.max(c[1], c[4], c[7]) < y0 ||
          Math.min(c[2], c[5], c[8]) > z1 || Math.max(c[2], c[5], c[8]) < z0) return
      const ax = c[3] - c[0], ay = c[4] - c[1], az = c[5] - c[2], bx = c[6] - c[0], by = c[7] - c[1], bz = c[8] - c[2]
      let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx
      const length = Math.hypot(nx, ny, nz)
      if (length < 1e-10) return
      nx /= length
      ny /= length
      nz /= length
      if ((n + 1) * fields > out.length) {
        const more = new Float32Array(out.length * 2)
        more.set(out)
        out = more
      }
      const o = n++ * fields
      out.set(c, o)
      for (let j = 0; j < 3; j++) {
        // Boxes and rods are stretched, so their own normals would lean.
        if (!smooth || matrix || !normal) {
          out[o + 9 + j * 3] = nx
          out[o + 10 + j * 3] = ny
          out[o + 11 + j * 3] = nz
        } else {
          out[o + 9 + j * 3] = normal.getX(v[j])
          out[o + 10 + j * 3] = normal.getY(v[j])
          out[o + 11 + j * 3] = normal.getZ(v[j])
        }
      }
      out[o + 18] = nx
      out[o + 19] = ny
      out[o + 20] = nz
      out[o + 21] = kind
    }
    if (fixed) for (const { mesh, geometry, box, index, blocks, place, shape, fine, flipped } of neighbourhood(x0, z0, x1, z1)) {
      if (mesh.material.userData.net && !nets) continue
      const g = shape ?? mesh.geometry, kind = (mesh.material.side === DoubleSide ? twoSided : 0) + (place ? unpainted : 0)
      let visible
      if (!rocky && mesh.material.userData.rock) continue
      for (const b of blocks) {
        if (apart(box, b)) continue
        if (visible === undefined) {
          visible = shown(mesh, root)
          if (!visible) break
          // A group may have moved or changed shape during a refresh.
          if (mesh.geometry !== geometry || !mesh.matrixWorld.equals(place ?? still)) {
            known.delete(mesh)
            local = []
            break
          }
        }
        // Fixed outdoor meshes may use a local origin too. Only the room
        // furnishings have their own walking rules here.
        if (street && place && mesh.material.isMeshBasicMaterial) break
        if (mesh.isInstancedMesh) {
          if (!rocky && Math.max(box[b + 3] - box[b], box[b + 4] - box[b + 1], box[b + 5] - box[b + 2]) < .2) continue
          // Batches pick the list for the current distance, and this is close.
          const near = shape ? null : faceList(g), count = (near ?? g.attributes.position).count
          m.fromArray(mesh.instanceMatrix.array, b / 6 * 16)
          if (place) m.premultiply(place)
          const flip = m.determinant() < 0
          for (let i = 0; i < count; i += 3) face(g, i, near, m.elements, flip, kind)
        } else {
          const first = b / 6 * faces * 3, end = Math.min((index ?? g.attributes.position).count, first + faces * 3)
          let parts = fine.get(b), i = first, p = 0
          if (!parts) {
            fine.set(b, parts = new Float32Array(faces / few * 6))
            for (; i < end; p += 6) bound(parts, p, g.attributes.position, index, place?.elements, i, i = Math.min(end, i + few * 3))
          }
          for (i = first, p = 0; i < end; i += few * 3, p += 6) {
            if (!apart(parts, p)) for (let k = i; k < i + few * 3 && k < end; k += 3) face(g, k, index, place?.elements, flipped, kind)
          }
        }
      }
    }
    if (!street && mobile) for (const mesh of mobile) {
      if (!mesh.parent) {
        moving.delete(mesh)
        continue
      }
      if (!rocky && moving.get(mesh)) continue
      const g = mesh.geometry
      if (!g.boundingSphere) g.computeBoundingSphere()
      const { center, radius } = g.boundingSphere, e = mesh.matrixWorld.elements
      const r = radius * mesh.matrixWorld.getMaxScaleOnAxis()
      const x = e[0] * center.x + e[4] * center.y + e[8] * center.z + e[12]
      const y = e[1] * center.x + e[5] * center.y + e[9] * center.z + e[13]
      const z = e[2] * center.x + e[6] * center.y + e[10] * center.z + e[14]
      if (x - r > x1 || x + r < x0 || y - r > y1 || y + r < y0 || z - r > z1 || z + r < z0) continue
      moved?.(mesh)
      if (!shown(mesh, root)) continue
      const index = faceList(g), count = (index ?? g.attributes.position).count
      const kind = unpainted + (mesh.material.side === DoubleSide ? twoSided : 0)
      const flip = mesh.matrixWorld.determinant() < 0
      for (let i = 0; i < count; i += 3) face(g, i, index, e, flip, kind)
    }
    return { data: out.slice(0, n * fields), count: n }
  }
  return {
    prepare, prepareNear, ahead, limitPreparation, collect, contact, layers,
    // Look for furniture added since the last pass.
    refresh() {
      listed = false
      round = null
      // A running pass may already have collected its list. Restart
      // that work with the new scene, reusing every finished measurement.
      work = ready ? { steps: measure(), refresh: true } : null
      revision++
    },
    get revision() { return revision + stockRevision },
    // Whether everything around a point has been found.
    measured: (x, z, room = 4) => ready || !!round && Math.hypot(x - round.x, z - round.z) < round.r - room,
    get ready() { return ready },
    get size() { return known.size },
  }
}

// Narrow a set down to the faces that reach into a smaller box.
export function within({ data, count }, x0, y0, z0, x1, y1, z1) {
  const kept = []
  for (let o = 0; o < count * fields; o += fields) {
    if (Math.min(data[o], data[o + 3], data[o + 6]) <= x1 && Math.max(data[o], data[o + 3], data[o + 6]) >= x0 &&
        Math.min(data[o + 1], data[o + 4], data[o + 7]) <= y1 && Math.max(data[o + 1], data[o + 4], data[o + 7]) >= y0 &&
        Math.min(data[o + 2], data[o + 5], data[o + 8]) <= z1 && Math.max(data[o + 2], data[o + 5], data[o + 8]) >= z0) kept.push(o)
  }
  const part = new Float32Array(kept.length * fields)
  kept.forEach((o, i) => part.set(data.subarray(o, o + fields), i * fields))
  return { data: part, count: kept.length }
}

// Nearest face in front of a ray. A sheet with two sides turns to face you.
export function cast({ data, count, offsets }, x, y, z, dx, dy, dz, far) {
  let near = far, hit = -1, side = 1
  for (let i = 0; i < count; i++) {
    const o = offsets ? offsets[i] : i * fields
    const facing = data[o + 18] * dx + data[o + 19] * dy + data[o + 20] * dz
    if (facing > -1e-6 && !(data[o + 21] & twoSided && facing > 1e-6)) continue
    const px = data[o] - x, py = data[o + 1] - y, pz = data[o + 2] - z
    const t = (px * data[o + 18] + py * data[o + 19] + pz * data[o + 20]) / facing
    if (!(t > .02 && t < near)) continue
    // Same side of all three edges.
    const hx = x + dx * t, hy = y + dy * t, hz = z + dz * t
    let inside = 0
    for (let j = 0; j < 3; j++) {
      const a = o + j * 3, b = o + (j + 1) % 3 * 3
      const ex = data[b] - data[a], ey = data[b + 1] - data[a + 1], ez = data[b + 2] - data[a + 2]
      const wx = hx - data[a], wy = hy - data[a + 1], wz = hz - data[a + 2]
      const s = (ey * wz - ez * wy) * data[o + 18] + (ez * wx - ex * wz) * data[o + 19] + (ex * wy - ey * wx) * data[o + 20]
      inside += s >= -1e-9 ? 1 : s <= 1e-9 ? -1 : 0
    }
    if (Math.abs(inside) < 3) continue
    near = t
    hit = o
    side = facing < 0 ? 1 : -1
  }
  if (hit < 0) return
  return { distance: near, x: x + dx * near, y: y + dy * near, z: z + dz * near, holds: !(data[hit + 21] & unpainted),
    nx: data[hit + 18] * side, ny: data[hit + 19] * side, nz: data[hit + 20] * side }
}

// Height of the ground as it is drawn, close to a point on the simplified one.
const under = (faces, x, y, z) => cast(faces, x, y + .45, z, 0, -1, 0, .8)?.y
export function drawnGround(surfaces, x, y, z) {
  if (!surfaces.ready) return
  return under(surfaces.contact(x - .1, y - .4, z - .1, x + .1, y + .5, z + .1), x, y, z)
}

// A break in a furnished room can have thousands of faces within reach
// of the shards. Keep just the offsets of the faces under each square,
// in their original order. Use the same edge allowance as drawnGround.
function landing(faces, x, y, z, radius) {
  if (faces.count < 256) return (u, v) => under(faces, u, y, v)
  const { data, count } = faces, side = 8
  const cell = d => Math.max(0, Math.min(side - 1, Math.floor((d + radius) * side / (2 * radius))))
  const squares = Array.from({ length: side * side }, () => ({ data, count: 0, offsets: [] }))
  for (let o = 0; o < count * fields; o += fields) {
    const west = cell(Math.min(data[o], data[o + 3], data[o + 6]) - x - .1)
    const east = cell(Math.max(data[o], data[o + 3], data[o + 6]) - x + .1)
    const north = cell(Math.min(data[o + 2], data[o + 5], data[o + 8]) - z - .1)
    const south = cell(Math.max(data[o + 2], data[o + 5], data[o + 8]) - z + .1)
    for (let j = north; j <= south; j++) for (let i = west; i <= east; i++) {
      const square = squares[j * side + i]
      square.count = square.offsets.push(o)
    }
  }
  return (u, v) => under(squares[cell(v - z) * side + cell(u - x)], u, y, v)
}

// Search once for nearby splinters and drops. A fall from high up can
// scatter pieces outside the first patch. Keep those searches local too.
export function impactGround(surfaces, x, y, z) {
  if (!surfaces?.ready) return
  const patches = [], radius = 1
  function patch(x, z) {
    const r = radius + .1
    const faces = surfaces.contact(x - r, y - .4, z - r, x + r, y + .5, z + r)
    const part = { x, z, height: landing(faces, x, y, z, radius) }
    patches.push(part)
    return part
  }
  patch(x, z)
  return (u, v) => {
    for (const p of patches) {
      if (Math.abs(u - p.x) <= radius && Math.abs(v - p.z) <= radius) return p.height(u, v)
    }
    return patch(u, v).height(u, v)
  }
}

// Only the sheets of ground: soil, roads, paving and pitches, which lie a few centimetres above
// one another. That is little enough to measure for the paws of a cat or a sparrow. `y` is the
// simplified ground there. Only those around `me` are measured, and nothing comes back before that.
export function groundSheets(scene, now = () => performance.now(), shared) {
  const rises = new Map(), tiles = new Map(), wide = 8, reach = 104
  let sheets, last = -Infinity
  // All of it in one square of the town, kept for the next steps there.
  function tile(x, z) {
    const i = Math.floor(x / wide), j = Math.floor(z / wide), key = i * 1e4 + j
    let faces = tiles.get(key)
    if (!faces) {
      if (tiles.size > 80) tiles.clear()
      tiles.set(key, faces = sheets.contact(i * wide, -1e4, j * wide, (i + 1) * wide, 1e4, (j + 1) * wide))
    }
    return faces
  }
  return (x, y, z, me = { x, z }) => {
    // Under the roof of a kennel or a coop somebody may ask from up there, and somebody from below.
    const cell = Math.round(5 * x) * 1e5 + Math.round(5 * z) + Math.round(y) * 1e11
    let rise = rises.get(cell)
    if (rise === undefined) {
      sheets ??= surfaces({ updateMatrixWorld() {}, traverse: see => scene.traverse(o => {
        const { terrain, pavement } = o.material?.userData ?? {}
        if (terrain || pavement || o.userData.ground) see(o)
      }) }, scene, shared)
      // A little at a time, and once in a frame at most.
      if (now() - last >= 8) {
        last = now()
        sheets.prepareNear(me.x, me.z, reach, 1)
      }
      // The far corner of the square has to be known as well.
      if (!sheets.measured(x, z, 1.5 * wide)) return
      // On a step or a bridge the ground lies further down, and nobody stands there.
      rise = (cast(tile(x, z), x, y + .45, z, 0, -1, 0, .8)?.y ?? y) - y
      if (rise < -.03) rise = 0
      if (rises.size > 2e4) rises.clear()
      rises.set(cell, rise)
    }
    return y + rise
  }
}

// Press a square stamp onto the faces around a point and trim it to their
// edges. It follows bricks, corrugation and boulders and never hangs off.
// Calls corner(x, y, z, nx, ny, nz, u, v) three times for each triangle.
export function stamp({ data, count }, dab, turn, corner) {
  const { x, y, z, nx, ny, nz, r } = dab
  const depth = .03 + .5 * r
  let tx = ny, ty = -nx, tz = 0
  if (Math.abs(nz) > .7) {
    tx = 0
    ty = nz
    tz = -ny
  }
  const l = Math.hypot(tx, ty, tz)
  tx /= l
  ty /= l
  tz /= l
  const bx = ny * tz - nz * ty, by = nz * tx - nx * tz, bz = nx * ty - ny * tx
  const c = Math.cos(turn), s = Math.sin(turn)
  const u = [tx * c + bx * s, ty * c + by * s, tz * c + bz * s], v = [bx * c - tx * s, by * c - ty * s, bz * c - tz * s]
  const limits = [r, r, depth]
  let triangles = 0
  for (let i = 0; i < count; i++) {
    const o = i * fields
    if (data[o + 21] & unpainted) continue
    let facing = data[o + 18] * nx + data[o + 19] * ny + data[o + 20] * nz, side = 1
    if (facing < 0 && data[o + 21] & twoSided) {
      facing = -facing
      side = -1
    }
    if (facing < .3) continue
    let shape = []
    for (let j = 0; j < 3; j++) {
      const px = data[o + j * 3] - x, py = data[o + j * 3 + 1] - y, pz = data[o + j * 3 + 2] - z
      shape.push([px * u[0] + py * u[1] + pz * u[2], px * v[0] + py * v[1] + pz * v[2], px * nx + py * ny + pz * nz,
        data[o + 9 + j * 3] * side, data[o + 10 + j * 3] * side, data[o + 11 + j * 3] * side])
    }
    if (side < 0) shape.reverse()
    for (let axis = 0; axis < 3 && shape.length; axis++) for (const sign of [1, -1]) {
      const limit = limits[axis], kept = []
      for (let j = 0; j < shape.length; j++) {
        const a = shape[j], b = shape[(j + 1) % shape.length]
        const p = limit - sign * a[axis], q = limit - sign * b[axis]
        if (p >= 0) kept.push(a)
        if (p >= 0 !== q >= 0) kept.push(a.map((value, k) => value + (b[k] - value) * p / (p - q)))
      }
      shape = kept
    }
    for (let j = 2; j < shape.length; j++) {
      triangles++
      for (const [a, b, w, fx, fy, fz] of [shape[0], shape[j - 1], shape[j]]) {
        // Lift off the surface by its own normal to clear it at a glance.
        const lift = .0025 * side
        corner(x + u[0] * a + v[0] * b + nx * w + data[o + 18] * lift,
          y + u[1] * a + v[1] * b + ny * w + data[o + 19] * lift,
          z + u[2] * a + v[2] * b + nz * w + data[o + 20] * lift, fx, fy, fz, a / r, b / r)
      }
    }
  }
  return triangles
}
