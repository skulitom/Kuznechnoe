// Three draws solid things in the order their materials were made. The town makes them one
// place at a time, so the graphics card went back and forth between the same few programs.
// Draw everything that shares a program together, then what shares a material, near to far.
// Three.js sends the shadow matrix of the sun again for each material. Send it when it changes.
export function settle(uniform) {
  if (!uniform) return
  const send = uniform.setValue, sent = []
  uniform.setValue = function (gl, matrices) {
    let same = sent.length > 0, n = 0
    for (const { elements } of matrices) for (let i = 0; i < 16; i++, n++) if (sent[n] !== elements[i]) {
      sent[n] = elements[i]
      same = false
    }
    if (!same) send.call(this, gl, matrices)
  }
}

export function drawOrder({ properties }) {
  const ranks = new Map()
  // A material has no program until it is first drawn. Settle its place after that.
  function rank(material) {
    const program = properties.get(material).currentProgram
    if (!program) return 0
    if (!ranks.has(program.id)) {
      ranks.set(program.id, material.id)
      settle(program.getUniforms().map.directionalShadowMatrix)
    }
    return material.drawRank = ranks.get(program.id)
  }
  return (a, b) => {
    const m = a.material, n = b.material
    return a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder ||
      (m === n ? 0 : (m.drawRank ?? rank(m)) - (n.drawRank ?? rank(n)) || m.id - n.id) ||
      a.materialVariant - b.materialVariant || a.z - b.z || a.id - b.id
  }
}
