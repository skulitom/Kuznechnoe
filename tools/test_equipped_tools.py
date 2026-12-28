"""Use equipped gear without borrowing a quick number or disturbing the Q selection."""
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
        assert not p.locator('.slot[data-item=verevka], .slot[data-item=thermos]').count()

    before = phone()['shortcuts']
    assert before[0] == 'rockets' and before[6] == 'alenka', before
    assert set(before) == {None, 'rockets', 'alenka', 'whistle'}, before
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
    held('verevka')
    assert not p.locator('#belt [data-item=verevka]').count()
    key(']')
    held('thermos')
    key(']')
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
    print('Belt and hip tools, swapping clips and whistling passed.')


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                rockets:2, food:{alenka:2, whistle:1, thermos:2, verevka:1},
                clips:{neck:'lens', belt:'verevka', hip:'thermos'},
                slots:{lens:'1', verevka:'3', thermos:'4', alenka:'7'}})""")
            exercise(visit(c, '?game=tuesday&lang=en'))
        finally:
            b.close()
