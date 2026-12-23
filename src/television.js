import * as T from 'three'
import { flatDepth, flatStep, openings, rooms, screen } from './flatPlan.js'
import { flatRoom, halfWidth, rise, stairBay, stairLocal, stairPoint } from './stairPlan.js'

const door = openings.find(o => !o.vertical && o.at === rooms.computer[3] && o.a > rooms.computer[0])
const clip = 'ir1SmG-LHmU'
const width = 640, height = 480
const [x, z] = stairPoint(halfWidth + screen.x, -flatDepth - screen.d)
const y = stairBay.sill + flatStep * rise + screen.y
const glass = new T.Matrix4().makeRotationY(-stairBay.angle).setPosition(x, y, z)

export function inStudy(s) {
  return s.mode === 'walk' && s.stairStep === flatStep && flatRoom(s.x, s.z) === 'computer'
}

function sight(s) {
  const p = stairLocal(s.x, s.z)
  if (!p) return
  const u = p[0] - halfWidth, d = -p[1] - flatDepth
  if (d >= screen.d) return
  const dx = screen.x - u, dd = screen.d - d
  // The open door blocks the view until you step past it.
  if (u < door.hinge && d + dd * (door.hinge - u) / dx > door.at - (door.b - door.a)) return
  return { dx, dd }
}

export function nearTV(s) {
  if (!inStudy(s) || s.seat) return false
  const line = sight(s)
  if (!line) return false
  const { dx, dd } = line
  const distance = Math.hypot(dx, dd), heading = -s.yaw - stairBay.angle
  return distance <= 2.35 && dx * Math.sin(heading) + dd * Math.cos(heading) > distance * 0.68
}

// The cross-origin player stays in the DOM. Map its top-left pixel and axes
// to the actual CRT plane, then apply the walking camera's perspective.
const pixels = glass.clone().multiply(new T.Matrix4().set(
  screen.width / width, 0, 0, -screen.width / 2,
  0, -screen.height / height, 0, screen.height / 2,
  0, 0, 1, 0,
  0, 0, 0, 1,
))

export function tvProjection(camera, w, h) {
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
export function picture(video) {
  const aspect = video.videoWidth / video.videoHeight
  const w = Math.min(screen.width, screen.height * aspect)
  const h = Math.min(screen.height, screen.width / aspect)
  const face = new T.Shape(), r = Math.min(0.021, w / 4, h / 4)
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
  const map = new T.VideoTexture(video)
  map.colorSpace = T.SRGBColorSpace
  const mesh = new T.Mesh(geometry, new T.MeshBasicMaterial({ map, toneMapped: false, fog: false }))
  mesh.applyMatrix4(glass)
  mesh.translateZ(0.002)
  return mesh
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

// The picture belongs on the glass while the middle of it is in view. Ask for
// a little more on the way back, so that it doesn't flicker at the edge.
export function onGlass(projection, w, h, away) {
  if (!projection) return false
  const { x, y } = new T.Vector3(width / 2, height / 2, 0).applyMatrix4(projection), edge = away ? 0.03 * Math.min(w, h) : 0
  return x >= edge && x <= w - edge && y >= edge && y <= h - edge
}

// The browser player has no WebGL depth buffer. Test the same view ray
// against the animated visitors before putting it on the glass.
export function blockedByVisitor(camera, visitors) {
  const direction = new T.Vector3(x, y, z).sub(camera.position)
  const distance = direction.length()
  const ray = new T.Raycaster(camera.position, direction.normalize(), camera.near, distance)
  return visitors.some(model => model.visible && ray.intersectObject(model).some(hit => hit.object.visible))
}

export function television(scene, camera) {
  let started = null, frame, player, channel, video, tube, fileURL, presented
  let nextCheck = 0, lastVolume, moved = 0
  let source = window.bundledAssets?.['local/tape.mp4'] || (window.localViews?.length && './local/tape.mp4')
  const online = !window.bundledAssets && /^https?:$/.test(location.protocol)
  const elapsed = () => started === null ? null : Math.max(0, performance.now() - started)

  function unload() {
    channel?.destroy()
    frame?.remove()
    player = channel = frame = null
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
    embed.width = width
    embed.height = height
    embed.allow = 'autoplay; encrypted-media'
    embed.referrerPolicy = 'strict-origin-when-cross-origin'
    embed.tabIndex = -1
    // YouTube requires a single-item playlist to repeat one clip.
    embed.src = 'https://www.youtube-nocookie.com/embed/' + clip +
      '?playsinline=1&controls=0&fs=0&disablekb=1&iv_load_policy=3&rel=0&loop=1&playlist=' + clip +
      '&autoplay=1&enablejsapi=1&origin=' + encodeURIComponent(location.origin)
    document.body.append(embed)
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
      tube = picture(tape)
      presented = -1
      nextCheck = 0
      scene.add(tube)
    }
    function fail() {
      if (video !== tape) return
      source = null
      unload()
      failed()
    }
    tape.onerror = fail
    if (typeof source !== 'string') fileURL = URL.createObjectURL(source)
    tape.src = fileURL || source
    tape.play().catch(fail)
  }

  // Keep the shared clock running while away, but release the decoder and
  // audio outside the study. Returning viewers join the current loop.
  function update(s, muted, failed) {
    if (started === null) return
    if (!inStudy(s) || document.hidden) {
      if (video || frame) unload()
      return
    }
    if (!frame && !video && source) playTape(failed)
    const distance = Math.hypot(s.x - x, s.z - z)
    const volume = muted ? 0 : Math.round(55 / (1 + 0.24 * distance * distance))
    if (video) video.volume = volume / 100
    if (player && lastVolume !== volume) {
      player.setVolume(volume)
      lastVolume = volume
    }
    align()
  }

  function project(s, visitors) {
    if (tube) presented = tube.material.map.version
    if (started === null || source || !online || !inStudy(s) || document.hidden) return
    const projection = sight(s) && tvProjection(camera, innerWidth, innerHeight)
    const beside = !!frame?.classList.contains('beside')
    const inView = onGlass(projection, innerWidth, innerHeight, beside) && !(visitors.length && blockedByVisitor(camera, visitors))
    if (!frame) {
      if (!inView) return
      tune()
    }
    // Look away and the programme goes on in a small picture at the side of
    // the screen. YouTube doesn't let a player run while it can't be seen.
    if (beside === inView && (!beside || performance.now() - moved > 350)) {
      frame.classList.toggle('beside', !inView)
      moved = performance.now()
    }
    frame.style.transform = frame.classList.contains('beside') ? '' : 'matrix3d(' + projection.elements.join(',') + ')'
  }

  return {
    power, project, update, unload,
    insert(file) { unload(); source = file },
    get elapsed() { return elapsed() },
    get on() { return started !== null },
    get beside() { return !!frame?.classList.contains('beside') },
    get needsTape() { return !source && !online },
    get needsFrame() {
      return !!tube && (!video.requestVideoFrameCallback || tube.material.map.version !== presented)
    },
  }
}
