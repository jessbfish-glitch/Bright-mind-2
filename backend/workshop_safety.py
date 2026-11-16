"""Plain-code rule-of-thumb safety checks for Workshop builds (not a code certification)."""
import re

from workshop_geometry import box, contacts, inch, length_axis, structural, support_sets, tol_for

DISCLAIMER = ('Rule-of-thumb checks only, not a code certification. Have your local building department '
              'or a licensed engineer review before use.')
# Rule-of-thumb max joist span (in) at 16 in on centre, by actual joist depth (in).
SPANS = [(11.25, 228), (9.25, 192), (7.25, 156), (5.5, 120), (3.5, 72), (0, 36)]
PLATFORM = {'deck', 'slat', 'platform'}
RAIL = {'rail', 'guard'}
RUNG = {'rung', 'step'}
STRONG = {'lag_screw', 'structural_screw', 'bolt', 'carriage_bolt'}


def _item(cid, title, status, detail, parts=()):
    return {'id': cid, 'title': title, 'status': status, 'detail': detail, 'parts': list(dict.fromkeys(parts))}


def _worst(statuses):
    return 'fail' if 'fail' in statuses else 'warn' if 'warn' in statuses else 'pass'


def _joined(fasteners, a, b):
    return [f for f in fasteners if a in f['joins'] and b in f['joins']]


