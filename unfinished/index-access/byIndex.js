// The build writes [a, b] = value as {0: a, 1: b} = $A(value, 2), and a loop over a list as one with a counter
// (tools/byIndex.mjs). Whatever is no list hands over its first ones, as before.
const { isArray } = Array, { isView } = ArrayBuffer
export const $A = (value, most) => isArray(value) || isView(value) ? value : first(value, most)
function first(value, most) {
  const some = []
  for (const one of value) if (some.push(one) >= most) break
  return some
}
// Anything else gives its next one when the loop asks how many there are.
class Later {
  constructor(some) {
    this.on = some[Symbol.iterator]()
    this.count = 0
  }
  get length() {
    const { done, value } = this.on.next()
    if (done) return 0
    this[this.count] = value
    return ++this.count
  }
}
export const $L = value => isArray(value) || isView(value) ? value : new Later(value)
