import * as T from 'three'
import { snowCoverGLSL } from './snowCover.js'
import { residentVertex, residentFragment } from './windowShadows.js'
import { raining } from './conditions.js'
import { aboard, datum } from './stationPlan.js'
import { inShop } from './marketPlan.js'
import { inSunShop, sill } from './sunPlan.js'
import { flatRoom, inStairs, rise, stairBay } from './stairPlan.js'
import { flatStep } from './flatPlan.js'
import { lampGlow, lampNames, lampOn, lamps } from './flatLamps.js'
import { keys, powerHouse, zoneOf } from './powerHousePlan.js'
import { oldTower } from './waterTowerPlan.js'
import { inTicketOffice } from './ticketPlan.js'
import { shopAt } from './openShops.js'
import { inGrocer, onGrocerRoof } from './grocerPlan.js'
import { streetFieldGLSL, streetLighting, terrainLight } from './streetLighting.js'
import { mistAt, mistCells, mistGLSL, mistiness, mistReach } from './groundMist.js'
import { nightOf, silverClouds } from './summerNight.js'
import { daylightAt, lightLevel, moon } from './daylight.js'
import { isLoose, leanFirst } from './grit.js'
import { feederSupply } from './feeder.js'
import { candlesLit, mains, roomLevel } from './powerCut.js'

// Dawn is in the east (+x), evening in the west. Light colours are sRGB,
// while haze, sky and the remaining ambient light use linear RGB.
const hours = {
  morning: { sun: [1, 0.28, -0.23], light: 0xffcc91, power: 2.42, ambient: 1.23, tint: [1, 0.9, 0.93], fog: [0.86, 0.69, 0.56], sky: [0.092, 0.315, 0.61], haze: 0.00155, lamps: 0.08 },
  daytime: { sun: [-780, 779, 420], light: 0xffeac9, power: 2.72, ambient: 1.38, tint: [1, 1, 1], fog: [0.69, 0.81, 0.87], sky: [0.08, 0.37, 0.69], haze: 0, lamps: 0 },
  evening: { sun: [-1, 0.165, 0.22], light: 0xff9957, power: 2.17, ambient: 0.96, tint: [0.91, 0.71, 0.76], fog: [0.75, 0.353, 0.239], sky: [0.068, 0.105, 0.269], haze: 0.0013, lamps: 0.58 },
  night: { sun: moon, light: 0xb8d8ff, power: 1.06, ambient: 1.03, tint: [0.105, 0.178, 0.332], fog: [0.032, 0.055, 0.099], sky: [0.002, 0.006, 0.026], haze: 0.0018, lamps: 1 },
  // The light comes from the whole of the northern sky, so there are hardly any shadows.
  whiteNight: { sun: [0.16, 0.62, -0.77], light: 0xd3dcff, power: 0.5, ambient: 1.42, tint: [0.39, 0.465, 0.59], fog: [0.27, 0.335, 0.44], sky: [0.05, 0.112, 0.265], haze: 0.0016, lamps: 0.62 },
}
// Mix linear light, including each preset's cloud cover. Normalize before
// blending: the original noon vector is over a thousand times longer.
for (const [name, hour] of Object.entries(hours)) {
  const white = name === 'whiteNight', night = name === 'night' || white, day = name === 'daytime'
  hour.ray = new T.Vector3(...hour.sun).normalize()
  hour.blue = new T.Color(...hour.sky)
  hour.daylight = new T.Color(...hour.tint)
  hour.horizon = new T.Color(...hour.fog)
  const clouds = white ? [0.215, 0.262, 0.325] : night ? [0.05, 0.071, 0.107] : [0.69, 0.74, 0.76]
  hour.clouds = hour.horizon.clone().lerp(new T.Color(...clouds), day || night ? 1 : .55)
  hour.sunlight = new T.Color(hour.light)
  hour.overcast = day ? new T.Color(0xf2f1ed) : hour.sunlight
  hour.fill = new T.Color(night ? 0xc0d5ff : 0xe4efff)
  hour.diffuse = night ? hour.fill : new T.Color(0xebeef2)
}
const positions = { morning: 0, daytime: 1, evening: 2, night: 3, whiteNight: 3 }
const mix = T.MathUtils.lerp
const density = { clear: 0, overcast: 0, rain: 0.0046, thunderstorm: 0.0064, snow: 0.006, mist: 0.017 }

