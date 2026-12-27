import * as T from 'three'
import { moon } from './daylight.js'
import { mistGLSL } from './groundMist.js'
import { noise } from './stoneSurface.js'

// Droplets linger for a little while, including a last shower before
// the clouds open. Clear weather alone never starts a rainbow.
export function afterStorm(s, dt) {
  const was = s.rainbow || 0
  if (s.season !== 1 || s.timeOfDay === 'night' || s.weather === 'snow') {
    s.afterStorm = s.rainbow = 0
  } else if (s.weather === 'thunderstorm') {
    s.afterStorm = 120
    s.rainbow = 0
  } else if (s.afterStorm > 0) {
    s.afterStorm = Math.max(0, s.afterStorm - dt)
    s.rainbow = s.weather === 'clear' ? Math.min(1, was + dt / 3, s.afterStorm / 36) : 0
  }
  return Math.round(was * 90) !== Math.round((s.rainbow || 0) * 90)
}

// Fractal cirrus, haze at the horizon and a warm directional glow.
export function sky(scene, overcast, season, climate) {
  const moonRay = new T.Vector3(...moon).normalize().toArray().join(',')
  const dome = new T.Mesh(
    new T.SphereGeometry(5100, 48, 24),
    new T.ShaderMaterial({
      side: T.BackSide,
      uniforms: { overcast, season, ...climate },
      depthWrite: false,
      vertexShader: `varying vec3 v;
      void main(){v=position;gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+position,1.);}`,
      fragmentShader: `varying vec3 v; uniform float overcast; uniform vec3 season;
      uniform vec3 sunRay, sunDisk, zenith, horizon;
      uniform vec2 twilight;
      uniform vec4 air, lightning;
      uniform float stormTime,silver,rainbow;
      ${mistGLSL}
      ${noise}
      void main(){
        vec3 d=normalize(v);float h=max(.001,d.y);
        vec3 clearSky=mix(horizon,zenith,smoothstep(.0,.64,pow(h,.72)));
        vec3 c=clearSky;
        float cloud=fbm(d.xz*vec2(2.2,3.)/(h+.03));
        float cover=smoothstep(.46,.76,cloud)*smoothstep(.02,.25,h);
        if(overcast>.5){
          float glow=clamp(dot(d,sunRay),0.,1.);
          vec2 sky=d.xz/(.078+h);
          sky-=vec2(.017,.008)*max(0.,stormTime);
          float sheet=fbm(sky*vec2(.83,1.74)+vec2(4.,8.));
          float density=.43*sheet+.17*cloud+.24*fbm(sky*.45+3.);
          vec3 grey=mix(vec3(.34,.39,.41),vec3(1.17,1.11,1.06),smoothstep(.19,.68,density));
          grey=mix(grey,vec3(.86,.908,.966),.73*season.z);
          c=horizon*(grey+.12*glow)*(1.-.31*air.z);
          if(stormTime>=0.){
            float edge=smoothstep(.24,.63,density);
            c=horizon*mix(vec3(1.08,1.04,1.02),vec3(.105,.14,.21),edge);
            if(lightning.w>0.){
              vec3 origin=normalize(lightning.xyz-cameraPosition);
              float flare=pow(max(0.,dot(d,origin)),13.);
              c+=lightning.w*vec3(.59,.71,1.)*(.08+flare*(1.22-.82*edge));
            }
          }
        }else if(twilight.x<1.){
          // Skylight shifts to the moon, but the disc keeps setting in the west.
          float glow=clamp(dot(d,sunDisk),0.,1.);
          float dusk=1.-smoothstep(.12,.40,sunDisk.y);
          vec3 cloudColor=mix(vec3(1.,.973,.925),vec3(.88,.4,.29)+vec3(.43,.29,.15)*glow,dusk);
          c=mix(c,cloudColor,cover*.95);
          vec3 sunColor=mix(vec3(1.,.82,.51),vec3(1.,.44,.14),dusk);
          c+=sunColor*(.36*pow(glow,6.)+(.7*pow(glow,110.)+2.*smoothstep(.9998,.99992,glow))*(1.-cover*.86));
        }
        c=mix(horizon,c,smoothstep(0.,.14,h));
        // Keep the summer glow close to the horizon even while the
        // evening sky and the two sets of clouds are blending.
        if(overcast<.5 && twilight.y>0.){
          // The sun is just under the horizon in the north. Its glow lies along the ground there
          // and turns from apricot through pale yellow and green to blue higher up.
          float side=.5+.5*dot(normalize(d.xz+1e-5),vec2(.2,-.98)),north=side*side*(.35+.65*side);
          vec3 glowing=mix(vec3(.30,.47,.60),mix(vec3(.86,.74,.50),vec3(1.1,.55,.28),exp(-h*8.)),exp(-h*3.1));
          vec3 night=mix(horizon*vec3(.96,.93,1.02),zenith,smoothstep(0.,.72,pow(h,.62)));
          night=mix(night,glowing,north*exp(-h*1.7));
          // Only the brightest stars show.
          vec2 q=d.xz/(d.y+1.5)*187.;
          float star=smoothstep(.9935,.9995,hash(floor(q)))*(1.-smoothstep(.0,.15,length(fract(q)-.5)));
          night+=star*smoothstep(.2,.7,h)*(1.-.8*north)*.62;
          vec3 veil=mix(vec3(.125,.165,.26),vec3(.86,.42,.33),clamp(1.5*north*exp(-h*4.2),0.,1.));
          night=mix(night,veil,cover*mix(.5,.72,north));
          if(silver>0.){
            vec2 up=d.xz/(h+.045);
            float fold=fbm(up*vec2(.55,.9)+17.),wave=.5+.5*sin(dot(up,vec2(2.1,6.4))+7.*fold);
            float band=smoothstep(.045,.1,h)*(1.-smoothstep(.17,.34,h))*smoothstep(.62,.93,side);
            night+=silver*band*smoothstep(.36,.72,fold)*(.4+.6*wave)*vec3(.34,.52,.68)*(1.-.75*cover);
          }
          // A summer moon stays low in the south.
          float moon=dot(d,normalize(vec3(.52,.17,.84)));
          night+=vec3(1.,.83,.58)*(.09*pow(max(0.,moon),60.)+1.1*smoothstep(.99986,.99991,moon));
          vec3 rim=mix(horizon,vec3(1.,.54,.31),.9*north);
          c=mix(c,mix(rim,night,smoothstep(0.,.05,h)),twilight.y);
        }else if(overcast<.5 && twilight.x>0.){
          vec2 q=d.xz/(d.y+1.5)*187.;
          float star=hash(floor(q));
          float point=1.-smoothstep(.0,.15,length(fract(q)-.5));
          vec3 night=clearSky+smoothstep(.957,.999,star)*point*smoothstep(.04,.38,h)*.88;
          float moon=clamp(dot(d,vec3(${moonRay})),0.,1.);
          night+=vec3(.63,.79,1.)*(.18*pow(moon,97.)+1.8*smoothstep(.99986,.99991,moon));
          night=mix(night,vec3(.032,.046,.081),cover*.62);
          c=mix(c,mix(horizon,night,smoothstep(0.,.14,h)),twilight.x);
        }
        // Measure the arc about the point opposite the sun. Red is
        // outside the primary bow, inside the fainter secondary bow.
        if(rainbow>0. && d.y>0.){
          float angle=degrees(acos(clamp(dot(d,-sunDisk),-1.,1.)));
          vec3 a=(angle-vec3(42.4,41.4,40.4))/vec3(.91,.88,.94);
          vec3 b=(angle-vec3(50.6,52.1,53.6))/1.33;
          vec3 band=exp(-a*a)+.36*exp(-b*b);
          float veil=rainbow*(1.-twilight.x)*smoothstep(0.,.06,h)*(.97-.38*cover);
          float dark=smoothstep(42.,44.,angle)*(1.-smoothstep(49.,51.,angle));
          c*=1.-.12*dark*veil;
          c+=veil*(vec3(.49,.35,.37)*band+.035*(1.-smoothstep(40.,42.,angle)));
        }
        // Mist around the eye also dims the foot of the sky.
        if(mist.x>0.){
          vec4 veil=groundMist(vec3(d.x,0.,d.z),vec2(0.),vec2(0.));
          c=mix(c,veil.rgb,1.-exp(-mist.x*mistEye.x*exp(-max(0.,mistEye.y)*mist.y)*min(500.,1./(mist.y*h))));
        }
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
    }),
  )
  dome.frustumCulled = false
  dome.renderOrder = 100
  scene.add(dome)
  return dome
}
