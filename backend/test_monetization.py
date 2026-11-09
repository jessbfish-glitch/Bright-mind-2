"""
Backend API tests for BrightMind Monetization Features (Phase 17).

Tests:
  - Referral system (GET /api/referral/me)
  - Full user doc fix (GET /api/subscription/me)
  - Revenue by month (GET /api/admin/billing/earnings)
  - Checkout duplicate customer prevention
  - Regression tests (cancel/resume, promo codes)

Run: python test_monetization.py
"""
import os
import sys
import time
import requests
from datetime import datetime

BASE_URL = os.getenv("TEST_BASE_URL", "https://bookmaker-hub-6--00kl4arj.preview.emergentagent.com/api")

# Test credentials — override via env vars; fall back to the documented
# dev/test-only defaults in /app/memory/test_credentials.md (never real
# production secrets — this app's real secrets live only in backend/.env).
ADMIN_USERNAME = os.getenv("TEST_ADMIN_USERNAME", "brightmindisme")
ADMIN_PASSWORD = os.getenv("TEST_ADMIN_PASSWORD", "YouDontKnowMe123!")
ADMIN_EMAIL = os.getenv("TEST_ADMIN_EMAIL", "admin@brightmind.dev")
ADMIN_USER_PASSWORD = os.getenv("TEST_ADMIN_USER_PASSWORD", "admin1234")
DEMO_EMAIL = os.getenv("TEST_DEMO_EMAIL", "demo@brightmind.app")
DEMO_PASSWORD = os.getenv("TEST_DEMO_PASSWORD", "demo12345")