export function atmosphere(profiles, still = false) {
  return {
    rainbow: { value: 0 },
    freshSnow: { value: 0 },
    sunRay: { value: new T.Vector3() },
    sunDisk: { value: new T.Vector3() },
    twilight: { value: new T.Vector2() },
    zenith: { value: new T.Color() },
    horizon: { value: new T.Color() },
    daylight: { value: new T.Color() },
    // The same for people and for what they carry, who may stand in a lit room. The last number is 1 there.
    roomlight: { value: new T.Vector4() },
    // Keep the window shadows for every evening after their first use.
    profiles: { value: null, paint: profiles },
    windowTime: { value: -1, still },
    stormTime: { value: -1 },
    lightning: { value: new T.Vector4(0, 0, 0, 0) },
    // Drawing buffer centre (pixels), inverse focal length (1/pixel), enabled.
    flashlight: { value: new T.Vector4(0, 0, 0, 0) },
    // Camera-space light sources in one upload. Two nearby fires, then
    // the locomotive lamp (xyz and intensity) and its aim (xyz).
    fires: { value: new T.Matrix4().multiplyScalar(0) },
    // distance extinction, illuminated windows, amount of rain, night: 1 for a dark one, 2 for a light one
    air: { value: new T.Vector4() },
    // How far it has got dark, whether or not there is power for the lamps.
    dusk: { value: 0 },
    // How bright the silver clouds are.
    silver: { value: 0 },
    // Mist on the ground, see groundMist.js, and the map of where it lies.
    mist: { value: new T.Vector4() },
    mistEye: { value: new T.Vector2() },
    mistLand: { value: null },
    // Lamplight on the ground and the area it covers, filled in with the lamps. The map is large, and no
    // surface looks at it by day. Software can bind it during loading.
    streetMap: { value: null, sheet: null },
    streetBox: { value: new T.Vector4() },
  }
}

// Clouds and rain affect light intensity but leave the shadow depths
// unchanged. A new tree canopy or new decorations can also reveal water.
export function skyUpdates(lake, shadowMap) {
  let angle, reflection, summer, sky, season, event, flash, power, bow
  return (state, brightness) => {
    // Only expensive shadow depths and the cached mirror sample the
    // path in steps. The light and sky advance on every rendered frame.
    const { from, to, blend, white } = daylightAt(state)
    const path = mix(positions[from], positions[to], blend)
    const shadow = Math.round(path * 360), mirror = Math.round(path * 120)
    const sunMoved = angle !== shadow || summer !== (white > 0)
    const decorations = event !== state.event, arc = Math.round((state.rainbow || 0) * 5)
    const level = Math.round(brightness * 3), lamps = Math.round(mains(state) * 3)
    if (decorations) shadowMap.needsUpdate = true
    if (decorations || season !== state.season) lake.refresh()
    else if (mirror !== reflection || sky !== state.weather || flash !== level || power !== lamps || bow !== arc) lake.relight()
    bow = arc
    summer = white > 0
    angle = shadow
    reflection = mirror
    sky = state.weather
    season = state.season
    event = state.event
    flash = level
    power = lamps
    return sunMoved
  }
}

