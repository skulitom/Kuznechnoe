import * as T from 'three'
import { breezeGLSL } from './treeDetail.js'

// Short bent blades at walking distance. The shader hides them beyond 68 m,
// so keep the plots small enough that few hidden blades are ever submitted.
const plot = 32
export function meadowPlots(points) {
  const groups = new Map()
  for (let i = 0; i < points.length; i += 4) {
    const group = Math.floor(points[i] / plot) * 4096 + Math.floor(points[i + 2] / plot)
    if (!groups.has(group)) groups.set(group, [])
    groups.get(group).push(points[i], points[i + 1], points[i + 2], points[i + 3])
  }
  return [...groups.values()]
}
export function meadow(scene, points, season, overcast, small, breeze) {
  const mat = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast, breeze },
    vertexShader: `
      ${breezeGLSL}
      attribute vec4 root;
      attribute vec2 lateral;
      attribute float tone;
      uniform vec3 season;
      varying vec3 tint;
      void main() {
        float range=distance(root.xyz,cameraPosition);
        if(range>68.||season.z>.5){gl_Position=vec4(2.,2.,2.,1.);return;}
        float seed=fract(dot(root.xz,vec2(63.289,19.557)));
        float rot=seed*6.283;
        mat2 axis=mat2(cos(rot),-sin(rot),sin(rot),cos(rot));
        float t=position.y;
        float reach=1.-smoothstep(30.,68.,range);
        float scale=.68+.85*root.w;
        float swath=.5+.25*sin(dot(root.xz,vec2(.63,.47)))+.25*cos(dot(root.xz,vec2(.41,-.83)));
        float wind=gust(root.xz);
        float bladeWidth=1.+.86*smoothstep(5.,27.,range);
        vec3 p=root.xyz;
        p.xz+=axis*(position.xz*scale+lateral*bladeWidth);
        float height=reach*(root.w*(.93+.31*swath)+.045);
        p.y+=t*height-.044;
        p.xz+=vec2(.23,.10)*wind*t*t*height;
        vec3 green=mix(vec3(.054,.115,.026),vec3(.31,.33,.082),.44*tone+.18*seed+.38*swath);
        green=mix(green,vec3(.32,.18,.052),season.y*.73);
        green=mix(green,vec3(.184,.312,.055),season.x*.48);
        tint=green*(.31+.89*t+.24*tone+.08*wind*t);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `
      varying vec3 tint;
      uniform float overcast;
      void main(){
        gl_FragColor=vec4(tint*mix(vec3(1.),vec3(.75,.86,.89),overcast),1.);
        #include <colorspace_fragment>
      }`,
  })
  let seed = 188751
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pos = [],
    lateral = [],
    tone = [],
    index = []
  for (let j = 0; j < (small ? 12 : 19); j++) {
    const k = pos.length / 3,
      a = random() * Math.PI * 2,
      b = random() * Math.PI * 2
    const r = Math.sqrt(random()) * 0.34,
      x = Math.cos(a) * r,
      z = Math.sin(a) * r
    const h = 0.4 + random() * 0.6,
      width = 0.007 + random() * 0.008
    const bend = 0.057 + random() * 0.126
    const color = random()
    for (const [t, side] of [
      [0, -1],
      [0, 1],
      [0.6, -0.69],
      [0.6, 0.69],
      [1, 0],
    ]) {
      pos.push(x + Math.cos(b) * bend * t * t, t * h, z + Math.sin(b) * bend * t * t)
      lateral.push(-Math.sin(b) * side * width, Math.cos(b) * side * width)
      tone.push(color)
    }
    index.push(k, k + 1, k + 2, k + 2, k + 1, k + 3, k + 2, k + 3, k + 4)
  }
  const blades = {
    position: new T.Float32BufferAttribute(pos, 3),
    lateral: new T.Float32BufferAttribute(lateral, 2),
    tone: new T.Float32BufferAttribute(tone, 1),
  }
  const shape = new T.Uint16BufferAttribute(index, 1)
  const plots = meadowPlots(points).map((roots) => {
    const root = new T.InstancedBufferAttribute(new Float32Array(roots), 4)
    const sphere = new T.Box3().setFromBufferAttribute(root).expandByScalar(1).getBoundingSphere(new T.Sphere())
    return { root, sphere, mesh: null }
  })
  function plant(item) {
    const geo = new T.InstancedBufferGeometry()
    for (const [name, attribute] of Object.entries(blades)) geo.setAttribute(name, attribute)
    geo.setAttribute('root', item.root)
    geo.setIndex(shape)
    geo.boundingSphere = item.sphere
    item.mesh = new T.Mesh(geo, mat)
    item.mesh.matrixAutoUpdate = false
    scene.add(item.mesh)
  }
  // The first plot registers the shared material with the lighting. The
  // others only take up graphics memory once somebody walks near them.
  if (plots.length) plant(plots[0])
  return (camera) => {
    const growing = season.value.z < 0.5
    for (const item of plots) {
      const near = growing && item.sphere.distanceToPoint(camera.position) < 69
      if (near && !item.mesh) plant(item)
      else if (item.mesh) item.mesh.visible = near
    }
  }
}
