import { bounds } from './walk.js'
import { skies, periods } from './conditions.js'

// One invite, two walkers. The server sees a random routing ID. The second
// half of the invite is checked over the data channel before sending a pose.
const ticket = /^K1-([a-f0-9]{32})-([a-f0-9]{32})$/
const nonce = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(16)), (n) => n.toString(16).padStart(2, '0')).join('')
export function invitation(text) {
  const code = text.trim().split('#together=').at(-1)
  const parts = ticket.exec(code)
  return parts && { code, id: 'kuz1-' + parts[1], key: parts[2] }
}
export function inviteText(base, code) {
  const url = new URL(base)
  if (!['https:', 'http:'].includes(url.protocol)) return code
  url.search = ''
  url.username = url.password = ''
  url.hash = 'together=' + code
  return url.href
}
const round = (n) => Math.round(n * 1000) / 1000
export function position(s, player) {
  return {
    x: round(s.x),
    z: round(s.z),
    y: round(player.surface(s.x, s.z) + s.jump),
    yaw: round(Math.atan2(Math.sin(s.yaw), Math.cos(s.yaw))),
    pitch: round(s.pitch),
    crouch: round(s.crouch),
    ...(s.seat && { seatYaw: round(s.seat.yaw) }),
    ...(s.snowball && { snowball: true }),
    depth: round(s.immersion),
    upper: !!s.sunUpper,
    roof: player.onRoof,
    jumping: !s.onShoulders && s.jump > 0.03,
    ...(s.onShoulders && { onShoulders: true }),
    ...(s.flip && s.jump > 0.03 && { flip: round(s.flip) }),
    swimming: !!s.swimming,
    climbing: player.climbing,
  }
}
export function readPosition(raw) {
  if (typeof raw !== 'string' || raw.length > 340) return
  let p
  try {
    p = JSON.parse(raw)
  } catch {
    return
  }
  if (!p || typeof p !== 'object') return
  const inside = (v, a, b) => Number.isFinite(v) && v >= a && v <= b
  if (
    !inside(p.x, bounds.west, bounds.east) ||
    !inside(p.z, bounds.north, bounds.south) ||
    !inside(p.y, -50, 300) ||
    !inside(p.yaw, -3.142, 3.142) ||
    !inside(p.pitch, -1.6, 1.6) ||
    !inside(p.depth, 0, 1.001) ||
    !inside(p.crouch, 0, 0.68) ||
    (p.onShoulders !== undefined && (p.onShoulders !== true || p.jumping || p.swimming || p.climbing || p.seatYaw != null)) ||
    (p.flip !== undefined && (!inside(p.flip, 0, 1) || !p.jumping || p.swimming || p.climbing)) ||
    (p.seatYaw !== undefined && (!inside(p.seatYaw, -3.142, 3.142) || p.swimming || p.climbing || p.jumping)) ||
    !['upper', 'roof', 'jumping', 'swimming', 'climbing'].every((k) => typeof p[k] === 'boolean')
  )
    return
  const { x, y, z, yaw, pitch, crouch, depth, upper, roof, jumping, swimming, climbing } = p
  const pose = { x, y, z, yaw, pitch, crouch, depth, upper, roof, jumping, swimming, climbing }
  if (p.seatYaw !== undefined) pose.seatYaw = p.seatYaw
  if (p.snowball === true) pose.snowball = true
  if (p.onShoulders) pose.onShoulders = true
  if (p.flip) pose.flip = p.flip
  return pose
}

// Guests send just the settings they edited. The host merges them in arrival
// order and sends a complete snapshot, so concurrent edits to different
// controls survive and both browsers agree on the final result.
const settings = new Map([
  ['season', [0, 1, 2, 3]],
  ['weather', skies],
  ['timeOfDay', periods],
])
function readConditionsMessage(text, full) {
  let changes
  try {
    changes = JSON.parse(text)
  } catch {
    return
  }
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) return
  const keys = Object.keys(changes)
  if (!keys.length || (full && keys.length !== settings.size)) return
  if (keys.every(k => settings.get(k)?.includes(changes[k]))) return changes
}

