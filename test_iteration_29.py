"""
Focused backend test for iteration 29 - Lux Autumnal redesign + Voice Mode
Tests:
  - Auth: login with admin@brightmind.dev
  - Voice TTS endpoint
  - Basic conversation creation
"""
import requests
import sys
import time

BASE_URL = "https://presence-glow-1--1y2fk7ff.preview.emergentagent.com/api"

# Test credentials from review request
TEST_EMAIL = "admin@brightmind.dev"
TEST_PASSWORD_1 = "BrightMind2026!"  # From review request
TEST_PASSWORD_2 = "admin1234"  # From test_credentials.md

class QuickTester:
    def __init__(self):
        self.tests_run = 0
        self.tests_passed = 0
        self.token = None
        self.user_id = None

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

    def test_login(self):
        """Try login with both possible passwords"""
        # Try first password
        r = requests.post(f"{BASE_URL}/auth/login", 
                         json={'email': TEST_EMAIL, 'password': TEST_PASSWORD_1}, 
                         timeout=10)
        if r.status_code == 200:
            data = r.json()
            assert 'token' in data, "No token in response"
            self.token = data['token']
            self.user_id = data['user']['id']
            self.log(f"Logged in with password 1 (id={self.user_id})")
            return
        
        # Try second password
        r = requests.post(f"{BASE_URL}/auth/login", 
                         json={'email': TEST_EMAIL, 'password': TEST_PASSWORD_2}, 
                         timeout=10)
        assert r.status_code == 200, f"Login failed with both passwords: {r.status_code} {r.text}"
        data = r.json()
        assert 'token' in data, "No token in response"
        self.token = data['token']
        self.user_id = data['user']['id']
        self.log(f"Logged in with password 2 (id={self.user_id})")

    def test_auth_me(self):
        """Test /api/auth/me endpoint"""
        r = requests.get(f"{BASE_URL}/auth/me", headers=self.headers(self.token), timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert data['id'] == self.user_id, "User ID mismatch"
        self.log(f"GET /auth/me returned correct user")

    def test_voice_speak(self):
        """Test POST /api/voice/speak returns audio/mpeg"""
        r = requests.post(f"{BASE_URL}/voice/speak",
                         json={'text': 'Hello there, this is a test.'},
                         headers=self.headers(self.token), timeout=30)
        assert r.status_code == 200, f"Voice speak failed: {r.status_code} {r.text}"
        assert r.headers.get('content-type') == 'audio/mpeg', f"Wrong content-type: {r.headers.get('content-type')}"
        assert len(r.content) > 1000, f"Audio too small: {len(r.content)} bytes"
        self.log(f"Voice speak returned {len(r.content)} bytes of audio/mpeg")

    def test_create_conversation(self):
        """Test conversation creation"""
        r = requests.post(f"{BASE_URL}/conversations", 
                         json={'title': 'Test Conv Iteration 29'}, 
                         headers=self.headers(self.token), timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'id' in data, "No conversation id"
        self.conv_id = data['id']
        self.log(f"Created conversation: {self.conv_id}")

    def test_chat(self):
        """Test basic chat"""
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_id}/chat",
                         json={'text': 'Hello, how are you?', 'model': 'gpt-5.1'},
                         headers=self.headers(self.token), timeout=60)
        assert r.status_code == 200, f"Chat failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'assistant' in data, "No assistant in response"
        assert 'text' in data['assistant'], "No text in assistant response"
        self.log(f"Chat reply: {data['assistant']['text'][:80]}...")

    def run_all(self):
        print("=" * 60)
        print("BrightMind Iteration 29 Quick Backend Test")
        print(f"Target: {BASE_URL}")
        print("=" * 60)

        self.test("Login with admin@brightmind.dev", self.test_login)
        self.test("GET /auth/me", self.test_auth_me)
        self.test("Voice speak: returns audio/mpeg", self.test_voice_speak)
        self.test("Create conversation", self.test_create_conversation)
        self.test("Basic chat", self.test_chat)

        print("\n" + "=" * 60)
        print(f"RESULTS: {self.tests_passed}/{self.tests_run} tests passed")
        print("=" * 60)
        if self.tests_passed == self.tests_run:
            print("✅ ALL TESTS PASSED")
            return 0
        else:
            print(f"❌ {self.tests_run - self.tests_passed} test(s) failed")
            return 1


if __name__ == '__main__':
    tester = QuickTester()
    sys.exit(tester.run_all())
