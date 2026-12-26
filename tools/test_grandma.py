"""Wake up, visit Grandma, inspect both sides and check personal supplies."""
import math
from playwright.sync_api import sync_playwright
from test_strand import browser, errors, state, until, visit


def face(p):
    x, z = 1211.041, 94.120
    g = state(p)['grandma']
    yaw = math.degrees(math.atan2(g['x'] - x, z - g['z'])) % 360
    p.evaluate("h => {location.hash=h}", f'walk={61.123-z/111430:.8f},{29.86+x/53890:.8f},{yaw:.2f},16,65,25')
    until(p, 's.grandma.visible && s.grandma.offer')


def carry(p, item):
    keys = state(p)['phone']['shortcuts']
    p.keyboard.press('1234567890'[keys.index(item)])
    until(p, f"s.phone.held==='{item}'")


def exercise(p):
    p.wait_for_function("document.querySelector('#eyelids').style.getPropertyValue('--shut')==='0'")
    assert state(p)['seated'] and not state(p)['grandma']['offer']
    p.keyboard.press('e')
    until(p, '!s.seated')
    p.wait_for_timeout(700)
    face(p)
    until(p, "s.grandma.offer==='greet'")
    p.keyboard.press('e')
    until(p, "s.grandma.offer==='read'")
    p.keyboard.press('e')
    card = p.locator('.kerchief')
    card.wait_for()
    before = card.locator('.linen:visible').text_content()
    card.locator('[data-kerchief]').click()
    assert card.locator('.linen:visible').text_content() != before
    p.keyboard.press('Escape')
    print('Both sides visible', flush=True)
    for item, act, flag in [('home-tea', 'tea', 'tea'), ('kryuk', 'show', 'pocket')]:
        carry(p, item)
        until(p, f"s.grandma.offer==='{act}'")
        p.wait_for_timeout(750)
        p.keyboard.press('e')
        until(p, f's.grandma.cloth.{flag}')
    assert state(p)['condition']['dressings'] == 3
    p.keyboard.press('i')
    card.wait_for()
    card.scroll_into_view_if_needed()
    assert card.locator('.itemActions small').is_visible()
    print('Pocket enlarged', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        c.add_init_script("""localStorage['kuznechnoe.tuesday.pocket.v1'] ??= JSON.stringify({
            food:{'home-tea':4, kryuk:1}})""")
        p = visit(c, '?game=tuesday&lang=en')
        try:
            exercise(p)
            assert not errors, errors
        except Exception:
            s = state(p)
            print(s['grandma'], s['phone']['shortcuts'], s['x'], s['z'], p.locator('#shopDoor').text_content())
            raise
        finally:
            b.close()