// Only an explicit host or join gesture creates a Peer. A connected pair can
// continue walking while the signalling service is temporarily unreachable.
export function walkParty({ makePeer, loadPeer, sample, receive, changed, onWave, onThrow, conditions, onConditions }) {
  let room = null
  const canSend = (link) => link?.open && (link.dataChannel?.bufferedAmount ?? 0) <= 4096
  function end(reason = 'idle', notify = true) {
    const r = room
    room = null
    if (r) {
      clearInterval(r.timer)
      if (notify && r.link?.open) r.link.send('bye')
      r.peer?.destroy()
    }
    changed(reason, null)
  }
  async function start(code) {
    end()
    const host = !code
    const pass = invitation(code || 'K1-' + nonce() + '-' + nonce())
    if (!pass) return end('invalid')
    const r = (room = { host, pass, ready: false, started: Date.now(), lastSend: 0, lastTry: 0, lastSeen: 0 })
    function status(kind) {
      if (room !== r) return
      r.state = kind
      changed(kind, host ? pass.code : null)
    }
    status('connecting')
    let peer
    try {
      if (!makePeer) makePeer = await loadPeer()
      if (room !== r) return
      peer = r.peer = makePeer(host ? pass.id : 'guest-' + nonce())
    } catch {
      if (room === r) end('offline')
      return
    }
    const active = () => room === r
    function dropped(conn, reason = 'lost') {
      if (!active() || conn !== r.link) return
      r.link = null
      r.lastPose = null
      conn.close()
      if (host) {
        r.started = Date.now()
        status(peer.open ? 'waiting' : 'connecting')
      } else end(reason, false)
    }
    function attach(conn) {
      if (!active() || conn.serialization !== 'raw') {
        conn.close()
        return
      }
      let authenticated = false,
        rejected = false
      const timeout = setTimeout(() => {
        if (!authenticated) conn.close()
      }, 15000)
      function reject(reason) {
        rejected = true
        if (conn.open) conn.send(reason)
        setTimeout(() => conn.close(), 200)
      }
      conn.on('open', () => {
        if (!active()) return conn.close()
        if (!host) conn.send('join ' + pass.key)
      })
      conn.on('data', (data) => {
        if (!active() || rejected || !conn.open || typeof data !== 'string' || data.length > 340) return
        if (!authenticated) {
          if (host) {
            if (data !== 'join ' + pass.key) return reject('invalid')
            if (r.link) return reject('full')
            conn.send('welcome')
          } else if (data !== 'welcome') {
            return end(data === 'full' ? 'full' : 'invalid', false)
          }
          authenticated = true
          clearTimeout(timeout)
          r.ready = false
          r.link = conn
          r.lastSeen = Date.now()
          r.lastSend = 0
          r.lastPose = null
          r.sendConditions = host
          r.edits = null
          status('connected')
          if (host) pump()
          return
        }
        if (conn !== r.link) return
        if (data === 'bye') return dropped(conn, 'ended')
        if (data.startsWith('sky ')) {
          // The host sends the initial conditions before the spawn pose, so
          // the guest's terrain already knows whether lakes are frozen.
          if (!onConditions || (host && !r.ready)) return
          const changes = readConditionsMessage(data.slice(4), !host)
          if (!changes) return
          onConditions(changes)
          if (host) r.sendConditions = true
          return
        }
        // A gesture is a one-shot event, never part of the saved pose or heartbeat.
        if (data === 'wave') {
          if (r.ready) onWave?.()
          return
        }
        if (data.startsWith('throw ')) {
          const origin = r.ready && readPosition(data.slice(6))
          if (origin && Date.now() >= (r.nextThrow ?? 0)) {
            r.nextThrow = Date.now() + 140
            onThrow?.(origin)
          }
          return
        }
        const pose = readPosition(data)
        if (!pose) return
        r.lastSeen = Date.now()
        const first = !r.ready
        r.ready = true
        receive(pose, !host && first)
        if (first && !host) pump()
      })
      function closed() {
        clearTimeout(timeout)
        if (!active()) return
        if (!host && !authenticated) end('lost', false)
        else dropped(conn)
      }
      conn.on('error', closed)
      conn.on('close', closed)
    }
    function pump() {
      if (!active()) return
      const now = Date.now()
      if (r.link) {
        if (now - r.lastSeen > (r.ready ? 35000 : 15000)) return dropped(r.link)
        if (!host && !r.ready) return
        if (!canSend(r.link)) return
        if (host && r.sendConditions && conditions) {
          const { season, weather, timeOfDay } = conditions()
          r.link.send('sky ' + JSON.stringify({ season, weather, timeOfDay }))
          r.sendConditions = false
        }
        const pose = sample()
        if (!pose) return
        const message = JSON.stringify(pose)
        if (message !== r.lastPose || now - r.lastSend > 1900) {
          r.link.send(message)
          r.lastSend = now
          r.lastPose = message
        }
        // Even if the channel was backed up on join, the guest's first pose
        // must reach the host before any edits.
        if (!host && r.edits) {
          r.link.send('sky ' + JSON.stringify(r.edits))
          r.edits = null
        }
      } else if (r.state === 'connecting' && now - r.started > 24000) return end('offline')
      if (peer.disconnected && !peer.destroyed && now - r.lastTry > 4000) {
        r.lastTry = now
        try {
          peer.reconnect()
        } catch {
          if (!r.link) end('offline')
        }
      }
    }
    peer.on('open', () => {
      if (!active() || r.link) return
      if (host) status('waiting')
      else if (!r.dialing) {
        r.dialing = true
        attach(peer.connect(pass.id, { serialization: 'raw', reliable: true }))
      }
    })
    peer.on('connection', (conn) => (host ? attach(conn) : conn.close()))
    peer.on('call', (call) => call.close())
    peer.on('error', (err) => {
      if (!active() || r.link) return
      if (host && err.type === 'network' && r.state === 'waiting') return
      end(err.type === 'peer-unavailable' ? 'expired' : 'offline')
    })
    peer.on('disconnected', () => {
      if (!active() || r.link || r.state === 'connecting') return
      r.started = Date.now()
      status('connecting')
    })
    peer.on('close', () => {
      if (active()) end('lost', false)
    })
    r.timer = setInterval(pump, 80)
  }
  return {
    start,
    leave: () => end(),
    changeCondition(key, value) {
      if (!room?.link || (!room.host && !room.ready) || !settings.get(key)?.includes(value)) return
      if (room.host) room.sendConditions = true
      else room.edits = { ...room.edits, [key]: value }
    },
    throwSnowball() {
      if (room?.ready && canSend(room.link)) room.link.send('throw ' + JSON.stringify(sample()))
    },
    wave() {
      if (room?.ready && canSend(room.link)) room.link.send('wave')
    },
    get active() {
      return !!room
    },
  }
}
