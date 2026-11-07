"""BrightMind Phase 16 + Phase 17 Backend Tests

Tests:
- Phase 16: Astrology (Natal Chart + Spirit Quiz)
- Phase 17: Studio Canvas Refinement
"""
import os
import sys
import requests
import random

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://presence-glow-1--1y2fk7ff.preview.emergentagent.com')
API_BASE = f'{BACKEND_URL}/api'

# Test credentials
TEST_USER_EMAIL = 'demo@brightmind.app'
TEST_USER_PASSWORD = 'demo12345'

class Phase16_17_Tester:
    def __init__(self):
        self.user_token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.astro_chart = None
        self.spirit_profile = None
        
    def log(self, msg, level='INFO'):
        print(f'[{level}] {msg}')
        
    def run_test(self, name, fn):
        """Run a single test function"""
        self.tests_run += 1
        self.log(f'\n🔍 Testing: {name}')
        try:
            fn()
            self.tests_passed += 1
            self.log(f'✅ PASSED: {name}', 'PASS')
            return True
        except AssertionError as e:
            self.log(f'❌ FAILED: {name} - {e}', 'FAIL')
            return False
        except Exception as e:
            self.log(f'❌ ERROR: {name} - {e}', 'ERROR')
            return False
    
    def req(self, method, endpoint, token=None, **kwargs):
        """Make request with optional token"""
        url = f'{API_BASE}/{endpoint}'
        headers = kwargs.pop('headers', {})
        if token:
            headers['Authorization'] = f'Bearer {token}'
        return requests.request(method, url, headers=headers, timeout=120, **kwargs)
    
    def test_login(self):
        """Login as test user"""
        r = self.req('POST', 'auth/login', json={
            'email': TEST_USER_EMAIL,
            'password': TEST_USER_PASSWORD
        })
        assert r.status_code == 200, f'Login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in login response'
        self.user_token = data['token']
        self.log(f'Logged in as {TEST_USER_EMAIL}')
    
    # ========== Phase 16: Astrology Tests ==========
    def test_astro_chart_with_city(self):
        """POST /api/astro/chart with city computes natal chart"""
        r = self.req('POST', 'astro/chart', token=self.user_token, json={
            'birth_date': '1990-05-15',
            'birth_time': '14:30',
            'city': 'Nashville, TN'
        })
        assert r.status_code == 200, f'Astro chart failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'sun_sign' in data, 'No sun_sign'
        assert 'moon_sign' in data, 'No moon_sign'
        assert 'rising_sign' in data, 'No rising_sign'
        assert 'planets' in data, 'No planets'
        assert 'houses' in data, 'No houses'
        assert 'aspects' in data, 'No aspects'
        
        # Verify planets
        planets = data['planets']
        assert len(planets) >= 13, f'Expected >= 13 planets, got {len(planets)}'
        
        # Verify houses
        houses = data['houses']
        assert len(houses) == 12, f'Expected 12 houses, got {len(houses)}'
        
        self.astro_chart = data
        self.log(f'Chart: {data["sun_sign"]} Sun, {data["moon_sign"]} Moon, {data["rising_sign"]} Rising')
    
    def test_astro_chart_interpret(self):
        """POST /api/astro/chart/interpret returns deep interpretation"""
        r = self.req('POST', 'astro/chart/interpret', token=self.user_token, json={
            'chart': self.astro_chart,
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Chart interpret failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'interpretation' in data, 'No interpretation'
        text = data['interpretation']
        
        # Verify sections
        required = ['The big three', 'Planet by planet', 'The houses', 'Key aspects', 'What this chart wants you to do']
        missing = [s for s in required if s not in text]
        assert not missing, f'Missing sections: {missing}'
        
        self.log(f'Interpretation: {len(text)} chars, all sections present')
    
    def test_astro_quiz(self):
        """POST /api/astro/quiz with 25 answers returns MBTI + archetypes"""
        answers = [random.randint(0, 3) for _ in range(25)]
        
        r = self.req('POST', 'astro/quiz', token=self.user_token, json={
            'answers': answers
        })
        assert r.status_code == 200, f'Quiz failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'mbti' in data, 'No mbti'
        assert 'primary_archetype' in data, 'No primary_archetype'
        assert 'animal_guide' in data, 'No animal_guide'
        
        mbti = data['mbti']
        assert len(mbti) == 4, f'MBTI should be 4 letters, got {mbti}'
        
        self.spirit_profile = data
        self.log(f'Quiz: {mbti}, {data["primary_archetype"]["name"]}, {data["animal_guide"]["name"]}')
    
    def test_astro_quiz_interpret(self):
        """POST /api/astro/quiz/interpret returns deep interpretation"""
        r = self.req('POST', 'astro/quiz/interpret', token=self.user_token, json={
            'profile': self.spirit_profile,
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Quiz interpret failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'interpretation' in data, 'No interpretation'
        text = data['interpretation']
        
        # Verify sections
        required = ['Your type', 'Your primary archetype', 'Your animal guide', 'How these three layers integrate']
        missing = [s for s in required if s not in text]
        assert not missing, f'Missing sections: {missing}'
        
        self.log(f'Interpretation: {len(text)} chars, all sections present')
    
    # ========== Phase 17: Studio Refine Tests ==========
    def test_studio_refine_no_auth(self):
        """POST /api/studio/refine requires auth"""
        r = self.req('POST', 'studio/refine', json={
            'kind': 'song_poetry',
            'canvas_text': 'Test',
            'messages': [],
            'user_message': 'Test'
        })
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.log('Auth required: 401 ✓')
    
    def test_studio_refine_validation_empty_user_message(self):
        """POST /api/studio/refine returns 400 for empty user_message"""
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': 'song_poetry',
            'canvas_text': 'Test',
            'messages': [],
            'user_message': ''
        })
        assert r.status_code == 400, f'Expected 400, got {r.status_code}'
        self.log('Validation: empty user_message returns 400 ✓')
    
    def test_studio_refine_validation_empty_kind(self):
        """POST /api/studio/refine returns 400 for empty kind"""
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': '',
            'canvas_text': 'Test',
            'messages': [],
            'user_message': 'Test'
        })
        assert r.status_code == 400, f'Expected 400, got {r.status_code}'
        self.log('Validation: empty kind returns 400 ✓')
    
    def test_studio_refine_song_poetry_rewrite(self):
        """POST /api/studio/refine with song_poetry rewrite returns updated_canvas"""
        canvas = """**Autumn Walk**

The leaves fall gently,
Golden and bright."""
        
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': 'song_poetry',
            'canvas_text': canvas,
            'messages': [],
            'user_message': 'Make this darker and more melancholic',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Refine failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'assistant_message' in data, 'No assistant_message'
        assert 'updated_canvas' in data, 'No updated_canvas'
        
        updated = data['updated_canvas']
        assert updated is not None, 'updated_canvas should not be null for rewrite'
        assert updated != canvas, 'updated_canvas should be different'
        
        self.log(f'Rewrite: updated_canvas is non-null and different ({len(updated)} chars)')
    
    def test_studio_refine_star_chart_question(self):
        """POST /api/studio/refine with star_chart question returns null updated_canvas"""
        # Get interpretation first
        r = self.req('POST', 'astro/chart/interpret', token=self.user_token, json={
            'chart': self.astro_chart,
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, 'Failed to get interpretation'
        canvas = r.json()['interpretation']
        
        # Ask a question (no rewrite)
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': 'star_chart',
            'canvas_text': canvas,
            'messages': [],
            'user_message': 'What does my Moon sign mean for relationships?',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Refine failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'assistant_message' in data, 'No assistant_message'
        assert 'updated_canvas' in data, 'No updated_canvas'
        
        updated = data['updated_canvas']
        assert updated is None, 'updated_canvas should be null for question (no rewrite)'
        
        self.log('Question: updated_canvas is null (no rewrite) ✓')
    
    def test_studio_refine_spirit_quiz_question(self):
        """POST /api/studio/refine with spirit_quiz question returns null updated_canvas"""
        # Get interpretation first
        r = self.req('POST', 'astro/quiz/interpret', token=self.user_token, json={
            'profile': self.spirit_profile,
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, 'Failed to get interpretation'
        canvas = r.json()['interpretation']
        
        # Ask a question (no rewrite)
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': 'spirit_quiz',
            'canvas_text': canvas,
            'messages': [],
            'user_message': 'Tell me more about my primary archetype',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Refine failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'assistant_message' in data, 'No assistant_message'
        assert 'updated_canvas' in data, 'No updated_canvas'
        
        updated = data['updated_canvas']
        assert updated is None, 'updated_canvas should be null for question (no rewrite)'
        
        self.log('Question: updated_canvas is null (no rewrite) ✓')
    
    def test_regression_chat(self):
        """Regression: POST /api/conversations/{id}/chat still works"""
        # Create conversation
        r = self.req('POST', 'conversations', token=self.user_token, json={'title': 'Test'})
        assert r.status_code == 200, 'Failed to create conversation'
        conv_id = r.json()['id']
        
        # Send chat message
        r = self.req('POST', f'conversations/{conv_id}/chat', token=self.user_token, json={
            'text': 'Hello, test message',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Chat failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'user' in data, 'No user message'
        assert 'assistant' in data, 'No assistant message'
        assert data['assistant']['text'], 'Assistant message is empty'
        
        self.log(f'Chat works: assistant replied with {len(data["assistant"]["text"])} chars')
    
    def run_all_tests(self):
        """Run all Phase 16 + Phase 17 tests"""
        self.log('=' * 70)
        self.log('BrightMind Phase 16 + Phase 17 Backend Tests')
        self.log(f'Backend URL: {BACKEND_URL}')
        self.log('=' * 70)
        
        # Login
        self.log('\n🔐 Logging in...')
        self.run_test('Login', self.test_login)
        if not self.user_token:
            self.log('❌ Cannot proceed without token', 'ERROR')
            return False
        
        # Phase 16: Astrology
        self.log('\n🌟 Testing Phase 16: Astrology...')
        self.run_test('Astro chart - with city (Swiss Ephemeris + geocoder)', self.test_astro_chart_with_city)
        self.run_test('Astro chart - interpret', self.test_astro_chart_interpret)
        self.run_test('Astro quiz - 25 answers', self.test_astro_quiz)
        self.run_test('Astro quiz - interpret', self.test_astro_quiz_interpret)
        
        # Phase 17: Studio Refine
        self.log('\n✨ Testing Phase 17: Studio Canvas Refinement...')
        self.run_test('Studio refine - requires auth (401)', self.test_studio_refine_no_auth)
        self.run_test('Studio refine - validation: empty user_message (400)', self.test_studio_refine_validation_empty_user_message)
        self.run_test('Studio refine - validation: empty kind (400)', self.test_studio_refine_validation_empty_kind)
        self.run_test('Studio refine - song_poetry rewrite (updated_canvas non-null)', self.test_studio_refine_song_poetry_rewrite)
        self.run_test('Studio refine - star_chart question (updated_canvas null)', self.test_studio_refine_star_chart_question)
        self.run_test('Studio refine - spirit_quiz question (updated_canvas null)', self.test_studio_refine_spirit_quiz_question)
        
        # Regression
        self.log('\n🔄 Testing Regression...')
        self.run_test('Regression - chat endpoint', self.test_regression_chat)
        
        # Summary
        self.log('=' * 70)
        self.log(f'📊 RESULTS: {self.tests_passed}/{self.tests_run} tests passed')
        self.log('=' * 70)
        
        return self.tests_passed == self.tests_run

def main():
    tester = Phase16_17_Tester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == '__main__':
    sys.exit(main())
