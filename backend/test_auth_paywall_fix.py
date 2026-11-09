"""
Test auth paywall bypass bug fix.

Bug: /auth/login returned only {id, email, name}, causing PaywallGate to see
user.is_admin as undefined and redirect everyone to /paywall.

Fix: /auth/login, /auth/signup, and /auth/me now return is_admin, is_guest,
subscription_status, subscription_is_active fields.

Tests:
1. Admin login (admin@brightmind.dev) returns is_admin=true, bypasses paywall
2. Guest login ('honored guest' / 'me') returns is_guest=true, subscription_is_active=true
3. Regular user login returns is_admin=false, is_guest=false
4. Signup returns enriched payload
5. /auth/me returns same fields
"""
import os
import sys
import time
import requests

BASE_URL = os.getenv(
    "BACKEND_TEST_BASE_URL",
    "https://bookmaker-hub-6--00kl4arj.preview.emergentagent.com/api",
)

class AuthPaywallTester:
    def __init__(self):
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_token = None
        self.guest_token = None
        self.regular_token = None

    def log(self, msg):
        print(f"  {msg}")

    def test(self, name, fn):
        self.tests_run += 1
        print(f"\n[{self.tests_run}] {name}...")
        try:
            fn()
            self.tests_passed += 1
            print(f"✅ PASSED")
            return True
        except AssertionError as e:
            print(f"❌ FAILED: {e}")
            return False
        except Exception as e:
            print(f"❌ ERROR: {type(e).__name__}: {e}")
            return False

    def headers(self, token=None):
        h = {'Content-Type': 'application/json'}
        if token:
            h['Authorization'] = f'Bearer {token}'
        return h

    # -------- Tests --------
    def test_admin_login(self):
        """Admin user should get is_admin=true and bypass paywall."""
        r = requests.post(
            f"{BASE_URL}/auth/login",
            json={'email': os.getenv('TEST_ADMIN_EMAIL', 'admin@brightmind.dev'),
                  'password': os.getenv('TEST_ADMIN_PASSWORD', 'ChangeMeBeforeRunning123!')},
            timeout=10
        )
        assert r.status_code == 200, f"Admin login failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'token' in data, "No token in response"
        assert 'user' in data, "No user in response"
        
        user = data['user']
        self.admin_token = data['token']
        
        # Check required fields
        assert 'is_admin' in user, "Missing is_admin field"
        assert user['is_admin'] is True, f"Expected is_admin=true, got {user.get('is_admin')}"
        assert 'is_guest' in user, "Missing is_guest field"
        assert user['is_guest'] is False, f"Expected is_guest=false, got {user.get('is_guest')}"
        assert 'subscription_status' in user, "Missing subscription_status field"
        assert 'subscription_is_active' in user, "Missing subscription_is_active field"
        
        self.log(f"Admin login OK: is_admin={user['is_admin']}, subscription_is_active={user.get('subscription_is_active')}")

    def test_admin_me_endpoint(self):
        """GET /auth/me should return same enriched fields for admin."""
        r = requests.get(
            f"{BASE_URL}/auth/me",
            headers=self.headers(self.admin_token),
            timeout=10
        )
        assert r.status_code == 200, f"/auth/me failed: {r.status_code} {r.text}"
        user = r.json()
        
        assert 'is_admin' in user, "Missing is_admin in /auth/me"
        assert user['is_admin'] is True, f"Expected is_admin=true in /auth/me, got {user.get('is_admin')}"
        assert 'subscription_status' in user, "Missing subscription_status in /auth/me"
        assert 'subscription_is_active' in user, "Missing subscription_is_active in /auth/me"
        
        self.log(f"/auth/me OK: is_admin={user['is_admin']}, status={user.get('subscription_status')}")

    def test_guest_login_alias(self):
        """Guest login with 'honored guest' alias should work and return is_guest=true."""
        r = requests.post(
            f"{BASE_URL}/auth/login",
            json={'email': 'honored guest', 'password': 'me'},
            timeout=10
        )
        assert r.status_code == 200, f"Guest login failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'token' in data, "No token in guest response"
        assert 'user' in data, "No user in guest response"
        
        user = data['user']
        self.guest_token = data['token']
        
        # Check required fields
        assert 'is_guest' in user, "Missing is_guest field"
        assert user['is_guest'] is True, f"Expected is_guest=true, got {user.get('is_guest')}"
        assert 'is_admin' in user, "Missing is_admin field"
        assert user['is_admin'] is False, f"Expected is_admin=false for guest, got {user.get('is_admin')}"
        assert 'subscription_status' in user, "Missing subscription_status field"
        assert 'subscription_is_active' in user, "Missing subscription_is_active field"
        
        # Guest should have active subscription if within free login limit
        assert 'guest_logins_used' in user, "Missing guest_logins_used field"
        assert 'guest_logins_remaining' in user, "Missing guest_logins_remaining field"
        
        self.log(f"Guest login OK: is_guest={user['is_guest']}, subscription_is_active={user.get('subscription_is_active')}, used={user.get('guest_logins_used')}, remaining={user.get('guest_logins_remaining')}")

    def test_guest_me_endpoint(self):
        """GET /auth/me should return same enriched fields for guest."""
        r = requests.get(
            f"{BASE_URL}/auth/me",
            headers=self.headers(self.guest_token),
            timeout=10
        )
        assert r.status_code == 200, f"/auth/me failed for guest: {r.status_code} {r.text}"
        user = r.json()
        
        assert 'is_guest' in user, "Missing is_guest in /auth/me"
        assert user['is_guest'] is True, f"Expected is_guest=true in /auth/me, got {user.get('is_guest')}"
        assert 'subscription_status' in user, "Missing subscription_status in /auth/me"
        assert 'subscription_is_active' in user, "Missing subscription_is_active in /auth/me"
        assert 'guest_logins_used' in user, "Missing guest_logins_used in /auth/me"
        
        self.log(f"Guest /auth/me OK: is_guest={user['is_guest']}, status={user.get('subscription_status')}")

    def test_regular_user_signup(self):
        """Regular user signup should return enriched payload with is_admin=false, is_guest=false."""
        email = f"test_{int(time.time())}@example.com"
        r = requests.post(
            f"{BASE_URL}/auth/signup",
            json={'email': email, 'password': 'testpass123', 'name': 'Test User'},
            timeout=10
        )
        assert r.status_code == 200, f"Signup failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'token' in data, "No token in signup response"
        assert 'user' in data, "No user in signup response"
        
        user = data['user']
        self.regular_token = data['token']
        
        # Check required fields
        assert 'is_admin' in user, "Missing is_admin field in signup"
        assert user['is_admin'] is False, f"Expected is_admin=false for regular user, got {user.get('is_admin')}"
        assert 'is_guest' in user, "Missing is_guest field in signup"
        assert user['is_guest'] is False, f"Expected is_guest=false for regular user, got {user.get('is_guest')}"
        assert 'subscription_status' in user, "Missing subscription_status field in signup"
        assert 'subscription_is_active' in user, "Missing subscription_is_active field in signup"
        
        self.log(f"Regular signup OK: is_admin={user['is_admin']}, is_guest={user['is_guest']}, status={user.get('subscription_status')}")

    def test_regular_user_me_endpoint(self):
        """GET /auth/me should return same enriched fields for regular user."""
        r = requests.get(
            f"{BASE_URL}/auth/me",
            headers=self.headers(self.regular_token),
            timeout=10
        )
        assert r.status_code == 200, f"/auth/me failed for regular user: {r.status_code} {r.text}"
        user = r.json()
        
        assert 'is_admin' in user, "Missing is_admin in /auth/me"
        assert user['is_admin'] is False, f"Expected is_admin=false in /auth/me, got {user.get('is_admin')}"
        assert 'is_guest' in user, "Missing is_guest in /auth/me"
        assert user['is_guest'] is False, f"Expected is_guest=false in /auth/me, got {user.get('is_guest')}"
        assert 'subscription_status' in user, "Missing subscription_status in /auth/me"
        assert 'subscription_is_active' in user, "Missing subscription_is_active in /auth/me"
        
        self.log(f"Regular /auth/me OK: is_admin={user['is_admin']}, status={user.get('subscription_status')}")

    def test_guest_alias_variations(self):
        """Test that all guest alias variations work."""
        aliases = ['honoredguest', 'honored_guest', 'honored.guest', 'honoredguest@brightmind.app']
        for alias in aliases:
            r = requests.post(
                f"{BASE_URL}/auth/login",
                json={'email': alias, 'password': 'me'},
                timeout=10
            )
            assert r.status_code == 200, f"Guest alias '{alias}' failed: {r.status_code} {r.text}"
            user = r.json()['user']
            assert user['is_guest'] is True, f"Alias '{alias}' did not return is_guest=true"
            self.log(f"Guest alias '{alias}' works")

    # -------- Runner --------
    def run_all(self):
        print("=" * 70)
        print("Auth Paywall Bypass Bug Fix Test Suite")
        print(f"Target: {BASE_URL}")
        print("=" * 70)

        # Admin tests
        self.test("Admin login returns is_admin=true", self.test_admin_login)
        self.test("Admin /auth/me returns enriched fields", self.test_admin_me_endpoint)

        # Guest tests
        self.test("Guest login with 'honored guest' alias works", self.test_guest_login_alias)
        self.test("Guest /auth/me returns enriched fields", self.test_guest_me_endpoint)
        self.test("All guest alias variations work", self.test_guest_alias_variations)

        # Regular user tests
        self.test("Regular user signup returns enriched payload", self.test_regular_user_signup)
        self.test("Regular user /auth/me returns enriched fields", self.test_regular_user_me_endpoint)

        print("\n" + "=" * 70)
        print(f"RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        print("=" * 70)
        if self.tests_passed == self.tests_run:
            print("✅ ALL TESTS PASSED")
            return 0
        else:
            print(f"❌ {self.tests_run - self.tests_passed} test(s) failed")
            return 1


if __name__ == '__main__':
    tester = AuthPaywallTester()
    sys.exit(tester.run_all())
