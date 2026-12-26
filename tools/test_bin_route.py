"""Activate bins at the old TV, recycle empties and collect an overnight delivery at a different bin."""
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, go, state, take, until, visit


def get_up(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    p.keyboard.press('e')
    until(p, '!s.seated')


def take_token(p):
    # The desk beside the sofa bed, upstairs in the flat.
    p.evaluate("location.hash='walk=61.12215401,29.88247935,309.27,30.67,65,25'")
    take(p, 'take the mine token')
    p.wait_for_selector('[data-token-scene=front]')
    assert not p.locator('[data-install-chip]').count()
    p.click('[data-stow-token]')
    p.click('#dismiss')


def install_chip(p):
    # A free mouse also hides the compass in CSS. Check the device's own switch.
    assert p.locator('#compass[hidden]').count() == 1
    p.keyboard.press('i')
    p.click('[data-inspect-token]')
    p.click('[data-turn-token]')
    assert not p.locator('[data-install-chip]').count()
    p.click('[data-open-seal]')
    p.click('[data-install-chip]')
    p.click('[data-token-finish]')
    p.click('#dismiss')
    p.wait_for_selector('#compass:not([hidden])', state='attached')
    until(p, 's.phone.neural')


def open_bin(p):
    go(p, 1185.890, 112.987, 1185.412, 114.232, 17.55)
    take(p, 'collection')
    p.wait_for_selector('.collectionPanel')


def recycle(p):
    open_bin(p)
    assert state(p)['phone']['roubles'] == 0
    assert '+15 ₽' in p.inner_text('[data-tidy]')
    p.click('[data-tidy]')
    until(p, 's.phone.roubles===15')
    food = state(p)['phone']['food']
    assert food['alenka'] == 2 and food['buratino'] == 3
    assert not any(item.startswith('rest-') for item in food)
    p.keyboard.press('i')
    assert p.inner_text('.packMeter .roubles').strip() == '15 ₽'
    p.click('#dismiss')


def send_stack(p, item):
    open_bin(p)
    count = state(p)['phone']['food'][item]
    p.click(f'[data-send-stack={item}]')
    p.wait_for_selector('dialog[open]', state='hidden')
    until(p, f"s.phone.parcel?.id==='{item}' && !s.phone.food?.['{item}']")
    shipped = state(p)
    assert shipped['phone']['parcel']['count'] == count
    assert shipped['phone']['parcels'] == [shipped['phone']['parcel']]
    assert shipped['watch']['kept'] == [item]


def collect_stack(p):
    # Approach the other opening from the left to clear the cardboard box.
    go(p, 1188.055, 113.765, 1188.306, 115.343, 15.38)
    take(p, 'collection')
    delivery = state(p)['phone']['parcel']
    assert delivery['ready']
    p.click(f"[data-reclaim={delivery['id']}]")
    until(p, "!s.phone.parcel && !s.phone.parcels?.length && !s.watch.kept.length")
    assert state(p)['phone']['food'][delivery['id']] == delivery['count']


def exercise(p):
    get_up(p)
    assert state(p)['timeOfDay'] == 'morning'
    take_token(p)
    install_chip(p)
    go(p, 1190.3, 113.4, 1189.944, 114.790, 46)
    take(p, 'device')
    until(p, 's.mapper.mine')
    go(p, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(p, 'activate bins')
    until(p, 's.phone.issued')

    recycle(p)
    send_stack(p, 'alenka')
    assert state(p)['phone']['food']['buratino'] == 3
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    morning = state(p)['phone']
    assert morning['parcel']['ready'] and not morning.get('food', {}).get('alenka'), morning
    assert morning['roubles'] == 15
    get_up(p)

    collect_stack(p)
    after = state(p)['phone']
    assert after['neural'] and after['pack'] and not after['food'].get('buratino'), after
    assert after['roubles'] == 15
    assert not errors, errors
    print('Activated bins, recycled three empties and recovered two portions of chocolate from another bin after sleeping.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                food:{alenka:2, buratino:3, 'rest-alenka':1, 'rest-buratino':2}, pack:true})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
