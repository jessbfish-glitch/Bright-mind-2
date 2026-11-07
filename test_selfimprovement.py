#!/usr/bin/env python3
"""
Backend API test suite for BrightMind Self Improvement Studio.
Tests all new self-improvement endpoints added in this session.
"""
import requests
import sys
import time
from datetime import datetime

BASE_URL = "https://presence-glow-1--1y2fk7ff.preview.emergentagent.com/api"

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    END = '\033[0m'

class APITester:
    def __init__(self):
        self.session = requests.Session()
        self.session.headers.update({'Content-Type': 'application/json'})
        self.tests_run = 0
        self.tests_passed = 0
        self.tests_failed = 0
        self.failures = []
        self.user_id = None
        self.conversation_id = None

    def log(self, msg, color=Colors.BLUE):
        print(f"{color}{msg}{Colors.END}")

    def test(self, name, method, endpoint, expected_status, data=None, json_data=None, check_fn=None):
        """Run a single API test"""
        url = f"{BASE_URL}{endpoint}"
        self.tests_run += 1
        
        print(f"\n{'='*70}")
        self.log(f"🔍 Test #{self.tests_run}: {name}", Colors.BLUE)
        self.log(f"   {method} {endpoint}", Colors.BLUE)
        
        try:
            if method == 'GET':
                resp = self.session.get(url, timeout=30)
            elif method == 'POST':
                if json_data is not None:
                    resp = self.session.post(url, json=json_data, timeout=60)
                else:
                    resp = self.session.post(url, data=data, timeout=60)
            elif method == 'DELETE':
                resp = self.session.delete(url, timeout=30)
            else:
                raise ValueError(f"Unsupported method: {method}")

            status_ok = resp.status_code == expected_status
            
            # Try to parse JSON response
            try:
                resp_json = resp.json()
            except:
                resp_json = None

            # Run custom check function if provided
            check_ok = True
            check_msg = ""
            if check_fn and status_ok:
                check_ok, check_msg = check_fn(resp_json)

            success = status_ok and check_ok
            
            if success:
                self.tests_passed += 1
                self.log(f"✅ PASSED - Status: {resp.status_code}", Colors.GREEN)
                if check_msg:
                    self.log(f"   {check_msg}", Colors.GREEN)
                if resp_json:
                    self.log(f"   Response keys: {list(resp_json.keys()) if isinstance(resp_json, dict) else type(resp_json).__name__}", Colors.GREEN)
            else:
                self.tests_failed += 1
                error_msg = f"Expected status {expected_status}, got {resp.status_code}"
                if not check_ok:
                    error_msg += f" | Check failed: {check_msg}"
                self.log(f"❌ FAILED - {error_msg}", Colors.RED)
                if resp_json:
                    self.log(f"   Response: {resp_json}", Colors.RED)
                self.failures.append({
                    'test': name,
                    'endpoint': endpoint,
                    'error': error_msg,
                    'response': resp_json
                })

            return success, resp_json

        except Exception as e:
            self.tests_failed += 1
            self.log(f"❌ FAILED - Exception: {str(e)}", Colors.RED)
            self.failures.append({
                'test': name,
                'endpoint': endpoint,
                'error': str(e),
                'response': None
            })
            return False, None

    def login(self, email, password):
        """Login and establish session"""
        self.log(f"\n{'='*70}\n🔐 Logging in as {email}...", Colors.YELLOW)
        success, resp = self.test(
            "Login",
            "POST",
            "/auth/login",
            200,
            json_data={"email": email, "password": password}
        )
        if success and resp:
            self.user_id = resp.get('user', {}).get('id')
            self.log(f"✅ Logged in successfully. User ID: {self.user_id}", Colors.GREEN)
            return True
        return False

    def create_test_conversation(self):
        """Create a test conversation for generating messages"""
        self.log(f"\n{'='*70}\n💬 Creating test conversation...", Colors.YELLOW)
        success, resp = self.test(
            "Create test conversation",
            "POST",
            "/conversations",
            200,
            json_data={"title": "Self Improvement Test", "mode": "chat"}
        )
        if success and resp:
            self.conversation_id = resp.get('id')
            self.log(f"✅ Created conversation: {self.conversation_id}", Colors.GREEN)
            return True
        return False

    def send_test_messages(self, count=6):
        """Send test messages to build up corpus for self-improvement analysis"""
        if not self.conversation_id:
            self.log("❌ No conversation ID available", Colors.RED)
            return False
        
        self.log(f"\n{'='*70}\n📝 Sending {count} test messages...", Colors.YELLOW)
        
        test_messages = [
            "I've been feeling really stressed at work lately. My manager keeps piling on more tasks.",
            "Sometimes I wonder if I'm good enough at my job. I see my colleagues doing so well.",
            "I had a great conversation with my friend today. We talked about our childhood memories.",
            "I'm trying to be more patient with my family, but it's hard when they don't listen.",
            "I want to improve my communication skills. I feel like I don't express myself clearly.",
            "Today was a good day. I finished a project I've been working on for weeks."
        ]
        
        for i, msg in enumerate(test_messages[:count]):
            success, _ = self.test(
                f"Send message {i+1}/{count}",
                "POST",
                f"/conversations/{self.conversation_id}/chat",
                200,
                json_data={"text": msg, "model": "gpt-5.1"}
            )
            if not success:
                return False
            time.sleep(0.5)  # Small delay between messages
        
        self.log(f"✅ Sent {count} test messages", Colors.GREEN)
        return True

    def cleanup_test_data(self):
        """Clean up test conversation"""
        if self.conversation_id:
            self.log(f"\n{'='*70}\n🧹 Cleaning up test data...", Colors.YELLOW)
            self.test(
                "Delete test conversation",
                "DELETE",
                f"/conversations/{self.conversation_id}",
                200
            )

    def print_summary(self):
        """Print test summary"""
        print(f"\n{'='*70}")
        print(f"{'='*70}")
        self.log(f"\n📊 TEST SUMMARY", Colors.YELLOW)
        self.log(f"   Total tests: {self.tests_run}", Colors.BLUE)
        self.log(f"   Passed: {self.tests_passed}", Colors.GREEN)
        self.log(f"   Failed: {self.tests_failed}", Colors.RED)
        
        if self.failures:
            self.log(f"\n❌ FAILED TESTS:", Colors.RED)
            for f in self.failures:
                self.log(f"   • {f['test']}", Colors.RED)
                self.log(f"     {f['endpoint']}", Colors.RED)
                self.log(f"     {f['error']}", Colors.RED)
        
        success_rate = (self.tests_passed / self.tests_run * 100) if self.tests_run > 0 else 0
        self.log(f"\n✨ Success rate: {success_rate:.1f}%", Colors.YELLOW)
        print(f"{'='*70}\n")
        
        return self.tests_failed == 0


