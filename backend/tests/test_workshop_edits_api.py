"""Workshop non-AI API regression (builds list, preview/apply edits, walls, lumber) + Book Builder page layout (frame/font_scale).
No AI-credit endpoints are called (no /parts, /fix, PATCH size)."""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
SHELF = '28031bd4-53ad-4477-a0e6-c96d886de954'
LOFT = '5c5011d3-139d-4788-98dc-fe1a189cd131'
BOOK = '4dc8a25f-3509-442a-ad17-31d7f1bcce48'


def _login(email, pw):
    r = requests.post(f"{BASE_URL}/api/auth/login", json={'email': email, 'password': pw})
    if r.status_code != 200:
        pytest.skip(f'login failed {email}')
    s = requests.Session()
    s.headers.update({'Authorization': f"Bearer {r.json()['token']}"})
    return s


@pytest.fixture(scope='module')
def ws():
    return _login('jessbefish@gmail.com', 'admin1234')


@pytest.fixture(scope='module')
def admin():
    return _login('admin@brightmind.dev', 'BrightMind2026!')


# Workshop: builds list + get
class TestBuilds:
    def test_list_has_problem_counts(self, ws):
        r = ws.get(f"{BASE_URL}/api/workshop/builds")
        assert r.status_code == 200
        d = {b['id']: b for b in r.json()}
        assert SHELF in d and LOFT in d
        assert d[LOFT]['problem_count'] > 0
        assert all('_id' not in b for b in r.json())

    def test_get_build_has_checks_safety_cutplan(self, ws):
        b = ws.get(f"{BASE_URL}/api/workshop/builds/{SHELF}").json()
        assert 'problems' in b['checks']
        assert isinstance(b['safety'], dict) or isinstance(b['safety'], list)
        assert 'boards' in b['cut_plan']
        assert len(b['parts']) <= 120

    def test_get_unknown_404(self, ws):
        assert ws.get(f"{BASE_URL}/api/workshop/builds/nope").status_code == 404


# Workshop: preview does not persist; validation
class TestPreview:
    def test_shorten_preview_not_persisted(self, ws):
        before = ws.get(f"{BASE_URL}/api/workshop/builds/{SHELF}").json()
        pid = before['parts'][0]['id']
        r = ws.post(f"{BASE_URL}/api/workshop/builds/{SHELF}/preview", json={'action': 'shorten', 'part_id': pid, 'length': 10})
        assert r.status_code == 200, r.text
        d = r.json()
        assert pid in d['changed'] and 'problems' in d['build']['checks']
        after = ws.get(f"{BASE_URL}/api/workshop/builds/{SHELF}").json()
        assert after['parts'] == before['parts']

    def test_swap_and_remove_preview(self, ws):
        b = ws.get(f"{BASE_URL}/api/workshop/builds/{SHELF}").json()
        pid = b['parts'][0]['id']
        r = ws.post(f"{BASE_URL}/api/workshop/builds/{SHELF}/preview", json={'action': 'swap', 'part_id': pid, 'nominal': '1x8'})
        assert r.status_code in (200, 400), r.text
        r = ws.post(f"{BASE_URL}/api/workshop/builds/{SHELF}/preview", json={'action': 'remove', 'part_id': pid})
        assert r.status_code == 200
        assert pid in r.json()['removed']
        assert all(p['id'] != pid for p in r.json()['build']['parts'])

    @pytest.mark.parametrize('body,code', [
        ({'action': 'shorten', 'part_id': 'p1'}, 400),
        ({'action': 'swap', 'part_id': 'p1', 'nominal': 'zz'}, 400),
        ({'action': 'remove', 'part_id': 'p999'}, 404),
        ({'action': 'explode', 'part_id': 'p1'}, 422),
    ])
    def test_validation(self, ws, body, code):
        assert ws.post(f"{BASE_URL}/api/workshop/builds/{SHELF}/preview", json=body).status_code == code


# Workshop: walls toggle re-runs checks (restored afterwards)
class TestWalls:
    def test_walls_toggle_and_restore(self, ws):
        orig = ws.get(f"{BASE_URL}/api/workshop/builds/{LOFT}").json()['walls']
        r = ws.put(f"{BASE_URL}/api/workshop/builds/{LOFT}/walls", json={'walls': ['back', 'left', 'bogus']})
        assert r.status_code == 200
        assert r.json()['walls'] == ['back', 'left']
        assert 'problems' in r.json()['checks']
        r2 = ws.put(f"{BASE_URL}/api/workshop/builds/{LOFT}/walls", json={'walls': orig})
        assert r2.json()['walls'] == orig


# Workshop: lumber get/put (restored afterwards)
class TestLumber:
    def test_put_and_restore(self, ws):
        orig = ws.get(f"{BASE_URL}/api/workshop/lumber").json()['items']
        try:
            r = ws.put(f"{BASE_URL}/api/workshop/lumber", json={'items': orig + [{'nominal': '2x4', 'length': 96, 'qty': 3}]})
            assert r.status_code == 200
            assert r.json()['items'][-1] == {'nominal': '2x4', 'length': 96.0, 'qty': 3}
            assert ws.get(f"{BASE_URL}/api/workshop/lumber").json()['items'][-1]['nominal'] == '2x4'
            assert ws.put(f"{BASE_URL}/api/workshop/lumber", json={'items': [{'nominal': '2x4', 'length': 0, 'qty': 1}]}).status_code == 422
        finally:
            ws.put(f"{BASE_URL}/api/workshop/lumber", json={'items': orig})


# Book builder: frame / font_scale / auto_font / clear_frame
class TestBookLayout:
    def test_frame_roundtrip(self, admin):
        proj = admin.get(f"{BASE_URL}/api/book-projects/{BOOK}")
        if proj.status_code != 200:
            pytest.skip('book missing')
        sec = proj.json()['sections'][-1]
        url = f"{BASE_URL}/api/book-projects/{BOOK}/sections/{sec['id']}"
        try:
            r = admin.patch(url, json={'frame': {'img': {'x': 5, 'y': 5, 'w': 90, 'h': 40}, 'text': {'x': 90, 'y': 50, 'w': 50, 'h': 40}}, 'font_scale': 1.2})
            assert r.status_code == 200, r.text
            s = r.json()
            assert s['frame']['text']['w'] == 10.0  # clamped to 100-x
            assert s['font_scale'] == 1.2
            assert admin.patch(url, json={'frame': {'img': None}}).status_code == 400
            assert admin.patch(url, json={'font_scale': 3}).status_code == 422
            r = admin.patch(url, json={'auto_font': True, 'clear_frame': True})
            assert r.json()['font_scale'] is None and r.json()['frame'] is None
        finally:
            body = {'clear_frame': True, 'auto_font': True}
            if sec.get('frame'):
                body = {'frame': sec['frame']}
            if sec.get('font_scale'):
                body['font_scale'] = sec['font_scale']
            admin.patch(url, json=body)
