import * as T from 'three'
import { flatDepth, flatStep, openings, rooms, screen, wallScreen } from './flatPlan.js'
import { flatRoom, halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'

const door = openings.find(o => !o.vertical && o.at === rooms.computer[3] && o.a > rooms.computer[0])
const clip = 'ir1SmG-LHmU'

// Put a set in the town. `width` and `height` are the pixels of its player,
// which stays in the DOM. Map the top-left pixel and axes to the actual plane
// of the glass, then apply the walking camera's perspective.
function place(plan, width, height, fade) {
  const [x, z] = stairPoint(halfWidth + plan.x, -flatDepth - plan.d)
  const y = stairBay.sill + flatStep * rise + plan.y
  const glass = new T.Matrix4().makeRotationY(-stairBay.angle - (plan.faces === '-x' ? Math.PI / 2 : 0)).setPosition(x, y, z)
  const pixels = glass.clone().multiply(new T.Matrix4().set(
    plan.width / width, 0, 0, -plan.width / 2,
    0, -plan.height / height, 0, plan.height / 2,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ))
  // A friend can stand in front of either side of a wide picture.
  const across = plan.width > 1 ? [0, -0.3, 0.3] : [0]
  const spots = across.map(q => new T.Vector3(q * plan.width, 0, 0).applyMatrix4(glass))
  return { ...plan, width, height, wide: plan.width, tall: plan.height, corner: plan.width > 1 ? 0.003 : 0.021, fade, at: { x, y, z }, glass, pixels, spots }
}
export const sets = { study: place(screen, 640, 480, 0.24), lounge: place(wallScreen, 960, 540, 0.12) }

const inRoom = (s, room) => s.mode === 'walk' && s.stairStep === flatStep && flatRoom(s.x, s.z) === room
export const inStudy = s => inRoom(s, 'computer')

function sight(s, set) {
  const p = stairLocal(s.x, s.z)
  if (!p) return
  const u = p[0] - halfWidth, d = -p[1] - flatDepth
  if (set === sets.lounge) return u < set.x - 0.2 ? { dx: set.x - u, dd: set.d - d } : undefined
  if (d >= screen.d) return
  const dx = screen.x - u, dd = screen.d - d
  // The open door blocks the view until you step past it.
  if (u < door.hinge && d + dd * (door.hinge - u) / dx > door.at - (door.b - door.a)) return
  return { dx, dd }
}

// The name of the set within reach. The one in the living room has a remote
// control, so it also answers from the sofa, but only when looked at.
export function nearTV(s) {
  const heading = -s.yaw - stairBay.angle
  if (inRoom(s, 'living')) {
    const set = sets.lounge, line = sight(s, set), ahead = Math.sin(heading)
    if (!line || ahead < 0.35 || Math.hypot(line.dx, line.dd) > 4.4) return
    const reach = line.dx / ahead, eye = s.seat ? 1.31 : 1.62 - (s.crouch || 0)
    const across = reach * Math.cos(heading) - line.dd, up = eye - reach * Math.tan(s.pitch || 0) - set.y
    return Math.abs(across) < set.wide / 2 + 0.12 && Math.abs(up) < set.tall / 2 + 0.16 ? 'lounge' : undefined
  }
  if (!inStudy(s) || s.seat) return
  const line = sight(s, sets.study)
  if (!line) return
  const { dx, dd } = line
  const distance = Math.hypot(dx, dd)
  if (distance <= 2.35 && dx * Math.sin(heading) + dd * Math.cos(heading) > distance * 0.68) return 'study'
}

export function tvProjection(camera, w, h, { pixels, width, height } = sets.study) {
  const m = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(pixels)
  const e = m.elements
  // An edge crossing the camera plane would wrap the iframe across the room.
  if (e[15] + Math.min(0, width * e[3]) + Math.min(0, height * e[7]) <= camera.near) return
  // Convert clip space to CSS pixels. Preserve perspective division but
  // flatten depth so the page's stacking order still applies.
  for (const i of [0, 4, 12]) {
    e[i] = (e[i] + e[i + 3]) * w / 2
    e[i + 1] = (e[i + 3] - e[i + 1]) * h / 2
    e[i + 2] = 0
  }
  e[8] = e[9] = e[11] = 0
  e[10] = 1
  return m
}

// Fit the whole image inside the curved glass, retaining the source aspect.
// The unlit glass remains visible at the edges of a letterboxed picture.
export function picture(video, { wide, tall, corner, glass } = sets.study, map = new T.VideoTexture(video)) {
  const aspect = video.videoWidth / video.videoHeight
  const w = Math.min(wide, tall * aspect)
  const h = Math.min(tall, wide / aspect)
  const face = new T.Shape(), r = Math.min(corner, w / 4, h / 4)
  const a = w / 2, b = h / 2
  face.moveTo(-a + r, -b)
  face.lineTo(a - r, -b).quadraticCurveTo(a, -b, a, -b + r)
  face.lineTo(a, b - r).quadraticCurveTo(a, b, a - r, b)
  face.lineTo(-a + r, b).quadraticCurveTo(-a, b, -a, b - r)
  face.lineTo(-a, -b + r).quadraticCurveTo(-a, -b, -a + r, -b)
  const geometry = new T.ShapeGeometry(face, 5)
  const { position, uv } = geometry.attributes
  for (let i = 0; i < position.count; i++)
    uv.setXY(i, position.getX(i) / w + 0.5, position.getY(i) / h + 0.5)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map, toneMapped: false, fog: false }))
  mesh.applyMatrix4(glass)
  mesh.translateZ(0.002)
  return mesh
}

