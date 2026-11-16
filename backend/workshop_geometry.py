"""Plain-code geometry checker for Workshop builds (no AI).

Coordinates: Y up, floor at y=0, `position` is a piece's centre, `size` its [x, y, z] extents.
"""
import re

FRAMING = {'joist', 'beam', 'ledger', 'rim'}
AXIS = 'xyz'
WALL_AXIS = {'back': 2, 'left': 0, 'right': 0}


def tol_for(units):
    return 0.3175 if units == 'cm' else 0.125


def inch(units):
    return 2.54 if units == 'cm' else 1.0


def box(p):
    return ([p['position'][i] - p['size'][i] / 2 for i in range(3)],
            [p['position'][i] + p['size'][i] / 2 for i in range(3)])


def depths(a, b):
    (alo, ahi), (blo, bhi) = box(a), box(b)
    return [min(ahi[i], bhi[i]) - max(alo[i], blo[i]) for i in range(3)]


def contact_axis(a, b, tol):
    """Axis index the two pieces touch across, -1 if they overlap solidly, None if apart."""
    d = depths(a, b)
    if min(d) < -tol:
        return None
    deep = [i for i in range(3) if d[i] > tol]
    if len(deep) == 3:
        return -1
    if len(deep) == 2:
        return next(i for i in range(3) if i not in deep)
    return None


def length_axis(p):
    return p['size'].index(max(p['size']))


def wall_planes(parts):
    lo = [min(box(p)[0][i] for p in parts) for i in range(3)]
    hi = [max(box(p)[1][i] for p in parts) for i in range(3)]
    return {'back': ('lo', 2, lo[2]), 'left': ('lo', 0, lo[0]), 'right': ('hi', 0, hi[0])}


def touches_wall(p, wall, planes, tol):
    side, ax, v = planes[wall]
    lo, hi = box(p)
    return abs((lo if side == 'lo' else hi)[ax] - v) <= tol


def parse_target(text):
    """'81x72x43 in' -> [81, 72, 43] (inches); feet converted. None unless exactly 3 numbers."""
    if not text:
        return None
    nums = []
    for m in re.finditer(r'(\d+(?:\.\d+)?)\s*(ft|feet|foot|\'|cm|in|inch|inches|")?', text.lower()):
        v = float(m.group(1))
        u = m.group(2) or ''
        if u in ('ft', 'feet', 'foot', "'"):
            v *= 12
        elif u == 'cm':
            v /= 2.54
        nums.append(v)
    return nums if len(nums) == 3 else None


def structural(parts):
    return [p for p in parts if p.get('shape') != 'bracket']


def contacts(parts, tol):
    out = []
    for i, a in enumerate(parts):
        for b in parts[i + 1:]:
            ax = contact_axis(a, b, tol)
            if ax is not None:
                out.append((a, b, ax))
    return out


def support_sets(parts, walls, tol):
    planes = wall_planes(parts) if parts else {}
    grounded = {p['id'] for p in parts if box(p)[0][1] <= tol}
    on_wall = {p['id']: [w for w in walls if touches_wall(p, w, planes, tol)] for p in parts}
    on_wall = {k: v for k, v in on_wall.items() if v}
    return grounded, on_wall, planes


