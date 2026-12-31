import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { bedTexture, clearWater, growOnBed, lakeLilies, lilyRafts } from './lakeBed.js'
import { lakeGeometry } from './lakeGeometry.js'
import { snowPrints, winterIce } from './lakeWinter.js'
import { pondFinder } from './pondPlan.js'
import { lifeTexture, lilyPads, mireLilies, pondWater, waterReflection } from './pondWater.js'
import { matPicture, matStep, matWater } from './railMat.js'
import { noise } from './stoneSurface.js'
import { runningWater } from './streams.js'
import { distantWater, waterVisibility, reuseReflection, spareView } from './waterVisibility.js'

export function water(scene, lakes, shore, season, small, streams, overcast, tracks, flashlight, camera, fires, mist) {
  const { geometry, mainLevel } = lakeGeometry(lakes)
  const lake = new Reflector(geometry, {
    shader: lakeShader(small),
    textureWidth: (small ? 384 : 768) * spareView,
    textureHeight: (small ? 384 : 512) * spareView,
    multisample: 0,
  })
  // Reflector clones its source camera on first use. Cache that camera before
  // attaching the hands, or the clone copies every prop and serializes the
  // textures referenced by their userData. Each reflection updates the lens.
  lake.getReflectionCamera(camera)
  lake.rotation.x = -Math.PI / 2
  lake.position.y = mainLevel
  const u = lake.material.uniforms
  u.shore.value = shore
  u.bed.value = bedTexture(lakes)
  u.pondLife.value = lifeTexture()
  const { data: mat, cols, rows } = matPicture()
  const floating = u.floatingMat.value = new T.DataTexture(mat, cols, rows)
  floating.magFilter = floating.minFilter = T.LinearFilter
  floating.needsUpdate = true
  u.matSize.value.set(cols * matStep, rows * matStep)
  u.snowTracks.value = tracks
  u.cloudLevel = overcast
  u.season = season
  const creek = runningWater(scene, streams, u, mainLevel, noise, overcast)
  lake.frustumCulled = false
  // Draw after buildings, terrain and trees so hidden water fails the depth test.
  lake.renderOrder = 90
  let visibility = waterVisibility(), streamVisibility = waterVisibility()
  // Streams draw separately after the opaque water. Measure their own
  // depth-tested pixels when they could use this mirror. A hillside or a
  // railway bank can hide the whole stream even a few metres from it.
  let testStream = false
  creek.mesh.onBeforeRender = renderer => {
    if (testStream) streamVisibility.begin(renderer.getContext())
  }
  creek.mesh.onAfterRender = renderer => {
    if (testStream) streamVisibility.end(renderer.getContext())
  }
  lake.onAfterRender = renderer => visibility.end(renderer.getContext())
  scene.add(lake)
  // Reuse the reflected landscape while only the ripples are animating.
  const before = lake.onBeforeRender
  const last = new T.Matrix4(), offset = new T.Matrix4()
  let lastFov = 0, lastNear, lastAspect, playerLevel = null, relight = false
  const findMirror = pondFinder(lakes)
  let farMirror = false
  let warmed = false, walking = false, skyOnly = false, lastPlane, lastTime = -Infinity, now = 0
  lake.onBeforeRender = function (renderer, scene, camera) {
    // The lake and stream shaders replace the entire reflection with ice.
    // Skip the second town render and start with a fresh mirror on thaw.
    if (season.value.z === 1) {
      lastFov = 0
      testStream = false
      return
    }
    // Warm once behind the loading screen, except when a slow device
    // has already switched to sky (e.g. the first thaw after a winter
    // start). Invalidate the cached pose even at the same spot.
    if (skyOnly || warmed && !u.mirrorWeight.value) {
      lastFov = 0
      lastTime = -Infinity
      testStream = false
      return
    }
    const gl = renderer.getContext()
    const sameLens = lastFov === camera.fov && lastNear === camera.near && lastAspect === camera.aspect
    if (relight || !sameLens || !last.equals(camera.matrixWorld)) {
      // Only one reflection pass. Use the plane of the pond that fills most of the view.
      const { x, y, z } = camera.position
      const pond = findMirror(x, y, z)
      const lakeLevel = playerLevel ?? (pond?.distance < 12 ? pond.level : null)
      const level = lakeLevel ?? creek.level(camera)
      testStream = lakeLevel == null && level != null
      const dy = (level ?? pond?.level ?? mainLevel) - mainLevel
      const river = testStream && streamVisibility.needsMirror(gl, camera, false)
      const inland = walking && level == null && (!pond || pond.distance > 32)
      const visible = visibility.needsMirror(gl, camera, playerLevel != null || river, inland)
      const reuse = walking && playerLevel == null && lastPlane === dy && !relight &&
        lastNear === camera.near && lastAspect === camera.aspect &&
        reuseReflection(last, camera, now - lastTime, inland ? pond?.clearance : 0, lastFov)
      if ((lastFov || inland && lastTime !== -Infinity) && (!visible || reuse)) {
        visibility.begin(gl)
        return
      }
      relight = false
      farMirror = inland && distantWater(pond?.clearance, camera.fov)
      last.copy(camera.matrixWorld)
      lastTime = now
      lastPlane = dy
      u.mirrorLevel.value = mainLevel + dy
      // Reflector copies the projection matrix and far plane, but its cached
      // camera still has the original aerial lens. Terrain and cliffs choose
      // detail from the camera fields, including when binoculars are raised.
      const reflected = lake.getReflectionCamera(camera)
      reflected.fov = lastFov = camera.fov
      reflected.near = lastNear = camera.near
      reflected.aspect = lastAspect = camera.aspect
      // Reflector renders this scene again. Three.js can rebuild matrixWorld
      // in that pass, so subtracting dy a second time sinks the lake on
      // every frame with camera motion. Restore the saved height exactly.
      const baseY = this.matrixWorld.elements[13]
      this.matrixWorld.elements[13] = baseY + dy
      // The reflection camera must not project a second, mirrored beam.
      const enabled = flashlight.value.w, misty = mist.value.x
      flashlight.value.w = mist.value.x = 0
      const glow = fires.value.elements, one = glow[3], two = glow[7], train = glow[11]
      glow[3] = glow[7] = glow[11] = 0
      creek.mesh.visible = false
      const lens = camera.projectionMatrix.elements, across = lens[0], up = lens[5]
      lens[0] /= spareView
      lens[5] /= spareView
      try {
        before.call(this, renderer, scene, camera)
        warmed = true
      } finally {
        lens[0] = across
        lens[5] = up
        flashlight.value.w = enabled
        mist.value.x = misty
        glow[3] = one
        glow[7] = two
        glow[11] = train
        creek.mesh.visible = true
        this.matrixWorld.elements[13] = baseY
      }
      if (dy) u.textureMatrix.value.multiply(offset.makeTranslation(0, 0, -dy))
    } else {
      // The cached mirror still gets a visibility query. Track its eye
      // too, or the next jump indoors can inherit the street's answer.
      visibility.needsMirror(gl, camera, false)
    }
    visibility.begin(gl)
  }
  return {
    target: lake.getRenderTarget(),
    mirrors: [lake, creek.mesh],
    // What is planted on Okunovka once its shore is known.
    grow: cover => growOnBed(u.bed.value, cover),
    tick: (t, state, banks, slow = false) => {
      u.clock.value = t
      walking = state.mode === 'walk' && !state.target
      now = t
      playerLevel = state.mode === 'walk' ? state.waterLevel : null
      u.mirrorWeight.value = 1
      // A cold mirror near the bank can stall even an already linked
      // shader. Use the same rippled sky and treeline as inland on a slow
      // walk, including while swimming. The bed and wakes remain.
      skyOnly = slow && walking
      if (skyOnly) u.mirrorWeight.value = 0
      else if (banks && walking && playerLevel == null && season.value.z !== 1) {
        const { x, z } = state
        const shore = banks.shore(x, z), creek = streams.nearest(x, z, 1)
        const away = Math.min(shore?.away ?? Infinity, creek ? creek.dist - creek.width : Infinity)
        if (!banks(x, z)) u.mirrorWeight.value = 1 - T.MathUtils.smoothstep(away, 1, 3.2)
      }
      const wet = playerLevel != null && !state.onIce
      u.swimmer.value.set(state.x, state.z, wet ? state.immersion : 0, state.swimPace ?? 0)
    },
    // Lighting changes need a new mirror only if water can be seen.
    // A resize or a change of geometry can also expose hidden water.
    relight: () => {
      relight = true
    },
    // The mirror has its own fixed-size texture. Keep a distant
    // view when only the screen density changes. Near the bank a
    // change of scale can expose new water pixels.
    refresh: ({ scaleOnly = false } = {}) => {
      if (!scaleOnly || !farMirror) lastFov = 0
    },
    // Restoration discards the reflected image and every pending or
    // reusable query, even if the player hasn't moved.
    restore() {
      visibility = waterVisibility()
      streamVisibility = waterVisibility()
      warmed = testStream = false
      lastTime = -Infinity
      lastFov = 0
    },
  }
}

