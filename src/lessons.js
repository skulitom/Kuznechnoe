import { learn, learned } from './hints.js'
import { tr } from './language.js'

const { abs, atan2, cos, hypot, sin } = Math

// There is one line for words over the view. A warning takes it at once, through `tell` in main.js.
// Good news waits here for its turn, and the lessons further down wait for everybody else. All of it
// counts in game time, so nothing goes by unread behind the phone. `say` gives the words in the
// language of the moment.
const pause = .3, least = 1.2, enough = 3
export function lineUp({ read, write, covered = () => false }) {
  const queue = []
  let now = null, rest = 0
  function put(say, stay, lesson) {
    write(say())
    now = { say, stay, lesson, text: read(), seen: 0 }
  }
  function clear() {
    if (read() === now.text) write('')
    now = null
    rest = pause
  }
  return {
    news(say, stay = 2.6) { queue.push([say, stay]) },
    // Shown right away. Whoever teaches asks first whether the line is free.
    teach: (lesson, say, stay = 7) => put(say, stay, lesson),
    drop(lesson) { if (now?.lesson === lesson) clear() },
    // Somebody plays on with something else, and a lesson on show has to suit it.
    reword() {
      if (!now?.lesson || read() !== now.text) return
      write(now.say())
      now.text = read()
    },
    get lesson() { return now?.lesson ?? null },
    get free() { return !now && !queue.length && rest <= 0 && !read() && !covered() },
    step(dt) {
      if (!now && !queue.length && rest <= 0) return
      if (now && read() !== now.text) {
        // Somebody had something more urgent to say. News that nobody could read yet comes again.
        if (!now.lesson && now.seen < least) queue.unshift([now.say, now.stay])
        now = null
        rest = pause
      }
      if (covered()) return
      if (now) {
        now.seen += dt
        // A lesson that has been read makes room for news. It comes back if it is still needed.
        if (now.seen >= (now.lesson && queue.length ? enough : now.stay)) clear()
      } else if (read()) rest = pause
      else if (rest > 0) rest -= dt
      else put(...queue.shift())
    },
  }
}

// What has just been found and how many there are of its kind.
const kinds = {
  places: ['мест', 'places'], hills: ['', ''], cats: ['кошек', 'cats'], berries: ['видов ягод', 'kinds of berry'],
  snacks: ['вкусов', 'flavours'], kitchen: ['блюд', 'dishes'], radio: ['деталей', 'parts'],
  fishes: ['видов рыбы', 'kinds of fish'], mushrooms: ['видов грибов', 'kinds of mushroom'], paint: ['цветов', 'colours'], rings: ['кострищ', 'campfires'], tapes: ['кассет', 'cassettes'],
}
export const foundLine = (kind, name, count, goal) => kind === 'missing' ? tr('Пропажа нашлась · ', 'Found at last · ') + name
  : kind === 'poster' ? name + tr(' · приметы в телефоне', ' · the details are in your phone') : `${name} · ${count} ${tr('из', 'of')} ${goal} ${tr(...kinds[kind])}`.trim()
// The first achievement also says where they are kept.
const kept = { keys: [': Q', ': Q'], pad: [': Y', ': Y'], touch: [' справа', ', on the right'] }
export function badgeLine([ru, en], first, hand, secret) {
  const name = secret ? tr('Тайное достижение · ' + ru, 'Secret achievement · ' + en) : tr('Достижение · ' + ru, 'Achievement · ' + en)
  return !first ? name : name + (/[!?]$/.test(name) ? ' ' : '. ') + tr('Остальные — в телефоне', 'The rest are in your phone') + tr(...kept[hand])
}

// Words for the hand that has played last: keys and mouse, a touchscreen or a gamepad.
const words = {
  walk: {
    keys: ['WASD — идти · Shift — бежать · Пробел — прыжок · Esc — курсор', 'WASD walk · Shift run · Space jump · Esc cursor'],
    touch: ['Джойстик — идти, до упора — бежать', 'Stick to walk, all the way to run'],
    pad: ['Левый стик — идти, нажать на него — бежать · A — прыжок', 'Left stick to walk, press it to run · A to jump'],
  },
  pull: {
    keys: ['Сюда можно залезть. Нажмите пробел, руки сделают остальное', 'You can get up there. Press Space and your hands do the rest'],
    touch: ['Сюда можно залезть. Нажмите «Прыжок», руки сделают остальное', 'You can get up there. Tap Jump and your hands do the rest'],
    pad: ['Сюда можно залезть. Нажмите A, руки сделают остальное', 'You can get up there. Press A and your hands do the rest'],
  },
  dive: {
    keys: ['Удерживайте C, чтобы нырнуть', 'Hold C to dive'],
    touch: ['Удерживайте «Нырнуть», чтобы уйти под воду', 'Hold Dive to go under'],
    pad: ['Удерживайте B, чтобы нырнуть', 'Hold B to dive'],
  },
  look: {
    keys: ['Поводите мышью, чтобы осмотреться', 'Move the mouse to look around'],
    touch: ['Проведите пальцем по экрану, чтобы осмотреться', 'Swipe the view to look around'],
    pad: ['Правый стик — смотреть по сторонам', 'Right stick to look around'],
  },
  run: {
    keys: ['Удерживайте Shift, чтобы бежать', 'Hold Shift to run'],
    touch: ['Джойстик до упора — и вы побежите', 'Push the stick all the way to run'],
    pad: ['Нажмите на левый стик, чтобы бежать', 'Press the left stick to run'],
  },
  phone: {
    keys: ['Q — телефон: в нём кошки, достижения и секреты', 'Q opens your phone, with cats, achievements and secrets'],
    touch: ['Справа — телефон: в нём кошки, достижения и секреты', 'The phone on the right has cats, achievements and secrets'],
    pad: ['Y — телефон: в нём кошки, достижения и секреты', 'Y opens your phone, with cats, achievements and secrets'],
  },
  map: {
    keys: ['M — карта: на ней видно, где вы и куда смотрите', 'M opens the map. It shows where you stand and which way you face'],
    touch: ['Карта вверху: на ней видно, где вы и куда смотрите', 'The map is at the top. It shows where you stand and which way you face'],
    // There is nothing to pick a place with.
    pad: ['View — карта. Нажмите ещё раз, чтобы вернуться', 'View opens the map. Press it again to come back'],
  },
  draw: {
    keys: ['M — карта. Она у вас с друзьями общая, и на ней можно рисовать', 'M opens the map. You share it with your friends and can draw on it'],
    touch: ['Карта вверху у вас с друзьями общая, и на ней можно рисовать', 'You share the map at the top with your friends and can draw on it'],
    pad: ['View — карта. Она у вас с друзьями общая, и на ней можно рисовать', 'View opens the map. You share it with your friends and can draw on it'],
  },
}

