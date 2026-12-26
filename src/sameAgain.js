import { Object3D } from 'three'
import { layoutOf } from './quietShapes.js'

// A street that was in view has already paid for its first draw. Let the
// background pass spend those frames on the next street instead. A mesh
// with a separate shadow index still needs its full list of faces.
const drawings = new WeakMap()
export function alreadyDrawn(renderer, object) {
  const item = drawings.get(renderer)?.get(object)
  return item !== undefined && item.surface === object.material && item.revision === object.material.version &&
    object.onBeforeShadow === Object3D.prototype.onBeforeShadow && fitsShape(item, object, object.geometry)
}
const fitsShape = (item, object, geometry) => item.layout === layoutOf(geometry) &&
  item.index === geometry.index && item.version === item.index?.version && item.copies === object.instanceMatrix && item.tints === object.instanceColor

// For each thing it draws, Three goes through some fifty questions about its material, looks up
// its shape in three tables and compares the lists of numbers in it. The drawing order puts all
// that shares a material in a row, so after the first of them the answers are known. For the
// others say only where they stand, switch to their shape and draw them.
export function drawAgain(renderer) {
  const gl = renderer.getContext(), { render, renderBufferDirect: draw } = renderer
  // What Three last set up for each thing, and for each shape on the graphics card. Things with
  // the same shape may take turns in giving it another list of corners.
  let known = new WeakMap()
  drawings.set(renderer, known)
  const shapes = new WeakMap()
  // The material in use, and what it was set up for.
  let material, version, program, shaded, turned, inView, inWorld, slanted
  // The shape in use, and the one that Three takes to be in use.
  let used, believed
  const inUse = () => gl.getParameter(gl.VERTEX_ARRAY_BINDING)
  const mirrored = ({ matrixWorld }) => matrixWorld.determinantAffine() < 0
  const forget = ({ target }) => known.delete(target)
  const fits = (item, object, geometry) => item !== undefined && item.program === program && fitsShape(item, object, geometry)
  function remember(object, geometry) {
    const { index, morphAttributes } = geometry
    if (!object.isMesh || object.isSkinnedMesh || object.isBatchedMesh || material.wireframe || morphAttributes.position) return
    const shape = inUse(), size = index && (index.numberSize ?? index.array.BYTES_PER_ELEMENT)
    // There is none in the moment after the browser has lost the graphics card.
    if (!shape) return
    if (object.isInstancedMesh) object.addEventListener('dispose', forget)
    if (!shapes.has(shape)) shapes.set(shape, { shape })
    const item = Object.assign(shapes.get(shape), {
      program, surface: material, revision: version, layout: layoutOf(geometry), index, version: index?.version, copies: object.instanceMatrix, tints: object.instanceColor,
      size, type: size === 4 ? gl.UNSIGNED_INT : size === 2 ? gl.UNSIGNED_SHORT : gl.UNSIGNED_BYTE,
    })
    known.set(object, item)
    return item
  }

  renderer.renderBufferDirect = (camera, scene, geometry, surface, object, group) => {
    // A coarse terrain tile covers its stream banks. Three would still set up
    // their vertex arrays and issue drawElements with zero indices.
    if (geometry.drawRange.count === 0 && surface.userData.terrain) return
    let item = known.get(object)
    if (surface !== material || surface.version !== version || surface.uniformsNeedUpdate || group !== null ||
        object.receiveShadow !== shaded || !fits(item, object, geometry) || mirrored(object) !== turned) {
      if (used !== believed) gl.bindVertexArray(believed)
      draw(camera, scene, geometry, surface, object, group)
      material = used = believed = undefined
      // The material of the shadows is changed for each of them. They are drawn without a scene.
      if (!scene || group !== null) return
      material = surface
      version = surface.version
      program = renderer.properties.get(surface).currentProgram
      ;({ modelViewMatrix: inView, normalMatrix: slanted, modelMatrix: inWorld } = program.getUniforms().map)
      shaded = object.receiveShadow
      turned = mirrored(object)
      // Three does not even switch to a shape of which it draws nothing.
      const switched = geometry.drawRange.start <= (geometry.index ?? geometry.attributes.position)?.count
      if (switched && !fits(item, object, geometry)) item = remember(object, geometry)
      used = believed = switched ? item?.shape : undefined
      return
    }
    const { index, attributes, drawRange } = geometry, start = Math.max(0, drawRange.start)
    const count = Math.min(drawRange.start + drawRange.count, (index ?? attributes.position).count) - start
    const many = object.isInstancedMesh || geometry.isInstancedBufferGeometry
    const copies = object.isInstancedMesh ? object.count : many ? Math.min(geometry.instanceCount, geometry._maxInstanceCount ?? Infinity) : 1
    if (count < 0 || copies === 0) return
    inView?.setValue(gl, object.modelViewMatrix)
    slanted?.setValue(gl, object.normalMatrix)
    inWorld?.setValue(gl, object.matrixWorld)
    if (used !== item.shape) {
      believed ??= inUse()
      gl.bindVertexArray(used = item.shape)
    }
    if (index && many) gl.drawElementsInstanced(gl.TRIANGLES, count, item.type, start * item.size, copies)
    else if (index) gl.drawElements(gl.TRIANGLES, count, item.type, start * item.size)
    else if (many) gl.drawArraysInstanced(gl.TRIANGLES, start, count, copies)
    else gl.drawArrays(gl.TRIANGLES, start, count)
    renderer.info.update(count, gl.TRIANGLES, copies)
  }
  // A mirror draws the scene in the middle of another picture. The next picture sets up everything
  // anew, except the shape that Three takes to be in use.
  renderer.render = function (...rest) {
    material = undefined
    render.apply(this, rest)
    if (used !== believed) gl.bindVertexArray(believed)
    material = used = believed = undefined
  }
  // A graphics card that has lost everything gets new shapes.
  renderer.domElement.addEventListener('webglcontextrestored', () => {
    known = new WeakMap()
    drawings.set(renderer, known)
  })
}