export function lightScene(uniforms, scene, sun, ambient, overcast, state, camera, height, time = 0) {
  const { weather = 'clear' } = state
  const { from, to, blend, day, night, white } = daylightAt(state)
  const a = hours[from], b = hours[to]
  const cloudy = weather !== 'clear', mist = weather === 'mist'
  const rain = raining(weather), snow = weather === 'snow', storm = weather === 'thunderstorm'
  overcast.value = Number(cloudy)
  uniforms.rainbow.value = state.rainbow || 0
  uniforms.freshSnow.value = state.freshSnow || 0
  uniforms.twilight.value.set(night, white)
  const ray = uniforms.sunRay.value.lerpVectors(a.ray, b.ray, blend).normalize()
  // Let the sun set in the west. The light on the ground gradually
  // comes from the moon, or from the northern sky in a white night.
  if (night) uniforms.sunDisk.value.set(-1, .165 - .36 * night, .22 - .35 * night).normalize()
  else uniforms.sunDisk.value.copy(ray)
  uniforms.zenith.value.lerpColors(a.blue, b.blue, blend)
  uniforms.daylight.value.lerpColors(a.daylight, b.daylight, blend)
  const horizon = uniforms.horizon.value.lerpColors(cloudy ? a.clouds : a.horizon, cloudy ? b.clouds : b.horizon, blend)
  if (cloudy) {
    if (rain) horizon.multiplyScalar(0.68)
    if (snow) horizon.multiplyScalar(1.08)
    if (mist) horizon.multiplyScalar(1.12)
  }
  if (rain) uniforms.daylight.value.multiplyScalar(0.72)
  const { x, y, z } = camera.position
  const above = y - height(x, z)
  const indoors = (above < 5.6 && inShop(x, z, true)) || (y < sill + 5.6 && inSunShop(x, z)) ||
    (y < stairBay.sill + 15.5 && inStairs(x, z)) ||
    (y < datum + 4.5 && (inTicketOffice(x, z) || !!aboard(x, z))) || (!onGrocerRoof(y) && inGrocer(x, z)) ||
    shopAt(x, z)?.over(y - 0.5) === false
  uniforms.stormTime.value = storm ? time : -1
  const bolt = storm && state.lightning
  const flash = bolt ? bolt.strength : 0
  uniforms.lightning.value.set(bolt ? bolt.x : 0, 460, bolt ? bolt.z : 0, flash)
  if (storm) {
    horizon.r *= .44
    horizon.g *= .55
    horizon.b *= .7
    horizon.lerp(stormLight, .29 * flash)
    if (!indoors) {
      const light = uniforms.daylight.value
      light.r *= .66
      light.g *= .75
      light.b *= .88
      light.lerp(stormLight, .46 * flash)
    }
  }
  // Limit the optical depth at the orbit target even when the camera is
  // looking almost horizontally across town. Walk keeps the ground fog.
  const orbit = state.mode === 'aerial' && !state.target ? state.r : 0
  const range = Math.max(0, above - 12, orbit - 35)
  const near = Math.hypot(mix(a.haze, b.haze, blend), density[weather])
  const limit = mist ? 0.45 : snow ? 0.31 : rain ? 0.26 : 0.18
  const haze = near / (1 + range * near / limit)
  const lamps = mix(a.lamps, b.lamps, blend)
  uniforms.dusk.value = lamps
  // Below nought, the second number tells the windows of the town how many candles burn.
  uniforms.air.value.set(indoors ? 0 : haze, lamps * (mains(state) - candlesLit(state)), rain ? 1 : 0, night + white)
  // The same limit as in the shader of the surfaces.
  const lampsOn = uniforms.air.value.y > .1
  uniforms.windowTime.value = lampsOn ? (uniforms.windowTime.still ? 0 : time) : -1
  if (lampsOn) uniforms.streetMap.value = uniforms.streetMap.sheet
  if (uniforms.windowTime.value > 0) uniforms.profiles.value ??= uniforms.profiles.paint?.()
  uniforms.silver.value = white ? silverClouds(nightOf(Date.now() / 1000)) : 0
  scene.fog.color.copy(horizon)
  // Haze already takes the distance to the colour of the horizon on foot. Fog on top of
  // it is darker than the sky, and drew black hills on the night horizon.
  const fog = !indoors && state.mode === 'walk' ? 0 : .00031
  scene.fog.density = density[weather] ? fog : mix(fog, cloudy ? .00067 : .00041, day)
  ambient.intensity = mix(a.ambient, b.ambient, blend) * (cloudy ? 1.66 : 1)
  ambient.color.lerpColors(cloudy ? a.diffuse : a.fill, cloudy ? b.diffuse : b.fill, blend)
  // At twilight the direct shafts grow faint before moonlight takes over.
  sun.intensity = mix(a.power, b.power, blend) * (cloudy ? .213 : 1) * (1 - 2.6 * night * (1 - night))
  sun.color.lerpColors(cloudy ? a.overcast : a.sunlight, cloudy ? b.overcast : b.sunlight, blend)
  const { r, g, b: blue } = uniforms.daylight.value
  const room = uniforms.roomlight.value.set(r, g, blue, 0)
  if (indoors) {
    if (day && mains(state) < 1 && !inStairs(x, z) && !aboard(x, z) && shopAt(x, z) !== oldTower) {
      // By day a shop without power is darker than the street.
      const level = shopAt(x, z) === powerHouse && feederSupply(state) === 1 ? 1 : roomLevel(state)
      room.multiplyScalar(level)
    }
    const lit = day < 1 ? roomLight(state, x, y, z) : 0
    if (lit) {
      const now = brightness(ambient.color, ambient.intensity, sun.color, sun.intensity)
      const noon = hours.daytime
      const level = lit * brightness(noon.fill, noon.ambient, noon.sunlight, noon.power) / now
      room.set(mix(room.x, level * 1.05, 1 - day), mix(room.y, level * .985, 1 - day),
        mix(room.z, level * .87, 1 - day), 1 - day)
    }
  }
  return indoors
}
const grey = c => .3 * c.r + .55 * c.g + .15 * c.b
const brightness = (a, p, b, q) => grey(a) * p + .45 * grey(b) * q
// How bright it is where somebody stands: 1 under a lamp, 0 where only the sky gives light.
export function roomLight(state, x, y, z) {
  if (inStairs(x, z) && y < stairBay.sill + 15.5) {
    const room = Math.abs(y - stairBay.sill - flatStep * rise - 1.5) < 1.3 && flatRoom(x, z)
    if (!room) return 0
    const dim = lightLevel(state, { morning: .85, daytime: 1, evening: .42, night: .13 })
    const candle = lampNames.some(name => lamps[name].room === room && lamps[name].flame && lampOn(state, name))
    const light = lamps[room] ? lampGlow(state, room) : 0
    return mix(candle ? Math.max(dim, .4) : dim, 1, light)
  }
  const shop = shopAt(x, z)
  if (shop === oldTower) return 0
  // A train brings its own power.
  if (shop !== powerHouse) return aboard(x, z) ? 1 : mains(state)
  const zone = zoneOf(...powerHouse.coords(x, z))
  // The batteries of the substation keep one weak lamp alight in front.
  const supply = feederSupply(state)
  return zone === 'front' ? .35 + .65 * supply : Math.max(.2, supply * state[keys[zone === 'corridor' ? 0 : 1].at] || 0)
}

