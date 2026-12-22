import { Color } from 'three'
import { club, clubPoint, planCoordinates, island, islandEdge, bustCentre, pots } from './plazas.js'
import { flowerBed } from './gagarinaPlan.js'
import { paving } from './paving.js'
import { noise } from './stoneSurface.js'

// All five panels share one set of metre coordinates across the joints.
// The base shadow is measured in that frame too and works in overcast light.
export function islandPaving({ Batch, scene, H, season, assets }) {
  const pad = new Batch()
  const { back, front, left, right, drift, path, crossStart, crossEnd, spur } = island
  const [u, w] = bustCentre
  function band(a, b, near, far, da = 0, db = da) {
    const corners = [
      [a, near],
      [a + da, far],
      [b + db, far],
      [b, near],
    ]
    paving(
      pad,
      corners.map(([i, j]) => [...clubPoint(i, j), i - u, j - w]),
      0.103,
      new Color(0xbdb1a7),
      H,
    )
  }
  band(-0.75, 17.95, 18.45, back)
  band(left - path, left, back, front, -drift)
  band(right, right + path, back, front, -drift)
  band(
    islandEdge(left, crossStart),
    islandEdge(right, crossStart),
    crossStart,
    crossEnd,
    islandEdge(0, crossEnd) - islandEdge(0, crossStart),
  )
  band(u - spur, u + spur, crossEnd, front)
  const mesh = pad.finish(scene, assets.concrete_wall_004)
  mesh.material.onBeforeCompile = (s) => {
    s.uniforms.season = season
    s.fragmentShader =
      noise +
      '\nuniform vec3 season;\n' +
      s.fragmentShader.replace('#include <map_fragment>', '').replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 p=vMapUv;
      float approach=step(-6.12,p.y);
      vec2 tile=p*mix(vec2(.51),vec2(2.,2.),approach);
      tile.x+=step(0.,p.y-1.55)*.5*mod(floor(tile.y),2.);
      vec2 cell=floor(tile);
      vec2 gap=.5-abs(fract(tile)-.5);
      float wear=texture2D(map,p*.32).g;
      float grit=texture2D(map,p*.96).g;
      float stain=fbm(p*.92);
      float edge=min(gap.x,gap.y);
      float px=max(.001,fwidth(edge));
      float line=1.-smoothstep(.008-px,.012+px,edge+.021*(grit-.41));
      vec3 tint=mix(vec3(.94,.91,.87),vec3(1.,1.,1.06),stain);
      vec3 base=diffuseColor.rgb*tint*(.39+.78*wear+.41*grit);
      base*=.89+.12*hash(cell)+.16*stain;
      base*=1.-.56*line;
      vec2 d=abs(p)-vec2(.97,.91);
      float shade=1.-smoothstep(0.,.33,length(max(d,vec2(0.))));
      ${pots
        .map(
          ([a, b]) =>
            'shade+=1.-smoothstep(.31,.71,distance(p,vec2(' +
            (a - u).toFixed(3) +
            ',' +
            (b - w).toFixed(3) +
            ')));',
        )
        .join('\n')}
      base=mix(base,vec3(.81,.85,.91)*(.7+.51*grit)*(.95-.21*line),season.z);
      diffuseColor.rgb=base*(1.-.52*min(1.,shade));
      `,
      )
  }
}

// Low annuals in the concrete bowls and along the two outer borders.
// Combine leaves and blooms into one draw call, hidden under winter snow.
export function squareGarden({ Batch, scene, season, solid, H, plants }, local) {
  const growth = new Batch()
  let seed = 8632
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  const leaf = [0x497228, 0x749043, 0x426527, 0x537f2c, 0x87a047]
  function flower(u, w, y, scale, gold) {
    const h = scale * (0.113 + 0.105 * rand()),
      r = scale * (0.023 + 0.023 * rand())
    const at = (a, t, b) => local(u + a, y + t, w + b)
    const dx = (rand() - 0.5) * 0.084,
      dz = (rand() - 0.5) * 0.084
    const top = at(dx, h, dz),
      root = at(0, -0.011, 0)
    const tint = gold ? (rand() < 0.55 ? 0xffbc25 : 0xf29813) : rand() < 0.5 ? 0xe5561c : 0xba3321
    for (let k = 0; k < 5; k++) {
      const a = k * 1.256637 + seed * 0.00005,
        c = Math.cos(a),
        s = Math.sin(a)
      const t = 0.083 * scale * (0.71 + rand() * 0.58)
      const m = at(dx * 0.5 + t * c, h * 0.58, dz * 0.5 + t * s)
      const b = at(dx * 0.4 - 0.032 * s, h * 0.48, dz * 0.4 + 0.032 * c)
      growth.face([root, b, m, top], leaf[Math.floor(rand() * leaf.length)])
      const point = (a, d, l) => at(dx + r * d * Math.cos(a), h + r * l, dz + r * d * Math.sin(a))
      const petal = point(a, 1, 0.16),
        next = point(a + 1.256637, 1, 0.16)
      growth.face([point(a, 0, -0.59), petal, point(a + 0.62, 0.47, 0.72), next], tint)
    }
  }
  function pot(u, w, y, r) {
    const centre = local(u, y, w)
    for (let i = 0; i < 31; i++) {
      const a = i * 2.4,
        b = 0.66 * r * Math.sqrt(i / 31)
      flower(u + b * Math.cos(a), w + b * Math.sin(a), centre.y, 0.86 + rand() * 0.23, i < 12)
    }
  }
  for (const [a, b, w] of [
    [-6.2, -1.32, 19.57],
    [18.56, 24.18, 19.61],
    [3.83, 12.96, 25.12],
  ]) {
    for (let u = a; u < b; u += 0.27) {
      const v = Math.min(u + 0.27, b)
      const bed = (i, j) => local(i, H(...clubPoint(i, j)) + 0.04, j)
      solid.face([bed(u, w - 0.39), bed(u, w + 0.39), bed(v, w + 0.39), bed(v, w - 0.39)], 0x56412e)
      for (let i = 0; i < 6; i++) {
        const x = u + rand() * (v - u),
          z = w - 0.325 + rand() * 0.65
        flower(x, z, bed(x, z).y, 1.2 + rand() * 0.45, (u - a) % 2.58 < 1.43)
      }
    }
  }
  // The round bed beside Gagarina: marigolds, with taller red heads in the middle.
  {
    const [u, w] = planCoordinates(club, ...flowerBed), r = flowerBed[2] - 0.12
    const soil = (a, b) => local(a, H(...clubPoint(a, b)) + 0.05, b)
    for (let i = 0; i < 14; i++) {
      const [a, b] = [i, i + 1].map((k) => soil(u + r * Math.cos((k * Math.PI) / 7), w + r * Math.sin((k * Math.PI) / 7)))
      solid.face([soil(u, w), b, a], 0x4d3d2c, null, [0, 1, 2])
    }
    for (let i = 0; i < 130; i++) {
      const d = Math.sqrt((i + 0.5) / 130), a = u + (r - 0.16) * d * Math.cos(i * 2.4), b = w + (r - 0.16) * d * Math.sin(i * 2.4)
      flower(a, b, soil(a, b).y, 3 - 1.1 * d + rand() * 0.6, i % 5 > 1)
    }
  }
  // Little clumps on the outer lawns leave the paths and island unobstructed.
  for (let i = 0; i < 460; i++) {
    const u = i % 2 ? -1.44 - rand() * 7.9 : 18.77 + rand() * 6.89,
      w = 20.32 + rand() * 19.72
    const [x, z] = clubPoint(u, w)
    plants.grass.push(x, H(x, z) - 0.028, z, 0.116 + 0.127 * rand())
  }
  // Dandelions collect in uneven patches in the short lawn.
  for (let i = 0; i < 1800; i++) {
    const u = i % 2 ? -1.5 - rand() * 15 : 18.73 + rand() * 15,
      w = 21.4 + rand() * 18.61
    const t = Math.sin(u * 0.95) + Math.cos(w * 1.43) + 0.65 * Math.sin(u + w)
    if (t < -0.28 || (u > 20 && w < 26)) continue
    const y = H(...clubPoint(u, w)) + 0.066 + rand() * 0.047
    const at = (a, b, h) => local(u + a, y + h, w + b)
    const r = 0.033 + rand() * 0.022
    // Round heads that lean a little, each its own way, on stalks thinner than a pencil.
    const lean = 0.42 * Math.sin(i * 2.7), tip = 0.42 * Math.cos(i * 4.1)
    const rim = (k) => {
      const a = 0.84 * r * Math.cos((k * Math.PI) / 3), b = 0.84 * r * Math.sin((k * Math.PI) / 3)
      return at(a, b, a * lean + b * tip)
    }
    growth.face([0, 1, 2, 3, 4, 5].map(rim), i % 4 ? 0xffcc35 : 0xf5b81f, null, [0, 2, 1, 0, 3, 2, 0, 4, 3, 0, 5, 4])
    growth.face([at(-0.004, 0, -0.002), at(0, 0, -0.112), at(0.004, 0, -0.002)], 0x66802c, null, [0, 1, 2])
  }
  function finish() {
    const { material } = growth.finish(scene)
    material.userData.unpainted = true
    material.onBeforeCompile = (s) => {
      s.uniforms.season = season
      s.fragmentShader =
        'uniform vec3 season;\n' +
        s.fragmentShader.replace(
          '#include <color_fragment>',
          `
        #include <color_fragment>
        if(season.z>.5)discard;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.82,.51,.35),season.y);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.12,.24,.036),season.x*.72);
      `,
        )
    }
  }
  return { pot, finish }
}
