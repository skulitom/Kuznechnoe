// Balls of snow that are rolled along the ground, and the snowmen people build
// of them. A `heap` is one ball or up to three on top of each other, the lowest
// first. Everybody has the same list, and the host has the last word on it.
const { sin, cos, hypot, abs, min, max, sqrt, atan2, PI } = Math

// Radii in metres: a snowball patted into a lump, the biggest that still rolls,
// and what one person and two people can lift.
export const smallest = .13, largest = .52, alone = .3, both = .43
export const most = 14, tall = 3
// How far the middle of somebody pushing is from the skin of the ball.
export const arms = .38
// The snow under a ball sticks to it, less and less for its size as it grows.
export const grown = (r, metres) => min(largest, max(r, sqrt(r * r + .0095 * metres)))
// How fast one walks behind it, as a part of the usual pace.
export const pace = (r, crew = 1) => min(.8, (.92 - 1.3 * r) * (crew > 1 ? 1.5 : 1))
export const liftable = (r, crew = 1) => r <= (crew > 1 ? both : alone)
export const goesOn = (below, r) => r <= below * .93

// How high the middle of each ball is above the snow. They press into each other.
export function centres(balls) {
  const up = []
  balls.forEach((r, i) => up.push(i ? up[i - 1] + .86 * balls[i - 1] + .84 * r : .9 * r))
  return up
}
export const height = balls => centres(balls).at(-1) + balls.at(-1)

// What goes on a snowman. Each is one digit in a message, so new ones go last.
export const hats = ['', 'ledyanka', 'tarelka']
export const dots = ['', 'blueberries', 'lingonberries', 'burs', 'rezistory']
export const worn = ['arms', 'nose', 'eyes', 'buttons', 'hat']
const limits = { arms: 2, nose: 1, eyes: dots.length - 1, buttons: dots.length - 1, hat: hats.length - 1 }
// How many berries or burs make two eyes and three buttons. Resistors come in a bunch.
export const pieces = { eyes: 2, buttons: 3 }
export const bareOf = heap => worn.every(part => !heap[part])
export const finished = heap => heap.balls.length === tall && heap.arms === 2 && !!heap.nose && !!heap.eyes
// Where something in the hand would go, and as which kind of it.
export function fitting(heap, item) {
  if (heap.balls.length < 2 || !item) return
  if (item === 'sticks') return heap.arms < 2 ? ['arms', heap.arms + 1] : undefined
  if (item === 'carrot') return heap.nose ? undefined : ['nose', 1]
  const hat = hats.indexOf(item), dot = dots.indexOf(item)
  if (hat > 0) return heap.hat ? undefined : ['hat', hat]
  if (dot > 0) return !heap.eyes ? ['eyes', dot] : !heap.buttons ? ['buttons', dot] : undefined
}
export const thing = (part, kind) => part === 'arms' ? 'sticks' : part === 'nose' ? 'carrot' : part === 'hat' ? hats[kind] : dots[kind]

// Places on a snowman in its own directions: to its left as we see it, up, and
// out of its face. The coat with the arms and buttons is the ball under the head.
export function spots(heap) {
  const { balls } = heap, up = centres(balls), head = balls.length - 1, coat = max(0, head - 1), r = balls[head], R = balls[coat]
  const on = (i, around, above, out = 1) => {
    const far = balls[i] * out
    return [far * sin(around) * cos(above), up[i] + far * sin(above), far * cos(around) * cos(above)]
  }
  return {
    arms: [on(coat, -1.45, .42, .94), on(coat, 1.45, .42, .94)],
    nose: [on(head, 0, .02, .97)],
    eyes: [on(head, -.36, .32), on(head, .36, .32)],
    buttons: [.5, .14, -.22].map(a => on(coat, 0, head ? a : a - .2)),
    hat: [[0, up[head] + .985 * r, 0]],
    head: [0, up[head], 0], r, R,
  }
}
// From there to the world. It looks the way that somebody with this yaw would.
export const placed = ({ x, z, yaw }, y, [u, v, w]) => ({ x: x - u * cos(yaw) - w * sin(yaw), y: y + v, z: z + u * sin(yaw) - w * cos(yaw) })

// ---- The list, and what one person can do to it ----
export const loose = heap => heap.balls.length === 1
export const heldBy = (list, slot) => list.find(h => h.by[0] === slot || h.by[1] === slot)
export const crewOf = heap => (heap.by[0] >= 0) + (heap.by[1] >= 0)
const fresh = (id, x, z, r, yaw = 0) => ({ id, x, z, yaw, balls: [r], by: [-1, -1], tip: 0, arms: 0, nose: 0, eyes: 0, buttons: 0, hat: 0 })
export const tips = 3