const stormLight = new T.Color(.75, .85, 1.1)

// A new texture format can make the software driver specialise every lit
// material again. Bind the actual sheets before the first outdoor draws.
// The clock and the sky still decide when any of these effects are seen.
export function prepareLamps({ streetMap, profiles, windowTime }) {
  streetMap.value = streetMap.sheet
  if (!windowTime.still) profiles.value ??= profiles.paint?.()
}

// The survey can run during loading or when the mist first rolls in.
export function mistOver(uniforms, survey) {
  let map, pending, since, before
  function prepare() {
    return pending ??= survey().then(land => {
      map = land
      const texture = uniforms.mistLand.value = new T.DataTexture(Uint16Array.from(land, T.DataUtils.toHalfFloat), mistCells, mistCells, T.RGFormat, T.HalfFloatType)
      texture.minFilter = texture.magFilter = T.LinearFilter
      texture.needsUpdate = true
    })
  }
  function update(state, camera, indoors, time, reduced) {
    const { mist, mistEye } = uniforms, { white } = daylightAt(state)
    const wanted = indoors || !white ? 0 : mistiness(state, true)
    if (wanted && !pending) prepare()
    if (!wanted || !map) return void mist.value.set(0, 1, 0, 0)
    if (before !== wanted) since = before === undefined ? time - 1200 : time
    before = wanted
    const { x, y, z } = camera.position, { thick, level } = mistAt(map, x, z)
    mist.value.set(.044 * wanted * white * (reduced ? 1 : Math.min(1, (time - since) / 2500)), 1 / 1.05, reduced ? 0 : time / 1000 % 20000, state.weather === 'overcast' ? 0 : 1)
    mistEye.value.set(thick, y - level)
  }
  return Object.assign(update, { prepare })
}

// The fourth component of the existing light uniform doubles as the switch.
export function beamMode(s, reduced = false) {
  if (s.mode !== 'walk' || !s.flashlight) return 0
  // Two slow interruptions, without changing the switch or the lamp upgrade.
  if (!reduced && (s.shocked > 7 || s.shocked > 3 && s.shocked <= 4)) return 0
  return 1 + (s.lightGrade ?? 0)
}

