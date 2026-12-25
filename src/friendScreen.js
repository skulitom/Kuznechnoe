import { cover, meadow } from './desktopView.js'
import { screens } from './screenPlan.js'

const { abs, max, min, sin, sign, hypot } = Math
// Only the name of the game comes from the friend. Its moves on this side are
// made up as it goes, so the picture is alive and costs the walk no messages.
export const pilots = {
  half: () => t => ({ y: 1, x: sin(t * 0.9) * 0.8 + sin(t * 0.37), act: t % 1.4 < 1 / 30 }),
  half2: () => t => ({ y: 1, x: sin(t * 0.7) * 0.9 + sin(t * 0.31), second: t % 2.2 < 1 / 30, act: (t + 1) % 2.2 < 1 / 30 }),
  gta2: game => {
    let at, since, side
    return t => {
      const { me } = game
      if (!me.car) return { x: 0.25, y: -0.4, act: t % 1 < 1 / 30 }
      // The wheels spin against a wall too, so only the way made tells whether the
      // car is stuck. Then it keeps turning until it finds a way out, not always to
      // the same side, or two parked cars could send it back and forth for ever.
      if (!at || hypot(me.x - at.x, me.y - at.y) > 12) [at, since, side] = [{ x: me.x, y: me.y }, t, t % 9 < 4.5 ? 1 : -1]
      return { y: 1, x: t - since > 1 ? side : t % 3.4 < 0.55 ? 1 : 0 }
    }
  },
  andreas: game => () => {
    const { me, others } = game, near = others.find(o => o.at > me.at && o.at < me.at + 20 && abs(o.x - me.x) < 0.6)
    return { y: 1, x: max(-1, min(1, ((near ? -sign(near.x) * 0.5 : 0.5) - me.x) * 3)) }
  },
  hammer: game => t => {
    if (t % 1.6 >= 1 / 30) return {}
    const s = game.all[(t / 1.6 | 0) % 4], own = game.beacons.filter(b => b.side || b.hold < 1).sort((a, b) => hypot(a.x - s.x, a.y - s.y) - hypot(b.x - s.x, b.y - s.y))
    if (!s.away && !s.way.length && own.length) game.order(s, own[s.i % own.length])
    return {}
  },
}
export function pilot(id, make) {
  let game = make(), steer = pilots[id](game), time = 0
  return {
    step(seconds) {
      for (let left = min(seconds, 0.5); left > 1e-6; left -= 1 / 30) {
        game.step(1 / 30, steer(time))
        time += 1 / 30
      }
      if (game.state === 'play') return
      game = make()
      steer = pilots[id](game)
    },
    get game() { return game },
  }
}

export function friendScreen() {
  let shown = 0, desk, playing, picture, seen = 0
  const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h })
  function sketch(g, w, h) {
    if (!desk) meadow((desk = sheet(640, 512)).getContext('2d'), 640, 512)
    cover(g, desk, w, h)
    const rect = (c, ...at) => {
      g.fillStyle = c
      g.fillRect(...at)
    }
    if (playing && picture) {
      const wide = w * 0.8, tall = wide * picture.height / picture.width, x = (w - wide) / 2, y = (h - tall) / 2 - h * 0.03
      rect('#0a50d8', x - 4, y - 26, wide + 8, tall + 30)
      rect('#e0563a', x + wide - 18, y - 21, 16, 16)
      g.imageSmoothingEnabled = false
      g.drawImage(picture, x, y, wide, tall)
      g.imageSmoothingEnabled = true
    }
    rect('#2459d3', 0, h - 24, w, 24)
    rect('#3c9a3c', 0, h - 24, w * 0.12, 24)
  }
  return {
    sketch,
    // True when the glass has something new on it. `n` is what the friend has open.
    step(n, now) {
      const turned = n !== shown
      if (turned) {
        shown = n
        playing = null
        seen = now
        const id = screens[n - 1]
        if (n > 1) import('./oldGames.js').then(({ games }) => {
          if (shown !== n) return
          const { make, field = [320, 200] } = games()[id]
          playing = pilot(id, make)
          picture = sheet(...field)
        }, () => {}) // Without a connection the desktop is all there is to see.
      }
      if (!n) return turned
      if (!playing || now - seen < 0.14) return turned
      playing.step(now - seen)
      seen = now
      playing.game.draw(picture.getContext('2d'))
      return true
    },
  }
}