def safety_checks(build):
    units = build.get('units', 'in')
    k, tol = inch(units), tol_for(units)
    parts = structural(build.get('parts') or [])
    fasteners = build.get('fasteners') or []
    walls = build.get('walls') or []
    names = {p['id']: p['name'] for p in parts}
    if not parts:
        return {'items': [], 'weight_bearing': False, 'disclaimer': DISCLAIMER}
    grounded, on_wall, _ = support_sets(parts, walls, tol)
    links = contacts(parts, tol)
    items = []

    # 1. Fasteners at every load-bearing joint.
    missing, joints = [], 0
    for a, b, _ in links:
        if a['id'] in grounded and b['id'] in grounded:
            continue
        joints += 1
        if not _joined(fasteners, a['id'], b['id']):
            missing.append((a, b))
    # A wall contact is load-bearing only if the piece can't reach the floor or a wall-fastened piece another way.
    anchored = set(grounded) | {pid for pid in on_wall if _joined(fasteners, pid, 'wall')}
    adj = {p['id']: set() for p in parts}
    for a, b, _ in links:
        adj[a['id']].add(b['id'])
        adj[b['id']].add(a['id'])
    reach, queue = set(anchored), list(anchored)
    while queue:
        for n in adj[queue.pop()] - reach:
            reach.add(n)
            queue.append(n)
    for pid in on_wall:
        if _joined(fasteners, pid, 'wall'):
            joints += 1
        elif pid not in reach:
            joints += 1
            missing.append(({'id': pid, 'name': names[pid]}, {'id': 'wall', 'name': 'the wall'}))
    if joints:
        detail = (f'All {joints} load-bearing joints have fasteners.' if not missing else
                  f'{len(missing)} of {joints} load-bearing joints have no fasteners: '
                  + '; '.join(f"{a['name']} to {b['name']}" for a, b in missing[:6]) + ('…' if len(missing) > 6 else '') + '.')
        items.append(_item('joint_fasteners', 'Fasteners at load-bearing joints', 'fail' if missing else 'pass', detail,
                           [x['id'] for pair in missing for x in pair if x['id'] != 'wall']))

    # 2. Ledger screw spacing.
    ledgers = [p for p in parts if p.get('kind') == 'ledger']
    if ledgers:
        res, notes, bad = [], [], []
        for p in ledgers:
            groups = _joined(fasteners, p['id'], 'wall')
            n = sum(len(f['at']) or f.get('qty', 0) for f in groups)
            length = max(p['size']) / k
            if n < 2:
                res.append('fail'); bad.append(p['id']); notes.append(f"{p['name']}: {n} fasteners into the wall (need at least 2)")
                continue
            spacing = length / n
            weak = all(f['type'] not in STRONG for f in groups)
            st = 'fail' if spacing > 24 else 'warn' if spacing > 16 or weak else 'pass'
            res.append(st)
            if st != 'pass':
                bad.append(p['id'])
            notes.append(f"{p['name']}: {n} fasteners, about every {spacing:.0f} in" + (' — use lag or structural screws' if weak else ''))
        items.append(_item('ledger_spacing', 'Ledger screw spacing (16 in or closer)', _worst(res), '; '.join(notes) + '.', bad))

    joists = [p for p in parts if p.get('kind') == 'joist']
    if joists:
        # 3. Joist hangers at both ends (only where a joist butts into a member, not where it sits on top).
        need, have, bad = 0, 0, []
        for j in joists:
            L = length_axis(j)
            for a, b, ax in links:
                if j not in (a, b) or ax != L:
                    continue
                m = b if a is j else a
                if m.get('kind') not in {'beam', 'ledger', 'rim', 'post'}:
                    continue
                need += 1
                if any(f['type'] == 'joist_hanger' for f in _joined(fasteners, j['id'], m['id'])):
                    have += 1
                else:
                    bad.append(j['id'])
        if need:
            items.append(_item('joist_hangers', 'Joist hangers at both ends', 'pass' if have == need else 'fail',
                               f'{have} of {need} joist ends that butt into a beam or ledger have a hanger.', bad))
        # 4. Joist spans.
        res, notes, bad = [], [], []
        L0 = length_axis(joists[0])
        across = 2 if L0 == 0 else 0
        centres = sorted(j['position'][across] / k for j in joists if length_axis(j) == L0)
        spacing = max((b - a for a, b in zip(centres, centres[1:])), default=0)
        factor = 1.0 if spacing <= 16.5 else 0.85 if spacing <= 24.5 else 0
        for j in joists:
            depth = j['size'][1] / k
            allowed = next(s for d, s in SPANS if depth >= d - 0.07) * factor
            span = max(j['size']) / k
            st = 'fail' if span > allowed else 'warn' if span > allowed * 0.9 else 'pass'
            res.append(st)
            if st != 'pass':
                bad.append(j['id'])
                notes.append(f"{j['name']}: {span:.0f} in span, rule of thumb about {allowed:.0f} in max")
        summary = f"{len(joists)} joists, spaced up to {spacing:.0f} in apart."
        if factor == 0:
            res.append('fail'); summary += ' Spacing over 24 in is too wide.'
        items.append(_item('joist_span', 'Joist spans', _worst(res), summary + (' ' + '; '.join(notes) + '.' if notes else ' All within rule-of-thumb limits.'), bad))

    # 5. Guard rails on open sides of beds and lofts.
    text = f"{build.get('project', '')} {build.get('description', '')}".lower()
    deck = [p for p in parts if p.get('kind') in PLATFORM]
    is_bed = re.search(r'\b(bed|loft|bunk)', text)
    deck_top = max((box(p)[1][1] for p in deck), default=0) / k
    if is_bed and deck and deck_top > 20:
        lo = [min(box(p)[0][i] for p in deck) for i in range(3)]
        hi = [max(box(p)[1][i] for p in deck) for i in range(3)]
        all_lo = [min(box(p)[0][i] for p in parts) for i in range(3)]
        all_hi = [max(box(p)[1][i] for p in parts) for i in range(3)]
        sides = {'front': (2, hi[2], 0), 'back': (2, lo[2], 0), 'left': (0, lo[0], 2), 'right': (0, hi[0], 2)}
        rails = [p for p in parts if p.get('kind') in RAIL]
        res, notes, bad = [], [], []
        for side, (ax, edge, along) in sides.items():
            plane = {'back': all_lo[2], 'left': all_lo[0], 'right': all_hi[0]}.get(side)
            if side in walls and plane is not None and abs(plane - edge) <= 3 * k:
                continue
            near = [r for r in rails if box(r)[0][ax] <= edge + 4 * k and box(r)[1][ax] >= edge - 4 * k
                    and box(r)[1][1] / k >= deck_top + 3]
            if not near:
                res.append('fail'); notes.append(f'{side}: no guard rail'); continue
            spans = sorted((max(box(r)[0][along], lo[along]), min(box(r)[1][along], hi[along])) for r in near)
            covered, cur = 0.0, lo[along]
            for a, b in spans:
                if b > cur:
                    covered += b - max(a, cur)
                    cur = b
            gap = ((hi[along] - lo[along]) - covered) / k
            top = max(box(r)[1][1] for r in near) / k - deck_top
            st = 'fail' if gap > 15.5 else 'warn' if top < 11 else 'pass'
            res.append(st)
            if st != 'pass':
                bad += [r['id'] for r in near]
            notes.append(f'{side}: rail top {top:.0f} in above the deck, {max(gap, 0):.0f} in open'
                         + (' (keep openings 15 in or less)' if gap > 15.5 else ' (aim for 5 in above a 6 in mattress)' if top < 11 else ''))
        if res:
            items.append(_item('guard_rails', 'Guard rails on open sides', _worst(res), '; '.join(notes) + '.', bad))

    # 6. Ladder rung spacing.
    rungs = sorted((p for p in parts if p.get('kind') in RUNG), key=lambda p: box(p)[1][1])
    if rungs:
        tops = [0.0] + [box(r)[1][1] / k for r in rungs] + ([deck_top] if deck_top > box(rungs[-1])[1][1] / k else [])
        gaps = [b - a for a, b in zip(tops, tops[1:])]
        worst = max(gaps)
        st = 'fail' if worst > 14 else 'warn' if worst > 12 or min(gaps) < 7 else 'pass'
        items.append(_item('ladder_rungs', 'Ladder rung spacing (about 10–12 in)', st,
                           f"{len(rungs)} rungs, gaps {', '.join(f'{g:.0f}' for g in gaps)} in.", [r['id'] for r in rungs] if st != 'pass' else []))
    elif is_bed and deck_top > 30:
        items.append(_item('ladder_rungs', 'Ladder rung spacing (about 10–12 in)', 'warn', 'No ladder rungs found for this raised bed.'))

    weight_bearing = bool(joists or ledgers or deck or any(p['id'] not in grounded for p in parts))
    return {'items': items, 'weight_bearing': weight_bearing, 'disclaimer': DISCLAIMER}
