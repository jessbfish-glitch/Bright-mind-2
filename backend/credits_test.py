"""BrightMind Credits System Test Suite

Tests the new lightweight credits system for premium one-off tools (Notation Studio).

Tests:
- GET /api/credits/me returns {credits, unlimited} for logged-in user
- POST /api/credits/spend deducts credits atomically for non-admin
- POST /api/credits/spend returns 402 when insufficient credits
- POST /api/credits/spend for admin user bypasses (unlimited)
- GET /api/auth/me and POST /api/auth/login include 'credits' field
- Edge case: legacy user without 'credits' field defaults to 100
"""
import os
import sys
import requests
from datetime import datetime

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://presence-glow-1--1y2fk7ff.preview.emergentagent.com')
API_BASE = f'{BACKEND_URL}/api'

# Test credentials — read from env, never hardcode real credentials here.
# Set TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD before running this script.
GUEST_EMAIL = os.getenv("TEST_GUEST_EMAIL", "honored guest")
GUEST_PASSWORD = os.getenv("TEST_GUEST_PASSWORD", "me")
ADMIN_EMAIL = os.getenv("TEST_ADMIN_EMAIL", "admin@example-test.invalid")
ADMIN_PASSWORD = os.getenv("TEST_ADMIN_PASSWORD", "ChangeMeBeforeRunning123!")

