import * as T from 'three'
import { raining } from './conditions.js'

// Wrap world-space particles in a volume around the viewer. Fade them at
// the volume boundary to hide the wrap when walking or turning around.
export function precipitation(scene, camera, height, small) {
  const count = small ? 4200 : 8400
  const geo = new T.InstancedBufferGeometry().copy(new T.PlaneGeometry(1, 1))
  geo.instanceCount = count
  const seeds = new Float32Array(count * 4)
  let n = 3751
  for (let i = 0; i < seeds.length; i++) {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0
    seeds[i] = n / 4294967296
  }
  geo.setAttribute('seed', new T.InstancedBufferAttribute(seeds, 4))
  const uniforms = {
    phase: { value: 0 }, snowing: { value: 0 }, storm: { value: 0 },
    extent: { value: 1 }, brightness: { value: 1 },
  }
  const material = new T.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec4 seed;
      uniform float phase, snowing, extent, storm;
      varying vec2 st; varying float alpha;
      void main(){
        st=position.xy;
        float t=phase*(.81+.38*seed.w);
        vec3 motion=mix(vec3(2.1,-13.7,.68),vec3(7.2,-17.8,3.35),storm)*t;
        motion.xz+=storm*vec2(1.8,.63)*sin(phase*1.63);
        if(snowing>.5){
          motion=vec3(.74,-1.16,.31)*t;
          motion.xz+=.35*vec2(sin(t+seed.y*51.),cos(t*1.26+seed.z*51.));
        }
        vec3 span=vec3(32.,24.,32.)*extent;
        vec3 delta=fract(seed.xyz+(motion*extent-cameraPosition)/span+.5)-.5;
        alpha=(1.-smoothstep(.34,.5,length(delta)))*smoothstep(.025,.085,length(delta));
        vec4 pos=viewMatrix*vec4(cameraPosition+delta*span,1.);
        float width=max(extent,-pos.z*.11);
        if(snowing>.5) {
          pos.xy+=position.xy*(.023+.036*seed.w)*width;
        }else{
          vec3 slant=mix(vec3(.046,-.294,.013),vec3(.19+.07*cos(phase*1.63),-.48,.09),storm);
          vec2 fall=(mat3(viewMatrix)*slant).xy;
          fall.y-=.055;
          pos.xy+=fall*position.y*extent+vec2(fall.y,-fall.x)/max(.01,length(fall))*position.x*(.019+.005*storm)*width;
        }
        gl_Position=projectionMatrix*pos;
      }
    `,
    fragmentShader: `
      varying vec2 st; varying float alpha;
      uniform float snowing, brightness;
      void main(){
        float edge=1.-smoothstep(.14,.5,length(st));
        vec3 tint=mix(vec3(.57,.75,.89),vec3(.98,1.,1.),snowing);
        gl_FragColor=vec4(tint*brightness,edge*alpha*mix(.39,.95,snowing));
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new T.Mesh(geo, material)
  // The lake reflection uses a second camera. Only draw in the main pass.
  mesh.layers.set(1)
  camera.layers.enable(1)
  mesh.frustumCulled = false
  mesh.renderOrder = 1000
  scene.add(mesh)
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  return ({ weather, timeOfDay }, time, indoors) => {
    mesh.visible = !indoors && (raining(weather) || weather === 'snow')
    if (!mesh.visible) return
    const { x, y, z } = camera.position
    uniforms.phase.value = reduced.matches ? 0 : time
    uniforms.extent.value = 1 + Math.max(0, y - height(x, z) - 12) * .035
    uniforms.snowing.value = Number(weather === 'snow')
    uniforms.storm.value = Number(weather === 'thunderstorm')
    uniforms.brightness.value = timeOfDay === 'night' ? .38 : 1
  }
}

