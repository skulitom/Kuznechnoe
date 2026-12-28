"""Take out a second paper, bag or phone before Chrome finishes closing the first."""
from story_crew import story_crew
from test_strand import go, state, sync_playwright, until


def exchange(p, start, end, *, instant=False, pending=False):
    if not instant:
        p.keyboard.press(start)
        p.wait_for_selector('#dialog[open]')
        until(p, '!s.mouseLocked')
    # Two ordinary key taps within the same frame. The slower variant opens
    # the next panel in the close event, while capture is still in flight.
    p.evaluate("""([start, end, instant, pending]) => new Promise(resolve => {
        function tap(key) {
            for (const type of ['keydown', 'keyup']) {
                document.body.dispatchEvent(new KeyboardEvent(type, {
                    key, code: 'Key' + key.toUpperCase(), bubbles: true, cancelable: true
                }))
            }
        }
        if (instant) tap(start)
        document.querySelector('#dialog').addEventListener('close', () => {
            if (pending) tap(end)
            requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        }, {once:true})
        tap(start)
        if (!pending) tap(end)
    })""", [start, end, instant, pending])
    panel = {'r': '[data-inspection]', 'i': '.inventoryBag', 'z': '.screen'}[end]
    p.wait_for_selector('#dialog[open] ' + panel)
    until(p, '!s.mouseLocked')
    p.click('[data-close-inspection]' if end == 'r' else '#dismiss')
    until(p, 's.mouseLocked && !s.phone.page')
    assert state(p)['phone']['held'] == 'workOrder'


def exercise(p):
    go(p, 583, -1324.5, 583, -1326, 21)
    key = '1234567890'[state(p)['phone']['shortcuts'].index('papers')]
    p.keyboard.press(key)
    until(p, "s.phone.held==='workOrder'")
    # First click on a paper with no previous mouse-look is just an inspection.
    assert not state(p)['mouseLocked']
    p.mouse.click(355, 225)
    p.wait_for_selector('[data-inspection]')
    p.click('[data-close-inspection]')
    p.wait_for_selector('[data-inspection]', state='detached')
    assert not state(p)['mouseLocked']
    p.keyboard.press(key)
    until(p, '!s.phone.held')
    p.mouse.click(355, 225)
    until(p, 's.mouseLocked')
    p.keyboard.press(key)
    until(p, "s.phone.held==='workOrder'")
    for start, end in ['rr', 'ri', 'rz', 'ir', 'zr']:
        exchange(p, start, end)
    exchange(p, 'r', 'r', instant=True)
    exchange(p, 'r', 'r', pending=True)
    print('The paper, inventory and phone returned the original mouse state.')


if __name__ == '__main__':
    with sync_playwright() as pw, story_crew(pw, {'papers': ['workOrder']}) as pages:
        exercise(pages[0])
