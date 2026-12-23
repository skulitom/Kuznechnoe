import * as T from 'three'
import { minerals, weathering, bumped } from './granite.js'
import { preparedDetail } from './cellMeshes.js'
import { barkFinish } from './undergrowth.js'

// Bedrock on a fine grid turned to face its joints, so that a step falls along a row of
// corners. Only the squares near or above the ground are kept. `top(x, z, ground)` is
// the height of the rock and `moss(x, z)` adds growth beyond that in the hollows.
export function outcropSurface({ box, angle = 0, step = 0.125, top, moss = () => 0 }, H) {
  const [west, north, east, south] = box, c = Math.cos(angle), s = Math.sin(angle)
  const x0 = (west + east) / 2, z0 = (north + south) / 2
  const wide = (Math.abs(c) * (east - west) + Math.abs(s) * (south - north)) / 2
  const deep = (Math.abs(s) * (east - west) + Math.abs(c) * (south - north)) / 2
  const cols = Math.ceil((2 * wide) / step / 4) * 4 + 1, rows = Math.ceil((2 * deep) / step / 4) * 4 + 1
  const place = (i, j) => {
    const u = i * step - wide, v = j * step - deep
    return [x0 + c * u - s * v, z0 + s * u + c * v]
  }
  const height = new Float32Array(cols * rows).fill(-1e3), relief = new Float32Array(cols * rows).fill(-1)
  const sample = (i, j) => {
    const [x, z] = place(i, j), k = j * cols + i
    if (x < west || x > east || z < north || z > south) return -1e3
    const ground = H(x, z), y = top(x, z, ground)
    relief[k] = y - ground
    height[k] = Math.max(y, ground - 0.3)
    return relief[k]
  }
  // Try every fourth point first, then fill in only where rock is close to the surface.
  const wideCols = (cols - 1) / 4 + 1, wideRows = (rows - 1) / 4 + 1, near = new Uint8Array(wideCols * wideRows)
  for (let j = 0; j < wideRows; j++)
    for (let i = 0; i < wideCols; i++)
      if (sample(i * 4, j * 4) > -0.8)
        for (let b = Math.max(0, j - 1); b <= Math.min(wideRows - 1, j + 1); b++)
          for (let a = Math.max(0, i - 1); a <= Math.min(wideCols - 1, i + 1); a++) near[b * wideCols + a] = 1
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++)
      if ((i % 4 || j % 4) && near[Math.round(j / 4) * wideCols + Math.round(i / 4)]) sample(i, j)
  const shown = (k, n) => {
    for (const a of [k, k + n, k + n * cols, k + n * cols + n]) if (height[a] < -500) return false
    for (let b = 0; b <= n; b++) for (let a = 0; a <= n; a++) if (relief[k + a + b * cols] > -0.12) return true
    return false
  }
  const lookup = new Int32Array(height.length).fill(-1), corners = []
  const vertex = (k) => (lookup[k] < 0 ? ((lookup[k] = corners.length), corners.push(k), lookup[k]) : lookup[k])
  const faces = (n) => {
    const index = []
    for (let j = 0; j + n < rows; j += n)
      for (let i = 0; i + n < cols; i += n) {
        const k = j * cols + i
        if (!shown(k, n)) continue
        const a = vertex(k), b = vertex(k + n), d = vertex(k + n * cols), e = vertex(k + n * cols + n)
        index.push(a, d, b, b, d, e)
      }
    return index
  }
  const full = faces(1), sparse = faces(4)
  const positions = new Float32Array(corners.length * 3), lay = new Float32Array(corners.length * 3)
  const reach = Math.max(1, Math.round(0.3 / step))
  // Compare each corner with the surface around it to find the cracks and the foot of each step.
  const away = [reach, 0, -reach, 0, 0, reach, 0, -reach]
  for (let n = 0; n < corners.length; n++) {
    const k = corners[n], i = k % cols, j = (k - i) / cols, u = i * step - wide, v = j * step - deep
    const x = x0 + c * u - s * v, z = z0 + s * u + c * v, y = height[k]
    positions[n * 3] = x
    positions[n * 3 + 1] = y
    positions[n * 3 + 2] = z
    let sum = 0, count = 0
    for (let q = 0; q < 8; q += 2) {
      const a = i + away[q], b = j + away[q + 1]
      if (a < 0 || a >= cols || b < 0 || b >= rows) continue
      const other = height[b * cols + a]
      if (other > -500) (sum += other), count++
    }
    lay[n * 3] = relief[k]
    lay[n * 3 + 1] = count ? sum / count - y : 0
    lay[n * 3 + 2] = moss(x, z)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(positions, 3))
  geo.setAttribute('lay', new T.BufferAttribute(lay, 3))
  const Index = corners.length > 65535 ? T.Uint32BufferAttribute : T.Uint16BufferAttribute
  geo.setIndex(new Index(full, 1))
  geo.computeVertexNormals()
  // The walking height uses the same corners as the triangles.
  function level(x, z, base) {
    if (x < west || x > east || z < north || z > south) return base
    const dx = x - x0, dz = z - z0
    const a = (dx * c + dz * s + wide) / step, b = (dz * c - dx * s + deep) / step
    const i = Math.floor(a), j = Math.floor(b)
    if (i < 0 || j < 0 || i >= cols - 1 || j >= rows - 1) return base
    const k = j * cols + i, u = a - i, v = b - j
    if (!shown(k, 1)) return base
    const y = u + v <= 1
      ? height[k] * (1 - u - v) + height[k + 1] * u + height[k + cols] * v
      : height[k + cols + 1] * (u + v - 1) + height[k + 1] * (1 - v) + height[k + cols] * (1 - u)
    return Math.max(base, y)
  }
  return { geo, level, sparse: new Index(sparse, 1) }
}

