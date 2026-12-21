import * as T from 'three'

// Local y is measured from the floor and d increases towards the back wall.
// Batch fixtures, merchandise and printed faces without individual draw calls.
export function batch(group) {
  const cubes = [],
    round = [],
    fruit = [],
    faces = new Map()
  function box(x, y, d, w, h, l, color, angle = 0, tilt = 0, roll = 0) {
    cubes.push([x, y, -d, w, h, l, color, angle, tilt, roll])
  }
  function cylinder(x, y, d, r, h, color, tilt = 0, roll = 0) {
    round.push([x, y, -d, r, h, r, color, 0, tilt, roll])
  }
  function produce(x, y, d, w, h, l, color, tilt = 0, roll = 0) {
    fruit.push([x, y, -d, w, h, l, color, 0, tilt, roll])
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
    const [u, v, w, h] = uv
    f.uv.push(u, 1 - v - h, u + w, 1 - v - h, u + w, 1 - v, u, 1 - v)
    f.indices.push(k, k + 1, k + 2, k, k + 2, k + 3)
  }
  // The outward normal is (nx, nd) in shop coordinates.
  function label(map, x, y, d, w, h, nx, nd, uv, color) {
    const pt = (u, v) => [x - u * nd, y + v, d + u * nx]
    panel(map, [pt(-w / 2, -h / 2), pt(w / 2, -h / 2), pt(w / 2, h / 2), pt(-w / 2, h / 2)], uv, color)
  }
  function finish() {
    for (const [list, geo] of [
      [cubes, () => new T.BoxGeometry()],
      [round, () => new T.CylinderGeometry(1, 1, 1, 10)],
      [fruit, () => new T.SphereGeometry(1, 9, 7)],
    ]) {
      if (!list.length) continue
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
      list.forEach(([x, y, z, w, h, l, color, angle, tilt = 0, roll = 0], i) => {
        obj.position.set(x, y, z)
        obj.scale.set(w, h, l)
        obj.rotation.set(tilt, angle, roll)
        obj.updateMatrix()
        inst.setMatrixAt(i, obj.matrix)
        inst.setColorAt(i, tint.set(color))
      })
      group.add(inst)
    }
    for (const [map, f] of faces) {
      const g = new T.BufferGeometry()
      g.setIndex(f.indices)
      g.setAttribute('position', new T.Float32BufferAttribute(f.p, 3))
      g.setAttribute('uv', new T.Float32BufferAttribute(f.uv, 2))
      g.setAttribute('color', new T.Float32BufferAttribute(f.colors, 3))
      const mat = map?.isMaterial
        ? map
        : new T.MeshBasicMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: 0.4 })
      group.add(new T.Mesh(g, mat))
    }
  }
  return { box, cylinder, produce, panel, label, finish }
}