// Things to learn, the most useful first. One at a time, only while the line is free, and never
// again once somebody has done it, with a tip or without. Whoever does not care for one is left
// alone for longer and longer.
export function lessons({ s, player, lines, hand = () => 'keys', looking = () => true, company = () => false, mapped = () => true, memory = { learn, learned } }) {
  const left = new Set(Object.keys(words).filter(id => !memory.learned(id))), shown = {}, away = {}
  let walked = 0, together = 0, ran = 0, turned = 0, stuck = 0, afloat = 0, dived = 0, calm = 0, edge = false, was = null
  const due = {
    walk: () => true,
    pull: () => edge,
    dive: () => afloat > 1,
    look: () => walked > 3.5 && looking(),
    run: () => walked > 9 && !s.swimming,
    // By now the first places have been found, and those lines need room too.
    phone: () => walked > 50,
    map: () => walked > 100 && mapped(),
    draw: () => together > 45 && company() && mapped(),
  }
  function did(id) {
    // Whoever has followed that line to the map sees the pen there.
    if (id === 'map' && shown.draw) did('draw')
    if (!left.delete(id)) return
    memory.learn(id)
    lines.drop(id)
  }
  const teach = id => lines.teach(id, () => tr(...words[id][hand()]), id === 'walk' ? Infinity : 7)
  // What hands and feet are up to. `x` and `z` are the push of the stick or the keys.
  function watch(dt, x, z, fast, duck) {
    const { yaw, pitch } = s, push = hypot(x, z) > .3
    if (was) {
      // A link or a door can turn the view as well, but only in one go.
      const turn = abs(atan2(sin(yaw - was.yaw), cos(yaw - was.yaw))) + abs(pitch - was.pitch)
      if (turn < .4) turned += turn
      const pace = hypot(s.x - was.x, s.z - was.z) / dt
      if (push && !s.seat) walked += dt
      if (left.has('draw') && company()) together += dt
      if (push && fast && !s.swimming && pace > 1) ran += dt
      // Whoever comes to a wall at a slant still slips along it, at up to seven tenths of their speed.
      stuck = push && pace < (fast ? 5.6 : 2.7) ? stuck + dt : 0
    }
    was ??= {}
    was.x = s.x
    was.z = s.z
    was.yaw = yaw
    was.pitch = pitch
    afloat = s.swimming ? afloat + dt : 0
    if (s.swimming && duck) dived += dt
    // Looking for an edge takes a moment, so ask again only now and then.
    if (stuck < .5 || !left.has('pull')) edge = false
    else {
      edge = player.canPull(x, z)
      stuck = .25
    }
    if (walked > 1.6) did('walk')
    if (turned > .7) did('look')
    if (ran > .8) did('run')
    if (dived > .4) did('dive')
    if (player.climbing && !s.climb && !s.hang) did('pull')
  }
  return {
    did,
    // The first line is there as soon as the walk begins, and stays until the first few steps.
    begin() { if (left.has('walk')) teach('walk') },
    step(dt, x = 0, z = 0, fast = false, duck = false) {
      if (!left.size || !dt) return
      watch(dt, x, z, fast, duck)
      for (const id in away) away[id] -= dt
      if (lines.lesson) calm = 4
      else calm -= dt
      if (s.seat || s.hang || s.climb || !lines.free) return
      for (const id of left) {
        if (away[id] > 0 || !due[id]()) continue
        // Something at hand right now does not wait. The others leave some quiet between them.
        if (calm > 0 && id !== 'walk' && id !== 'pull' && id !== 'dive') return
        teach(id)
        shown[id] = (shown[id] ?? 0) + 1
        away[id] = id === 'walk' ? 0 : 7 + 40 * 2 ** shown[id]
        return
      }
    },
    get left() { return [...left] },
  }
}
