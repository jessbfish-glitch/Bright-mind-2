"""
Test Article genre feature + Prompt Library cross-studio guard fix
Testing iteration 24
"""
import os
import requests
import sys
from datetime import datetime

BASE_URL = "https://presence-glow-1--1y2fk7ff.preview.emergentagent.com/api"

class ArticleGenreTest:
    def __init__(self):
        self.token = None
        self.tests_run = 0
        self.tests_passed = 0
        self.conv_id = None

    def log(self, msg, status="INFO"):
        print(f"[{status}] {msg}")

    def run_test(self, name, method, endpoint, expected_status, data=None, json_data=None, files=None):
        """Run a single API test"""
        url = f"{BASE_URL}/{endpoint}"
        headers = {}
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        
        if json_data:
            headers['Content-Type'] = 'application/json'

        self.tests_run += 1
        self.log(f"Testing {name}...", "TEST")
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers)
            elif method == 'POST':
                if files:
                    response = requests.post(url, headers=headers, data=data, files=files)
                elif json_data:
                    response = requests.post(url, headers=headers, json=json_data)
                else:
                    response = requests.post(url, headers=headers, data=data)
            elif method == 'PUT':
                response = requests.put(url, headers=headers, json=json_data)
            else:
                raise ValueError(f"Unsupported HTTP method: {method}")

            success = response.status_code == expected_status
            if success:
                self.tests_passed += 1
                self.log(f"✅ PASSED - Status: {response.status_code}", "PASS")
                try:
                    return True, response.json()
                except Exception:
                    return True, {}
            else:
                self.log(f"❌ FAILED - Expected {expected_status}, got {response.status_code}", "FAIL")
                try:
                    self.log(f"Response: {response.text}", "ERROR")
                except Exception:
                    pass
                return False, {}

        except Exception as e:
            self.log(f"❌ FAILED - Error: {str(e)}", "FAIL")
            return False, {}

    def test_login(self):
        """Test login with admin credentials"""
        self.log("=== Testing Login ===", "SECTION")
        success, response = self.run_test(
            "Login with admin@brightmind.dev",
            "POST",
            "auth/login",
            200,
            json_data={"email": os.getenv("TEST_ADMIN_EMAIL", "admin@brightmind.dev"),
                       "password": os.getenv("TEST_ADMIN_PASSWORD", "ChangeMeBeforeRunning123!")}
        )
        if success:
            self.log(f"Login response keys: {list(response.keys())}", "INFO")
            # Try different token field names
            token_field = None
            for field in ['access_token', 'token', 'jwt', 'auth_token']:
                if field in response:
                    token_field = field
                    break
            
            if token_field:
                self.token = response[token_field]
                self.log(f"Token obtained from '{token_field}': {self.token[:20]}...", "INFO")
                return True
            else:
                self.log(f"No token field found in response: {response}", "ERROR")
        return False

    def test_article_prompt_endpoint(self):
        """Test /api/prompts/article endpoint"""
        self.log("=== Testing Article Prompt Endpoint ===", "SECTION")
        success, response = self.run_test(
            "Get random article prompt",
            "GET",
            "prompts/article",
            200
        )
        if success and 'prompt' in response:
            self.log(f"Article prompt received: {response['prompt'][:80]}...", "INFO")
            return True
        return False

    def test_prompt_library_all(self):
        """Test /api/prompts/library/all returns 6 groups including article"""
        self.log("=== Testing Prompt Library All Endpoint ===", "SECTION")
        success, response = self.run_test(
            "Get all prompt library groups",
            "GET",
            "prompts/library/all",
            200
        )
        if success and 'groups' in response:
            groups = response['groups']
            self.log(f"Total groups returned: {len(groups)}", "INFO")
            
            # Check if we have 6 groups
            if len(groups) != 6:
                self.log(f"Expected 6 groups, got {len(groups)}", "FAIL")
                return False
            
            # Check if article group exists
            article_group = None
            for group in groups:
                self.log(f"Group: {group.get('key')} - {group.get('label')}", "INFO")
                if group.get('key') == 'article':
                    article_group = group
            
            if article_group:
                self.log(f"✅ Article group found: {article_group.get('label')}", "PASS")
                self.log(f"Article prompts count: {len(article_group.get('prompts', []))}", "INFO")
                return True
            else:
                self.log("❌ Article group NOT found in library", "FAIL")
                return False
        return False

    def test_create_conversation(self):
        """Create a new conversation for testing"""
        self.log("=== Creating Test Conversation ===", "SECTION")
        success, response = self.run_test(
            "Create new conversation",
            "POST",
            "conversations",
            200,
            json_data={"title": "Test Article Conversation"}
        )
        if success and 'id' in response:
            self.conv_id = response['id']
            self.log(f"Conversation created: {self.conv_id}", "INFO")
            return True
        return False

    def test_article_story_endpoint(self):
        """Test /api/conversations/{id}/story with genre=article"""
        self.log("=== Testing Article Story Generation ===", "SECTION")
        
        if not self.conv_id:
            self.log("No conversation ID available, skipping", "SKIP")
            return False
        
        # Test with article genre
        form_data = {
            'text': 'Write a short article explaining why the sky is blue.',
            'genre': 'article',
            'model': 'gpt-5.1'
        }
        
        success, response = self.run_test(
            "Generate article content",
            "POST",
            f"conversations/{self.conv_id}/story",
            200,
            data=form_data
        )
        
        if success:
            # Check if response has assistant message
            if 'assistant' in response:
                assistant_text = response['assistant'].get('text', '')
                self.log(f"Article response length: {len(assistant_text)} chars", "INFO")
                self.log(f"First 200 chars: {assistant_text[:200]}...", "INFO")
                
                # Check for nonfiction structure indicators (headers, sections)
                has_headers = '##' in assistant_text or '#' in assistant_text
                if has_headers:
                    self.log("✅ Response contains markdown headers (nonfiction structure)", "PASS")
                else:
                    self.log("⚠️  Response may not have clear nonfiction structure", "WARN")
                
                return True
            else:
                self.log("❌ No assistant message in response", "FAIL")
                return False
        return False

    def run_all_tests(self):
        """Run all tests in sequence"""
        self.log("=" * 60, "SECTION")
        self.log("ARTICLE GENRE & PROMPT LIBRARY TEST SUITE", "SECTION")
        self.log("=" * 60, "SECTION")
        
        # Login first
        if not self.test_login():
            self.log("Login failed, cannot continue", "ERROR")
            return False
        
        # Test article prompt endpoint
        self.test_article_prompt_endpoint()
        
        # Test prompt library all endpoint
        self.test_prompt_library_all()
        
        # Create conversation for story testing
        if self.test_create_conversation():
            # Test article story generation
            self.test_article_story_endpoint()
        
        # Print summary
        self.log("=" * 60, "SECTION")
        self.log(f"TESTS COMPLETED: {self.tests_passed}/{self.tests_run} passed", "SUMMARY")
        self.log("=" * 60, "SECTION")
        
        return self.tests_passed == self.tests_run

def main():
    tester = ArticleGenreTest()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == "__main__":
    sys.exit(main())
