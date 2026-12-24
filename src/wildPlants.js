import { mownLawn } from './gagarinaPlan.js'
import { streetLawn, trodden } from './pionerskayaPlan.js'
import { onLakePlots } from './zaozyornayaPlan.js'
import { onShkolnayaFloor, onShkolnayaPlots } from './shkolnayaPlan.js'
import { onAlmazFloor, onAlmazPlots } from './almazPlan.js'
import { onBackyard } from './backyardPlan.js'
import { onGardenFloor, onGardenStreets } from './gardenStreetsPlan.js'
import { onMiddleFloor, onMiddlePlots } from './tsentralnayaHomesPlan.js'
import { onLadozhskaya } from './ladozhskayaPlan.js'
import { streetLawn as youthLawn, trodden as youthTrodden } from './molodyozhnayaPlan.js'
import { trodden as jubileeTrodden } from './yubileynayaPlan.js'
import * as T from 'three'
import { atlasRows, plantAtlas, tile } from './plantAtlas.js'
import { heatherHeight } from './heath.js'
import { breezeGLSL, detailGLSL } from './treeDetail.js'
import { trackMargin } from './forestPlan.js'
import { switchClearing } from './rockShip.js'
import { centreMeadow } from './centrePlan.js'
import { nearSlab } from './beachStone.js'
import { gardenMargin } from './pondGardens.js'
import { cornerView } from './crossroads.js'

const { cos, sin, floor, PI } = Math
export const kinds = ['clover', 'grass', 'cream', 'mugwort', 'fern', 'brush', 'pine', 'heath', 'lichen', 'bracken', 'horsetail', 'lily', 'sorrel', 'fir']
// Those that still stand in winter.
const woodyKinds = new Set(['pine', 'brush', 'fir'])
const up = new T.Vector3(0, 1, 0)
const radial = (a, r, y) => new T.Vector3(cos(a) * r, y, sin(a) * r)

const flowering = new Set([tile.pink, tile.white, tile.cream, tile.heather])

