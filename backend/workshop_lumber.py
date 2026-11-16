"""Plain-code lumber helpers: nominal sizes, cut list against the user's own boards, and piece edits."""
import copy

from workshop_geometry import length_axis, inch

NOMINAL = {
    '1x2': (0.75, 1.5), '1x3': (0.75, 2.5), '1x4': (0.75, 3.5), '1x6': (0.75, 5.5), '1x8': (0.75, 7.25),
    '1x10': (0.75, 9.25), '1x12': (0.75, 11.25), '2x2': (1.5, 1.5), '2x3': (1.5, 2.5), '2x4': (1.5, 3.5),
    '2x6': (1.5, 5.5), '2x8': (1.5, 7.25), '2x10': (1.5, 9.25), '2x12': (1.5, 11.25), '4x4': (3.5, 3.5),
    '4x6': (3.5, 5.5), '6x6': (5.5, 5.5),
}
STOCK_LENGTHS = [72, 96, 120, 144, 192]
KERF = 0.125


def nominal_of(p, units):
    """Match a piece's cross-section to a nominal board size (sizes compared in inches)."""
    s = sorted(v / inch(units) for v in p['size'])
    for k, (t, w) in NOMINAL.items():
        if abs(s[0] - t) <= 0.07 and abs(s[1] - w) <= 0.07:
            return k
    return None


def _fmt(v):
    return f'{round(v, 2):g}'


def cut_plan(build, inventory):
    units = build.get('units', 'in')
    boards = []
    for item in inventory or []:
        for n in range(int(item.get('qty') or 0)):
            boards.append({'nominal': item['nominal'], 'length': float(item['length']), 'cuts': [], 'left': float(item['length']), 'owned': True})
    pieces, other = [], []
    for p in build.get('parts') or []:
        if p.get('shape') == 'bracket':
            continue
        nom = nominal_of(p, units)
        L = max(p['size']) / inch(units)
        (pieces if nom else other).append((p, nom, L))
    pieces.sort(key=lambda x: -x[2])
    buy = []
    for p, nom, L in pieces:
        need = L + KERF
        spot = next((b for b in boards if b['nominal'] == nom and b['left'] >= L), None)
        if not spot:
            spot = next((b for b in buy if b['nominal'] == nom and b['left'] >= L), None)
        if not spot:
            stock = next((s for s in STOCK_LENGTHS if s >= L), STOCK_LENGTHS[-1])
            spot = {'nominal': nom, 'length': float(stock), 'cuts': [], 'left': float(stock), 'owned': False}
            buy.append(spot)
        spot['cuts'].append({'part_id': p['id'], 'name': p['name'], 'length': round(L, 2)})
        spot['left'] = max(0.0, spot['left'] - need)
    out_boards = []
    counter = {}
    for b in boards + buy:
        if not b['cuts'] and not b['owned']:
            continue
        key = (b['nominal'], b['length'], b['owned'])
        counter[key] = counter.get(key, 0) + 1
        out_boards.append({
            'label': f"{b['nominal']} x {_fmt(b['length'])} in #{counter[key]}" + ('' if b['owned'] else ' (buy)'),
            'nominal': b['nominal'], 'length': b['length'], 'owned': b['owned'],
            'cuts': b['cuts'], 'offcut': round(b['left'], 2),
        })
    to_buy = {}
    for b in buy:
        k = f"{b['nominal']} x {_fmt(b['length'])} in board"
        e = to_buy.setdefault(k, {'item': k, 'qty': 0, 'parts': []})
        e['qty'] += 1
        e['parts'] += [c['part_id'] for c in b['cuts']]
    for p, _, _ in other:
        s = sorted(p['size'])
        k = f"{p.get('material') or 'material'} {_fmt(s[0])} x {_fmt(s[1])} x {_fmt(s[2])} {units}"
        e = to_buy.setdefault(k, {'item': k, 'qty': 0, 'parts': []})
        e['qty'] += 1
        e['parts'].append(p['id'])
    return {'boards': out_boards, 'to_buy': list(to_buy.values()), 'has_inventory': bool(inventory)}


def edit_build(build, action, part_id, length=None, nominal=None):
    """Plain-code piece edits. Returns (new_build, changed_ids, removed_ids)."""
    b = copy.deepcopy(build)
    part = next((p for p in b['parts'] if p['id'] == part_id), None)
    if not part:
        raise KeyError(part_id)
    units = b.get('units', 'in')
    if action == 'remove':
        b['parts'] = [p for p in b['parts'] if p['id'] != part_id]
        kept = []
        for f in b.get('fasteners') or []:
            f['joins'] = [j for j in f['joins'] if j != part_id]
            if len([j for j in f['joins'] if j != 'wall']) >= 1 and len(f['joins']) >= 2:
                kept.append(f)
        b['fasteners'] = kept
        return b, [], [part_id]
    if action == 'shorten':
        L = length_axis(part)
        new = float(length)
        if not 0 < new < part['size'][L]:
            raise ValueError('The new length must be shorter than the piece is now.')
        if L == 1:
            part['position'][1] -= (part['size'][1] - new) / 2
        part['size'][L] = new
        return b, [part_id], []
    if action == 'swap':
        if nominal not in NOMINAL:
            raise ValueError('Unknown board size.')
        t, w = (v * inch(units) for v in NOMINAL[nominal])
        L = length_axis(part)
        cross = sorted([i for i in range(3) if i != L], key=lambda i: part['size'][i])
        bottom = part['position'][1] - part['size'][1] / 2
        part['size'][cross[0]] = t
        part['size'][cross[1]] = w
        part['position'][1] = bottom + part['size'][1] / 2
        part['nominal'] = nominal
        return b, [part_id], []
    raise ValueError('Unknown action.')
