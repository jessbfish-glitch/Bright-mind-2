"""Regression: workshop build share links (public view, turn off) + subject-chat saving to history."""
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


@pytest.fixture(scope='module')
def build_id(client):
    builds = client.get(f'{BASE_URL}/api/workshop/builds').json()
    if not builds:
        pytest.skip('no saved builds')
    return builds[0]['id']


# Workshop share
class TestWorkshopShare:
    def test_share_public_unshare(self, client, build_id):
        r = client.post(f'{BASE_URL}/api/workshop/builds/{build_id}/share')
        assert r.status_code == 200
        token = r.json()['token']
        assert isinstance(token, str) and len(token) >= 16
        # idempotent
        r2 = client.post(f'{BASE_URL}/api/workshop/builds/{build_id}/share')
        assert r2.json()['token'] == token
        # public, no auth
        pub = requests.get(f'{BASE_URL}/api/workshop/shared/{token}')
        assert pub.status_code == 200
        d = pub.json()
        assert 'parts' in d and 'project' in d
        for k in ('user_id', 'share_token', '_id', 'id', 'description'):
            assert k not in d
        # turn off
        off = client.delete(f'{BASE_URL}/api/workshop/builds/{build_id}/share')
        assert off.status_code == 200
        assert requests.get(f'{BASE_URL}/api/workshop/shared/{token}').status_code == 404
        # new share gives a new token
        r3 = client.post(f'{BASE_URL}/api/workshop/builds/{build_id}/share')
        assert r3.json()['token'] != token
        client.delete(f'{BASE_URL}/api/workshop/builds/{build_id}/share')

    def test_share_unknown_build(self, client):
        assert client.post(f'{BASE_URL}/api/workshop/builds/nope-xyz/share').status_code == 404
        assert client.delete(f'{BASE_URL}/api/workshop/builds/nope-xyz/share').status_code == 404

    def test_share_unauth(self, build_id):
        assert requests.post(f'{BASE_URL}/api/workshop/builds/{build_id}/share').status_code in (401, 403)

    def test_shared_bad_token(self):
        assert requests.get(f'{BASE_URL}/api/workshop/shared/doesnotexist').status_code == 404


# Subject chat -> history
class TestSubjectChat:
    def test_saves_and_reuses_conversation(self, client):
        body = {'user_message': 'TEST_ In one sentence, what is a career path?', 'subject_type': 'career',
                'subject_label': 'TEST_Career Paths', 'subject_context': 'Testing', 'messages': []}
        r = client.post(f'{BASE_URL}/api/subject-chat', json=body, timeout=120)
        assert r.status_code == 200, r.text
        d = r.json()
        assert d['assistant_message'] and d['conversation_id']
        cid = d['conversation_id']
        body2 = {**body, 'user_message': 'TEST_ And one more sentence?', 'conversation_id': cid,
                 'messages': [{'role': 'user', 'text': body['user_message']},
                              {'role': 'assistant', 'text': d['assistant_message']}]}
        r2 = client.post(f'{BASE_URL}/api/subject-chat', json=body2, timeout=120)
        assert r2.status_code == 200, r2.text
        assert r2.json()['conversation_id'] == cid
        conv = client.get(f'{BASE_URL}/api/conversations/{cid}')
        assert conv.status_code == 200, conv.text
        cj = conv.json()
        msgs = cj.get('messages') or []
        if not msgs:
            m = client.get(f'{BASE_URL}/api/conversations/{cid}/messages')
            msgs = m.json() if m.status_code == 200 else []
        assert len(msgs) == 4, msgs
        client.delete(f'{BASE_URL}/api/conversations/{cid}')

    def test_validation(self, client):
        r = client.post(f'{BASE_URL}/api/subject-chat', json={'user_message': ' ', 'subject_type': 'x', 'subject_label': 'y'})
        assert r.status_code == 400