// In metres relative to the plant's scale. Nothing turns to face the eye.
export function plantShape(kind) {
  const positions = [],
    surface = [],
    indices = [],
    blooms = []
  const root = new T.Vector3(0, -0.052, 0)
  function vertex(p, u, v, id) {
    positions.push(...p)
    surface.push(u, v, id)
  }
  // Sweep a strip along the axis, bending leaves down at the tip.
  function spray(a, b, width, id, roll = 0, arch = 0) {
    const axis = b.clone().sub(a).normalize()
    const across = axis.clone().cross(up)
    if (across.lengthSq() < 0.0001) across.set(1, 0, 0)
    across.normalize().applyAxisAngle(axis, roll)
    if (flowering.has(id)) blooms.push({ a, b, across, width, id })
    const segments = arch ? 3 : 1
    for (let i = 0; i <= segments; i++) {
      const t = i / segments
      const centre = a.clone().lerp(b, t)
      centre.y += arch * 4 * t * (1 - t)
      const n = positions.length / 3
      for (const s of [-1, 1]) vertex(centre.clone().addScaledVector(across, (s * width) / 2), (s + 1) / 2, t, id)
      if (i) indices.push(n - 2, n - 1, n, n, n - 1, n + 1)
    }
  }
  // Tapered stems share the same draw as the leaves.
  function stem(a, b, width, taper, id) {
    const axis = b.clone().sub(a).normalize()
    const across = new T.Vector3(1, 0, 0).applyQuaternion(new T.Quaternion().setFromUnitVectors(up, axis))
    const n = positions.length / 3
    const sides = width > 0.009 ? 6 : 3
    for (let i = 0; i < sides; i++) {
      const d = across.clone().applyAxisAngle(axis, (i * 2 * PI) / sides)
      vertex(a.clone().addScaledVector(d, width), d.x, 0, id)
      vertex(b.clone().addScaledVector(d, taper), d.x, 1, id)
      const j = n + i * 2,
        k = n + ((i + 1) % sides) * 2
      indices.push(j, j + 1, k, k, j + 1, k + 1)
    }
  }
  if (kind === 'clover') {
    // Cupped carpet visible from above and short, raised flowering stems.
    for (let i = 0; i < 4; i++) {
      const a = 2.4 * i
      spray(radial(a, -0.32, -0.06), radial(a, 0.69, -0.061), 0.93, tile.mat, 0.082 * cos(i), 0.15 + i * 0.024)
      const bloom = i === 1 ? tile.white : i === 2 ? tile.leaves : tile.pink
      spray(radial(a, 0.13, -0.06), radial(a, 0.39, 0.49 + 0.146 * cos(i * 4)), 0.65, bloom, 0.21 * i)
      spray(radial(a, 0.31, -0.09), radial(a, 0.53, 0.36 + 0.11 * sin(i)), 0.64, tile.grass, 0.28 * cos(i))
    }
  } else if (kind === 'mugwort') {
    const head = radial(1, 0.054, 0.87)
    stem(root, head, 0.008, 0.002, -2)
    for (let i = 0; i < 14; i++) {
      const a = i * 2.4,
        t = i / 14
      const p = root.clone().lerp(head, 0.12 + 0.83 * t)
      const r = (0.31 + 0.04 * sin(i)) * (1 - t * 0.78)
      spray(p, p.clone().add(radial(a, r, 0.23 * t + 0.012)), 0.99 * r, tile.divided, 0.47 * sin(i * 4), 0.055)
    }
    for (let i = 0; i < 4; i++)
      spray(root, radial(1.6 * i, 0.23, 0.58 + 0.15 * sin(i * 4)), 0.4, tile.herb, 0.81 * i)
    spray(head.clone().multiplyScalar(0.73), radial(1, 0.065, 1.05), 0.22, tile.herb, 0.87)
  } else if (kind === 'heath') {
    for (let i = 0; i < 9; i++) {
      const a = 2.4 * i, r = 0.12 + 0.1 * i
      spray(radial(a, r * 0.35, -0.12), radial(a, r * 1.15, 1.02 - 0.05 * i), 1.15, tile.heather, 0.5 * cos(3 * i))
    }
  } else if (kind === 'lichen') {
    for (let i = 0; i < 3; i++)
      spray(radial(2.1 * i, -0.82, -0.05), radial(2.1 * i + 0.3, 0.86, -0.04), 1.7 - 0.3 * i, tile.lichen, 0.3 * cos(2.4 * i), 0.18 + 0.13 * i)
  } else if (kind === 'fern') {
    for (let i = 0; i < 9; i++) {
      const t = i / 8
      spray(root, radial(i * 2.4, 0.28 + 0.61 * t, 1 - 0.74 * t), 0.37, tile.fern, 0.31 * cos(i), 0.11 + 0.27 * t)
    }
  } else if (kind === 'bracken') {
    // Each frond is held out flat on a bare stalk, broad at the base like a triangle.
    for (let i = 0; i < 2; i++) {
      const a = 2.6 * i, tall = .74 - .2 * i, knee = radial(a, .1, tall)
      stem(root, knee, .011, .007, -4)
      const at = t => radial(a, .1 + .86 * t, tall + .13 * sin(2.4 * t) - .2 * t * t)
      stem(knee, at(.9), .006, .002, -4)
      for (let j = 0; j < 6; j++) for (const way of [-1, 1]) {
        const t = .02 + .15 * j, p = at(t), long = .56 * (1 - t ** 1.25) + .05
        spray(p, p.clone().add(radial(a + way * (1.3 - .5 * t), long, -.09 * long / .5)), long * .52, tile.fern, .16 * way, .035)
      }
      spray(at(.86), at(1.12), .16, tile.fern, 0)
    }
  } else if (kind === 'horsetail') {
    for (let i = 0; i < 4; i++) {
      const a = 2.4 * i, p = radial(a, .08 + .13 * i, -.03), q = p.clone().add(radial(a, .06, 1.02 - .16 * i))
      for (const roll of [.4 * i, .4 * i + 1.57]) spray(p, q, .62, tile.horsetail, roll)
    }
  } else if (kind === 'lily') {
    for (let i = 0; i < 3; i++) {
      const a = 2.1 * i, p = radial(a, .36, -.04)
      for (const way of [-.8, .8]) spray(p, p.clone().add(radial(a + way, .42, .82 - .1 * i)), .52, tile.lily, .35 * way, .09)
      if (i < 2) spray(p, p.clone().add(radial(a + 1.6, .1, .84)), .56, tile.bells, .7 * i)
    }
  } else if (kind === 'sorrel') {
    // Small tufts, so that they follow the ground. The fraction marks the lighter green of its leaves.
    for (let i = 0; i < 4; i++) {
      const a = 2.4 * i
      spray(radial(a, -.52 + .1 * i, -.1), radial(a, .8 - .06 * i, -.02 + .16 * (i % 2)), 1.05, tile.mat + .25, .24 * cos(2 * i), .1 + .05 * i)
    }
  } else if (kind === 'fir') {
    const top = radial(1, .02, .94)
    stem(root, top, .019, .003, -1)
    for (let level = 0; level < 8; level++) {
      const t = level / 8, p = root.clone().lerp(top, .1 + .84 * t)
      for (let i = 0; i < 6 - (level > 5); i++) {
        const a = 1.047 * i + .52 * level + .3 * sin(3 * i + level), long = .4 * (1 - .82 * t) * (1 + .16 * sin(5 * i + 2 * level))
        spray(p, p.clone().add(radial(a, long, .05 + .1 * t - .16 * long)), .8 * long + .05, tile.fir, .3 * sin(4 * i + level), .02 + .05 * long)
      }
    }
    for (const roll of [0, 1.57]) spray(radial(1, .02, .84), radial(1, .02, 1.06), .1, tile.fir, roll)
  } else if (kind === 'pine') {
    const top = radial(0.57, 0.03, 0.96)
    stem(root, top, 0.016, 0.003, -1)
    for (let level = 0; level < 5; level++) {
      const p = root.clone().lerp(top, 0.24 + level * 0.157)
      for (let i = 0; i < 5; i++) {
        const a = level * 2.08 + i * 1.257 + 0.23 * sin(level + i)
        const length = (0.24 - 0.029 * level) * (1 + 0.25 * sin(a * 4))
        const q = p.clone().add(radial(a, length, 0.052 * sin(a * 7) + 0.017 * level))
        stem(p, q, 0.0052, 0.0018, -1)
        for (const side of [-1, 1]) {
          const fork = q.clone().lerp(p, 0.22)
          const end = q.clone().add(radial(a + side * 0.65, 0.085, 0.127 + 0.052 * sin(a)))
          spray(fork, end, 0.158, tile.needles, side * 0.81)
          spray(q, end, 0.065, tile.candle, -side * 0.73)
        }
      }
    }
    for (const roll of [0, 1.57])
      spray(top.clone().multiplyScalar(0.89), radial(0.57, 0.031, 1.1), 0.122, tile.candle, roll)
  } else if (kind === 'brush') {
    for (let i = 0; i < 6; i++) {
      const a = 2.4 * i,
        h = 0.71 + 0.16 * sin(5 * i)
      const elbow = radial(a, 0.13 + 0.06 * cos(i), 0.31)
      const end = radial(a + 0.35, 0.32 + 0.17 * sin(i * 4), h)
      stem(root, elbow, 0.015, 0.008, -3)
      stem(elbow, end, 0.009, 0.002, -3)
      for (let j = 0; j < 6; j++) {
        const angle = a + j * 2.4
        const p = elbow.clone().lerp(end, 0.188 * j)
        const tip = p.clone().add(radial(angle, 0.19, 0.19 + 0.083 * cos(j + i)))
        spray(p, tip, 0.285, tile.birch, 0.84 * sin(7 * i + j))
      }
    }
  } else {
    for (let i = 0; i < 4; i++) {
      const a = i * 2.4
      spray(
        root,
        radial(a, 0.23 + 0.3 * sin(i), 0.81 + 0.21 * cos(i * 5)),
        0.74,
        kind === 'cream' && i % 2 ? tile.cream : tile.grass,
        i * 1.1,
      )
    }
  }
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('surface', new T.Float32BufferAttribute(surface, 3))
  geo.setIndex(indices)
  geo.userData.blooms = blooms
  return geo
}