// Snow on the glass, for a tape that will not play.
const flakes = [96, 72], snowing = 1700
function snowPicture(set) {
  const [w, h] = flakes, pixels = new Uint8Array(4 * w * h)
  return picture({ videoWidth: 4, videoHeight: 3 }, set, new T.DataTexture(pixels, w, h))
}
function snowfall({ material: { map } }) {
  const { data } = map.image
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = 20 + 170 * Math.random() ** 2
    data[i + 3] = 255
  }
  map.needsUpdate = true
}

// Load the official API only when the embedded channel is actually in view.
// Standalone editions never contact YouTube.
let api
function youtube() {
  if (window.YT?.Player) return Promise.resolve(window.YT)
  return api ??= new Promise(resolve => {
    const script = document.createElement('script')
    window.onYouTubeIframeAPIReady = () => resolve(window.YT)
    script.src = 'https://www.youtube.com/iframe_api'
    script.onerror = () => {
      api = null
      resolve(null) // The embed can still loop without clock correction.
    }
    document.head.append(script)
  })
}

export function loopOffset(elapsed, duration, current) {
  if (!(duration > 0 && Number.isFinite(duration))) return
  const target = (elapsed / 1000) % duration
  const gap = Math.abs(current - target)
  // A frame on either side of the loop seam is already in sync.
  if (Math.min(gap, duration - gap) > 0.75) return target
}

// The programme starts once the middle of the glass is in view.
export function facing(projection, w, h, { width, height } = sets.study) {
  if (!projection) return false
  const { x, y } = new T.Vector3(width / 2, height / 2, 0).applyMatrix4(projection)
  return x >= 0 && x <= w && y >= 0 && y <= h
}

// The browser player has no WebGL depth buffer. Test the same view ray
// against the animated visitors before putting it on the glass.
export function blockedByVisitor(camera, visitors, { spots } = sets.study) {
  return spots.some(spot => {
    const direction = spot.clone().sub(camera.position)
    const distance = direction.length()
    const ray = new T.Raycaster(camera.position, direction.normalize(), camera.near, distance)
    return visitors.some(model => model.visible && ray.intersectObject(model).some(hit => hit.object.visible))
  })
}

// Every set has its own switch, clock and tape.
export function televisions(scene, camera) {
  const each = Object.fromEntries(Object.entries(sets).map(([name, set]) => [name, television(scene, camera, set)]))
  const all = Object.values(each)
  return {
    ...each,
    get on() { return all.some(tv => tv.on) },
    get needsFrame() { return all.some(tv => tv.needsFrame) },
    update(...how) { for (const tv of all) tv.update(...how) },
    project(...view) { for (const tv of all) tv.project(...view) },
    unload() { for (const tv of all) tv.unload() },
  }
}

