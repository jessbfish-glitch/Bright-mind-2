"""
Backend API test for Iteration 17: User Profile Personalization + ESLint Fixes

Tests the 4 studios that got NEW user_profile wiring:
  - POST /api/conversations/{id}/analyze
  - POST /api/conversations/{id}/analyze_followup
  - POST /api/conversations/{id}/ad
  - POST /api/conversations/{id}/music_video

And regression tests for the 3 studios that already had user_profile wiring:
  - POST /api/conversations/{id}/journal
  - POST /api/conversations/{id}/story
  - POST /api/conversations/{id}/tarot

Tests both WITH and WITHOUT user_profile data (natal_chart/spirit_profile).

Run: python test_iteration_17.py
"""
import base64
import io
import os
import sys
import time
import requests
from datetime import datetime

# Public endpoint
BASE_URL = os.getenv(
    "BACKEND_TEST_BASE_URL",
    "https://presence-glow-1--1y2fk7ff.preview.emergentagent.com/api",
)

# Admin credentials — read from env, never hardcode real credentials here.
# Set TEST_ADMIN_EMAIL / TEST_ADMIN_PASSWORD before running this script.
ADMIN_EMAIL = os.getenv("TEST_ADMIN_EMAIL", "admin@example-test.invalid")
ADMIN_PASSWORD = os.getenv("TEST_ADMIN_PASSWORD", "ChangeMeBeforeRunning123!")


