import json, time, requests
API = open('/app/frontend/.env').read().split('REACT_APP_BACKEND_URL=')[1].split()[0] + '/api'
s = requests.Session()
r = s.post(f'{API}/auth/login', json={'email': 'jessbefish@gmail.com', 'password': 'admin1234'}).json()
s.headers['Authorization'] = f"Bearer {r.get('token') or r.get('access_token')}"
print('lumber', s.put(f'{API}/workshop/lumber', json={'items': [
    {'nominal': '1x8', 'length': 96, 'qty': 2}, {'nominal': '2x2', 'length': 48, 'qty': 1}]}).json())
jid = s.post(f'{API}/workshop/parts', json={'description': 'A small freestanding bookshelf with 3 shelves.',
                                           'dimensions': '24x30x7.25 in', 'use_my_lumber': True}).json()['job_id']
t0 = time.time()
while True:
    time.sleep(8)
    j = s.get(f'{API}/workshop/jobs/{jid}').json()
    print(round(time.time() - t0), j['status'], j.get('stage'), flush=True)
    if j['status'] != 'running':
        break
b = j['build']
print('PARTS', [(p['id'], p['name'], p.get('nominal'), p['size']) for p in b['parts']])
print('PROBLEMS', [p['message'] for p in b['checks']['problems']], 'rounds', b['checks'].get('fix_rounds'))
print('CUTS', json.dumps(b['cut_plan'])[:1500])
pid = next(p['id'] for p in b['parts'] if max(p['size']) > 10)
L = max(next(p for p in b['parts'] if p['id'] == pid)['size'])
for body in ({'action': 'shorten', 'part_id': pid, 'length': L - 1.5}, {'action': 'swap', 'part_id': pid, 'nominal': '2x2'},
             {'action': 'remove', 'part_id': pid}):
    pv = s.post(f"{API}/workshop/builds/{b['id']}/preview", json=body).json()
    print('PREVIEW', body['action'], 'changed', pv['changed'], 'removed', pv['removed'],
          'problems', [p['message'][:120] for p in pv['build']['checks']['problems']], 'to_buy', pv['build']['cut_plan']['to_buy'])
ap = s.post(f"{API}/workshop/builds/{b['id']}/apply", json={'action': 'shorten', 'part_id': pid, 'length': L - 1.5}).json()
print('APPLIED checked_at', ap['checks']['checked_at'], 'len now', max(next(p for p in ap['parts'] if p['id'] == pid)['size']))
json.dump(ap, open('/app/backend/tests/ws_smallshelf.json', 'w'))
