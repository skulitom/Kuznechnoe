import { roubleSpots } from './roubleSpots.js'
import { sceneryRandom } from './scenery.js'

// Eleven coins worth 40 ₽ in all. Save by index in this list, so keep its
// order stable. Each player can pick up their own share during the same walk.
export const coinValues = [1, 1, 2, 2, 2, 2, 5, 5, 5, 5, 10]

export function dailyCoins(day) {
  const random = sceneryRandom(day * 9147)
  const slots = coinValues.map((_, i) => i)
  // Spots are in neighbourhood order. Pick a location in each stretch of
  // town, then deal out the denominations without favouring any one street.
  const step = roubleSpots.length / slots.length
  return coinValues.map((_, i) => {
    const first = Math.floor(i * step), end = Math.floor((i + 1) * step)
    const place = day === 1 && i === 0 ? 0 : first + Math.floor(random() * (end - first))
    const [slot] = slots.splice(Math.floor(random() * slots.length), 1)
    return { ...roubleSpots[place], slot, value: coinValues[slot] }
  })
}

export function roublePlay(s, player, bag, terrain) {
  let day, coins
  function spots() {
    if (day !== s.watch.day) {
      day = s.watch.day
      coins = dailyCoins(day)
      for (const coin of coins) coin.taken = bag.coinTaken(day, coin.slot)
    }
    return coins
  }
  // The pavement is measured when the walker gets close. Sample it again
  // as the street loads and after snowfall, for both the mesh and its prompt.
  function place(coin) {
    const now = performance.now()
    if (coin.season === s.season && now < coin.next) return
    const { x, z } = coin
    const base = player.snowGround(x, z)
    coin.y = Math.max(terrain(x, z) + (coin.lift ?? .012), player.footing(x, z, base) + .006, player.snowTop(x, z) + .006)
    coin.season = s.season
    coin.next = now + 500
  }
  function target(offBy) {
    if (s.mode !== 'walk' || s.seat || s.ride || s.jump || s.swimming || s.hang || s.onShoulders ||
        player.climbing || player.onRoof || player.reeling) return
    for (const coin of spots()) {
      if (coin.taken) continue
      const dx = coin.x - s.x, dz = coin.z - s.z, far = Math.hypot(dx, dz)
      if (far > 2.1) continue
      place(coin)
      if (Math.abs(coin.y - player.surface(s.x, s.z)) > .85) continue
      const off = offBy(coin)
      if (off > .32 && far > .5) continue
      for (let d = .2; d < far; d += .2)
        if (player.wallAt(s.x + dx * d / far, coin.y + .85, s.z + dz * d / far)) return
      return { kind: 'coin', what: coin, at: coin, off: Math.max(0, off - .12) }
    }
  }
  function collect(coin) {
    if (!spots().includes(coin) || coin.taken) return 0
    const paid = bag.takeCoin(day, coin.slot)
    if (paid) coin.taken = true
    return paid
  }
  return { spots, place, target, collect }
}