class Iteration17Tester:
    def __init__(self):
        self.tests_run = 0
        self.tests_passed = 0
        self.token = None
        self.user_id = None
        self.conv_id = None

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

    # -------- Setup --------
    def test_login_admin(self):
        """Login as admin user to test without paywall interference"""
        r = requests.post(f"{BASE_URL}/auth/login", 
                         json={'email': ADMIN_EMAIL, 'password': ADMIN_PASSWORD}, 
                         timeout=10)
        assert r.status_code == 200, f"Login failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'token' in data, "No token in response"
        self.token = data['token']
        self.user_id = data['user']['id']
        self.log(f"Logged in as admin: {ADMIN_EMAIL} (id={self.user_id})")

    def test_create_conversation(self):
        """Create a test conversation"""
        r = requests.post(f"{BASE_URL}/conversations", 
                         json={'title': 'Iteration 17 Test'}, 
                         headers=self.headers(self.token), 
                         timeout=10)
        assert r.status_code == 200, f"Create conversation failed: {r.status_code} {r.text}"
        data = r.json()
        self.conv_id = data['id']
        self.log(f"Created conversation: {self.conv_id}")

    # -------- Test WITHOUT user_profile (regression) --------
    def test_analyze_without_profile(self):
        """Test POST /api/conversations/{id}/analyze WITHOUT user_profile"""
        text = "Person A: You're always late!\nPerson B: I'm sorry, traffic was bad."
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_id}/analyze",
                         data={'text': text, 'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Analyze failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert '## Quick read' in reply, "Missing required section"
        assert len(reply) > 100, f"Reply too short: {len(reply)} chars"
        self.log(f"Analyze WITHOUT profile succeeded, reply length: {len(reply)} chars")

    def test_analyze_followup_without_profile(self):
        """Test POST /api/conversations/{id}/analyze_followup WITHOUT user_profile"""
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_id}/analyze_followup",
                         data={'text': 'What should Person B do next?', 'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Analyze followup failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert len(reply) > 50, f"Reply too short: {len(reply)} chars"
        self.log(f"Analyze followup WITHOUT profile succeeded")

    def test_ad_without_profile(self):
        """Test POST /api/conversations/{id}/ad WITHOUT user_profile"""
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_id}/ad",
                         data={'text': 'Write a headline for a coffee shop', 
                               'brand': 'Morning Brew', 
                               'product': 'Artisan coffee',
                               'audience': 'Young professionals',
                               'tone': 'Friendly',
                               'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Ad generation failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert '## Brief in one line' in reply or '## Big idea' in reply or '## The ad' in reply, "Missing expected ad sections"
        assert len(reply) > 100, f"Reply too short: {len(reply)} chars"
        self.log(f"Ad generation WITHOUT profile succeeded")

    def test_music_video_without_profile(self):
        """Test POST /api/conversations/{id}/music_video WITHOUT user_profile"""
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_id}/music_video",
                         data={'text': 'Create a music video treatment', 
                               'song_title': 'Midnight Drive',
                               'genre': 'Indie rock',
                               'mood': 'Nostalgic',
                               'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Music video failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert '## Concept in one line' in reply or '## Treatment' in reply or '## Shot list' in reply, "Missing expected MV sections"
        assert len(reply) > 100, f"Reply too short: {len(reply)} chars"
        self.log(f"Music video WITHOUT profile succeeded")

    # -------- Test WITH user_profile (new functionality) --------
    def test_create_natal_chart(self):
        """Create a natal chart for the user"""
        r = requests.post(f"{BASE_URL}/astro/chart",
                         json={
                             'birth_date': '1990-06-15',
                             'birth_time': '14:30',
                             'city': 'New York',
                             'timezone': 'America/New_York'
                         },
                         headers=self.headers(self.token), 
                         timeout=30)
        assert r.status_code == 200, f"Create natal chart failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'sun_sign' in data, "No sun_sign in natal chart"
        self.log(f"Created natal chart: Sun in {data.get('sun_sign')}, Moon in {data.get('moon_sign')}, Rising in {data.get('rising_sign')}")

    def test_create_spirit_profile(self):
        """Create a spirit profile for the user via quiz"""
        # Submit quiz answers (25 answers as required)
        answers = [0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0, 1, 2, 0]  # 25 answers
        r = requests.post(f"{BASE_URL}/astro/quiz",
                         json={'answers': answers},
                         headers=self.headers(self.token), 
                         timeout=30)
        assert r.status_code == 200, f"Create spirit profile failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'primary_archetype' in data, "No primary_archetype in spirit profile"
        self.log(f"Created spirit profile: {data.get('primary_archetype', {}).get('name')}")

    def test_analyze_with_profile(self):
        """Test POST /api/conversations/{id}/analyze WITH user_profile"""
        # Create new conversation for clean test
        r = requests.post(f"{BASE_URL}/conversations", 
                         json={'title': 'Analyze with Profile'}, 
                         headers=self.headers(self.token), 
                         timeout=10)
        conv_id = r.json()['id']
        
        text = "Person A: You never listen to me!\nPerson B: I'm trying my best here."
        r = requests.post(f"{BASE_URL}/conversations/{conv_id}/analyze",
                         data={'text': text, 'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Analyze with profile failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert '## Quick read' in reply, "Missing required section"
        assert len(reply) > 100, f"Reply too short: {len(reply)} chars"
        # Personal context is internal to system prompt, so we just verify no errors
        self.log(f"Analyze WITH profile succeeded (no errors/crashes)")

    def test_ad_with_profile(self):
        """Test POST /api/conversations/{id}/ad WITH user_profile"""
        # Create new conversation
        r = requests.post(f"{BASE_URL}/conversations", 
                         json={'title': 'Ad with Profile'}, 
                         headers=self.headers(self.token), 
                         timeout=10)
        conv_id = r.json()['id']
        
        r = requests.post(f"{BASE_URL}/conversations/{conv_id}/ad",
                         data={'text': 'Write a social media caption', 
                               'brand': 'Zen Yoga Studio', 
                               'product': 'Beginner yoga classes',
                               'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Ad with profile failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert len(reply) > 100, f"Reply too short: {len(reply)} chars"
        self.log(f"Ad WITH profile succeeded (no errors/crashes)")

    def test_music_video_with_profile(self):
        """Test POST /api/conversations/{id}/music_video WITH user_profile"""
        # Create new conversation
        r = requests.post(f"{BASE_URL}/conversations", 
                         json={'title': 'MV with Profile'}, 
                         headers=self.headers(self.token), 
                         timeout=10)
        conv_id = r.json()['id']
        
        r = requests.post(f"{BASE_URL}/conversations/{conv_id}/music_video",
                         data={'text': 'Create a treatment for an emotional ballad', 
                               'song_title': 'Coming Home',
                               'genre': 'Folk',
                               'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Music video with profile failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert len(reply) > 100, f"Reply too short: {len(reply)} chars"
        self.log(f"Music video WITH profile succeeded (no errors/crashes)")

    # -------- Regression tests for existing user_profile endpoints --------
    def test_journal_regression(self):
        """Test POST /api/conversations/{id}/journal (already had user_profile)"""
        # Create new conversation
        r = requests.post(f"{BASE_URL}/conversations", 
                         json={'title': 'Journal Test'}, 
                         headers=self.headers(self.token), 
                         timeout=10)
        conv_id = r.json()['id']
        
        r = requests.post(f"{BASE_URL}/conversations/{conv_id}/journal",
                         data={'text': 'Today I felt grateful for the small things.', 
                               'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Journal failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert len(reply) > 50, f"Reply too short: {len(reply)} chars"
        self.log(f"Journal regression test passed")

    def test_story_regression(self):
        """Test POST /api/conversations/{id}/story (already had user_profile)"""
        # Create new conversation
        r = requests.post(f"{BASE_URL}/conversations", 
                         json={'title': 'Story Test'}, 
                         headers=self.headers(self.token), 
                         timeout=10)
        conv_id = r.json()['id']
        
        r = requests.post(f"{BASE_URL}/conversations/{conv_id}/story",
                         data={'text': 'Write the opening of a mystery novel.', 
                               'genre': 'fiction',
                               'model': 'gpt-5.1'},
                         headers={'Authorization': f'Bearer {self.token}'}, 
                         timeout=90)
        assert r.status_code == 200, f"Story failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert len(reply) > 100, f"Reply too short: {len(reply)} chars"
        self.log(f"Story regression test passed")

    def test_tarot_regression(self):
        """Test POST /api/conversations/{id}/tarot (already had user_profile)"""
        # Create new conversation
        r = requests.post(f"{BASE_URL}/conversations", 
                         json={'title': 'Tarot Test'}, 
                         headers=self.headers(self.token), 
                         timeout=10)
        conv_id = r.json()['id']
        
        # Draw a simple 3-card spread
        r = requests.post(f"{BASE_URL}/tarot/draw",
                         json={'spread_id': 'three_card', 'question': 'What should I focus on?'},
                         headers=self.headers(self.token), 
                         timeout=30)
        assert r.status_code == 200, f"Tarot draw failed: {r.status_code} {r.text}"
        reading = r.json()
        
        # Get tarot reading
        r = requests.post(f"{BASE_URL}/conversations/{conv_id}/tarot",
                         json={'reading': reading, 'question': 'What should I focus on?', 'model': 'gpt-5.1'},
                         headers=self.headers(self.token), 
                         timeout=90)
        assert r.status_code == 200, f"Tarot reading failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in response"
        reply = resp['assistant']['text']
        assert '## The question' in reply or '## Card by card' in reply, "Missing expected tarot sections"
        assert len(reply) > 200, f"Reply too short: {len(reply)} chars"
        self.log(f"Tarot regression test passed")

    # -------- Runner --------
    def run_all(self):
        print("=" * 70)
        print("Iteration 17 Backend Test: User Profile Personalization")
        print(f"Target: {BASE_URL}")
        print("=" * 70)

        # Setup
        self.test("Login as admin", self.test_login_admin)
        self.test("Create test conversation", self.test_create_conversation)

        # Test WITHOUT user_profile (regression - should work as before)
        print("\n--- Testing WITHOUT user_profile (regression) ---")
        self.test("Analyze WITHOUT profile", self.test_analyze_without_profile)
        self.test("Analyze followup WITHOUT profile", self.test_analyze_followup_without_profile)
        self.test("Ad generation WITHOUT profile", self.test_ad_without_profile)
        self.test("Music video WITHOUT profile", self.test_music_video_without_profile)

        # Create user_profile data
        print("\n--- Creating user_profile data ---")
        self.test("Create natal chart", self.test_create_natal_chart)
        self.test("Create spirit profile", self.test_create_spirit_profile)

        # Test WITH user_profile (new functionality)
        print("\n--- Testing WITH user_profile (new functionality) ---")
        self.test("Analyze WITH profile", self.test_analyze_with_profile)
        self.test("Ad generation WITH profile", self.test_ad_with_profile)
        self.test("Music video WITH profile", self.test_music_video_with_profile)

        # Regression tests for existing endpoints
        print("\n--- Regression tests for existing user_profile endpoints ---")
        self.test("Journal regression", self.test_journal_regression)
        self.test("Story regression", self.test_story_regression)
        self.test("Tarot regression", self.test_tarot_regression)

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
    tester = Iteration17Tester()
    sys.exit(tester.run_all())
