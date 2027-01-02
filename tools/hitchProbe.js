// Evaluated by profile_hitches.py after the walk is ready. Drive the page
// from inside the frame loop so the test runner's IPC never paces the walk.
async ({scenario, entrance, finger, courtyard, upstairs, arrivals, seasons, browserInput}) => {
  const frame = () => new Promise(requestAnimationFrame)
  const gestures = scenario === 'stadium' || scenario === 'church'
  const storyNight = scenario === 'tuesday-night-actions'
  const checkSleeves = storyNight || scenario === 'tuesday-summer-actions' || scenario === 'puffer-actions'
  const snacks = scenario === 'actions' || scenario === 'tuesday-actions' || checkSleeves
  const bottles = scenario === 'bottles'
  const stairRoute = scenario === 'stairs' || scenario === 'stairs-inventory'
  const inventory = scenario === 'inventory' || scenario === 'inventory-keys' || scenario === 'stairs-inventory'
  const roadTurn = scenario === 'road-turn'
  const paused = scenario === 'pause-resume'
  const resize = scenario === 'resize-resume' ? {} : null
  const returning = paused || !!resize || scenario === 'resume'
  const state = () => {
    const game = JSON.parse(render_game_to_text())
    const {mode, heading, x, z, timeOfDay, shop, apartment, flashlight, weather, elevation} = game
    const view = {mode, heading, x, z, timeOfDay, shop}
    if (seasons) Object.assign(view, {season: game.season, weather, event: game.event})
    if (snacks || bottles || returning || roadTurn || arrivals || inventory || stairRoute) Object.assign(view, {weather, season: game.season})
    if (arrivals) view.room = apartment.room
    if (inventory) {
      const dialog = document.querySelector('dialog[open]')
      view.page = dialog ? dialog.querySelector('.screen')?.dataset.page ?? 'other' : null
      view.packed = dialog?.querySelectorAll('.inventoryBag .slot[data-item]').length ?? 0
    }
    if (returning) Object.assign(view, {fov: game.verticalFov, pitch: game.pitchDown})
    if (stairRoute || roadTurn) Object.assign(view, {
      pitch: game.pitchDown, room: apartment.room, door: apartment.door,
      step: game.stairwell.step, front: game.stairwell.door,
    })
    if (storyNight) view.storyDay = game.watch?.day
    if (checkSleeves) Object.assign(view, { bareHands: !!game.phone.bareHands, top: game.phone.outfit?.top })
    if (snacks) Object.assign(view, {
      heard: !!game.phone.heard?.includes('Tishka'), tearing: game.posters.tearing,
      held: game.phone.held, eating: game.food.eating, left: game.food.left,
    })
    if (bottles) Object.assign(view, {
      pitch: game.pitchDown, hand: game.toss.hand, charging: game.toss.charging, force: game.toss.force,
      thrown: game.toss.thrown, broken: game.toss.lying.filter(item => item.broken).map(item => item.k),
    })
    if (scenario === 'flat') Object.assign(view, {room: apartment.room, flashlight})
    if (scenario === 'storm-shop') Object.assign(view, {weather, flashlight})
    if (scenario === 'station') Object.assign(view, {weather, elevation})
    if (scenario === 'swim') Object.assign(view, {wading: game.wading, swimming: game.swimming, diving: game.crouching, eye: game.eyeHeight})
    if (scenario === 'quarry') Object.assign(view, {lens: game.phone.binoculars, fov: game.verticalFov})
    if (gestures) Object.assign(view, {wrist: !document.querySelector('#wristGlance').hidden, waving: !!game.together.waving})
    return view
  }
  const directions = new Set()
  function movement(key, down) {
    if (!['w', 'a', 's', 'd'].includes(key)) return
    if (down) directions.add(key)
    else directions.delete(key)
  }
  function key(key, down) {
    movement(key, down)
    window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', {
      key, code: key === 'Shift' ? 'ShiftLeft' : /^[0-9]$/.test(key) ? 'Digit' + key : 'Key' + key.toUpperCase(),
      bubbles: true, cancelable: true
    }))
  }
  function tap(name) {
    key(name, true)
    key(name, false)
  }
  const start = state(), results = {}, profile = window.walkProfiler
  const action = profile && (gestures || snacks || bottles || returning || roadTurn || stairRoute || ['night', 'shop', 'storm-shop', 'swim', 'quarry'].includes(scenario))
  const completions = []
  async function measure(name, play, delay = 0, response = action && firstDraw(name)) {
    const gaps = [], origin = state(), frames = profile && []
    let stamp = await frame()
    while (performance.now() - window.walkReady < delay) stamp = await frame()
    // Start immediately before the input, then sample after each game frame.
    const previous = profile?.phase?.()
    const input = performance.now(), inputAfterReadyMs = input - window.walkReady
    let last = input
    async function step(turning = false) {
      const time = await frame(), now = performance.now()
      gaps.push(now - last)
      if (profile) {
        const sample = profile.sample(time)
        if (turning || directions.size) sample.motionInput = true
        frames.push(sample)
      }
      last = now
      // Match the game's 100 ms movement cap only for holding controls.
      // The recorded frame intervals above always include the whole stall.
      const dt = Math.min(100, time - stamp)
      stamp = time
      return dt
    }
    async function hold(ms) {
      while (ms > 0) ms -= await step()
    }
    if (response) response.start(last)
    try {
      await play(step, hold, input)
    } finally {
      if (response) response.stop()
    }
    results[name] = {start: origin, inputAfterReadyMs, gaps, end: state()}
    if (profile) results[name].frames = frames
    if (previous) completions.push(async () => {
      const end = await previous
      if (end > input) results[name].priorDrawMs = end - input
    })
  }

  // The test can request an input while the browser is still painting.
  // Mark delivery synchronously, before the next picture can be submitted.
  function watchInput() {
    if (!window.PerformanceObserver?.supportedEntryTypes?.includes('event'))
      throw Error('This browser does not report input through Event Timing')
    const entries = [], presses = new Map()
    const observer = new window.PerformanceObserver(list => entries.push(...list.getEntries()))
    observer.observe({type: 'event', durationThreshold: 16})
    return {
      press(name, key, step) {
        return this.request(name, key)(step)
      },
      request(name, key) {
        const type = key === 'click' ? 'pointerdown' : 'keydown'
        let down
        window.addEventListener(type, e => {
          down = e
          movement(key, true)
          presses.set(name, {key, type, at: e.timeStamp})
        }, {capture: true, once: true})
        window.inputCue = presses.size + 1
        const start = performance.now()
        return async step => {
          while (!down && performance.now() - start < 60000) await step()
          if (!down?.isTrusted || (key === 'click' ? down.button !== 0 : down.key !== key))
            throw Error('Unexpected input for ' + name)
        }
      },
      async release(key, step) {
        let up
        window.addEventListener('keyup', e => {
          up = e
          movement(key, false)
        }, {capture: true, once: true})
        window.releaseCue = presses.size
        const start = performance.now()
        while (!up && performance.now() - start < 60000) await step()
        if (!up?.isTrusted || up.key !== key) throw Error('Expected release of ' + key)
      },
      received(name, pose) {
        if (!presses.has(name)) return false
        if (pose) pose.afterPress = true
        return true
      },
      stop() {
        entries.push(...observer.takeRecords())
        observer.disconnect()
        delete window.inputCue
        delete window.releaseCue
        completions.push(() => {
          for (const [name, {key, type, at}] of presses) {
            // Fast presses may have no entry. Never borrow the next one's timing.
            const e = entries.find(e => e.name === type && Math.abs(e.startTime - at) < 1)
            const row = results[name]
            if (inventory) {
              Object.assign(row, {shortcut: key, keyAfterReadyMs: at - window.walkReady})
              if (e) Object.assign(row, {keyEventMs: e.duration,
                keyQueueMs: e.processingStart - e.startTime, keyHandlerMs: e.processingEnd - e.processingStart})
              continue
            }
            const leadMs = at - window.walkReady - row.inputAfterReadyMs
            row.browserEvent = {type, leadMs, submitMs: row.submitMs - leadMs, responseMs: row.redrawMs - leadMs}
            if (row.handDrawMs != null) Object.assign(row.browserEvent, {
              handSubmitMs: row.handSubmitMs - leadMs, handDrawMs: row.handDrawMs - leadMs,
            })
            if (e) {
              const related = e.interactionId ? entries.filter(v => v.interactionId === e.interactionId) : [e]
              Object.assign(row.browserEvent, {waitMs: e.processingStart - e.startTime,
                handlerMs: e.processingEnd - e.processingStart, paintMs: e.duration,
                longestMs: Math.max(...related.map(v => v.duration))})
            }
          }
        })
      },
    }
  }

  async function enterShop(hold) {
    key('e', true)
    key('e', false)
    await hold(850)
    key('w', true)
    await hold(2250)
    key('w', false)
  }

  // A game-loop tick can skip the scene while the previous draw is still
  // on the GPU. Fence the first real scene submission after input.
  function firstDraw(name, ready = () => true) {
    const gl = document.querySelector('#world').getContext('webgl2')
    const walking = returning && name === 'first' ||
      roadTurn && name === 'first-poster' || stairRoute && name === 'first-up'
    let started, submitMs, redrawMs, pending
    const lifting = snacks && browserInput && name.startsWith('hold-')
    let nextSubmitMs, nextDone, hand
    // The first picture can still be empty as the snack comes up from
    // below the screen. Look for a real draw attached to the player's
    // camera. Ignore the mirror, shadows and materials skipped by the game.
    function traceLift(renderer, mirror) {
      const restore = profile.trace(renderer, mirror)
      if (nextDone) return restore
      hand = false
      const draw = renderer.renderBufferDirect
      renderer.renderBufferDirect = function (camera, scene, geometry, material, object, group) {
        const before = renderer.info.render.calls
        draw.call(this, camera, scene, geometry, material, object, group)
        if (hand || renderer.info.render.calls === before || renderer.getRenderTarget()) return
        for (let p = object.parent; p; p = p.parent) if (p === camera) {
          hand = true
          break
        }
      }
      return () => {
        renderer.renderBufferDirect = draw
        restore?.()
      }
    }
    function submitted(info, canvas) {
      const pose = profile?.submitted(info, canvas)
      // Settings and the first turn towards the flat can redraw at rest.
      // Poses are rounded to centimetres. Allow for rounding at rest.
      const first = submitMs == null
      const step = walking && pose && Math.hypot(pose.x - start.x, pose.z - start.z) > .02
      const follow = nextSubmitMs == null && (step || hand)
      if (!info.calls || !first && !follow || !ready(pose)) return
      const sent = performance.now() - started, done = fence()
      if (first) {
        submitMs = sent
        pending = done?.then(ms => { redrawMs = ms })
      }
      if (follow) {
        if (hand) pose.hand = true
        if (resize) resize.restored = gl.canvas.width
        nextSubmitMs = sent
        nextDone = done
      }
    }
    function fence() {
      const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
      if (!mark) return
      gl.flush()
      return new Promise(done => {
        function poll() {
          const status = gl.clientWaitSync(mark, 0, 0)
          const elapsed = performance.now() - started
          if (status === gl.TIMEOUT_EXPIRED && elapsed < 60000) return setTimeout(poll, 4)
          gl.deleteSync(mark)
          done(status === gl.CONDITION_SATISFIED || status === gl.ALREADY_SIGNALED ? elapsed : NaN)
        }
        setTimeout(poll, 4)
      })
    }
    function complete() {
      if (gl.isContextLost() || Number.isNaN(redrawMs) || submitMs != null && !pending)
        throw Error('Failed to measure ' + name + ' redraw')
      if (redrawMs == null && performance.now() - started > 60000)
        throw Error('Missing ' + name + ' redraw')
      return redrawMs != null
    }
    return {
      start(time) {
        window.walkProfiler = { begin() {}, updated() {}, submit() {}, end() {}, ...profile, submitted }
        if (lifting) window.walkProfiler.trace = traceLift
        started = time ?? performance.now()
      },
      complete,
      stop() {
        if (profile) window.walkProfiler = profile
        else delete window.walkProfiler
        // Stop accepting submissions at the phase boundary. An existing
        // fence may finish later, without stretching this or the next input.
        completions.push(async () => {
          await pending
          if (!complete()) throw Error('Missing ' + name + ' redraw')
          Object.assign(results[name], {submitMs, redrawMs})
          if (nextSubmitMs != null || lifting) {
            const ms = await nextDone
            if (!Number.isFinite(ms)) throw Error('Failed to measure ' + (lifting ? 'hand' : 'first step') + ' in ' + name)
            Object.assign(results[name], lifting ?
              {handSubmitMs: nextSubmitMs, handDrawMs: ms} : {stepSubmitMs: nextSubmitMs, firstStepMs: ms})
          }
        })
      },
    }
  }

  async function throughRedraw(name, input, frames, ready) {
    const response = firstDraw(name, ready)
    await measure(name, async step => {
      input()
      let complete = false
      for (let i = 0; i < frames || !complete; i++) {
        await step()
        complete = response.complete()
      }
    }, 0, response)
  }

  async function switchWeather(name, weather) {
    const button = document.querySelector('#menu [data-weather="' + weather + '"]')
    if (!button || button.closest('[hidden]') || button.disabled) throw Error('Unavailable weather: ' + weather)
    await throughRedraw(name, () => button.click(), 12)
  }

  if (['turn', 'spins', 'power', 'weave', 'market'].includes(scenario)) {
    const canvas = document.querySelector('#world')
    // Same town lens on every visit. One continuous horizontal swipe, or
    // short relative mouse samples below the stray-delta filter threshold.
    let x = finger && finger.x - 6
    const move = dx => canvas.dispatchEvent(new PointerEvent('pointermove', {
      bubbles: true, pointerId: finger?.id ?? 1, pointerType: finger ? 'touch' : 'mouse',
      clientX: finger ? x -= dx : 0, clientY: finger?.y ?? 0, movementX: dx
    }))
    const turn = async (step, direction = 1) => {
      if (finger) move(direction * Math.PI / 12 * innerWidth / 1.7)
      else for (const dx of [38, 38, 38]) move(direction * dx)
      return step(true)
    }
    // Either renderer can skip a compass update while a draw is pending.
    // Older builds ignore the argument and return the full report.
    const heading = () => JSON.parse(render_game_to_text('heading')).heading
    if (scenario === 'weave' || scenario === 'market') {
      const headings = [], sprint = scenario === 'weave'
      await measure(scenario, async (step, hold) => {
        if (sprint) {
          key('Shift', true)
          key('w', true)
        } else await enterShop(hold)
        // Look right, left and back to the path. Space out the four
        // swings by simulation time, even on a slow device.
        for (let pass = 0; pass < (sprint ? 4 : 1); pass++) {
          let remaining = 1125
          for (const direction of [1, -1, -1, 1]) {
            for (let n = 0; n < (sprint ? 2 : 6); n++) remaining -= await turn(step, direction)
            headings.push(heading())
          }
          if (sprint) await hold(remaining)
        }
        if (sprint) {
          key('w', false)
          key('Shift', false)
        }
        for (let i = 0; i < 12; i++) await step()
      })
      results[scenario].headings = headings
    } else if (scenario === 'spins' || scenario === 'power') {
      const power = scenario === 'power'
      if (power) {
        // Run west on the road outside the substation. Stop opposite
        // the garage, still on the road, before looking back at the gate.
        await measure('road', async (_, hold) => {
          key('Shift', true)
          key('w', true)
          await hold(7200)
          key('w', false)
          key('Shift', false)
          await hold(400)
        })
      }
      // The road measures the first reversal cold. The longer case warms up first.
      const headings = []
      const lap = async (step, direction) => {
        for (let i = 1; i <= 24; i++) {
          await turn(step, direction)
          if (i % 6 === 0) headings.push(heading())
        }
      }
      if (!power) await lap(frame, 1)
      await measure('spins', async step => {
        for (const direction of power ? [-1, 1] : [-1, 1, -1, 1]) await lap(step, direction)
        for (let i = 0; i < 24; i++) await step()
      })
      results.spins.headings = headings
    } else for (const pass of ['first', 'repeat']) {
      const headings = []
      await measure(pass, async step => {
        for (let i = 1; i <= 36; i++) {
          await turn(step)
          if (i % 12 === 0) headings.push(heading())
        }
        // Include work deferred until the player stops turning.
        for (let i = 0; i < 24; i++) await step()
      })
      results[pass].headings = headings
      if (pass === 'first') {
        for (let i = 0; i < 12; i++) await turn(frame)
        for (let i = 0; i < 12; i++) await frame()
      }
    }
  } else if (bottles) {
    const canvas = document.querySelector('#world'), button = document.querySelector('#throw')
    if (finger) canvas.dispatchEvent(new PointerEvent('pointercancel', {pointerId: finger.id, pointerType: 'touch'}))
    function aim(down) {
      if (finger) {
        if (button.hidden) throw Error('Missing throw control')
        button.dispatchEvent(new PointerEvent(down ? 'pointerdown' : 'pointerup', {
          bubbles: true, cancelable: true, pointerType: 'touch', pointerId: finger.id,
          isPrimary: true, button: 0, buttons: down ? 1 : 0,
        }))
      } else canvas.dispatchEvent(new MouseEvent(down ? 'mousedown' : 'mouseup', {
        bubbles: true, cancelable: true, button: 2, buttons: down ? 2 : 0,
      }))
    }
    for (const [slot, kind, item] of [['1', 'full', 'pepsi'], ['2', 'empty', 'rest-pepsi']]) {
      await measure('hold-' + kind, async (_, hold) => { tap(slot); await hold(1300) })
      await measure('aim-' + kind, async (_, hold) => { aim(true); await hold(1600) })
      const name = 'break-' + kind
      // Flight is visible too. Time the first picture after impact, including
      // the travel from the hand, and keep measuring until the fragments settle.
      await measure(name, async (_, hold) => { aim(false); await hold(2400) }, 0, profile && firstDraw(name, pose => {
        if (!pose || !state().broken.includes(item)) return false
        pose.broken = item
        return true
      }))
    }
  } else if (snacks) {
    const canvas = document.querySelector('#world')
    const pointer = (type, buttons = 0) => canvas.dispatchEvent(new PointerEvent(type, {
      bubbles: true, cancelable: true, pointerType: finger ? 'touch' : 'mouse',
      pointerId: finger?.id ?? 1, isPrimary: true, button: 0, buttons,
      clientX: finger?.x ?? innerWidth / 2, clientY: finger?.y ?? innerHeight / 2,
    }))
    // Reuse the active touch ID for pointer capture, without a lingering drag.
    if (finger) pointer('pointercancel')
    function bite() {
      pointer('pointerdown', 1)
      pointer('pointerup')
      if (!finger) canvas.dispatchEvent(new MouseEvent('mouseup', {bubbles: true, button: 0}))
    }
    const input = browserInput && watchInput()
    async function act(name, key, length) {
      let pose
      // Ignore any background draw during the trip to Playwright and back.
      const response = input ? firstDraw(name, view => input.received(name, view)) : undefined
      await measure(name, async (step, hold) => {
        if (input) await input.press(name, key, step)
        else if (key === 'click') bite()
        else tap(key)
        await hold(400)
        pose = state()
        await hold(length - 400)
      }, 0, response)
      results[name].pose = pose
    }
    try {
      await act('poster', 'e', 2600)
      for (const [slot, food] of [['1', 'stakan'], ['2', 'lakomka']]) {
        await act('hold-' + food, slot, 1300)
        await act('open-' + food, 'click', 2600)
        await act('bite-' + food, 'click', 1900)
        await act('stow-' + food, slot, 1100)
      }
    } finally {
      if (input) input.stop()
    }
  } else if (returning) {
    const locked = !!document.pointerLockElement
    if (locked) {
      document.exitPointerLock()
      for (let i = 0; i < 30 && document.pointerLockElement; i++) await frame()
      if (document.pointerLockElement) throw Error('Could not release the mouse')
    }
    if (document.querySelector('#settingsMenu').hidden) document.querySelector('#settings').click()
    await frame()
    if (paused) {
      document.querySelector('#goMainMenu').click()
      await frame()
    }
    document.querySelector(paused ? '#menuSettings' : '#tuning').click()
    document.querySelector('#tab-display').click()
    const record = document.querySelector('#recordFreezes')
    record.click()
    if (record.getAttribute('aria-checked') !== 'true') throw Error('Freeze recording did not start')
    function resolution(value) {
      const slider = document.querySelector('[data-tune="resolution"]')
      const start = performance.now()
      slider.value = value
      slider.dispatchEvent(new Event('input', {bubbles: true}))
      slider.dispatchEvent(new Event('change', {bubbles: true}))
      return performance.now() - start
    }
    // Lowering the resolution can wait on earlier draws, before the
    // first walk interval starts. Time the two handlers separately.
    const width = () => document.querySelector('#world').width
    if (resize) {
      resize.before = width()
      resize.reduceMs = resolution(.75)
    }
    for (let i = 0; i < 10; i++) await frame()
    if (resize) {
      for (let i = 0; i < 60 && width() >= resize.before; i++) await frame()
      resize.reduced = width()
      if (!resize.reduced || resize.reduced >= resize.before) throw Error('3D resolution did not decrease')
    }
    // The pause menu stops the game loop, even after closing Settings.
    // Start at the click that gives control back, before taking a step.
    if (paused) {
      document.querySelector('#dismiss').click()
      await frame()
    }
    const button = document.querySelector(paused ? '.resumeWalk #menuExplore' : '#dismiss')
    const world = document.querySelector('#world')
    let firstPress
    async function resume(step) {
      if (!browserInput) {
        button.click()
        await step()
      } else {
        button.scrollIntoView({block: 'center'})
        const {x, y, width, height} = button.getBoundingClientRect()
        const point = [x + width / 2, y + height / 2]
        if (!button.contains(document.elementFromPoint(...point))) throw Error('Covered Resume control')
        let down, click
        button.addEventListener('pointerdown', e => { down = e }, {once: true})
        const pressed = new Promise(resolve => {
          button.addEventListener('click', e => {
            click = e
            // Request W as soon as the controls are available, even if
            // the next frame takes seconds. Keep sampling the entire wait.
            function ready() {
              if (locked && document.pointerLockElement !== world) return
              if (locked) document.removeEventListener('pointerlockchange', ready)
              const at = performance.now()
              firstPress = input.request('first', 'w')
              completions.push(() => { results.first.controlMs = at - down.timeStamp })
            }
            if (locked && document.pointerLockElement !== world) {
              document.addEventListener('pointerlockchange', ready)
              if (!paused) window.captureNeeded = true
            } else ready()
            resolve()
          }, {once: true})
        })
        window.resumePoint = point
        // There are no game frame diagnostics while paused. Include that
        // wait in the first interval, starting the samples on return.
        if (paused) {
          await pressed
          await step()
        } else {
          const start = performance.now()
          while (!click && performance.now() - start < 60000) await step()
        }
        if (!down?.isTrusted || down.button !== 0 || !click?.isTrusted) throw Error('Missing Resume click')
        completions.push(() => {
          results.first.resumeLeadMs = down.timeStamp - window.walkReady - results.first.inputAfterReadyMs
        })
      }
      if (locked) {
        if (!paused && !browserInput && document.pointerLockElement !== world) {
          world.dispatchEvent(new PointerEvent('pointerdown', {bubbles: true, pointerType: 'mouse', button: 0}))
        }
        for (let i = 0; i < 30 && document.pointerLockElement !== world; i++) await step()
        if (document.pointerLockElement !== world) throw Error('Did not resume the walk')
      }
    }
    const input = browserInput && watchInput()
    try {
      for (const pass of ['first', 'repeat']) {
        for (const go of ['w', 's']) {
          const name = pass + (go === 's' ? '-return' : '')
          // Redrawing on close is not a response to W. Keep the whole
          // wait in the phase and measure the key separately too.
          const response = input ? firstDraw(name, pose => input.received(name, pose)) : undefined
          await measure(name, async (step, hold) => {
            if (name === 'first') {
              // Include the resize itself even if it blocks before the next frame.
              if (resize) resize.restoreMs = resolution(1)
              await resume(step)
            }
            if (input && name === 'first') await firstPress(step)
            else if (input) await input.press(name, go, step)
            else key(go, true)
            await hold(1950)
            if (resize && name === 'first' && !profile) resize.restored = width()
            if (input) await input.release(go, step)
            else key(go, false)
            await hold(450)
          }, 0, response)
          if (resize && name === 'first') results.first.resize = resize
        }
      }
    } finally {
      if (input) input.stop()
    }
  } else if (scenario === 'sprint') {
    await measure('sprint', async (_, hold) => {
      key('Shift', true)
      key('w', true)
      await hold(4500)
      key('w', false)
      key('Shift', false)
    })
  } else if (scenario === 'shop') {
    // The old street can still draw before the hash change takes effect.
    // Keep the same time at the door, even if that first picture is late.
    let arrived = false
    await measure('arrival', async (_, hold) => {
      if (profile) window.addEventListener('hashchange', () => { arrived = true }, { once: true })
      window.location.hash = 'walk=' + entrance
      await hold(1200)
    }, 0, profile && firstDraw('arrival', () => arrived))
    await measure('entry', (_, hold) => enterShop(hold))
  } else if (scenario === 'storm-shop') {
    document.querySelector('#season').click()
    await switchWeather('storm', 'thunderstorm')
    if (!document.querySelector('#menu').hidden) document.querySelector('#season').click()
    await measure('entry', (_, hold) => enterShop(hold))
    for (const name of ['light-on', 'light-off']) {
      await measure(name, async step => {
        document.querySelector('#flashlight').click()
        for (let i = 0; i < 16; i++) await step()
      })
    }
    if (document.querySelector('#menu').hidden) document.querySelector('#season').click()
    await switchWeather('clear', 'clear')
  } else if (scenario === 'swim') {
    let shallows
    await measure('enter', async (_, hold) => {
      key('w', true)
      await hold(1600)
      shallows = state()
      await hold(3500)
      key('w', false)
    })
    results.enter.shallows = shallows
    await measure('dive', async (_, hold) => {
      key('c', true)
      await hold(1200)
    })
    await measure('surface', async (_, hold) => {
      key('c', false)
      await hold(1200)
    })
    await measure('ashore', async (_, hold) => {
      key('Shift', true)
      key('s', true)
      await hold(5700)
      key('s', false)
      key('Shift', false)
      await hold(600)
    })
  } else if (scenario === 'quarry') {
    // Repeatedly change the level of detail without rotating the camera.
    for (const name of ['zoom', 'wide', 'zoom-again', 'wide-again']) {
      await measure(name, async (_, hold) => {
        tap('b')
        await hold(1300)
      })
    }
  } else if (scenario === 'bridge') {
    // Keep both ends of the transition in the sample, including the
    // return to the 3D view after the first map has been painted.
    for (const visit of ['first', 'repeat']) {
      const response = profile ? firstDraw(visit) : null
      let opened, closeAfterMs
      await measure(visit, async (_, hold, input) => {
        tap('m')
        await hold(2900)
        opened = state()
        // The first WebGL picture answers the second key press. Keep
        // the time spent looking at the map out of the response.
        const close = performance.now()
        closeAfterMs = close - input
        response?.start(close)
        try {
          tap('m')
          await hold(1300)
        } finally {
          response?.stop()
        }
      })
      Object.assign(results[visit], {opened, closeAfterMs})
    }
  } else if (gestures) {
    for (const name of ['watch', 'wave', 'watch-again', 'wave-again']) {
      const watch = name.startsWith('watch')
      let pose
      await measure(name, async (_, hold) => {
        tap(watch ? 't' : 'v')
        await hold(700)
        pose = state()
        if (watch) tap('t')
        await hold(watch ? 700 : 1500)
      })
      results[name].pose = pose
    }
  } else if (scenario === 'station') {
    for (const [name, control] of [['outbound', 'w'], ['return', 's']]) {
      await measure(name, async (_, hold) => {
        key(control, true)
        await hold(4000)
        key(control, false)
        await hold(400)
      })
    }
    document.querySelector('#season').click()
    await switchWeather('storm', 'thunderstorm')
    await switchWeather('clear', 'clear')
    await switchWeather('storm-repeat', 'thunderstorm')
  } else if (scenario === 'storefront') {
    // Face the entrance from the clear lane behind the parked cars. Keep
    // looking at the shop while crossing its frontage in both directions.
    for (const pass of ['first', 'repeat']) {
      let turnaround
      await measure(pass, async (_, hold) => {
        key('d', true)
        await hold(4000)
        key('d', false)
        turnaround = state()
        key('a', true)
        await hold(4000)
        key('a', false)
        await hold(400) // let the walker come to rest before checking the return
      })
      results[pass].turnaround = turnaround
    }
  } else if (stairRoute || roadTurn) {
    // Follow the landings in test_doorstep in both directions. No walk
    // links, time overrides or fixed number of frames per metre.
    const canvas = document.querySelector('#world')
    const landing = [1215.516, 90.202], bottom = [1211.797, 88.714]
    const stairs = [landing, bottom, [1212.332, 87.377], [1216.051, 88.865], landing, bottom]
    const hall = [[1213.54, 95.195], [1214.428, 93.461], [1214.753, 92.352]]
    const rad = Math.PI / 180, part = n => Math.min(28, Math.max(-28, n))
    let px = finger?.x, py = finger?.y
    function aim(view, heading, pitch) {
      const yaw = ((heading - view.heading + 540) % 360 - 180) * rad
      const tilt = (pitch - view.pitch) * rad
      if (finger) {
        px -= yaw * innerWidth / 1.7
        py -= tilt * innerWidth / (1.7 * .75)
        canvas.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true, pointerId: finger.id, pointerType: 'touch', clientX: px, clientY: py,
        }))
        return
      }
      let dx = Math.round(yaw / .0023), dy = Math.round(tilt / .0023)
      while (dx || dy) {
        canvas.dispatchEvent(new PointerEvent('pointermove', {
          bubbles: true, pointerType: 'mouse', movementX: part(dx), movementY: part(dy),
        }))
        dx -= part(dx)
        dy -= part(dy)
      }
    }
    async function walk(step, hold, path, heading, pitch) {
      let moving = false
      try {
        for (const [x, z] of path) {
          // Allow a slow real frame to finish. Only time spent taking
          // actual steps counts against the stuck-walker check.
          let remaining = roadTurn ? 18000 : 6000
          for (;;) {
            const view = state()
            if (Math.hypot(x - view.x, z - view.z) < .2) break
            if (remaining <= 0) throw Error('Missed waypoint ' + [x, z] + ' at ' + [view.x, view.z, view.step])
            aim(view, Math.atan2(x - view.x, view.z - z) / rad, roadTurn ? 6 : 17)
            if (!moving) {
              moving = true
              key('w', true)
            }
            remaining -= await step()
          }
        }
      } finally {
        if (moving) key('w', false)
      }
      await hold(320)
      if (heading !== undefined) await face(step, hold, heading, pitch, 480)
    }
    async function face(step, hold, heading, pitch, ms) {
      for (let i = 0; i < 3; i++) {
        aim(state(), heading, pitch)
        await step()
      }
      await hold(ms)
    }
    for (const pass of ['first', 'repeat']) {
      if (roadTurn) {
        // Keep the approach on foot. The return brings water into view
        // before the last turn puts it behind the walker.
        const route = [
          [1214.9, 118.3], [1194.1, 101.9], [1194.24, 90], [1195.15, 87.6], [1195.66, 86.28],
          [1197.18, 82.25], [1199, 80.3], [1206.8, 81], [1209.86, 86.183],
        ]
        await measure(pass + '-poster', (step, hold) => walk(step, hold, route.slice(1), 111.8, 15))
        await measure(pass + '-road', (step, hold) => walk(step, hold, route.slice(0, -1).reverse()))
        await measure(pass + '-turn', (step, hold) => face(step, hold, start.heading, 6, 900))
        continue
      }
      await measure(pass + '-up', async (step, hold) => {
        await walk(step, hold, [[1209.32, 87.72]], 111.8, 14)
        if (!state().front) {
          tap('e')
          await hold(1150)
        }
        await walk(step, hold, stairs.slice(4).reverse(), 21.8, 17)
        await walk(step, hold, stairs.slice(0, 4).reverse(), 201.8, 19)
      })
      await measure(pass + '-in', async (step, hold) => {
        if (!state().door) {
          tap('e')
          await hold(1150)
        }
        await walk(step, hold, hall.slice().reverse(), 292, 21)
      })
      await measure(pass + '-out', async (step, hold) => {
        await walk(step, hold, hall, 21.8, 19)
        await walk(step, hold, stairs, 291.8, 16)
        await walk(step, hold, [[1207.146, 86.854], [1204.94, 86.38]], 111.8, 15)
      })
    }
  } else if (arrivals) {
    // Keep the renderer alive between links. Loading a new game at each
    // destination would prepare its first view behind a loading screen.
    for (const visit of ['first', 'repeat']) {
      for (const [place, link] of Object.entries(arrivals)) {
        // Setting the hash queues a navigation event. Do not mistake
        // a final frame from the old view for the destination.
        let arrived = false
        await throughRedraw(visit + '-' + place, () => {
          window.addEventListener('hashchange', () => { arrived = true }, { once: true })
          window.location.hash = 'walk=' + link
        }, 14, () => arrived)
      }
    }
  } else if (scenario === 'flat') {
    // Visit the exact same upstairs view twice. Measure the action and
    // return separately so a slow first visit cannot hide a repeat stall.
    for (const visit of ['first', 'repeat']) {
      await measure(visit, async step => {
        location.hash = 'walk=' + upstairs
        for (let i = 0; i < 6; i++) await step()
        document.querySelector('#flashlight').click()
        for (let i = 0; i < 6; i++) await step()
      })
      await measure(visit + '-return', async step => {
        document.querySelector('#flashlight').click()
        location.hash = 'walk=' + courtyard
        for (let i = 0; i < 12; i++) await step()
      })
    }
  } else if (seasons) {
    const menu = document.querySelector('#menu')
    if (menu.hidden) document.querySelector('#season').click()
    function choose(key, value) {
      const button = menu.querySelector(`[data-${key}="${value}"]`)
      if (!button || button.closest('[hidden]') || button.disabled) throw Error('Unavailable ' + key + ' ' + value)
      button.click()
      if (button.getAttribute('aria-pressed') !== 'true' || menu.querySelectorAll('[aria-pressed=true]').length !== 4)
        throw Error('Unexpected menu selection after ' + key + ' ' + value)
    }
    // Change all four controls before the next frame, then insist on a
    // completed picture so a slower renderer cannot skip an entire season.
    for (const [name, [season, weather, time, event]] of Object.entries(seasons)) {
      await throughRedraw(name, () => {
        choose('season', ['Spring', 'Summer', 'Autumn', 'Winter'].indexOf(season))
        choose('weather', weather)
        choose('time', time)
        choose('event', event)
      }, 18)
    }
  } else if (scenario === 'night') {
    await measure('night', async (_, hold) => {
      document.querySelector('#menu [data-time=night]').click()
      await hold(3000)
    }, 3000)
  }
  if (inventory) {
    // These panels are painted by the browser. The world can stop
    // drawing while they are open, so measure the callback gaps.
    const input = scenario !== 'inventory' && watchInput()
    try {
      for (const name of ['first', 'repeat', 'phone']) {
        const shortcut = name === 'phone' ? 'z' : 'i'
        for (const phase of [name, name + '-close']) {
          await measure(phase, async (step, hold) => {
            if (input) await input.press(phase, shortcut, step)
            else tap(shortcut)
            await hold(1800)
          }, 0, null)
        }
      }
    } finally {
      if (input) input.stop()
    }
  }
  if (profile) {
    delete window.walkProfiler
    await profile.close()
  }
  for (const finish of completions) await finish()
  return {start, results}
}
