// What friends can see somebody being busy with, besides walking about. An older page
// leaves these words out, and its friends just stand there as before.
// map: the paper map, also for the view from above. phone: the phone, a menu or any page
// on the screen. bag: choosing what to take out. rail: the diagram on a wall. pc: the
// computer at home. away: the game is in another tab. shade: looking far into the distance.
export const doings = ['map', 'phone', 'bag', 'rail', 'pc', 'away', 'shade']
// These take both hands, so whatever was in them is put away for the moment.
export const handsFull = busy => busy != null && busy !== 'away' && busy !== 'shade'
const pages = { railMap: 'rail', computer: 'pc' }

// `view` is what the screen of this player shows.
export function doingNow({ hidden, mode = 'walk', dialog, page, belt, menu, fov, lens, moving } = {}) {
  if (hidden) return 'away'
  if (mode !== 'walk') return 'map'
  if (dialog) return pages[dialog] ?? (dialog === 'phone' && page === 'inventory' ? 'bag' : 'phone')
  if (belt) return 'bag'
  if (menu) return 'phone'
  if (fov < 34 && !lens && !moving) return 'shade'
}

// A hand goes out to whatever is opened, taken, lit or poured. The place is the same for
// everybody, and never further than an arm and a step away.
export const useTime = .6
const round = v => Math.round(v * 100) / 100
export const writeUse = ({ x, y, z }) => [round(x), round(y), round(z)]
export function readUse(spot, me) {
  if (!Array.isArray(spot) || spot.length !== 3 || !spot.every(Number.isFinite)) return
  const [x, y, z] = spot
  if (Math.hypot(x - me.x, z - me.z) < 3.4 && y > me.y - 1.2 && y < me.y + 3.2) return { x, y, z }
}
