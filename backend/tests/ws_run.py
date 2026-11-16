import json, sys, time, requests
API = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0] + '/api'
s = requests.Session()
r = s.post(f'{API}/auth/login', json={'email': 'jessbefish@gmail.com', 'password': 'admin1234'})
tok = r.json().get('token') or r.json().get('access_token')
if tok:
    s.headers['Authorization'] = f'Bearer {tok}'
CASES = {
    'stool': {'description': 'A sturdy wooden step stool for a 5-year-old to reach the sink.', 'dimensions': '16x10x12 in'},
    'shelf': {'description': 'A wall-mounted shelf for books, screwed to the wall studs.', 'dimensions': '36x10x10 in'},
    'loft': {'description': 'A corner loft bed for a twin mattress, against two walls, with a ladder and guard rails. Framed with 2x6 joists on ledgers.', 'dimensions': '81x72x43 in'},
}
names = sys.argv[1:] or list(CASES)
extra = json.loads(open('/tmp/ws_extra.json').read()) if len(sys.argv) > 1 and False else {}
jobs = {}
for n in names:
    body = dict(CASES[n])
    if n.endswith('_mine'):
        pass
    t0 = time.time()
    r = s.post(f'{API}/workshop/parts', json=body, timeout=60)
    print(n, r.status_code, r.text[:200], flush=True)
    jobs[n] = (r.json()['job_id'], t0)
done = {}
while len(done) < len(jobs):
    time.sleep(8)
    for n, (jid, t0) in jobs.items():
        if n in done:
            continue
        j = s.get(f'{API}/workshop/jobs/{jid}', timeout=30).json()
        print(n, round(time.time() - t0), j['status'], j.get('stage'), flush=True)
        if j['status'] != 'running':
            done[n] = j
            b = j.get('build') or {}
            json.dump(j, open(f'/tmp/ws_{n}.json', 'w'))
            print('RESULT', n, 'parts', len(b.get('parts', [])), 'fasteners', len(b.get('fasteners', [])),
                  'problems', [p['message'] for p in (b.get('checks') or {}).get('problems', [])],
                  'fix_rounds', (b.get('checks') or {}).get('fix_rounds'),
                  'safety', [(i['id'], i['status'], i['detail'][:160]) for i in (b.get('safety') or {}).get('items', [])],
                  'walls', b.get('walls'), 'env', b.get('envelope'), j.get('error'), flush=True)