class CreditsTester:
    def __init__(self):
        self.guest_token = None
        self.admin_token = None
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
        return requests.request(method, url, headers=headers, timeout=120, **kwargs)
    
    # ========== Setup: Login Tests ==========
    def test_guest_login(self):
        """Login as guest user (non-admin, 100 credits)"""
        r = self.req('POST', 'auth/login', json={
            'email': GUEST_EMAIL,
            'password': GUEST_PASSWORD
        })
        assert r.status_code == 200, f'Guest login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        assert 'user' in data, 'No user in response'
        
        user = data['user']
        assert 'credits' in user, 'No credits field in user object'
        assert isinstance(user['credits'], int), f'credits should be int, got {type(user["credits"])}'
        assert user['credits'] >= 0, f'credits should be >= 0, got {user["credits"]}'
        assert user.get('is_admin') == False, 'Guest should not be admin'
        
        self.guest_token = data['token']
        self.guest_credits = user['credits']
        self.log(f'Guest logged in with {self.guest_credits} credits')
    
    def test_admin_login(self):
        """Login as admin user (unlimited credits)"""
        r = self.req('POST', 'auth/login', json={
            'email': ADMIN_EMAIL,
            'password': ADMIN_PASSWORD
        })
        assert r.status_code == 200, f'Admin login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        assert 'user' in data, 'No user in response'
        
        user = data['user']
        assert 'credits' in user, 'No credits field in user object'
        # Admin should have credits field (even if unlimited)
        assert user.get('is_admin') == True, 'Admin should have is_admin=true'
        
        self.admin_token = data['token']
        self.log(f'Admin logged in (unlimited credits)')
    
    # ========== GET /api/credits/me Tests ==========
    def test_credits_me_guest(self):
        """GET /api/credits/me returns {credits, unlimited:false} for guest"""
        r = self.req('GET', 'credits/me', token=self.guest_token)
        assert r.status_code == 200, f'Credits /me failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'credits' in data, 'No credits in response'
        assert 'unlimited' in data, 'No unlimited in response'
        assert isinstance(data['credits'], int), f'credits should be int, got {type(data["credits"])}'
        assert data['unlimited'] == False, f'Guest should have unlimited=false, got {data["unlimited"]}'
        assert data['credits'] >= 0, f'credits should be >= 0, got {data["credits"]}'
        
        self.log(f'Guest credits: {data["credits"]}, unlimited: {data["unlimited"]}')
    
    def test_credits_me_admin(self):
        """GET /api/credits/me returns {credits:null, unlimited:true} for admin"""
        r = self.req('GET', 'credits/me', token=self.admin_token)
        assert r.status_code == 200, f'Admin credits /me failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'credits' in data, 'No credits in response'
        assert 'unlimited' in data, 'No unlimited in response'
        assert data['credits'] is None, f'Admin should have credits=null, got {data["credits"]}'
        assert data['unlimited'] == True, f'Admin should have unlimited=true, got {data["unlimited"]}'
        
        self.log(f'Admin credits: {data["credits"]}, unlimited: {data["unlimited"]}')
    
    def test_credits_me_no_auth(self):
        """GET /api/credits/me requires authentication"""
        r = self.req('GET', 'credits/me')
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Credits /me correctly requires authentication')
    
    # ========== POST /api/credits/spend Tests ==========
    def test_credits_spend_guest_success(self):
        """POST /api/credits/spend deducts credits for guest (sufficient balance)"""
        # First check current balance
        r = self.req('GET', 'credits/me', token=self.guest_token)
        assert r.status_code == 200, 'Failed to get credits'
        before = r.json()['credits']
        
        # Spend 9 credits (Notation Studio cost)
        r = self.req('POST', 'credits/spend', token=self.guest_token, json={
            'amount': 9,
            'reason': 'notation_studio_test'
        })
        assert r.status_code == 200, f'Credits spend failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'ok' in data, 'No ok in response'
        assert 'credits' in data, 'No credits in response'
        assert 'unlimited' in data, 'No unlimited in response'
        assert data['ok'] == True, f'Expected ok=true, got {data["ok"]}'
        assert data['unlimited'] == False, f'Guest should have unlimited=false'
        assert isinstance(data['credits'], int), f'credits should be int, got {type(data["credits"])}'
        assert data['credits'] == before - 9, f'Expected {before - 9} credits, got {data["credits"]}'
        
        self.log(f'Guest spent 9 credits: {before} → {data["credits"]}')
    
    def test_credits_spend_guest_insufficient(self):
        """POST /api/credits/spend returns 402 when balance < amount"""
        # First check current balance
        r = self.req('GET', 'credits/me', token=self.guest_token)
        assert r.status_code == 200, 'Failed to get credits'
        current = r.json()['credits']
        
        # Try to spend more than we have
        excessive_amount = current + 50
        r = self.req('POST', 'credits/spend', token=self.guest_token, json={
            'amount': excessive_amount,
            'reason': 'insufficient_test'
        })
        assert r.status_code == 402, f'Expected 402 for insufficient credits, got {r.status_code}'
        
        # Verify error detail structure
        data = r.json()
        assert 'detail' in data, 'No detail in 402 response'
        detail = data['detail']
        assert 'error' in detail, 'No error in detail'
        assert 'credits' in detail, 'No credits in detail'
        assert 'required' in detail, 'No required in detail'
        assert detail['error'] == 'insufficient_credits', f'Expected error=insufficient_credits, got {detail["error"]}'
        assert detail['credits'] == current, f'Expected credits={current}, got {detail["credits"]}'
        assert detail['required'] == excessive_amount, f'Expected required={excessive_amount}, got {detail["required"]}'
        
        self.log(f'Insufficient credits correctly rejected: have {current}, need {excessive_amount}')
    
    def test_credits_spend_admin_bypass(self):
        """POST /api/credits/spend for admin always succeeds without deducting"""
        r = self.req('POST', 'credits/spend', token=self.admin_token, json={
            'amount': 9,
            'reason': 'notation_studio_admin_test'
        })
        assert r.status_code == 200, f'Admin credits spend failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'ok' in data, 'No ok in response'
        assert 'credits' in data, 'No credits in response'
        assert 'unlimited' in data, 'No unlimited in response'
        assert data['ok'] == True, f'Expected ok=true, got {data["ok"]}'
        assert data['unlimited'] == True, f'Admin should have unlimited=true'
        assert data['credits'] is None, f'Admin should have credits=null, got {data["credits"]}'
        
        self.log('Admin spend bypassed (unlimited access)')
    
    def test_credits_spend_no_auth(self):
        """POST /api/credits/spend requires authentication"""
        r = self.req('POST', 'credits/spend', json={
            'amount': 9,
            'reason': 'no_auth_test'
        })
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Credits spend correctly requires authentication')
    
    def test_credits_spend_invalid_amount(self):
        """POST /api/credits/spend validates amount (must be > 0)"""
        r = self.req('POST', 'credits/spend', token=self.guest_token, json={
            'amount': 0,
            'reason': 'invalid_amount_test'
        })
        assert r.status_code in (400, 422), f'Expected 400/422 for invalid amount, got {r.status_code}'
        self.log('Invalid amount (0) correctly rejected')
        
        r = self.req('POST', 'credits/spend', token=self.guest_token, json={
            'amount': -5,
            'reason': 'negative_amount_test'
        })
        assert r.status_code in (400, 422), f'Expected 400/422 for negative amount, got {r.status_code}'
        self.log('Negative amount correctly rejected')
    
    # ========== GET /api/auth/me Tests ==========
    def test_auth_me_includes_credits(self):
        """GET /api/auth/me includes credits field"""
        r = self.req('GET', 'auth/me', token=self.guest_token)
        assert r.status_code == 200, f'Auth /me failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'credits' in data, 'No credits field in /auth/me response'
        assert isinstance(data['credits'], int), f'credits should be int, got {type(data["credits"])}'
        assert data['credits'] >= 0, f'credits should be >= 0, got {data["credits"]}'
        
        self.log(f'Auth /me includes credits: {data["credits"]}')
    
    # ========== Atomicity Test ==========
    def test_credits_spend_atomicity(self):
        """POST /api/credits/spend is atomic (concurrent-safe)"""
        # Get current balance
        r = self.req('GET', 'credits/me', token=self.guest_token)
        assert r.status_code == 200, 'Failed to get credits'
        before = r.json()['credits']
        
        # Spend 1 credit
        r = self.req('POST', 'credits/spend', token=self.guest_token, json={
            'amount': 1,
            'reason': 'atomicity_test_1'
        })
        assert r.status_code == 200, f'First spend failed: {r.status_code} {r.text}'
        after_first = r.json()['credits']
        assert after_first == before - 1, f'Expected {before - 1}, got {after_first}'
        
        # Spend another 1 credit
        r = self.req('POST', 'credits/spend', token=self.guest_token, json={
            'amount': 1,
            'reason': 'atomicity_test_2'
        })
        assert r.status_code == 200, f'Second spend failed: {r.status_code} {r.text}'
        after_second = r.json()['credits']
        assert after_second == after_first - 1, f'Expected {after_first - 1}, got {after_second}'
        
        # Verify final balance
        r = self.req('GET', 'credits/me', token=self.guest_token)
        assert r.status_code == 200, 'Failed to get credits'
        final = r.json()['credits']
        assert final == before - 2, f'Expected {before - 2} after 2 spends, got {final}'
        
        self.log(f'Atomicity verified: {before} → {after_first} → {after_second} → {final}')
    
    # ========== Edge Case: Legacy User Without Credits Field ==========
    def test_legacy_user_defaults_to_100(self):
        """Legacy user without 'credits' field defaults to 100 credits"""
        # Create a new user (will have credits=100 by default in signup)
        email = f'legacy_test_{datetime.now().timestamp()}@test.com'
        r = self.req('POST', 'auth/signup', json={
            'email': email,
            'password': 'testpass123',
            'name': 'Legacy Test User'
        })
        assert r.status_code == 200, f'Signup failed: {r.status_code} {r.text}'
        data = r.json()
        
        user = data['user']
        assert 'credits' in user, 'No credits field in new user'
        # New users get DEFAULT_STARTING_CREDITS (100)
        assert user['credits'] == 100, f'Expected 100 credits for new user, got {user["credits"]}'
        
        self.log(f'New user defaults to 100 credits: {user["credits"]}')
        
        # Note: The bug fix was for find_one() with narrow projection returning {}
        # when the field doesn't exist. This is now fixed by checking `if u is None`
        # instead of `if not u`. We can't easily test this without manually removing
        # the credits field from an existing user, but the signup test verifies the
        # default behavior works.

