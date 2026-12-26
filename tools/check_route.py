"""Exercise ground-level playback at regular intervals in Chrome and save review frames."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json, sys
from game_start import loaded
from pointer import ignore_real_mouse

root = Path('.cache/route')
root.mkdir(exist_ok=True,parents=True)
errors=[]
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome")
    page = browser.new_page(viewport={"width": 960,"height": 600},reduced_motion='reduce')
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda m:errors.append(m.text[:256]) if m.type=='error' else None)
    ignore_real_mouse(page)
    page.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5177/')
    loaded(page, timeout=30000)
    page.locator('#route').click()
    page.locator('#perspective').click()
    slider=page.locator('#profile input')
    end=int(slider.get_attribute('max'))
    records=[]
    for distance in sorted({*range(0,end,80),582,629,694,765,878,952,980,995,1005,1078,2050,3030,end}):
        slider.fill(str(distance))
        page.wait_for_function('d=>Math.abs(JSON.parse(render_game_to_text()).routeMetres-d)<1',arg=distance)
        page.wait_for_timeout(72)
        state=json.loads(page.evaluate('render_game_to_text()'))
        assert state['onFoot'] and state['elevation'] is not None
        records.append(state)
        page.screenshot(path=root/f'{distance:04}.jpg',quality=88,style='#app>:not(canvas){display:none!important}')
    (root/'profile.json').write_text(json.dumps(records,indent=2))
    print('Rendered',len(records),'positions along',end,'metres')
    browser.close()
assert not errors,errors