function nextId(list) {
  let id = 1
  while (list.some(h => h.id === id)) id++
  return id
}
// The oldest ball that nobody made anything of goes first, then the oldest snowman.
function makeRoom(list) {
  while (list.length >= most) {
    const i = list.findIndex(h => loose(h) && !crewOf(h)), j = list.findIndex(h => !crewOf(h))
    list.splice(i >= 0 ? i : max(0, j), 1)
  }
}
const away = (list, heap) => list.splice(list.indexOf(heap), 1)
// Whoever pushes alone after the other has let go does the steering.
export function letGo(heap, slot) {
  heap.by = heap.by[0] === slot ? [heap.by[1], -1] : [heap.by[0], -1]
}

// `deed` is an action and what it is about, by somebody who is number `slot`.
// Returns the heap that has changed, or nothing if it can't be done.
export function apply(list, deed, slot) {
  const { act, id } = deed, heap = list.find(h => h.id === id), mine = heldBy(list, slot)
  if (act === 'start') {
    if (mine) return
    makeRoom(list)
    const made = fresh(nextId(list), deed.x, deed.z, smallest)
    made.by = [slot, -1]
    list.push(made)
    return made
  }
  if (!heap) return
  if (act === 'roll') {
    if (mine || !loose(heap) || crewOf(heap) > 1) return
    heap.by = heap.by[0] < 0 ? [slot, -1] : [heap.by[0], slot]
    return heap
  }
  if (act === 'move' || act === 'drop') {
    if (heap !== mine) return
    // Only whoever steers knows where it is.
    if (heap.by[0] === slot) Object.assign(heap, { x: deed.x, z: deed.z, balls: [max(heap.balls[0], deed.r)] })
    else if (act === 'move') return
    if (act === 'drop') letGo(heap, slot)
    return heap
  }
  if (act === 'top') {
    const below = list.find(h => h.id === deed.onto), [r] = heap.balls
    if (heap !== mine || !below || below === heap || crewOf(below) || below.balls.length >= tall || !goesOn(below.balls.at(-1), r) || !liftable(r, crewOf(heap)) || !bareOf(below)) return
    below.balls.push(r)
    below.tip = 0
    // It faces whoever put the last one on.
    if (Number.isFinite(deed.yaw)) below.yaw = deed.yaw
    away(list, heap)
    return below
  }
  if (loose(heap)) return
  if (act === 'off') {
    if (mine || !bareOf(heap) || !liftable(heap.balls.at(-1))) return
    makeRoom(list)
    if (!list.includes(heap)) return
    const made = fresh(nextId(list), deed.x, deed.z, heap.balls.pop())
    made.by = [slot, -1]
    heap.tip = 0
    list.push(made)
    return made
  }
  if (act === 'wear') {
    const { part, kind } = deed, item = thing(part, kind)
    const where = fitting(heap, item)
    if (!where || where[0] !== part || where[1] !== kind) return
    if (bareOf(heap) && Number.isFinite(deed.yaw)) heap.yaw = deed.yaw
    heap[part] = kind
    return heap
  }
  if (act === 'bare') {
    if (!heap[deed.part] || deed.kind != null && heap[deed.part] !== deed.kind) return
    heap[deed.part] = deed.part === 'arms' ? heap.arms - 1 : 0
    return heap
  }
  if (act === 'hit') {
    if (heap.tip >= tips) return
    heap.tip++
    return heap
  }
  if (act === 'fix') {
    if (!heap.tip) return
    heap.tip = 0
    return heap
  }
}

// ---- In messages and in the tab that is refreshed ----
// Every heap is as long as any other, and all of them fit into one message.
const digits = (n, long) => n.toString(36).padStart(long, '0'), shift = 4096
const turn = yaw => Math.round((atan2(sin(yaw), cos(yaw)) + PI) / (2 * PI) * 1296) % 1296
export const writeHeap = h => digits(h.id, 2) + digits(Math.round((h.x + shift) * 100), 4) + digits(Math.round((h.z + shift) * 100), 4) + digits(turn(h.yaw), 2) +
  [0, 1, 2].map(i => digits(Math.round(1000 * (h.balls[i] ?? 0)), 2)).join('') + digits((h.by[0] + 1) * 5 + h.by[1] + 1, 1) + digits(h.tip * 3 + h.arms, 1) + digits(h.nose * 3 + h.hat, 1) + digits(h.eyes, 1) + digits(h.buttons, 1)
