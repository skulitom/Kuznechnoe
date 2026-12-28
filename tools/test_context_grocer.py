"""Review prices at the actual scales and till without first opening the bag."""
import json
import math
import subprocess

from test_context_home import choose
from test_grandma import wake
from test_strand import browser, errors, go, state, sync_playwright, take, until, visit


def exercise(p):
    spot, scales, till = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { grocerPoint, grocerLevel } from './src/grocerPlan.js'
        import { scaleFace, tillFace } from './src/grocerActions.js'
        const [x,z] = grocerPoint(8.2,1.2)
        console.log(JSON.stringify([{x,y:grocerLevel,z},scaleFace,tillFace]))
    """], text=True))
    def aim(target):
        x, z = spot['x'], spot['z']
        dx, dz = target['x'] - x, target['z'] - z
        pitch = math.degrees(math.atan2(spot['y'] + state(p)['eyeHeight'] - target['y'], math.hypot(dx, dz)))
        go(p, x, z, target['x'], target['z'], pitch)
        until(p, f"Math.abs(s.pitchDown-({pitch}))<.1")

    wake(p)
    go(p, spot['x'], spot['z'], scales['x'], scales['z'], 0)
    p.keyboard.press('7')
    until(p, "s.phone.held==='alenka'")
    aim(scales)
    choose(p).locator('[data-intent=ledger]').click()
    p.wait_for_selector('.returnSlip [data-cash-in="40"]')
    p.locator('[data-craft-back]').click()
    until(p, "!s.phone.page && s.phone.roubles===120 && s.phone.food['rest-buratino']===2")
    print('Reviewed returns and walked away without selling.', flush=True)

    take(p, 'choose fish to sell')
    p.locator('.marketRows [data-fish=okun]').click()
    assert state(p)['phone']['roubles'] == 120
    p.locator('[data-sell-fish="40"]').click()
    until(p, "s.phone.roubles===160 && !s.phone.food.okun")
    p.keyboard.press('Escape')
    until(p, '!s.phone.page')
    aim(till)
    take(p, 'review container returns')
    p.locator('.returnSlip [data-cash-in="40"]').click()
    until(p, "s.phone.roubles===200 && !s.phone.food['rest-buratino']")
    p.keyboard.press('Escape')
    until(p, "!s.phone.page && s.phone.held==='alenka' && s.phone.food.alenka===4")
    p.wait_for_function("""()=>{const d=document.querySelector('#shopDoor')
        return d.hidden || !/returns|fish to sell/.test(d.innerText)}""")
    assert not errors, errors
    print('Confirmed both quotes, paid once each and kept the same hand.', flush=True)


if __name__ == '__main__':
    with sync_playwright() as pw:
        b, c = browser(pw)
        try:
            c.add_init_script("""localStorage['kuznechnoe.tuesday.v2.pocket.v1'] ??= JSON.stringify({
                currency:2, roubles:120, crafts:{creel:2,ledger:2},
                food:{alenka:4,okun:1,'rest-buratino':2}, slots:{alenka:'7'}})""")
            p = visit(c, '?lang=en&game=tuesday')
            try:
                exercise(p)
            except Exception:
                s = state(p)
                print(s['x'], s['z'], s['phone'], p.locator('#shopDoor').text_content(), errors)
                raise
        finally:
            b.close()
