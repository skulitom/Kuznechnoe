"""Stay in Inspect across different kinds of items, with the same hand and quick slots."""
from test_bin_route import browser, errors, get_up, state, sync_playwright, until, visit


def exercise(p):
    get_up(p)
    key = p.keyboard.press
    assert state(p)['phone']['shortcuts'][0] is None  # Old binding for the worn binoculars.
    key('8')
    until(p, "s.phone.held==='summitCopy'")
    key('7')
    until(p, "s.phone.held==='alenka'")
    before = state(p)['phone']
    key('r')
    panel = p.locator('[data-inspection]')
    panel.wait_for()

    def current():
        return panel.get_attribute('data-item')

    assert current() == 'alenka'
    key('l')
    key('=')
    key('ArrowLeft')
    key(']')
    assert current() == 'summitCopy'
    assert panel.get_attribute('data-zoom') == '1'
    assert panel.get_attribute('data-yaw') == '0'
    assert panel.get_attribute('data-lit') is None
    assert panel.locator('.looseSheet > svg').is_visible()
    assert not panel.locator('[data-combine]').count()
    panel.locator('[data-paper-index]').click()
    panel.locator('[data-examine=workOrder]').click()
    assert current() == 'workOrder'
    assert not panel.locator('.paperIndex').count()
    panel.locator('[data-inspect-next]').click()
    assert current() == 'token'
    assert panel.locator('.tokenDisc').is_visible()
    assert panel.locator('[data-inspect-light]').is_hidden()
    assert not panel.locator('.paperControls, .looseSheet, [data-paper-index]').count()
    key('PageDown')
    assert current() == 'pompom'
    assert not panel.locator('.tokenAction, .tokenDisc').count()
    assert panel.locator('[data-inspect-light]').is_visible()
    assert panel.locator('[data-combine]').is_visible()
    key('PageUp')
    assert current() == 'token'
    key('[')
    assert current() == 'workOrder'
    key('[')
    key('[')
    assert current() == 'alenka'
    key('[')
    assert current() == 'watch'
    key(']')
    assert current() == 'alenka'
    key('q')
    key('z')
    assert current() == 'alenka'
    key('Escape')
    panel.wait_for(state='detached')
    after = state(p)['phone']
    assert after['held'] == before['held'] and after['shortcuts'] == before['shortcuts']
    key('q')
    until(p, "s.phone.held==='summitCopy'")

    # The same controls work over Inventory, starting from a paper this time.
    key('Tab')
    p.set_viewport_size({'width': 390, 'height': 730})
    p.locator('.slot[data-item=papers]').hover()
    key('r')
    panel.locator('.looseSheet > svg').wait_for()
    assert current() == 'summitCopy'
    panel.locator('[data-inspect-prev]').click()
    assert current() == 'alenka'
    assert panel.evaluate('el => el.scrollWidth <= el.clientWidth')
    key('r')
    panel.wait_for(state='detached')
    until(p, "s.phone.page==='inventory' && s.phone.held==='summitCopy'")
    assert not errors, errors


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
              hasToken: true, food: {alenka: 2}, papers: ['summitCopy', 'workOrder'],
              slots: {lens: '1', alenka: '7', papers: '8'}, layout: {token: 9}
            })""")
            exercise(visit(c, '?game=tuesday&lang=en'))
            print('Mixed inventory inspection and hand history passed.')
        finally:
            b.close()
