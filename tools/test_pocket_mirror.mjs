import assert from 'node:assert/strict'
import test from 'node:test'
import { garmentArt } from '../src/equipmentPortrait.js'
import { firstAid } from '../src/firstAid.js'
import { play, story } from '../src/gameMode.js'
import { garments } from '../src/garments.js'
import { hatIds, hatNames, hatNotes } from '../src/hats.js'
import { english, toggleLanguage } from '../src/language.js'
import { changeWear, kinds } from '../src/lostPlan.js'
import { pocket } from '../src/pocket.js'
import { gearCells, inspectionName, pocketMirror } from '../src/pocketMirror.js'

test.beforeEach(() => {
  play('tuesday')
  if (!english) toggleLanguage()
})
test.afterEach(() => {
  play('explore')
  if (english) toggleLanguage()
})

const icon = () => ''
const effectNames = html => Array.from(html.matchAll(/class="effect \w+" role="img" aria-label="([^"]+)"/g), m => m[1])

function visit(settings = {}) {
  const data = new Map([['kuznechnoe.tuesday.v2.pocket.v1', JSON.stringify(settings)]])
  const bag = pocket(() => {}, () => ({ getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) }), null)
  const s = {
    mode: 'walk', x: 0, z: 0, arms: 1,
    get hat() { return bag.hat },
    get canvas() { return bag.layer('coat') },
    get gloves() { return bag.layer('hands') },
    get gaiters() { return bag.layer('legs') },
    get shoes() { return story() ? bag.shoes : undefined },
    get padded() { return bag.fitted('felt') && bag.shoes === 'felt' },
    get sighted() { return bag.fitted('lens') },
  }
  const aid = story() ? firstAid({ s, bag, sound() {} }) : null
  const view = (slot = 0) => pocketMirror({ s, bag, aid, icon, slot, used: kinds(s, bag).length })
  return { s, bag, aid, view }
}

test('packed workwear and shoe choices keep their shop pictures, including fitted slipper soles', () => {
  const pairs = ['rubber', 'studs', 'felt'], layers = ['hands', 'legs', 'coat']
  for (const padded of [false, true]) {
    const { s, bag, view } = visit({ pairs, layers, fitted: padded ? ['felt'] : [] })
    const items = gearCells(s, bag, 0), html = view()
    for (const id of [...pairs, ...layers]) {
      const picture = garmentArt(id, 0, id === 'felt' && padded)
      assert.equal(items.find(item => item.id === id)?.art, picture, id)
      if (pairs.includes(id)) assert.ok(html.includes(picture), id)
    }
    assert.equal(html.includes('#d8fff6'), padded)
  }
})

test('a preloaded character skips the paper doll and keeps the same equipment controls', () => {
  const { s, bag, aid, view } = visit({ pack: true })
  const hot = pocketMirror({ s, bag, aid, icon, slot: 0, used: kinds(s, bag).length, portraitReady: true })
  const slot = '<svg class="equipmentPortrait"></svg>'
  assert.ok(hot.includes(slot))
  assert.equal(hot, view().replace(/<svg class="equipmentPortrait".*?<\/svg>/s, slot))
})

test('checking the mirror leaves the hand, grouped inventory and number assignments intact', () => {
  const { s, bag, view } = visit({ food: { syroezhka: 1, ryzhik: 1 }, pack: true })
  s.food = 'syroezhka'
  const keys = kinds(s, bag).map(i => i.key)
  assert.match(view(), /In hand.*Russula/)
  assert.match(view(), /Backpack.*1 \/ 30/, 'both mushrooms share one slot and the worn binoculars use none')
  assert.equal(s.food, 'syroezhka')
  assert.deepEqual(kinds(s, bag).map(i => i.key), keys)
  s.food = null
  s.sparkler = true
  assert.match(view(), /In hand.*Sparkler/)
  s.sparkler = false
  s.fort = { list: [{ at: 'held', by: 1 }] }
  assert.match(view(1), /In hand.*Cushion/)
  assert.match(view(), /In hand.*Empty/)
})

test('status icons show temperature warnings while resistance stays in the mirror', () => {
  const { s, bag, view } = visit()
  assert.deepEqual(effectNames(view()), [])
  Object.assign(s, { season: 1, weather: 'clear', timeOfDay: 'daytime' })
  assert.deepEqual(effectNames(view()), ['Overheating'])
  assert.match(view(), /Cold 4 · Heat 2/)
  toggleLanguage()
  assert.deepEqual(effectNames(view()), ['Перегрев'])
  assert.ok(changeWear(s, bag, 'head', null))
  assert.deepEqual(effectNames(view()), [])
  assert.match(view(), /Нет активных эффектов/)
  toggleLanguage()
  assert.match(view(), /No active effects/)
})

