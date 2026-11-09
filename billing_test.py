"""BrightMind Billing & Subscription Test Suite (Phase 17 - Monetization)

Tests the 3 new monetization features:
1. Admin Earnings Dashboard
2. Promo Code management
3. User self-serve Billing/Manage-subscription page
"""
import os
import sys
import requests

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://bookmaker-hub-6--00kl4arj.preview.emergentagent.com')
API_BASE = f'{BACKEND_URL}/api'

# Test credentials
ADMIN_USERNAME = 'brightmindisme'
ADMIN_PASSWORD = 'YouDontKnowMe123!'
ADMIN_USER_EMAIL = 'admin@brightmind.dev'
ADMIN_USER_PASSWORD = 'admin1234'
TEST_USER_EMAIL = 'demo@brightmind.app'
TEST_USER_PASSWORD = 'demo12345'

class BillingTester:
    def __init__(self):
        self.admin_token = None
        self.admin_user_token = None
        self.user_token = None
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
    
    # ========== Setup ==========
    def test_admin_login(self):
        """Login as admin cockpit user"""
        r = self.req('POST', 'admin/login', json={
            'username': ADMIN_USERNAME,
            'password': ADMIN_PASSWORD
        })
        assert r.status_code == 200, f'Admin login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        self.admin_token = data['token']
        self.log(f'Admin cockpit logged in: {ADMIN_USERNAME}')
    
    def test_admin_user_login(self):
        """Login as admin user (for /billing page test)"""
        r = self.req('POST', 'auth/login', json={
            'email': ADMIN_USER_EMAIL,
            'password': ADMIN_USER_PASSWORD
        })
        assert r.status_code == 200, f'Admin user login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        self.admin_user_token = data['token']
        self.log(f'Admin user logged in: {ADMIN_USER_EMAIL}')
    
    def test_regular_user_login(self):
        """Login as regular user"""
        r = self.req('POST', 'auth/login', json={
            'email': TEST_USER_EMAIL,
            'password': TEST_USER_PASSWORD
        })
        assert r.status_code == 200, f'User login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        self.user_token = data['token']
        self.log(f'Regular user logged in: {TEST_USER_EMAIL}')
    
    # ========== Admin Earnings Dashboard Tests ==========
    def test_admin_billing_earnings_no_auth(self):
        """GET /api/admin/billing/earnings requires admin token"""
        r = self.req('GET', 'admin/billing/earnings')
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.log('Admin billing earnings correctly requires auth')
    
    def test_admin_billing_earnings_with_auth(self):
        """GET /api/admin/billing/earnings returns earnings data"""
        r = self.req('GET', 'admin/billing/earnings', token=self.admin_token)
        assert r.status_code == 200, f'Admin billing earnings failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'mode' in data, 'No mode in response'
        assert 'subscribers' in data, 'No subscribers in response'
        assert 'active_mrr' in data, 'No active_mrr in response'
        assert 'trial_mrr' in data, 'No trial_mrr in response'
        assert 'total_revenue' in data, 'No total_revenue in response'
        assert 'recent_payments' in data, 'No recent_payments in response'
        assert 'total_users' in data, 'No total_users in response'
        
        # Verify mode is 'live'
        assert data['mode'] == 'live', f'Expected mode=live, got {data["mode"]}'
        
        # Verify subscribers structure
        subs = data['subscribers']
        assert 'trialing' in subs, 'No trialing count'
        assert 'active' in subs, 'No active count'
        assert 'past_due' in subs, 'No past_due count'
        assert 'canceled' in subs, 'No canceled count'
        
        self.log(f'✅ Earnings: mode={data["mode"]}, active={subs["active"]}, trialing={subs["trialing"]}, total_users={data["total_users"]}, active_mrr=${data["active_mrr"]/100:.2f}, total_revenue=${data["total_revenue"]/100:.2f}')
    
    # ========== Promo Code Management Tests ==========
    def test_admin_promo_codes_no_auth(self):
        """GET /api/admin/billing/promo-codes requires admin token"""
        r = self.req('GET', 'admin/billing/promo-codes')
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.log('Admin promo codes correctly requires auth')
    
    def test_admin_promo_codes_list(self):
        """GET /api/admin/billing/promo-codes returns list with existing QA codes"""
        r = self.req('GET', 'admin/billing/promo-codes', token=self.admin_token)
        assert r.status_code == 200, f'Admin promo codes list failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'promo_codes' in data, 'No promo_codes in response'
        codes = data['promo_codes']
        assert isinstance(codes, list), 'promo_codes should be a list'
        
        # Check for existing QA codes
        code_names = [c['code'] for c in codes]
        self.log(f'✅ Found {len(codes)} promo codes: {code_names}')
        
        # Verify structure of first code if any exist
        if len(codes) > 0:
            code = codes[0]
            assert 'id' in code, 'Code missing id'
            assert 'code' in code, 'Code missing code'
            assert 'active' in code, 'Code missing active'
            assert 'times_redeemed' in code, 'Code missing times_redeemed'
            assert 'coupon' in code, 'Code missing coupon'
            
            coupon = code['coupon']
            # Should have either percent_off or amount_off
            has_discount = coupon.get('percent_off') is not None or coupon.get('amount_off') is not None
            assert has_discount, 'Coupon should have percent_off or amount_off'
            
            # Log first code details
            if coupon.get('percent_off'):
                self.log(f'  Example code: {code["code"]} - {coupon["percent_off"]}% off, {code["times_redeemed"]} uses, active={code["active"]}')
            else:
                self.log(f'  Example code: {code["code"]} - ${coupon["amount_off"]/100:.2f} off, {code["times_redeemed"]} uses, active={code["active"]}')
    
    def test_admin_promo_code_create_and_deactivate(self):
        """POST /api/admin/billing/promo-codes creates ONE test code and immediately deactivates it"""
        # CRITICAL: This is LIVE Stripe - create max ONE code and deactivate immediately
        
        # Create ONE test code
        r = self.req('POST', 'admin/billing/promo-codes', token=self.admin_token, json={
            'code': 'TESTAGENT1',
            'discount_type': 'percent',
            'value': 10,
            'duration': 'once',
            'max_redemptions': 1
        })
        assert r.status_code == 200, f'Create promo code failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'id' in data, 'No id in created code'
        assert 'code' in data, 'No code in created code'
        assert data['code'] == 'TESTAGENT1', f'Expected TESTAGENT1, got {data["code"]}'
        assert data['active'] == True, 'Code should be active initially'
        
        promo_id = data['id']
        self.log(f'Created test promo code: {data["code"]} (id={promo_id})')
        
        # IMMEDIATELY deactivate it
        r = self.req('POST', f'admin/billing/promo-codes/{promo_id}/toggle', token=self.admin_token, json={
            'active': False
        })
        assert r.status_code == 200, f'Deactivate promo code failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert data['active'] == False, 'Code should be inactive after toggle'
        self.log(f'✅ CRITICAL: Test promo code TESTAGENT1 deactivated immediately (LIVE Stripe safety)')
    
    # ========== User Subscription Tests ==========
    def test_subscription_me_no_auth(self):
        """GET /api/subscription/me requires authentication"""
        r = self.req('GET', 'subscription/me')
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.log('Subscription /me correctly requires auth')
    
    def test_subscription_me_with_auth(self):
        """GET /api/subscription/me returns subscription status"""
        r = self.req('GET', 'subscription/me', token=self.user_token)
        assert r.status_code == 200, f'Subscription /me failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'status' in data, 'No status in response'
        assert 'trial_end' in data, 'No trial_end in response'
        assert 'current_period_end' in data, 'No current_period_end in response'
        assert 'cancel_at_period_end' in data, 'No cancel_at_period_end in response'
        assert 'has_customer' in data, 'No has_customer in response'
        assert 'is_active' in data, 'No is_active in response'
        
        self.log(f'✅ Subscription status: {data["status"]}, is_active={data["is_active"]}, has_customer={data["has_customer"]}')
    
    def test_subscription_cancel_no_subscription(self):
        """POST /api/subscription/cancel returns 400 for users without subscription"""
        r = self.req('POST', 'subscription/cancel', token=self.user_token, json={})
        # Should return 400 'No active subscription to cancel'
        assert r.status_code == 400, f'Expected 400, got {r.status_code}'
        assert 'no active subscription' in r.text.lower() or 'no subscription' in r.text.lower(), 'Should mention no subscription'
        self.log('✅ Subscription cancel correctly returns 400 for users without subscription')
    
    def test_subscription_resume_no_subscription(self):
        """POST /api/subscription/resume returns 400 for users without subscription"""
        r = self.req('POST', 'subscription/resume', token=self.user_token, json={})
        # Should return 400 'No subscription to resume'
        assert r.status_code == 400, f'Expected 400, got {r.status_code}'
        assert 'no subscription' in r.text.lower(), 'Should mention no subscription'
        self.log('✅ Subscription resume correctly returns 400 for users without subscription')
    
    def test_payments_checkout_returns_session(self):
        """POST /api/payments/checkout returns checkout session (DO NOT complete)"""
        r = self.req('POST', 'payments/checkout', token=self.user_token, json={
            'origin_url': BACKEND_URL,
            'lookup_key': 'bm_pro_monthly'
        })
        
        # If user already has active subscription, expect 400
        if r.status_code == 400:
            if 'already have an active subscription' in r.text.lower():
                self.log('⚠️  User already has active subscription, skipping checkout test')
                return
            else:
                raise AssertionError(f'Unexpected 400 error: {r.text}')
        
        assert r.status_code == 200, f'Checkout failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'checkout_url' in data, 'No checkout_url in response'
        assert 'session_id' in data, 'No session_id in response'
        
        # Verify checkout URL is live Stripe
        assert 'checkout.stripe.com' in data['checkout_url'], 'Should be Stripe checkout URL'
        assert data['session_id'].startswith('cs_live_'), f'Expected cs_live_ session, got {data["session_id"]}'
        
        self.log(f'✅ Checkout session created: {data["session_id"]} (DO NOT COMPLETE - LIVE PAYMENTS)')
    
    # ========== Regression: Existing Auth Flows ==========
    def test_regression_guest_login(self):
        """Regression: Guest login still works"""
        r = self.req('POST', 'auth/login', json={
            'email': 'honored guest',
            'password': 'me'
        })
        assert r.status_code == 200, f'Guest login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        assert 'user' in data, 'No user in response'
        assert data['user'].get('is_guest') == True, 'Should be guest user'
        self.log('✅ Regression: Guest login works')
    
    def run_all_tests(self):
        """Run all billing tests"""
        self.log('=' * 70)
        self.log('BrightMind Billing & Subscription Test Suite (Phase 17)')
        self.log(f'Backend URL: {BACKEND_URL}')
        self.log('=' * 70)
        
        # Setup
        self.log('\n🔐 Setup: Login...')
        self.run_test('Admin cockpit login', self.test_admin_login)
        if not self.admin_token:
            self.log('❌ Cannot proceed without admin token', 'ERROR')
            return False
        self.run_test('Admin user login', self.test_admin_user_login)
        self.run_test('Regular user login', self.test_regular_user_login)
        
        # Admin Earnings Dashboard
        self.log('\n💰 Testing Admin Earnings Dashboard...')
        self.run_test('Admin earnings - no auth (401)', self.test_admin_billing_earnings_no_auth)
        self.run_test('Admin earnings - with auth', self.test_admin_billing_earnings_with_auth)
        
        # Promo Code Management
        self.log('\n🎟️  Testing Promo Code Management...')
        self.run_test('Admin promo codes - no auth (401)', self.test_admin_promo_codes_no_auth)
        self.run_test('Admin promo codes - list', self.test_admin_promo_codes_list)
        self.run_test('Admin promo code - create ONE and deactivate (LIVE Stripe)', self.test_admin_promo_code_create_and_deactivate)
        
        # User Subscription
        self.log('\n💳 Testing User Subscription...')
        self.run_test('Subscription /me - no auth (401)', self.test_subscription_me_no_auth)
        self.run_test('Subscription /me - with auth', self.test_subscription_me_with_auth)
        self.run_test('Subscription cancel - no subscription (400)', self.test_subscription_cancel_no_subscription)
        self.run_test('Subscription resume - no subscription (400)', self.test_subscription_resume_no_subscription)
        self.run_test('Payments checkout - returns session (DO NOT complete)', self.test_payments_checkout_returns_session)
        
        # Regression
        self.log('\n🔄 Testing Regression: Existing Auth Flows...')
        self.run_test('Regression: Guest login', self.test_regression_guest_login)
        
        # Summary
        self.log('=' * 70)
        self.log(f'📊 RESULTS: {self.tests_passed}/{self.tests_run} tests passed')
        self.log('=' * 70)
        
        return self.tests_passed == self.tests_run

def main():
    tester = BillingTester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == '__main__':
    sys.exit(main())
