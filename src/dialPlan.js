// The sockets are wired in series. Only the end of the row can be changed.
// Saves keep the actual parts. Friends only need the length of the row.
export const dialId = 'pogoda'
export const seasonContacts = Object.freeze(['#d14c34', '#e3c364', '#537db0', '#5e9763'])
export const sockets = ['kondensator', 'plata', 'transformator']
export const socketMarks = [['Часы', 'Clock'], ['Облако', 'Cloud'], ['Листок', 'Leaf']]
export const contacts = [['470 · Два гнезда', '470 · Two pins'], ['Медные дорожки', 'Copper tracks'], ['Четыре цвета', 'Four colours']]
export const validDial = n => Number.isInteger(n) && n >= 0 && n <= sockets.length
export function readSockets(parts) {
  if (!Array.isArray(parts)) return []
  const end = sockets.findIndex((part, i) => parts[i] !== part)
  return sockets.slice(0, end < 0 ? sockets.length : end)
}
export function sharedDial(mine, others) {
  let best = validDial(mine) ? mine : -1
  for (const { dial } of others) if (validDial(dial) && dial > best) best = dial
  return best
}
const needs = new Map([['timeOfDay', 1], ['weather', 2], ['season', 3], ['event', 3]])
export const canSet = (level, key) => validDial(level) && level >= needs.get(key)

// A guest sends a request first. Only the sky returned by the host can
// answer it. A new morning, ordinary clock ticks and a friend's unprompted
// edits don't give the local player an experiment they never tried.
export function dialTrials(s, bag, now = () => performance.now()) {
  const facts = new Map([['timeOfDay', 'dial-hour'], ['weather', 'dial-sky'], ['season', 'dial-leaf'], ['event', 'dial-year']])
  const pending = new Map()
  return {
    request(key, value) {
      if (!bag.neural || !facts.has(key)) return void pending.delete(key)
      if (s[key] === value || (key === 'event' && value !== 'new-year')) return
      // A second turn of the same dial can precede the first reply.
      if (!pending.has(key)) pending.set(key, new Map())
      pending.get(key).set(value, { day: s.watch?.day, until: now() + 8000 })
    },
    confirm(changes, trials) {
      for (const [key, choices] of pending) {
        if (!Object.hasOwn(changes, key) || trials && !trials.includes(key)) continue
        const asked = choices.get(changes[key])
        pending.delete(key)
        if (asked && bag.neural && asked.day === s.watch?.day && now() < asked.until &&
            s[key] !== changes[key]) bag.learn(facts.get(key))
      }
    },
  }
}

// A repair carried over by the crew can change the slots before I
// ever visit the desk. Only compare the two marks once I've seen both.
export const matchingClock = bag => bag.knows?.('mail-clock') &&
  (bag.knows('dial') || bag.knows('updraft') || bag.noted?.devices?.has(dialId) || bag.archive?.includes?.('clock-slot'))