// Reconstruct the point in camera space from perspective depth. This also
// reaches the custom grass, water and tree shaders without another scene pass.
// The light and eye share an origin, so the depth test provides occlusion.
export const beam = (loose, held) => `
  uniform vec4 flashlight;
  vec3 beamLight(vec3 reflectance) {
    bool reflector = flashlight.w >= 2.;
    if (flashlight.w == 0. || gl_FragCoord.w < (reflector ? 1./50. : 1./34.)) return vec3(0.);
    vec2 slope = (gl_FragCoord.xy - flashlight.xy) * flashlight.z;
    float spread = dot(slope, slope);
    vec3 p = vec3(slope, -1.) / gl_FragCoord.w;
    float metres2 = dot(p, p);
    vec3 n = cross(dFdx(p), dFdy(p));
    float incidence = abs(dot(p,n)) * inversesqrt(max(metres2 * dot(n,n), 1.e-24));
    // Bright centre, broad feathered spill and a softer grazing angle on paths.
    float centre = exp(-17. * spread);
    float cone = .68 * centre + .32 * exp(-3.6 * spread);
    float power = cone * (1. - smoothstep(400.,1156.,metres2));
    if (reflector) {
      // A tight 50 m spot over the original beam. Keep the foreground clear of glare.
      float spot = centre * centre;
      power += 1.6 * spot * spot * smoothstep(100.,625.,metres2) * (1. - smoothstep(1369.,2500.,metres2));
      // The frosted sleeve fills the dark edges within 8 m, leaving the centre alone.
      if (flashlight.w >= 3.) power += .34 * (1. - cone) * (1. - smoothstep(9.,64.,metres2));
    }
    power *= .68 + .32 * incidence;
    ${loose ? `
      // Each stone and hollow shines on the side that faces the lamp.
      vec3 side = normalize(n) - lean;
      power *= clamp(1. + 1.5 * (abs(dot(p,side)) * inversesqrt(metres2 * dot(side,side)) - incidence), .35, 1.8);` : ''}
    power *= 4.9 / (1. + metres2 * .0065);
    vec3 bounce = max(reflectance, vec3(0.));
    return vec3(1., .92, .79) * power * (bounce + .014) / (1. + 4.8 * bounce);
  }
  uniform mat4 fires;
  float fireGlow(vec4 fire, vec3 p, vec3 n) {
    vec3 way = fire.xyz - p;
    float metres2 = dot(way, way);
    // Leaves and grass let some of it through, so nothing is quite black. It reaches round a
    // hand and comes back from the ground, and your own hand never faces the fire.
    return fire.w * max(${held ? '.5, .74 + .3' : '.04, .4 + .6'} * dot(n, way) * inversesqrt(metres2 + .0001)) / (.55 + .24 * metres2) * (1. - smoothstep(80., 300., metres2));
  }
  vec3 fireLight(vec3 reflectance) {
    if (fires[0].w == 0. || gl_FragCoord.w < 1./60.) return vec3(0.);
    vec3 p = vec3((gl_FragCoord.xy - flashlight.xy) * flashlight.z, -1.) / gl_FragCoord.w;
    vec3 n = cross(dFdx(p), dFdy(p));
    n *= inversesqrt(max(dot(n, n), 1.e-24));
    ${loose ? 'n = normalize(n - lean);' : ''}
    float power = fireGlow(fires[0], p, n) + fireGlow(fires[1], p, n);
    vec3 bounce = max(reflectance, vec3(0.));
    vec3 warm = 6.5 * power * (bounce + .006);
    return vec3(1., .47, .17) * warm / (1. + 1.5 * bounce + .7 * warm);
  }
  vec3 trainLight(vec3 reflectance) {
    if (fires[2].w == 0. || gl_FragCoord.w < 1./225.) return vec3(0.);
    vec3 p = vec3((gl_FragCoord.xy - flashlight.xy) * flashlight.z, -1.) / gl_FragCoord.w;
    vec3 ray = p - fires[2].xyz;
    float along = dot(ray, fires[3].xyz);
    float radius = .65 + .125 * max(0., along);
    vec3 offAxis = ray - along * fires[3].xyz;
    float spread = dot(offAxis, offAxis) / (radius * radius);
    float footprint = (1. - smoothstep(.02, 1., spread)) + .24 * (1. - smoothstep(.1, 3., spread));
    float throwLight = smoothstep(0., 2., along) * (1. - smoothstep(48., 80., along));
    vec3 n = cross(dFdx(p), dFdy(p));
    float incidence = -dot(ray, n) * inversesqrt(max(dot(n,n) * dot(ray,ray), 1.e-24));
    float power = fires[2].w * footprint * throwLight * clamp(.18 + 2. * incidence, 0., 1.);
    vec3 bounce = max(reflectance, vec3(0.));
    return vec3(1., .825, .55) * power * (bounce + .012) * 4. / (1. + 3. * bounce);
  }
`