def main():
    tester = APITester()
    
    print(f"\n{'='*70}")
    print(f"🧪 BrightMind Self Improvement Studio Backend Tests")
    print(f"{'='*70}\n")
    
    # ========== AUTHENTICATION ==========
    if not tester.login("admin@brightmind.dev", "admin1234"):
        print("❌ Login failed, cannot proceed with tests")
        return 1
    
    # ========== SELF IMPROVEMENT: STATUS ENDPOINT ==========
    tester.log(f"\n{'='*70}\n🔍 Testing Self Improvement Status Endpoint", Colors.YELLOW)
    
    def check_status(resp):
        if not resp:
            return False, "No response data"
        required = ['message_count', 'conversation_count', 'modes', 'ready_for_deep_analysis', 'min_messages_needed']
        missing = [k for k in required if k not in resp]
        if missing:
            return False, f"Missing keys: {missing}"
        if resp['min_messages_needed'] != 6:
            return False, f"Expected min_messages_needed=6, got {resp['min_messages_needed']}"
        return True, f"Status OK: {resp['message_count']} messages, ready={resp['ready_for_deep_analysis']}"
    
    tester.test(
        "GET /api/selfimprovement/status",
        "GET",
        "/selfimprovement/status",
        200,
        check_fn=check_status
    )
    
    # ========== SELF IMPROVEMENT: INSUFFICIENT DATA GATING ==========
    tester.log(f"\n{'='*70}\n🔍 Testing Insufficient Data Gating (Overview)", Colors.YELLOW)
    
    def check_insufficient_data(resp):
        if not resp:
            return False, "No response data"
        if resp.get('insufficient_data') is True:
            required = ['message_count', 'min_messages_needed']
            missing = [k for k in required if k not in resp]
            if missing:
                return False, f"Missing keys in insufficient_data response: {missing}"
            return True, f"Correctly gated: {resp['message_count']} < {resp['min_messages_needed']} messages"
        elif 'content' in resp:
            return True, "User has enough data, report generated"
        else:
            return False, "Unexpected response format"
    
    tester.test(
        "POST /api/selfimprovement/overview (check gating)",
        "POST",
        "/selfimprovement/overview",
        200,
        json_data={"force": False},
        check_fn=check_insufficient_data
    )
    
    tester.test(
        "POST /api/selfimprovement/redflags (check gating)",
        "POST",
        "/selfimprovement/redflags",
        200,
        json_data={"force": False},
        check_fn=check_insufficient_data
    )
    
    # ========== CREATE TEST DATA FOR GENERATION ==========
    # Create conversation and send messages to meet threshold
    if tester.create_test_conversation():
        if tester.send_test_messages(6):
            # Wait a moment for messages to be indexed
            time.sleep(1)
            
            # ========== SELF IMPROVEMENT: OVERVIEW GENERATION ==========
            tester.log(f"\n{'='*70}\n🔍 Testing Overview Generation (with sufficient data)", Colors.YELLOW)
            
            def check_overview_content(resp):
                if not resp:
                    return False, "No response data"
                if resp.get('insufficient_data'):
                    return False, "Still showing insufficient data after adding messages"
                if 'content' not in resp:
                    return False, "Missing 'content' field"
                if not resp['content']:
                    return False, "Content is empty"
                # Check for expected markdown sections
                content = resp['content']
                expected_sections = ['## Snapshot', '## Communication style', '## Self-awareness', '## Self-esteem']
                missing_sections = [s for s in expected_sections if s not in content]
                if missing_sections:
                    return False, f"Missing sections: {missing_sections}"
                return True, f"Generated report with {len(content)} chars, has required sections"
            
            tester.test(
                "POST /api/selfimprovement/overview (generate)",
                "POST",
                "/selfimprovement/overview",
                200,
                json_data={"force": True},
                check_fn=check_overview_content
            )
            
            # Test caching
            tester.test(
                "POST /api/selfimprovement/overview (cached)",
                "POST",
                "/selfimprovement/overview",
                200,
                json_data={"force": False},
                check_fn=check_overview_content
            )
            
            # ========== SELF IMPROVEMENT: RED FLAGS GENERATION ==========
            tester.log(f"\n{'='*70}\n🔍 Testing Red Flags Generation", Colors.YELLOW)
            
            def check_redflags_content(resp):
                if not resp:
                    return False, "No response data"
                if resp.get('insufficient_data'):
                    return False, "Still showing insufficient data"
                if 'content' not in resp:
                    return False, "Missing 'content' field"
                if not resp['content']:
                    return False, "Content is empty"
                return True, f"Generated red flags report with {len(resp['content'])} chars"
            
            tester.test(
                "POST /api/selfimprovement/redflags (generate)",
                "POST",
                "/selfimprovement/redflags",
                200,
                json_data={"force": True},
                check_fn=check_redflags_content
            )
    
    # ========== SELF IMPROVEMENT: DAILY ENCOURAGEMENT ==========
    tester.log(f"\n{'='*70}\n🔍 Testing Daily Encouragement", Colors.YELLOW)
    
    def check_daily_content(resp):
        if not resp:
            return False, "No response data"
        if 'content' not in resp:
            return False, "Missing 'content' field"
        if 'date' not in resp:
            return False, "Missing 'date' field"
        if not resp['content']:
            return False, "Content is empty"
        return True, f"Daily message for {resp['date']}, {len(resp['content'])} chars"
    
    success1, resp1 = tester.test(
        "GET /api/selfimprovement/daily (auto-generate)",
        "GET",
        "/selfimprovement/daily",
        200,
        check_fn=check_daily_content
    )
    
    # Test that same day returns cached
    success2, resp2 = tester.test(
        "GET /api/selfimprovement/daily (cached same day)",
        "GET",
        "/selfimprovement/daily",
        200,
        check_fn=check_daily_content
    )
    
    # Verify it's the same content
    if success1 and success2 and resp1 and resp2:
        if resp1.get('content') == resp2.get('content'):
            tester.log("✅ Confirmed: Same content returned (cached)", Colors.GREEN)
        else:
            tester.log("⚠️  Warning: Different content returned (should be cached)", Colors.YELLOW)
    
    # Test force refresh
    tester.test(
        "POST /api/selfimprovement/daily (force refresh)",
        "POST",
        "/selfimprovement/daily",
        200,
        json_data={},
        check_fn=check_daily_content
    )
    
    # ========== SELF IMPROVEMENT: BETTER ME ==========
    tester.log(f"\n{'='*70}\n🔍 Testing Better Me (role-based guides)", Colors.YELLOW)
    
    def check_better_content(resp):
        if not resp:
            return False, "No response data"
        required = ['content', 'role', 'role_key']
        missing = [k for k in required if k not in resp]
        if missing:
            return False, f"Missing keys: {missing}"
        if not resp['content']:
            return False, "Content is empty"
        return True, f"Generated guide for '{resp['role']}', {len(resp['content'])} chars"
    
    # Test with preset role
    tester.test(
        "POST /api/selfimprovement/better (role: Friend)",
        "POST",
        "/selfimprovement/better",
        200,
        json_data={"role": "Friend", "force": False},
        check_fn=check_better_content
    )
    
    # Test caching
    tester.test(
        "POST /api/selfimprovement/better (cached Friend)",
        "POST",
        "/selfimprovement/better",
        200,
        json_data={"role": "Friend", "force": False},
        check_fn=check_better_content
    )
    
    # Test with custom role
    tester.test(
        "POST /api/selfimprovement/better (custom role: Mentor)",
        "POST",
        "/selfimprovement/better",
        200,
        json_data={"role": "Mentor", "force": False},
        check_fn=check_better_content
    )
    
    # Test force regenerate
    tester.test(
        "POST /api/selfimprovement/better (force regenerate Friend)",
        "POST",
        "/selfimprovement/better",
        200,
        json_data={"role": "Friend", "force": True},
        check_fn=check_better_content
    )
    
    # Test history endpoint
    def check_history(resp):
        if not resp:
            return False, "No response data"
        if 'items' not in resp:
            return False, "Missing 'items' field"
        if not isinstance(resp['items'], list):
            return False, "'items' is not a list"
        if len(resp['items']) < 2:
            return False, f"Expected at least 2 history items (Friend, Mentor), got {len(resp['items'])}"
        return True, f"History has {len(resp['items'])} roles"
    
    tester.test(
        "GET /api/selfimprovement/better/history",
        "GET",
        "/selfimprovement/better/history",
        200,
        check_fn=check_history
    )
    
    # ========== SELF IMPROVEMENT: AUTH GATING ==========
    tester.log(f"\n{'='*70}\n🔍 Testing Authentication Gating", Colors.YELLOW)
    
    # Create a new session without auth
    unauth_session = requests.Session()
    unauth_session.headers.update({'Content-Type': 'application/json'})
    
    endpoints_to_test = [
        "/selfimprovement/status",
        "/selfimprovement/overview",
        "/selfimprovement/redflags",
        "/selfimprovement/daily",
        "/selfimprovement/better",
        "/selfimprovement/better/history"
    ]
    
    for endpoint in endpoints_to_test:
        try:
            if endpoint in ["/selfimprovement/overview", "/selfimprovement/redflags", "/selfimprovement/better"]:
                resp = unauth_session.post(f"{BASE_URL}{endpoint}", json={"force": False}, timeout=10)
            else:
                resp = unauth_session.get(f"{BASE_URL}{endpoint}", timeout=10)
            
            if resp.status_code == 401:
                tester.tests_run += 1
                tester.tests_passed += 1
                tester.log(f"✅ {endpoint} correctly returns 401 without auth", Colors.GREEN)
            else:
                tester.tests_run += 1
                tester.tests_failed += 1
                tester.log(f"❌ {endpoint} returned {resp.status_code} instead of 401", Colors.RED)
                tester.failures.append({
                    'test': f'Auth gating for {endpoint}',
                    'endpoint': endpoint,
                    'error': f'Expected 401, got {resp.status_code}',
                    'response': None
                })
        except Exception as e:
            tester.tests_run += 1
            tester.tests_failed += 1
            tester.log(f"❌ {endpoint} auth test failed: {str(e)}", Colors.RED)
    
    # ========== CLEANUP ==========
    tester.cleanup_test_data()
    
    # ========== SUMMARY ==========
    success = tester.print_summary()
    return 0 if success else 1


if __name__ == "__main__":
    sys.exit(main())
