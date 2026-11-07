"""BrightMind Memory Rail & GTKY Backend Test
Tests the backend endpoints that support the Memory Rail & GTKY refactor:
- GET /api/memory (facts)
- GET /api/patterns
- GET /api/checkins
- GET /api/goals
- GET /api/contacts
- GET /api/gtky/profiles
"""
import os
import requests
from datetime import datetime

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://presence-glow-1--1y2fk7ff.preview.emergentagent.com')
API_BASE = f'{BACKEND_URL}/api'

# Test credentials (from test_credentials.md)
TEST_EMAIL = 'jessbefish@gmail.com'
TEST_PASSWORD = 'admin1234'

class MemoryRailTester:
    def __init__(self):
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        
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
        return requests.request(method, url, headers=headers, timeout=30, **kwargs)
    
    def test_login(self):
        """Login to get auth token"""
        r = self.req('POST', 'auth/login', json={
            'email': TEST_EMAIL,
            'password': TEST_PASSWORD
        })
        assert r.status_code == 200, f'Login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        self.token = data['token']
        self.log(f'Logged in as {TEST_EMAIL}')
    
    def test_memory_list(self):
        """GET /api/memory returns facts list"""
        r = self.req('GET', 'memory', token=self.token)
        assert r.status_code == 200, f'Memory list failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'facts' in data, 'No facts in response'
        assert isinstance(data['facts'], list), 'facts should be a list'
        self.log(f'Memory list: {len(data["facts"])} facts')
    
    def test_patterns_list(self):
        """GET /api/patterns returns patterns list"""
        r = self.req('GET', 'patterns', token=self.token)
        assert r.status_code == 200, f'Patterns list failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'patterns' in data, 'No patterns in response'
        assert isinstance(data['patterns'], list), 'patterns should be a list'
        self.log(f'Patterns list: {len(data["patterns"])} patterns')
    
    def test_checkins_list(self):
        """GET /api/checkins returns checkins list"""
        r = self.req('GET', 'checkins', token=self.token)
        assert r.status_code == 200, f'Checkins list failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'checkins' in data, 'No checkins in response'
        assert isinstance(data['checkins'], list), 'checkins should be a list'
        self.log(f'Checkins list: {len(data["checkins"])} checkins')
    
    def test_goals_list(self):
        """GET /api/goals returns goals list"""
        r = self.req('GET', 'goals', token=self.token)
        assert r.status_code == 200, f'Goals list failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'goals' in data, 'No goals in response'
        assert isinstance(data['goals'], list), 'goals should be a list'
        self.log(f'Goals list: {len(data["goals"])} goals')
    
    def test_contacts_list(self):
        """GET /api/contacts returns contacts list"""
        r = self.req('GET', 'contacts', token=self.token)
        assert r.status_code == 200, f'Contacts list failed: {r.status_code} {r.text}'
        data = r.json()
        assert isinstance(data, list), 'contacts should be a list'
        self.log(f'Contacts list: {len(data)} contacts')
    
    def test_gtky_profiles_list(self):
        """GET /api/gtky/profiles returns profiles list"""
        r = self.req('GET', 'gtky/profiles', token=self.token)
        assert r.status_code == 200, f'GTKY profiles list failed: {r.status_code} {r.text}'
        data = r.json()
        assert isinstance(data, list), 'profiles should be a list'
        self.log(f'GTKY profiles list: {len(data)} profiles')
    
    def test_memory_requires_auth(self):
        """GET /api/memory requires authentication"""
        r = self.req('GET', 'memory')
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Memory correctly requires authentication')
    
    def test_patterns_requires_auth(self):
        """GET /api/patterns requires authentication"""
        r = self.req('GET', 'patterns')
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Patterns correctly requires authentication')
    
    def test_checkins_requires_auth(self):
        """GET /api/checkins requires authentication"""
        r = self.req('GET', 'checkins')
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Checkins correctly requires authentication')
    
    def test_goals_requires_auth(self):
        """GET /api/goals requires authentication"""
        r = self.req('GET', 'goals')
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Goals correctly requires authentication')
    
    def test_contacts_requires_auth(self):
        """GET /api/contacts requires authentication"""
        r = self.req('GET', 'contacts')
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Contacts correctly requires authentication')
    
    def test_gtky_requires_auth(self):
        """GET /api/gtky/profiles requires authentication"""
        r = self.req('GET', 'gtky/profiles')
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('GTKY profiles correctly requires authentication')

def main():
    tester = MemoryRailTester()
    
    # Login first
    if not tester.run_test('Login', tester.test_login):
        print('\n❌ Login failed, stopping tests')
        return 1
    
    # Test all endpoints with auth
    tester.run_test('GET /api/memory', tester.test_memory_list)
    tester.run_test('GET /api/patterns', tester.test_patterns_list)
    tester.run_test('GET /api/checkins', tester.test_checkins_list)
    tester.run_test('GET /api/goals', tester.test_goals_list)
    tester.run_test('GET /api/contacts', tester.test_contacts_list)
    tester.run_test('GET /api/gtky/profiles', tester.test_gtky_profiles_list)
    
    # Test auth requirements
    tester.run_test('Memory requires auth', tester.test_memory_requires_auth)
    tester.run_test('Patterns requires auth', tester.test_patterns_requires_auth)
    tester.run_test('Checkins requires auth', tester.test_checkins_requires_auth)
    tester.run_test('Goals requires auth', tester.test_goals_requires_auth)
    tester.run_test('Contacts requires auth', tester.test_contacts_requires_auth)
    tester.run_test('GTKY requires auth', tester.test_gtky_requires_auth)
    
    # Print results
    print(f'\n📊 Tests passed: {tester.tests_passed}/{tester.tests_run}')
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == '__main__':
    import sys
    sys.exit(main())
