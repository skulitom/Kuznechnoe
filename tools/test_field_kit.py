"""Tuesday inventory, treatment, two shared switches and fitting ordinary items in a real browser."""
import math
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, go, take, until, visit


def shop(p, x, z, tx, tz, pitch):
    # Starting inside a shop may place us in the nearest clear aisle.
    yaw = math.degrees(math.atan2(tx - x, z - tz)) % 360
    p.evaluate("h=>{location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.2f},{pitch:.2f},65')


def exercise(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    p.keyboard.press('i')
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
    go(p, 1522, -609, 1497, -609, -22)
    until(p, "s.stuck==='bog'")
    p.keyboard.press('i')
    p.click('[data-shoes=rubber]')
    p.keyboard.press('Escape')
    until(p, "!s.stuck && s.shoes==='rubber'")
    print('Dressings and footwear passed')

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
    p.click('[data-retrofit=lens]')
    until(p, 's.sighted')
    p.keyboard.press('Escape')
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
    p.click('[data-retrofit=felt]')
    p.click('[data-shoes=felt]')
    until(p, 's.padded')
    p.keyboard.press('Escape')
    p.keyboard.press('b')
    until(p, 's.phone.binoculars')
    p.wait_for_selector('#shade canvas:visible')
    p.keyboard.press('b')
    until(p, '!s.phone.binoculars')
    print('Fitted slippers and binoculars passed')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.pocket.v1'] ??= JSON.stringify({
                care:{injury:{health:72,cut:true,bleed:15},dressings:2}})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
            assert not errors, errors
        finally:
            b.close()
