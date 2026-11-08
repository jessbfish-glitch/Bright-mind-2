"""Regression: studio card order + workshop saved builds / swap-part (material only, no AI)."""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL').rstrip('/')
EMAIL, PASSWORD = 'admin@brightmind.dev', 'BrightMind2026!'


@pytest.fixture(scope='module')
def client():
    s = requests.Session()
    r = s.post(f'{BASE_URL}/api/auth/login', json={'email': EMAIL, 'password': PASSWORD})
    if r.status_code != 200:
        pytest.skip('login failed')
    s.headers.update({'Authorization': f"Bearer {r.json()['token']}"})
    return s


# Studio order
class TestStudioOrder:
    def test_save_and_me(self, client):
        r = client.put(f'{BASE_URL}/api/auth/studio-order', json={'order': ['writing', 'chat', 'writing', 'bad key!']})
        assert r.status_code == 200
        assert r.json()['order'] == ['writing', 'chat', 'badkey']
        me = client.get(f'{BASE_URL}/api/auth/me').json()
        u = me.get('user', me)
        assert u['studio_order'] == ['writing', 'chat', 'badkey']

    def test_reset(self, client):
        r = client.put(f'{BASE_URL}/api/auth/studio-order', json={'order': []})
        assert r.status_code == 200 and r.json()['order'] == []
        me = client.get(f'{BASE_URL}/api/auth/me').json()
        assert me.get('user', me).get('studio_order') == []

    def test_unauth(self):
        r = requests.put(f'{BASE_URL}/api/auth/studio-order', json={'order': []})
        assert r.status_code in (401, 403)

    def test_too_long(self, client):
        r = client.put(f'{BASE_URL}/api/auth/studio-order', json={'order': [f'k{i}' for i in range(41)]})
        assert r.status_code == 422


# Workshop builds
class TestWorkshopBuilds:
    def test_list(self, client):
        r = client.get(f'{BASE_URL}/api/workshop/builds')
        assert r.status_code == 200
        data = r.json()
        assert isinstance(data, list) and len(data) >= 1
        b = data[0]
        assert 'id' in b and 'project' in b and isinstance(b['part_count'], int)
        assert 'parts' not in b and '_id' not in b

    def test_get_and_material_patch_roundtrip(self, client):
        bid = client.get(f'{BASE_URL}/api/workshop/builds').json()[0]['id']
        doc = client.get(f'{BASE_URL}/api/workshop/builds/{bid}').json()
        p = doc['parts'][0]
        orig = p['material']
        r = client.patch(f'{BASE_URL}/api/workshop/builds/{bid}/parts/{p["id"]}', json={'material': 'TEST_walnut'})
        assert r.status_code == 200
        assert next(x for x in r.json()['parts'] if x['id'] == p['id'])['material'] == 'TEST_walnut'
        got = client.get(f'{BASE_URL}/api/workshop/builds/{bid}').json()
        assert next(x for x in got['parts'] if x['id'] == p['id'])['material'] == 'TEST_walnut'
        # restore
        r = client.patch(f'{BASE_URL}/api/workshop/builds/{bid}/parts/{p["id"]}', json={'material': orig})
        assert r.status_code == 200

    def test_404s(self, client):
        assert client.get(f'{BASE_URL}/api/workshop/builds/nope').status_code == 404
        bid = client.get(f'{BASE_URL}/api/workshop/builds').json()[0]['id']
        assert client.patch(f'{BASE_URL}/api/workshop/builds/{bid}/parts/p999', json={'material': 'x'}).status_code == 404

    def test_bad_size_422(self, client):
        bid = client.get(f'{BASE_URL}/api/workshop/builds').json()[0]['id']
        r = client.patch(f'{BASE_URL}/api/workshop/builds/{bid}/parts/p1', json={'size': [1, 2]})
        assert r.status_code == 422
