import assert from 'node:assert/strict'
import test from 'node:test'
import { play } from '../src/gameMode.js'
import { english, toggleLanguage } from '../src/language.js'
import { doubleSided, unreadFace } from '../src/paperIndex.js'
import { readPaper } from '../src/paperReading.js'
import { pocket } from '../src/pocket.js'
import { travelPaper } from '../src/travelPaper.js'

test.beforeEach(() => play('tuesday'))
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

const id = 'railTicket'
const pass = Object.freeze({ railway: 3, claim: { mark: 'pine' }, pencil: [22, 1323, 5671] })
const stop = Object.freeze({ x: 572.123, z: -1481.456, yaw: 1.234 })
const ticket = bag => travelPaper(id, {}, bag)
const slip = (coachPrint, more) => ticket(Object.freeze({ ...pass, coachPrint, ...more })).back

test('even a paired hand cannot make the outbound or return half a pass', () => {
  for (const railway of [1, 2, 3]) {
    const bag = { ...pass, railway, coachPrint: 3 }
    assert.equal(doubleSided(id, bag), railway === 3)
    assert.equal(!!ticket(bag).back, railway === 3)
    assert.equal(ticket(bag).front, ticket({ ...bag, coachPrint: 0 }).front)
  }
})

test('the passenger, window and time punches precede the discovery of the return stub', () => {
  for (const en of [false, true]) {
    if (en) toggleLanguage()
    const faces = [0, 1, 2].map(stage => slip(stage))
    assert.equal(new Set(faces).size, 3)
    for (const [stage, face] of faces.entries()) {
      assert.match(face, en ? />COACH 01</ : />ВАГОН 01</)
      assert.match(face, en ? />SEAT 7–20</ : />МЕСТО 7–20</)
      assert.match(face, en ? />Passengers · 1</ : />Пассажиров · 1</)
      assert.match(face, en ? /second window from the open door/ : /втором окне от открытой двери/)
      assert.match(face, />23:59<[\s\S]*>06:00</)
      assert.doesNotMatch(face, /RETURN STUB|ОБРАТНЫЙ ТАЛОН|USED|ПОГАШЕН|platform|платформ/)
      assert.equal(face, slip(stage, { seatReturn: stop, seatUsed: true }))
    }
    assert.doesNotMatch(faces[1], /mirror image|отражение/)
    assert.match(faces[2], en ? /mirror image/ : /отражение/)
  }
})

test('only the local validated pencil line and dies supply the personal marks', () => {
  assert.match(slip(1), /carbonLabel/)
  assert.notEqual(slip(1), slip(1, { pencil: [1, 2] }))
  for (const stage of [1, 3]) {
    assert.notEqual(slip(stage), slip(stage, { claim: { mark: 'fish' } }))
    const invalid = '<script>invalid</script>'
    assert.doesNotMatch(slip(stage, { claim: { mark: invalid }, pencil: [invalid] }), /invalid|carbonLabel/)
  }
})

test('the paired stub distinguishes unreserved, valid today and tomorrow, last morning and used', () => {
  for (const en of [false, true]) {
    if (en) toggleLanguage()
    const saved = overnight => slip(3, { seatReturn: { ...stop, overnight } })
    assert.match(slip(3), en ? /First trip to the station/ : /Первая поездка на станцию/)
    assert.match(saved(false), en ? /Also valid tomorrow/ : /Действует и завтра/)
    assert.match(saved(true), en ? /Until dawn/ : /До рассвета/)
    for (const face of [saved(false), saved(true)]) {
      assert.match(face, en ? /From the platform/ : /С платформы/)
      assert.doesNotMatch(face, /button|572\.123|-1481\.456|1\.234/)
    }
    const used = slip(3, { seatUsed: true })
    assert.match(used, en ? />USED</ : />ПОГАШЕН</)
    assert.doesNotMatch(used, /RETURN STUB|ОБРАТНЫЙ ТАЛОН|platform|платформ/)
  }
})

test('only the back becomes unread as the hands and the reservation change', () => {
  let data = JSON.stringify({ neural: true, issued: true, railway: 3 })
  const store = { getItem: () => data, setItem(_, value) { data = value } }
  const load = () => pocket(undefined, () => store, null)
  const bag = load()
  assert.ok(readPaper(id, bag, 1))
  function inspect() {
    assert.equal(unreadFace(id, bag), 'back')
    const before = bag.state()
    const { back } = ticket(bag)
    assert.deepEqual(bag.state(), before)
    assert.ok(readPaper(id, bag, 1, true))
    assert.equal(unreadFace(id, load()), undefined)
    return back
  }
  const first = inspect()
  assert.ok(bag.pressCoach('outside'))
  assert.notEqual(inspect(), first)
  bag.nextDay()
  assert.match(inspect(), /отражение/)
  assert.ok(bag.pressCoach('inside'))
  assert.match(inspect(), /ОБРАТНЫЙ ТАЛОН/)
  assert.ok(bag.reserveSeat(stop))
  assert.match(inspect(), /Действует и завтра/)
  bag.nextDay()
  assert.match(inspect(), /До рассвета/)
  assert.ok(bag.punchSeat(bag.seatReturn))
  assert.match(inspect(), /ПОГАШЕН/)
})
