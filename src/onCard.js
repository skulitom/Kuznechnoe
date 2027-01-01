import { StaticDrawUsage } from 'three'

// The graphics card has its own copy of every shape, and the page hardly ever
// looks at the numbers again. On a phone they are most of the memory of the
// tab. Let go of them after they are sent. Whoever does ask for them later gets
// the same bytes back from the card, but has to wait until it has finished drawing.
export function keepOnCard(gl, root, least = 32768) {
  const seen = new Set()
  function watch(attribute, target, owner) {
    const holder = attribute?.data ?? attribute
    if (!holder || seen.has(holder) || holder.usage !== StaticDrawUsage || Object.hasOwn(holder, 'onUploadCallback')) return
    seen.add(holder)
    const rows = holder.array
    if (!rows || rows.buffer.byteLength < least) return
    // A small bank can hold on to a whole terrain tile after the grid
    // is sent. Split the views on phones before discarding them separately.
    if (owner.attributes?.wet && rows.buffer.byteLength > rows.byteLength) holder.array = rows.slice()
    if (rows.byteLength < least) return
    holder.onUpload(() => {
      // Three wants to know the size of everything it draws.
      if (owner.boundingSphere === null) owner.computeBoundingSphere()
      letGo(gl, holder, gl.getParameter(target))
    })
    // The card forgets it too when the page throws it away. Fetch it before
    // that, in case it is drawn again.
    owner.addEventListener('dispose', () => holder.array)
  }
  root.traverse(object => {
    const { geometry, instanceMatrix, instanceColor } = object
    // What still gets a coarse outline for a distant view needs its corners for that.
    if (geometry && !geometry.userData.lists) {
      for (const attribute of Object.values(geometry.attributes)) watch(attribute, gl.ARRAY_BUFFER_BINDING, geometry)
      watch(geometry.index, gl.ELEMENT_ARRAY_BUFFER_BINDING, geometry)
    }
    watch(instanceMatrix, gl.ARRAY_BUFFER_BINDING, object)
    watch(instanceColor, gl.ARRAY_BUFFER_BINDING, object)
  })
}

function letGo(gl, holder, buffer) {
  const { constructor: Numbers, length } = holder.array
  // Three calls this after each upload. What was needed once stays.
  delete holder.onUploadCallback
  holder.onUploadCallback()
  holder.numberSize = Numbers.BYTES_PER_ELEMENT
  // A search for solid surfaces only needs the type until it reaches this part of town.
  holder.arrayType = Numbers
  const hold = value => {
    delete holder.arrayType
    Object.defineProperty(holder, 'array', { configurable: true, enumerable: true, writable: true, value })
  }
  Object.defineProperty(holder, 'array', {
    configurable: true,
    enumerable: true,
    get() {
      const numbers = new Numbers(length)
      gl.bindBuffer(gl.COPY_READ_BUFFER, buffer)
      gl.getBufferSubData(gl.COPY_READ_BUFFER, 0, numbers)
      gl.bindBuffer(gl.COPY_READ_BUFFER, null)
      hold(numbers)
      return numbers
    },
    set: hold,
  })
}
