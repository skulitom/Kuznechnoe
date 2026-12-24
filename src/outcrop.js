import * as T from 'three'
import { minerals, weathering, bumped, rockOrder } from './granite.js'
import { preparedDetail } from './cellMeshes.js'
import { barkFinish } from './undergrowth.js'
import { outcropSurface } from './outcropShape.js'

export { outcropSurface }

let material
function outcropMaterial(season, assets) {
  if (material) return material
  material = new T.MeshLambertMaterial()
  material.userData.rock = true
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
      float grey=1.-smoothstep(95.,120.,distance(rockP.xz,vec2(733.,485.))), rib=0., felt=0.;
      if(grey>0.){
        stone*=1.+.22*grey;
        float p=.7712*rockP.x-.6365*rockP.z, q=.7712*rockP.z+.6365*rockP.x;
        float a=p+.048*sin(q*.9)+.021*sin(q*2.7+1.), b=.94*q+.34*p+.12*sin(p*.8);
        vec2 seam=abs(vec2(fract(a/2.7+.5)-.5,fract(b/6.4+.17*sin(floor(b/6.4+.5)*2.3))-.5)*vec2(2.7,6.4));
        vec2 wide=max(vec2(.02),fwidth(vec2(p,q))*.8);
        vec2 line=(1.-smoothstep(wide*.4,wide*1.6+.03*fine,seam))*min(vec2(1.),.034/wide);
        stone*=1.-grey*.62*max(line.x,.8*line.y*step(.2,fract(sin(floor(a/2.7)*7.3)*91.)));
        // Golden moss creeps out of some stretches of them in ribs up to a hand wide, see jointNear in
        // loversRockPlan.js, and a thin film of rust-brown and olive moss lies in patches on the back.
        float k=floor(a/2.7+.5), l=floor(b/6.4+.5);
        vec2 moist=smoothstep(vec2(-.3),vec2(.8),vec2(sin(q*.61+2.1*k)+.5*sin(q*1.7+k),sin(p*.83+1.7*l)+.5*sin(p*2.1+l)));
        vec2 ribs=smoothstep(vec2(0.),vec2(.3),moist)*(1.-smoothstep(vec2(.01),vec2(.03)+.1*moist,seam+.55*(wander-.27)+.25*(fine-.28)));
        rib=grey*max(ribs.x,ribs.y*step(.2,fract(sin(floor(a/2.7)*7.3)*91.)));
        felt=grey*smoothstep(.27,.39,cloud+.45*(wander-.26)+.2*(fine-.28))*smoothstep(.55,.8,n.y);
      }
      // The south shore of Okunovka: long cracks along the ledges of shoreRockPlan.js, pinker
      // stone, and a dark stain where the waves reach.
      float shoreline=99.;
      float lake=step(-846.,rockP.x)*step(rockP.x,-732.)*step(-1304.,rockP.z)*step(rockP.z,-1254.);
      if(lake>0.){
        float p=.0508*rockP.x+.9987*rockP.z, q=.0508*rockP.z-.9987*rockP.x;
        float a=(p+.3*sin(q*.9)+.13*sin(q*2.7+1.))/2.3, b=(q+.55*p+.6*sin(p*.6)+2.9*sin(floor(a)*2.4))/6.2;
        vec2 seam=abs(vec2(fract(a+.5)-.5,fract(b)-.5)*vec2(2.3,6.2));
        vec2 wide=max(vec2(.02),fwidth(vec2(p,q))*.8);
        vec2 line=(1.-smoothstep(wide*.4,wide*1.6+.035*fine,seam))*min(vec2(1.),.034/wide);
        stone*=vec3(1.13,1.02,.96)*(1.-.6*max(line.x,.75*line.y));
        shoreline=rockP.y-43.49;
      }
      // The ice left the tops bare and pale. Sheltered sides carry thick cushions,
      // dry and mustard-coloured in the sun, with needles caught at their edges.
      stone*=1.+.22*smoothstep(.7,.97,n.y);
      float bloom=smoothstep(.34,.5,cloud+.5*(fine-.28));
      stone=mix(stone,vec3(.45,.432,.405)*(.5+1.45*fine),.42*bloom*(1.-season.z));
      vec3 pelt=mix(mix(vec3(.085,.05,.032),vec3(.25,.165,.105),1.9*fine),mix(vec3(.075,.077,.024),vec3(.31,.315,.125),1.9*fine),max(rib,smoothstep(.2,.42,texture2D(crust,rockP.zx*.05).g)));
      stone=mix(stone,pelt,max(.92*rib,.62*felt));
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
      if(shoreline<2.) stone=slimed(stone,shoreline,wander,fine,season.z);
      // Snow blankets the moss too. On steep faces it collects on
      // broken edges and in pockets, with wet seams visible underneath.
      if(season.z>0.){
        float drift=smoothstep(.48,.66,n.y+.21*hollow+.14*low+1.6*(wander-.27)+1.18*(cloud-.32)+.61*(fine-.28));
        vec3 snow=vec3(.71,.79,.91)*(.81+.19*cloud+.12*wander+.09*n.y);
        vec3 damp=stone*vec3(.24,.29,.36);
        // Moss on a steep side holds frost. Without it these sides went black.
        damp=mix(damp,stone*.55+vec3(.115,.128,.14)*(.35+1.5*fine),max(moss,max(grey,.8*lake))*(1.-smoothstep(.45,.8,n.y)));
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

// The numbers may be here already, from the worker that shapes the ground.
export function outcrop(scene, site, H, season, assets, shape) {
  const { geo, level, sparse } = outcropSurface(site, H, shape)
  const mesh = new T.Mesh(geo, outcropMaterial(season, assets))
  mesh.renderOrder = rockOrder
  mesh.castShadow = mesh.receiveShadow = true
  preparedDetail(mesh, 0.4, sparse)
  scene.add(mesh)
  return level
}

// The height on several pieces of rock that lie together. Most questions are about places far from all of them.
export function outcrops(sites, levels) {
  const side = k => sites.map(({ box }) => box[k])
  const west = Math.min(...side(0)), north = Math.min(...side(1)), east = Math.max(...side(2)), south = Math.max(...side(3))
  const together = (x, z, y) => {
    if (x < west || x > east || z < north || z > south) return y
    for (const level of levels) y = level(x, z, y)
    return y
  }
  // For hands and boots.
  together.faces = (...box) => { for (const level of levels) level.faces(...box) }
  return together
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
