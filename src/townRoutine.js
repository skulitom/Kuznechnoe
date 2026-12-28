import { clockInLids } from './binReply.js'
import { oldSet } from './litterPlan.js'
import { spot, tableTop, teapotAt } from './teaPlan.js'
import { flatStep } from './flatPlan.js'
import { gravelDeparture, morningCollection } from './storyClock.js'
import { calendarSound, calendarUp, pinnedTrains } from './wallCalendar.js'
import { keyCount, keyInterval, returnedSignal } from './observerPlan.js'

const kitchen = spot(teapotAt, tableTop)
const taps = [1.12, 1.45]
const breakfast = 6 * 60 + 14, shot = 10 * 60, low = 12 * 60 + 20
// After the spoon, in the space where the knock used to fall on day two.
const radioStart = 2.12, radioEnd = radioStart + keyCount * keyInterval

// The hands set the appointment. Impacts and the page in flight take the
// same time on every watch. Joining, loading or setting the hands should
// never play a queue of missed sounds.
export function townRoutine(s, bins, sound, quarry, reduced) {
  const watch = s.watch
  let day = watch.day, high = watch.minutes
  let clink = Infinity, shake = Infinity, voltage = Infinity, paper = Infinity, train = Infinity, slide = Infinity
  const home = () => s.mode === 'walk' && s.stairStep === flatStep
  const replyAt = () => day === 2 ? 2.12 : .45
  function step(dt, host) {
    const now = watch.minutes
    const dawn = day !== watch.day
    if (dawn) {
      day = watch.day
      high = now
      clink = shake = voltage = paper = train = slide = Infinity
    }
    const crossed = minute => high < minute && minute <= now && now - minute < 3
    if (crossed(breakfast)) clink = 0
    const depart = high < gravelDeparture && now >= gravelDeparture
    const collect = high < morningCollection && now >= morningCollection
    if (crossed(gravelDeparture) && !reduced) train = 0
    if (crossed(morningCollection) && s.mode === 'walk' && !s.lidResponse && !s.replyFrom && !s.knock && !s.benchFare &&
        Math.hypot(s.x - oldSet.x, s.z - oldSet.z) < 28) {
      s.lidResponse = clockInLids(bins, oldSet)
      if (s.lidResponse) s.lidResponse.scheduled = true
    }
    const crossedShot = high < shot && now >= shot
    if (crossed(shot)) {
      if (host) quarry.scheduled()
      if (!reduced) slide = 0
    }
    if (crossed(low)) voltage = 0
    high = Math.max(high, now)
    // Two taps of the glass. The answering knock gradually gets ahead of them.
    if (clink < radioEnd && home()) {
      const hits = beat => clink <= beat && clink + dt > beat
      // It takes two hands to stir her tea. Interrupt her and the wall
      // can still answer, even when there was nothing for it to hear.
      const g = s.grandma
      if ((!g || g.act === 'spoon') && taps.some(hits)) {
        const glass = g && { x: g.x + .354 * Math.sin(g.yaw), y: g.y + 1.12, z: g.z + .354 * Math.cos(g.yaw) }
        sound('glassTap', glass ?? kitchen, .72)
      }
      if (day > 1 && calendarUp(s) && hits(replyAt())) sound('knock', calendarSound(s, this.paper), .42)
      const keys = calendarUp(s) && returnedSignal(s)?.keys
      if (keys) for (let i = 0; i < keyCount; i++) {
        if ((keys & 1 << i) && hits(radioStart + i * keyInterval)) sound('knock', calendarSound(s, this.paper), .24)
      }
    }
    const before = this.jolt, lift = this.lift, knocked = this.knocked
    clink += dt
    paper += dt
    train += dt
    voltage += dt
    shake += dt
    slide += dt
    if (shake < 1.9 && home() && ((shake >= .47 && shake - dt < .47) || (shake >= .75 && shake - dt < .75)))
      sound('clink', kitchen)
    return dawn || depart || collect || crossedShot || knocked !== this.knocked || before !== this.jolt ||
      lift !== this.lift || slide < .8 + dt || paper < .65 + dt || (train < 3.45 + dt && home())
  }
  return {
    step,
    // The same blast arrives over the existing walk connection on guests.
    shudder() { shake = 0 },
    turnPage() { paper = 0 },
    get stirring() { return high < breakfast || clink < 2.4 },
    get tap() {
      if (reduced || clink > 1.7) return 0
      // Hold contact through the frame that plays the tap, even at 25 Hz.
      const nearest = Math.min(Math.abs(taps[0] - clink), Math.abs(taps[1] - clink))
      return Math.max(0, 1 - Math.max(0, nearest - .04) / .095) ** 2
    },
    get paper() { return reduced ? 1 : Math.min(1, paper / .65) },
    // The paper remembers the reply even when nobody was there to hear it.
    get knocked() { return calendarUp(s) && day > 1 && high >= breakfast && clink > replyAt() },
    get signalKeys() { return this.knocked ? returnedSignal(s)?.keys ?? 0 : 0 },
    get departed() { return high >= gravelDeparture },
    get collection() { return high >= morningCollection },
    get slide() { return high >= shot ? Math.min(1, slide / .8) : 0 },
    get inkTravel() { return calendarUp(s) && this.departed ? Math.min(1, train / 3.45) : 0 },
    get lift() {
      if (!calendarUp(s) || day === 1 || reduced || !home()) return 0
      if (clink >= radioStart && clink < radioEnd && this.signalKeys) {
        const beat = (clink - radioStart) / keyInterval
        return this.signalKeys & 1 << Math.floor(beat) ? .16 * Math.sin(Math.PI * (beat % 1)) ** 2 : 0
      }
      const t = clink - replyAt()
      if (t < 0 || t >= .64) return 0
      return .36 * Math.abs(Math.sin(t * Math.PI / .32)) * (1 - t / .64) ** 2
    },
    get mains() {
      // A voltage sag, never enough to turn off a TV or spoil a print.
      return voltage < 3.2 ? 1 - (reduced ? .17 : .41) * Math.sin(Math.PI * voltage / 3.2) ** 2 : 1
    },
    get jolt() {
      if (reduced || !home()) return 0
      if (shake < 2) return .003 * Math.sin(shake * 34) * Math.sin(Math.PI * shake / 2) ** 2
      const t = clink - (clink < 1.45 ? 1.12 : 1.45)
      return t >= 0 && t < .33 ? .002 * Math.sin(33 * t) * (1 - t / .33) : 0
    },
    status() {
      return {
        day: watch.day, rings: Math.min(3, watch.day),
        ...(this.signalKeys && { signalKeys: this.signalKeys }),
        torn: s.calendar?.day === watch.day, pages: s.calendar?.count ?? 0,
        departed: this.departed, collection: this.collection, pinnedTrains: pinnedTrains(s.calendar),
        shake: shake < 2 ? 1 - shake / 2 : 0,
      }
    },
  }
}