function television(scene, camera, set) {
  let started = null, view, frame, player, channel, video, tube, fileURL, presented
  let nextCheck = 0, lastVolume, snow = null, snowUntil = 0
  let source = window.bundledAssets?.['local/tape.mp4'] || (window.localViews?.length && './local/tape.mp4')
  const online = !window.bundledAssets && /^https?:$/.test(location.protocol)
  const elapsed = () => started === null ? null : Math.max(0, performance.now() - started)

  function clear() {
    if (!snow) return
    snow.removeFromParent()
    snow.material.map.dispose()
    snow.material.dispose()
    snow.geometry.dispose()
    snow = null
  }
  function unload() {
    clear()
    channel?.destroy()
    view?.remove()
    player = channel = view = frame = null
    lastVolume = undefined
    if (!video) return
    video.onerror = video.onloadeddata = null
    video.pause()
    if (tube) {
      tube.removeFromParent()
      tube.material.map.dispose()
      tube.material.dispose()
      tube.geometry.dispose()
      tube = null
    }
    video.removeAttribute('src')
    video.load()
    video = null
    if (fileURL) URL.revokeObjectURL(fileURL)
    fileURL = null
  }

  function power(ms) {
    if (ms !== null && started === null) nextCheck = 0
    started = ms === null ? null : performance.now() - ms
    if (started === null) unload()
  }

  // Correct startup delay, stalls and accumulated loop drift. Don't seek
  // during buffering, or a slow connection could get stuck reloading.
  function align() {
    if (started === null || performance.now() < nextCheck) return
    if (player?.getPlayerState() === 1) {
      const at = loopOffset(elapsed(), player.getDuration(), player.getCurrentTime())
      if (at !== undefined) player.seekTo(at, true)
    } else if (video?.readyState >= 2 && !video.seeking) {
      const at = loopOffset(elapsed(), video.duration, video.currentTime)
      if (at !== undefined) video.currentTime = at
    } else return
    nextCheck = performance.now() + 3000
  }

  function tune() {
    const embed = frame = document.createElement('iframe')
    embed.title = 'The House of Tomorrow'
    embed.className = 'tvScreen'
    embed.width = set.width
    embed.height = set.height
    embed.allow = 'autoplay; encrypted-media'
    embed.referrerPolicy = 'strict-origin-when-cross-origin'
    embed.tabIndex = -1
    // YouTube requires a single-item playlist to repeat one clip.
    embed.src = 'https://www.youtube-nocookie.com/embed/' + clip +
      '?playsinline=1&controls=0&fs=0&disablekb=1&iv_load_policy=3&rel=0&loop=1&playlist=' + clip +
      '&autoplay=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin)
    // The player can lie far outside the screen while you look away. Clip it,
    // or a phone would widen the page to make room.
    view = document.createElement('div')
    view.className = 'tvView'
    view.append(embed)
    document.body.append(view)
    youtube().then(YT => {
      if (!YT || frame !== embed) return
      channel = new YT.Player(embed, {
        host: 'https://www.youtube-nocookie.com',
        events: {
          onReady({ target }) {
            if (frame !== embed) return
            player = target
            nextCheck = 0
          },
          onAutoplayBlocked({ target }) {
            if (frame !== embed || target.isMuted()) return
            target.mute()
            target.playVideo()
          },
        },
      })
    })
  }

  function playTape(failed) {
    const tape = video = document.createElement('video')
    tape.playsInline = tape.loop = true
    tape.onloadeddata = () => {
      if (tape !== video || tube) return
      if (!tape.videoWidth) return fail()
      tube = picture(tape, set)
      presented = -1
      nextCheck = 0
      scene.add(tube)
    }
    function fail() {
      if (video !== tape) return
      source = null
      unload()
      snow = snowPicture(set)
      snowfall(snow)
      snowUntil = performance.now() + snowing
      scene.add(snow)
      failed(set.at)
    }
    tape.onerror = fail
    if (typeof source !== 'string') fileURL = URL.createObjectURL(source)
    tape.src = fileURL || source
    tape.play().catch(fail)
  }

  // Keep the shared clock running while away, but release the decoder and
  // audio outside the room. Returning viewers join the current loop.
  function update(s, muted, failed) {
    if (started === null) return
    if (!inRoom(s, set.room) || document.hidden) {
      if (video || frame || snow) unload()
      return
    }
    if (snow) {
      if (performance.now() < snowUntil) return snowfall(snow)
      clear()
    }
    if (!frame && !video && source) playTape(failed)
    const distance = Math.hypot(s.x - set.at.x, s.z - set.at.z)
    const volume = muted ? 0 : Math.round(55 / (1 + set.fade * distance * distance))
    if (video) video.volume = volume / 100
    if (player && lastVolume !== volume) {
      player.setVolume(volume)
      lastVolume = volume
    }
    align()
  }

  function project(s, visitors) {
    if (tube) presented = tube.material.map.version
    if (started === null || source || snow || !online || !inRoom(s, set.room) || document.hidden) return
    const projection = sight(s, set) && tvProjection(camera, innerWidth, innerHeight, set)
    const clear = projection && !(visitors.length && blockedByVisitor(camera, visitors, set))
    if (!frame) {
      if (!clear || !facing(projection, innerWidth, innerHeight, set)) return
      tune()
    }
    // The picture stays on the set. Turn away and it leaves the screen with
    // the set, but it isn't hidden or paused, so the programme goes on.
    frame.style.transform = clear ? 'matrix3d(' + projection.elements.join(',') + ')' : 'translateX(-200vw)'
  }

  return {
    power, project, update, unload,
    insert(file) { unload(); source = file },
    get elapsed() { return elapsed() },
    get on() { return started !== null },
    get needsTape() { return !source && !online },
    get needsFrame() {
      return !!snow || !!tube && (!video.requestVideoFrameCallback || tube.material.map.version !== presented)
    },
  }
}