// Reuse the surveyed grass clearances and ground heights, including raised
// lawns. Do not consume the town's random sequence or plant on flower cards.
export function plantPatches(plants, roads, walks, wet) {
  const patches = new Map()
  // A bit for each square of 54 cm on the map, set when a plant stands there. A Set of so many lies all over the memory, and each look at it has to wait.
  const across = 10400, occupied = new Uint32Array(across * across / 32),
    wood = new Set()
  const rows = []
  for (const points of [plants.grass, plants.meadow]) {
    for (let i = 0; i < points.length; i += 4) {
      const x = points[i],
        z = points[i + 2],
        h = points[i + 3]
      if (h < 0.09 || h > 1.16) continue
      const seed = x * 17.391 + z * 53.719
      const roll = seed - floor(seed)
      if (roll > (points === plants.grass ? 0.44 : 0.33)) continue
      const cell = (floor(x * 1.85) + across / 2) * across + floor(z * 1.85) + across / 2
      if (occupied[cell >> 5] >> cell & 1) continue
      const t = seed * 7.37 - floor(seed * 7.37)
      const wave = h < 0.26 || t >= 0.7 ? 0 : sin(x * 0.61 + z * 0.32) + cos(z * 0.87 - x * 0.36)
      const u = seed * 31.17 - floor(seed * 31.17)
      const margin = trackMargin(x, z)
      const stand = floor(x / 3) * 2048 + floor(z / 3)
      const wild = t < 0.18 && h > 0.42 && margin > 1 && !wood.has(stand) &&
        !centreMeadow(x, z) && !mownLawn(x, z) && !streetLawn(x, z) && !youthLawn(x, z) && !onLakePlots(x, z) && !onShkolnayaPlots(x, z) && !onAlmazPlots(x, z) && !onGardenStreets(x, z) && !onMiddlePlots(x, z) && !onLadozhskaya(x, z) && !nearSlab(x, z, 3.4) && Math.hypot(x + 839.8, z + 1512.95) > 6 && !gardenMargin(x, z) && !cornerView(x, z) && !roads.blocked(x, z, null, 1.15)
      let kind, size
      if (wild) {
        kind = u < 0.42 ? 'pine' : 'brush'
        size = (kind === 'pine' ? 1.84 : 1.15) * (0.73 + roll * 2.5)
      } else if (h < 0.26 || (wave > 0.46 && t < 0.7)) {
        kind = 'clover'
        size = 0.37 + 0.21 * u
      } else if (wave < -0.83 && t < 0.6) {
        kind = 'fern'
        size = 0.33 + 0.32 * u
      } else if (h > 0.38 && t > 0.64) {
        kind = 'mugwort'
        size = 0.64 + 0.59 * u
      } else {
        kind = h > 0.27 && t > 0.56 ? 'cream' : 'grass'
        size = Math.min(0.87, h * 1.28 + 0.2 * u)
      }
      const spread = size * (kind === 'fern' ? 0.78 : 0.48)
      if (
        (size > 0.56 && switchClearing(x, z)) ||
        margin < spread ||
        roads.blocked(x, z, null, spread) ||
        wet(x, z, 0.11) || trodden(x, z) || youthTrodden(x, z) || jubileeTrodden(x, z) || onShkolnayaFloor(x, z, spread) || onAlmazFloor(x, z, spread) || onBackyard(x, z, spread * .6) || onGardenFloor(x, z, spread) || onMiddleFloor(x, z, spread)
      )
        continue
      occupied[cell >> 5] |= 1 << cell
      if (kind === 'pine' || kind === 'brush') wood.add(stand)
      rows.push(x, points[i + 1] + (points === plants.grass ? 0.042 : 0.006), z, size, kinds.indexOf(kind))
    }
  }
  const low = plants.heath ?? []
  for (let i = 0; i < low.length; i += 5) {
    const x = low[i], z = low[i + 2], size = low[i + 3]
    if (trackMargin(x, z) < size || roads.blocked(x, z, null, size * 0.6) || wet(x, z, 0.11)) continue
    rows.push(x, low[i + 1], z, size, kinds.indexOf(low[i + 4] ? 'lichen' : 'heath'))
  }
  walks.trim(rows, 5)
  // Neighbours in the list mostly share a patch. All patches together fill a single array.
  let last, patch
  for (let i = 0; i < rows.length; i += 5) {
    const key = floor(rows[i] / 16) * 1000 + floor(rows[i + 2] / 16)
    if (key !== last) {
      patch = patches.get(last = key)
      if (!patch) patches.set(key, patch = [])
    }
    patch.push(i)
  }
  const all = new Float32Array(rows.length)
  let filled = 0
  for (const [key, starts] of patches) {
    const from = filled
    for (const i of starts) for (let k = 0; k < 5; k++) all[filled++] = rows[i + k]
    patches.set(key, all.subarray(from, filled))
  }
  return patches
}

