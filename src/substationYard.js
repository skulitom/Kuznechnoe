import * as T from 'three'
import { paving } from './paving.js'
import { looseGround } from './grit.js'
import { yardDrive, yardSpur, tanks, stands, portals, cabinets, powerClearing, powerPoint } from './substationPlan.js'

// A single terrain-following surface keeps the overlapping wheel marks,
// turning area, paving and worn shoulders at the same level at every zoom.
function lawn({ scene, H, Batch, assets, season, surface }, boundary) {
  const floor = new Batch()
  const x0 = 370, z0 = -120, w = 172, d = 96
  paving(floor, boundary.map(([x, z]) => [x, z, (x - x0) / w, 1 - (z - z0) / d]),
    0.032, new T.Color(0xffffff), H)
  const map = surface(w * 6, d * 6, c => {
    c.scale(6, 6)
    c.translate(-x0, -z0)
    c.fillStyle = '#678953'
    c.fillRect(x0, z0, w, d)
    function line(points, width, colour) {
      c.beginPath()
      for (const [x, z] of points) c.lineTo(x, z)
      c.strokeStyle = colour
      c.lineWidth = width
      c.lineJoin = 'round'
      c.stroke()
    }
    function wash(x, z, rx, rz, colour) {
      c.save()
      c.translate(x, z)
      c.scale(rx, rz)
      const shade = c.createRadialGradient(0, 0, 0.28, 0, 0, 1)
      shade.addColorStop(0, colour)
      shade.addColorStop(1, 'transparent')
      c.fillStyle = shade
      c.fillRect(-1, -1, 2, 2)
      c.restore()
    }
    for (let i = 0; i < 106; i++)
      wash(x0 + (i * 59.7) % w, z0 + (i * 31.41) % d, 6 + i % 17, 7 + i % 9,
        ['#96844750', '#a58c5355', '#38583c68', '#32583c51'][i % 4])
    wash(512, -76, 28, 39, '#ad8f6466')
    for (const points of [yardDrive, yardSpur]) {
      for (const [width, col] of [[5.7, '#9b845229'], [4.8, '#a5906359'], [3.9, '#aa976ead'],
        [3.23, '#958879'], [2.45, '#b0a491'], [1.47, '#9a8f7b'], [0.85, '#918465']])
        line(points, width * (points === yardDrive ? 1 : 0.82), col)
    }
    const footpath = [powerPoint(0, 0), powerPoint(0, -4), [489.4, -108.2], [490.5, -104]]
    line(footpath, 2.24, '#91795194')
    line(footpath, 1.72, '#a69985')
    line(footpath, 1.15, '#b6a68b')
    // A narrower one goes on to the steps of the control house.
    const doorway = [[490.3, -104.6], [488.4, -101.1], [485, -100.5], [463, -100.3], [462.5, -101.2]]
    line(doorway, 1.5, '#91795180')
    line(doorway, 1.02, '#a69985')
    // Let the lightly used spur disappear into the grass at its far end.
    wash(473, -36, 5.7, 11, '#778b52')
    wash(495, -103, 8, 6, '#b69f7477')
    for (const [x, z] of tanks) {
      line([[x, z], [x, -76]], 5.3, '#958c77')
      wash(x, z, 10, 7, '#382f22be')
    }
    for (const [x, z] of cabinets) wash(x, z, 4.9, 3.3, '#5b4d39b0')
    for (const [x, z] of stands) wash(x, z, 5.5, 3.8, '#3e403698')
    for (const [x, z, span] of portals)
      for (const side of [-1, 1]) wash(x + side * span / 2, z, 2.25, 2.18, '#453f2ed2')
    for (const branch of [
      [[397, -68.5], [397, -70.3], [483.8, -70.3], [483.8, -64], [507, -64], [507, -56]],
      [[439, -109], [439, -91], [426, -91], [426, -82]],
      [[454, -106], [454, -91], [463, -91], [463, -81], [451, -81]],
      [[465, -81], [465, -91], [481, -91], [481, -81]],
      [[423.4, -70.3], [423.4, -56]], [[481.4, -70.3], [481.4, -54.8]],
    ]) {
      line(branch, 1.46, '#49493d82')
      line(branch, 1.07, '#b3aea0')
      c.setLineDash([0.12, 1.43])
      line(branch, 1.07, '#6b6658')
      c.setLineDash([])
    }
    let seed = 73247
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
    for (let i = 0; i < 1700; i++) {
      wash(x0 + rand() * w, z0 + rand() * d, 0.6 + rand() * 5.4, 0.5 + rand() * 1.7,
        ['#543e2914', '#b7a8721a', '#23342217'][i % 3])
    }
    line([...boundary, boundary[0]], 3.1, '#34342345')
  })
  const { material } = floor.finish(scene, map)
  material.onBeforeCompile = shader => {
    Object.assign(shader.uniforms, { grass: { value: assets.grass_ground }, gravel: { value: assets.gravel_road }, season })
    shader.fragmentShader = 'uniform sampler2D grass,gravel; uniform vec3 season;\n' +
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec2 p = vMapUv * vec2(${w}.,${d}.);
        float leaf = texture2D(grass,p*.22).g;
        float grit = texture2D(gravel,p*.16).r;
        vec3 paint = texture2D(map,vMapUv+.0015*(vec2(leaf,grit)-.3)).rgb;
        float clumps = texture2D(grass,p*.036).g;
        // Grass creeps into the gravel in tufts. The slabs of the paths are greyer than the drive.
        float herb = smoothstep(.003,.057,paint.g-paint.r+.16*(leaf-.32)+.1*(clumps-.32));
        float slab = smoothstep(.69,.75,paint.b/max(paint.r,.01))*(1.-herb);
        float tone = dot(paint,vec3(.3,.55,.15));
        float grain = clamp(.39 + mix(mix(.33,grit,.45),leaf,herb) * 1.33 + .56*clumps,.57,1.59);
        paint *= mix(vec3(1.),vec3(1.27,.78,.57),season.y*herb);
        float snow = season.z * mix(.56,.98,herb);
        diffuseColor.rgb *= mix(paint,vec3(.81,.86,.93),snow)*grain;
        // The wheels run where the drive is palest.
        stony = (1.-herb)*(1.-slab)*mix(.58,.24,smoothstep(.27,.36,tone))*(1.-.85*season.z);
        sandy = (1.-herb)*(1.-slab)*(.25+.25*season.z);
      `)
    looseGround(shader, assets)
  }
}

const iron = 0x4d5350, steel = 0x888c87, porcelain = 0x493c31, base = 0xa39e91

export function switchyard(ctx, boundary) {
  const { frame, H, rod, cable, data } = ctx
  lawn(ctx, boundary)
  const point = (x, z, turn = 0) => frame(x, H(x, z), z, turn)
  function hanging(a, b, drop) {
    let start = a
    for (let i = 1; i <= 6; i++) {
      const t = i / 6
      const end = a.clone().lerp(b, t)
      end.y -= 4 * drop * t * (1 - t)
      cable(start, end, 0x353632)
      start = end
    }
  }
  function ribbed(p, x, y, z, height, count, colour = porcelain) {
    rod(p(x, y, z), p(x, y + height, z), 0.094, colour)
    for (let i = 0; i < count; i++) {
      const v = y + (i + 0.46) * height / count
      rod(p(x, v - 0.056, z), p(x, v + 0.056, z), 0.206, colour)
    }
  }
  // Open steel frames, with narrow bracing seen in silhouette from the lane.
  function portal(x, z, width, height) {
    const { box, local: p } = point(x, z)
    const rad = width * 0.5
    for (const s of [-1, 1]) box(0, height, s * 0.337, width + 0.32, 0.132, 0.122, steel)
    for (const k of [-rad, rad]) {
      const foot = p(k, 0, 0)
      const y = H(foot.x, foot.z) - foot.y
      box(k, y + 0.12, 0, 1.06, 0.62, 1.32, base)
      for (const side of [-1, 1]) {
        const edge = side * 0.337
        box(k, (height + y) / 2, edge, 0.142, height - y, 0.155, iron)
        rod(p(k, height - 2.17, edge), p(k * 0.65, height, edge), 0.074, steel)
      }
      for (let i = 0; i < 8; i++) {
        const edge = i % 2 ? -0.337 : 0.337
        const level = j => y + 0.33 + (height - y - 0.33) * j / 8
        rod(p(k, level(i), edge), p(k, level(i + 1), -edge), 0.052, steel)
      }
      box(k, height + 0.34, 0, 0.16, 0.86, 0.77, iron)
    }
    box(0, height + 0.74, 0, width + 0.29, 0.128, 0.42, iron)
    const n = Math.ceil(width / 0.98)
    for (let i = 0; i < n; i++) {
      const u = -rad + i * width / n
      rod(p(u, height + (i % 2 ? 0.74 : 0), 0),
        p(u + width / n, height + (i % 2 ? 0 : 0.74), 0), 0.061, steel)
    }
    return p
  }
  // Replace the generic full-height towers at the ends of the mapped spans.
  // Use the same point objects as the line renderer, including reversed lines.
  const pins = new Map()
  for (const [line, high] of data.lines) {
    if (!high) continue
    for (const node of [line[0], line.at(-1)]) {
      const [x, z] = node
      if (!powerClearing(x, z) || pins.has(node)) continue
      const north = z < -75, height = north ? 13.1 : 11.7
      const p = portal(north ? tanks[0][0] : x, z, 13.1, height)
      const neighbour = node === line[0] ? line[1] : line.at(-2)
      const order = (node === line[0] ? 1 : -1) * Math.sign(z - neighbour[1])
      pins.set(node, [-4.75, 4.75, -1.6, 1.6].map(d => {
        const u = d * order
        ribbed(p, u, height - 1.53, 0, 1.53, 7, 0x394942)
        return p(u, height - 1.53, 0)
      }))
    }
  }
  // Span paired frames across the gaps in the two southern banks.
  const middle = []
  for (const [x, z, span] of portals) {
    const height = z < -80 ? 10.6 : z < -50 ? 9.4 : 8.55
    const p = portal(x, z, span, height)
    const pair = z > -50 && middle.find(row => Math.abs(row.x - x) < 6)
    if (z > -75 && z < -60) middle.push({ x, p, height, span })
    const heavy = z < -80 && x < 470
    const [tx, tz] = (heavy ? tanks : stands).reduce((a, b) =>
      Math.hypot(a[0] - x, a[1] - z) < Math.hypot(b[0] - x, b[1] - z) ? a : b)
    const target = point(tx, tz).local
    for (const k of [-1, 0, 1]) {
      const u = k * span * 0.286
      ribbed(p, u, height - 1.08, 0, 1.08, 5)
      const end = p(u, height - 1.08, 0)
      hanging(end, target(k * (heavy ? 1.86 : 1.74), heavy ? 6.52 : 4.42, 0), 0.79)
      if (pair) hanging(end, pair.p(k * pair.span * 0.286, pair.height - 1.08, 0), 0.84)
    }
  }
  for (const [x, z] of tanks) {
    const { box, local: p } = point(x, z)
    box(0, 0.125, 0, 10.6, 0.29, 7.4, base)
    box(0, 0.44, 0, 7.84, 0.41, 5.6, iron)
    box(0, 2.46, 0, 6.76, 3.72, 3.63, 0x697d76)
    box(0, 4.36, 0, 7.04, 0.2, 3.86, 0x495750)
    box(0, 4.5, 0, 6.71, 0.085, 3.61, 0x86988c)
    for (const s of [-1, 1]) {
      for (let i = -11; i <= 11; i++) box(i * 0.28, 2.46, s * 2.22, 0.125, 2.89, 0.84, 0x455753)
      for (const y of [1, 3.94]) box(0, y, s * 2.2, 6.55, 0.14, 0.64, 0x64736b)
      box(2.1 * s, 4.93, 1.43, 0.14, 0.83, 0.19, iron)
      box(3.57 * s, 1.87, 0, 0.36, 1.57, 1.14, 0xa4a99f)
    }
    rod(p(-2.65, 5.41, 1.44), p(2.65, 5.41, 1.44), 0.464, 0x8e9a8f)
    for (const u of [-1.86, 0, 1.86]) {
      ribbed(p, u, 4.54, 0, 1.98, 9)
      ribbed(p, u, 4.54, -1.26, 1, 5, 0x6f6a5b)
      box(u, 6.51, 0, 0.19, 0.16, 0.22, steel)
    }
  }
  for (const [x, z, count] of cabinets) {
    const { box } = point(x, z, Math.PI / 2)
    box(0, 0.077, 0, count * 1.2 + 0.62, 0.36, 1.67, base)
    for (let j = 0; j < count; j++) {
      const u = (j - (count - 1) * 0.5) * 1.2
      box(u, 1.17, 0, 1.11, 1.88, 1.1, j % 2 ? 0x839487 : 0xa0a9a5)
      box(u, 2.13, 0, 1.19, 0.11, 1.22, 0xbfc2bd)
      box(u + 0.34, 1.12, 0.57, 0.062, 0.34, 0.075, iron)
      for (let k = 0; k < 4; k++) box(u, 1.61 + 0.08 * k, 0.56, 0.65, 0.036, 0.053, iron)
    }
  }
  for (const [i, [x, z]] of stands.entries()) {
    const { box, local: p } = point(x, z)
    for (const u of [-1.71, 1.71]) {
      box(u, 0.1, 0, 0.94, 0.38, 2.06, base)
      box(u, 1.32, 0, 0.22, 2.24, 0.27, steel)
    }
    box(0, 2.44, 0, 5.61, 0.19, 0.63, iron)
    box(-1.7, 1.49, 0.46, 0.79, 1.25, 0.66, i % 3 ? 0x859792 : 0xb8b3a6)
    for (const u of [-1.74, 0, 1.74]) {
      if (i % 2) rod(p(u, 2.51, 0), p(u, 3.29, 0), 0.38, 0x697670)
      ribbed(p, u, i % 2 ? 3.28 : 2.52, 0, i % 2 ? 1.14 : 1.9, i % 2 ? 5 : 8)
      box(u, 4.42, 0, 0.186, 0.139, 0.518, steel)
    }
  }
  return pins
}
