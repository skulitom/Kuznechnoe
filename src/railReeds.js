import * as T from 'three'
import { noise } from './stoneSurface.js'
import { laterShape } from './warmUp.js'

// The tops of the reeds as one low sheet, for the view from the tracks and the hills. Close to the
// visitor it sinks to the dead leaves on the ground, where single plants take its place.
const step = 4, near = 46, risen = 90, seen = 900
function canopyShape(plan, H) {
  const [x0, z0, x1, z1] = plan.box, cols = (x1 - x0) / step + 1, rows = (z1 - z0) / step + 1
  const height = new Float32Array(cols * rows), number = new Int32Array(cols * rows).fill(-1), position = [], tall = [], index = []
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const x = x0 + i * step, z = z0 + j * step
    height[j * cols + i] = plan.tall(x, z) * Math.max(0, Math.min(1, (plan.depth(x, z) + .4) / 2.6))
  }
  const vertex = (i, j) => {
    const k = j * cols + i
    if (number[k] < 0) {
      const x = x0 + i * step, z = z0 + j * step
      number[k] = tall.length
      position.push(x, plan.foot(x, z, H(x, z)), z)
      tall.push(height[k])
    }
    return number[k]
  }
  // The same two triangles to a square as in the ground below.
  for (let j = 0; j + 1 < rows; j++) for (let i = 0; i + 1 < cols; i++) {
    const k = j * cols + i
    if (!height[k] && !height[k + 1] && !height[k + cols] && !height[k + cols + 1]) continue
    const a = vertex(i, j), b = vertex(i, j + 1), c = vertex(i + 1, j), d = vertex(i + 1, j + 1)
    index.push(a, b, c, c, b, d)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(position, 3))
  geometry.setAttribute('tall', new T.Float32BufferAttribute(tall, 1))
  geometry.setIndex(index)
  geometry.computeBoundingSphere()
  return geometry
}

export function reedCanopy(scene, plan, H, season, overcast) {
  if (!plan) return () => {}
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: { season, overcast },
    vertexShader: `
      attribute float tall;
      uniform vec3 season;
      varying vec3 at;
      varying float rise,high;
      void main(){
        at=position;
        float dist=distance(cameraPosition,position);
        rise=smoothstep(${near}.,${risen}.,dist);
        high=tall;
        at.y+=.035+tall*rise*(.94-.12*season.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader: `
      varying vec3 at;
      varying float rise,high;
      uniform vec3 season;
      uniform float overcast;
      ${noise}
      void main(){
        vec2 p=at.xz;
        float dist=distance(cameraPosition,at), blur=max(length(dFdx(p)),length(dFdy(p)));
        float fine=mix(.5,noise(p*3.7),1.-smoothstep(.1,.4,blur)), tuft=mix(.5,noise(p*1.15+4.),1.-smoothstep(.35,1.3,blur));
        if(high<1.2&&high<.25+1.1*tuft*fine+.25*fine) discard;
        float wide=noise(p*.047)*.6+noise(p*.13+7.)*.4;
        vec3 green=mix(vec3(.058,.103,.029),vec3(.128,.168,.055),.55*tuft+.45*wide);
        green=mix(green,vec3(.15,.128,.074),.22*smoothstep(.45,.75,fine*.5+wide*.5));
        vec3 gold=mix(vec3(.27,.185,.066),vec3(.42,.315,.14),.5*tuft+.5*wide);
        vec3 straw=mix(vec3(.31,.243,.128),vec3(.46,.38,.232),.5*tuft+.5*wide);
        vec3 c=mix(green,gold,.9*season.y);
        c=mix(c,mix(straw,green,.22+.3*wide),season.x);
        c=mix(c,straw,season.z);
        c*=.5+.42*tuft+.42*fine;
        // Dead leaves and wet peat between the stems.
        // Short pieces of leaf and stem lie in every direction.
        vec2 q=p+.09*vec2(noise(p*5.),noise(p*5.+9.));
        float bits=noise(vec2(q.x*.8+q.y*.6,q.y*.8-q.x*.6)*vec2(58.,13.))*.38+noise(vec2(q.x*.5-q.y*.87,q.y*.5+q.x*.87)*vec2(71.,15.))*.36+noise(p*34.)*.26;
        bits=mix(.5,bits,1.-smoothstep(.008,.045,blur));
        vec3 litter=mix(vec3(.03,.028,.014),vec3(.118,.096,.052),smoothstep(.32,.7,bits))*(.7+.5*tuft);
        litter=mix(litter,vec3(.048,.073,.024)*(.6+bits),.55*smoothstep(.42,.7,noise(p*2.3+5.)*.6+fine*.4)*(1.-season.y))*(1.+.5*season.x+.5*season.y);
        c=mix(litter,c,smoothstep(.0,.75,rise));
        // Snow lies between the stems and on the bent leaves.
        float white=season.z*mix(.93-.35*smoothstep(.55,.8,fine),.38+.3*fine-.2*tuft,smoothstep(.1,.9,rise));
        c=mix(c,vec3(.74,.79,.84),white);
        c*=mix(vec3(1.),vec3(.78,.87,.9),overcast*(1.-.6*season.z));
        c=mix(c,vec3(.69,.81,.87),1.-exp(-pow(dist*.00031,2.)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  })
  const mesh = new T.Mesh(laterShape({ tall: 1 }), material)
  mesh.matrixAutoUpdate = false
  mesh.visible = false
  scene.add(mesh)
  const [x0, z0, x1, z1] = plan.box
  return camera => {
    const { x, z } = camera.position
    mesh.visible = Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)) < seen
    if (mesh.visible && !mesh.geometry.index) mesh.geometry = canopyShape(plan, H)
  }
}
