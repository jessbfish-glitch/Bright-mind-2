"""Plain-code checker tests (no AI)."""
import sys
sys.path.insert(0, '/app/backend')
from workshop_geometry import check_geometry, parse_target  # noqa: E402
from workshop_safety import safety_checks  # noqa: E402
from workshop_lumber import cut_plan, edit_build  # noqa: E402


def P(pid, kind, size, pos, name=None):
    return {'id': pid, 'name': name or pid, 'kind': kind, 'shape': 'box', 'material': 'pine', 'size': size, 'position': pos, 'step': 1}


def stool():
    parts = [P(f'p{i+1}', 'leg', [1.5, 10.25, 1.5], [x, 5.125, z]) for i, (x, z) in enumerate([(-6, -4), (6, -4), (-6, 4), (6, 4)])]
    parts.append(P('p5', 'board', [14, 0.75, 10], [0, 10.625, 0], 'Seat'))
    return {'units': 'in', 'parts': parts, 'walls': [], 'envelope': [14, 11, 10], 'fasteners': [], 'steps': []}


def codes(b, target=None):
    return sorted({p['code'] for p in check_geometry(b, target)})


def test_clean_stool():
    assert codes(stool(), [14, 11, 10]) == []


def test_overlap_duplicate_floating_outside():
    b = stool()
    b['parts'].append(P('p6', 'board', [14, 0.75, 10], [0, 10.625, 0]))
    b['parts'].append(P('p7', 'board', [4, 0.75, 4], [0, 30, 0]))
    b['parts'].append(P('p8', 'board', [3, 3, 3], [5, 10, 0]))
    c = codes(b)
    assert {'duplicate', 'unsupported', 'outside', 'overlap'} <= set(c), c


def test_framing():
    b = {'units': 'in', 'walls': ['back'], 'envelope': [60, 50, 40], 'fasteners': [], 'parts': [
        P('p1', 'ledger', [48, 5.5, 1.5], [0, 40, -19.25]),
        P('p2', 'joist', [1.5, 5.5, 36], [0, 40, -0.5 + 0]),
        P('p3', 'joist', [5.5, 1.5, 36], [10, 38, 0]),
        P('p4', 'beam', [1.5, 5.5, 30], [-20, 2.75, 0]),
    ]}
    c = check_geometry(b)
    cs = {p['code'] for p in c}
    assert 'framing_flat' in cs


def test_target_parse():
    assert parse_target('81x72x43 inches') == [81, 72, 43]
    assert parse_target('4ft x 8ft x 1ft') == [48, 96, 12]
    assert parse_target('24in wide') is None


def test_safety_and_cutplan_and_edits():
    b = stool()
    s = safety_checks(b)
    assert s['weight_bearing'] and s['items'][0]['status'] == 'fail'
    b['fasteners'] = [{'id': 'h1', 'type': 'wood_screw', 'joins': ['p5', 'p1', 'p2', 'p3', 'p4'], 'at': [[0, 11, 0]], 'qty': 1}]
    assert safety_checks(b)['items'][0]['status'] == 'pass'
    plan = cut_plan(b, [{'nominal': '2x2', 'length': 24, 'qty': 1}])
    assert plan['boards'][0]['owned'] and len(plan['boards'][0]['cuts']) == 2
    assert any('2x2' in t['item'] for t in plan['to_buy'])
    new, changed, _ = edit_build(b, 'shorten', 'p1', 9.5)
    assert changed == ['p1'] and abs(new['parts'][0]['position'][1] - 4.75) < 1e-6
    assert 'unsupported' not in codes(new)  # still on floor; gap under seat is caught by support chain? seat rides other legs
    new, _, removed = edit_build(b, 'remove', 'p5')
    assert removed == ['p5'] and new['fasteners'][0]['joins'] == ['p1', 'p2', 'p3', 'p4']