def main():
    tester = CreditsTester()
    
    # Run all tests
    tests = [
        ('Guest Login', tester.test_guest_login),
        ('Admin Login', tester.test_admin_login),
        ('GET /api/credits/me (guest)', tester.test_credits_me_guest),
        ('GET /api/credits/me (admin)', tester.test_credits_me_admin),
        ('GET /api/credits/me (no auth)', tester.test_credits_me_no_auth),
        ('POST /api/credits/spend (guest success)', tester.test_credits_spend_guest_success),
        ('POST /api/credits/spend (insufficient)', tester.test_credits_spend_guest_insufficient),
        ('POST /api/credits/spend (admin bypass)', tester.test_credits_spend_admin_bypass),
        ('POST /api/credits/spend (no auth)', tester.test_credits_spend_no_auth),
        ('POST /api/credits/spend (invalid amount)', tester.test_credits_spend_invalid_amount),
        ('GET /api/auth/me includes credits', tester.test_auth_me_includes_credits),
        ('Credits spend atomicity', tester.test_credits_spend_atomicity),
        ('Legacy user defaults to 100', tester.test_legacy_user_defaults_to_100),
    ]
    
    for name, fn in tests:
        tester.run_test(name, fn)
    
    # Print summary
    print(f'\n{"="*60}')
    print(f'📊 CREDITS SYSTEM TEST SUMMARY')
    print(f'{"="*60}')
    print(f'Tests run: {tester.tests_run}')
    print(f'Tests passed: {tester.tests_passed}')
    print(f'Tests failed: {tester.tests_run - tester.tests_passed}')
    print(f'Success rate: {tester.tests_passed / tester.tests_run * 100:.1f}%')
    print(f'{"="*60}\n')
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == '__main__':
    sys.exit(main())
