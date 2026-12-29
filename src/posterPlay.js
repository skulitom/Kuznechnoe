// A strip torn off the poster about a missing cat goes into the pocket, and what the owner knows
// goes into the phone. The strip that is gone and the sound of it are there for friends too.
import { canMarkPoster } from './tishkaCase.js'
import { hangsBy, nextStrip, stillReaches, within } from './posterPlan.js'

// The hand is at the paper, the strip gives, it has been looked at, and it is in the pocket.
export const tearing = { there: .32, off: .46, up: .95, read: 1.75, gone: 2.15 }

export function posterPlay({ s, player, bag, sound = () => {}, sign = () => {} }) {
  // How many strips friends have torn off, by the name of the cat.
  const taken = new Map()
  Object.assign(s, { heard: bag.heard, taken, tear: null })
  const free = () => s.mode === 'walk' && !s.binoculars && !s.swimming && !player.climbing && !s.wave
  const feet = () => player.surface(s.x, s.z) + (s.jump || 0)

  // Whoever has the strip or the cat needs no other.
  function target() {
    if (s.tear || !free()) return
    const p = within(s, feet())
    if (p && (canMarkPoster(p.name, bag) || !bag.heard.has(p.name) && !bag.petted.has(p.name))) return p
  }
  function pull(p = target()) {
    if (!p || canMarkPoster(p.name, bag)) return
    s.tear = { name: p.name, poster: p, strip: nextStrip(p, taken.get(p.name)), age: 0 }
    return true
  }
  // A friend has torn one off the poster in front of them.
  function theirs(friend) {
    const p = hangsBy(friend)
    if (p) taken.set(p.name, (taken.get(p.name) ?? 0) + 1)
    return !!p
  }

  return {
    target, pull, theirs,
    // The next press of the key is not for the bench behind it before the strip has been read.
    get busy() { return !!s.tear && s.tear.age < tearing.read },
    step(dt) {
      if (!s.tear) return false
      const { name, age, poster } = s.tear, now = s.tear.age = age + dt
      // Let go before it gave: it still hangs there.
      if (age < tearing.off && (!free() || !stillReaches(poster, s, feet())) || now >= tearing.gone) s.tear = null
      if (s.tear && age < tearing.off && now >= tearing.off) {
        if (bag.hear(name, true) === false) {
          s.tear = null
          return true
        }
        sound('tear', s)
        sign('tear')
      }
      return true
    },
    status: () => ({ tearing: s.tear?.name ?? null, taken: Object.fromEntries(taken) }),
  }
}
