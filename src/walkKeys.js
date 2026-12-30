// Both ends of a quick tap can arrive between two frames. Keep the tap until
// the next step. A held key has its usual full weight until it comes up.
export class WalkKeys extends Set {
  fresh = new Map()

  get shiftHeld() {
    return this.has('shift') || this.has('shiftRight')
  }

  get fast() {
    return this.shiftHeld || this.has('stride') || this.has('stickRun') || this.has('padRun')
      || this.has('touchSwim') || this.has('padSwim')
  }

  // On shore both holds end. In the water each control ends only its own.
  stopSwimming() {
    this.delete('touchSwim')
    this.delete('padSwim')
  }

  press(key, time) {
    // Several taps can finish in one slow frame. Keep their combined
    // duration until sample() caps it at one held step.
    if (!this.has(key)) this.fresh.set(key, { time, duration: this.fresh.get(key)?.duration ?? 0 })
    this.add(key)
  }

  release(key, time) {
    if (!super.delete(key)) return false
    const tap = this.fresh.get(key)
    // Two events can even have the same timestamp. Allow one 60 Hz step for
    // such a tap, without stretching it over a whole slow frame.
    if (tap) tap.duration += Math.max(1 / 60, (time - tap.time) / 1000)
    return true
  }

  // Sitting down cancels a step. Leaving the walk or losing focus cancels all of them.
  delete(key) {
    this.fresh.delete(key)
    return super.delete(key)
  }
  // A held crouch still ends on keyup over the map. A tapped crouch
  // stays down until the next tap. Neither should carry a step with it.
  stopMoving() {
    this.fresh.clear()
    for (const key of this) {
      if (!['c', 'ctrlLeft', 'ctrlRight', 'touchCrouch', 'padDuck', 'stride'].includes(key)) super.delete(key)
    }
  }
  clear() {
    this.fresh.clear()
    super.clear()
  }

  sample(dt) {
    const amount = key => {
      if (this.has(key)) return 1
      if (!this.fresh.size || !dt) return 0
      const tap = this.fresh.get(key)
      return tap ? Math.min(1, tap.duration / dt) : 0
    }
    const x = amount('d') - amount('a') + amount('arrowright') - amount('arrowleft')
    const z = amount('s') - amount('w') + amount('arrowdown') - amount('arrowup')
    const turn = amount('j') - amount('l')
    if (dt && this.fresh.size) this.fresh.clear()
    return { x, z, turn }
  }
}

export function walkControls(keyboard, keys, touch, currentPad) {
  let held
  function standStill() {
    keyboard.standStill()
    touch.stopMoving()
    keys.delete('padRun')
    const pad = currentPad()
    held = pad.move[0] || pad.move[1] ? pad : null
  }
  function sample(dt) {
    const motion = keys.sample(dt), pad = currentPad()
    // Ignore only the old tilt. Other controls can still start a step.
    if (held && ((!pad.move[0] && !pad.move[1]) || (pad.switched && pad !== held))) held = null
    motion.x += touch.move[0] + (held ? 0 : pad.move[0])
    motion.z += touch.move[1] + (held ? 0 : pad.move[1])
    return motion
  }
  return { standStill, sample }
}
