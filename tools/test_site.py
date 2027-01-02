"""Playwright smoke and interaction tests. Pass a local URL or run against dist/ under a Pages subpath."""
import argparse
import json
import math
import os
import re
from pathlib import Path
from urllib.parse import urlsplit, unquote
from playwright.sync_api import sync_playwright
from game_start import loaded
from pointer import ignore_real_mouse

base = "https://example.test/Kuznechnoe/"
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("url", nargs="?", default=base)
parser.add_argument("--smoke", action="store_true", help="Check startup, menus, language and entering a walk without taking screenshots.")
args = parser.parse_args()
url = args.url
out = Path(".cache/qa")
out.mkdir(parents=True, exist_ok=True)
errors = []
# Cold startup on a software WebGL context can take longer than normal UI interactions.
# BUSY=4 waits four times as long, for a computer that is busy with other work. The checks stay the same.
busy = int(os.environ.get("BUSY", 1))
load_timeout = 95000 * busy


def static(route):
    path = unquote(urlsplit(route.request.url).path)
    if path.startswith("/Kuznechnoe/"):
        file = (Path("dist") / (path[len("/Kuznechnoe/") :] or "index.html")).resolve()
        if file.is_relative_to(Path("dist").resolve()) and file.is_file():
            route.fulfill(path=file)
            return
    errors.append(path)
    route.abort()


def open_view(mobile=False, fallback=False):
    page = browser.new_page(
        viewport={"width": 390, "height": 844} if mobile else {"width": 1280, "height": 800},
        has_touch=mobile,
        is_mobile=mobile,
        reduced_motion="reduce",
    )
    page.set_default_timeout(10000 * busy)
    page.set_default_navigation_timeout(load_timeout)
    page.on("pageerror", lambda e: errors.append(str(e)[:500]))
    # The page looks for its files in the browser's cache only (src/downloads.js). One that has left it is no fault.
    page.on("console", lambda m: errors.append(m.text[:500]) if m.type == "error" and "ERR_CACHE_MISS" not in m.text else None)
    page.on(
        "response",
        lambda r: errors.append(str(r.status) + " " + r.url[:130]) if r.status >= 400 else None,
    )
    if url == base:
        page.route("**/*", static)
    ignore_real_mouse(page)
    # The dev server delivers hundreds of modules before the two textures checked below.
    page.add_init_script("window.checkShaders = true; performance.setResourceTimingBufferSize(4096)")
    if fallback:
        page.add_init_script(
            """const ctx=HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext=function(kind,...rest){return kind==='webgl2'?null:ctx.call(this,kind,...rest)}
    window.portraitJobs=0
    if (window.Worker) {
        const post=Worker.prototype.postMessage
        Worker.prototype.postMessage=function(frame,...rest){
            if(frame?.kind==='player') window.portraitJobs++
            return post.call(this,frame,...rest)
        }
    }"""
        )
    page.goto(url)
    if not urlsplit(url).query and not urlsplit(url).fragment:
        page.wait_for_selector('#mainMenu #menuExplore', timeout=load_timeout)
    loaded(page, timeout=load_timeout)
    if not fallback:
        # Stopping a canvas worker can block the page behind queued graphics work.
        for worker in page.workers:
            assert not Path(urlsplit(worker.url).path).name.startswith("paintWorker"), "Paint worker still running at handover"
        # The photographs for the shelves of the market come after everything else.
        page.wait_for_function("""() => ['lemonade', 'korochki'].every(name =>
            performance.getEntriesByName(new URL('textures/'+name+'.jpg', location.href).href)
                .some(resource => resource.decodedBodySize > 0))""", timeout=load_timeout)
    return page


def shot(name):
    if args.smoke:
        return
    p.wait_for_timeout(180)
    p.screenshot(path=out / (name + ".jpg"), quality=90)


def state():
    return json.loads(p.evaluate("render_game_to_text()"))


# The game without the line over the view. A language switch clears that line, and what was found on
# the way may still have been on it.
def game():
    return {**state(), 'line': None, 'sign': None}


def differ(before, after):
    return {k: (before.get(k), after.get(k)) for k in {*before, *after} if before.get(k) != after.get(k)}


# What is drawn under the boots is measured in the first moments at a new place, and the eyes follow
# smoothly. Without a graphics card that begins up to one and a half seconds late, so wait until they
# have been still for longer than that.
def stand():
    p.evaluate("delete window.stood")
    # Before the paving is there the walker stands just as still, on the ground below it.
    p.wait_for_function("""ms => {
        const { elevation, eyeHeight } = JSON.parse(render_game_to_text()), at = elevation + ' ' + eyeHeight, now = performance.now()
        if (window.stood?.at !== at) window.stood = { at, now }
        return eyeHeight === 1.77 && now - window.stood.now > ms
    }""", arg=2500 * busy)


def click(selector):
    p.locator(selector).click(timeout=5000 * busy)


def setting(id, tap=False):
    """Use a row of the menu in the corner, opening it first if needed."""
    if not p.locator('#settingsMenu').is_visible():
        p.locator('#settings').tap() if tap else click('#settings')
    p.locator('#' + id).tap() if tap else click('#' + id)


def place(id):
    return f'[data-place="{id}"]'


def expect(lock):
    p.wait_for_function("!!document.pointerLockElement === " + str(lock).lower(), timeout=3000 * busy)


def key(key):
    p.keyboard.press(key)


def held_key(key):
    # A second down without a release is a keyboard auto-repeat.
    p.keyboard.down(key)
    p.keyboard.down(key)
    p.keyboard.up(key)


def usual_lens():
    """A walk always starts with the widest view. Only binoculars bring things closer."""
    size = p.viewport_size
    return min(73, max(44, math.degrees(2 * math.atan(math.tan(math.radians(48)) * size['height'] / size['width']))))


