// A list of numbers that grows in the form in which the graphics card takes them, so that there is
// nothing to convert at the end and little to clear away. They are rounded to that form as they
// come in. A list that is worked over before the end stays exact as a Float64Array.
export class Numbers {
  length = 0
  // It grows by whole pieces. What is written already stays where it is.
  full = []
  at = 0
  constructor(Kind = Float32Array) {
    this.array = new Kind(192)
  }
  // Makes room for so many more in the last piece and tells where they begin there.
  room(count) {
    const from = this.at
    this.length += count
    this.at += count
    if (this.at <= this.array.length) return from
    this.full.push(this.array.subarray(0, from))
    this.array = new this.array.constructor(Math.max(count, Math.min(49152, 4 * this.array.length)))
    this.at = count
    return 0
  }
  push(...numbers) {
    const from = this.room(numbers.length), { array } = this
    for (let i = 0; i < numbers.length; i++) array[from + i] = numbers[i]
  }
  // The numbers so far in one piece, which may be changed there.
  get used() {
    if (this.length < this.array.length || this.full.length) {
      const all = new this.array.constructor(this.length)
      let k = 0
      for (const piece of [...this.full, this.array.subarray(0, this.at)]) {
        all.set(piece, k)
        k += piece.length
      }
      this.array = all
      this.full = []
      this.at = k
    }
    return this.array
  }
  // Whoever spreads the list, or makes an array or an attribute of it, gets the numbers. An attribute
  // would be full of NaN otherwise, and nothing would say so. list[i] still gives nothing.
  [Symbol.iterator]() {
    return this.used[Symbol.iterator]()
  }
}
