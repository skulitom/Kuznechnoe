// The square tin makes four pieces, each small enough to eat out of hand.
// Count a scoop from the bag of flour and two pickings of wild blueberries.
export const pieId = 'home-pie'
export const pieNeeds = { blueberries: 6, muka: 1 }
export const squares = 4

export const batches = (bag, needs) => Math.min(
  ...Object.entries(needs).map(([id, n]) => Math.floor(bag.stackSize(id) / n)))

// A paid batch belongs to the cook. Save every cut with the piece going into
// the kitchen bag, so a full bag, a reload or a failed write can't eat a slice.
export function pieTin(data, { stackSize, carry, canUse, save, bites }) {
  let state = data === 'baking' || Number.isInteger(data) && data >= 1 && data <= squares ? data : null
  function move(next, changes) {
    const old = state, previous = changes.map(([id]) => [id, stackSize(id)])
    state = next
    for (const [id, amount] of changes) carry(id, amount)
    if (save()) return true
    state = old
    for (const [id, amount] of previous) carry(id, amount)
    return false
  }
  return {
    get state() { return state },
    clear() { state = null },
    mix() {
      const needs = Object.entries(pieNeeds)
      if (state || needs.some(([id, n]) => !canUse(id) || stackSize(id) < n)) return false
      return move('baking', needs.map(([id, n]) => [id, stackSize(id) - n]))
    },
    finish() {
      if (state !== 'baking') return false
      state = squares
      save()
      return true
    },
    take() {
      if (!Number.isInteger(state) || !canUse(pieId)) return false
      return move(state > 1 ? state - 1 : null, [[pieId, stackSize(pieId) + bites]])
    },
  }
}