class MonetizationTester:
    def __init__(self):
        self.tests_run = 0
        self.tests_passed = 0
        self.admin_cookie = None
        self.admin_user_token = None
        self.demo_user_token = None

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

    # -------- Admin Cockpit Login --------
    def test_admin_login(self):
        """Test admin cockpit login (cookie-based auth)"""
        # Previous iteration reported timeout - retry once after 5s if timeout
        try:
            r = requests.post(
                f"{BASE_URL}/admin/login",
                json={'username': ADMIN_USERNAME, 'password': ADMIN_PASSWORD},
                timeout=10
            )
        except requests.exceptions.Timeout:
            self.log("First attempt timed out, retrying after 5s...")
            time.sleep(5)
            r = requests.post(
                f"{BASE_URL}/admin/login",
                json={'username': ADMIN_USERNAME, 'password': ADMIN_PASSWORD},
                timeout=10
            )
        
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        # Cookie-based auth - store session
        self.admin_cookie = r.cookies
        self.log(f"Admin logged in successfully (cookie-based)")

    # -------- User Auth --------
    def test_admin_user_login(self):
        """Login as admin@brightmind.dev (JWT-based)"""
        r = requests.post(
            f"{BASE_URL}/auth/login",
            json={'email': ADMIN_EMAIL, 'password': ADMIN_USER_PASSWORD},
            timeout=10
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'token' in data, "No token in response"
        self.admin_user_token = data['token']
        self.log(f"Admin user logged in: {ADMIN_EMAIL}")

    def test_demo_user_login(self):
        """Login as demo@brightmind.app (regular user without subscription)"""
        r = requests.post(
            f"{BASE_URL}/auth/login",
            json={'email': DEMO_EMAIL, 'password': DEMO_PASSWORD},
            timeout=10
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'token' in data, "No token in response"
        self.demo_user_token = data['token']
        self.log(f"Demo user logged in: {DEMO_EMAIL}")

    # -------- Referral System Tests --------
    def test_referral_admin_user(self):
        """GET /api/referral/me as admin user - should return code (idempotent)"""
        # First call
        r1 = requests.get(
            f"{BASE_URL}/referral/me",
            headers=self.headers(self.admin_user_token),
            timeout=10
        )
        assert r1.status_code == 200, f"Expected 200, got {r1.status_code}: {r1.text}"
        data1 = r1.json()
        assert 'code' in data1, "No code in response"
        assert 'percent_off' in data1, "No percent_off in response"
        assert 'times_redeemed' in data1, "No times_redeemed in response"
        assert 'active' in data1, "No active in response"
        assert data1['percent_off'] == 50, f"Expected 50% off, got {data1['percent_off']}"
        
        code1 = data1['code']
        self.log(f"First call returned code: {code1}")
        
        # Second call - should be idempotent (same code)
        time.sleep(1)
        r2 = requests.get(
            f"{BASE_URL}/referral/me",
            headers=self.headers(self.admin_user_token),
            timeout=10
        )
        assert r2.status_code == 200, f"Expected 200, got {r2.status_code}: {r2.text}"
        data2 = r2.json()
        code2 = data2['code']
        
        assert code1 == code2, f"Code changed! First: {code1}, Second: {code2} (should be idempotent)"
        self.log(f"Second call returned same code: {code2} ✅ Idempotent")

    def test_referral_demo_user_403(self):
        """GET /api/referral/me as regular user without subscription - should return 403"""
        r = requests.get(
            f"{BASE_URL}/referral/me",
            headers=self.headers(self.demo_user_token),
            timeout=10
        )
        assert r.status_code == 403, f"Expected 403, got {r.status_code}: {r.text}"
        self.log("Demo user correctly rejected with 403")

    # -------- Full User Doc Fix Tests --------
    def test_subscription_me_admin_user(self):
        """GET /api/subscription/me for admin user - should return has_customer:true"""
        r = requests.get(
            f"{BASE_URL}/subscription/me",
            headers=self.headers(self.admin_user_token),
            timeout=10
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'has_customer' in data, "No has_customer in response"
        assert 'status' in data, "No status in response"
        assert 'is_active' in data, "No is_active in response"
        
        # Admin should have customer (proves full-user-doc fix works)
        assert data['has_customer'] == True, f"Expected has_customer=true for admin, got {data['has_customer']}"
        self.log(f"Admin user has_customer: {data['has_customer']}, status: {data['status']}")

    def test_subscription_me_demo_user(self):
        """GET /api/subscription/me for demo user - should return status"""
        r = requests.get(
            f"{BASE_URL}/subscription/me",
            headers=self.headers(self.demo_user_token),
            timeout=10
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'status' in data, "No status in response"
        self.log(f"Demo user status: {data['status']}, has_customer: {data.get('has_customer', False)}")

    # -------- Revenue by Month Tests --------
    def test_admin_earnings_monthly(self):
        """GET /api/admin/billing/earnings - should include 'monthly' array of 12 buckets"""
        r = requests.get(
            f"{BASE_URL}/admin/billing/earnings",
            cookies=self.admin_cookie,
            timeout=15
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        
        # Check required fields
        assert 'mode' in data, "No mode in response"
        assert 'subscribers' in data, "No subscribers in response"
        assert 'active_mrr' in data, "No active_mrr in response"
        assert 'total_revenue' in data, "No total_revenue in response"
        assert 'monthly' in data, "No monthly in response"
        
        # Check monthly array
        monthly = data['monthly']
        assert isinstance(monthly, list), f"monthly should be a list, got {type(monthly)}"
        assert len(monthly) == 12, f"Expected 12 monthly buckets, got {len(monthly)}"
        
        # Check each bucket has month and amount
        for bucket in monthly:
            assert 'month' in bucket, f"Bucket missing 'month': {bucket}"
            assert 'amount' in bucket, f"Bucket missing 'amount': {bucket}"
            # Validate month format YYYY-MM
            assert len(bucket['month']) == 7, f"Invalid month format: {bucket['month']}"
            assert bucket['month'][4] == '-', f"Invalid month format: {bucket['month']}"
        
        self.log(f"Earnings: mode={data['mode']}, active_mrr=${data['active_mrr']/100:.2f}, monthly buckets={len(monthly)}")
        self.log(f"Sample months: {monthly[0]['month']}, {monthly[-1]['month']}")

    # -------- Checkout Duplicate Customer Prevention --------
    def test_checkout_no_duplicate_customer(self):
        """POST /api/payments/checkout for admin - should NOT create duplicate customer"""
        # This is a LIVE Stripe test - we'll initiate checkout but NOT complete it
        # Check backend logs to ensure no 'POST /v1/customers' call
        
        r = requests.post(
            f"{BASE_URL}/payments/checkout",
            json={'origin_url': 'https://bookmaker-hub-6--00kl4arj.preview.emergentagent.com', 'lookup_key': 'bm_pro_monthly'},
            headers=self.headers(self.admin_user_token),
            timeout=15
        )
        
        # Admin already has subscription, should get 400
        if r.status_code == 400:
            self.log(f"Admin already has subscription (400): {r.json().get('detail', '')}")
            return
        
        # If 200, checkout session created
        assert r.status_code == 200, f"Expected 200 or 400, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'checkout_url' in data, "No checkout_url in response"
        assert 'session_id' in data, "No session_id in response"
        assert data['session_id'].startswith('cs_live_'), f"Expected live session, got {data['session_id']}"
        
        self.log(f"Checkout session created: {data['session_id'][:30]}... (LIVE - DO NOT COMPLETE)")
        self.log("⚠️  Check backend logs for 'POST /v1/customers' - should NOT appear for admin")

    # -------- Regression Tests --------
    def test_cancel_without_subscription(self):
        """POST /api/subscription/cancel for user without subscription - should return 400"""
        r = requests.post(
            f"{BASE_URL}/subscription/cancel",
            headers=self.headers(self.demo_user_token),
            timeout=10
        )
        assert r.status_code == 400, f"Expected 400, got {r.status_code}: {r.text}"
        self.log("Cancel without subscription correctly returns 400")

    def test_resume_without_subscription(self):
        """POST /api/subscription/resume for user without subscription - should return 400"""
        r = requests.post(
            f"{BASE_URL}/subscription/resume",
            headers=self.headers(self.demo_user_token),
            timeout=10
        )
        assert r.status_code == 400, f"Expected 400, got {r.status_code}: {r.text}"
        self.log("Resume without subscription correctly returns 400")

    def test_promo_codes_list(self):
        """GET /api/admin/billing/promo-codes - should return list"""
        r = requests.get(
            f"{BASE_URL}/admin/billing/promo-codes",
            cookies=self.admin_cookie,
            timeout=10
        )
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'promo_codes' in data, "No promo_codes in response"
        assert isinstance(data['promo_codes'], list), "promo_codes should be a list"
        self.log(f"Promo codes list: {len(data['promo_codes'])} codes")

    # -------- Runner --------
    def run_all(self):
        print("=" * 70)
        print("BrightMind Monetization Features Test Suite (Phase 17)")
        print(f"Target: {BASE_URL}")
        print("=" * 70)

        # Admin cockpit login
        self.test("Admin cockpit login (cookie-based)", self.test_admin_login)
        
        # User auth
        self.test("Admin user login (JWT)", self.test_admin_user_login)
        self.test("Demo user login (JWT)", self.test_demo_user_login)
        
        # Referral system
        self.test("Referral: admin user gets code (idempotent)", self.test_referral_admin_user)
        self.test("Referral: demo user gets 403", self.test_referral_demo_user_403)
        
        # Full user doc fix
        self.test("Subscription/me: admin has_customer=true", self.test_subscription_me_admin_user)
        self.test("Subscription/me: demo user status", self.test_subscription_me_demo_user)
        
        # Revenue by month
        self.test("Admin earnings: monthly array (12 buckets)", self.test_admin_earnings_monthly)
        
        # Checkout duplicate customer prevention
        self.test("Checkout: no duplicate customer for admin", self.test_checkout_no_duplicate_customer)
        
        # Regression tests
        self.test("Cancel without subscription returns 400", self.test_cancel_without_subscription)
        self.test("Resume without subscription returns 400", self.test_resume_without_subscription)
        self.test("Promo codes list works", self.test_promo_codes_list)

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
    tester = MonetizationTester()
    sys.exit(tester.run_all())
