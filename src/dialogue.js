import { dialogueTakes } from './dialogueTakes.js'
import { breakfastLines, grandmaLines } from './grandmaLines.js'
import { english, tr } from './language.js'
import { pickerLines } from './pickerLines.js'
import { watchPost } from './pickerPlan.js'
import { readingTime } from './words.js'

// At breakfast Grandma uses the same wordless invitations and toast.
const mealSounds = { forEveryone: 'greet', byNapkin: 'askKettle', breakfast: 'greet', poured: 'askKettle', plate: 'hello', together: 'toast' }
const aside = new Set(['wave', 'shush', 'stroke', 'gather', 'pulse'])
const greetings = ['wave', 'hello', 'back'], dressings = ['help', 'bandage']
const speaker = picker => picker ? tr('Степан Фомич', 'Stepan Fomich') : tr('Бабушка', 'Grandma')

// Sample just the syllable at the current audio playhead. In particular, a
// quiet pause, a hidden tab or a slow frame shouldn't leave her mouth open.
function speaking(samples, rate, time) {
  const start = Math.max(0, Math.floor((time - .025) * rate))
  const end = Math.min(samples.length, start + Math.round(.06 * rate))
  let sum = 0
  for (let i = start; i < end; i += 4) sum += samples[i] ** 2
  const level = Math.sqrt(sum * 4 / Math.max(1, end - start))
  return Math.min(1, Math.max(0, (level - .008) * 5.6))
}

// A reply replaces a greeting, never the other way round. The actor, words,
// take and button all belong to the same turn, even during a slow download.
export function dialogue(s, decode, output, { covered, caption, pickerPose, reduced, subtitleScale = () => 1 }) {
  let recording, turn, waves = 0, help = 0
  // Just this walk's character replies, newest first. Keep the actual words
  // in both languages. The table may have changed by the time we look back.
  const recent = []
  function remember(picker, words) {
    if (recent[0]?.picker === picker && recent[0].words[0] === words[0]) return
    recent.unshift({ picker, words })
    if (recent.length > 12) recent.pop()
  }
  function stopAudio() {
    if (!turn?.audio) return
    const { source, gain, context } = turn.audio
    const t = context.currentTime
    gain.gain.setTargetAtTime(0, t, .007)
    source.stop(t + .045)
    turn.audio = null
    if (turn.face) turn.face.speaking = 0
  }
  function stop() {
    if (!turn) return
    stopAudio()
    if (turn.button) turn.button.setAttribute('aria-pressed', 'false')
    else if (turn.shown) caption()
    turn = null
  }
  function mute() {
    if (!turn) return
    if (turn.button) return stop()
    stopAudio()
    turn.silent = true
  }
  function current({ button, english: language, day, picker, at }) {
    if (s.mode !== 'walk' || language !== english || day !== s.watch?.day) return false
    if (button) return button.isConnected && !button.closest('[hidden]') && button.closest('dialog')?.open
    return picker ? at === watchPost(s.season) : at && at.act !== 'sleep'
  }
  function nearby({ at, picker }) {
    return (picker || at.visible) && Math.hypot(at.x - s.x, at.z - s.z) <= (picker ? 11 : 8)
  }
  function show(line) {
    line.shown = true
    caption(speaker(line.picker), line.words)
  }
  function place({ at, audio }) {
    const { context, gain, pan } = audio
    const dx = at ? at.x - s.x : 0, dz = at ? at.z - s.z : 0
    const distance = Math.hypot(dx, dz)
    const level = .42 / (1 + .22 * Math.max(0, distance - 2))
    gain.gain.setTargetAtTime(level, context.currentTime, .04)
    const side = dx * Math.cos(s.yaw) - dz * Math.sin(s.yaw)
    pan?.pan.setTargetAtTime(.55 * side / Math.max(distance, 1), context.currentTime, .06)
  }
  async function play(line, [offset, duration]) {
    // Both characters share one small bank of wordless sounds.
    recording ??= decode('chatter').catch(() => {
      recording = null
      return null
    })
    const buffer = await recording
    if (turn !== line || line.silent) return
    if (!current(line)) return stop()
    if (!line.button && (covered() || !nearby(line))) return mute()
    const out = output()
    if (!out || !buffer || performance.now() >= line.until) return mute()
    const { context, master } = out
    const source = context.createBufferSource(), gain = context.createGain(), pan = context.createStereoPanner?.()
    source.buffer = buffer
    gain.gain.value = 0
    source.connect(gain)
    if (pan) gain.connect(pan).connect(master)
    else gain.connect(master)
    const start = context.currentTime
    line.audio = { context, source, gain, pan, offset, start, duration }
    if (line.face) line.audio.samples = buffer.getChannelData(0)
    place(line)
    source.start(start, offset, duration)
    if (line.button) line.until = performance.now() + duration * 1000
  }
  function speak(key, button) {
    if (button && turn?.button === button) return stop()
    if (!button && turn && (turn.button || aside.has(key))) return
    const picker = Object.hasOwn(pickerLines, key)
    const at = button ? null : picker ? watchPost(s.season) : s.grandma
    const face = reduced || button ? null : picker ? pickerPose : s.grandma
    const line = { at, face, picker, button, english, day: s.watch?.day }
    if (!current(line) || !button && !nearby(line)) return
    const hidden = !button && covered()
    if (hidden && aside.has(key)) return
    if (key === 'wave') key = greetings[waves++ % greetings.length]
    if (key === 'help') key = dressings[help++ % dressings.length]
    const words = picker ? pickerLines[key] : grandmaLines[key] ?? breakfastLines(s.tea)[key]
    const take = dialogueTakes[mealSounds[key] ?? key]
    if (button && (!take || !output())) return
    stop()
    turn = line
    if (button) button.setAttribute('aria-pressed', 'true')
    else {
      remember(picker, words)
      line.words = tr(...words)
      line.left = readingTime(line.words)
      // A confirmed answer can arrive behind the phone. Show it once the
      // view is clear, without playing a voice from an earlier moment.
      if (hidden) return mute()
      show(line)
    }
    // A slow download must not start a gesture long after its cue.
    line.until = performance.now() + 2500
    if (output() && take) play(line, take).catch(() => {
      if (turn === line) mute()
    })
  }
  function step(dt = 0) {
    if (!turn) return false
    if (!current(turn) || turn.button && performance.now() >= turn.until) {
      stop()
      return true
    }
    if (!turn.button) {
      if (covered()) {
        if (!turn.shown) return false
        mute()
        caption()
        turn.shown = false
        return true
      }
      // A menu, a hidden tab and a paused game cost no reading time.
      if (!turn.shown) show(turn)
      if ((turn.left -= dt / subtitleScale()) <= 0) {
        stop()
        return true
      }
      if (!turn.silent && !nearby(turn)) {
        mute()
        return true
      }
    }
    const { audio, face } = turn
    if (!audio) return false
    const elapsed = audio.context.currentTime - audio.start
    if (elapsed >= audio.duration) {
      stopAudio()
      return true
    }
    place(turn)
    if (!audio.samples) return false
    face.speaking = speaking(audio.samples, audio.source.buffer.sampleRate, audio.offset + elapsed)
    return true
  }
  return {
    speak, step, mute, stop,
    get playing() { return !!turn?.audio },
    get recent() { return recent.map(({ picker, words }) => ({ picker, who: speaker(picker), words: tr(...words) })) },
  }
}
