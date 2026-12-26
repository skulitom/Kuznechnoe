"""Register at the old TV, send a stack overnight and collect it at a different bin."""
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


def exercise(p):
    get_up(p)
    assert state(p)['timeOfDay'] == 'morning'
    take_token(p)
    install_chip(p)
    go(p, 1190.3, 113.4, 1189.944, 114.790, 46)
    take(p, 'device')
    until(p, 's.mapper.mine')
    go(p, 1190.0, 113.816, 1189.498, 114.930, 40)
    take(p, 'register')
    until(p, 's.watch.gear')

    go(p, 1185.890, 112.987, 1185.412, 114.232, 17.55)
    take(p, 'collection')
    p.click('[data-send-stack=alenka]')
    p.wait_for_selector('dialog[open]', state='hidden')
    until(p, "s.phone.parcel?.id==='alenka' && !s.phone.food.alenka")
    assert state(p)['phone']['food']['buratino'] == 3
    p.click('#settings')
    p.click('#putBack')
    until(p, 's.watch.day===2 && s.seated')
    morning = state(p)['phone']
    assert morning['parcel']['ready'] and not morning['food'].get('alenka'), morning
    get_up(p)

    # Approach the other opening from the left to clear the cardboard box.
    go(p, 1188.055, 113.765, 1188.306, 115.343, 15.38)
    take(p, 'collection')
    p.click('[data-reclaim]')
    until(p, '!s.phone.parcel && s.phone.food.alenka===2')
    after = state(p)['phone']
    assert after['neural'] and after['pack'] and not after['food'].get('buratino'), after
    assert not errors, errors
    print('Registered gear and recovered two portions of chocolate from another bin after sleeping.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                food:{alenka:2, buratino:3}, pack:true})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