// The same plants, kept small where they would hide something on the ground.
export function partPlants(patches, x, z, r) {
  const reach = r + 1, a = floor((x - reach) / 16), b = floor((x + reach) / 16), c = floor((z - reach) / 16), d = floor((z + reach) / 16)
  for (let i = a; i <= b; i++) for (let j = c; j <= d; j++) {
    const rows = patches.get(i * 1000 + j) ?? []
    for (let k = 0; k < rows.length; k += 5) if (Math.hypot(rows[k] - x, rows[k + 2] - z) < r + .5 * rows[k + 3]) rows[k + 3] = Math.min(rows[k + 3], .13)
  }
}
export function wildPlants(scene, patches, season, overcast, breeze, small, atlas = plantAtlas()) {
  const eye = new T.Vector3()
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      season,
      overcast,
      breeze,
      atlas: { value: atlas },
      treeEye: { value: eye },
      detailRadius: { value: small ? 18 : 27 },
    },
    vertexShader: `
      attribute vec4 root;
      attribute vec3 surface;
      uniform vec3 season;
      varying vec3 st, toEye;
      varying float fade, tone, light;
      ${breezeGLSL}
      ${detailGLSL}
      void main(){
        float d=distance(treeEye,root.xyz);
        bool woody=root.w<0.;
        float range=detailRadius*(woody?1.6:1.);
        fade=1.-smoothstep(.62*range,range,d);
        if(fade<=0.){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec2 seed=fract(root.xz*vec2(17.543,19.73)+root.zx*vec2(.75,.23));
        float a=seed.x*6.283;
        mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
        vec3 p=position*abs(root.w);
        p.xz=turn*p.xz*(.86+.38*seed.y);
        float bend=position.y*position.y*abs(root.w)*(woody?.032:.108);
        p.xz+=vec2(1.,.42)*gust(root.xz)*bend;
        p+=root.xyz;
        toEye=treeEye-p;
        st=surface;
        if(st.z==${tile.birch}.){
          st.z=mix(${tile.birch}.,${tile.willow}.,step(.52,seed.y));
          if(season.z>.5 || (season.y>.5 && seed.x<.3)) st.z+=4.;
        } else if(st.z==${tile.pink}. || st.z==${tile.white}.){
          if(season.y>.5)st.z=${tile.spent}.;
          else if(season.x>.5 || seed.y<.37)st.z=${tile.leaves}.;
          else if(seed.y<.54)st.z=${tile.white}.;
        } else if(st.z==${tile.cream}. && season.y>.5) st.z=${tile.grass}.;
        else if(st.z==${tile.bells}.) {
          // It flowers around the end of spring and has berries in autumn.
          if(season.y>.5)st.z=${tile.fruit}.;
          else if(season.x<.5 && seed.y>.3)st.z=${tile.lily}.;
        }
        else if(st.z==${tile.heather}. && root.w<${heatherHeight}) st.z=${tile.lingon}.;
        tone=seed.y;
        light=(.68+.51*seed.x)*(.41+.69*smoothstep(-.06,.85,position.y));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      uniform sampler2D atlas;
      uniform vec3 season;
      uniform float overcast;
      varying vec3 st, toEye;
      varying float fade, tone, light;
      ${detailGLSL}
      void main(){
        float cover=fade;
        if(gl_FragCoord.w>1.) cover*=smoothstep(.15,.74,length(toEye));
        if(cover<1. && treeDither(gl_FragCoord.xy)>=cover) discard;
        vec3 c;
        if(st.z<0.){
          c=st.z< -3.5?mix(vec3(.13,.19,.055),vec3(.3,.17,.06),season.y):st.z< -2.5?vec3(.135,.106,.079):st.z< -1.5?vec3(.162,.048,.045):vec3(.119,.057,.032);
          float fleck=sin(37.*st.x+sin(212.*st.y))*sin(21.*st.x+57.*st.y);
          c*=.82+.28*st.x+.13*st.y+.18*fleck;
        } else {
          float id=floor(st.z+.5);
          vec2 cell=vec2(mod(id,4.),${atlasRows - 1}.-floor(id/4.));
          vec4 t=texture2D(atlas,(cell+st.xy)*vec2(.25,${1 / atlasRows}));
          if(t.a<.32)discard;
          vec3 rgb=min(vec3(1.),t.rgb/max(t.a,.47));
          c=rgb*rgb*(.62+.49*st.y);
          if(id==${tile.mat}.) c*=st.z>${tile.mat}.1?vec3(1.12,1.02,.5):vec3(1.18,1.32,1.34);
          if(id==${tile.needles}.||id==${tile.candle}.||id==${tile.fir}.) {
            c*=vec3(.77,.85,.84);
            // On a young fir the snow lies on every branch.
            c=mix(c,vec3(.67,.73,.79),season.z*(id==${tile.fir}.?.85*smoothstep(.2,.42,rgb.g+.25*st.y-.1):smoothstep(.33,.79,rgb.g)*(.23+.68*st.y)));
          } else if(id>${tile.lichen}.5) {
            // Lily leaves go yellow first, horsetail turns pale straw. The berries stay red.
            c*=mix(vec3(.82,.9,.74),vec3(.98,1.16,.78),season.x);
            if(id<${tile.bells}.)c=mix(c,vec3(1.35+.5*tone,1.02,.24)*c.g,season.y*.9);
          } else if(id>${tile.spent}.5) {
            // Heather flowers in late summer and turns rusty. The other two stay as they are.
            // Buds, open bells and spent ones stand side by side, so few plants are all mauve.
            if(id==${tile.heather}.){
              float bell=smoothstep(.02,.1,rgb.r-rgb.g);
              float open=smoothstep(.3,1.,tone)*(.35+.65*smoothstep(.45,.95,st.y));
              vec3 dull=mix(vec3(.115,.125,.052),vec3(.25,.145,.085),max(.35-.2*season.x,season.y))*(.5+1.2*rgb.g);
              c=mix(c*.8,mix(dull,c*vec3(.62,.6,.66),open*(1.-max(season.x,season.y))),bell);
            }
            c*=mix(vec3(1.),vec3(1.12,.83,.72),season.y*.6*step(id,${tile.lingon}.5));
            if(id==${tile.lingon}.) c*=vec3(.78,.7,.6);
            if(id==${tile.lichen}.) c*=vec3(1.04,1.03,.9)*(.95+.4*tone);
          } else if(id!=${tile.bareBirch}. && id!=${tile.bareWillow}.) {
            c*=mix(vec3(.94,1.,.88),vec3(1.04,1.2,.82),season.x);
            vec3 straw=vec3(1.04+.84*tone,.57+.31*tone,.23)*c.g;
            c=mix(c,straw,season.y*.93);
          }
        }
        gl_FragColor=vec4(c*light*mix(vec3(1.),vec3(.63,.74,.81),overcast),1.);
        #include <colorspace_fragment>
      }`,
  })
  const groups = kinds.map((kind) => {
    const mesh = new T.Mesh(plantShape(kind), material)
    mesh.name = kind
    mesh.frustumCulled = false
    mesh.visible = false
    scene.add(mesh)
    const woody = woodyKinds.has(kind)
    const range = material.uniforms.detailRadius.value * (woody ? 1.6 : 1)
    return { mesh, woody, range, roots: [] }
  })

  // Stamp into the terrain's contact map, so even on a bank each shadow
  // follows the surface. Winter batches contain just wood and needles.
  function stampPlants(stamp) {
    for (const { roots, woody } of groups) {
      for (let i = 0; i < roots.length; i += 4) {
        const size = Math.abs(roots[i + 3])
        stamp(roots[i], roots[i + 2], 0.18 + size * (woody ? 0.29 : 0.52), woody ? 0.92 : 0.56)
      }
    }
  }

  // Stream one batch per plant, only when crossing a cell boundary. Keep
  // enough extra roots for the whole camera cell, including its corners.
  const tiles = Math.ceil(Math.max(...groups.map((g) => g.range)) / 16)
  const centre = new T.Vector3(Infinity, Infinity, Infinity)
  const lastSeason = new T.Vector3(-1, -1, -1)
  return (camera) => {
    eye.copy(camera.position)
    const x = floor(eye.x / 16),
      y = floor(eye.y / 16),
      z = floor(eye.z / 16)
    if (x === centre.x && y === centre.y && z === centre.z && lastSeason.equals(season.value)) return
    centre.set(x, y, z)
    lastSeason.copy(season.value)
    const winter = season.value.z
    for (const g of groups) g.roots.length = 0
    for (let a = x - tiles; a <= x + tiles; a++) {
      for (let b = z - tiles; b <= z + tiles; b++) {
        const rows = patches.get(a * 1000 + b)
        if (!rows) continue
        for (let i = 0; i < rows.length; i += 5) {
          const group = groups[rows[i + 4]]
          if (winter && !group.woody) continue
          const u = rows[i],
            v = rows[i + 1],
            w = rows[i + 2]
          const dx = Math.max(0, Math.abs(u - x * 16 - 8) - 8)
          const dy = Math.max(0, Math.abs(v - y * 16 - 8) - 8)
          const dz = Math.max(0, Math.abs(w - z * 16 - 8) - 8)
          if (dx * dx + dy * dy + dz * dz > group.range ** 2) continue
          group.roots.push(u, v, w, group.woody ? -rows[i + 3] : rows[i + 3])
        }
      }
    }
    for (const { mesh, roots } of groups) {
      mesh.visible = roots.length > 0
      if (!mesh.visible) continue
      const geo = mesh.geometry
      let buffer = geo.getAttribute('root')
      if (!buffer || buffer.array.length < roots.length) {
        if (buffer) geo.dispose()
        buffer = new T.InstancedBufferAttribute(new Float32Array(Math.max(128, roots.length * 2)), 4)
        buffer.setUsage(T.DynamicDrawUsage)
        geo.setAttribute('root', buffer)
      }
      geo.instanceCount = roots.length / 4
      buffer.array.set(roots)
      buffer.needsUpdate = true
    }
    return stampPlants
  }
}