def check_geometry(build, target=None):
    units = build.get('units', 'in')
    tol = tol_for(units)
    parts = build.get('parts') or []
    names = {p['id']: p['name'] for p in parts}
    walls = build.get('walls') or []
    problems = []

    def add(code, message, ids):
        problems.append({'code': code, 'message': message, 'parts': list(dict.fromkeys(ids))})

    solid = structural(parts)
    links = contacts(parts, tol)
    for a, b, ax in links:
        if ax != -1 or a.get('shape') == 'bracket' or b.get('shape') == 'bracket':
            continue
        same = all(abs(x - y) <= tol for x, y in zip(sorted(a['size']), sorted(b['size']))) and \
            all(abs(a['position'][i] - b['position'][i]) <= tol for i in range(3))
        if same:
            add('duplicate', f"{a['name']} and {b['name']} are the same piece in the same spot (duplicate).", [a['id'], b['id']])
        else:
            d = depths(a, b)
            add('overlap', f"{a['name']} and {b['name']} overlap by {min(d):.2f} {units}.", [a['id'], b['id']])

    grounded, on_wall, planes = support_sets(parts, walls, tol)
    for p in parts:
        if box(p)[0][1] < -tol:
            add('outside', f"{p['name']} goes below the floor.", [p['id']])
    supported = set(grounded) | set(on_wall)
    adj = {p['id']: set() for p in parts}
    for a, b, _ in links:
        adj[a['id']].add(b['id'])
        adj[b['id']].add(a['id'])
    queue = list(supported)
    while queue:
        cur = queue.pop()
        for n in adj[cur]:
            if n not in supported:
                supported.add(n)
                queue.append(n)
    loose = [p['id'] for p in parts if p['id'] not in supported]
    if loose:
        add('unsupported', 'Not resting on the floor, a wall or another supported piece: '
            + ', '.join(names[i] for i in loose[:8]) + ('…' if len(loose) > 8 else '') + '.', loose)

    env = build.get('envelope')
    if target and env and len(env) == 3:
        t_sorted, e_sorted = sorted(target), sorted(v / inch(units) for v in env)
        if any(abs(x - y) > 0.5 for x, y in zip(t_sorted, e_sorted)):
            add('size_mismatch', f"The plan's overall size ({' x '.join(f'{v:g}' for v in env)} {units}) doesn't match "
                f"the size you asked for ({' x '.join(f'{v:g}' for v in target)} in).", [])
    if env and len(env) == 3 and parts:
        lo = [-env[0] / 2, 0 if grounded else min(box(p)[0][1] for p in parts), -env[2] / 2]
        if 'left' in walls:
            lo[0] = planes['left'][2]
        elif 'right' in walls:
            lo[0] = planes['right'][2] - env[0]
        if 'back' in walls:
            lo[2] = planes['back'][2]
        hi = [lo[i] + env[i] for i in range(3)]
        out = [p for p in parts if any(box(p)[0][i] < lo[i] - tol or box(p)[1][i] > hi[i] + tol for i in range(3))]
        if out:
            add('outside', f"Outside the project size ({' x '.join(f'{v:g}' for v in env)} {units}): "
                + ', '.join(p['name'] for p in out[:8]) + '.', [p['id'] for p in out])

    for p in solid:
        kind = p.get('kind')
        if kind not in FRAMING:
            continue
        L = length_axis(p)
        if L == 1:
            add('framing_vertical', f"{p['name']} ({kind}) stands upright — {kind}s should run level.", [p['id']])
            continue
        cross = 2 if L == 0 else 0
        if p['size'][1] < p['size'][cross] * 0.9:
            add('framing_flat', f"{p['name']} ({kind}) is laid flat — turn it on edge so the wide face is vertical.", [p['id']])
        if kind == 'ledger':
            hit = on_wall.get(p['id'])
            if not hit:
                add('framing_direction', f"{p['name']} (ledger) isn't fixed against a wall.", [p['id']])
            elif all(WALL_AXIS[w] == L for w in hit):
                add('framing_direction', f"{p['name']} (ledger) points into the wall — it should run along it.", [p['id']])
    for a, b, ax in links:
        pair = {a.get('kind'), b.get('kind')}
        if 'joist' not in pair or not pair & {'beam', 'ledger', 'rim'} or ax == -1:
            continue
        j, m = (a, b) if a.get('kind') == 'joist' else (b, a)
        if length_axis(j) == length_axis(m) and length_axis(j) != 1:
            add('framing_direction', f"{j['name']} runs the same way as the {m.get('kind')} {m['name']} — joists should cross it.", [j['id'], m['id']])

    if build.get('use_inventory') and (build.get('cut_plan') or {}).get('to_buy'):
        need = build['cut_plan']['to_buy']
        add('not_in_inventory', 'Uses boards you don\'t have: ' + ', '.join(f"{n['qty']} x {n['item']}" for n in need[:6]) + '.',
            [pid for n in need for pid in n.get('parts', [])])
    return problems