function lakeShader(small) {
  return {
    uniforms: {
      tDiffuse: { value: null },
      color: { value: null },
      textureMatrix: { value: null },
      shore: { value: null },
      bed: { value: null },
      pondLife: { value: null },
      floatingMat: { value: null },
      matSize: { value: new T.Vector2() },
      mirrorLevel: { value: -1000 },
      mirrorWeight: { value: 1 },
      snowTracks: { value: null },
      clock: { value: 0 },
      swimmer: { value: new T.Vector4() },
      season: { value: null },
    },
    vertexShader: `uniform mat4 textureMatrix;
      varying vec4 proj; varying vec3 wp;
      void main(){proj=textureMatrix*vec4(position,1.);wp=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `
      varying vec4 proj;varying vec3 wp;
      uniform sampler2D tDiffuse,shore,bed,pondLife,floatingMat;
      uniform vec2 matSize;
      ${snowPrints}
      uniform float clock,cloudLevel,mirrorLevel,mirrorWeight,dusk;uniform vec3 season,zenith;
      uniform vec4 swimmer;
      ${noise}
      ${lilyPads}
      ${lilyRafts}
      ${waterReflection}
      void main(){
        vec3 ray=cameraPosition-wp;float dist=length(ray);ray/=dist;
        float t=clock*.36;
        vec2 p=wp.xz;
        float depth=texture2D(shore,p*vec2(1.,-1.)/5600.+.5).r;
        float ripple=noise(p*vec2(.32,1.8)+t)*.57+noise(p*vec2(1.2,4.1)-t)*.26+noise(p*vec2(.073,.4)-t*.66)*.23;
        float a=fbm(p*.037);
        vec2 bend=vec2(a-.5,ripple-.52)*.068;
        // Short ripples around the swimmer spread farther during a stroke.
        float crest=0.;
        if(swimmer.z>0.){
          vec2 offset=p-swimmer.xy;
          float radius=length(offset);
          float wake=swimmer.z*(.4+.6*swimmer.w)*(1.-smoothstep(.26,1.15+1.65*swimmer.w,radius));
          if(wake>0.){
            float detail=noise(p*vec2(7.,13.)+clock*.92);
            float phase=radius*17.-clock*5.+ripple*2.4+detail*1.25;
            float wave=sin(phase)*wake;
            bend+=offset/max(.05,radius)*wave*.047;
            crest=pow(max(wave,0.),5.)*(.4+detail);
          }
        }
        // Each lake bends the reflection differently. Sample only after that adjustment.
        vec3 c;
        float straw=0.;
        float fresnel=.12+.74*pow(1.-max(0.,ray.y),4.);
        bool okunovka=p.x> -1050.&&p.x< -644.&&p.y> -1545.&&p.y< -1177.;
        if(okunovka){
          ${clearWater}
          // Darken the little pools where the stream beds meet the sand.
          float outlet=min(length(p+vec2(691.,1442.4)),length(p+vec2(1042.2,1512.6)));
          vec3 blue=mix(under,vec3(.027,.059,.043),1.-smoothstep(.95,5.61,outlet+.68*(a-.5)));
          // Small waves tilt towards the viewer and mirror higher, bluer sky than still water would.
          float open=smoothstep(2.,14.,bank);
          bend*=.22+.33*open;
          bend.y-=.02*open*(1.-ray.y);
          vec3 reflected=waterReflection(ray,bend,1.,mirrorWeight,.001)*vec3(.74,.83,.92);
          fresnel=.02+.84*pow(1.-max(0.,ray.y),4.6);
          c=mix(blue,reflected,fresnel);
          c+=vec3(.64,.8,.91)*smoothstep(.82,.98,ripple)*.05;
          ${lakeLilies(small)}
        }
        else if(p.x>1945.&&p.x<2040.&&p.y>158.&&p.y<218.) {
          // Quieter ripples in the shelter of the alders.
          bend*=.14+.12*depth;
          vec3 reflected=waterReflection(ray,bend,1.,mirrorWeight,.001);
          vec3 shallows=mix(vec3(.074,.087,.043),vec3(.013,.053,.042),smoothstep(0.,.42,depth));
          c=mix(shallows,reflected*vec3(.67,.77,.75),fresnel);
        }
        else if(p.x>1355.&&p.x<1655.&&p.y> -785.&&p.y< -477.) {
          // Dark peat and nearly still water under a mirrored skyline.
          bend*=.047+.056*depth;
          vec3 reflected=waterReflection(ray,bend,1.,mirrorWeight,.001);
          vec3 bog=mix(vec3(.005,.010,.008),vec3(.026,.033,.018),a);
          float glass=.20+.61*pow(1.-max(0.,ray.y),3.);
          reflected*=mix(vec3(.29,.34,.27),vec3(.49,.61,.68),smoothstep(.026,.59,reflected.g));
          c=mix(bog*.54,reflected,glass);
          float leaf=smoothstep(.851,.962,noise(p*18.)*.74+.4*fbm(.61*p));
          c=mix(c,vec3(.143,.144,.037),leaf*(1.-smoothstep(.025,.25,depth)));
          ${mireLilies}
        }
        else if(p.x>182.&&p.x<299.&&p.y< -90.&&p.y> -384.){
          // From duckweed under the deck into one sheltered, reflective lake.
          bend*=.25;
          vec3 reflected=waterReflection(ray,bend*.35,1.,mirrorWeight,.001);
          float marsh=smoothstep(-181.,-118.,p.y+23.*(a-.5));
          // Brown with peat, and nearly black in the deeper pools.
          vec3 tea=mix(vec3(.013,.014,.0085),vec3(.008,.035,.017),marsh);
          vec3 tint=mix(vec3(.74,.75,.68),vec3(.35,.5,.24),marsh);
          vec3 skyTint=mix(vec3(.36,.383,.272),vec3(.101,.142,.061),marsh);
          float haze=smoothstep(35.,133.,dist);
          c=mix(tea,mix(reflected*tint,skyTint,.48*haze),fresnel*(.72+.18*haze-.36*marsh));
          if(marsh>0.){
            float weed=fbm(p*1.17+vec2(.007*t,0.));
            float dots=noise(p*102.+ripple*.48);
            float leaves=marsh*smoothstep(.36,.68,weed)*smoothstep(.26,.71,dots);
            c=mix(c,vec3(.098,.178,.03)*(.57+dots*.56),leaves);
            float shade=abs(dot(p-vec2(273.8,-104.15),vec2(.205,.979)));
            c*=.41+.59*smoothstep(.51,1.39,shade);
          }
        }
        else {
          ${pondWater}
        }
        c+=vec3(1.,.88,.58)*pow(max(0.,dot(reflect(-ray,normalize(vec3(bend.x*9.,1.,bend.y*7.))),sunRay)),170.)*1.7*(1.-cloudLevel)*(1.-twilight.y);
        c+=vec3(.18,.25,.26)*crest;
        c=mix(c,vec3(.55,.66,.72)*(.78+.25*a),season.z);
        ${winterIce}
        ${matWater}
        c=mix(c,vec3(.36,.29,.17),straw*.8);
        c=mix(c,vec3(.69,.81,.87),1.-exp(-pow(dist*.00031,2.)));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  }
}
