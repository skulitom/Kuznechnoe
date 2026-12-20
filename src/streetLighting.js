import * as T from 'three'
import { laneLamps } from './lane.js'
import { lights as mastLights } from './mastPlan.js'
import { lamps as schoolLamps } from './schoolLane.js'

// Use the existing steel arms on Gagarina and the lane to the school.
// One small batch of glows, with the same positions used on the pavement.
export function streetLighting(scene, height, climate) {
  const [x0,z0] = mastLights[0]
  const bulbs = [
    new T.Vector3(x0 - 1.7, height(x0,z0) + 8.16, z0 - .27),
    ...laneLamps.map(([x, z, a]) =>
      new T.Vector3(x + 1.204 * Math.sin(a), height(x, z) + 7.038, z - 1.204 * Math.cos(a))),
    ...schoolLamps.map(([x, z]) =>
      new T.Vector3(x - 1.53 * Math.cos(0.36), height(x, z) + 8.126, z - 1.53 * Math.sin(0.36))),
  ]
  climate.streetBulbs = { value: bulbs }
  const material = new T.ShaderMaterial({
    uniforms: { air: climate.air },
    depthWrite: false, transparent: true, blending: T.AdditiveBlending,
    vertexShader: `
      uniform vec4 air;
      varying float brightness;
      void main(){
        vec4 v=viewMatrix*vec4(position,1.);
        float d=max(-v.z,1.);
        brightness=air.y*exp(-air.x*d)*(1.-smoothstep(110.,260.,d));
        gl_Position=projectionMatrix*v;
        gl_PointSize=clamp(1250.*projectionMatrix[1][1]/d,7.,190.);
      }
    `,
    fragmentShader: `
      varying float brightness;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float r=length(p);
        float core=1.-smoothstep(.025,.085,length(p*vec2(.85,1.96)));
        float halo=max(0.,exp(-8.*r)-.019);
        gl_FragColor=vec4(mix(vec3(1.,.51,.14),vec3(1.,.94,.73),core),brightness*(core+.62*halo));
        #include <colorspace_fragment>
      }
    `,
  })
  const lamps = new T.Points(new T.BufferGeometry().setFromPoints(bulbs), material)
  scene.add(lamps)
  return lamps
}

