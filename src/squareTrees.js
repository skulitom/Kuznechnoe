import { Box3, BufferGeometry, Float32BufferAttribute, Frustum, LineBasicMaterial, LineSegments, Matrix4, Vector4 } from 'three'
import { addCrown } from './treePlacement.js'
import { squareTrees, clubPoint } from './plazas.js'
import { noise } from './stoneSurface.js'

// The avenue trees are seen from below and from only a few metres away.
// Keep the forks even in winter and project the limewash onto the bark.
export function plantedTrees({ Batch, scene, H, rod, plants, assets }, local) {
  const trunks = new Batch()
  const shoots = []
  // Thin, crooked tips break up the skyline once the leaves have fallen.
  // A single distance-faded line batch avoids thousands of solid rods.
  function sprigs(a, b, angle, size) {
    for (let k = 0; k < 4; k++) {
      const t = angle + 2.4 * k
      const p = a.clone().lerp(b, 0.29 + k * 0.22)
      const q = p.clone().lerp(b, 0.48)
      const length = size * (0.79 + 0.32 * Math.sin(t * 4.36))
      q.x += length * Math.cos(t)
      q.z += length * Math.sin(t)
      q.y += length * (0.8 + 0.43 * Math.cos(t * 3.4))
      const m = p.clone().lerp(q, 0.63)
      m.x += 0.13 * Math.sin(t)
      m.y -= 0.15 * length
      shoots.push(...p, ...m, ...m, ...q)
      for (let j = 0; j < 4; j++) {
        const r = t + 1.65 * j
        const start = j === 0 ? q : m.clone().lerp(q, j * 0.22)
        const end = start.clone().addScaledVector(q.clone().sub(m), 0.69)
        end.x += 0.31 * length * Math.cos(r)
        end.z += 0.31 * length * Math.sin(r)
        end.y += 0.2 * length
        shoots.push(...start, ...end)
      }
    }
  }
  for (const [i, [u, w, h]] of squareTrees.entries()) {
    const y = H(...clubPoint(u, w))
    const lean = Math.sin(i * 4.1) * 0.56
    const height = w > 40 ? 3.67 + 0.46 * Math.sin(i * 5) : 3.03
    const knee = local(u + 0.23 * lean, y + 1.1 + 0.18 * Math.sin(i), w)
    const fork = local(u + lean, y + height, w + 0.09)
    const stem = local(u + lean * 1.54, y + height + 2.47, w + 0.21)
    const girth = 0.153 + 0.023 * Math.sin(i * 1.72)
    plants.posts.push(knee.x, stem.y, knee.z, girth)
    const wash = w < 55 || i % 3 === 1 ? 1.16 + 0.16 * Math.cos(i * 3.5) : -0.37
    const rings = [
      [local(u, y - 0.17, w), girth * 1.81],
      [local(u, y + 0.19, w), girth * 1.21],
      [knee, girth],
      [fork, 0.83 * girth],
      [stem, 0.53 * girth],
    ]
    function point([p, r], j) {
      const angle = (j * Math.PI) / 6 + 0.27 * i
      const rad = r * (1 + 0.081 * Math.sin(5 * angle + 4 * i))
      const q = p.clone()
      q.x += rad * Math.cos(angle)
      q.z += rad * Math.sin(angle)
      return q
    }
    for (let j = 0; j < 12; j++)
      for (let k = 1; k < rings.length; k++) {
        const a = rings[k - 1],
          b = rings[k]
        const lo = a[0].y - y - wash,
          hi = b[0].y - y - wash
        const l = i + j / 12,
          r = l + 1 / 12
        trunks.face([point(a, j), point(b, j), point(b, j + 1), point(a, j + 1)], 0x695c4a, [
          l,
          lo,
          l,
          hi,
          r,
          hi,
          r,
          lo,
        ])
      }
    const top = local(u + lean * 2.31, y + h * 0.79, w + 0.38)
    rod(stem, top, 0.049, 0x524a40)
    sprigs(stem, top, i, 1.46)
    sprigs(stem, top, i + 1.15, 1.19)
    for (let k = 0; k < 5; k++) {
      const r = k * 2.4 + i * 1.45
      const reach = 1.55 + 0.43 * Math.cos(r * 3.2)
      const joint = k < 2 ? knee.clone().lerp(fork, 0.53 + 0.29 * k) : fork.clone().lerp(stem, 0.22 * (k - 1))
      const tip = local(u + lean + reach * Math.sin(r), y + height + 0.96 + k * 0.68, w + reach * Math.cos(r))
      const split = joint.clone().lerp(tip, 0.52)
      split.x += 0.23 * Math.cos(2 * r)
      split.y -= 0.18
      rod(joint, split, 0.077, 0x564d45)
      rod(split, tip, 0.049, 0x645745)
      const twig = local(u + lean + 1.75 * Math.sin(r + 0.77), tip.y + 0.72, w + 1.95 * Math.cos(r + 0.77))
      rod(split, twig, 0.034, 0x554c42)
      const end = local(u + lean + 2.4 * Math.sin(r), tip.y + 1.25, w + 2.4 * Math.cos(r))
      rod(tip, end, 0.024, 0x534a3e)
      sprigs(split, twig, r + 0.76, 0.98)
      sprigs(tip, end, r, 1.18)
      const size = h * (0.32 + 0.015 * k)
      addCrown(plants, tip.x, tip.y - size * 0.24, tip.z, size, 5 + (k % 3), 0.54, (k * 0.42) % 1, 0.72, 0.24)
    }
    addCrown(plants, top.x, top.y - h * 0.23, top.z, 0.48 * h, 5, 0.34, 0.49, 0.56, 0.23 / 0.48)
  }
  fineTwigs(scene, shoots, 0x392f25, 68)
  const { material } = trunks.finish(scene, assets.concrete_wall_004, {}, true)
  material.onBeforeCompile = (s) => {
    s.fragmentShader =
      noise +
      '\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 st = vMapUv;
      vec2 axis = vec2(st.x+.009*noise(st*5.),st.y);
      float coarse = texture2D(map,axis*vec2(3.7,.79)).g;
      float grain = fbm(axis*vec2(42.,6.4));
      float ridge = smoothstep(.24,.42,grain+.12*(coarse-.4));
      float paint = 1.-smoothstep(-.035,.032,st.y+.18*(grain-.48)+.12*(coarse-.4));
      vec3 wood = diffuseColor.rgb*(.33+.75*coarse+.68*grain)*(.56+.44*ridge);
      vec3 lime = vec3(.62,.61,.54)*(.57+.63*coarse+.39*grain);
      diffuseColor.rgb=mix(wood,lime,paint*(.78+.22*ridge));
      `,
      )
  }
}

// One batch of hairlines for the last shoots of a crown, fading out with distance.
// With `width` in metres the hairlines thin out with distance, like real shoots that
// are narrower than a pixel.
export function fineTwigs(scene, shoots, color, reach, strength = 0.63, width = 0) {
  const twigs = new BufferGeometry()
  twigs.setAttribute('position', new Float32BufferAttribute(shoots, 3))
  const wood = new LineBasicMaterial({ color, transparent: true, depthWrite: false })
  // How dense at most, how it thins out with distance, and where it begins and ends to fade. All
  // hairlines share one program.
  const fading = { value: new Vector4(strength, width ? width * 500 : 1e6, width ? reach * 0.6 : 12, reach) }
  wood.customProgramCacheKey = () => 'twigs'
  wood.onBeforeCompile = (s) => {
    s.uniforms.fading = fading
    s.vertexShader =
      'uniform vec4 fading; varying float fade;\n' +
      s.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      fade = min(fading.x, fading.y*projectionMatrix[1][1]/max(.1,-mvPosition.z))*(1.-smoothstep(fading.z,fading.w,-mvPosition.z));`,
      )
    s.fragmentShader =
      'varying float fade;\n' +
      s.fragmentShader.replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      diffuseColor.a*=fade;`,
      )
  }
  const lines = new LineSegments(twigs, wood)
  trimTwigs(lines, fading.value)
  scene.add(lines)
  return lines
}

// The shoots of a tree follow each other. Keep one transparent drawing in
// its original order, skipping only whole runs at either end. Measure while
// the positions are still at hand, before a phone gives them to the GPU.
function trimTwigs(lines, fading) {
  const { geometry, material } = lines, { position } = geometry.attributes
  const step = 2 * 1024, boxes = [], whole = new Box3()
  for (let i = 0; i < position.count; i += step) {
    const box = new Box3().setFromArray(position.array.subarray(3 * i, 3 * (i + step))).expandByScalar(.1)
    boxes.push(box)
    whole.union(box)
  }
  const view = new Matrix4(), clip = new Matrix4(), frustum = new Frustum()
  let trimmed = false
  lines.onBeforeRender = (_, scene, camera, shape, paint) => {
    if (paint !== material || shape !== geometry || shape.attributes.position !== position || position.version || shape.index) return
    if (shape.drawRange.start !== 0 || shape.drawRange.count !== Infinity) return
    const m = view.multiplyMatrices(camera.matrixWorldInverse, lines.matrixWorld).elements
    clip.multiplyMatrices(camera.projectionMatrix, view)
    frustum.setFromProjectionMatrix(clip, camera.coordinateSystem, camera.reversedDepth)
    // Beyond this depth every endpoint has zero alpha and writes no depth.
    // Use the shader's view-space z, even at the sides of a wide lens.
    if (material.transparent && !material.depthWrite && camera.far > fading.w) {
      frustum.planes[4].setComponents(m[2], m[6], m[10], m[14] + fading.w + .1)
    }
    let first = 0, end = boxes.length
    if (!frustum.intersectsBox(whole)) end = 0
    while (first < end && !frustum.intersectsBox(boxes[first])) first++
    while (first < end && !frustum.intersectsBox(boxes[end - 1])) end--
    const start = first * step
    if (first === end) geometry.setDrawRange(Infinity, 0)
    else geometry.setDrawRange(start, Math.min(position.count, end * step) - start)
    trimmed = true
  }
  lines.onAfterRender = () => {
    if (trimmed) geometry.setDrawRange(0, Infinity)
    trimmed = false
  }
}
