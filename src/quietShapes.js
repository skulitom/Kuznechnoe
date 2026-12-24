import { BufferAttribute, BufferGeometry, InstancedBufferAttribute, InstancedMesh, InterleavedBuffer, StaticDrawUsage } from 'three'

// Before it draws a shape, Three looks up each of its lists of numbers to see whether any of them
// has changed. With a thousand shapes in view that is some four thousand questions a frame, and
// here the answer is nearly always no. It goes through whatever `attributes` lists, so in a shape
// that has been sent to the graphics card they are no longer listed. They can still be asked for
// by name. As soon as anybody changes, copies or throws away such a shape, they are listed again.
let known = new WeakSet(), quiet = new WeakSet(), all = []
const users = new WeakMap()

function list(geometry, enumerable) {
  const { attributes } = geometry
  for (const name of Object.getOwnPropertyNames(attributes)) Object.defineProperty(attributes, name, { enumerable })
}

// Only for a shape that has just been drawn. Lists that are meant to change stay as they are.
export function hush(geometry) {
  if (known.has(geometry)) return
  known.add(geometry)
  const holders = Object.values(geometry.attributes).map(a => a.isInterleavedBufferAttribute ? a.data : a)
  if (!holders.length || holders.some(holder => holder.usage !== StaticDrawUsage)) return
  const shape = new WeakRef(geometry)
  for (const holder of holders) {
    if (users.has(holder)) users.get(holder).push(shape)
    else users.set(holder, [shape])
  }
  all.push(shape)
  quiet.add(geometry)
  list(geometry, false)
}

function wake(geometry) {
  if (geometry && quiet.delete(geometry)) list(geometry, true)
}

// Which version of the places and colours of copies was sent. Three calls this each time.
const sent = new WeakMap()
InstancedBufferAttribute.prototype.onUploadCallback = function () { sent.set(this, this.version) }
const isSent = list => !list || sent.get(list) === list.version
// Whether the graphics card has all of a thing as it is now.
export const isOnCard = ({ geometry, instanceMatrix, instanceColor }) => quiet.has(geometry) && isSent(instanceMatrix) && isSent(instanceColor)

// Another answer as soon as a shape gets or loses a list of numbers, or is thrown away.
const layouts = new WeakMap()
export function layoutOf(geometry) {
  let layout = layouts.get(geometry)
  if (!layout) layouts.set(geometry, layout = {})
  return layout
}

// A graphics card that has lost everything needs all of them once more.
export function wakeAll() {
  for (const shape of all) wake(shape.deref())
  all = []
  known = new WeakSet()
}

for (const { prototype } of [BufferAttribute, InterleavedBuffer]) {
  const { set } = Object.getOwnPropertyDescriptor(prototype, 'needsUpdate')
  Object.defineProperty(prototype, 'needsUpdate', {
    configurable: true,
    set(value) {
      set.call(this, value)
      const shapes = users.get(this)
      if (!shapes) return
      users.delete(this)
      for (const shape of shapes) wake(shape.deref())
    },
  })
}

const { prototype } = BufferGeometry
for (const name of ['setAttribute', 'deleteAttribute', 'clone', 'toNonIndexed', 'toJSON', 'dispose']) {
  const own = prototype[name]
  prototype[name] = function (...rest) {
    wake(this)
    layouts.delete(this)
    return own.apply(this, rest)
  }
}
const { copy } = prototype
prototype.copy = function (source) {
  wake(source)
  return copy.call(this, source)
}
const { dispose } = InstancedMesh.prototype
InstancedMesh.prototype.dispose = function () {
  sent.delete(this.instanceMatrix)
  sent.delete(this.instanceColor)
  dispose.call(this)
}
