"""Browser-free checks for the hitch benchmark. Run python tools/test_profile_hitches.py."""
import argparse
import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import MagicMock, patch

import profile_hitches as profile


def walk(link):
    lat, lon, heading, *_ = map(float, link.split(','))
    return {'mode': 'walk', 'x': (lon - 29.86) * 53890, 'z': (61.123 - lat) * 111430,
            'heading': heading, 'timeOfDay': 'daytime'}


def sample(end, gap=16):
    return {'gaps': [gap] * 60, 'end': end, 'inputAfterReadyMs': 3000}


class TestHitches(unittest.TestCase):
    def test_desktop_viewport_only_affects_the_desktop_pass(self):
        size = profile.desktop_size('1920x911')
        self.assertEqual(size, (1920, 911))
        for value in ('0x720', '1280x0', '-1x100', '42', '900x', '12.5x7', '1280x720x2'):
            with self.assertRaises(argparse.ArgumentTypeError):
                profile.desktop_size(value)
        start = walk(profile.starts['night'])
        data = dict(start=start, results={'night': sample(dict(start, timeOfDay='night'))}, renderer='test')
        args = SimpleNamespace(runs=1, case=['night'], device=None, timeout=60, desktop_size=size, mobile_cpu=4,
                               require_gpu=False, diagnostics=False, build='test')
        with patch.object(profile, 'visit', return_value=data) as visit, contextlib.redirect_stderr(io.StringIO()):
            report = profile.measure(SimpleNamespace(version='test'), '', args)
        self.assertEqual([call.args[-1] for call in visit.call_args_list], [size, profile.screens['mobile']])
        self.assertEqual(report['samples']['desktop/night']['settings']['viewport'], [1920, 911])
        self.assertEqual(report['samples']['mobile/night']['settings']['viewport'], [390, 844])
        self.assertEqual(profile.screens['desktop'], (1280, 720))

    def check_first_step(self, case, data, phase):
        opening = data['results'][phase]
        start = data['start']
        frames = [{'calls': 1, 'pose': start}, {'calls': 0}, {'calls': 1, 'pose': opening['end']}]
        timings = dict(frames=frames + [{'calls': 0}] * (len(opening['gaps']) - 3), submitMs=8, redrawMs=20,
                       stepSubmitMs=35, firstStepMs=1012)
        with patch.dict(opening, timings):
            profile.validate(case, data)
            for invalid in [dict(stepSubmitMs=8), dict(firstStepMs=34), dict(firstStepMs=float('nan'))]:
                with patch.dict(opening, invalid), self.assertRaisesRegex(ValueError, 'first step'):
                    profile.validate(case, data)
            with patch.dict(frames[2], pose=dict(start, x=start['x'] + .01)), self.assertRaisesRegex(ValueError, 'first step'):
                profile.validate(case, data)

    def test_road_turn_requires_a_walk_to_the_poster_and_a_reversal_in_place_twice(self):
        start = dict(walk(profile.starts['road-turn']), season='Summer', timeOfDay='night', weather='overcast')
        poster = dict(walk(profile.porch), season='Summer', timeOfDay='night', weather='overcast')
        back = dict(start, heading=start['heading'] - 180)
        rows = {f'{trip}-{leg}': dict(sample(point.copy()), gaps=[16] * count) for trip in ('first', 'repeat')
                for leg, point, count in [('poster', poster, 180), ('road', back, 170), ('turn', start, 12)]}
        data = {'start': start, 'results': rows}
        profile.validate('road-turn', data)
        self.check_first_step('road-turn', data, 'first-poster')
        for leg, invalid in [('first-poster', dict(x=start['x'])), ('repeat-road', start),
                             ('first-turn', back), ('repeat-turn', dict(z=back['z'] + 1))]:
            with patch.dict(rows[leg]['end'], invalid), self.assertRaises(ValueError):
                profile.validate('road-turn', data)
        with patch.dict(rows['first-road'], gaps=[16] * 20), self.assertRaises(ValueError):
            profile.validate('road-turn', data)
        rows.pop('repeat-turn')
        with self.assertRaises(ValueError):
            profile.validate('road-turn', data)

    def stair_trip(self):
        start = dict(walk(profile.porch), season='Summer', timeOfDay='night', weather='overcast',
                     step=0, door=0, front=0, room=None)
        landing = dict(start, front=1, step=24, x=1215.52, z=90.2)
        hall = dict(landing, door=1, x=1213.58, z=95.11, room='hall')
        yard = dict(start, front=1, door=1, x=1204.91, z=86.36)
        rows = {f'{trip}-{leg}': sample(point.copy()) for trip in ('first', 'repeat')
                for leg, point in [('up', landing), ('in', hall), ('out', yard)]}
        return {'start': start, 'results': rows}

    def test_stairs_requires_both_climbs_a_flat_visit_and_a_return_to_the_yard(self):
        data = self.stair_trip()
        rows = data['results']
        profile.validate('stairs', data)
        self.check_first_step('stairs', data, 'first-up')
        for leg, invalid in [('first-up', dict(step=8)), ('repeat-up', dict(front=0)),
                             ('first-in', dict(room=None)), ('repeat-in', dict(x=1215.2)),
                             ('first-out', dict(step=24)), ('repeat-out', dict(x=1209))]:
            with patch.dict(rows[leg]['end'], invalid), self.assertRaises(ValueError):
                profile.validate('stairs', data)
        del rows['repeat-up']
        with self.assertRaises(ValueError):
            profile.validate('stairs', data)

    def test_resume_requires_two_walks_after_settings_in_the_same_weather(self):
        start = dict(walk(profile.starts['resume']), season='Summer', timeOfDay='night', weather='overcast', fov=56, pitch=4)
        turn = dict(start, x=start['x'] - 6.45, z=start['z'] + 4.03, fov=73)
        rows = {name: sample((start if 'return' in name else turn).copy())
                for name in ('first', 'first-return', 'repeat', 'repeat-return')}
        data = {'start': start, 'results': rows}
        for case in ('resume', 'pause-resume', 'resize-resume'):
            with self.subTest(case=case):
                self.assertEqual(profile.starts[case], profile.street)
                if case == 'resize-resume':
                    rows['first']['resize'] = dict(before=800, reduced=600, restored=800, reduceMs=5, restoreMs=10)
                profile.validate(case, data)
                self.check_first_step(case, data, 'first')
                for phase, invalid in [('first', start), ('repeat', dict(heading=0)), ('first-return', turn),
                                       ('repeat-return', dict(weather='clear')), ('repeat', dict(pitch=18))]:
                    with patch.dict(rows[phase]['end'], invalid), self.assertRaises(ValueError):
                        profile.validate(case, data)
                with patch.dict(start, fov=73), self.assertRaises(ValueError):
                    profile.validate(case, data)

    def test_resolution_checks_both_changes_including_the_one_before_resume(self):
        start = dict(walk(profile.street), season='Summer', timeOfDay='night', weather='overcast', fov=56, pitch=4)
        turn = dict(start, x=start['x'] - 6.45, z=start['z'] + 4.03, fov=73)
        rows = {name: sample(start if 'return' in name else turn)
                for name in ('first', 'first-return', 'repeat', 'repeat-return')}
        data = dict(start=start, results=rows, renderer='Card')
        with self.assertRaisesRegex(ValueError, 'resolution'):
            profile.validate('resize-resume', data)
        change = rows['first']['resize'] = dict(before=806, reduced=792, restored=806, reduceMs=1089, restoreMs=4)
        for invalid in (dict(reduced=0), dict(before=792), dict(restored=792), dict(reduceMs=-1),
                        dict(restoreMs=float('nan')), dict(reduceMs=float('inf'))):
            with patch.dict(change, invalid), self.assertRaisesRegex(ValueError, 'resolution'):
                profile.validate('resize-resume', data)
        args = SimpleNamespace(runs=1, device=['desktop'], desktop_size=(1920, 911), case=['resize-resume'],
                               timeout=120, diagnostics=False, require_gpu=False, build='dist')
        with patch.object(profile, 'visit', return_value=data), contextlib.redirect_stderr(io.StringIO()):
            report = profile.measure(SimpleNamespace(version='test'), '', args)
        name = 'desktop/resize-resume/first'
        metrics = report['samples'][name]['median']
        self.assertEqual((metrics['reduceMs'], metrics['restoreMs']), (1089, 4))
        self.assertEqual(profile.gap_failures(report, 1000), [dict(sample=name, run=1, reduceMs=1089)])
        self.assertIn(dict(sample=name, run=1, restoreMs=4), profile.gap_failures(report, 4))
        old = json.loads(json.dumps(report))
        for key in ('reduceMs', 'restoreMs'):
            self.assertIn(name + '/' + key, profile.compare(report, old, None, 20))
            del old['samples'][name]['median'][key]
            self.assertNotIn(name + '/' + key, profile.compare(report, old, None, 20))

    def test_repeat_the_settings_walk_in_other_conditions(self):
        start = dict(walk(profile.street), season='Winter', weather='snow', timeOfDay='evening', fov=56, pitch=4)
        turn = dict(start, x=start['x'] - 6.45, z=start['z'] + 4.03, fov=73)
        rows = {name: sample((start if 'return' in name else turn).copy())
                for name in ('first', 'first-return', 'repeat', 'repeat-return')}
        options = ['profile_hitches', '--device', 'desktop', '--case', 'resume', '--case', 'pause-resume']
        with patch.object(profile, 'sync_playwright') as runner, contextlib.redirect_stderr(io.StringIO()):
            browser = runner.return_value.__enter__.return_value.chromium.launch.return_value.__enter__.return_value
            browser.version = 'test'
            page = browser.new_page.return_value
            page.evaluate.side_effect = lambda js, *_: [640, 360] if 'elementFromPoint' in js else 'Card'
            page.wait_for_function.return_value.json_value.return_value = dict(start=start, results=rows)

            def run(*args):
                output = io.StringIO()
                with patch('sys.argv', options + list(args)), contextlib.redirect_stdout(output):
                    code = profile.main()
                return code, json.loads(output.getvalue()) if not code else None

            winter = ['--conditions', 'winter', 'snow', 'evening']
            code, report = run(*winter)
            self.assertEqual(code, 0)
            self.assertEqual(len(report['samples']), 8)
            for call in page.goto.call_args_list:
                self.assertIn('?season=winter&sky=snow&time=evening&lang=en#walk=', call.args[0])
            with patch.dict(rows['repeat-return']['end'], weather='clear'):
                self.assertEqual(run(*winter)[0], 2)
            for point in [start, *(row['end'] for row in rows.values())]:
                point.update(season='Summer', weather='overcast', timeOfDay='night')
            self.assertEqual(run(*winter)[0], 2)
            code, default = run()
            self.assertEqual(code, 0)
            self.assertEqual(run('--conditions', 'summer', 'overcast', 'night'), (0, default))
            with self.assertRaisesRegex(ValueError, 'conditions'):
                profile.compare(report, default, None, 20)

    def test_conditions_need_compatible_walks_and_known_values(self):
        with patch.object(profile, 'sync_playwright') as runner, contextlib.redirect_stderr(io.StringIO()):
            base = ['profile_hitches', '--conditions', 'winter', 'snow', 'night']
            for args in ([], ['--case', 'resume', '--case', 'tuesday-actions'], ['--case', 'storm-shop']):
                with patch('sys.argv', base + args), self.assertRaises(SystemExit):
                    profile.main()
            for index, value in [(2, 'may'), (3, 'hail'), (4, 'noon')]:
                args = base + ['--case', 'stairs']
                args[index] = value
                with patch('sys.argv', args), self.assertRaises(SystemExit):
                    profile.main()
            runner.assert_not_called()

    def panels(self, start):
        rows = {}
        for name in ('first', 'repeat', 'phone'):
            phone = name == 'phone'
            rows[name] = sample(dict(start, page='home' if phone else 'inventory', packed=0 if phone else 8))
            rows[name + '-close'] = sample(start.copy())
        return rows

    def test_inventory_after_the_stairs_needs_the_whole_walk_then_real_keys_in_the_yard(self):
        data = self.stair_trip()
        rows = data['results']
        yard = rows['repeat-out']['end']
        yard['page'] = None
        panels = self.panels(yard)
        for name, row in panels.items():
            row.update(shortcut='z' if name.startswith('phone') else 'i', frames=[])
        rows.update(panels)
        profile.validate('stairs-inventory', data)
        self.check_first_step('stairs-inventory', data, 'first-up')
        with self.assertRaises(ValueError):
            profile.validate('stairs-inventory', dict(data, results=dict(reversed(rows.items()))))
        for key in ('repeat-in', 'repeat-out', 'phone-close'):
            with self.assertRaises(ValueError):
                profile.validate('stairs-inventory', dict(data, results={k: v for k, v in rows.items() if k != key}))
        for point, invalid in [(rows['first'], dict(shortcut='z')), (rows['first']['end'], dict(x=1209)),
                               (rows['repeat-up']['end'], dict(step=0)), (rows['first-up'], dict(frames=[]))]:
            with patch.dict(point, invalid), self.assertRaises(ValueError):
                profile.validate('stairs-inventory', data)

    def test_inventory_needs_real_items_both_visits_and_the_phone(self):
        start = dict(walk(profile.street), timeOfDay='night', season='Summer', weather='overcast',
                     page=None, packed=0)
        rows = self.panels(start)
        data = {'start': start, 'results': rows}
        profile.validate('inventory', data)
        with self.assertRaises(ValueError):
            profile.validate('inventory-keys', data)
        for name, row in rows.items():
            row['shortcut'] = 'z' if name.startswith('phone') else 'i'
        profile.validate('inventory-keys', data)  # Fast keys can have no Event Timing entry.
        for invalid in [dict(shortcut='z'), dict(keyEventMs=-1), dict(keyEventMs=float('inf'))]:
            with patch.dict(rows['first'], invalid), self.assertRaises(ValueError):
                profile.validate('inventory-keys', data)
        for point, invalid in [(start, dict(page='home')), (rows['first']['end'], dict(packed=0)),
                               (rows['repeat']['end'], dict(page=None)), (rows['phone']['end'], dict(page='inventory')),
                               (rows['phone-close']['end'], dict(page='home')), (rows['repeat-close']['end'], dict(x=0))]:
            with patch.dict(point, invalid), self.assertRaises(ValueError):
                profile.validate('inventory', data)
        del rows['repeat']
        with self.assertRaises(ValueError):
            profile.validate('inventory', data)

    def test_summer_actions_start_with_a_new_tuesday_outfit_and_two_full_packs(self):
        old = profile.snack_bag('tuesday-actions')
        self.assertEqual(old, profile.snack_bag('actions'))
        self.assertEqual(set(old), {'slots', 'food'})
        self.assertEqual(profile.snack_bag('tuesday-summer-actions'), {
            'homeKit': 'summer', 'outfit': {'top': 'summerTee'}, 'bareHands': True, 'hat': None, 'shoes': 'trainers',
            'food': {'stakan': 4, 'lakomka': 4}, 'slots': {'stakan': '1', 'lakomka': '2'},
        })

    def test_saved_tuesday_actions_start_with_the_summer_outfit_on_an_overcast_night(self):
        case = 'tuesday-night-actions'
        self.assertEqual(profile.walk_conditions(case, None), profile.summer_night)
        self.assertEqual(profile.snack_bag(case), profile.snack_bag('tuesday-summer-actions'))
        browser = MagicMock()
        page = browser.new_page.return_value
        page.wait_for_function.return_value.json_value.return_value = {}
        profile.visit(browser, 'https://example.test/', case, 'desktop', 1, 60, diagnostics=True)
        self.assertIn('?game=tuesday&', page.goto.call_args.args[0])
        scripts = '\n'.join(c.args[0] for c in page.add_init_script.call_args_list)
        self.assertIn('kuznechnoe.tuesday.v2.watch.v1', scripts)
        self.assertIn('1 2250', scripts)
        self.assertIn('kuznechnoe.tuesday.v2.weather', scripts)
        self.assertIn('overcast', scripts)

    def test_puffer_actions_use_a_patterned_sleeve_in_the_snow(self):
        bag = profile.snack_bag('puffer-actions')
        self.assertEqual(bag, dict(profile.snack_bag('actions'), wardrobe=['puffer'], outfit={'top': 'puffer'}))
        self.assertEqual(profile.walk_conditions('puffer-actions', None), ('winter', 'snow', 'night'))
        self.assertEqual(profile.walk_conditions('puffer-actions', profile.summer_night), profile.summer_night)

    def test_poster_and_two_unopened_packs_in_each_mode(self):
        for name, hour, sky in [('actions', 'night', 'overcast'), ('tuesday-actions', 'morning', 'clear'),
                                ('tuesday-summer-actions', 'morning', 'clear'), ('puffer-actions', 'night', 'snow'),
                                ('tuesday-night-actions', 'night', 'overcast')]:
            start = dict(walk(profile.porch), timeOfDay=hour, season='Summer', weather=sky, held=None, heard=False)
            if name in ('tuesday-summer-actions', 'tuesday-night-actions'):
                start.update(bareHands=True, top='summerTee')
            if name == 'tuesday-night-actions':
                start.update(storyDay=1)
            if name == 'puffer-actions':
                start.update(season='Winter', bareHands=False, top='puffer')
            empty = dict(start, heard=True, tearing=None, eating=False, left=0)
            rows = {'poster': dict(sample(empty.copy()), pose={'tearing': 'Tishka'})}
            for food in ('stakan', 'lakomka'):
                for phase, left in [('hold', 4), ('open', 3), ('bite', 2), ('stow', 0)]:
                    end = dict(empty, held=food if left else None, left=left)
                    rows[phase + '-' + food] = dict(sample(end), pose=dict(end, eating=phase in ('open', 'bite')))
            data = {'start': start, 'results': rows}
            profile.validate(name, data)
            if name == 'tuesday-night-actions':
                for key, value in [('storyDay', None), ('storyDay', 2), ('weather', 'clear'), ('timeOfDay', 'morning')]:
                    with patch.dict(rows['open-stakan']['end'], {key: value}), self.assertRaises(ValueError):
                        profile.validate(name, data)
            if name == 'puffer-actions':
                for key, value in [('bareHands', True), ('top', None), ('season', 'Summer')]:
                    with patch.dict(rows['hold-lakomka']['end'], {key: value}), self.assertRaises(ValueError):
                        profile.validate(name, data)
            if name in ('tuesday-summer-actions', 'tuesday-night-actions'):
                for key, value in [('bareHands', False), ('top', 'puffer')]:
                    with patch.dict(rows['hold-lakomka']['end'], {key: value}), self.assertRaises(ValueError):
                        profile.validate(name, data)
            for point, invalid in [(start, dict(heard=True)), (start, dict(timeOfDay='daytime')),
                                   (rows['poster']['pose'], dict(tearing=None)), (rows['poster']['end'], dict(heard=False)),
                                   (rows['hold-stakan']['end'], dict(left=3)), (rows['open-stakan']['pose'], dict(eating=False)),
                                   (rows['bite-lakomka']['end'], dict(left=3)), (rows['stow-lakomka']['end'], dict(held='lakomka'))]:
                with patch.dict(point, invalid), self.assertRaises(ValueError):
                    profile.validate(name, data)
            for action, row in rows.items():
                kind = 'pointerdown' if action.startswith(('open-', 'bite-')) else 'keydown'
                row.update(gaps=[20] * 10, submitMs=35, redrawMs=90, frames=[
                    dict(calls=1), dict(calls=1, pose={'afterPress': True})] + [dict(calls=0)] * 8,
                    browserEvent=dict(type=kind, leadMs=14, submitMs=21, responseMs=76))
                if action.startswith('hold-'):
                    row['frames'][2] = dict(calls=2, pose={'afterPress': True, 'hand': True})
                    row['browserEvent'].update(handSubmitMs=36, handDrawMs=85)
            profile.validate(name, data, browser_input=True)
            for invalid in (dict(handSubmitMs=22), dict(handDrawMs=34), dict(handDrawMs=float('inf'))):
                with patch.dict(rows['hold-stakan']['browserEvent'], invalid), self.assertRaises(ValueError):
                    profile.validate(name, data, browser_input=True)
            with patch.dict(rows['hold-lakomka']['frames'][2]['pose'], {'afterPress': False}), self.assertRaises(ValueError):
                profile.validate(name, data, browser_input=True)
            for invalid in (dict(type='keydown'), dict(responseMs=65), dict(longestMs=-1), dict(leadMs=40)):
                with patch.dict(rows['open-lakomka']['browserEvent'], invalid), self.assertRaises(ValueError):
                    profile.validate(name, data, browser_input=True)
            del rows['open-lakomka']
            with self.assertRaises(ValueError):
                profile.validate(name, data)

    def test_swim_needs_shallows_dive_and_dry_land(self):
        start = dict(walk(profile.starts['swim']), wading=False, swimming=False, diving=False, eye=1.77)
        deep = dict(start, swimming=True, z=start['z'] + 12, eye=.34)
        shallows = dict(start, z=start['z'] + 6, wading=True)
        dive = dict(deep, diving=True, eye=.10)
        rows = dict(enter=dict(sample(deep), shallows=shallows), dive=sample(dive),
                    surface=sample(deep), ashore=sample(start.copy()))
        data = {'start': start, 'results': rows}
        profile.validate('swim', data)
        for point, invalid in [(shallows, {'wading': False}), (dive, {'eye': .34}),
                               (deep, {'diving': True}), (rows['ashore']['end'], {'wading': True})]:
            with patch.dict(point, invalid), self.assertRaises(ValueError):
                profile.validate('swim', data)

    def test_bottles_require_each_impact_and_the_picture_after_it(self):
        start = dict(walk(profile.starts['bottles']), season='Summer', weather='overcast', timeOfDay='night',
                     pitch=66, hand=None, charging=False, force=0, thrown=0, broken=[])
        rows = {}
        data = dict(start=start, results=rows)
        current = start
        for kind, item in (('full', 'pepsi'), ('empty', 'rest-pepsi')):
            for part in ('hold', 'aim', 'break'):
                current = dict(current, hand=item, charging=part == 'aim', force=int(part == 'aim'))
                if part == 'break':
                    current.update(hand=None, thrown=current['thrown'] + 1, broken=[*current['broken'], item])
                row = rows[f'{part}-{kind}'] = sample(current)
                row['frames'] = [{'calls': 1} for _ in row['gaps']]
                if part == 'break':
                    row['frames'][8]['pose'] = {'broken': item}
                row.update(submitMs=130 if part == 'break' else 10, redrawMs=192)
        profile.validate('bottles', data)
        row = rows['break-empty']
        for change in [dict(submitMs=10), dict(end=dict(row['end'], broken=['pepsi'])),
                       dict(frames=[{'calls': 1} for _ in row['gaps']])]:
            with patch.dict(row, change), self.assertRaises(ValueError):
                profile.validate('bottles', data)
        with patch.dict(rows['aim-full']['end'], force=.1), self.assertRaises(ValueError):
            profile.validate('bottles', data)
        del rows['break-empty']
        with self.assertRaises(ValueError):
            profile.validate('bottles', data)

    def test_bridge_times_the_first_draw_after_closing_the_map(self):
        start = walk(profile.starts['bridge'])
        rows = {}
        for name in ('first', 'repeat'):
            # One old picture, a 3 s map view and two walking pictures.
            rows[name] = dict(sample(start.copy(), 100), opened={'mode': 'map'}, closeAfterMs=3005,
                              frames=[{'calls': int(i in (0, 31, 32))} for i in range(60)],
                              submitMs=120, redrawMs=1100)
        data = {'start': start, 'results': rows}
        profile.validate('bridge', data)
        for change in (dict(closeAfterMs=-1), dict(closeAfterMs=6100), dict(submitMs=50),
                       dict(submitMs=260), dict(redrawMs=100), dict(redrawMs=float('nan')),
                       dict(frames=[{'calls': int(i == 0)} for i in range(60)])):
            with patch.dict(rows['repeat'], change), self.assertRaises(ValueError):
                profile.validate('bridge', data)

    def test_new_actions_must_repeat_and_restore_the_walk(self):
        for case in ('quarry', 'bridge', 'stadium', 'church'):
            start = walk(profile.starts[case])
            if case == 'quarry':
                start.update(lens=False, fov=72)
                rows = {name: sample(dict(start, lens=True, fov=24) if 'zoom' in name else start.copy())
                        for name in ('zoom', 'wide', 'zoom-again', 'wide-again')}
                missed = rows['zoom-again']['end'], {'fov': 72}
            elif case == 'bridge':
                rows = {name: dict(sample(start.copy()), opened={'mode': 'map'}) for name in ('first', 'repeat')}
                missed = rows['repeat']['opened'], {'mode': 'walk'}
            else:
                start.update(waving=False, wrist=False)
                rows = {name: dict(sample(start.copy()), pose={'wrist': 'watch' in name, 'waving': 'wave' in name})
                        for name in ('watch', 'wave', 'watch-again', 'wave-again')}
                missed = rows['wave-again']['pose'], {'waving': False}
            data = {'start': start, 'results': rows}
            profile.validate(case, data)
            with patch.dict(*missed), self.assertRaises(ValueError):
                profile.validate(case, data)
            with patch.dict(next(iter(rows.values()))['end'], x=0), self.assertRaises(ValueError):
                profile.validate(case, data)
            rows.popitem()
            with self.assertRaises(ValueError):
                profile.validate(case, data)

    def test_diagnostic_limit_includes_the_first_completed_action_frame(self):
        start = dict(walk(profile.starts['quarry']), lens=False, fov=72)
        zoom = dict(start, lens=True, fov=24)
        frames = [dict(update=1, prepare=0, render=0, finish=0, gpu=None, calls=int(i >= 2)) for i in range(60)]
        rows = {name: dict(sample(zoom if 'zoom' in name else start), frames=frames, submitMs=42, redrawMs=60)
                for name in ('zoom', 'wide', 'zoom-again', 'wide-again')}
        data = dict(start=start, results=rows, renderer='test')
        # The first input has 960 ms of recorded intervals. Its drawing finishes later.
        rows['zoom']['redrawMs'] = 1000
        args = SimpleNamespace(runs=1, case=['quarry'], device=['desktop'], timeout=60, desktop_size=(1280, 720),
                               require_gpu=False, diagnostics=True, build='test')
        with patch.object(profile, 'visit', return_value=data), contextlib.redirect_stderr(io.StringIO()):
            report = profile.measure(SimpleNamespace(version='test'), '', args)
        self.assertEqual(profile.gap_failures(report, 1000), [
            dict(sample='desktop/quarry/zoom', run=1, redrawMs=1000)])
        self.assertEqual(report['samples']['desktop/quarry/zoom']['median']['redrawMs'], 1000)
        for changed in [dict(submitMs=20), dict(submitMs=54), dict(redrawMs=40),
                        dict(redrawMs=float('inf')), dict(frames=[dict(calls=0)] * 60)]:
            with patch.dict(rows['zoom'], changed), self.assertRaisesRegex(ValueError, 'zoom redraw'):
                profile.validate('quarry', data)
        del rows['zoom']['redrawMs']
        with self.assertRaisesRegex(ValueError, 'zoom redraw'):
            profile.validate('quarry', data)

    def test_movement_gaps_include_skipped_draws_and_stop_when_controls_are_released(self):
        start = walk(profile.starts['sprint'])
        end = dict(start, z=start['z'] + 28)
        frame = dict(update=1, prepare=0, render=0, finish=0, gpu=None, calls=0)
        moving = dict(frame, motionInput=True)
        draw = dict(moving, calls=1)
        frames = [draw, moving, moving, draw, moving, frame, moving, moving] + [frame] * 52
        row = dict(sample(end), frames=frames, gaps=[350] * 60)
        data = dict(start=start, results={'sprint': row}, renderer='test')
        args = SimpleNamespace(runs=1, case=['sprint'], device=['desktop'], timeout=60, desktop_size=(1280, 720),
                               require_gpu=False, diagnostics=True, build='test')

        def measure():
            with patch.object(profile, 'visit', return_value=data), contextlib.redirect_stderr(io.StringIO()):
                return profile.measure(SimpleNamespace(version='test'), '', args)

        report = measure()
        self.assertEqual(profile.gap_failures(report, 1000), [
            dict(sample='desktop/sprint', run=1, maxMotionGapMs=1050)])
        self.assertEqual(report['samples']['desktop/sprint']['median']['max'], 350)
        frames[2] = draw
        baseline = measure()
        self.assertEqual(baseline['samples']['desktop/sprint']['median']['maxMotionGapMs'], 700)
        self.assertTrue(profile.compare(report, baseline, None, 20)['desktop/sprint/maxMotionGapMs']['regression'])
        frames[:] = [frame] * 60
        older = measure()
        self.assertNotIn('maxMotionGapMs', older['samples']['desktop/sprint']['median'])
        self.assertNotIn('desktop/sprint/maxMotionGapMs', profile.compare(report, older, None, 20))

    def test_slow_software_draw_after_a_fast_start_fails_even_with_short_callbacks(self):
        start = walk(profile.starts['sprint'])
        end = dict(start, z=start['z'] + 28)
        frame = dict(update=1, prepare=0, render=0, finish=0, gpu=None, calls=0)
        frames = [dict(frame, calls=1, drawMs=14), dict(frame, calls=1, drawMs=1050)] + [frame] * 58
        row = dict(sample(end), frames=frames)
        data = dict(start=start, results={'sprint': row}, renderer='test')
        args = SimpleNamespace(runs=1, case=['sprint'], device=['desktop'], timeout=60, desktop_size=(1280, 720),
                               require_gpu=False, diagnostics=True, build='test')
        with patch.object(profile, 'visit', return_value=data), contextlib.redirect_stderr(io.StringIO()):
            report = profile.measure(SimpleNamespace(version='test'), '', args)
        self.assertEqual(profile.gap_failures(report, 1000), [
            dict(sample='desktop/sprint', run=1, maxDrawMs=1050)])
        self.assertEqual(report['samples']['desktop/sprint']['median']['maxDrawMs'], 1050)
        for invalid in [None, -1, float('inf')]:
            with patch.dict(frames[1], drawMs=invalid), self.assertRaisesRegex(ValueError, 'completion'):
                profile.draw_times(row)
        del frames[1]['drawMs']
        with self.assertRaisesRegex(ValueError, 'completion'):
            profile.draw_times(row)
        del frames[0]['drawMs']
        self.assertEqual(profile.draw_times(row), [])

    def test_reflections_follow_the_submitted_picture(self):
        frame = dict(update=1, prepare=2, render=4, finish=3, gpu=None)
        row = dict(gaps=[15, 44, 19], frames=[frame, frame, frame])
        self.assertIsNone(profile.breakdown(row)['phaseReflections'])
        row['frames'][1] = dict(frame, reflection=None)
        self.assertEqual(profile.breakdown(row)['phaseReflections'], 0)
        row['frames'][2] = dict(frame, gpu=63, reflection=dict(ms=2, calls=13, triangles=200))
        result = profile.breakdown(row)
        self.assertEqual((result['index'], result['phaseReflections']), (1, 1))
        self.assertEqual(profile.at_frame(row, result['gpuIndex']), 'at frame index 2 with water reflection')

    def test_shadow_refresh_is_reported_on_the_slow_draw_before_the_gap(self):
        frame = dict(update=1, prepare=2, render=4, finish=3, gpu=None)
        row = dict(gaps=[12, 15, 21, 1260], frames=[frame] * 4)
        self.assertIsNone(profile.breakdown(row)['phaseShadows'])
        row['frames'][3] = dict(frame, shadows=False)
        self.assertEqual(profile.breakdown(row)['phaseShadows'], 0)
        row['frames'][0] = dict(frame, shadows=True, gpu=1130)
        result = profile.breakdown(row)
        self.assertEqual((result['index'], result['gpuIndex'], result['phaseShadows']), (3, 0, 1))
        self.assertEqual(profile.at_frame(row, result['gpuIndex']), 'at frame index 0 with shadow refresh')
        self.assertEqual(profile.at_frame(row, result['index']), 'at frame index 3')
        row['frames'][0]['reflection'] = dict(ms=2, calls=5, triangles=47)
        self.assertEqual(profile.at_frame(row, 0), 'at frame index 0 with shadow refresh and water reflection')

    def test_diagnostics_follow_the_longest_interval(self):
        frame = dict(update=1, prepare=2, render=4, finish=3, gpu=None)
        row = dict(gaps=[15, 44, 19], frames=[frame, dict(frame, render=33, gpu=24), frame])
        worst = profile.breakdown(row)
        self.assertEqual((worst['index'], worst['outside'], worst['gpuSamples']), (1, 5, 1))
        self.assertEqual(worst['phaseUniformReads'], 0)
        self.assertIsNone(worst['maxUniformWaitMs'])
        self.assertIsNone(worst['drawIndex'])
        self.assertEqual(profile.at_frame(row, 1), 'at frame index 1')
        row['frames'][0] = dict(frame, drawMs=1200, pose=dict(x=1197, z=84, heading=200))
        row['frames'][2] = dict(frame, drawMs=150)
        slow_draw = profile.breakdown(row)['drawIndex']
        self.assertEqual(slow_draw, 0)
        self.assertEqual(profile.at_frame(row, slow_draw), 'at frame index 0 (x 1197, z 84, heading 200°)')
        row['frames'][0] = dict(frame, uniformReads=2, uniformWaitMs=2)
        row['frames'][2] = dict(frame, uniformReads=1, uniformWaitMs=3.5)
        worst = profile.breakdown(row)
        self.assertEqual((worst['phaseUniformReads'], worst['maxUniformWaitMs'], worst['uniformIndex']), (3, 3.5, 2))
        self.assertEqual(worst['phaseReadbacks'], 0)
        self.assertIsNone(worst['maxReadbackWaitMs'])
        row['frames'][0].update(readbacks=1, readbackWaitMs=5678)
        row['frames'][1].update(readbacks=3, readbackWaitMs=2)
        worst = profile.breakdown(row)
        self.assertEqual((worst['phaseReadbacks'], worst['maxReadbackWaitMs'], worst['readbackIndex']), (4, 5678, 0))
        self.assertEqual(worst['uniformIndex'], 2)
        row['frames'].pop()
        with self.assertRaises(ValueError):
            profile.breakdown(row)

    def test_gpu_timer_catches_a_late_render_even_if_the_callbacks_were_fast(self):
        start = walk(profile.starts['sprint'])
        frame = dict(update=1, prepare=2, render=4, finish=3, gpu=None, calls=1)
        frames = [dict(frame, gpu=10), dict(frame, gpu=1001)] + [frame] * 58
        row = dict(sample(dict(start, z=start['z'] + 28)), frames=frames)
        data = dict(start=start, results={'sprint': row}, renderer='test')
        args = SimpleNamespace(runs=1, case=['sprint'], device=['desktop'], timeout=60, desktop_size=(1280, 720),
                               require_gpu=False, diagnostics=True, build='test')

        def measure():
            with patch.object(profile, 'visit', return_value=data), contextlib.redirect_stderr(io.StringIO()):
                return profile.measure(SimpleNamespace(version='test'), '', args)

        report = measure()
        self.assertEqual(profile.gap_failures(report, 1000), [
            dict(sample='desktop/sprint', run=1, maxGpuMs=1001)])
        self.assertEqual(report['samples']['desktop/sprint']['median']['maxGpuMs'], 1001)
        self.assertEqual(row['slowest']['index'], 0)
        self.assertEqual(row['slowest']['gpuIndex'], 1)
        frames[1]['gpu'] = 19
        baseline = measure()
        self.assertTrue(profile.compare(report, baseline, None, 20)['desktop/sprint/maxGpuMs']['regression'])
        for invalid in [float('nan'), -1, float('inf')]:
            with patch.dict(frames[1], gpu=invalid), self.assertRaisesRegex(ValueError, 'GPU timer'):
                measure()
        frames[0]['gpu'] = frames[1]['gpu'] = None
        unavailable = measure()
        self.assertNotIn('maxGpuMs', unavailable['samples']['desktop/sprint']['median'])
        self.assertNotIn('desktop/sprint/maxGpuMs', profile.compare(report, unavailable, None, 20))

    def test_renderer_check_rejects_hidden_and_software_devices(self):
        for value in (None, '', 'Mesa llvmpipe', 'ANGLE (SwiftShader Device)',
                      'ANGLE (Microsoft, Microsoft Basic Render Driver Direct3D11, D3D11)',
                      'softpipe', 'Mesa Lavapipe', 'Software Rasterizer'):
            with self.assertRaises(ValueError):
                profile.check_gpu(value)
        for value in ('ANGLE (NVIDIA, GeForce RTX 4090, D3D11)', 'Intel Iris Xe Graphics', 'AMD Radeon'):
            profile.check_gpu(value)

    def test_resume_times_the_first_visible_step_after_an_actual_key(self):
        start = dict(walk(profile.street), season='Summer', timeOfDay='night', weather='overcast', fov=56, pitch=4)
        turn = dict(start, x=start['x'] - 6.45, z=start['z'] + 4.03, fov=73)
        rows = {}
        for name in ('first', 'first-return', 'repeat', 'repeat-return'):
            row = sample(start if 'return' in name else turn)
            # A picture before delivery and one stationary picture afterwards.
            row.update(frames=[dict(calls=1, pose=start), dict(calls=1, pose=dict(start, afterPress=True)),
                               dict(calls=1, pose=dict(turn, afterPress=True))],
                       submitMs=30, redrawMs=41, browserEvent=dict(type='keydown', leadMs=22,
                                                                submitMs=8, responseMs=19))
            rows[name] = row
        first = rows['first']
        first.update(resumeLeadMs=9, controlMs=8, stepSubmitMs=36, firstStepMs=59)
        data = dict(start=start, results=rows)
        for case in profile.returns:
            if case == 'resize-resume':
                first['resize'] = dict(before=800, reduced=600, restored=800, reduceMs=5, restoreMs=3)
            profile.validate(case, data, browser_input=True)
            for bad in [dict(resumeLeadMs=-5), dict(resumeLeadMs=28), dict(controlMs=-1),
                        dict(controlMs=15), dict(stepSubmitMs=30), dict(firstStepMs=39)]:
                with patch.dict(first, bad), self.assertRaises(ValueError):
                    profile.validate(case, data, browser_input=True)
            with patch.dict(first['frames'][2]['pose'], afterPress=False), self.assertRaises(ValueError):
                profile.validate(case, data, browser_input=True)

    def test_resume_sends_browser_click_and_two_round_trips(self):
        for case in profile.returns:
            browser = MagicMock()
            page = browser.new_page.return_value
            page.evaluate.side_effect = lambda js, *_: [320, 76] if 'elementFromPoint' in js else 'Card'
            def value(js, **kwargs):
                reply = MagicMock()
                reply.json_value.return_value = [11, 21] if 'resumePoint' in js else {}
                return reply
            page.wait_for_function.side_effect = value
            profile.visit(browser, 'https://example.test/', case, 'desktop', 1, 60,
                          diagnostics=True, browser_input=True)
            self.assertIn((11, 21), [c.args for c in page.mouse.click.call_args_list])
            for events in (page.keyboard.down, page.keyboard.up):
                self.assertEqual([c.args[0] for c in events.call_args_list], list('wsws'))
        for metric in ('pressStepMs', 'resumeStepMs'):
            report = {'samples': {'first': {'runs': [{'metrics': {metric: 1000}}]}}}
            self.assertTrue(profile.gap_failures(report, 1000))

    def test_browser_input_needs_supported_desktop_cases_with_diagnostics(self):
        with patch.object(profile, 'sync_playwright') as runner, contextlib.redirect_stderr(io.StringIO()):
            for flags in ('--case actions --device desktop', '--case actions --diagnostics',
                          '--case inventory --device desktop --diagnostics', '--device desktop --diagnostics'):
                with patch('sys.argv', ['profile_hitches', '--browser-input', *flags.split()]), \
                        self.assertRaises(SystemExit):
                    profile.main()
            runner.assert_not_called()

    def test_real_food_inputs_include_the_mouse_and_the_strict_gap_limit(self):
        browser = MagicMock()
        page = browser.new_page.return_value
        page.wait_for_function.return_value.json_value.return_value = {}
        page.evaluate.side_effect = lambda js, *_: [320, 76] if 'elementFromPoint' in js else 'Card'
        profile.visit(browser, 'https://example.test/', 'tuesday-actions', 'desktop', 1, 60,
                      diagnostics=True, browser_input=True)
        self.assertEqual([c.args[0] for c in page.keyboard.press.call_args_list], list('e1122'))
        self.assertEqual((page.mouse.down.call_count, page.mouse.up.call_count), (4, 4))
        for key in ('pressDrawMs', 'pressEventMs', 'handDrawMs'):
            report = {'samples': {'open': {'runs': [{'metrics': {key: 1000}}]}}}
            self.assertEqual(profile.gap_failures(report, 1000), [{'sample': 'open', 'run': 1, key: 1000}])

    def test_an_empty_picture_does_not_hide_a_late_hand_when_comparing_runs(self):
        phase = 'desktop/actions/hold-stakan'
        timings = dict(profile.metrics([16, 17]), pressDrawMs=105)
        baseline = {'schema': 1, 'samples': {phase: {'settings': {}, 'median': timings}}}
        report = {'schema': 1, 'samples': {phase: {'settings': {}, 'median': dict(timings, handDrawMs=730)}}}
        self.assertNotIn(phase + '/handDrawMs', profile.compare(report, baseline, None, 20))
        timings['handDrawMs'] = 330
        checks = profile.compare(report, baseline, None, 20)
        self.assertTrue(checks[phase + '/handDrawMs']['regression'])
        self.assertFalse(checks[phase + '/pressDrawMs']['regression'])

    def test_capturing_the_mouse_avoids_the_poster_button_on_short_screens(self):
        browser = MagicMock()
        page = browser.new_page.return_value
        page.wait_for_function.return_value.json_value.return_value = {}
        page.evaluate.side_effect = lambda js, *_: [320, 76] if 'elementFromPoint' in js else 'Card'
        profile.visit(browser, 'https://example.test/', 'actions', 'desktop', 1, 60, viewport=(640, 304))
        page.mouse.click.assert_called_once_with(320, 76)
        page.mouse.click.reset_mock()
        page.evaluate.side_effect = None
        page.evaluate.return_value = None
        with self.assertRaisesRegex(ValueError, 'walk view'):
            profile.visit(browser, 'https://example.test/', 'stairs', 'desktop', 1, 60, viewport=(640, 304))
        page.mouse.click.assert_not_called()

    def test_hidden_parallel_compile_checks_the_renderer_actually_used_the_fallback(self):
        browser = MagicMock()
        page = browser.new_page.return_value
        page.wait_for_function.return_value.json_value.return_value = {}
        page.evaluate.return_value = False
        with self.assertRaisesRegex(ValueError, 'KHR_parallel_shader_compile'):
            profile.visit(browser, 'https://example.test/', 'sprint', 'desktop', 1, 60, hide_parallel_compile=True)
        calls = page.method_calls
        hidden = next(i for i, call in enumerate(calls)
                      if call[0] == 'add_init_script' and 'KHR_parallel_shader_compile' in call.args[0])
        self.assertLess(hidden, next(i for i, call in enumerate(calls) if call[0] == 'goto'))
        page.close.assert_called_once()

    def test_requiring_a_gpu_does_not_drain_the_queue_before_the_walk(self):
        browser = MagicMock()
        page = browser.new_page.return_value
        steps = []

        def evaluate(script, *_):
            if 'elementFromPoint' in script:
                return [640, 360]
            if 'WEBGL_debug_renderer_info' in script:
                steps.append('renderer')
                return 'Mesa llvmpipe'

        page.evaluate.side_effect = evaluate
        page.wait_for_function.return_value.json_value.side_effect = lambda: steps.append('walk') or {}
        with patch.object(profile, 'save_recording', side_effect=lambda *_: steps.append('save')), \
                self.assertRaisesRegex(ValueError, 'Hardware renderer required'):
            profile.visit(browser, 'https://example.test/', 'resume', 'desktop', 1, 60, require_gpu=True,
                          recording=Path('trial.json'))
        self.assertEqual(steps, ['walk', 'save', 'renderer'])
        page.close.assert_called_once()

    def test_percentiles_and_strict_counts(self):
        gaps = [16] * 94 + [33.34, 33.35, 45, 50.000000001, 51, 1500]
        self.assertEqual(profile.metrics(gaps[::-1]), {
            'median': 16, 'p95': 33.34, 'p99': 51, 'max': 1500, 'over33': 5, 'over50': 2,
        })
        for invalid in ([], [0], [float('nan')], [float('inf')]):
            with self.assertRaises(ValueError):
                profile.metrics(invalid)

    def test_each_half_of_the_turn_and_the_repeat_must_run(self):
        start = walk(profile.starts['turn'])
        end = dict(start, heading=157)
        data = {'start': start, 'results': {name: dict(sample(end), headings=[157, 337, 157])
                                           for name in ('first', 'repeat')}}
        profile.validate('turn', data)
        data['results']['repeat']['headings'][1] = 157
        with self.assertRaisesRegex(ValueError, 'repeat turn'):
            profile.validate('turn', data)

    def test_spins_reversals_and_settling_frames(self):
        start = walk(profile.starts['spins'])
        headings = [67, 157, 247, 337] + [247, 157, 67, 337, 67, 157, 247, 337] * 2
        row = dict(sample(start), headings=headings, gaps=[16] * 120)
        data = {'start': start, 'results': {'spins': row}}
        profile.validate('spins', data)
        row['gaps'].pop()
        with self.assertRaisesRegex(ValueError, 'Incomplete'):
            profile.validate('spins', data)
        row['gaps'].append(16)
        # The same final heading without reversing is a different test.
        row['headings'][4:8] = headings[:4]
        with self.assertRaisesRegex(ValueError, 'Spins missed'):
            profile.validate('spins', data)

    def test_power_runs_past_the_gate_and_turns_both_ways_on_the_road(self):
        start = walk(profile.starts['power'])
        stop = dict(start, x=480.4, z=-120.59)
        road = dict(sample(stop), gaps=[100] * 76)
        spins = dict(sample(stop), start=stop, gaps=[16] * 72, headings=[180, 90, 0, 270, 0, 90, 180, 270])
        data = {'start': start, 'results': {'road': road, 'spins': spins}}
        profile.validate('power', data)
        warm = dict(stop, x=487.217, z=-120.544)
        with patch.dict(road, end=warm), patch.dict(spins, start=warm, end=warm):
            profile.validate('power', data)
        for missed in [start, dict(stop, x=493), dict(stop, z=-115)]:
            with patch.dict(road, end=missed), self.assertRaisesRegex(ValueError, 'Missed the substation'):
                profile.validate('power', data)
        with patch.dict(spins, end=start), self.assertRaisesRegex(ValueError, 'Left the road'):
            profile.validate('power', data)
        spins['headings'][4] = 180
        with self.assertRaisesRegex(ValueError, 'Spins missed'):
            profile.validate('power', data)

    def test_arrivals_follow_the_same_links_twice_in_order_on_one_summer_night(self):
        def point(link):
            return dict(walk(link), timeOfDay='night', season='Summer', weather='overcast',
                        room='nyusha' if link == profile.upstairs else None)

        start = point(profile.street)
        places = ('station', 'storefront', 'power', 'church', 'swim', 'quarry')
        links = {name: profile.starts[name] for name in places}
        links.update(upstairs=profile.upstairs, porch=profile.porch, street=profile.street)
        rows = {}
        previous = start
        for visit in ('first', 'repeat'):
            for name, link in links.items():
                end = point(link)
                rows[f'{visit}-{name}'] = dict(sample(end), start=previous.copy(), gaps=[16] * 14,
                                                submitMs=20, redrawMs=65)
                previous = end
        data = {'start': start, 'results': rows}
        profile.validate('arrivals', data)
        # A slow destination may need more than 14 frames to appear.
        with patch.dict(rows['first-power'], gaps=[16] * 40, redrawMs=630):
            profile.validate('arrivals', data)
        for name, change in (
            ('first-station', dict(start=point(profile.porch))),
            ('repeat-storefront', dict(end=point(profile.street))),
            ('first-upstairs', dict(end=dict(point(profile.upstairs), room=None))),
            ('first-porch', dict(end=dict(point(profile.porch), weather='clear'))),
            ('repeat-power', dict(gaps=[16] * 13)),
            ('first-street', dict(submitMs=80)),
            ('repeat-swim', dict(redrawMs=240)),
            ('first-church', dict(redrawMs=None)),
        ):
            with self.subTest(name=name), patch.dict(rows[name], change), self.assertRaises(ValueError):
                profile.validate('arrivals', data)
        rows['first-power'] = rows.pop('first-power')
        with self.assertRaisesRegex(ValueError, 'order'):
            profile.validate('arrivals', data)
        del rows['first-power']
        with self.assertRaises(ValueError):
            profile.validate('arrivals', data)

    def test_monuments_revisits_near_and_distant_views_without_reloading(self):
        links = profile.circuits['monuments']
        self.assertEqual(list(links), [
            'square-west', 'square-east', 'square-path', 'square-south', 'square-north', 'square-steps',
            'club-road', 'club-turn', 'club-square', 'ruins-road', 'ruins-close',
        ])
        self.assertEqual(len(set(links.values())), 11)

        def point(link):
            return dict(walk(link), timeOfDay='daytime', season='Winter', weather='snow', room=None)

        start = previous = point(profile.street)
        rows = {}
        for visit in ('first', 'repeat'):
            for name, link in links.items():
                end = point(link)
                rows[f'{visit}-{name}'] = dict(sample(end), start=previous.copy(), gaps=[16] * 14,
                                                submitMs=20, redrawMs=65)
                previous = end
        data = {'start': start, 'results': rows}
        conditions = ('winter', 'snow', 'daytime')
        profile.validate('monuments', data, conditions)
        for key, change in [('first-square-steps', dict(end=point(links['square-west']))),
                            ('repeat-square-west', dict(start=start)),
                            ('repeat-club-turn', dict(redrawMs=0))]:
            with self.subTest(key=key), patch.dict(rows[key], change), self.assertRaises(ValueError):
                profile.validate('monuments', data, conditions)

    def test_flat_requires_both_visits_light_switches_and_returns(self):
        outside = dict(walk(profile.starts['flat']), room=None, flashlight=False)
        inside = dict(walk(profile.upstairs), room='nyusha', flashlight=True)
        rows = {name: dict(sample(dict(end)), gaps=[16] * 12) for name, end in (
            ('first', inside), ('first-return', outside), ('repeat', inside), ('repeat-return', outside))}
        data = {'start': outside, 'results': rows}
        profile.validate('flat', data)
        for name in rows:
            with patch.dict(rows[name]['end'], flashlight=not rows[name]['end']['flashlight']):
                with self.assertRaises(ValueError):
                    profile.validate('flat', data)
        with patch.dict(rows['repeat-return'], gaps=[16] * 11):
            with self.assertRaisesRegex(ValueError, 'Incomplete repeat'):
                profile.validate('flat', data)
        rows['repeat']['end']['room'] = None
        with self.assertRaisesRegex(ValueError, 'repeat missed'):
            profile.validate('flat', data)

    def test_weave_requires_reversals_and_movement(self):
        start = walk(profile.starts['weave'])
        row = dict(sample(dict(start, x=start['x'] - 30)), headings=[347, 317, 287, 317] * 4)
        data = {'start': start, 'results': {'weave': row}}
        profile.validate('weave', data)
        row['headings'][10] = 347
        with self.assertRaisesRegex(ValueError, 'weave missed'):
            profile.validate('weave', data)
        row['headings'][10] = 287
        row['end'] = start
        with self.assertRaisesRegex(ValueError, 'too little ground'):
            profile.validate('weave', data)

    def test_market_requires_entry_and_both_turns(self):
        start = dict(walk(profile.starts['market']), shop={'action': 'open', 'inside': False, 'door': 0})
        end = dict(start, z=start['z'] - 6, shop={'inside': True, 'door': 1})
        row = dict(sample(end), headings=[42, 312, 222, 312], gaps=[16] * 68)
        data = {'start': start, 'results': {'market': row}}
        profile.validate('market', data)
        row['headings'][0] = 312
        with self.assertRaisesRegex(ValueError, 'market missed'):
            profile.validate('market', data)
        row['headings'][0] = 42
        end['shop']['inside'] = False
        with self.assertRaisesRegex(ValueError, 'finish inside'):
            profile.validate('market', data)
        start['shop']['door'] = 1
        with self.assertRaisesRegex(ValueError, 'closed door'):
            profile.validate('market', data)

    def test_storm_shop_requires_entry_light_and_clear_weather_inside(self):
        start = dict(walk(profile.entrance), weather='clear', flashlight=False,
                     shop={'action': 'open', 'inside': False, 'door': 0})
        rain = dict(start, weather='thunderstorm')
        inside = dict(rain, x=rain['x'] - 6, shop={'inside': True, 'door': 1})
        rows = {'storm': dict(sample(rain), submitMs=30, redrawMs=90),
                'entry': sample(inside), 'light-on': sample(dict(inside, flashlight=True)),
                'light-off': sample(inside.copy()), 'clear': dict(sample(dict(inside, weather='clear')), submitMs=25, redrawMs=60)}
        case = {'start': start, 'results': rows}
        profile.validate('storm-shop', case)
        for key, change in [('entry', dict(shop=start['shop'])), ('light-on', dict(flashlight=False)),
                            ('light-off', dict(flashlight=True)), ('clear', dict(weather='thunderstorm'))]:
            with patch.dict(rows[key]['end'], change), self.assertRaises(ValueError):
                profile.validate('storm-shop', case)

    def test_seasons_requires_each_choice_in_place_and_a_completed_draw(self):
        start = dict(walk(profile.starts['seasons']), season='Summer', weather='clear', event='none')
        previous = start
        rows = {}
        for name, (season, weather, hour, event) in profile.season_changes.items():
            end = dict(start, season=season, weather=weather, timeOfDay=hour, event=event)
            rows[name] = dict(sample(end), start=previous, submitMs=23, redrawMs=75)
            previous = end
        data = dict(start=start, results=rows)
        profile.validate('seasons', data)
        freeze = rows['freeze']
        for change in (dict(season='Summer'), dict(weather='rain'), dict(event='none'),
                       dict(timeOfDay='daytime'), dict(x=start['x'] + 1)):
            with patch.dict(freeze['end'], change), self.assertRaises(ValueError):
                profile.validate('seasons', data)
        for change in (dict(redrawMs=0), dict(redrawMs=1000), dict(frames=[{'calls': 0}] * 60)):
            with patch.dict(freeze, change), self.assertRaises(ValueError):
                profile.validate('seasons', data)
        del rows['repeat']
        with self.assertRaises(ValueError):
            profile.validate('seasons', data)

    def test_station_requires_both_walks_and_all_three_completed_switches(self):
        start = dict(walk(profile.starts['station']), elevation=11.55, weather='clear')
        turn = dict(start, x=797.392, z=1094.862)
        storm = dict(start, weather='thunderstorm')
        rows = {
            'outbound': dict(sample(turn), start=start),
            'return': dict(sample(start), start=turn),
            'storm': dict(sample(storm), start=start, submitMs=53, redrawMs=108),
            'clear': dict(sample(start), start=storm, submitMs=28, redrawMs=40),
            'storm-repeat': dict(sample(storm), start=start, submitMs=29, redrawMs=77),
        }
        data = {'start': start, 'results': rows}
        profile.validate('station', data)
        for name, changes in [
                ('outbound', dict(end=start)), ('return', dict(end=turn)),
                ('return', dict(start=dict(turn, elevation=10.64))),
                ('storm', dict(end=start)), ('clear', dict(start=start)),
                ('storm-repeat', dict(end=dict(storm, x=start['x'] + .5))),
                ('storm', dict(gaps=[16] * 11)), ('clear', dict(submitMs=52)),
                ('storm-repeat', dict(redrawMs=1000)), ('clear', dict(redrawMs=float('nan')))]:
            with patch.dict(rows[name], changes), self.assertRaises(ValueError):
                profile.validate('station', data)
        rows.pop('storm-repeat')
        with self.assertRaisesRegex(ValueError, 'Incomplete station'):
            profile.validate('station', data)

    def test_weather_redraw_can_fail_even_with_steady_frame_intervals(self):
        def report(delay):
            metrics = dict(profile.metrics([16] * 90), redrawMs=delay)
            return {'schema': 1, 'samples': {'desktop/station/storm': {
                'settings': {}, 'median': metrics, 'runs': [{'metrics': metrics}]}}}

        candidate = report(1000)
        self.assertEqual(profile.gap_failures(candidate, 1000), [
            {'sample': 'desktop/station/storm', 'run': 1, 'redrawMs': 1000}])
        checks = profile.compare(candidate, report(100), None, 20)
        self.assertTrue(checks['desktop/station/storm/redrawMs']['regression'])
        self.assertFalse(checks['desktop/station/storm/max']['regression'])

    def test_storefront_requires_both_round_trips_along_the_closed_shop(self):
        start = dict(walk(profile.starts['storefront']), shop={'inside': False, 'door': 0})
        turn = dict(start, x=1334.14, z=10.005)
        rows = {name: dict(sample(start), start=start, gaps=[100] * 84, turnaround=turn)
                for name in ('first', 'repeat')}
        data = {'start': start, 'results': rows}
        profile.validate('storefront', data)
        for name in rows:
            for wrong in (start, dict(turn, heading=132), dict(turn, shop={'inside': True, 'door': 1}),
                          dict(start, x=start['x'] + 15), dict(start, x=start['x'] - 10, z=start['z'] + 11)):
                with patch.dict(rows[name], turnaround=wrong), self.assertRaises(ValueError):
                    profile.validate('storefront', data)
            with patch.dict(rows[name], end=turn), self.assertRaisesRegex(ValueError, 'did not return'):
                profile.validate('storefront', data)
            with patch.dict(rows[name], gaps=[100] * 83), self.assertRaisesRegex(ValueError, 'Incomplete'):
                profile.validate('storefront', data)
        rows.pop('repeat')
        with self.assertRaisesRegex(ValueError, 'two storefront passes'):
            profile.validate('storefront', data)

    def test_door_and_entry_are_distinct_requirements(self):
        start = walk(profile.starts['shop'])
        outside = dict(walk(profile.entrance), shop={'action': 'open', 'inside': False, 'door': 0})
        inside = dict(outside, z=outside['z'] - 6, shop={'inside': True, 'door': 1})
        data = {'start': start, 'results': {'arrival': sample(outside), 'entry': sample(inside)}}
        profile.validate('shop', data)
        for broken in ({'inside': False}, {'door': 0}):
            inside['shop'] = {'inside': True, 'door': 1, **broken}
            with self.assertRaisesRegex(ValueError, 'shop door'):
                profile.validate('shop', data)

    def test_shop_diagnostics_wait_for_the_destination_and_check_entry_separately(self):
        start = walk(profile.starts['shop'])
        outside = dict(walk(profile.entrance), shop={'action': 'open', 'inside': False, 'door': 0})
        inside = dict(outside, z=outside['z'] - 6, shop={'inside': True, 'door': 1})
        first, skipped, street = {'calls': 1, 'pose': outside}, {'calls': 0}, {'calls': 1, 'pose': start}
        arrival = dict(sample(outside), frames=[street, skipped] + [first] * 58, submitMs=40, redrawMs=1100)
        entry = dict(sample(inside), frames=[skipped] + [first] * 59, submitMs=20, redrawMs=810)
        data = {'start': start, 'results': {'arrival': arrival, 'entry': entry}}
        profile.validate('shop', data)
        for name, field, bad in [('arrival', 'submitMs', 10), ('arrival', 'redrawMs', 33),
                                 ('entry', 'submitMs', 8), ('entry', 'redrawMs', float('inf'))]:
            with self.subTest(name=name, field=field), patch.dict(data['results'][name], {field: bad}):
                with self.assertRaisesRegex(ValueError, f'Invalid {name} redraw'):
                    profile.validate('shop', data)

    def test_sprint_must_cover_new_ground(self):
        start = walk(profile.starts['sprint'])
        with self.assertRaisesRegex(ValueError, 'Sprint'):
            profile.validate('sprint', {'start': start, 'results': {'sprint': sample(start)}})

    def test_switching_early_invalidates_night_timing(self):
        start = walk(profile.starts['night'])
        row = sample(dict(start, timeOfDay='night'))
        row['inputAfterReadyMs'] = 2800
        with self.assertRaisesRegex(ValueError, 'Premature'):
            profile.validate('night', {'start': start, 'results': {'night': row}})

    def test_night_diagnostics_need_the_first_completed_view(self):
        start = walk(profile.starts['night'])
        row = sample(dict(start, timeOfDay='night'))
        row.update(frames=[{'calls': 0}] + [{'calls': 1}] * 59, submitMs=19, redrawMs=1210)
        data = {'start': start, 'results': {'night': row}}
        profile.validate('night', data)
        for bad in (dict(submitMs=2), dict(redrawMs=0), dict(redrawMs=float('inf'))):
            with patch.dict(row, bad), self.assertRaisesRegex(ValueError, 'redraw'):
                profile.validate('night', data)

    def test_gap_limit_checks_every_run(self):
        rows = [{'metrics': profile.metrics([16, gap])} for gap in (16, 1000, 999.999)]
        report = {'samples': {'desktop/flat/first': {'runs': rows}}}
        self.assertEqual(profile.gap_failures(report, 1000), [
            {'sample': 'desktop/flat/first', 'run': 2, 'max': 1000}])

    def test_slow_panel_presentation_counts_even_with_short_frame_intervals(self):
        phase = 'desktop/inventory-keys/first'
        fast = profile.metrics([16, 17])
        slow = dict(fast, keyEventMs=1152)
        runs = [{'metrics': metrics} for metrics in (fast, slow)]
        report = {'schema': 1, 'samples': {phase: {'runs': runs, 'settings': {}, 'median': fast}}}
        self.assertEqual(profile.gap_failures(report, 1000), [
            {'sample': phase, 'run': 2, 'keyEventMs': 1152}])
        baseline = {'schema': 1, 'samples': {phase: {'settings': {}, 'median': dict(fast, keyEventMs=480)}}}
        self.assertNotIn(phase + '/keyEventMs', profile.compare(report, baseline, None, 20))
        report['samples'][phase]['median'] = slow
        self.assertTrue(profile.compare(report, baseline, None, 20)[phase + '/keyEventMs']['regression'])

    def test_early_stationary_draw_does_not_hide_a_slow_first_step(self):
        phase = 'desktop/resume/first'
        metrics = dict(profile.metrics([16, 17]), redrawMs=180, firstStepMs=1012)
        report = {'schema': 1, 'samples': {phase: {'runs': [{'metrics': metrics}], 'settings': {}, 'median': metrics}}}
        self.assertEqual(profile.gap_failures(report, 1000), [
            {'sample': phase, 'run': 1, 'firstStepMs': 1012}])
        before = metrics.copy()
        baseline = {'schema': 1, 'samples': {phase: {'settings': {}, 'median': before}}}
        del before['firstStepMs']
        self.assertNotIn(phase + '/firstStepMs', profile.compare(report, baseline, None, 20))
        before['firstStepMs'] = 500
        self.assertTrue(profile.compare(report, baseline, None, 20)[phase + '/firstStepMs']['regression'])

    def test_recordings_use_the_display_download_and_keep_empty_reports(self):
        page = MagicMock()
        with tempfile.TemporaryDirectory() as folder, contextlib.redirect_stderr(io.StringIO()):
            source = Path(folder) / 'download'
            data = dict(version=1, total=0, events=[])
            source.write_text(json.dumps(data))
            page.expect_download.return_value.__enter__.return_value.value.path.return_value = source
            target = Path(folder) / 'captures' / 'desktop-resume-1.json'
            summary = profile.save_recording(page, target)
            self.assertNotIn('maxRecordedMs', summary)
            page.locator.assert_called_once_with('#saveFreezes')
            self.assertEqual(json.loads(target.read_text()), data)
            with self.assertRaises(FileExistsError):
                profile.save_recording(page, target)
            source.write_text('{}')
            with self.assertRaises(ValueError):
                profile.save_recording(page, target)

    def test_saved_draw_crosses_limit_even_with_shorter_animation_gaps(self):
        page = MagicMock()
        with tempfile.TemporaryDirectory() as folder, contextlib.redirect_stderr(io.StringIO()):
            source = Path(folder) / 'download'
            source.write_text(json.dumps(dict(version=1, total=3, events=[
                dict(kind='callback', frame=2, durationMs=1700, settingsOpen=True),
                dict(kind='draw completion', frame=13, durationMs=1019.6),
                dict(kind='callback', frame=16, durationMs=981.9),
            ])))
            page.expect_download.return_value.__enter__.return_value.value.path.return_value = source
            summary = profile.save_recording(page, Path(folder) / 'walk.json')
            self.assertEqual((summary['kind'], summary['frame']), ('draw completion', 13))
            label = 'mobile/pause-resume'
            report = {'samples': {label: {'runs': [{'metrics': {'max': 988.4}}]}},
                      'recordings': [{'sample': label, 'run': 1, **summary}]}
            self.assertEqual(profile.gap_failures(report, 1000),
                             [{'sample': label, 'run': 1, 'maxRecordedMs': 1019.6}])
            self.assertEqual(profile.gap_failures(report, 1020), [])

    def test_cli_saves_separate_recordings_only_for_settings_walks(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(profile, 'sync_playwright') as runner, \
                contextlib.redirect_stdout(io.StringIO()), contextlib.redirect_stderr(io.StringIO()):
            runner.return_value.__enter__.return_value.chromium.launch.return_value.__enter__.return_value.version = 'test'
            options = ['profile_hitches.py', 'https://example.test', '--freeze-reports', folder]
            for extra in [[], ['--case', 'night'], ['--case', 'resume', '--diagnostics']]:
                with patch('sys.argv', options + extra), self.assertRaises(SystemExit):
                    profile.main()
            runner.assert_not_called()
            cases = ['--case', 'resume', '--case', 'night', '--case', 'pause-resume', '--case', 'resize-resume']
            with patch('sys.argv', options + cases + ['--runs', '2']), patch.object(profile, 'validate'), \
                    patch.object(profile, 'visit', return_value={'renderer': 'test', 'results': {}, 'recording': {}}) as visit:
                self.assertEqual(profile.main(), 0)
            self.assertEqual([call.kwargs['recording'] for call in visit.call_args_list], [
                Path(folder) / f'{device}-{case}-{run}.json' if case != 'night' else None
                for run in (1, 2) for device in profile.screens for case in ('resume', 'night', 'pause-resume', 'resize-resume')])

    def test_cli_warm_shader_check_catches_one_fast_lookup_in_three_visits(self):
        start = walk(profile.starts['sprint'])
        frame = dict(update=1, prepare=2, render=4, finish=3, gpu=None, calls=1)
        frames = [frame] * 60
        row = dict(sample(dict(start, z=start['z'] + 28)), frames=frames)
        data = dict(start=start, results={'sprint': row}, renderer='test')
        with patch.object(profile, 'sync_playwright') as runner, contextlib.redirect_stderr(io.StringIO()):
            runner.return_value.__enter__.return_value.chromium.launch.return_value.__enter__.return_value.version = 'test'
            options = ['profile_hitches', '--case', 'sprint', '--device', 'desktop', '--runs', '3', '--gap-limit-ms', '1000']
            with patch('sys.argv', options + ['--require-warm-shaders']), self.assertRaises(SystemExit):
                profile.main()
            runner.assert_not_called()

            def run(lookup, *args):
                visit = dict(data, results={'sprint': dict(row, frames=[frame, lookup, *frames[2:]])})
                out = io.StringIO()
                with patch.object(profile, 'visit', side_effect=[data, visit, data]), contextlib.redirect_stdout(out), \
                        patch('sys.argv', options + ['--diagnostics', *args]):
                    return profile.main(), json.loads(out.getvalue())

            first = dict(frame, uniformReads=1, uniformWaitMs=0)
            self.assertEqual(run(first)[0], 0)
            code, report = run(first, '--require-warm-shaders')
            self.assertEqual(code, 1)
            self.assertEqual(report['gapLimit']['failures'], [])
            self.assertEqual(report['shaderLookups'], [dict(sample='desktop/sprint', run=2, count=1, index=1, ms=0)])
            code, report = run(frame, '--require-warm-shaders')
            self.assertEqual(code, 0)
            self.assertEqual(report['shaderLookups'], [])
            self.assertNotIn('hideParallelCompile', report['samples']['desktop/sprint']['settings'])
            code, fallback = run(frame, '--require-warm-shaders', '--hide-parallel-compile')
            self.assertEqual(code, 0)
            self.assertTrue(fallback['samples']['desktop/sprint']['settings']['hideParallelCompile'])

    def test_cli_regression_and_failed_scenario(self):
        start = walk(profile.starts['night'])
        night = dict(start, timeOfDay='night')
        with tempfile.TemporaryDirectory() as folder, patch.object(profile, 'sync_playwright') as runner:
            runner.return_value.__enter__.return_value.chromium.launch.return_value.__enter__.return_value.version = 'test'
            file = Path(folder) / 'baseline.json'

            def invoke(gap, *options, end=night, renderer='Card A'):
                row = sample(end)
                row['gaps'] = gap if isinstance(gap, list) else [gap] * 120
                data = {'start': start, 'results': {'night': row}, 'renderer': renderer}
                output = io.StringIO()
                with patch.object(profile, 'visit', return_value=data), contextlib.redirect_stdout(output), \
                        contextlib.redirect_stderr(io.StringIO()), patch('sys.argv', [
                            'profile_hitches', '--case', 'night', '--device', 'desktop', *options]):
                    return profile.main(), output.getvalue()

            self.assertEqual(invoke(20, '--output', str(file)), (0, ''))
            args = ['--baseline', str(file), '--tolerance', '10']
            self.assertEqual(invoke(22, *args)[0], 0)
            limit = ['--gap-limit-ms', '1000']
            self.assertEqual(invoke(999.9, *limit)[0], 0)
            code, text = invoke([20] * 119 + [1000], *limit)
            self.assertEqual(code, 1)
            self.assertEqual(json.loads(text)['gapLimit'], {'ms': 1000, 'failures': [
                {'sample': 'desktop/night', 'run': 1, 'max': 1000}]})
            self.assertEqual(invoke(21, *args, '--gap-limit-ms', '20')[0], 1)
            self.assertEqual(invoke(23, *args, *limit)[0], 1)
            code, text = invoke(23, *args)
            self.assertEqual(code, 1)
            self.assertTrue(json.loads(text)['comparison']['desktop/night/p99']['regression'])
            code, text = invoke([20] * 119 + [50], *args)
            self.assertEqual(code, 1)
            checks = json.loads(text)['comparison']
            self.assertTrue(checks['desktop/night/max']['regression'])
            self.assertFalse(checks['desktop/night/p99']['regression'])
            self.assertEqual(invoke(16, *args, end=start), (2, ''))
            self.assertEqual(invoke(16, *args, renderer='Software'), (2, ''))
            self.assertEqual(invoke(16, *args, '--desktop-size', '1920x911'), (2, ''))
            baseline = json.loads(file.read_text())
            baseline['samples']['desktop/night']['settings']['cpu'] = 4
            file.write_text(json.dumps(baseline))
            self.assertEqual(invoke(16, *args), (2, ''))


if __name__ == '__main__':
    unittest.main()
