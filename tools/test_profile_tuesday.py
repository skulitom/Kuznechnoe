"""Browser-free validation tests for profile_tuesday.py."""
import math
import unittest

from profile_tuesday import check


def sample():
    start = dict(mode='walk', room='computer', x=0, z=0, day=1, left=900, time='06:00',
                 timeOfDay='morning', seated=True, dialog=False, heading=140)
    stood = dict(start, seated=False, z=1)
    return dict(start=start, loadingMs=1230, controlMs=8, submitMs=12, redrawMs=32, phases={
        'stand': dict(gaps=[16] * 50, end=stood),
        'right': dict(gaps=[16] * 400, headings=[232, 323, 55, 147], end=dict(stood, heading=147)),
        'left': dict(gaps=[16] * 400, headings=[55, 323, 232, 140], end=stood),
    })


class TuesdayTest(unittest.TestCase):
    def test_first_step_in_explore_needs_movement_at_the_expected_time_and_place(self):
        data = sample()
        phases = data['phases']
        phases['walk'] = phases.pop('stand')
        point = dict(mode='walk', heading=238, seated=False, dialog=False, season='Summer',
                     weather='overcast', timeOfDay='night', x=1139, z=271)
        data['start'] = point
        phases['walk']['end'] = dict(point, x=1137, z=272)
        for name, direction in [('right', 1), ('left', -1)]:
            prior = phases['walk' if name == 'right' else 'right']['end']
            turns = [(prior['heading'] + direction * math.degrees(1.6 * i)) % 360 for i in range(1, 5)]
            phases[name].update(headings=turns, end=dict(prior, heading=turns[-1]))
        self.assertEqual(check(data, explore=True), 32)
        with self.assertRaises(ValueError):
            check(data)
        for change in (dict(day=1), dict(weather='clear'), dict(timeOfDay='morning'), dict(x=1136), dict(seated=True)):
            with self.assertRaises(ValueError):
                check(dict(data, start=dict(point, **change)), explore=True)
        phases['walk']['end'] = point
        with self.assertRaisesRegex(ValueError, 'move'):
            check(data, explore=True)

    def test_limit_covers_queued_graphics_and_each_interval(self):
        data = sample()
        self.assertEqual(check(data), 32)
        data['redrawMs'] = 1050
        self.assertEqual(check(data), 1050)
        data['phases']['left']['gaps'][1] = 1400
        self.assertEqual(check(data), 1400)

    def test_startup_includes_the_first_completed_move(self):
        data = sample()
        check(data)
        self.assertEqual(data['startupMs'], 1230 + 32)
        for duration in (0, -1, math.nan, math.inf):
            with self.assertRaisesRegex(ValueError, 'loading'):
                check(dict(data, loadingMs=duration))

    def test_incomplete_or_late_runs_are_invalid(self):
        for change in (dict(left=899), dict(time='06:01'), dict(dialog=True), dict(seated=False)):
            data = sample()
            data['start'].update(change)
            with self.assertRaises(ValueError):
                check(data)
        for field in ('controlMs', 'submitMs', 'redrawMs'):
            data = sample()
            del data[field]
            with self.assertRaises(ValueError):
                check(data)
        data = sample()
        data['controlMs'] = data['submitMs'] + 1
        with self.assertRaises(ValueError):
            check(data)
        with self.assertRaises(ValueError):
            check(dict(sample(), redrawMs=math.inf))

    def test_keys_must_move_and_turn_the_player(self):
        data = sample()
        data['phases']['stand']['end']['z'] = 0
        with self.assertRaisesRegex(ValueError, 'move'):
            check(data)
        data = sample()
        data['phases']['right']['headings'][2] = 140
        with self.assertRaisesRegex(ValueError, 'turn'):
            check(data)


if __name__ == '__main__':
    unittest.main()
