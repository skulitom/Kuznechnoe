import * as T from 'three'
import { hitSheet, shelfShapes } from './shelfShapes.js'
import { putAway, putPrintAway } from './putAway.js'
import { floorShade } from './shopFloorShade.js'
import { atOnce } from './frameBudget.js'

const ray = new T.Raycaster(), hits = []

// Local y is measured from the floor and d increases towards the back wall.
// Batch fixtures, merchandise and printed faces without individual draw calls.
// Rooms seen from close by ask for rounder cylinders and spheres.
export function batch(group, { sides = 10, ball = [9, 7] } = {}) {
  const cubes = [],
    round = [],
    fruit = [],
    faces = new Map(),
    meshes = new Map()
  // The pieces laid since a mark belong together, such as one loaf.
  const lists = [cubes, round, fruit], shapes = shelfShapes()
  // The silhouette and print belong to the same sale as the solid
  // pieces. A price ticket laid outside the mark stays on the shelf.
  const printed = new WeakMap(), move = putAway(meshes)
  // A sale can arrive while the individual meshes are still being built.
  let pending = new Set()
  const mark = () => ({ counts: lists.map(list => list.length),
    start: shapes.count, first: Array.from(faces.values(), f => f.indices.length) })
  function since(from) {
    const pieces = []
    for (let k = 0; k < lists.length; k++)
      for (let i = from.counts[k]; i < lists[k].length; i++) pieces.push([k, i])
    let k = 0, prints
    if (shapes.count > from.start) prints = [{ page: shapes.page, start: from.start, end: shapes.count }]
    for (const f of faces.values()) {
      const start = from.first[k++] ?? 0, end = f.indices.length
      if (end > start) (prints ??= []).push({ page: f.page ??= {}, start, end })
    }
    if (prints) printed.set(pieces, prints)
    return pieces
  }
  function pickShape(pieces, loose) {
    const prints = printed.get(pieces), part = prints?.[0]
    if (!pieces.length && !loose && part?.page === shapes.page) return shapes.target(part)
    // Some handfuls are made of separate pieces. Enclose each piece in
    // any rotation before testing the real surfaces of these few copies.
    if (loose && (pieces.length || prints)) {
      const bounds = new T.Box3(), point = new T.Vector3()
      for (const [k, i] of pieces) {
        const [x, y, z, w, h, l] = lists[k][i]
        const r = Math.hypot(w, h, l) * (lists[k] === cubes ? .5 : 1)
        bounds.expandByPoint(point.set(x - r, y - r, z - r))
        bounds.expandByPoint(point.set(x + r, y + r, z + r))
      }
      // A turned bottle and its wand loop are made from sheets, only
      // the cap and handle are cylinders. Include just this sale's faces.
      if (part?.page === shapes.page) bounds.union(shapes.target(part).bounds)
      if (prints) for (const f of faces.values()) {
        const sheet = prints.find(p => p.page === f.page)
        if (!sheet) continue
        for (let i = sheet.start; i < sheet.end; i++)
          bounds.expandByPoint(point.fromArray(f.p, f.indices[i] * 3))
      }
      return { bounds, pick: hitPieces.bind(null, pieces) }
    }
  }
  function hide(pieces, gone) {
    if (pending) {
      if (gone) pending.add(pieces)
      else pending.delete(pieces)
      return
    }
    move(pieces, gone)
    const prints = printed.get(pieces)
    if (prints) for (const part of prints) putPrintAway(part, gone)
  }
  function box(x, y, d, w, h, l, color, angle = 0, tilt = 0, roll = 0) {
    cubes.push([x, y, -d, w, h, l, color, angle, tilt, roll])
  }
  function cylinder(x, y, d, r, h, color, tilt = 0, roll = 0) {
    round.push([x, y, -d, r, h, r, color, 0, tilt, roll])
  }
  function produce(x, y, d, w, h, l, color, tilt = 0, roll = 0) {
    fruit.push([x, y, -d, w, h, l, color, 0, tilt, roll])
  }
  // Check one sale without casting through the whole batch. For balloons
  // only the round body counts. Its string can hang over other goods.
  const probes = []
  const hitFruit = (pieces, eye, look) => hitPieces(pieces, eye, look, fruit)
  function hitPieces(pieces, eye, look, only) {
    ray.set(eye, look)
    for (const [k, i] of pieces) {
      if (only && lists[k] !== only) continue
      const mesh = meshes.get(k)
      if (!mesh) continue
      const probe = probes[k] ??= new T.Mesh(mesh.geometry, mesh.material)
      mesh.getMatrixAt(i, probe.matrixWorld)
      probe.raycast(ray, hits)
    }
    let near = Infinity
    for (const hit of hits) near = Math.min(near, hit.distance)
    hits.length = 0
    const prints = !only && printed.get(pieces)
    if (prints) for (const { page, start, end } of prints)
      near = Math.min(near, hitSheet(ray.ray, page, start, end))
    return near
  }
  function panel(map, pts, uv = [0, 0, 1, 1], color = 0xffffff) {
    if (!faces.has(map)) faces.set(map, { p: [], uv: [], colors: [], indices: [] })
    const f = faces.get(map),
      k = f.p.length / 3,
      tint = new T.Color(color)
    for (const [x, y, d] of pts) {
      f.p.push(x, y, -d)
      const lum = d > 0 && y < 2.18 ? (y < 0.71 ? 0.59 : 0.85) * (y === pts[0][1] ? 0.83 : 1.08) : 1
      f.colors.push(tint.r * lum, tint.g * lum, tint.b * lum)
    }
    // Part of a sheet, or a place on it for each of the four corners.
    if (uv.length === 8) f.uv.push(...uv)
    else {
      const [u, v, w, h] = uv
      f.uv.push(u, 1 - v - h, u + w, 1 - v - h, u + w, 1 - v, u, 1 - v)
    }
    f.indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  function floorPanel(map, room, tint) {
    const { left, right, front, back } = room
    panel(map, [[left, 0.002, front], [right, 0.002, front], [right, 0.002, back], [left, 0.002, back]], undefined, tint)
    faces.get(map).floor = room
  }
  // A curved surface through a grid of points, shaded smoothly from its own
  // slope. Seen from its front, rows run down and columns run to the right.
  // The print follows the length of the cloth. Given a size in metres it
  // repeats, turning back on itself so that the repeats always meet.
  function sheet(map, rows, { uv = [0, 0, 1, 1], color = 0xffffff, closed = false, shade, size, swap } = {}) {
    if (!faces.has(map)) faces.set(map, { p: [], uv: [], colors: [], indices: [] })
    const f = faces.get(map), k = f.p.length / 3, n = rows[0].length, last = rows.length - 1
    const tint = new T.Color(color), across = new T.Vector3(), down = new T.Vector3()
    const step = (v, [a, b, c], [x, y, d]) => v.set(x - a, y - b, c - d)
    const along = (points, ring) => {
      let total = 0
      const at = points.map((q, i) => (total += i && Math.hypot(...q.map((v, j) => v - points[i - 1][j]))))
      if (!size) return at.map((v, i) => (total ? v / total : i / (at.length - 1)))
      // A print that goes round several times ends where it began.
      const turns = total / size, whole = ring && turns > 1.5 ? 2 * Math.round(turns / 2) : turns
      const q = at.map(v => (total ? (v / total) * whole : 0))
      // It may only turn back at a point of the grid, or it would smear.
      for (let m = 1, i = 1; m < whole; m++) {
        while (i < q.length - 1 && q[i] < m) i++
        if (q[i] - q[i - 1] < 0.5) q[m - q[i - 1] < q[i] - m ? i - 1 : i] = m
      }
      return q.map(v => 1 - Math.abs(1 - v % 2))
    }
    const us = along(rows[rows.length >> 1], closed), vs = along(rows.map(row => row[n >> 1]))
    rows.forEach((row, i) => row.forEach(([x, y, d], j) => {
      step(across, row[j ? j - 1 : closed ? n - 2 : 0], row[j < n - 1 ? j + 1 : closed ? 1 : j])
      step(down, rows[Math.max(0, i - 1)][j], rows[Math.min(last, i + 1)][j])
      down.cross(across).normalize()
      const lum = (0.79 + 0.21 * down.y + 0.12 * down.x + 0.08 * down.z) * (shade ? shade(i, j) : 1)
      f.p.push(x, y, -d)
      f.uv.push(uv[0] + uv[2] * (swap ? vs[i] : us[j]), 1 - uv[1] - uv[3] * (swap ? us[j] : vs[i]))
      f.colors.push(tint.r * lum, tint.g * lum, tint.b * lum)
      if (i < last && j < n - 1) {
        const a = k + i * n + j
        f.indices.push(a, a + n, a + n + 1, a, a + n + 1, a + 1)
      }
    }))
  }
  // The outward normal is (nx, nd) in shop coordinates.
  function label(map, x, y, d, w, h, nx, nd, uv, color) {
    const pt = (u, v) => [x - u * nd, y + v, d + u * nx]
    panel(map, [pt(-w / 2, -h / 2), pt(w / 2, -h / 2), pt(w / 2, h / 2), pt(-w / 2, h / 2)], uv, color)
  }
  // One mesh after the other, for whoever has only a moment at a time.
  function* steps() {
    for (const [list, geo] of [
      [cubes, () => new T.BoxGeometry()],
      [round, () => new T.CylinderGeometry(1, 1, 1, sides)],
      [fruit, () => new T.SphereGeometry(1, ...ball)],
    ]) {
      if (!list.length) continue
      yield
      const g = geo()
      const n = g.getAttribute('normal'),
        colors = []
      for (let i = 0; i < n.count; i++) {
        const value =
          list === fruit
            ? 0.61 +
              0.38 * n.getY(i) +
              0.23 * n.getX(i) +
              0.18 * n.getZ(i) +
              0.85 * Math.pow(Math.max(0, 0.63 * n.getY(i) + 0.49 * n.getX(i) + 0.6 * n.getZ(i)), 13)
            : 0.75 + 0.23 * n.getY(i) + 0.1 * n.getX(i) + 0.065 * n.getZ(i)
        colors.push(value, value, value * 0.975)
      }
      g.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
      const lit = new T.MeshBasicMaterial({ vertexColors: true })
      lit.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
          '#include <color_vertex>',
          `
          #include <color_vertex>
          vec3 at = (instanceMatrix*vec4(position,1.)).xyz;
          // Soft contact at the kick plates and alternating pools of light.
          float beam=.91+.09*cos(2.586*(at.x-1.05));
          vColor.rgb *= mix(.55,1.,smoothstep(.1,.91,at.y))*beam;
          vColor.rgb *= 1.-smoothstep(3.9,4.93,at.y)*.25;
        `,
        )
      }
      const inst = new T.InstancedMesh(g, lit, list.length)
      const obj = new T.Object3D(),
        tint = new T.Color()
      for (let i = 0; i < list.length; i++) {
        if (i && i % 256 === 0) yield
        const [x, y, z, w, h, l, color, angle, tilt = 0, roll = 0] = list[i]
        obj.position.set(x, y, z)
        obj.scale.set(w, h, l)
        obj.rotation.set(tilt, angle, roll)
        obj.updateMatrix()
        inst.setMatrixAt(i, obj.matrix)
        inst.setColorAt(i, tint.set(color))
      }
      group.add(inst)
      meshes.set(lists.indexOf(list), inst)
    }
    yield* shapes.build(group)
    for (const [map, f] of faces) {
      yield
      const g = new T.BufferGeometry()
      g.setIndex(f.indices)
      g.setAttribute('position', new T.Float32BufferAttribute(f.p, 3))
      if (f.page) {
        f.page.index = g.index.setUsage(T.DynamicDrawUsage)
        f.page.points = g.attributes.position.array
      }
      g.setAttribute('uv', new T.Float32BufferAttribute(f.uv, 2))
      g.setAttribute('color', new T.Float32BufferAttribute(f.colors, 3))
      const mat = map?.isMaterial
        ? map
        : new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.4 })
      if (f.floor) mat.aoMap = floorShade(f.floor, cubes)
      group.add(new T.Mesh(g, mat))
    }
    if (pending) {
      const waiting = pending
      pending = null
      for (const pieces of waiting) hide(pieces, true)
    }
  }
  return {
    box, cylinder, produce, shape: shapes.shape, hitFruit, panel, floorPanel, sheet, label, steps, finish: () => atOnce(steps()), mark, since, hide, pickShape,
    get boxMesh() { return meshes.get(lists.indexOf(cubes)) },
  }
}