let material
function outcropMaterial(season, assets) {
  if (material) return material
  material = new T.MeshLambertMaterial()
  material.onBeforeCompile = (s) => {
    minerals(s, assets)
    s.uniforms.season = season
    const common = 'varying vec3 rockLay;\n'
    s.vertexShader = common + 'attribute vec3 lay;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      rockP=position; rockN=normal; rockLay=lay;`,
    )
    s.fragmentShader = common + 'uniform vec3 season;\n' + s.fragmentShader
      .replace('#include <color_fragment>', `
      vec3 n=normalize(rockN);
      float dist=vViewPosition.z;
      vec3 stone=granite(rockP,n,.18,0.,dist);
      vec3 w=n*n; w*=w; w/=max(.001,w.x+w.y+w.z);
      float wander=planeMix(fragments,rockP*.7,w).g;
      float cloud=planeMix(crust,rockP*.13,w).g, fine=planeMix(fragments,rockP*2.1,w).g;
      float hollow=smoothstep(.012,.09,rockLay.y+.05*(wander-.3));
      float low=1.-smoothstep(.03,.34,rockLay.x+.4*(wander-.3));
      stone=weathered(stone,.22,rockP,n,.2,rockP.x*.7-rockP.z*.7,hollow,low,vec3(season.xy,0.),dist);
      // The photos of Lovers' Rock show long straight joints, drawn here along the seams
      // of loversRockPlan.js.
      float grey=1.-smoothstep(95.,120.,distance(rockP.xz,vec2(733.,485.)));
      if(grey>0.){
        stone*=1.+.22*grey;
        float p=.7712*rockP.x-.6365*rockP.z, q=.7712*rockP.z+.6365*rockP.x;
        float a=p+.048*sin(q*.9)+.021*sin(q*2.7+1.), b=.94*q+.34*p+.12*sin(p*.8);
        vec2 seam=abs(vec2(fract(a/2.7+.5)-.5,fract(b/6.4+.17*sin(floor(b/6.4+.5)*2.3))-.5)*vec2(2.7,6.4));
        vec2 wide=max(vec2(.02),fwidth(vec2(p,q))*.8);
        vec2 line=(1.-smoothstep(wide*.4,wide*1.6+.03*fine,seam))*min(vec2(1.),.034/wide);
        stone*=1.-grey*.62*max(line.x,.8*line.y*step(.2,fract(sin(floor(a/2.7)*7.3)*91.)));
      }
      // The ice left the tops bare and pale. Sheltered sides carry thick cushions,
      // dry and mustard-coloured in the sun, with needles caught at their edges.
      stone*=1.+.22*smoothstep(.7,.97,n.y);
      float bloom=smoothstep(.34,.5,cloud+.5*(fine-.28));
      stone=mix(stone,vec3(.45,.432,.405)*(.5+1.45*fine),.42*bloom*(1.-season.z));
      // Dark, damp cracks.
      stone*=1.-.45*smoothstep(.02,.1,rockLay.y)*(1.-.5*season.z);
      float growth=rockLay.z+.75*hollow+.55*low+1.5*(cloud-.36)+.7*(wander-.28)+.35*(1.-smoothstep(.5,.9,n.y));
      float moss=smoothstep(.42,.74,growth);
      vec3 cushion=mix(vec3(.062,.074,.022),vec3(.235,.196,.062),smoothstep(.2,.5,cloud+.55*(fine-.28)));
      cushion=mix(cushion,vec3(.079,.112,.026),season.y*.55+.2*hollow)*(.4+1.35*fine+.9*wander);
      float litter=smoothstep(.42,.6,wander+.4*(cloud-.34))*smoothstep(.3,.6,growth);
      cushion=mix(cushion,vec3(.19,.116,.068)*(.5+1.7*fine),litter*.55);
      stone=mix(stone,cushion,moss);
      stone*=.76+.24*smoothstep(-.02,.2,rockLay.x+.2*(wander-.3));
      // Snow blankets the moss too. On steep faces it collects on
      // broken edges and in pockets, with wet seams visible underneath.
      if(season.z>0.){
        float drift=smoothstep(.48,.66,n.y+.21*hollow+.14*low+1.6*(wander-.27)+1.18*(cloud-.32)+.61*(fine-.28));
        vec3 snow=vec3(.71,.79,.91)*(.81+.19*cloud+.12*wander+.09*n.y);
        vec3 damp=stone*vec3(.24,.29,.36);
        // Moss on a steep side holds frost. Without it these sides went black.
        damp=mix(damp,stone*.55+vec3(.115,.128,.14)*(.35+1.5*fine),max(moss,grey)*(1.-smoothstep(.45,.8,n.y)));
        stone=mix(stone,mix(damp,snow,drift),season.z);
      }
      diffuseColor.rgb=stone;
    `)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${bumped('n')}`)
      .replace('void main() {', weathering + 'void main() {')
  }
  material.customProgramCacheKey = () => 'outcrop'
  return material
}

export function outcrop(scene, site, H, season, assets) {
  const { geo, level, sparse } = outcropSurface(site, H)
  const mesh = new T.Mesh(geo, outcropMaterial(season, assets))
  mesh.castShadow = mesh.receiveShadow = true
  preparedDetail(mesh, 0.4, sparse)
  scene.add(mesh)
  return level
}

// Pine roots feel their way over the rock and dive into cracks and soil.
// Each tree is [x, z, trunk radius]. One mesh holds all of them.
export function rockRoots(scene, trees, ground, assets) {
  const positions = [], uvs = [], colours = [], index = [], sides = 5
  const bark = new T.Color()
  let seed = 60493
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (const [x, z, r] of trees) {
    const count = 5 + Math.floor(rand() * 3), start = rand() * 6.28
    for (let n = 0; n < count; n++) {
      let turn = start + (n / count) * 6.28 + (rand() - 0.5) * 0.7
      const length = (0.9 + 2.3 * rand()) * (0.6 + 2.4 * r), pieces = 9
      let u = x + Math.cos(turn) * r * 0.7, v = z + Math.sin(turn) * r * 0.7
      const base = positions.length / 3
      for (let i = 0; i <= pieces; i++) {
        const t = i / pieces, thick = r * (0.44 * (1 - t) ** 1.3 + 0.035)
        const y = ground(u, v) + thick * (0.55 - 1.7 * t ** 4) + (i ? 0 : r * 0.7)
        const px = -Math.sin(turn), pz = Math.cos(turn)
        for (let k = 0; k < sides; k++) {
          const a = (k / sides) * 6.2832
          positions.push(u + px * Math.cos(a) * thick, y + Math.sin(a) * thick * 0.85, v + pz * Math.cos(a) * thick)
          uvs.push(k * 0.13, t * length * 0.6)
          bark.setHex(0x786f5e).multiplyScalar(0.8 + 0.4 * rand())
          colours.push(bark.r, bark.g, bark.b)
          if (i < pieces) {
            const p = base + i * sides + k, q = base + i * sides + ((k + 1) % sides)
            index.push(p, q, p + sides, q, q + sides, p + sides)
          }
        }
        turn += (rand() - 0.5) * 0.75
        u += (Math.cos(turn) * length) / pieces
        v += (Math.sin(turn) * length) / pieces
      }
    }
  }
  if (!index.length) return
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2))
  geo.setAttribute('color', new T.Float32BufferAttribute(colours, 3))
  geo.setIndex(index)
  geo.computeVertexNormals()
  const mesh = new T.Mesh(geo, barkFinish(assets))
  mesh.castShadow = mesh.receiveShadow = true
  scene.add(mesh)
}
