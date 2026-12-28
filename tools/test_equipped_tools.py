"""Use neck gear directly and recover previously clipped tools as numbered pocket items."""
import sys
from test_bin_route import browser, errors, get_up, state, sync_playwright, until, visit


def exercise(p):
    get_up(p)
    key = p.keyboard.press
    phone = lambda: state(p)['phone']

    def middle():
        p.mouse.click(540, 330, button='middle')

    def held(item):
        assert phone()['held'] == item, phone()['held']

    def inventory():
        key('Tab')
        p.wait_for_selector('.slots')
        assert not p.locator('[data-equipped][data-key]').count()
        assert p.locator('.slot[data-key]').count() == 10
        assert not p.locator('[data-wear=belt], [data-wear=hip]').count()
        for digit, item in [('3', 'verevka'), ('4', 'thermos')]:
            assert p.locator(f'.slot[data-item={item}][data-key="{digit}"]').count() == 1

    before = phone()['shortcuts']
    assert before[0] == 'rockets' and before[6] == 'alenka', before
    assert before[2:4] == ['verevka', 'thermos'], before
    assert set(before) == {None, 'rockets', 'alenka', 'whistle', 'verevka', 'thermos'}, before
    key('1')
    key('7')
    held('alenka')
    middle()
    until(p, 's.phone.binoculars')
    middle()
    until(p, '!s.phone.binoculars')
    held('alenka')
    key('q')
    held('rockets')
    key('b')
    until(p, 's.phone.binoculars')
    middle()
    held('rockets')
    print('Binoculars and Q passed.', flush=True)

    key('[')
    key(']')
    held('rockets')
    key('3')
    held('verevka')
    assert p.locator('#belt [data-item=verevka][aria-pressed=true]').count() == 1
    key('4')
    held('thermos')
    key('4')
    held(None)
    assert phone()['shortcuts'] == before
    inventory()
    assert p.locator('[data-equipped=lens] kbd').inner_text() == 'B'
    p.click('[data-wear=neck] summary')
    p.click('[data-wear=neck] [data-clip=whistle]')
    after = phone()['shortcuts']
    assert 'lens' in after and 'whistle' not in after, after
    key('Tab')
    key('7')
    middle()
    until(p, 's.food.held==="whistle" && s.food.eating')
    until(p, 's.food.held==="alenka"')
    assert phone()['shortcuts'] == after
    assert not errors, errors
    print('Pocket tools, changing neck gear and whistling passed.')


def touch(p):
    get_up(p)
    bag = p.locator('#bagButton')
    bag.tap()
    actions = p.locator('#belt .uses')
    actions.get_by_role('button', name='Binoculars').wait_for()
    assert actions.get_by_role('button').count() == 1
    items = p.locator('#belt .things')
    assert not items.locator('[data-item=lens]').count()
    assert items.locator('[data-item=verevka], [data-item=thermos]').count() == 2
    assert actions.evaluate('row => row.scrollWidth <= row.clientWidth')

    def clear_controls():
        assert p.locator('#belt').evaluate("""bar => ['#joystick','#jump','#duck','#throw'].every(id =>
            document.querySelector(id).getBoundingClientRect().bottom <= bar.getBoundingClientRect().top)""")

    clear_controls()
    p.screenshot(path='.cache/equipped-tools-touch.png')
    actions.get_by_role('button', name='Binoculars').tap()
    until(p, 's.phone.binoculars')
    bag.tap()
    until(p, '!s.phone.binoculars')
    items.locator('[data-item=verevka]').tap()
    until(p, 's.food.held==="verevka"')
    bag.tap()
    actions.get_by_role('button', name='Binoculars').wait_for()
    p.locator('#belt.show .beltLead').wait_for()
    clear_controls()
    assert not errors, errors
    print('Touch gear controls passed.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            mobile = '--touch' in sys.argv
            if mobile:
                c = b.new_context(has_touch=True, is_mobile=True, viewport={'width': 390, 'height': 760})
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                rockets:2, food:{alenka:2, whistle:1, thermos:2, verevka:1},
                clips:{neck:'lens', belt:'verevka', hip:'thermos'},
                slots:{lens:'1', verevka:'3', thermos:'4', alenka:'7'}})""")
            (touch if mobile else exercise)(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
