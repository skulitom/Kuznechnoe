"""Start a Tuesday with a separate story pocket for each browser."""
from contextlib import contextmanager
import json

from test_bin_route import get_up
from test_crew_wake import morning
from test_strand import browser, errors, state, until, visit


def seed_story(context, pocket):
    context.add_init_script("""if (self === top && /^https?:$/.test(location.protocol)) {
        const crew = new URLSearchParams(location.search).get('crew') || location.hash.split('~')[1]
        const prefix = 'kuznechnoe.tuesday.v2.' + (crew ? 'crew.' + crew + '.' : '')
        localStorage[prefix + 'pocket.v1'] ??= JSON.stringify(%s)
    }""" % json.dumps(pocket))


def saved(p):
    return p.evaluate("""() => {
        const key = Object.keys(localStorage).find(k => k.startsWith('kuznechnoe.tuesday.v2.') &&
            k.endsWith('.pocket.v1') && k.includes('.crew.') === !!JSON.parse(render_game_to_text()).together?.players?.length)
        return JSON.parse(localStorage[key])
    }""")


@contextmanager
def story_crew(pw, host_bag=None, guest_bag=None):
    b, town = browser(pw)
    pages = []
    try:
        if guest_bag is None:
            if host_bag is not None:
                seed_story(town, host_bag)
            p = visit(town, '?game=tuesday&lang=en')
            pages.append(p)
            get_up(p)
        else:
            host = visit(town, menu=True)
            seed_story(town, host_bag)
            with host.expect_navigation(timeout=120000):
                host.click('#menuTogether')
            host.wait_for_selector('#loading', state='detached', timeout=120000)
            host.wait_for_selector('#inviteLink')
            code = host.input_value('#inviteLink').split('#')[1]
            host.click('#readyWalk')
            second = b.new_context()
            seed_story(second, guest_bag)
            guest = visit(second, '?game=tuesday&lang=en#' + code)
            pages.extend([host, guest])
            guest.click('#joinWalk')
            until(guest, 't.waiting===2 && (t.ready & 1)')
            guest.click('#readyWalk')
            morning(pages, 1)
        yield pages
        assert not errors, errors
    except Exception:
        for p in pages:
            s = state(p)
            print(s['x'], s['z'], s.get('pitchDown'), s['phone'].get('held'),
                  p.locator('#shopDoor').text_content(), errors, flush=True)
        raise
    finally:
        b.close()