test('temporary benefits show only while active, even with protective gear equipped', () => {
  const { aid, view } = visit({ layers: ['coat'], wearing: ['coat'] })
  assert.deepEqual(effectNames(view()), [])
  aid.taste('thermos')
  assert.deepEqual(effectNames(view()), ['Walking recovery · 60 HP', 'Warmed up'])
  assert.match(view(), /Bleeding pauses recovery/)
  assert.doesNotMatch(view(), /expires at dawn|midnight/i)
  aid.step(60)
  assert.deepEqual(effectNames(view()), ['Walking recovery · 60 HP'])
})

test('show concurrent injuries, treatment and recovery even when one condition takes priority on the HUD', () => {
  const { s, aid, view } = visit()
  assert.match(view(), /No ailments/)
  aid.impact(12, 'stone')
  Object.assign(s, { limp: 2.1, arms: .24, smart: .5, sore: 'sting', worn: [{}, {}], stuck: 'bog' })
  const html = view()
  assert.deepEqual(effectNames(html), ['Bleeding cut', 'Bruised', 'Stuck in mud', 'Limping · 3s', 'Tired arms',
    'Nettle sting · 38s', 'Burs on clothes × 2'])
  const strip = html.split('class="effectStrip">')[1].split('<span class="mirrorStats">')[0]
  assert.match(strip, /aria-description="Sit down or ask a friend/)
  assert.equal(strip.replace(/<[^>]+>/g, '').trim(), '', 'no captions or counters under the icons')
  for (const label of ['Bleeding cut', 'Bruised', 'data-bandage', 'Tired arms', '24 / 100', 'Limping · 3s',
    'Stuck in mud', 'rubber boots', 'Nettle sting · 38s', 'plantain leaf', 'Burs on clothes × 2']) assert.ok(html.includes(label), label)
  s.climb = true
  assert.doesNotMatch(view(), /data-bandage/)
  s.climb = false
  assert.equal(aid.bandage(), true)
  assert.match(view(), /Dressings.*1 \/ 2/)
  assert.match(view(), /Bandaged cut/)
  assert.doesNotMatch(view(), /data-bandage|Bleeding cut/)
  aid.impact(30, 'stone')
  assert.match(view(), /Catching your breath · 6s/)
  aid.step(6)
  assert.doesNotMatch(view(), /Catching your breath/)
  assert.match(view(), /Health.*35 \/ 100/)
})

test('the reflection matches the player and distinguishes upgrades on hand from active benefits', () => {
  const { s, bag, view } = visit({
    pairs: ['rubber', 'felt', 'studs'], fitted: ['felt', 'lens'], shoes: 'felt',
    visits: { met: true, mark: true, tea: true },
  })
  s.helmet = 2
  const html = view(1)
  assert.match(html, /#eba331/)
  assert.match(html, /Head protection/)
  assert.match(html, /Dressings.*3 \/ 3/)
  assert.match(html, /Active benefits[\s\S]*Soft landing[\s\S]*Inactive upgrades[\s\S]*Rangefinder/)
  assert.deepEqual(effectNames(html), [])
  assert.doesNotMatch(html, /Sure footing|Extra grip/)
  bag.wear('rubber')
  s.binoculars = s.lens = true
  s.tied = {}
  assert.match(view(), /Sure footing[\s\S]*Rangefinder[\s\S]*On belay[\s\S]*Inactive upgrades[\s\S]*Soft landing/)
  assert.doesNotMatch(view(), /Light step|Head protection.*Soft landing/)
  bag.wear('studs')
  assert.match(view(), /Extra grip/)
})

test('Explore keeps its normal equipment and ailments without story health or upgrades, in both languages', () => {
  play('explore')
  const { s, view } = visit()
  s.smart = .4
  s.sore = 'graze'
  s.flashlight = true
  assert.match(view(), /Grazed hand[\s\S]*Flashlight/)
  assert.match(view(), /data-wear="pocket"/)
  assert.doesNotMatch(view(), /data-wear="map"/)
  assert.doesNotMatch(view(), /Health|Dressings|Street shoes|Inactive upgrades|handkerchief/)
  toggleLanguage()
  assert.match(view(), /Зеркальце/)
  assert.match(view(), /Сила рук[\s\S]*Ссадина[\s\S]*Фонарик/)
  assert.doesNotMatch(view(), /Flashlight|Grazed hand|Equipment|Equipped|Idle/)
})

test('wearable slots leave empty spaces visible and only offer gear the walker owns', () => {
  const { s, bag, view } = visit()
  const start = view()
  assert.match(start, /class="mirrorStatus" name="mirror"/)
  assert.match(start, /aria-keyshortcuts="V"/)
  assert.equal(start.match(/data-wear=/g).length, 10)
  assert.doesNotMatch(start, /data-wear="(belt|hip)"/)
  assert.match(start, /Head · Pom-pom hat/)
  assert.match(start, /Top · Original jacket/)
  assert.match(start, /Legs · Original trousers/)
  assert.match(start, /data-equipped="starterJacket"/)
  assert.match(start, /data-equipped="starterTrousers"/)
  assert.match(start, /Hands · Wool gloves/)
  assert.match(start, /Feet · Brown boots/)
  for (const name of ['Back', 'Map']) assert.ok(start.includes(name + ' · Empty'))
  assert.doesNotMatch(start, /substation|campfire|Odezhda|Yubileynaya|Map of Tomorrow|Forecast/i)
  assert.doesNotMatch(start, /Windbreaker|Mittens|\bTrousers\b|Street shoes/)
  assert.doesNotMatch(start, /data-mirror-cloth|data-shoes="(rubber|felt|studs)"|data-item=/)
  assert.match(start, /data-shoes="starterBoots" aria-pressed="true"/)
  bag.takePack()
  bag.tryPair('rubber')
  s.helmet = 2
  const wearing = view()
  assert.match(wearing, /Head · Helmet/)
  assert.match(wearing, /Back · Backpack/)
  assert.match(wearing, /Feet · Rubber boots/)
  assert.match(wearing, /data-shoes="rubber" aria-pressed="true"/)
  assert.match(wearing, /data-shoes="starterBoots" aria-pressed="false"/)
  assert.doesNotMatch(wearing, /data-shoes="felt"|data-shoes="studs"/)
  s.swimming = true
  assert.equal(view().match(/data-shoes="\w+" aria-pressed="\w+" disabled/g).length, 2)
})

test('inspection uses each garment’s name in both languages', () => {
  for (const language of [1, 0]) {
    if (!language) toggleLanguage()
    for (const [id, item] of Object.entries(garments)) assert.equal(inspectionName(id), item.name[language])
  }
})

test('only unworn garments take pocket space and the outermost layer can be dragged', () => {
  const { s, bag, view } = visit({ wardrobe: ['teal', 'puffer', 'jeans'], outfit: { top: 'puffer', bottom: 'jeans' }, layers: ['coat', 'legs'] })
  const before = kinds(s, bag).length
  const html = view()
  assert.match(html, /Top · Red puffer/)
  assert.match(html, /Legs · Blue jeans/)
  assert.match(html, /data-outfit="top" data-piece="puffer" aria-pressed="true"/)
  assert.match(html, /data-outfit="bottom" data-piece="jeans" aria-pressed="true"/)
  assert.match(html, /data-piece="teal"/)
  assert.doesNotMatch(html, /data-piece="(trousers|hoodieOrange|stripeKnit)"/)
  assert.match(html, /data-equipped="puffer"/)
  assert.match(html, /data-equipped="jeans"/)
  assert.match(html, /Take off · Red puffer/)
  assert.ok(changeWear(s, bag, 'coat', null))
  assert.equal(kinds(s, bag).length, before + 1)
  assert.doesNotMatch(view(), /data-equipped="puffer"/)
  const packed = gearCells(s, bag, 0).find(i => i.id === 'puffer')
  assert.equal(packed.name, 'Red puffer')
  assert.equal(packed.use, 'Cold +2 · Heat −2')
  assert.match(packed.art, /garmentArt/)
  assert.match(view(), /data-piece="puffer" aria-pressed="false"/)
  bag.toggleLayer('coat')
  assert.ok(changeWear(s, bag, 'coat', 'puffer'))
  assert.equal(bag.top, 'puffer')
  assert.match(view(), /data-equipped="coat"/)
  assert.doesNotMatch(view(), /data-equipped="puffer"/)
  assert.match(view(), /data-piece="puffer"/)
  assert.ok(changeWear(s, bag, 'coat', null))
  assert.match(view(), /data-equipped="puffer"/)
  assert.ok(changeWear(s, bag, 'coat', null))
  assert.ok(changeWear(s, bag, 'legs', null))
  s.swimming = true
  assert.equal(view().match(/data-piece="[^"]+" aria-pressed="[^"]+" disabled/g).length, 5)
  toggleLanguage()
  assert.match(view(), /Красный пуховик/)
  assert.match(view(), /Синие джинсы/)
})

test('the four starter hats have names, effects and a drop action in either language', () => {
  const { s, view } = visit()
  delete s.hat // A walker with no explicit choice still dresses by slot.
  for (const language of [1, 0]) {
    if (!language) toggleLanguage()
    for (const [slot, id] of hatIds.entries()) {
      const html = view(slot)
      assert.equal(inspectionName(id), hatNames[id][language])
      assert.ok(html.includes(`data-equipped="${id}"`))
      assert.ok(html.includes(`data-put="${id}"`))
      assert.doesNotMatch(html, /data-put="[^"]+"[^>]*aria-keyshortcuts/)
      assert.ok(html.includes(hatNotes[id][language]))
      assert.doesNotMatch(html, /%/)
    }
  }
})

test('the mirror checks the sum of worn gear and updates when an item is stowed', () => {
  const { s, bag, view } = visit({ hat: 'cap', hats: { ushanka: 1 }, layers: ['coat', 'hands', 'legs'], pairs: ['felt'] })
  s.season = 3
  assert.match(view(), /Freezing[\s\S]*Sprint speed −1 m\/s[\s\S]*Cold 2 · Heat 4/)
  assert.ok(changeWear(s, bag, 'head', null))
  assert.match(view(), /Cold 3 · Heat 3/)
  assert.match(view(), /Freezing[\s\S]*Needed here · Cold 6/)
  assert.ok(changeWear(s, bag, 'head', 'cap'))
  assert.ok(changeWear(s, bag, 'coat', 'coat'))
  assert.match(view(), /Cold 3 · Heat 3/)
  assert.match(view(), /Freezing/)
  for (const [slot, id] of [['feet', 'felt'], ['hands', 'hands'], ['legs', 'legs']]) assert.ok(changeWear(s, bag, slot, id))
  assert.match(view(), /Cold 6 · Heat 3/)
  assert.doesNotMatch(view(), /Freezing|Overheating/)
  const benefits = view().split('Active benefits')[1]
  assert.match(benefits, /Light step[\s\S]*Cold \+1[\s\S]*Reduces bruising from falls by 3 HP\. Cold \+1 · Heat −1/)
  assert.doesNotMatch(benefits, /%/)
  Object.assign(s, { season: 1, weather: 'clear', timeOfDay: 'daytime' })
  assert.doesNotMatch(view(), /Overheating/)
  s.helmet = 2
  assert.match(view(), /Overheating[\s\S]*Cold 7 · Heat 2/)
  s.sheltered = true
  assert.doesNotMatch(view(), /Overheating|Sprint speed/)
  toggleLanguage()
  assert.match(view(), /Мороз 7 · Жара 2/)
})

test('a hat keeps its dye on another coat and only counts while visible on the head', () => {
  const { s, bag, view } = visit({ hats: { ushanka: 2 } })
  const [tile] = gearCells(s, bag, 0)
  assert.equal(tile.count, 2)
  assert.equal(tile.wear, 'head')
  assert.match(tile.art, /#eba331/)
  assert.match(view(), /data-clip="ushanka"/)
  assert.ok(changeWear(s, bag, 'head', 'ushanka'))
  const worn = view()
  assert.match(worn, /Head · Ushanka/)
  assert.match(worn, /equipmentPortrait.*#278db0.*#eba331.*reflection.*#278db0.*#eba331/s)
  const active = worn.split('Active benefits')[1]
  assert.ok(active.includes(hatNames.ushanka[1]))
  assert.ok(active.includes(hatNotes.ushanka[1]))
  assert.ok(!active.includes(hatNames.pompom[1]))
  s.helmet = 1
  assert.doesNotMatch(view(), /data-put="ushanka"|#eba331/)
  assert.ok(!view().includes(hatNotes.ushanka[1]))
  assert.ok(changeWear(s, bag, 'head', null))
  assert.match(view(), /Head · Ushanka/)
  assert.ok(changeWear(s, bag, 'head', null))
  const bare = view()
  assert.match(bare, /Head · Empty/)
  assert.doesNotMatch(bare, /data-put="ushanka"|#eba331|undefined/)
  assert.ok(gearCells(s, bag, 0).some(item => item.id === 'ushanka' && item.count === 2))
})

test('a clipped map and forecast have their own controls while the watch still shows time', () => {
  const { s, bag, view } = visit({ food: { karta: 1, pogoda: 1, thermos: 4 } })
  assert.match(view(), /Watch · Wristwatch/)
  assert.match(view(), /data-use="wrist"/)
  assert.ok(changeWear(s, bag, 'watch', 'pogoda'))
  const html = view()
  assert.match(html, /data-wear="map"[^>]*>\s*<summary[^>]*data-equipped="karta"[^>]*aria-label="Map · Map of Tomorrow"/)
  assert.match(html, /data-wear="watch"[^>]*>\s*<summary[^>]*data-equipped="pogoda"[^>]*aria-label="Watch · Tomorrow’s Forecast"/)
  assert.match(html, /data-watch>[\s\S]*data-use="dial"/)
  assert.match(html, /data-use="wrist"/)
  assert.match(html, /data-use="map"/)
  assert.doesNotMatch(html, /data-equipped="thermos"|data-draw=/)
  for (const tool of ['karta', 'pogoda']) {
    assert.equal(html.split(`data-equipped="${tool}"`).length, 2)
    assert.ok(html.includes(`data-inspect="${tool}"`))
  }
  s.mode = 'map'
  assert.match(view(), /data-use="map" disabled/)
  toggleLanguage()
  assert.match(view(), /Карта · Карта завтрашнего дня/)
  assert.match(view(), /Часы · Прогноз на завтра/)
  bag.clip('map', null)
  bag.clip('watch', null)
  assert.match(view(), /Карта · Пусто[\s\S]*data-clip="karta"/)
  assert.match(view(), /Часы · Пусто[\s\S]*data-clip="pogoda"/)
  assert.doesNotMatch(view(), /data-watch>/)
  assert.doesNotMatch(view(), /data-use="wrist"/)
  assert.doesNotMatch(view(), /data-equipped="(karta|pogoda)"/)
})

test('legacy visits grant the spare dressing without an item, and urgent treatment stays outside closed slots', () => {
  const { aid, view } = visit({ kerchief: { met: true, tea: true, mark: true } })
  aid.impact(12, 'stone')
  const rendered = view()
  assert.equal(aid.capacity, 3)
  assert.match(rendered, /Grandma showed me how to fold the dressings to fit a spare/)
  assert.doesNotMatch(rendered, /handkerchief|data-mirror-cloth|data-kerchief/i)
  assert.equal(rendered.match(/data-bandage/g).length, 1)
  assert.ok(rendered.lastIndexOf('</details>') < rendered.indexOf('data-bandage'))
  toggleLanguage()
  assert.doesNotMatch(view(), /платок|Развернуть|data-mirror-cloth/)
  assert.match(view(), /Бабушка показала, как сложить бинты/)
  assert.match(view(), /Перевязать порез/)
})

test('every stowed wearable has a real inventory tile and loses its benefit until equipped again', () => {
  const { s, bag, view } = visit({ pack: true, pairs: ['felt'], shoes: 'felt', layers: ['coat'], wearing: ['coat'] })
  s.helmet = 3
  const gear = { head: 'helmet', back: 'backpack', feet: 'felt', coat: 'coat', light: 'light', watch: 'watch' }
  const before = view()
  assert.match(before, /Head protection[\s\S]*Light step[\s\S]*Canvas jacket/)
  for (const [place, id] of Object.entries(gear)) {
    assert.ok(before.includes(`data-equipped="${id}"`))
    assert.ok(changeWear(s, bag, place, null))
  }
  const after = view()
  assert.doesNotMatch(after, /Head protection|Light step|data-watch>|data-light |data-equipped="(watch|light|helmet|felt|coat|backpack)"/)
  const packed = gearCells(s, bag, 0)
  assert.equal(packed.length, Object.keys(gear).length + 1)
  for (const { id, wear, art, use, name, items } of packed) {
    if (id === 'starterBoots') continue
    assert.equal(gear[wear], id)
    assert.ok(use && name && art.includes('<svg') && !art.includes('undefined'))
    assert.equal(items[0].id, id)
    assert.ok(changeWear(s, bag, wear, id))
  }
  assert.deepEqual(gearCells(s, bag, 0).map(i => i.id), ['starterBoots'])
  assert.equal(view(), before)
})

test('the mirror compares a change of clothes with the worn garment without applying it', () => {
  const { bag, view } = visit({ wardrobe: ['teal', 'puffer'], outfit: { top: 'puffer' } })
  const before = gearCells({ mode: 'walk', planted: [] }, bag, 0).map(item => item.id)
  const html = view()
  const choice = html.match(/data-piece="teal"[^]*?<\/button>/)?.[0]
  assert.match(choice, /aria-label="Cold -1"/)
  assert.match(choice, /aria-label="Heat \+1"/)
  assert.match(html, /data-equipped="puffer"/)
  assert.match(html, /thermalScale/)
  assert.deepEqual(gearCells({ mode: 'walk', planted: [] }, bag, 0).map(item => item.id), before)
})