const long = 23
export function readHeap(text) {
  if (typeof text !== 'string' || text.length !== long || !/^[0-9a-z]+$/.test(text)) return
  let at = 0
  const take = n => parseInt(text.slice(at, at += n), 36)
  const id = take(2), x = take(4) / 100 - shift, z = take(4) / 100 - shift, yaw = take(2) / 1296 * 2 * PI - PI, radii = [take(2), take(2), take(2)].map(r => r / 1000)
  const by = take(1), posture = take(1), face = take(1), eyes = take(1), buttons = take(1)
  const balls = radii.slice(0, radii.findIndex((r, i) => i && !r) < 0 ? 3 : radii.findIndex((r, i) => i && !r))
  if (!id || abs(x) > shift || abs(z) > shift || yaw > PI || by > 24 || (by >= 5 ? false : by > 0) || balls.some(r => r < smallest - .001 || r > largest + .001) || radii.some((r, i) => r && i >= balls.length)) return
  const heap = { id, x: Math.round(x * 100) / 100, z: Math.round(z * 100) / 100, yaw, balls, by: [Math.floor(by / 5) - 1, by % 5 - 1], tip: Math.floor(posture / 3), arms: posture % 3, nose: Math.floor(face / 3), hat: face % 3, eyes, buttons }
  if (heap.tip > tips || heap.nose > 1 || worn.some(part => heap[part] > limits[part]) || (balls.length > 1 && by) || (loose(heap) && !bareOf(heap)) || balls.some((r, i) => i && !goesOn(balls[i - 1] + .002, r)) || (heap.by[0] >= 0 && heap.by[0] === heap.by[1])) return
  return heap
}
export const writeList = list => list.map(writeHeap).join(' ')
export function readList(text) {
  if (typeof text !== 'string') return
  if (!text) return []
  const list = text.split(' ').map(readHeap)
  if (list.length <= most && list.every(Boolean) && new Set(list.map(h => h.id)).size === list.length) return list
}

const forms = { start: ['x', 'z'], roll: ['id'], move: ['id', 'x', 'z', 'r'], drop: ['id', 'x', 'z', 'r'], top: ['id', 'onto', 'yaw'], off: ['id', 'x', 'z'], wear: ['id', 'part', 'kind', 'yaw'], bare: ['id', 'part'], hit: ['id'], fix: ['id'] }
const written = (key, v) => key === 'part' ? worn.indexOf(v) : Math.round(v * (key === 'r' || key === 'yaw' ? 1000 : key === 'x' || key === 'z' ? 100 : 1))
// A newer guest names the decoration they saw. Older guests only send
// its place. Keep the old form for walks led by an earlier page.
const takePart = [...forms.bare, 'kind']
export function writeDeed(deed) {
  const form = deed.act === 'bare' && deed.kind != null ? takePart : forms[deed.act]
  return [deed.act, ...form.map(key => written(key, deed[key]))].join(' ')
}
export function readDeed(text) {
  if (typeof text !== 'string' || !/^[a-z]{2,5}( -?\d{1,6}){0,4}$/.test(text)) return
  const [act, ...rest] = text.split(' '), n = rest.map(Number)
  const form = act === 'bare' && n.length === 3 ? takePart : Object.hasOwn(forms, act) && forms[act]
  if (!form || form.length !== n.length) return
  const deed = { act }
  form.forEach((key, i) => { deed[key] = key === 'part' ? worn[n[i]] : n[i] / (key === 'r' || key === 'yaw' ? 1000 : key === 'x' || key === 'z' ? 100 : 1) })
  if ('part' in deed && !deed.part || 'x' in deed && !(abs(deed.x) < shift && abs(deed.z) < shift) || 'r' in deed && !(deed.r >= smallest - .001 && deed.r <= largest) || 'kind' in deed && !(deed.kind > 0 && deed.kind <= limits[deed.part]) || 'yaw' in deed && abs(deed.yaw) > 3.2) return
  return deed
}

// Whether somebody at (x, z) is close enough for that, with some patience for a slow connection.
export function within(list, deed, { x, z }) {
  const heap = list.find(h => h.id === deed.id), at = heap?.at ?? heap
  if (deed.act === 'hit') return !!heap && hypot(at.x - x, at.z - z) < 45
  if ('x' in deed && hypot(deed.x - x, deed.z - z) > 4) return false
  return deed.act === 'start' || !!heap && hypot(at.x - x, at.z - z) < 4.5
}