// Grade the outdoor materials in linear space. The landscape uses a mix
// of custom shaders, unlit sprites and lit meshes. Apply the same optical
// depth to all three before conversion to the screen colour space.
// The mist on the ground makes every program a quarter longer, and it only ever comes on a
// light summer night. Without `misty` the programs have none, until `addMist` is called.
export function outdoorMaterials(uniforms, misty = true) {
  const seen = new Set()
  // Things added after the snapshot have no stand-in. They ask for the final
  // program on their first turn through the ordinary queue.
  let arriving
  const withMist = mat => misty || arriving?.has(mat)
  // The part of a program's key that can change while its material is in use.
  const outdoors = mat => seen.has(mat) && !mat.userData.cabin
  const variant = mat => withMist(mat) && outdoors(mat) ? '-mist' : ''
  function prepare(material) {
    for (const mat of [material].flat()) {
      if (seen.has(mat)) continue
      seen.add(mat)
      arriving?.add(mat)
      const before = mat.onBeforeCompile, key = mat.customProgramCacheKey()
      const windows = mat.userData.homeWindows
      const paving = mat.defines?.CITY_ASPHALT || mat.defines?.YARD
      const { terrain, pavement, unpaved, streetObjects, streetLens } = mat.userData
      const mapped = pavement || streetObjects
      const photo = windows !== 'atlas'
      const occupied = windows === 'house' || windows === 'atlas'
      const surface = mat.userData.cabin ? 'cabin' : windows ||
        (terrain ? 'terrain' : streetObjects ? 'props' : streetLens ? 'lens' : paving ? 'asphalt' : unpaved ? 'gravel' : pavement ? 'paths' : 'outdoor')
      // People and what they carry share the lamp of the room the walker is in. Somebody far off stands outside it.
      const held = (mat.userData.held || mat.userData.late) && (mat.isMeshLambertMaterial || mat.isMeshPhongMaterial)
      mat.customProgramCacheKey = () => key + '-weather-' + surface + (held ? '-held' : '')
      mat.onBeforeCompile = function(shader, renderer) {
        before.call(this, shader, renderer)
        const loose = isLoose(shader.fragmentShader), bareRock = shader.fragmentShader.includes('vec3 slimed(')
        shader.fragmentShader = loose ? leanFirst(beam(true, held) + shader.fragmentShader) : beam(false, held) + shader.fragmentShader
        // The train has its own interior lighting, independent of the sky.
        if (mat.userData.cabin) {
          shader.uniforms.flashlight = uniforms.flashlight
          shader.fragmentShader = shader.fragmentShader.replace('#include <colorspace_fragment>', `
            // A dark room can name the colour its things have in the light.
            gl_FragColor.rgb += beamLight(${mat.userData.bare ?? 'gl_FragColor.rgb'}) * max(1. - gl_FragColor.rgb, 0.);
            #include <colorspace_fragment>
          `)
          return
        }
        Object.assign(shader.uniforms, uniforms)
        if (terrain || paving || unpaved) shader.fragmentShader = 'uniform float freshSnow;\n' +
          shader.fragmentShader.replace('#include <lights_fragment_begin>', snowCoverGLSL + '\n#include <lights_fragment_begin>')
        const attribute = terrain ? 'streetLight' : streetLens ? 'lens' : null
        if (attribute) shader.vertexShader =
          'attribute float ' + attribute + '; varying float vLamp;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp=' + attribute + ';')
        if (windows) shader.vertexShader =
          (occupied ? residentVertex : '') +
          `attribute ${photo ? 'vec3' : 'float'} room; varying vec3 vRoom;\n` +
          shader.vertexShader.replace('#include <begin_vertex>',
            `#include <begin_vertex>\nvRoom=${photo ? 'room' : 'vec3(0.,0.,room)'};\n${occupied ? 'vResident = resident(vRoom.z);' : ''}`)
        // The ground has no room for another map in its pixels, so its corners look the mist up.
        const mist = withMist(mat)
        if (terrain && mist) shader.vertexShader = 'uniform sampler2D mistLand; uniform vec4 mist; varying vec4 vMist;\n' +
          shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
            vMist=vec4(0.);
            if(mist.x>0.){
              vec2 end=(modelMatrix*vec4(position,1.)).xz;
              vMist=vec4(texture2D(mistLand,(cameraPosition.xz+end)*.5/${2 * mistReach}.+.5).rg,texture2D(mistLand,end/${2 * mistReach}.+.5).rg);
            }`)
        shader.fragmentShader = (occupied ? residentFragment : '') + (windows ? 'varying vec3 vRoom;\n' : '') + (mist ? mistGLSL + (terrain ? 'varying vec4 vMist;\n' : 'uniform sampler2D mistLand;\n') : '') +
          (attribute ? 'varying float vLamp;\n' : '') +
          (mapped ? streetFieldGLSL : '') +
          'uniform vec4 air; uniform vec2 twilight; uniform vec3 horizon,daylight,sunRay;\n' + (held ? 'uniform vec4 roomlight;\n' : '') +
          shader.fragmentShader.replace('#include <colorspace_fragment>', `
            vec3 reflectedBeam = beamLight(gl_FragColor.rgb) + fireLight(gl_FragColor.rgb) + trainLight(gl_FragColor.rgb);
            ${held ? `
              // Between walls the light has no colour of the sunset or the moon in it.
              float walls = smoothstep(14., 9., length(vViewPosition));
              vec3 light = gl_FragColor.rgb / max(diffuseColor.rgb, .02);
              light = mix(light, vec3(dot(light, vec3(.3, .55, .15))), walls * roomlight.w);
              gl_FragColor.rgb = light * max(diffuseColor.rgb, .02) * mix(daylight, roomlight.rgb, walls);
            ` : 'gl_FragColor.rgb *= daylight;'}
            // In a light this weak the eye loses its sense for colour, for red and yellow first. Not under a lamp.
            if(twilight.y > 0.) gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(.90,1.,1.13)*dot(gl_FragColor.rgb,vec3(.16,.62,.22)), .4 * twilight.y${held ? ' * (1. - walls * roomlight.w)' : ''});
            gl_FragColor.rgb += reflectedBeam * max(1. - gl_FragColor.rgb, 0.);
            ${paving ? `
              float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
              #ifdef BARE_EARTH
                sheen *= 1. - .8 * soaked; // earth drinks the rain instead of shining
              #endif
              float damp = air.z * (1. - season.z);
              gl_FragColor.rgb = mix(gl_FragColor.rgb,gl_FragColor.rgb*.62+horizon*.37*sheen,damp);
              #if CITY_ASPHALT
                // Rain runs off the hills. Keep the wet sheen, but fade
                // standing water between grades of about 2 and 8 percent.
                float levelRoad = smoothstep(.997, .9998, abs(dot(normal, viewMatrix[1].xyz)));
                gl_FragColor.rgb = mix(gl_FragColor.rgb, horizon * (.11 + .7*sheen), damp * pools * levelRoad * .68);
              #endif
            ` : unpaved ? `
              gl_FragColor.rgb *= mix(vec3(1.), vec3(.64,.606,.562), air.z * (1. - season.z));
              ${mat.defines?.GRAVEL ? `
                if (laneWater > 0.) {
                  float sky = 1. - abs(dot(normal,normalize(vViewPosition)));
                  gl_FragColor.rgb = mix(gl_FragColor.rgb, horizon*(.18+.79*sky*sky), .87*laneWater);
                }
              ` : ''}
            ` : ''}
            ${loose && !paving ? `
              // Rain darkens sand and earth, and wet stones glint where they turn to the sky.
              float damp = air.z * (1. - LYING_SNOW) * (1. - sheltered);
              ${unpaved ? '' : 'gl_FragColor.rgb *= mix(vec3(1.), vec3(.64,.606,.562), damp * min(1., 1.6 * (stony + sandy)));'}
              gl_FragColor.rgb += horizon * .13 * damp * min(1., 1.5 * stony) * pow(1. - abs(dot(normal,normalize(vViewPosition))), 3.);
            ` : ''}
            ${bareRock ? `
              // Rain runs over bare rock, darkens it and shines where it turns to the sky.
              float film = air.z * (1. - season.z);
              gl_FragColor.rgb *= mix(vec3(1.), vec3(.6,.605,.62), film);
              gl_FragColor.rgb += horizon * .12 * film * pow(1. - abs(dot(normal,normalize(vViewPosition))), 3.);
            ` : ''}
            ${streetLens ? `
              gl_FragColor.rgb += vec3(1.65,1.17,.67)*vLamp*smoothstep(.08,.59,air.y);
            ` : ''}
            ${terrain || mapped ? `
              if(air.y>.1 && vViewPosition.z<470.){
                ${terrain ? 'float energy=vLamp;' : `
                  vec3 here=cameraPosition-vViewPosition*mat3(viewMatrix);
                  vec2 field=streetAt(here.xz);
                  float energy=field.r;
                  ${streetObjects ? `
                    float drop=field.g*127.5-16.-here.y;
                    energy*=.68*smoothstep(-.25,1.3,drop)*(1.-smoothstep(13.,22.,drop));
                  ` : ''}
                `}
                float level=energy*smoothstep(.1,1.,air.y)*(1.-smoothstep(300.,470.,vViewPosition.z));
                vec3 pool=vec3(1.,.59,.27)*(.044+.99*diffuseColor.rgb);
                gl_FragColor.rgb+=level*pool;
              }
            ` : ''}
            ${windows ? `
              ${photo ? 'float glass=1.-smoothstep(.397,.5,max(abs(vRoom.x),abs(vRoom.y)));' : ''}
              float lit = smoothstep(.98-.48*air.y,1.-.48*air.y,vRoom.z)*max(air.y,0.);
              ${occupied ? `
                // Complementing the seed keeps roughly the same number of
                // lights at each hour. Candlelight has its own clock below.
                if (vHousehold.x > 0.) {
                  float other = smoothstep(.98-.48*air.y,1.-.48*air.y,1.-vRoom.z)*air.y;
                  lit = mix(lit, other, vHousehold.x);
                }
              ` : ''}
              vec3 warmth = mix(vec3(1.,.44,.13),vec3(1.,.85,.64),fract(vRoom.z*27.));
              float pane=1.-smoothstep(.21,.54,diffuseColor.g);
              lit += .2 * step(1. + .11 * air.y, fract(vRoom.z * 53.));
              ${occupied ? `
                vec2 paneAt = ${photo ? 'vRoom.xy' : '(px - vec2(128., 96.)) / vec2(204., 138.)'};
                if (vResident.w != 0. && lit > 0. && glass > 0. && vViewPosition.z < 95.) {
                  float nearby = 1. - smoothstep(55., 95., vViewPosition.z);
                  warmth = mix(warmth, lamplight(paneAt, warmth, vRoom.z), nearby);
                  lit *= 1. - .88 * nearby * passingShadow(paneAt, vViewPosition.z, vRoom.z);
                  lit *= mix(1., curtain(paneAt), nearby * (1. - smoothstep(22., 52., vViewPosition.z)));
                }
              ` : ''}
              gl_FragColor.rgb += (air.y < 0. ? vec3(1.,.5,.16) : warmth) * lit * glass * pane * (.23 + diffuseColor.g * 1.69);
            ` : ''}
            if(air.x > 0.) {
              float depthInAir = air.x / max(gl_FragCoord.w,.00001);
              gl_FragColor.rgb = mix(gl_FragColor.rgb,horizon,1.-exp(-depthInAir*(.35+depthInAir)));
            }
            ${mist ? `if(mist.x > 0.) {
              vec3 ray = vec3((gl_FragCoord.xy-flashlight.xy)*flashlight.z,-1.)/gl_FragCoord.w*mat3(viewMatrix);
              ${terrain ? 'vec4 lands = vMist;' : `vec2 middle = (cameraPosition.xz+.5*ray.xz)/${2 * mistReach}.+.5;
              vec4 lands = vec4(texture2D(mistLand,middle).rg, texture2D(mistLand,(cameraPosition.xz+ray.xz)/${2 * mistReach}.+.5).rg);`}
              vec4 veil = groundMist(ray, lands.xy, lands.zw);
              gl_FragColor.rgb = mix(gl_FragColor.rgb, veil.rgb, veil.a);
            }` : ''}
            #include <colorspace_fragment>
          `)
      }
    }
  }
  // For whatever the scene holds while it is being built. Once `finish` has been through it, all that
  // belongs outside is known. The glow of the lamps, the rain, the snow and whatever comes later
  // must not be darkened by the night or lost in the haze like a wall.
  let complete = false
  function outside(material) {
    if (!complete) prepare(material)
  }
  function finish(scene, sky, lights, extra = []) {
    const { glows, field } = streetLighting(scene, lights, uniforms)
    scene.traverse((object) => {
      if (object.material?.userData?.terrain) terrainLight(object.geometry, field)
      if (object.material && object !== sky && object !== glows) prepare(object.material)
    })
    // Models created on approach can register a shared material in advance.
    prepare(extra)
    complete = true
  }
  // Publish the new keys once every stand-in is ready.
  function addMist() {
    const news = !misty
    misty = true
    arriving = undefined
    return news
  }
  function mistPrograms() {
    if (misty || arriving) return
    arriving = new Set()
    return {
      wanted: outdoors,
      // Both the shader and its cache key read this flag. Only the stand-in
      // may see the new value until all its programs can be drawn.
      submit(compile) {
        misty = true
        try { compile() } finally { misty = false }
      },
      enable: addMist,
    }
  }
  return { prepare, outside, outdoors, finish, variant, addMist, mistPrograms }
}

