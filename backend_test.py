#!/usr/bin/env python3
"""
BrightMind Backend API Tests - Iteration 30
Testing the Crisp Cinematic Cream + Jewel Tones redesign + 3D Companion + Voice Mode
"""
import requests
import sys
from datetime import datetime

# Public endpoint from frontend/.env
BASE_URL = "https://bookmaker-hub-6--00kl4arj.preview.emergentagent.com"

class APITester:
    def __init__(self, base_url=BASE_URL):
        self.base_url = base_url
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.session = requests.Session()

    def run_test(self, name, method, endpoint, expected_status, data=None, files=None, headers=None):
        """Run a single API test"""
        url = f"{self.base_url}{endpoint}"
        req_headers = {'Content-Type': 'application/json'}
        if self.token:
            req_headers['Authorization'] = f'Bearer {self.token}'
        if headers:
            req_headers.update(headers)
        
        if files:
            req_headers.pop('Content-Type', None)  # Let requests set it for multipart

        self.tests_run += 1
        print(f"\n🔍 Testing {name}...")
        
        try:
            if method == 'GET':
                response = self.session.get(url, headers=req_headers)
            elif method == 'POST':
                if files:
                    response = self.session.post(url, files=files, data=data, headers=req_headers)
                else:
                    response = self.session.post(url, json=data, headers=req_headers)
            elif method == 'PATCH':
                response = self.session.patch(url, json=data, headers=req_headers)
            elif method == 'DELETE':
                response = self.session.delete(url, headers=req_headers)

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                print(f"✅ Passed - Status: {response.status_code}")
                try:
                    return True, response.json() if response.content else {}
                except:
                    return True, {}
            else:
                print(f"❌ Failed - Expected {expected_status}, got {response.status_code}")
                try:
                    print(f"   Response: {response.text[:200]}")
                except:
                    pass
                return False, {}

        except Exception as e:
            print(f"❌ Failed - Error: {str(e)}")
            return False, {}

    def test_login(self, email, password):
        """Test login and get token"""
        print(f"\n🔐 Attempting login with {email}...")
        success, response = self.run_test(
            f"Login ({email})",
            "POST",
            "/api/auth/login",
            200,
            data={"email": email, "password": password}
        )
        if success and 'token' in response:
            self.token = response['token']
            print(f"✅ Login successful, token obtained")
            return True
        return False

    def test_voice_speak(self):
        """Test TTS endpoint"""
        success, response = self.run_test(
            "Voice TTS (POST /api/voice/speak)",
            "POST",
            "/api/voice/speak",
            200,
            data={"text": "Hello there, this is a test of the voice system."}
        )
        return success

    def test_conversations_list(self):
        """Test conversations list"""
        success, response = self.run_test(
            "List Conversations",
            "GET",
            "/api/conversations",
            200
        )
        return success, response

    def test_create_conversation(self):
        """Test creating a conversation"""
        success, response = self.run_test(
            "Create Conversation",
            "POST",
            "/api/conversations",
            200,
            data={"title": "TEST_Voice_Companion_Test", "mode": "chat"}
        )
        return success, response

    def test_chat_message(self, conv_id):
        """Test sending a chat message"""
        success, response = self.run_test(
            "Send Chat Message",
            "POST",
            f"/api/conversations/{conv_id}/chat",
            200,
            data={"text": "Hello, this is a test message."}
        )
        return success, response

def main():
    print("=" * 60)
    print("BrightMind Backend API Tests - Iteration 30")
    print("Testing: Cream + Jewel Theme + 3D Companion + Voice Mode")
    print("=" * 60)
    
    tester = APITester(BASE_URL)
    
    # Test 1: Login with the credentials from review request
    print("\n" + "=" * 60)
    print("TEST 1: Authentication")
    print("=" * 60)
    
    # Try the password from review request first
    if not tester.test_login("admin@brightmind.dev", "BrightMind2026!"):
        # Fallback to the password from .env
        print("\n⚠️  First password failed, trying fallback...")
        if not tester.test_login("admin@brightmind.dev", "admin1234"):
            print("❌ Both login attempts failed, stopping tests")
            return 1
    
    # Test 2: Voice TTS endpoint
    print("\n" + "=" * 60)
    print("TEST 2: Voice TTS Endpoint")
    print("=" * 60)
    tester.test_voice_speak()
    
    # Test 3: Conversations API
    print("\n" + "=" * 60)
    print("TEST 3: Conversations API")
    print("=" * 60)
    success, convs_data = tester.test_conversations_list()
    
    # Test 4: Create conversation for voice mode
    print("\n" + "=" * 60)
    print("TEST 4: Create Conversation (Voice Mode)")
    print("=" * 60)
    success, conv_data = tester.test_create_conversation()
    if success and 'id' in conv_data:
        conv_id = conv_data['id']
        
        # Test 5: Send chat message
        print("\n" + "=" * 60)
        print("TEST 5: Chat Message Round Trip")
        print("=" * 60)
        tester.test_chat_message(conv_id)
        
        # Clean up test conversation
        print("\n🧹 Cleaning up test conversation...")
        tester.run_test(
            "Delete Test Conversation",
            "DELETE",
            f"/api/conversations/{conv_id}",
            200
        )
    
    # Print results
    print("\n" + "=" * 60)
    print("TEST RESULTS")
    print("=" * 60)
    print(f"📊 Tests passed: {tester.tests_passed}/{tester.tests_run}")
    print(f"✅ Success rate: {(tester.tests_passed/tester.tests_run*100):.1f}%")
    
    return 0 if tester.tests_passed == tester.tests_run else 1

if __name__ == "__main__":
    sys.exit(main())
