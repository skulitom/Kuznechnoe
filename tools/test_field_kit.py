"""Tuesday treatment, footwear and workbenches. Use --context for walk actions."""
import math
import sys
from playwright.sync_api import sync_playwright
from test_context_home import choose
from test_strand import browser, errors, go, state, take, until, visit


def in_reach(p):
    until(p, 's.condition.bleeding')
    p.keyboard.press('1')
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    take(p, 'bandage cut')
    until(p, "s.condition.bandaged && s.condition.dressings===1 && s.phone.held==='alenka'")
    go(p, 1522, -609, 1497, -609, -22)
    until(p, "s.stuck==='bog' && s.shoes==='felt'")
    take(p, 'rubber boots')
    until(p, "!s.stuck && s.shoes==='rubber' && s.phone.held==='alenka'")
    p.keyboard.press('q')
    until(p, "s.phone.held==='potato'")
    assert state(p)['condition']['dressings'] == 1
    print('Bandaged one cut and changed boots in the bog without losing either selection.', flush=True)
    workshops(p, quick=True)


def shop(p, x, z, tx, tz, pitch):
    # Starting inside a shop may place us in the nearest clear aisle.
    yaw = math.degrees(math.atan2(tx - x, z - tz)) % 360
    p.evaluate("h=>{location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.2f},{pitch:.2f},65')


def workwear(p):
    layers = [
        ('hands', 'gloves', 'Work gloves', (1237.043, -60.117, 1236.446, -60.348, 39.1)),
        ('legs', 'gaiters', 'Gaiters', (1237.559, -61.450, 1236.962, -61.681, 51.7)),
        ('coat', 'canvas', 'Canvas jacket', (1238.567, -63.955, 1238.856, -64.701, 16.7)),
    ]
    for _, effect, item, at in layers:
        shop(p, *at)
        take(p, item.lower())
        until(p, f's.{effect}')

    p.keyboard.press('i')
    p.wait_for_selector('.mirrorWardrobe')
    assert set(p.locator('.mirrorWardrobe [data-wear]').evaluate_all('rows => rows.map(row => row.dataset.wear)')) == {
        'head', 'neck', 'coat', 'hands', 'legs', 'feet', 'back', 'light', 'watch', 'map', 'ear'
    }
    for slot, effect, item, _ in layers:
        summary = f'[data-wear={slot}] summary'
        button = f'[data-layer={slot}]'
        p.click(f'{summary}[title="{item}"]')
        p.click(button)
        until(p, f'!s.{effect}')
        underneath = {'hands': 'Empty', 'legs': 'Original trousers', 'coat': 'Original jacket'}
        p.wait_for_selector(f'{summary}[title="{underneath[slot]}"]')
        assert not p.locator(f'[data-wear={slot}][open]').count()
        p.click(f'.slot[data-item={slot}]', button='right')
        p.click(f'.itemActions [data-clip={slot}]')
        assert not p.locator(f'.slot[data-item={slot}]').count()
        until(p, f's.{effect}')
        p.wait_for_selector(f'{summary}[title="{item}"]')
    p.keyboard.press('Escape')
    until(p, "s.canvas && s.gloves && s.gaiters && s.shoes==='felt'")
    print('Workwear and equipment slots passed')


def exercise(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    p.keyboard.press('i')
    p.wait_for_selector('.inventoryMirror .mirrorStatus')
    p.wait_for_selector('.inventoryBag .slots', state='attached')
    assert p.locator('[data-layer]').count() == 0
    p.click('[data-bandage]')
    until(p, 's.condition.bandaged && s.condition.dressings === 1')
    p.keyboard.press('Escape')
    p.keyboard.press('e')
    until(p, '!s.seated')
    shop(p, 1256.816, -98.775, 1256.267, -99.406, 38.7)
    take(p, 'dressings')
    until(p, 's.condition.dressings === 2')
    for pair, name, at in [
        ('studs', 'ice grips', (1236.975, -60.496, 1236.603, -59.783, 44.5)),
        ('rubber', 'rubber boots', (1237.442, -60.594, 1236.659, -60.898, -4.1)),
        ('felt', 'felt slippers', (1237.796, -62.699, 1237.414, -62.847, 42)),
    ]:
        shop(p, *at)
        take(p, name)
        until(p, f"s.shoes==='{pair}'")
    workwear(p)
    go(p, 1522, -609, 1497, -609, -22)
    until(p, "s.stuck==='bog'")
    p.keyboard.press('i')
    p.click('[data-wear=feet] summary')
    p.click('[data-shoes=rubber]')
    p.wait_for_selector('[data-shoes=rubber][aria-pressed=true]')
    p.keyboard.press('Escape')
    until(p, "!s.stuck && s.shoes==='rubber'")
    print('Dressings and footwear passed')
    workshops(p)


def workshops(p, quick=False):
    go(p, 435, -108.5, 435.5, -110, 20)
    take(p, 'rocket')
    until(p, "s.phone.held==='nitka'")
    go(p, 280.55, -126.85, 250.5, -125.91, 3.9)
    until(p, "s.strand.target==='span'")
    p.keyboard.press('e')
    until(p, 's.strand.bridge')
    go(p, 953, -1519, 947, -1524, 20.4)
    until(p, "s.strand.target==='survey'")
    p.keyboard.press('e')
    until(p, 's.strand.survey')
    go(p, 948, -1523.15, 947, -1524, 32)
    until(p, "s.strand.target==='survey'")
    p.keyboard.press('i')
    bench = p.locator('.fieldNotes')
    assert 'Two eyepieces' in bench.inner_text() and 'granite' not in bench.inner_text()
    if quick:
        p.keyboard.press('Escape')
        choose(p)
        p.keyboard.press('Escape')
        until(p, 's.strand.survey && !s.sighted')
        choose(p).locator('[data-intent=retrofit]').click()
        until(p, "s.strand.survey && s.phone.held==='nitka'")
    else:
        p.click('[data-retrofit=lens]')
        p.keyboard.press('Escape')
    until(p, "s.sighted && !s.phone.learned.includes('measured')")
    print('Bridge and recorder passed')
    go(p, 438, -99, 437, -100.6, 6)
    until(p, "s.strand.target==='wire'")
    p.keyboard.press('e')
    until(p, 's.strand.power')
    go(p, 937.7, -159.9, 937.7, -161.4, 24)
    take(p, 'hook')
    until(p, "s.phone.held==='kryuk'")
    go(p, 418, -97, 421.15, -92.54, -13)
    until(p, "s.strand.target==='latch'")
    p.keyboard.press('e')
    until(p, 's.strand.opened')
    go(p, 423, -90.4, 423, -88.6, 18)
    until(p, "s.strand.target==='fold'")
    p.keyboard.press('e')
    until(p, 's.strand.on')
    p.keyboard.press('i')
    assert bench.locator('.benchPreview svg.garmentArt').is_visible()
    assert 'White stitches' in bench.inner_text() and 'landings' not in bench.inner_text()
    if quick:
        p.keyboard.press('Escape')
        choose(p).locator('[data-intent=retrofit]').click()
        until(p, "s.strand.on && s.phone.held==='kryuk'")
        p.keyboard.press('i')
        bench.filter(has_text='landings').wait_for()
    else:
        p.click('[data-retrofit=felt]')
    p.click('[data-wear=feet] summary')
    p.click('[data-shoes=felt]')
    p.wait_for_selector('[data-shoes=felt][aria-pressed=true]')
    until(p, "s.padded && !s.phone.learned.includes('soft-step')")
    p.keyboard.press('Escape')
    go(p, 438, -99, 423, -97.4, -13)
    p.keyboard.press('b')
    until(p, "s.phone.binoculars && s.phone.learned.includes('measured')")
    p.wait_for_selector('#shade canvas.rangeMark:visible')
    p.keyboard.press('b')
    until(p, '!s.phone.binoculars')
    print('Fitted slippers and binoculars passed')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            if '--context' in sys.argv:
                c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                    neural:true, care:{injury:{health:72,cut:true,bleed:15},dressings:2},
                    shoes:'felt',pairs:['felt','rubber'],food:{alenka:3,potato:2},slots:{potato:'1',alenka:'7'}})""")
                p = visit(c, '?game=tuesday&lang=en#walk=61.1241128,29.880542,0,72,65')
                try:
                    in_reach(p)
                except Exception:
                    s = state(p)
                    print(s['condition'], s['stuck'], s['shoes'], s['phone']['held'], p.locator('#shopDoor').text_content(), errors)
                    raise
            else:
                c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                    neural:true, care:{injury:{health:72,cut:true,bleed:15},dressings:2}})""")
                exercise(visit(c, '?game=tuesday&lang=en'))
            assert not errors, errors
        finally:
            b.close()
