"""BrightMind Backend Test - Iteration 30 (Voice + Password Reset)

Tests for Phase 7B visual redesign backend regressions:
- POST /api/voice/speak (returns audio/mpeg)
- POST /api/auth/forgot-password (returns 200)
"""
import os
import sys
import requests

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://bookmaker-hub-6--00kl4arj.preview.emergentagent.com')
API_BASE = f'{BACKEND_URL}/api'

# Test credentials
ADMIN_EMAIL = 'admin@brightmind.dev'
ADMIN_EMAIL_PASSWORD = 'BrightMind2026!'

class Iteration30Tester:
    def __init__(self):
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
    
    def test_login(self):
        """Login to get auth token"""
        r = self.req('POST', 'auth/login', json={
            'email': ADMIN_EMAIL,
            'password': ADMIN_EMAIL_PASSWORD
        })
        assert r.status_code == 200, f'Login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        self.user_token = data['token']
        self.log(f'Logged in as {ADMIN_EMAIL}')
    
    def test_voice_speak_no_auth(self):
        """POST /api/voice/speak requires authentication"""
        r = self.req('POST', 'voice/speak', json={'text': 'Hello there'})
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Voice speak correctly requires authentication')
    
    def test_voice_speak_with_auth(self):
        """POST /api/voice/speak returns audio/mpeg with valid auth"""
        r = self.req('POST', 'voice/speak', token=self.user_token, json={
            'text': 'Hello there',
            'voice': 'sage',
            'speed': 1.0
        })
        assert r.status_code == 200, f'Voice speak failed: {r.status_code} {r.text}'
        
        # Verify content type
        content_type = r.headers.get('Content-Type', '')
        assert 'audio/mpeg' in content_type or 'audio/mp3' in content_type, f'Expected audio/mpeg, got {content_type}'
        
        # Verify non-trivial byte size
        content_length = len(r.content)
        assert content_length > 1000, f'Audio too small: {content_length} bytes (expected > 1000)'
        
        self.log(f'Voice speak: returned {content_length} bytes of audio/mpeg ✓')
    
    def test_voice_speak_empty_text(self):
        """POST /api/voice/speak with empty text returns 400"""
        r = self.req('POST', 'voice/speak', token=self.user_token, json={'text': ''})
        assert r.status_code == 400, f'Expected 400 for empty text, got {r.status_code}'
        self.log('Voice speak correctly rejects empty text')
    
    def test_forgot_password_valid_email(self):
        """POST /api/auth/forgot-password with valid email returns 200"""
        r = self.req('POST', 'auth/forgot-password', json={'email': ADMIN_EMAIL})
        assert r.status_code == 200, f'Forgot password failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify response structure
        assert 'ok' in data, 'No ok field in response'
        assert 'message' in data, 'No message field in response'
        assert data['ok'] == True, 'ok should be True'
        
        # May include dev_reset_link if SendGrid not configured
        if 'dev_reset_link' in data:
            self.log(f'Forgot password: dev mode, link returned')
        else:
            self.log('Forgot password: production mode, email sent')
    
    def test_forgot_password_unknown_email(self):
        """POST /api/auth/forgot-password with unknown email returns generic 200 (no email enumeration)"""
        r = self.req('POST', 'auth/forgot-password', json={'email': 'nonexistent@example.com'})
        assert r.status_code == 200, f'Expected 200 (generic response), got {r.status_code}'
        data = r.json()
        
        # Should return same generic message regardless of whether email exists
        assert 'ok' in data, 'No ok field in response'
        assert data['ok'] == True, 'ok should be True'
        self.log('Forgot password: correctly returns generic response for unknown email (no enumeration)')
    
    def run_all_tests(self):
        """Run all tests"""
        self.log('=' * 70)
        self.log('🧪 BrightMind Backend Test - Iteration 30 (Voice + Password Reset)')
        self.log('=' * 70)
        
        # Login first
        self.run_test('Login', self.test_login)
        
        if not self.user_token:
            self.log('⚠️  WARNING: Could not login, skipping authenticated tests', 'WARN')
        
        # Voice Service Tests
        self.log('\n🎙️ Testing Voice Service (Phase 7B - Companion Voice Mode)...')
        self.run_test('Voice speak - requires auth (401)', self.test_voice_speak_no_auth)
        if self.user_token:
            self.run_test('Voice speak - with auth (returns audio/mpeg)', self.test_voice_speak_with_auth)
            self.run_test('Voice speak - empty text (400)', self.test_voice_speak_empty_text)
        
        # Password Reset Tests
        self.log('\n🔐 Testing Password Reset (Forgot Password Flow)...')
        self.run_test('Forgot password - valid email (200)', self.test_forgot_password_valid_email)
        self.run_test('Forgot password - unknown email (generic 200, no enumeration)', self.test_forgot_password_unknown_email)
        
        # Summary
        self.log('=' * 70)
        self.log(f'📊 RESULTS: {self.tests_passed}/{self.tests_run} tests passed')
        self.log('=' * 70)
        
        return self.tests_passed == self.tests_run

def main():
    tester = Iteration30Tester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == '__main__':
    sys.exit(main())