def eastern_places(mobile=False):
    for key,ru,en,x,z,heading in [
        ('stadium','Стадион','School stadium',846.12,-425.32,41),
        ('street-market','Рынок','Yubileynaya market',1291.5,-92.68,150),
        ('forest-pond','Лесной пруд','Forest pond gardens',1939.420265,60.551062,335.97),
        ('radio-mast','Вышка связи','Novostroyek radio tower',1578.58,-58.42,109),
        ('pond-fork','Развилка у прудов','Pond junction',582.95,-118.46,277.3),
        ('garden-steps','Спуск к пруду','Garden steps',639.1214,-85.5891,298.5),
        ('okunovka-road','Спуск к Окунёвке','Okunovka descent',-651.97,-1412.18,317.1),
        ('marsh-bridge','Мостик у путей','Marsh footbridge',279.98,-106.93,239.7),
        ('pine-junction','У старой сосны','Pine crossroads',-211.12465,-332.6862,328.5),
        ('granite-field','Песчаная поляна','Granite sand clearing',1601,42,99),
        ('church-ridge','Вид на храм','Church overlook',1584,460,272),
        ('nov-yards','Гаражи','Garages off Novostroyek',1374,46.9,68),
        ('nov-sheds','Огороды','Sheds and gardens',1259.7,249,161),
        ('fountain','Фонтан','Granite fountain',1258.391,-162.45,20.53),
        ('sadovaya','Садовая, 3','Sadovaya 3',1231.617,-273.137,131),
        ('pioner10','Пионерская, 10','Pionerskaya 10',1213.263,-275.472,332),
        ('pioner13','Пионерская, 13','Pionerskaya 13',1294.9,-309.75,24.9),
        ('church-track','Лесная дорога','Woodland track',1350.4,546.8,139),
        ('church','Храм Георгия','St George’s Church',1202.47,392.68,176.69)
    ]:
        p.evaluate("id=>location.hash='view='+id",key)
        p.wait_for_function("name=>document.querySelector('.detail h2')?.textContent===name",arg=ru if mobile else en,timeout=5000 * busy)
        p.locator('#photo img').evaluate('img=>img.decode()')
        if key == 'stadium':
            for title in (['Скала у школы', 'Школа', ru] if mobile else ['Rock above the school', 'Kuznechnoe school', en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text() == title
            assert p.locator('#otherWalk').inner_text() == ('У школы' if mobile else 'Schoolyard')
            if not mobile:
                click('#photo')
                for name in ('stadium-goal', 'stadium-track', 'stadium-court'):
                    click('#next')
                    photo = p.locator('#dialog img.hero')
                    photo.evaluate('img=>img.decode()')
                    assert name in photo.get_attribute('src')
                p.keyboard.press('Escape')
        if key=='garden-steps':
            for title in (['Подстанция',ru] if mobile else ['Kuznechnaya substation',en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text()==title
        if key=='okunovka-road':
            click('#join')
            p.wait_for_selector('[data-stop="4"][aria-pressed="true"]')
            assert abs(state()['routeMetres']-2832)<.51 and not state()['playing']
            assert p.locator('[data-stop="4"]').inner_text()==('Спуск к озеру' if mobile else 'Lake road')
            assert p.locator('.stops button').evaluate_all("""items=>items.length===6 &&
                items.every(b=>b.getBoundingClientRect().left>=0 &&
                    b.getBoundingClientRect().right<=innerWidth && b.scrollWidth<=b.clientWidth+1)""")
            if mobile:
                shot('mobile-lake-road-stops')
            p.evaluate("location.hash='view=beach'")
            p.wait_for_function("name=>document.querySelector('.detail h2')?.textContent===name",
                                arg='Пляж Окунёвки' if mobile else 'Okunovka Beach')
            for title in ([ru,'Пляж Окунёвки',ru] if mobile else [en,'Okunovka Beach',en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text()==title
        if key=='marsh-bridge':
            for title in (['Переход через пути',ru] if mobile else ['Railway crossing',en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text()==title
            assert p.locator('#otherWalk').inner_text() == ('Вид на озеро' if mobile else 'Lake view')
            if mobile:
                p.locator('#otherWalk').tap()
                assert p.locator('#joystick').is_visible()
            else:
                click('#otherWalk')
                expect(True)
            deck = state()
            assert deck['mode'] == 'walk' and abs(deck['heading'] - 345) < .02
            assert abs(deck['x'] - 273.6) < .01 and abs(deck['z'] + 104.15) < .01
            assert abs(deck['elevation'] - 13.406) < .01 and abs(deck['pitchDown'] - 6.3) < .01
            if not mobile:
                assert abs(deck['verticalFov'] - usual_lens()) < .01
                shot('lake-from-deck')
                p.keyboard.press('Escape')
                expect(False)
            p.evaluate("location.hash='view=rail'")
            p.wait_for_selector('#nearby')
            click('#nearby')
            assert p.locator('#otherWalk').is_visible()
        if key == 'forest-pond':
            assert p.locator('#otherWalk').inner_text() == ('Южный подъём' if mobile else 'South climb')
            click('#photo')
            for name in ('pond-bend', 'pond-ascent', 'pond-plots'):
                click('#next')
                image = p.locator('#dialog img.hero')
                image.evaluate('img=>img.decode()')
                assert name in image.get_attribute('src')
            click('#dismiss')
            if mobile:
                p.locator('#otherWalk').tap()
            else:
                click('#otherWalk')
                expect(True)
            turn = state()
            assert turn['mode'] == 'walk' and abs(turn['heading'] - 82.67) < .02
            assert abs(turn['x'] - 1910.50828) < .01 and abs(turn['z'] - 249.38034) < .01
            assert abs(turn['pitchDown'] + 21.31) < .01
            if not mobile:
                p.keyboard.press('Escape')
                expect(False)
            p.evaluate("location.hash='view=radio-mast'")
            p.wait_for_selector('#walkHere')
            p.evaluate("location.hash='view=forest-pond'")
            p.wait_for_function("name=>document.querySelector('.detail h2')?.textContent===name",
                                arg=ru if mobile else en)
        if key == 'radio-mast':
            for title in (['Камнетёс', ru] if mobile else ['Stonemason monument', en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text() == title
            if mobile:
                p.locator('#otherWalk').tap()
            else:
                click('#otherWalk')
                expect(True)
            turn = state()
            assert turn['mode'] == 'walk' and abs(turn['heading'] - 158) < .02
            assert abs(turn['x'] - 1746) < .01 and abs(turn['z'] + 59.8) < .01
            assert abs(turn['pitchDown'] + 25.6) < .01
            shot(('mobile-' if mobile else '') + 'radio-turn')
            if not mobile:
                p.keyboard.press('Escape')
                expect(False)
            p.evaluate("location.hash='view=stone'")
            p.wait_for_selector('#nearby')
            click('#nearby')
            assert p.locator('#otherWalk').is_visible()
        if key == 'street-market':
            for title in (['Пятёрочка', ru] if mobile else ['Pyaterochka', en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text() == title
            click('#photo')
            for i, path in enumerate(['street-market', 'market-fruit', 'market-bakery', 'market-kiosks', 'market-opposite']):
                if i:
                    click('#next')
                image = p.locator('img.hero')
                image.evaluate('img=>img.decode()')
                assert image.get_attribute('src').endswith('/' + path + '.jpg')
            click('#dismiss')
            if mobile:
                p.locator('#otherWalk').tap()
            else:
                click('#otherWalk')
                expect(True)
            court = state()
            assert court['mode'] == 'walk' and abs(court['heading'] - (21 if mobile else 30)) < .02
            assert abs(court['x'] - 1287.1) < .01 and abs(court['z'] + 100.6) < .01
            shot('market-opposite')
            if not mobile:
                p.keyboard.press('Escape')
                expect(False)
            p.evaluate("location.hash='view=pyaterochka'")
            p.wait_for_selector('#nearby')
            assert p.locator('#otherWalk').inner_text() == ('За магазином' if mobile else 'Service yard')
            if mobile:
                p.locator('#otherWalk').tap()
            else:
                click('#photo')
                for image in ('nadezhda', 'market-loading', 'market-yard'):
                    click('#previous')
                    p.wait_for_function("""key => {
                        const img = document.querySelector('#dialog img.hero')
                        return img.src.includes(key) && img.naturalWidth > 0
                    }""", arg=image)
                p.keyboard.press('Escape')
                click('#otherWalk')
                expect(True)
            yard = state()
            assert yard['mode'] == 'walk' and abs(yard['heading'] - 221.81) < .02
            assert abs(yard['x'] - 1329.197) < .01 and abs(yard['z'] + 28.225) < .01
            shot('mobile-service-yard' if mobile else 'service-yard')
            if not mobile:
                p.keyboard.press('Escape')
                expect(False)
            p.evaluate("location.hash='view=street-market'")
            p.wait_for_selector('#walkHere')
            assert p.locator('.detail h2').inner_text() == (ru if mobile else en)
        if key=='pine-junction':
            for title in (['Верхний двор',ru] if mobile else ['Priozerskoye 17',en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text()==title
        if key=='fountain':
            for title in (['Садовая, 3','Пионерская, 10','Пионерская, 13',ru] if mobile else ['Sadovaya 3','Pionerskaya 10','Pionerskaya 13',en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text()==title
        if key=='nov-yards':
            for title in (['Огороды',ru] if mobile else ['Sheds and gardens',en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text()==title
        if key=='church-ridge':
            for title in (['Лесная дорога', ru] if mobile else ['Woodland track',en]):
                click('#nearby')
                assert p.locator('.detail h2').inner_text()==title
        if mobile:
            p.locator('#walkHere').tap()
            assert p.locator('#joystick').is_visible()
        else:
            shot(key)
            click('#walkHere')
            expect(True)
            assert abs(state()['heading']-heading)<.02 and abs(state()['verticalFov']-usual_lens())<.02
        s=state()
        assert s['mode']=='walk' and abs(s['x']-x)<.02 and abs(s['z']-z)<.02
        shot(('mobile-' if mobile else '')+key+'-walk')
        if key == 'marsh-bridge':
            audible = "JSON.parse(render_game_to_text()).nature"
            p.wait_for_function(f"{audible}.playing && {audible}.layers.includes('reeds')", timeout=20000 * busy)
            assert 'shore' in state()['nature']['layers']
            assert not state()['flashlight']
            if mobile:
                p.locator('#flashlight').tap()
            else:
                p.keyboard.down('f')
                p.keyboard.down('f')  # auto-repeat must not switch it off
                p.keyboard.up('f')
            assert state()['flashlight'] and not p.evaluate('!!document.fullscreenElement')
            assert p.locator('#flashlight').get_attribute('aria-pressed') == 'true'
            p.keyboard.press('f')
            assert not state()['flashlight']

            def toggle_sound():
                if mobile:
                    # The switch leaves the menu open, so close it again.
                    setting('sound', True)
                    p.locator('#settings').tap()
                    assert not p.locator('#settingsMenu').is_visible()
                else:
                    p.keyboard.press('n')
            toggle_sound()
            assert state()['nature']['muted'] and not state()['nature']['playing']
            toggle_sound()
            p.wait_for_function(f"{audible}.playing && !{audible}.muted")
        if key == 'garden-steps':
            # Direct #view links must open a card even during a walk.
            p.evaluate("location.hash='view=power'")
            p.wait_for_selector('#walkHere')
            assert p.locator('.detail h2').inner_text() == ('Подстанция' if mobile else 'Kuznechnaya substation')
            if not mobile:
                expect(False)
            continue
        if mobile:
            p.locator('[data-mode=aerial]').tap()
        else:
            p.keyboard.press('Escape')
            expect(False)
            click('[data-mode=aerial]')
        if key == 'marsh-bridge':
            assert state()['mode'] == 'aerial' and not p.locator('#flashlight').is_visible()


def walk_key(key, metres):
    p.evaluate("""([key, ms])=>{
       const press = type=>window.dispatchEvent(new KeyboardEvent(type,{key,code:'Key'+key.toUpperCase()}))
       press('keydown')
       advanceTime(ms)
       press('keyup')
       advanceTime(400)
    }""",[key,metres/3.8*1000])


def swimming(mobile=False):
    p.evaluate("location.hash='walk=61.13662290,29.84476526,180,9,67'")
    p.wait_for_function("Math.abs(JSON.parse(render_game_to_text()).z+1518)<.01")
    assert not state()['wading'] and state()['waterLevel'] is None
    if mobile:
        stick = p.locator('#joystick').bounding_box()
        p.mouse.move(stick['x'] + stick['width']/2, stick['y'] + stick['height']/2)
        p.mouse.down()
        p.mouse.move(stick['x'] + stick['width']/2, stick['y'] + stick['height']/2 - 39)
    else:
        p.keyboard.down('w')
    try:
        step(1600)
        assert state()['wading'], state()
        step(3500)
        assert state()['swimming'] and state()['eyeHeight'] == 0.34, state()
    finally:
        if mobile:
            p.mouse.up()
        else:
            p.keyboard.up('w')
    step(1700)
    assert p.locator('#address').inner_text() == ('Плавание' if mobile else 'Swimming')
    shot('mobile-swim' if mobile else 'swim')
    if mobile:
        button = p.locator('#jump')
        assert button.inner_text() == 'Быстрее'
        box = button.bounding_box()
        p.mouse.move(box['x'] + box['width']/2, box['y'] + box['height']/2)
        p.keyboard.down('w')
        p.mouse.down()
        step(1200)
        assert state()['velocity']['z'] > 2.9
        p.mouse.up()
        step(1100)
        assert 1.8 < state()['velocity']['z'] < 1.9
        p.keyboard.up('w')
        # One tap on the button beside it dives, and the next comes up again.
        low = p.locator('#duck')
        assert low.inner_text() == 'Нырнуть'
        low.tap()
        step(1200)
        assert state()['crouching'] and low.inner_text() == 'Всплыть'
        low.tap()
        step(1200)
        assert not state()['crouching'] and low.inner_text() == 'Нырнуть'
    else:
        p.keyboard.press('Space')
    step(300)
    assert not state()['jump'] and state()['swimming']
    if not mobile:
        p.keyboard.down('Shift')
        p.keyboard.down('s')
        step(1200)
        assert state()['velocity']['z'] < -2.9
        step(4500)
        p.keyboard.up('s')
        p.keyboard.up('Shift')
        step(600)
        # The boots sink a little into the shore.
        ashore = state()
        assert ashore['waterLevel'] is None and 0 <= ashore['tread']['depth'] < .12
        assert abs(ashore['eyeHeight'] + ashore['tread']['depth'] - 1.77) < .002, ashore
        assert p.locator('#jump').text_content() == 'Jump'
    print('Swimming passed', 'joystick' if mobile else 'keyboard', flush=True)


def solnishko(mobile=False):
    prefix = 'mobile-' if mobile else ''
    def interact(action):
        assert state()['shop']['action'] == action, state()
        p.locator('#shopDoor').wait_for()
        if mobile:
            p.locator('#shopDoor').tap()
        else:
            p.keyboard.press('e')
        step(750)
    if mobile:
        p.locator('#otherWalk').tap()
    else:
        click('#otherWalk')
        expect(True)
    assert state()['shop']['id'] == 'sunshop'
    interact('open')
    walk_key('w', 5)
    assert state()['shop']['floor'] == 1
    entrance = state()['elevation']
    shot(prefix + 'sun-entrance')
    walk_key('a', 3.29)
    walk_key('w', 1.52)
    interact('raise')
    assert state()['shop']['hatch'] == 1
    shot(prefix + 'sun-hatch')
    walk_key('w', 2.62)
    assert state()['z'] < 58, state()
    walk_key('s', 2.62)
    interact('lower')
    assert state()['shop']['hatch'] == 0
    walk_key('s', 1.52)
    walk_key('d', 3.29)
    walk_key('w', 4.97)
    assert abs(state()['elevation'] - entrance - 1.43) < .01
    walk_key('a', 1.3)
    walk_key('s', 5.04)
    walk_key('a', 4.21)
    assert state()['shop']['floor'] == 2 and abs(state()['elevation'] - entrance - 2.86) < .01
    shot(prefix + 'sun-toys')
    walk_key('d', 4.21)
    walk_key('w', 5.04)
    walk_key('d', 1.3)
    walk_key('s', 9.97)
    assert not state()['shop']['inside']
    interact('close')
    assert state()['shop']['door'] == 0
    if not mobile:
        p.keyboard.press('Escape')
        expect(False)
    print('Solnishko counter, both flights and exit', 'touch' if mobile else 'keyboard', flush=True)


def grocery(mobile=False):
    # The maroon shop by the station. Its green door stands open at first.
    prefix = 'mobile-' if mobile else ''
    def shop():
        return state()['grocery']
    def door():
        if mobile:
            p.locator('#shopDoor').tap()
        else:
            p.keyboard.press('e')
        step(900)
    p.evaluate("location.hash='walk=61.11395299,29.87504886,233,0,66'")
    p.wait_for_function("(s=>s.mode==='walk'&&Math.abs(s.heading-233)<.01)(JSON.parse(render_game_to_text()))")
    assert shop() == {'inside': False, 'door': 1, 'action': 'close'}, shop()
    # The paving is drawn ten centimetres below the floor of the shop. Until it has been measured the
    # walker stands lower, so how high the step is depended on how fast the computer was.
    stand()
    road = state()['elevation']
    walk_key('w', 5.3)
    assert shop()['inside'] and .05 < state()['elevation'] - road < .2, (road, state())
    # The address strip is hidden and stops updating while the mouse turns
    # the camera. Free it, then wait for the visible label to catch up.
    if state().get('mouseLocked'):
        key('Escape')
        expect(False)
    p.locator('#address').filter(has_text=re.compile(r'^(Продукты у станции|Station grocery)$')).wait_for(state='visible')
    shot(prefix + 'grocery')
    start = state()
    walk_key('d', 5.4)
    # The counter and the red door at the far end stop everyone.
    assert shop()['inside'] and ((state()['x']-start['x'])**2 + (state()['z']-start['z'])**2)**.5 > 5
    walk_key('w', 4)
    shot(prefix + 'grocery-counter')
    walk_key('d', 9)
    assert shop()['inside'], state()
    p.evaluate("location.hash='walk=61.11395299,29.87504886,233.01,0,66'")
    p.wait_for_function("Math.abs(JSON.parse(render_game_to_text()).heading-233.01)<.005")
    door()
    assert shop()['door'] == 0
    walk_key('w', 5.3)
    assert not shop()['inside'] and shop()['action'] == 'open', shop()
    door()
    assert shop()['door'] == 1
    walk_key('w', 3)
    assert shop()['inside'], state()
    walk_key('s', 5)
    assert not shop()['inside'], state()
    print('Through the green door of the station grocery', 'touch' if mobile else 'keyboard', flush=True)


def shopping(mobile=False):
    import math
    angle = math.atan2(-22.4, 19.9)
    def here():
        v=state()
        x,z=v["x"]-1316.6, v["z"]-16.8
        return (x*math.cos(angle)+z*math.sin(angle), x*math.sin(angle)-z*math.cos(angle))
    def door():
        if mobile:
            p.locator('#shopDoor').tap()
        else:
            p.keyboard.press('e')
        step(900)
    # The button may come a tenth of a second late.
    p.locator('#shopDoor').wait_for()
    assert state()['shop']['action']=='open'
    walk_key('w',4)
    assert -3.3<here()[1]<-3.14
    door()
    assert state()['shop']['door']==1
    walk_key('w',6.30)
    assert state()['shop']['inside']
    assert not p.locator('#shopDoor').is_visible()
    prefix = 'mobile-' if mobile else ''
    # Cross the gate, then turn between the guide rail and produce.
    walk_key('d',1.5)
    assert abs(here()[0]-3.21)<.10 and abs(here()[1]-3.1)<.13, here()
    walk_key('d',1.55)
    walk_key('w',1.45)
    walk_key('d',.85)
    assert abs(here()[0]-5.61)<.12 and abs(here()[1]-4.55)<.13, here()
    walk_key('w',10.35)
    assert abs(here()[1]-14.9)<.18, here()
    walk_key('d',2.49)
    walk_key('s',7.25)
    assert abs(here()[0]-8.09)<.12 and abs(here()[1]-7.66)<.18, here()
    shot(prefix+'shop-aisle')
    # Follow the second checkout and leave along the wall.
    walk_key('s',2.53)
    walk_key('a',2.49)
    walk_key('w',2.24)
    walk_key('a',4.78)
    assert abs(here()[0]-.83)<.12 and abs(here()[1]-7.36)<.12,here()
    shot(prefix+'shop-checkout')
    walk_key('s',3.29)
    walk_key('d',.88)
    walk_key('s',9.17)
    assert not state()['shop']['inside'] and here()[1]<-4.76,here()
    door()
    assert state()['shop']['door']==0
    assert abs(state()['heading']-311.618)<.02
    print("Round trip to the chillers and down an aisle",here(),"touch" if mobile else "keyboard",flush=True)

def step(ms):
    p.evaluate("t=>advanceTime(t)", ms)


def sit_down(mobile=False):
    # Arrive in front of the bench on the north side of the monument.
    p.evaluate("location.hash='walk=61.12383367,29.88747387,31.513,34,62'")
    p.wait_for_function("JSON.parse(render_game_to_text()).canSit")
    prompt = p.locator('#shopDoor.bench')
    assert ('Сесть' if mobile else 'Sit down') in prompt.inner_text()
    if mobile:
        mark = p.locator('#focusMark')
        mark.wait_for(state='visible')
        rect = mark.bounding_box()
        p.touchscreen.tap(rect['x'] + rect['width'] / 2, rect['y'] + rect['height'] / 2)
    else:
        p.keyboard.press('e')
    step(650)
    seated = state()
    assert seated['seated'] and not seated['canSit']
    assert not p.locator('#focusMark').is_visible()
    assert abs(seated['heading'] - 211.51) < 0.02
    assert abs(seated['elevation'] + seated['eyeHeight'] - 17.263) < 0.002
    assert ('Встать' if mobile else 'Stand up') in prompt.inner_text()
    shot('mobile-seated' if mobile else 'seated')
    p.keyboard.press('m')
    expect(False)
    assert state()['mode'] == 'map'
    p.keyboard.press('m')
    expect(not mobile)
    step(100)
    back = state()
    assert back['seated'] and all(back[k] == seated[k] for k in ('x', 'z', 'heading', 'pitchDown', 'eyeHeight'))
    if mobile:
        prompt.tap()
    else:
        p.keyboard.down('j')
        step(300)
        p.keyboard.up('j')
        turned = state()
        assert turned['seated'] and turned['heading'] != seated['heading']
        assert (turned['x'], turned['z']) == (seated['x'], seated['z'])
        p.keyboard.press('Space')
    step(640)
    assert not state()['seated'] and state()['eyeHeight'] == 1.77 and not state()['jump']


def inventory(mobile=False):
    # Take a pack upstairs at Solnishko, then switch between what you carry.
    def bar():
        return p.locator('#belt.show [data-item]').evaluate_all('all => all.map(b => b.dataset.item)')
    def held():
        item = state()['phone']['held']
        p.wait_for_function("id => document.querySelector('#bagButton').dataset.look === id", arg=item or 'bag')
        return item
    def use(selector):
        p.locator(selector).tap() if mobile else click(selector)
    p.evaluate("location.hash='walk=61.12246520,29.88209237,21.0032,12,60,2'")
    p.wait_for_function("['rockets','sparklers'].includes(JSON.parse(render_game_to_text()).shop.action)")
    assert not bar()
    # The bar goes away by itself after a moment, so everything on it is read at once.
    p.evaluate('''() => {
        const belt = document.querySelector('#belt'), all = selector => [...belt.querySelectorAll(selector)]
        const watch = new MutationObserver(() => {
            if (!belt.classList.contains('show')) return
            watch.disconnect()
            window.beltSeen = [all('[data-item]').map(b => b.dataset.item), all('em').map(e => e.textContent)]
        })
        watch.observe(belt, { attributes: true })
    }''')
    use('#shopDoor')
    step(300)
    shot('mobile-bar' if mobile else 'bar')
    seen = p.evaluate('window.beltSeen')
    assert seen == [['rockets', 'sparklers'], ['+6', '+6']], seen
    assert held() in ('rockets', 'sparklers'), held()
    p.wait_for_selector('#belt.show', state='detached')
    if mobile:
        other = 'rockets' if held() == 'sparklers' else 'sparklers'
        tile = f'#belt [data-item={other}]'
        use('#bagButton')
        use(tile)
        assert held() == other
        use(tile)
        assert held() is None
        # Or choose in one gesture from the backpack, even as the belt is fading.
        p.locator('#bagButton').hover()
        p.mouse.down()
        box = p.locator(tile).bounding_box()
        p.mouse.move(box['x'] + box['width'] / 2, box['y'] + box['height'] / 2)
        p.mouse.up()
        assert held() == other
        use(tile)
        assert held() is None
        # The bar is about to go away by itself. Called up by hand it stays longer.
        use('#bagButton')
        use('#belt [data-bag]')
    else:
        for k, item in (('3', None), ('1', 'rockets'), ('2', 'sparklers'), ('2', None)):
            key(k)
            assert held() == item, (k, held())
        # The wheel goes along the same bar, and the hand is empty between the last thing and the first.
        size, wide = p.viewport_size, state()['verticalFov']
        p.mouse.move(size['width'] * .5, size['height'] * .4)
        for way, item in ((1, 'rockets'), (1, 'sparklers'), (1, None), (1, 'rockets'), (-1, None), (-1, 'sparklers'), (1, None)):
            p.mouse.wheel(0, 120 * way)
            p.wait_for_function('was => (JSON.parse(render_game_to_text()).phone.held ?? null) === was', arg=item)
        assert abs(state()['verticalFov'] - wide) < .01
        # Through the binoculars it brings things closer instead.
        key('b')
        near = state()['verticalFov']
        p.mouse.wheel(0, -120)
        p.wait_for_function('was => JSON.parse(render_game_to_text()).verticalFov < was - 1', arg=near)
        assert held() == 'lens' and near < wide / 2
        key('b')
        assert abs(state()['verticalFov'] - wide) < .01 and held() is None
        key('i')
    assert state()['phone']['page'] == 'inventory' and not bar()
    use('.slot[data-item=rockets]')
    shot('mobile-inventory' if mobile else 'inventory')
    if mobile:
        assert p.locator('.slot').count() == 20
        assert p.locator('.slot[data-item]').count() == 2
        assert p.locator('[data-wear=neck] [data-equipped=lens]').count() == 1
        use('.take')
    else:
        slot = p.locator('.slot[data-item=rockets]')
        slot.drag_to(p.locator('.slot[data-key="7"]'), steps=6)
        assert slot.get_attribute('data-key') == '7'
        # A number swaps with whatever had it.
        key('2')
        assert slot.get_attribute('data-key') == '2' and p.locator('.slot[data-item=sparklers]').get_attribute('data-key') == '7'
        assert not p.locator('[data-equipped=lens]').get_attribute('data-key')
        p.locator('.slot[data-item=rockets]').dblclick()
    step(300)
    assert held() == 'rockets' and not p.locator('#dialog').is_visible()
    # Toss one away from the till and pick it up again. Down at the floor, because a press takes longer
    # on a busy computer, and a harder throw may end by the wall where nobody can stand.
    p.evaluate("location.hash='walk=61.12246520,29.88209237,201.0032,70,60,2'")
    step(200)
    if mobile:
        use('#throw')
    else:
        p.mouse.click(640, 300)
        p.wait_for_function('document.pointerLockElement')
        step(300)
        p.mouse.down(button='right')
        step(60)
        assert state()['toss']['charging']
        p.mouse.up(button='right')
    step(3500)
    [thing] = state()['toss']['lying']
    assert thing['k'] == 'rockets' and not thing['flying'] and state()['fireworks']['rockets'] == 5, thing
    # Face the rocket from the aisle. Standing on it and looking ahead can
    # put a toy on the shelf under the crosshair and offer to buy it.
    view = state()
    back, turn = .85, math.radians(201)
    x, z = thing['x'] - back * math.sin(turn), thing['z'] + back * math.cos(turn)
    tilt = math.degrees(math.atan2(view['elevation'] + view['eyeHeight'] - thing['y'] - .06, back))
    p.evaluate("([x, z, tilt]) => location.hash = `walk=${61.123 - z / 111430},${29.86 + x / 53890},201,${tilt},60,2`", [x, z, tilt])
    p.wait_for_selector('#shopDoor.rocket')
    assert ('Поднять ракету' if mobile else 'Pick up rocket') in p.inner_text('#shopDoor')
    use('#shopDoor') if mobile else key('e')
    step(300)
    assert held() == 'rockets' and not state()['toss']['lying'] and state()['fireworks']['rockets'] == 6
    if mobile:
        use('#bagButton')
        use('#belt [data-item=rockets]')
    else:
        key('2')
        p.evaluate('document.exitPointerLock()')
        expect(False)
    assert held() is None
    # The same without a throw: laid down from the inventory, which stays open, and picked up again.
    if mobile:
        use('#bagButton')
        use('#belt [data-bag]')
    else:
        key('i')
    slot = p.locator('.slot[data-item=rockets]')
    slot.tap() if mobile else slot.click(button='right')
    use('[data-put=rockets]')
    step(200)
    [thing] = state()['toss']['lying']
    assert thing['k'] == 'rockets' and not thing['flying'] and state()['fireworks']['rockets'] == 5 and state()['phone']['page'] == 'inventory', thing
    assert p.locator('.slot[data-item=rockets] span').inner_text() == '5' and held() is None
    use('#dismiss')
    p.wait_for_selector('#shopDoor.rocket')
    use('#shopDoor') if mobile else key('e')
    step(300)
    assert state()['fireworks']['rockets'] == 6 and not state()['toss']['lying']
    if mobile:
        use('#bagButton') if not p.locator('#belt.show').count() else None
        use('#belt [data-item=rockets]')
    else:
        key('2')
    assert held() is None
    # Using things says nothing. A firecracker works here, a rocket does not.
    def quiet():
        said = p.locator('#status')
        words = said.inner_text() if said.is_visible() else ''
        # Only a find or a lesson may be on the line.
        assert not words or re.search(r'WASD|Stick|Джойстик|Achievement|Достижение|· \d+ (of|из) |look around|осмотреться|Shift|phone|телефон|[Mm]ap|арта', words), words
    def fire():
        # Reacquiring mouse look consumes a click. A walk link to another
        # position at the till can release it again.
        if not mobile and not state()['mouseLocked']:
            p.mouse.click(720, 400)
            expect(True)
        p.touchscreen.tap(195, 330) if mobile else p.mouse.click(720, 400)
        step(450)
        quiet()
    use('#bagButton') if mobile else None
    use('#belt [data-item=rockets]') if mobile else key('2')
    step(300)
    before = state()['fireworks']['rockets']
    fire()
    assert state()['fireworks']['rockets'] == before and not state()['fireworks']['planted']
    for turn in (12, 8, 4, 0, 356, 352, 348, 344):
        p.evaluate("turn => location.hash = `walk=61.12246520,29.88209237,${turn}.01,12,60,2`", turn)
        p.wait_for_function("turn => Math.abs(JSON.parse(render_game_to_text()).heading - turn) < .1", arg=turn)
        step(50)
        if (state()['shop'] or {}).get('action') == 'petards':
            break
    use('#shopDoor') if mobile else key('e')
    step(600)
    assert held() == 'petards', held()
    # On the keyboard the earlier swap left 1 open and sparklers on 7.
    expected = ['rockets', 'sparklers', 'petards'] if mobile else ['petards', 'rockets', None, None, None, None, 'sparklers']
    assert state()['phone']['shortcuts'] == expected + [None] * (10 - len(expected)), state()['phone']['shortcuts']
    fire()
    assert state()['crackers']['lit'], state()['crackers']
    fire()
    step(3500)
    assert state()['crackers']['bangs'] == 1, state()['crackers']
    quiet()
    shot('mobile-cracker-inside' if mobile else 'cracker-inside')
    # The party poppers stand at the left end of the same counter.
    for turn in (340, 336, 332, 328, 324, 320):
        p.evaluate("turn => location.hash = `walk=61.12246520,29.88209237,${turn}.01,12,60,2`", turn)
        p.wait_for_function("turn => Math.abs(JSON.parse(render_game_to_text()).heading - turn) < .1", arg=turn)
        step(50)
        if (state()['shop'] or {}).get('action') == 'poppers':
            break
    use('#shopDoor') if mobile else key('e')
    step(300)
    assert state()['food']['held'] == 'hlopushka' and state()['food']['bag']['hlopushka'] == 6, state()['food']
    fire()
    step(1700)
    assert state()['poppers']['popped'] == 1 and state()['food']['bag']['hlopushka'] == 5, (state()['poppers'], state()['food'])
    quiet()
    shot('mobile-popper-inside' if mobile else 'popper-inside')
    if not mobile:
        key('Escape')
        expect(False)
    print('Item bar and inventory', 'touch' if mobile else 'keyboard and mouse', flush=True)


def point_at(mobile=False):
    """An empty hand points at whatever is under the click or the finger."""
    marks = lambda: state()['pointing']['marks']
    p.evaluate("location.hash='walk=61.12383367,29.88747387,31.513,34,62'")
    p.wait_for_function("JSON.parse(render_game_to_text()).canSit")
    size = p.viewport_size
    def press(x, y):
        if mobile:
            p.touchscreen.tap(size['width'] * x, size['height'] * y)
        else:
            p.mouse.click(size['width'] * .5, size['height'] * .5)
    if not mobile and not p.evaluate('!!document.pointerLockElement'):
        press(.5, .5)
        expect(True)
        p.wait_for_timeout(300)
        assert not marks()
    press(.5, .5)
    p.wait_for_function("JSON.parse(render_game_to_text()).pointing.marks.length > 0")
    at, here = marks()[0], state()
    # The bench is within reach, in front of the ground behind it.
    assert .5 < math.hypot(at['x'] - here['x'], at['z'] - here['z']) < 3, (at, here)
    p.wait_for_timeout(160)
    shot('pointing-mobile' if mobile else 'pointing')
    if mobile:
        press(.2, .3)
        p.wait_for_function("old => JSON.parse(render_game_to_text()).pointing.marks.some(m => m.x !== old.x || m.z !== old.z)", arg=at)
        other = marks()[0]
        assert math.hypot(at['x'] - other['x'], at['z'] - other['z']) > .3, (at, other)
    step(3100)
    assert not marks()
    # A drag only looks around, and something in hand is used instead.
    if not mobile:
        key('KeyF')
        key('KeyF')
        p.evaluate("location.hash='walk=61.12383367,29.88747387,31.513,-60,62'")
        p.wait_for_timeout(200)
        press(.5, .5)
        p.wait_for_function("JSON.parse(render_game_to_text()).pointing.marks.length > 0")
        assert marks()[0]['y'] > 40, marks()
        step(3100)
        key('Escape')
        expect(False)
    print('Pointing', 'touch' if mobile else 'mouse', flush=True)


def map_places(mobile=False):
    """Places open on the map. Walk goes back to your own spot, and only Walk here moves you."""
    def press(selector):
        p.locator(selector).tap() if mobile else click(selector)
    def open_map():
        key('KeyM')
        expect(False)
        assert state()['mode'] == 'map'
        assert p.locator('nav [data-mode=walk]').inner_text() == ('Продолжить' if p.locator('html').get_attribute('lang') == 'ru' else 'Resume')
        assert 'accent' not in p.locator('#pick').get_attribute('class')
    def open_pin():
        # The labels settle on the frame after something opens or closes.
        spot = p.evaluate("""async()=>{for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
            for (const n of document.querySelectorAll('.pin')) {
            const r = n.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + 14
            if (r.width && document.elementFromPoint(x, y)?.closest('.pin') === n) return [x, y]
        }}""")
        (p.touchscreen.tap if mobile else p.mouse.click)(*spot)
        p.wait_for_selector('.detail', timeout=5000 * busy)
        p.wait_for_selector('.pin.focus', timeout=5000 * busy)
        pin, card = (p.locator(q).bounding_box() for q in ('.pin.focus', '.detail'))
        assert pin['y'] + pin['height'] <= card['y'], (pin, card)
        assert state()['mode'] == 'map'
        return state()['place']
    def walk_back():
        press('button[data-mode=walk]')
        expect(not mobile)
        after = state()
        assert after['mode'] == 'walk'
        assert all(abs(after[k] - before[k]) < .02 for k in ('x', 'z', 'heading', 'elevation')), (before, after)
    # Upstairs in the flat, so that the floor has to come back too.
    p.evaluate("location.hash='walk=61.12212793,29.88260168,211.8,12,73,25'")
    p.wait_for_timeout(200)
    before = state()
    assert before['mode'] == 'walk' and before['elevation'] > 30, before
    open_map()
    open_pin()
    shot(('mobile-' if mobile else '') + 'map-place')
    p.go_back(wait_until='commit')
    p.wait_for_function("!document.querySelector('.detail')", timeout=5000 * busy)
    assert state()['mode'] == 'map'
    open_pin()
    walk_back()
    # The 3D view shows the same place, and still has the way back.
    open_map()
    name = open_pin()
    press('button[data-mode=aerial]')
    assert state()['mode'] == 'aerial' and state()['place'] == name
    walk_back()
    if not mobile:
        key('Escape')
        expect(False)
    press('button[data-mode=aerial]')
    assert not p.locator('#walkView').is_visible()
    p.evaluate("location.hash='view=beach'")
    p.wait_for_selector('.detail', timeout=5000 * busy)
    press('#close')
    p.wait_for_selector('#walkView:visible', timeout=5000 * busy)
    box = p.locator('#walkView').bounding_box()
    assert box['x'] + box['width'] <= p.viewport_size['width'], box
    walk_back()
    # Nothing on a walk points at a place. Whatever the phone knows about is shown on the map,
    # and the strip at the top only tells the winds.
    assert not p.locator('#north').is_visible()
    assert p.locator('#compass').is_visible() and p.evaluate("getComputedStyle(document.querySelector('#compass')).pointerEvents") == 'none'
    if mobile:
        press('#phoneButton')
    else:
        key('KeyZ')
    press('[data-app="summits"]')
    press('[data-peak="lovers"]')
    step(50)
    after = state()
    assert after['mode'] == 'map' and after['marked']['x'] == 735.5, after
    assert not p.locator('#dialog').is_visible()
    key('KeyM')
    expect(not mobile)
    after = state()
    assert after['mode'] == 'walk' and all(abs(after[k] - before[k]) < .02 for k in ('x', 'z', 'elevation')), after
    if not mobile:
        key('Escape')
        expect(False)
    open_map()
    open_pin()
    press('#walkHere')
    expect(not mobile)
    after = state()
    assert after['mode'] == 'walk' and math.hypot(after['x'] - before['x'], after['z'] - before['z']) > 5, after
    if not mobile:
        key('Escape')
        expect(False)
    print('Map places', 'touch' if mobile else 'mouse', flush=True)


def run_and_search():
    """The stick runs once pushed past its rim, and a found place opens its card on the map."""
    box = p.locator('#joystick').bounding_box()
    x, y, rim = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2, box['width'] / 2
    def drag(part):
        # A clear stretch of road each time.
        p.evaluate("location.hash='walk=61.12352948,29.89089627,113," + str(6 + part) + ",65'")
        p.wait_for_timeout(100)
        p.mouse.move(x, y)
        p.mouse.down()
        for to in ((part,) if part != 1 else (1.4, 1)):
            p.mouse.move(x, y - rim * to)
        step(700)
        speed = math.hypot(state()['velocity']['x'], state()['velocity']['z'])
        if part == 1.4:
            shot('mobile-run')
        p.mouse.up()
        assert not p.locator('#joystick.run').count()
        return speed
    walk, edge, run, held = drag(.7), drag(1.05), drag(1.4), drag(1)
    # Explore's warm starting hat costs one metre per second in summer.
    # Check both the threshold and the held speed for the current outfit.
    sprint = 7 if state()['phone']['resistance']['affected'] else 8
    assert abs(walk - 3.8) < .1 and abs(edge - 3.8) < .1 and abs(run - sprint) < .1 and abs(held - sprint) < .1, (walk, edge, run, held, sprint)
    # The other thumb can open the map before this one leaves the stick.
    p.mouse.move(x, y)
    p.mouse.down()
    p.mouse.move(x, y - rim * 1.4)
    assert p.locator('#joystick.run').count()
    p.locator('button[data-mode=map]').tap()
    assert not p.locator('#joystick.run').count()
    centre = state()
    p.mouse.move(x, y - rim)
    step(100)
    p.mouse.up()
    after = state()
    assert centre['mode'] == after['mode'] == 'map'
    assert (centre['x'], centre['z']) == (after['x'], after['z'])
    labels = p.locator('#labels').get_attribute('aria-checked')
    def find(text):
        p.locator('#mapQuery').tap()
        p.fill('#mapQuery', text)
        p.locator('#mapResults [role=option]').first.tap()
    def tap_ground():
        xy = p.evaluate('''() => {
          for (let y = 460; y > 180; y -= 10)
            for (let x = 180; x > 10; x -= 10)
              if (document.elementFromPoint(x, y)?.id === 'map') return [x, y]
        }''')
        assert xy
        p.touchscreen.tap(*xy)
    # Escape or switching to another control must put away the results.
    p.locator('#mapQuery').fill('cafe')
    assert 'Milka' in p.locator('#mapResults [role=option]').first.inner_text()
    key('Escape')
    assert not p.locator('#mapResults').is_visible()
    p.locator('#mapQuery').fill('кафе')
    p.locator('#settings').focus()
    assert not p.locator('#mapResults').is_visible()
    russian = p.locator('html').get_attribute('lang') == 'ru'
    for query, ru, en, price in [('red truck', 'Красный грузовик', 'Red toy truck', 350),
                                 ('синее ведерко', 'Синее ведёрко с совком', 'Blue bucket and spade', 190)]:
        p.locator('#mapQuery').fill(query)
        option = p.locator('#mapResults [role=option]')
        assert option.count() == 1 and f'{ru if russian else en} · {price} ₽' in option.inner_text()
        assert option.evaluate('row => row.scrollWidth <= row.clientWidth')
    key('Escape')
    # Dismissing suggestions or a place must not also start a new walk.
    p.locator('#mapQuery').tap()
    p.fill('#mapQuery', 'церк')
    tap_ground()
    assert not p.locator('#mapResults').is_visible() and not state()['picking']
    find('церк')
    tap_ground()
    assert not state().get('place') and not state()['picking']
    tap_ground()
    assert state()['picking'] and not state().get('place')
    p.locator('#cancelPick').tap()
    for reset in ('#north', '#locate'):
        find('церк')
        p.locator(reset).tap()
        assert not p.locator('#mapQuery').input_value()
        assert not state().get('place') and p.locator('#pick').is_visible()
    find('церк')
    p.wait_for_selector('.detail')
    p.wait_for_selector('.pin.focus')
    assert state()['mode'] == 'map' and 'Church' in state()['place'], state()['place']
    assert p.locator('#labels').get_attribute('aria-checked') == labels
    # A street has no card, and closes the one that was open.
    find('Гагарина')
    p.wait_for_function("!document.querySelector('.detail')")
    p.locator('button[data-mode=walk]').tap()
    assert state()['mode'] == 'walk'
    print('Run and search', flush=True)


def back_and_refresh(mobile=False):
    """The browser's Back closes what is open, and a refresh keeps the walk."""
    def press(selector):
        p.locator(selector).tap() if mobile else click(selector)
    def back(until):
        p.go_back(wait_until='commit')
        p.wait_for_function(until, timeout=5000 * busy)
        # Whatever is behind it has to stay.
        p.wait_for_timeout(250)
    def finger(*selectors):
        for selector in selectors if mobile else ():
            box = p.locator(selector).bounding_box()
            assert min(box['width'], box['height']) >= 44, (selector, box)
    assert state()['mode'] == 'walk'
    finger('#settings', '#season', '#together', '#phoneButton', '#bagButton', '#flashlight', '#jump', '#duck')
    if mobile:
        # A deliberate tap on the backpack adds one step to Back. A pickup notification does not.
        press('#bagButton')
        assert p.locator('#bagButton').get_attribute('aria-expanded') == 'true'
        back("!document.querySelector('#belt').classList.contains('show')")
        assert state()['mode'] == 'walk'
        assert p.locator('#bagButton').get_attribute('aria-expanded') == 'false'
        # Back from a shortcut goes to the walk, unless we went Home and opened the app from there.
        press('#bagButton')
        press('#belt [data-bag]')
        back("!document.querySelector('#dialog').open")
        assert state()['mode'] == 'walk'
        press('#bagButton')
        press('#belt [data-bag]')
        press('.phoneTitle [data-app=home]')
        press('[data-app=inventory]')
        back("!!document.querySelector('dialog[open] .screen[data-page=home]')")
        assert p.locator('[data-app=inventory]').evaluate('b => b === document.activeElement')
        back("!document.querySelector('#dialog').open")
        press('#phoneButton')
    else:
        key('KeyZ')
    finger('#dismiss')
    if mobile:
        # The last two apps should fit even on a phone held sideways.
        portrait = p.viewport_size
        p.set_viewport_size({'width': 568, 'height': 320})
        finger('[data-app=summits]', '[data-app=cheats]')
        assert p.locator('.screen[data-page=home]').evaluate('s => s.scrollHeight <= s.clientHeight + 1')
        p.set_viewport_size(portrait)
        press('[data-app=cats]')
    else:
        # On the walk the space bar jumps, but in a panel it presses what has the focus.
        p.locator('[data-app=cats]').press('Space')
    back("!!document.querySelector('.screen[data-page=home]')")
    assert p.locator('.screen[data-page=home]').is_visible()
    back("!document.querySelector('#dialog').checkVisibility()")
    # Two quick taps and Back, all within one slow frame.
    p.evaluate("""()=>{
        document.querySelector('#phoneButton').click()
        document.querySelector('[data-app=cats]').click()
        history.back()
    }""")
    p.wait_for_function("document.querySelector('.screen').dataset.page === 'home'", timeout=5000 * busy)
    assert p.locator('#dialog').is_visible()
    back("!document.querySelector('#dialog').checkVisibility()")
    assert not p.locator('#dialog').is_visible() and state()['mode'] == 'walk'
    if not mobile and p.evaluate('!!document.pointerLockElement'):
        key('Escape')
        expect(False)
    before = state()
    p.reload()
    loaded(p, timeout=load_timeout, resume=('Продолжить игру',))
    after = state()
    assert after['mode'] == 'walk', after['mode']
    assert all(abs(after[k] - before[k]) < .02 for k in ('x', 'z', 'heading', 'verticalFov')), (before, after)
    press('#settings')
    assert p.locator('#sound').get_attribute('aria-checked') == 'true'
    back("!document.querySelector('#settingsMenu')?.checkVisibility()")
    assert not p.locator('#settingsMenu').is_visible() and state()['mode'] == 'walk'
    press('[data-mode=aerial]')
    if not p.locator('#strip').count():
        press('#collapse')
    press(place('station'))
    finger('#walkHere', '#close')
    back("!document.querySelector('.detail')")
    assert not p.locator('.detail').count() and state()['mode'] == 'aerial'


def pet_cat(mobile=False):
    # A location change won't bring a roaming cat home. Start a fresh walk.
    p.evaluate("location.hash='walk=61.12223066,29.88235983,321.612,43,55'")
    p.reload()
    loaded(p, timeout=load_timeout, resume=('Продолжить игру',) if mobile else ('Resume game', 'Explore'))
    p.wait_for_function("JSON.parse(render_game_to_text()).cat?.canPet")
    start = state()
    assert start['cat']['name'] == 'Ryzhik' and not start['shop']['action']
    prompt = p.locator('#shopDoor.pet')
    assert ('Погладить Рыжика' if mobile else 'Pet Ryzhik') in prompt.inner_text()
    if mobile:
        prompt.tap()
    else:
        p.keyboard.press('KeyE')
    step(1050)
    assert state()['cat']['petting'] and not prompt.is_visible()
    shot('mobile-pet' if mobile else 'pet')
    step(2050)  # Finish the three-second stroke with 100 ms to spare.
    after = state()
    assert all(start[k] == after[k] for k in ('x', 'z', 'heading', 'pitchDown', 'verticalFov'))
    cat = after['cat']
    assert cat['name'] == 'Ryzhik' and not cat['petting'], cat
    # Ryzhik may have walked to our side while the screenshot was taken.
    # If he left the field of view, turn in place to offer a second stroke.
    if not cat['canPet']:
        heading = math.degrees(math.atan2(cat['x'] - after['x'], after['z'] - cat['z'])) % 360
        assert cat['distance'] <= 2 and math.cos(math.radians(heading - after['heading'])) < .46, cat
        p.evaluate("turn => location.hash = `walk=61.12223066,29.88235983,${turn},43,55`", heading)
        p.wait_for_function("JSON.parse(render_game_to_text()).cat?.canPet")
    prompt.wait_for()
    assert state()['cat']['canPet'] and prompt.is_visible()
    if not mobile:
        p.keyboard.press('KeyE')
        step(500)
        assert state()['cat']['petting']
        p.keyboard.down('s')
        step(750)
        p.keyboard.up('s')
        assert not state()['cat']['petting'] and not prompt.is_visible()

    # They all roam, also out of sight. Some first finish a nap or keep you company.
    away = set()
    for wait in (34000, *[15000] * 8):
        step(wait)
        moved = state()['cats']
        assert [c['name'] for c in moved] == [c['name'] for c in start['cats']] and len(moved) == 8
        away |= {a['name'] for a, b in zip(start['cats'], moved) if (a['x']-b['x'])**2 + (a['z']-b['z'])**2 > 4**2}
        if wait == 34000:
            assert len(away) >= 6, away
        if len(away) == 8:
            break
    assert len(away) == 8, away
    if mobile:
        p.locator('#phoneButton').tap()
        p.locator('[data-app=cats]').tap(timeout=20000 * busy)
    else:
        key('z')
        click('[data-app=cats]')
    def album():
        return p.locator('[data-cat]').evaluate_all('cards => cards.map(c => c.dataset.cat)')
    # Nyusha stays indoors, so she is in the album but not among the roaming cats.
    locals = album()
    assert sorted(locals) == sorted([c['name'] for c in moved] + ['Nyusha']), locals
    # The one petted above has a bearing. About the others there is only what they were last seen near.
    ways = p.locator('[data-find]:visible')
    assert ways.count() == 1 and (' м · ' if mobile else ' m · ') in p.locator('[data-find=Ryzhik]').inner_text()
    assert p.locator('[data-cat=Persik]').inner_text().startswith('Видели рядом: ' if mobile else 'Last seen near: ')
    if mobile:
        p.locator('[data-cats=visitors]').tap()
    else:
        click('[data-cats=visitors]')
    guests = album()
    assert len(guests) == 9 and not set(guests) & set(locals), guests
    assert p.locator('[data-out]').is_hidden()  # a clear summer day
    # A rumour about each, and no way to it. Nobody has torn a strip off a poster, so there is no word of the missing ones.
    assert all(p.locator('[data-cat]').evaluate_all('lines => lines.map(l => !l.hidden && l.textContent.length > 15)'))
    assert not p.locator('[data-find]:visible').count()
    assert not p.locator('[data-cats=hiders]').count()
    key('z')
    tear_strip(mobile)


def tear_strip(mobile=False):
    """A strip off the poster on the notice board puts the missing cat into the phone. Looking at it does not."""
    p.evaluate("location.hash='walk=61.12525274,29.85735544,.796,33,55'")
    prompt = p.locator('#shopDoor', has_text='Оторвать листочек' if mobile else 'Tear off a strip')
    prompt.wait_for(timeout=10000 * busy)
    step(3000)
    assert state()['posters']['tearing'] is None and prompt.is_visible()
    if mobile:
        prompt.tap()
    else:
        key('KeyE')
    step(900)
    assert state()['posters']['tearing'] == 'Vintik' and not prompt.is_visible()
    shot('mobile-strip' if mobile else 'strip')
    step(1600)
    assert state()['posters']['tearing'] is None and not prompt.is_visible()
    if mobile:
        p.locator('#phoneButton').tap()
        p.locator('[data-app=cats]').tap()
        p.locator('[data-cats=hiders]').tap()
    else:
        key('z')
        click('[data-app=cats]')
        click('[data-cats=hiders]')
    assert p.locator('[data-cat]').evaluate_all('cards => cards.map(c => c.dataset.cat)') == ['Vintik']
    key('z')


def free_cursor():
    """With the cursor free there is one line of help. It leaves once you walk on without the mouse."""
    prompt = p.locator('#goOn')
    prompt.wait_for(timeout=5000 * busy)
    assert prompt.inner_text() == 'Click to go on · Esc for main menu'
    # With a mouse, the phone and the flashlight wait in the menu instead of standing over the view.
    assert not p.locator('#phoneButton').is_visible() and not p.locator('#flashlight').is_visible()
    shot('free-cursor')
    click('#settings')
    assert not prompt.is_visible() and p.locator('#menuPhone').is_visible()
    for on in (True, False):
        click('#menuFlashlight')
        assert state()['flashlight'] == on and p.locator('#menuFlashlight').get_attribute('aria-checked') == str(on).lower()
    key('Escape')
    assert not p.locator('#settingsMenu').is_visible() and prompt.is_visible()
    p.keyboard.down('w')
    step(1200)
    p.keyboard.up('w')
    prompt.wait_for(state='hidden', timeout=5000 * busy)
    setting('menuPhone')
    assert p.locator('#dialog').is_visible()
    key('Escape')
    assert not p.locator('#dialog').is_visible()


def crouch_while_running():
    def guarded():
        return p.evaluate("!window.dispatchEvent(new Event('beforeunload', {cancelable:true}))")

    # C must work with Shift already down. No close prompt for normal movement.
    p.keyboard.down('Shift')
    p.keyboard.down('w')
    p.keyboard.down('c')
    step(350)
    assert state()['crouching']
    # On a step up the eyes follow the boots a moment later, and there are two of them on the way.
    eyes = [state()['eyeHeight']]
    while eyes[-1] != 1.10 and len(eyes) < 8:
        step(100)
        eyes.append(state()['eyeHeight'])
    assert eyes[-1] == 1.10, eyes
    assert not guarded()
    p.keyboard.up('c')
    step(350)
    assert not state()['crouching']
    p.keyboard.up('w')
    p.keyboard.up('Shift')

    # Browser-level close accelerators can swallow W before the page sees it.
    # Dispatch the page event directly so tests never close a browser window.
    for shift in (False, True):
        if shift:
            p.keyboard.down('Shift')
        p.keyboard.down('ControlLeft')
        assert p.evaluate("""shift => !window.dispatchEvent(new KeyboardEvent('keydown', {
            key:'w', code:'KeyW', ctrlKey:true, shiftKey:shift, cancelable:true
        }))""", shift)
        step(350)
        assert state()['crouching']
        assert guarded()
        p.keyboard.up('w')
        p.keyboard.up('ControlLeft')
        if shift:
            p.keyboard.up('Shift')
        step(350)
        assert not guarded() and not state()['crouching']
    p.keyboard.down('ControlRight')
    p.keyboard.up('ControlRight')
    assert not guarded()


with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chrome", args=["--mute-audio"])

    def check():
        global p
        p = open_view()
        # Check the computed style in the shipped CSS too. Minification
        # once dropped the software override for the full-screen dive blur.
        if p.locator('#app.software').count():
            assert p.locator('#murk').evaluate('e => getComputedStyle(e).backdropFilter') == 'none'
            assert p.locator('#brand img').evaluate('e => getComputedStyle(e).filter') == 'none'
            for control in ('#season', '#menu', '#settings', '#settingsMenu', '#belt', '#status'):
                assert p.locator(control).evaluate('e => getComputedStyle(e).boxShadow') == 'none', control
        assert state()["mode"] == "aerial"
        held_key('h')
        assert p.locator('body.clean').count()
        key('h')
        assert not p.locator('body.clean').count()
        assert p.locator("[data-mode=photo]").count() == 0
        assert p.locator('html').get_attribute('lang') == 'ru' and 'lang=' not in p.url
        assert p.locator('link[rel=canonical]').get_attribute('href').endswith('/Kuznechnoe/')
        assert p.locator(place('sunshop')).inner_text() == 'Солнышко'
        assert not p.locator('#reset').is_visible() and not p.locator('#status').is_visible()
        shot("aerial")
        setting('tuning')
        click('#tab-display')
        if p.locator('#app.software').count():
            shadow = p.locator('dialog.preferences').evaluate('e => getComputedStyle(e).boxShadow')
            assert 'inset' in shadow and '60px' not in shadow, shadow
        record = p.locator('#recordFreezes')
        assert record.get_attribute('aria-checked') == 'false'
        longest = p.locator('#freezeLongest')
        assert longest.inner_text() == 'Пока нет записей'
        record.click()
        assert record.get_attribute('aria-checked') == 'true'
        # Deliberate delay in the test page only. The report must cover
        # the gap even when the view itself has no animation to draw.
        p.evaluate("""async () => {
          await new Promise(requestAnimationFrame)
          const until = performance.now() + 300
          while (performance.now() < until) {}
          await new Promise(requestAnimationFrame)
        }""")
        p.wait_for_function("Number(document.querySelector('#freezeCount').textContent) > 0")
        record.click()
        with p.expect_download() as saved:
            click('#saveFreezes')
        report = json.loads(saved.value.path().read_text(encoding='utf-8'))
        assert report['game'] == 'explore'
        stamp = p.locator('head script[src="/stats.js"][data-version]')
        if stamp.count():
            assert report['build'] == stamp.get_attribute('data-version')
        else:
            assert 'build' not in report
        duration = max(e['durationMs'] for e in report['events'])
        amount = int(duration + .5) / 1000 if duration >= 1000 else duration
        expected = f'{amount:g}'.replace('.', ',') + (' с' if duration >= 1000 else ' мс')
        assert longest.inner_text().endswith(expected)
        assert any(e['kind'] == 'callback' and e['durationMs'] >= 250
                   and e.get('settingsOpen') for e in report['events'])
        click('#dismiss')
        click('#settings')
        assert p.locator('#language').inner_text() == 'English'
        shot('menu')
        key('ArrowDown')
        assert p.locator('#language').evaluate('b => b === document.activeElement')
        key('ArrowDown')
        assert p.locator('#settingsMenu [data-game]:focus').count()
        setting('help')
        assert p.locator('#dialog h2').inner_text() == 'Управление'
        assert p.locator('#dialog details[open] summary').inner_text() == 'Вид сверху'
        assert not p.locator('#settingsMenu').is_visible()
        shot('controls')
        click('#dismiss')
        if not args.smoke:
            click('#settings')
            key('Escape')
            assert not p.locator('#settingsMenu').is_visible() and state()['mode'] == 'aerial'
            key('F1')
            assert p.locator('#dialog h2').inner_text() == 'Управление'
            key('Escape')
            assert not p.locator('#dialog').is_visible()
            setting('credits')
            assert 'Географические данные' in p.locator('#dialog').inner_text()
            click('#dismiss')
        setting('language')
        assert p.locator('html').get_attribute('lang') == 'en'
        assert p.locator(place('sunshop')).inner_text() == 'Solnishko'
        assert p.locator('#language').text_content().strip() == 'Русский'
        assert '?lang=en' in p.url and p.locator('link[rel=canonical]').get_attribute('href').endswith('/Kuznechnoe/?lang=en')
        shot('english')
        click("[data-mode=walk]")
        expect(True)
        assert not p.locator("#strip").count()
        # The first walk explains the keys once.
        assert 'WASD' in p.locator('#status').inner_text()
        stand()
        start = state()
        assert json.loads(p.evaluate("render_game_to_text('heading')")) == {'heading': start['heading']}
        shot("walk")
        assert not start["crouching"] and start["eyeHeight"] == 1.77
        # Help opened from a walk needs a free cursor, then returns it to the walk.
        def check_backdrop():
            assert p.locator('#dialog').evaluate("e => getComputedStyle(e, '::backdrop').backdropFilter") == 'none'

        key('F1')
        expect(False)
        assert p.locator('#dialog details[open] summary').inner_text() == 'Walk'
        if p.locator('#app.software').count():
            check_backdrop()
        click('#dismiss')
        expect(True)
        key('Tab')
        expect(False)
        assert p.locator('[data-page=inventory] .slots').is_visible()
        check_backdrop()
        if p.locator('#app.software').count():
            shadow = p.locator('dialog.phone').evaluate('e => getComputedStyle(e).boxShadow')
            assert 'inset' in shadow and '72px' not in shadow, shadow
            assert p.locator('.mirrorWear .worn > svg:first-of-type, .inventoryBag svg.bagArt').evaluate_all(
                "icons => icons.length > 0 && icons.every(icon => getComputedStyle(icon).filter === 'none')")
        key('Shift+Tab')
        assert p.locator('[data-page=inventory] .slots').is_visible()
        key('Tab')
        expect(True)
        assert not p.locator('[data-page=inventory] .slots').is_visible()
        key('Tab')
        expect(False)
        assert p.locator('[data-page=inventory] .slots').is_visible()
        click('[data-craft]')
        assert p.locator('.craftEmpty').is_visible()
        assert p.locator('[data-project]').count() == 0
        key('Escape')
        assert p.locator('[data-page=inventory] .slots').is_visible()
        assert state()['phone']['shortcuts'] == [None] * 10
        assert not p.locator('[data-equipped=lens]').get_attribute('data-key')
        click('[data-wear=neck] summary')
        click('[data-wear=neck] [data-clip=""]')
        assert p.locator('.slot[data-item=lens]').get_attribute('data-key') == '1'
        key('i')
        expect(True)
        key('1')
        assert state()['phone']['held'] == 'lens'
        key('0')
        assert state()['phone']['held'] is None
        assert state()['phone']['shortcuts'][0] == 'lens'
        key('q')
        assert state()['phone']['held'] == 'lens'
        key('z')
        expect(False)
        assert state()['phone']['page'] == 'home'
        if p.locator('#app.software').count():
            check_backdrop()
        key('q')
        assert state()['phone']['page'] == 'home' and state()['phone']['held'] == 'lens'
        key('z')
        expect(True)
        key('q')
        assert state()['phone']['held'] is None
        key('i')
        expect(False)
        click('[data-wear=neck] summary')
        click('[data-wear=neck] [data-clip=lens]')
        assert state()['phone']['shortcuts'] == [None] * 10
        key('i')
        expect(True)
        if args.smoke:
            # First free the mouse and reveal the view switcher, then open the main menu.
            key('Escape')
            expect(False)
            assert state()['mode'] == 'walk' and not p.locator('#mainMenu').is_visible()
            assert all(p.locator(f'nav [data-mode={mode}]').is_visible() for mode in ('aerial', 'map', 'walk'))
            key('Escape')
            p.wait_for_selector('#mainMenu #menuSettings', timeout=load_timeout)
            at = state()
            key('m')
            key('Escape')
            expect(True)
            assert not p.locator('#mainMenu').count()
            resumed = state()
            assert resumed['mode'] == 'walk' and all(abs(resumed[k] - at[k]) < .02 for k in ('x', 'z', 'heading'))
            return
        # Holding the interaction key away from a target must never steer the camera.
        p.keyboard.down("KeyE")
        step(300)
        p.keyboard.down("KeyE")  # auto-repeat
        step(300)
        p.keyboard.up("KeyE")
        after_interact = state()
        assert all(after_interact[k] == start[k] for k in ("heading", "pitchDown"))
        for button in ("ControlLeft", "ControlRight", "c"):
            p.keyboard.down(button)
            step(400)
            low = state()
            assert low["crouching"] and low["eyeHeight"] == 1.10
            assert (low["x"], low["z"], low["elevation"]) == (start["x"], start["z"], start["elevation"])
            if button == "ControlLeft":
                shot("crouch")
            p.keyboard.up(button)
            step(400)
            assert not state()["crouching"] and state()["eyeHeight"] == 1.77
        # One input warp after capture used to turn the camera by 59°
        # and pitch it down 40°. A small movement must still respond.
        p.mouse.move(300, 350)
        assert state()["heading"] == start["heading"] and state()["pitchDown"] == start["pitchDown"]
        p.mouse.move(400, 312, steps=10)
        after = state()
        print("walk", start, after, flush=True)
        assert abs((after["heading"]-start["heading"]) - 13.178) < .002
        assert abs((after["pitchDown"]-start["pitchDown"]) + 5.008) < .002
        p.evaluate("""() => {
          for (const [movementX,movementY] of [[-694,361],[1,-802],[-773,1]])
            document.dispatchEvent(new PointerEvent('pointermove',{pointerType:'mouse', movementX, movementY}))
        }""")
        assert state()["heading"] == after["heading"] and state()["pitchDown"] == after["pitchDown"]
        p.keyboard.down("ControlLeft")
        p.keyboard.down("ArrowUp")
        step(300)
        p.keyboard.up("ArrowUp")
        p.keyboard.up("ControlLeft")
        assert abs(state()["x"] - start["x"]) > 0.2
        step(400)
        assert not state()["crouching"]
        p.keyboard.down("w")
        step(300)
        p.keyboard.up("w")
        assert abs(state()["x"] - start["x"]) > 0.4
        jump = p.evaluate(
            """()=>{
          const jump=()=>window.dispatchEvent(new KeyboardEvent('keydown',{key:' '}))
          const state=()=>JSON.parse(render_game_to_text())
          jump();advanceTime(300);const rise=state();jump();advanceTime(260);const fall=state()
          advanceTime(320);return [rise,fall,state()]
        }"""
        )
        print("jump", [(i["jump"], i["velocity"]) for i in jump], flush=True)
        assert jump[0]["jump"] > 0.8 and jump[1]["velocity"]["up"] < 0 and jump[2]["jump"] == 0
        crouch_while_running()
        key("Escape")
        expect(False)
        free_cursor()
        p.mouse.click(600, 390)
        expect(True)
        # Coming back to the walk doesn't explain the keys again.
        assert not p.locator('#status:visible', has_text='Shift run').count()
        key("m")
        expect(False)
        assert state()["mode"] == "map"
        click("#pick")
        p.mouse.move(553, 300)
        p.mouse.down()
        p.mouse.move(625, 390, steps=6)
        p.mouse.up()
        assert state()["start"] is None
        p.mouse.click(619, 400)
        assert state()["start"]
        before = game()
        setting('language')
        assert not (changed := differ(before, game())), changed
        assert p.locator('#confirmWalk').inner_text() == 'Идти отсюда'
        setting('language')
        shot("picked")
        p.mouse.click(542, 352)
        marker = state()["start"]
        assert marker
        click("#confirmWalk")
        expect(True)
        assert state()["x"] == marker["x"] and state()["z"] == marker["z"]
        key("m")
        click("#pick")
        key("Escape")
        assert not state()["picking"]
        # The map swaps the 3D reset button for its own overview button.
        assert state()["mode"] == "map" and not p.locator("#reset").is_visible()
        assert p.locator("#north").get_attribute("aria-label") == "Map overview"
        close_up = state()["scale"]
        click("#north")
        assert state()["scale"] < close_up
        click("[data-mode=aerial]")
        # This lands on the overview. The way back appears once you leave it.
        assert not p.locator("#reset").is_visible()
        p.mouse.move(900, 420)
        p.mouse.down()
        p.mouse.move(600, 420, steps=8)
        p.mouse.up()
        step(20)
        moved = state()
        click("#reset")
        step(20)
        home = state()
        assert home["mode"] == "aerial" and (home["x"], home["z"]) == (1095, 125), (moved, home)
        assert not p.locator("#reset").is_visible()
        click(place('church'))
        click("#photo")
        assert p.locator("#dialog").is_visible()
        click("#dismiss")
        click("#close")
        click("#route")
        click('[data-stop="1"]')
        held_key('Space')
        assert state()['playing']
        held_key('Space')
        assert not state()['playing']
        click('[data-stop="1"]')
        click("#perspective")
        shot("power")
        click('[data-stop="2"]')
        shot("rail")
        before = game()
        setting('language')
        assert not (changed := differ(before, game())), changed
        assert 'Лесная дорога' in p.locator('.stops').inner_text()
        setting('language')
        click('[data-stop="3"]')
        p.wait_for_function("Math.abs(JSON.parse(render_game_to_text()).x+375.9)<.1")
        click('[data-stop="4"]')
        p.wait_for_function("Math.abs(JSON.parse(render_game_to_text()).x+650)<.1")
        assert abs(state()['z']+1413.9)<.1
        shot('lake-road-stops')
        click('[data-stop="5"]')
        shot("beach")
        assert abs(state()["routeMetres"] - int(p.locator('#profile input').get_attribute('max'))) <= .51
        assert abs(state()['x']+829.9)<.1 and abs(state()['z']+1534.5)<.1
        click("#play")
        step(500)
        assert state()["routeMetres"] < 40
        click("#end")
        # The place cards and route bar share the same destinations.
        for id, x, z in (('power',464.3,-120.7),('rail',284.1,-112.7),('beach',-829.9,-1534.5)):
            click(place(id))
            click("#join")
            p.wait_for_function("""p=>{
                const s=JSON.parse(render_game_to_text())
                return s.routeMetres>0 && !s.playing && Math.hypot(s.x-p[0],s.z-p[1])<.1
            }""",arg=[x,z])
            click("#end")
        p.evaluate("location.hash='route=995'")
        p.wait_for_function("JSON.parse(render_game_to_text()).routeMetres===995")
        view = state()
        assert view["onFoot"] and not view["playing"]
        click('[data-mode="walk"]')
        expect(True)
        walk = state()
        assert walk["mode"]=="walk" and "routeMetres" not in walk
        for field in ["x","z","heading","pitchDown"]:
            assert abs(view[field]-walk[field]) < .01,(field,view,walk)
        key("Escape")
        expect(False)
        # Footfalls use actual displacement. Dry ground has its own steps, and
        # winter ones start once the recording has decoded. A stationary turn
        # must not make a step.
        def walk_until_heard():
            heard = state()['nature']['footfalls']
            p.keyboard.down("w")
            try:
                p.wait_for_function("n => JSON.parse(render_game_to_text()).nature.footfalls >= n", arg=heard + 2, timeout=20000 * busy)
            finally:
                p.keyboard.up("w")
            step(500)
            return state()['nature']['underfoot']
        assert walk_until_heard() not in (None, 'snow')
        click("#season")
        click('[data-season="3"]')
        assert walk_until_heard() == 'snow'
        contacts = state()['nature']['footfalls']
        p.keyboard.down("j")
        step(360)
        p.keyboard.up("j")
        assert state()['nature']['footfalls'] == contacts
        # Walking on puts the menu away.
        assert not p.locator('#menu').is_visible()
        click("#season")
        click('[data-season="1"]')
        swimming()
        # Restore the town overview for the later map hit test.
        key("Home")
        assert state()["mode"] == "walk", 'Home throws nobody out of a walk'
        click('[data-mode=aerial]')
        key("Home")
        assert state()["mode"] == "aerial"
        click("#season")
        click("#overcast")
        assert state()["overcast"] and state()["season"] == "Summer"
        # The menu stays open while you try things out.
        for i in [0, 2, 3, 1]:
            click('[data-season="' + str(i) + '"]')
            assert state()["season"] == ["Spring", "Summer", "Autumn", "Winter"][i]
            if i == 3:
                shot("winter")
        assert state()["overcast"]
        click("#overcast")
        assert not state()["overcast"]
        for sky, period in [("rain", "night"), ("thunderstorm", "evening"), ("snow", "morning"), ("mist", "evening"), ("clear", "daytime")]:
            click(f'[data-weather="{sky}"]')
            click(f'[data-time="{period}"]')
            current = state()
            assert current["weather"] == sky and current["timeOfDay"] == period
            assert current["season"] == "Summer"
            assert p.locator('#menu [aria-pressed="true"]').count() == 4
        key("Escape")
        assert not p.locator('#menu').is_visible() and state()["mode"] == "aerial"
        key("f")  # legacy fullscreen shortcut in the aerial view
        p.wait_for_function("!!document.fullscreenElement")
        key("g")
        p.wait_for_function("!document.fullscreenElement")
        click('#season')
        key('m')
        assert p.locator('#season').get_attribute('aria-expanded') == 'false'
        click('#settings')
        p.mouse.click(20, 220)
        assert not p.locator('#settingsMenu').is_visible() and p.locator('#pick').is_visible()
        assert not p.locator('#cancelPick').count()
        click("#pick")
        p.mouse.click(20, 220)
        assert state()["start"] is None
        click("#cancelPick")
        click("[data-mode=aerial]")
        click(place('beach'))
        click("#walkHere")
        expect(True)
        shot("beach-start")
        key("Escape")
        expect(False)
        p.evaluate("location.hash='walk=61.122650,29.878890,232'")
        p.wait_for_function("Math.abs(JSON.parse(render_game_to_text()).x-1018)<1")
        # The walk position changes during hashchange. The address updates in
        # the next rendered frame.
        p.wait_for_function("document.querySelector('#address')?.textContent.includes('Gagarina')")
        # The bar names the place and copies a link to it. Nothing there leads out of the game.
        assert not p.locator('#bottom a').count()
        # After a jump the insects come with the first frame that is drawn there.
        p.wait_for_function("Object.keys(JSON.parse(render_game_to_text()).insects.kinds).length")
        stand()
        before = game()
        # An errand can end while the settings menu opens. Compare activities
        # on the same click, either side of the language handler, between ticks.
        p.locator('#language').evaluate("""button => {
            window.languageResidents = []
            const sample = () => window.languageResidents.push(JSON.parse(render_game_to_text()).residents)
            button.addEventListener('click', sample, { capture: true, once: true })
            button.addEventListener('click', sample, { once: true })
        }""")
        setting('language')
        p.wait_for_function("document.querySelector('#address').textContent.includes('Гагарина')")
        # Sound buffers can finish decoding between these two frames.
        # Check the saved mute preference along with the full Walk pose.
        after = game()
        earlier, later = p.evaluate('window.languageResidents')
        assert earlier and earlier == later, (earlier, later)
        assert before.pop("residents").keys() == after.pop("residents").keys() == earlier.keys()
        assert after.pop("nature")["muted"] == before.pop("nature")["muted"]
        # The cats keep strolling between the frames, but none may jump back home.
        # "cat" only repeats whichever of them is within sight.
        before.pop("cat"), after.pop("cat")
        for a, b in zip(before.pop("cats"), after.pop("cats"), strict=True):
            assert a["name"] == b["name"] and (a["x"]-b["x"])**2 + (a["z"]-b["z"])**2 < 2**2, (a, b)
        # Butterflies, bees, birds and animals go on as well, but the switch must not clear the air.
        assert before.pop("insects")["kinds"], "no insects before the switch"
        assert after.pop("insects")["kinds"], "the switch cleared the air"
        assert before.pop("birds")["kinds"].keys() == after.pop("birds")["kinds"].keys(), "the switch drove the birds away"
        assert before.pop("animals")["kinds"].keys() == after.pop("animals")["kinds"].keys(), "the switch drove the animals away"
        # Crickets start and stop by the clock.
        assert before.pop("crickets")["count"] == after.pop("crickets")["count"], "the switch drove the crickets away"
        assert after == before, differ(before, after)
        setting('language')
        p.wait_for_function("document.querySelector('#address').textContent.includes('Gagarina')")
        shot("gagarin")
        for id, heading in [
            ("yubileynaya", 292),
            ("pionerskaya", 309),
            ("vulkan", 167),
            ("highway", 8.3),
            ("railhomes", 357.4),
            ("gagarina", 337.1),
            ("novostroyek", 201),
            ("sunshop", 310.8),
            ("ruins", 295),
            ("hill", 86),
            ("creek", 279.63),
            ("rink", 53.6),
            ("terraces", 60.1),
            ("molodyozhnaya", 64.3),
            ("bathhouse", 292),
            ("uppercourt", 1.7),
            ("stone", 103),
            ("pyaterochka", 311.62),
            ("kni", 237),
        ]:
            click("[data-mode=aerial]")
            click(place(id))
            shot(id+"-detail")
            assert not p.locator("#bottom a").count(), id
            if id == "pionerskaya":
                click("#photo")
                assert "3D reconstruction" in p.locator("#dialog .caption").inner_text()
                assert not p.locator("#next").count()
                key("Escape")
            click("#walkHere")
            expect(True)
            assert abs(state()["heading"] - heading) < .2 and not p.locator("#strip").count()
            if id == 'pyaterochka':
                shopping()
            assert abs(state()["verticalFov"] - usual_lens()) < .01
            key("Escape")
            expect(False)
            shot(id+"-walk")
        p.evaluate("location.hash='view=novostroyek'")
        p.wait_for_selector('#otherWalk')
        assert p.locator('#otherWalk').inner_text() == 'By the bar'
        click('#photo')
        for image in ('novostroyek', 'novostroyek-climb', 'novostroyek-descent', 'nadezhda-rear'):
            if image != 'novostroyek':
                click('#next')
            hero = p.locator('#dialog img.hero')
            hero.evaluate('img=>img.decode()')
            assert hero.get_attribute('src').endswith('/' + image + '.jpg')
        key('Escape')
        click('#otherWalk')
        expect(True)
        lane = state()
        assert abs(lane['x']-1230.46) < .01 and abs(lane['z']+21.027) < .01
        assert abs(lane['heading']-138) < .01 and abs(lane['pitchDown']+10.5) < .01
        assert abs(lane['verticalFov'] - usual_lens()) < .01
        shot('nadezhda-rear')
        key('Escape')
        expect(False)
        click("[data-mode=aerial]")
        click(place('sunshop'))
        assert p.locator('.detail h2').inner_text()=='Solnishko'
        setting('language')
        assert p.locator('.detail h2').inner_text()=='Солнышко'
        setting('language')
        solnishko()
        pet_cat()
        sit_down()
        grocery()
        inventory()
        click('[data-mode=aerial]')
        click(place('sunshop'))
        click("#lookout")
        assert state()['mode']=='aerial' and abs(state()['heading']-307.4)<.05
        shot("window")
        eastern_places()
        p.evaluate("location.hash='view=volkovskoye'")
        p.wait_for_selector('#walkHere')
        assert p.locator('.detail h2').inner_text() == 'Lake Maloye Volkovskoye'
        shot("volkovskoye")
        setting('language')
        assert p.locator('.detail h2').inner_text() == 'Малое Волковское'
        setting('language')
        click('#walkHere')
        expect(True)
        assert state()['mode']=='walk' and abs(state()['x']-1585)<.02 and abs(state()['z']+531)<.02
        assert abs(state()['heading']-321)<.02 and abs(state()['verticalFov']-usual_lens())<.02
        shot("volkovskoye-walk")
        key('Escape')
        expect(False)
        p.goto(url.split('#')[0].split('?')[0]+"?season=winter&sky=overcast#view=sunshop")
        p.wait_for_selector("#loading", state="detached", timeout=load_timeout)
        assert state()['season']=='Winter' and state()['overcast']
        assert state()['mode']=='aerial' and abs(state()['heading']-307.4)<.05
        assert p.locator('html').get_attribute('lang') == 'en'
        setting('language')
        assert p.locator('#season span').inner_text() == 'Зима' and state()['overcast']
        shot("winter-window")
        p.evaluate("location.hash='walk=61.1222122,29.8823901,310.8,5.4,57.2'")
        p.wait_for_function('JSON.parse(render_game_to_text()).mode==="walk"')
        assert state()['season']=='Winter' and abs(state()['verticalFov']-57.2)<.05
        shot('winter-shop')
        p.evaluate("location.hash='walk=61.122403,29.882394,201.4,5.8'")
        p.wait_for_function("Math.abs(JSON.parse(render_game_to_text()).heading-201.4)<.01")
        shot('solnishko-drive')
        # Hold the physical W key with the Russian keyboard layout.
        p.evaluate("""()=>{
            const event=type=>window.dispatchEvent(new KeyboardEvent(type,{code:'KeyW',key:'ц'}))
            event('keydown');advanceTime(3300);event('keyup')
        }""")
        assert state()['z'] > 74.5, state()
        back_and_refresh()
        point_at()
        map_places()
        p.close()
        p = open_view(mobile=True)
        shot("mobile")
        assert p.locator('#collapse').get_attribute('aria-expanded') == 'false'
        assert not p.locator('#strip').count()
        assert p.locator('#startWalk').is_visible() and p.locator('#route').inner_text() == 'Маршрут'
        setting('language', True)
        assert p.locator('[data-mode=walk]').inner_text()=='Walk'
        p.locator('#collapse').tap()
        assert p.locator('#collapse').get_attribute('aria-expanded') == 'true'
        setting('language', True)
        assert p.locator('[data-mode=walk]').inner_text()=='Прогулка'
        p.locator(place('sunshop')).tap()
        shot('mobile-sunshop')
        solnishko(True)
        pet_cat(True)
        sit_down(True)
        grocery(True)
        inventory(True)
        p.locator('[data-mode=aerial]').tap()
        p.locator(place('sunshop')).tap()
        assert p.locator('#lookout').is_visible()
        p.locator('#lookout').tap()
        assert 320 < state()['heading'] < 322 and p.locator('.pin:visible').count()==0
        shot('mobile-window')
        eastern_places(True)
        p.evaluate("location.hash='view=pyaterochka'")
        p.wait_for_selector('#walkHere')
        p.locator('#walkHere').tap()
        shopping(True)
        p.locator('[data-mode=aerial]').tap()
        p.evaluate("location.hash='view=volkovskoye'")
        p.wait_for_selector('#walkHere')
        assert p.locator('.detail h2').inner_text() == 'Малое Волковское'
        shot('mobile-volkovskoye')
        p.locator('#walkHere').tap()
        assert p.locator('#joystick').is_visible() and abs(state()['x']-1585)<.02
        shot('mobile-volkovskoye-walk')
        p.locator('[data-mode=aerial]').tap()
        p.keyboard.press('Home')
        p.locator("[data-mode=map]").tap()
        p.locator("#pick").tap()
        p.touchscreen.tap(298, 421)
        shot("mobile-map")
        p.locator("#confirmWalk").tap()
        expect(False)
        assert p.locator("#joystick").is_visible()
        p.locator("#jump").tap()
        step(120)
        assert state()["jump"] > 0
        shot("mobile-walk")
        swimming(True)
        back_and_refresh(True)
        p.locator('[data-mode=walk]').tap()
        point_at(True)
        map_places(True)
        run_and_search()
        p.close()
        p = open_view(fallback=True)
        assert state()["mode"] == "map" and not p.locator("#pick").count()
        # A map-only visit has no walker to supply a reload position.
        scale = state()['scale']
        p.mouse.move(435, 320)
        p.mouse.wheel(0, -250)
        p.wait_for_function("scale => JSON.parse(render_game_to_text()).scale > scale", arg=scale)
        before = state()
        assert p.evaluate("window.portraitJobs") == 0, "A map-only start rendered a hidden 3D portrait"
        p.reload()
        loaded(p, timeout=load_timeout, resume=('Продолжить игру', 'Просто гулять', 'В одиночку'))
        after = state()
        assert after['mode'] == 'map' and all(abs(after[k] - before[k]) < .01 for k in ('x', 'z', 'scale'))
        # The map starts with the place strip folded.
        assert not p.locator("#strip").count()
        click("#collapse")
        click(place('lake'))
        assert p.locator("#dialog").is_visible()
        p.close()

        # On a phone the quarry pin sits above the gallery. A second click
        # from the same tap used to land on its backdrop and close it.
        p = open_view(mobile=True, fallback=True)
        p.locator('#pin-quarry').tap()
        assert p.locator('#dialog.gallery').is_visible()
        p.locator('#dismiss').tap()
        assert not p.locator('#dialog').is_visible()

    try:
        check()
    finally:
        print("errors", errors[:10], flush=True)
        browser.close()
    assert not errors
    print("Smoke checks passed" if args.smoke else "Checks passed")
