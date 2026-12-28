"""Ring the other telephone via the yard. Pass --friends to dial for a companion."""
import json
import subprocess
import sys

from story_crew import saved, story_crew
from test_crew_samovar import aim
from test_feeder import meter
from test_strand import go, sync_playwright, take, until


def desk():
    return json.loads(subprocess.check_output(['node', '--input-type=module', '-e', """
        import { directAt, phoneAt, powerHouse, level } from './src/powerHousePlan.js'
        function stand(u, v) {
            const [x, z] = powerHouse.point(u, v)
            return { x, z, y: level + 1.77 }
        }
        console.log(JSON.stringify({ black: phoneAt, ivory: directAt,
          caller: stand(3.23, 1.96), listener: stand(4.32, 1.82) }))
    """], text=True))


def power(p):
    go(p, 435, -108.5, 435.5, -110, 20)
    take(p, 'rocket')
    until(p, "s.phone.held==='nitka'")
    go(p, 438, -99, 437, -100.6, 6)
    until(p, "s.strand.target==='wire'")
    p.keyboard.press('e')
    until(p, 's.strand.power && s.feeder.ready')
    meter(p)
    take(p, 'connect return line')
    until(p, 's.feeder.engaged')
    p.wait_for_selector('.relayPanel[data-live] .lineDrawing')
    if p.viewport_size and p.viewport_size['height'] >= 520 and p.viewport_size['width'] >= 530:
        assert p.locator('dialog.relay').evaluate('d => d.scrollHeight <= d.clientHeight + 1')
    assert 'line-tag' in saved(p)['learned']
    assert 'direct-line' not in saved(p)['learned']
    p.click('#dismiss')
    p.locator('#questList').filter(has_text='Try the paired phones').wait_for(state='attached')


def answer(p):
    p.locator('#questList').filter(has_text='Answer the ringing phone').wait_for(state='attached')
    take(p, 'answer the ivory phone')
    p.locator('#shopDoor:visible').filter(has_text='Put the ivory handset back').wait_for()
    assert 'direct-line' in saved(p)['learned']
    take(p, 'put the ivory handset back')


def exercise(pages):
    host = pages[0]
    at = desk()
    power(host)
    if len(pages) > 1:
        listener = pages[1]
        until(listener, 's.feeder.engaged')
        assert 'line-tag' not in saved(listener).get('learned', [])
        aim(listener, at['listener'], at['ivory'])
    aim(host, at['caller'], at['black'])
    take(host, 'lift the handset')
    take(host, 'dial a number')
    if len(pages) > 1:
        answer(listener)
        assert 'direct-line' not in saved(host).get('learned', [])
        take(host, 'hang up')
    aim(host, at['caller'], at['ivory'])
    answer(host)
    print('The dial and the light were shared. Only answering revealed the mark.', flush=True)


if __name__ == '__main__':
    bag = dict(pack=True, neural=True, issued=True)
    with sync_playwright() as pw:
        with story_crew(pw, bag, bag if '--friends' in sys.argv else None) as crew:
            exercise(crew)
