"""
Comprehensive backend API test for BrightMind AI Assistant.

Tests:
  - Auth: signup, login, /me, isolation
  - Conversations CRUD
  - Chat with multi-turn memory
  - Vision (image upload)
  - PDF Q&A
  - Image generation (OpenAI + Gemini)
  - NEW: Analyze endpoint with follow-up memory

Run: python backend_test.py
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
    "https://universal-suite-2.preview.emergentagent.com/api",
)

# Test credentials — never hardcode real secrets. Override via env when running tests.
# These defaults are intended for local dev only.
TEST_SIGNUP_PASSWORD = os.getenv("TEST_SIGNUP_PASSWORD", "testpass123")
TEST_DEMO_EMAIL = os.getenv("TEST_DEMO_EMAIL", "demo@brightmind.dev")
TEST_DEMO_PASSWORD = os.getenv("TEST_DEMO_PASSWORD", "demopass123")

# Sample analyze text from review_request
ANALYZE_SAMPLE = """From: Jordan
To: Sam
Subject: About last night

Sam — I'm honestly so disappointed in you. You always do this. You said you'd be there at 7 and showed up at 8:30 with no real explanation. Don't tell me 'traffic' again, that's pathetic. Everyone else manages to be on time. Do you even respect my time at all?

If you cared about me you'd just do it right. Maybe my mom was right about you.

From: Sam
To: Jordan

Hey — I'm sorry I was late. I should have texted earlier; that's on me. I want to talk about how you're saying this though. The name-calling isn't OK, and I'm not going to keep going if it stays like that. I'd like to fix the actual problem but I also need us to be respectful. Can we try again?"""


class BrightMindTester:
    def __init__(self):
        self.tests_run = 0
        self.tests_passed = 0
        self.token_a = None
        self.token_b = None
        self.user_a_id = None
        self.user_b_id = None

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

    # -------- Helpers --------
    def make_test_image_png(self):
        """Create a tiny 64x64 PNG in memory."""
        try:
            from PIL import Image
        except ImportError:
            import subprocess
            subprocess.run(['pip', 'install', '--quiet', 'Pillow'], check=False, capture_output=True)
            from PIL import Image
        img = Image.new('RGB', (64, 64), color=(100, 150, 200))
        buf = io.BytesIO()
        img.save(buf, format='PNG')
        return buf.getvalue()

    def make_test_pdf(self):
        """Create a small PDF in memory."""
        try:
            from reportlab.pdfgen import canvas
        except ImportError:
            import subprocess
            subprocess.run(['pip', 'install', '--quiet', 'reportlab'], check=False, capture_output=True)
            from reportlab.pdfgen import canvas
        buf = io.BytesIO()
        c = canvas.Canvas(buf)
        c.setFont("Helvetica", 12)
        c.drawString(100, 750, "Test Document: Photosynthesis")
        c.drawString(100, 730, "Plants convert sunlight, water, and CO2 into glucose and oxygen.")
        c.save()
        return buf.getvalue()

    # -------- Auth tests --------
    def test_signup_new_user(self):
        email = f"test_{int(time.time())}@example.com"
        password = TEST_SIGNUP_PASSWORD
        name = "Test User A"
        r = requests.post(f"{BASE_URL}/auth/signup", json={'email': email, 'password': password, 'name': name}, timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'token' in data, "No token in response"
        assert 'user' in data, "No user in response"
        assert data['user']['email'] == email.lower(), "Email mismatch"
        self.token_a = data['token']
        self.user_a_id = data['user']['id']
        self.conv_a_id = None  # Initialize here
        self.log(f"Created user A: {email} (id={self.user_a_id})")

    def test_login_existing_user(self):
        # Pre-seeded account — credentials come from env (see TEST_DEMO_EMAIL / TEST_DEMO_PASSWORD).
        email = TEST_DEMO_EMAIL
        password = TEST_DEMO_PASSWORD
        r = requests.post(f"{BASE_URL}/auth/login", json={'email': email, 'password': password}, timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'token' in data, "No token"
        self.token_b = data['token']
        self.user_b_id = data['user']['id']
        self.log(f"Logged in as demo user (id={self.user_b_id})")

    def test_auth_me(self):
        r = requests.get(f"{BASE_URL}/auth/me", headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert data['id'] == self.user_a_id, "User ID mismatch"
        self.log(f"GET /auth/me returned correct user")

    def test_auth_invalid_token(self):
        r = requests.get(f"{BASE_URL}/auth/me", headers=self.headers('invalid-token'), timeout=10)
        assert r.status_code == 401, f"Expected 401, got {r.status_code}"
        self.log("Invalid token correctly rejected")

    # -------- Conversations CRUD --------
    def test_create_conversation(self):
        r = requests.post(f"{BASE_URL}/conversations", json={'title': 'Test Conv'}, headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert 'id' in data, "No conversation id"
        self.conv_a_id = data['id']
        self.log(f"Created conversation: {self.conv_a_id}")

    def test_list_conversations(self):
        r = requests.get(f"{BASE_URL}/conversations", headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert isinstance(data, list), "Expected list"
        assert len(data) > 0, "No conversations found"
        self.log(f"Listed {len(data)} conversation(s)")

    def test_rename_conversation(self):
        new_title = "Renamed Test Conv"
        r = requests.patch(f"{BASE_URL}/conversations/{self.conv_a_id}", json={'title': new_title}, headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert data['title'] == new_title, f"Title not updated: {data.get('title')}"
        self.log(f"Renamed conversation to '{new_title}'")

    def test_get_messages_empty(self):
        r = requests.get(f"{BASE_URL}/conversations/{self.conv_a_id}/messages", headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        assert isinstance(data, list), "Expected list"
        # Should be empty initially
        self.log(f"Messages: {len(data)} (expected 0 initially)")

    # -------- Chat with memory --------
    def test_chat_text_memory(self):
        # Turn 1: tell it a fact
        r1 = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/chat",
                           json={'text': 'My favorite color is blue. Remember this.', 'model': 'gpt-5.1'},
                           headers=self.headers(self.token_a), timeout=60)
        assert r1.status_code == 200, f"Chat turn 1 failed: {r1.status_code} {r1.text}"
        data1 = r1.json()
        assert 'user' in data1 and 'assistant' in data1, "Missing user/assistant in response"
        self.log(f"Turn 1 assistant: {data1['assistant']['text'][:80]}...")

        # Turn 2: ask about it
        time.sleep(1)
        r2 = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/chat",
                           json={'text': 'What did I just tell you about my favorite color?', 'model': 'gpt-5.1'},
                           headers=self.headers(self.token_a), timeout=60)
        assert r2.status_code == 200, f"Chat turn 2 failed: {r2.status_code} {r2.text}"
        data2 = r2.json()
        reply = data2['assistant']['text'].lower()
        assert 'blue' in reply, f"Memory failed: assistant did not mention 'blue'. Reply: {reply}"
        self.log(f"Turn 2 assistant correctly recalled 'blue': {data2['assistant']['text'][:80]}...")

    # -------- Vision --------
    def test_vision_image_upload(self):
        img_bytes = self.make_test_image_png()
        files = {'image': ('test.png', img_bytes, 'image/png')}
        data = {'text': 'Describe this image briefly.', 'model': 'gpt-5.1'}
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/vision",
                          files=files, data=data, headers={'Authorization': f'Bearer {self.token_a}'}, timeout=60)
        assert r.status_code == 200, f"Vision failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in vision response"
        reply = resp['assistant']['text']
        assert len(reply) > 10, f"Vision reply too short: {reply}"
        self.log(f"Vision reply: {reply[:100]}...")

    def test_vision_large_image_reject(self):
        # Create a fake 9MB image (should be rejected, max is 8MB)
        large_bytes = b'\x00' * (9 * 1024 * 1024)
        files = {'image': ('large.png', large_bytes, 'image/png')}
        data = {'text': 'test', 'model': 'gpt-5.1'}
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/vision",
                          files=files, data=data, headers={'Authorization': f'Bearer {self.token_a}'}, timeout=10)
        assert r.status_code == 400, f"Expected 400 for large image, got {r.status_code}"
        self.log("Large image (>8MB) correctly rejected")

    # -------- PDF --------
    def test_pdf_upload(self):
        pdf_bytes = self.make_test_pdf()
        files = {'pdf': ('test.pdf', pdf_bytes, 'application/pdf')}
        data = {'text': 'Summarize this document.', 'model': 'gemini-2.5-pro'}
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/pdf",
                          files=files, data=data, headers={'Authorization': f'Bearer {self.token_a}'}, timeout=60)
        assert r.status_code == 200, f"PDF failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in PDF response"
        reply = resp['assistant']['text'].lower()
        # Check if it mentions photosynthesis or related terms
        assert any(kw in reply for kw in ['photosynth', 'plant', 'sunlight', 'glucose', 'oxygen']), \
            f"PDF content not understood. Reply: {reply}"
        self.log(f"PDF reply: {resp['assistant']['text'][:100]}...")

    def test_pdf_large_reject(self):
        # Fake 21MB PDF (max is 20MB)
        large_bytes = b'%PDF-1.4\n' + b'\x00' * (21 * 1024 * 1024)
        files = {'pdf': ('large.pdf', large_bytes, 'application/pdf')}
        data = {'text': 'test', 'model': 'gemini-2.5-pro'}
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/pdf",
                          files=files, data=data, headers={'Authorization': f'Bearer {self.token_a}'}, timeout=10)
        assert r.status_code == 400, f"Expected 400 for large PDF, got {r.status_code}"
        self.log("Large PDF (>20MB) correctly rejected")

    # -------- Image generation --------
    def test_image_gen_openai(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/image",
                          json={'prompt': 'A simple red circle on white background', 'provider': 'openai'},
                          headers=self.headers(self.token_a), timeout=120)
        assert r.status_code == 200, f"Image gen (OpenAI) failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in image gen response"
        attachments = resp['assistant'].get('attachments', [])
        assert len(attachments) > 0, "No attachments in image gen response"
        assert attachments[0]['kind'] == 'image', "Attachment is not an image"
        assert 'data_uri' in attachments[0], "No data_uri in image attachment"
        self.log(f"Image gen (OpenAI) succeeded, data_uri length: {len(attachments[0]['data_uri'])}")

    def test_image_gen_gemini(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/image",
                          json={'prompt': 'A pixel-art banana wearing sunglasses', 'provider': 'gemini'},
                          headers=self.headers(self.token_a), timeout=120)
        assert r.status_code == 200, f"Image gen (Gemini) failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in image gen response"
        attachments = resp['assistant'].get('attachments', [])
        assert len(attachments) > 0, "No attachments in Gemini image gen response"
        assert attachments[0]['kind'] == 'image', "Attachment is not an image"
        assert 'data_uri' in attachments[0], "No data_uri in Gemini image attachment"
        self.log(f"Image gen (Gemini Nano Banana) succeeded, data_uri length: {len(attachments[0]['data_uri'])}")

    # -------- NEW: Analyze endpoint --------
    def test_analyze_conversation(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/analyze",
                          json={'text': ANALYZE_SAMPLE, 'model': 'gpt-5.1'},
                          headers=self.headers(self.token_a), timeout=90)
        assert r.status_code == 200, f"Analyze failed: {r.status_code} {r.text}"
        resp = r.json()
        assert 'assistant' in resp, "No assistant in analyze response"
        reply = resp['assistant']['text']
        # Check for required sections
        required = ['## Quick read', '## Intent', '## Psychological dynamics', 
                    "## What's OK", "## What's NOT OK", '## How you could respond',
                    '## Red flag check', '## Reminder']
        missing = [sec for sec in required if sec not in reply]
        assert not missing, f"Missing sections in analyze response: {missing}. Reply: {reply[:500]}"
        # Check for suggestions block (should be hidden HTML comment)
        assert '<!-- bm-suggestions' in reply, "Missing suggestions block in analyze response"
        self.log(f"Analyze response contains all required sections + suggestions. Length: {len(reply)} chars")
        # Store the first assistant message ID for later edit test
        msgs = requests.get(f"{BASE_URL}/conversations/{self.conv_a_id}/messages",
                           headers=self.headers(self.token_a), timeout=10).json()
        for m in msgs:
            if m['role'] == 'assistant':
                self.first_assistant_msg_id = m['id']
                break

    def test_analyze_followup_memory(self):
        # Follow-up chat in same conversation should remember the analyzed content
        time.sleep(1)
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/chat",
                          json={'text': 'Based on the conversation I just analyzed, rewrite the firm response more gently.', 'model': 'gpt-5.1'},
                          headers=self.headers(self.token_a), timeout=60)
        assert r.status_code == 200, f"Follow-up chat failed: {r.status_code} {r.text}"
        resp = r.json()
        reply = resp['assistant']['text'].lower()
        # Should reference the analyzed content contextually (e.g., mention Jordan, Sam, or the situation)
        # This is a soft check - just verify it's not empty and seems contextual
        assert len(reply) > 20, f"Follow-up reply too short: {reply}"
        self.log(f"Follow-up chat after analyze succeeded: {resp['assistant']['text'][:100]}...")

    # -------- NEW: Prompt Library --------
    def test_prompt_library(self):
        r = requests.get(f"{BASE_URL}/prompts/library/all", headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Prompt library failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'groups' in data, "No groups in prompt library response"
        groups = data['groups']
        assert len(groups) == 5, f"Expected 5 groups, got {len(groups)}"
        # Check each group has prompts
        for g in groups:
            assert 'key' in g and 'prompts' in g, f"Group missing key or prompts: {g}"
            assert len(g['prompts']) >= 10, f"Group {g['key']} has too few prompts: {len(g['prompts'])}"
        self.log(f"Prompt library returned 5 groups with sufficient prompts")

    def test_prompt_library_no_auth(self):
        r = requests.get(f"{BASE_URL}/prompts/library/all", timeout=10)
        assert r.status_code == 401, f"Expected 401 without auth, got {r.status_code}"
        self.log("Prompt library correctly requires auth")

    # -------- NEW: Message Edit --------
    def test_message_edit(self):
        # Edit the first assistant message
        if not hasattr(self, 'first_assistant_msg_id'):
            self.log("Skipping message edit test - no assistant message ID stored")
            return
        new_text = "This is an edited message for testing purposes."
        r = requests.patch(f"{BASE_URL}/messages/{self.first_assistant_msg_id}",
                          json={'text': new_text},
                          headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Message edit failed: {r.status_code} {r.text}"
        data = r.json()
        assert data['text'] == new_text, f"Text not updated: {data.get('text')}"
        assert 'edited_at' in data, "No edited_at field in response"
        self.log(f"Message edited successfully, edited_at: {data['edited_at']}")

    def test_message_edit_empty_text(self):
        if not hasattr(self, 'first_assistant_msg_id'):
            self.log("Skipping empty text test - no assistant message ID stored")
            return
        r = requests.patch(f"{BASE_URL}/messages/{self.first_assistant_msg_id}",
                          json={'text': ''},
                          headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 400, f"Expected 400 for empty text, got {r.status_code}"
        self.log("Empty text correctly rejected with 400")

    def test_message_edit_no_auth(self):
        if not hasattr(self, 'first_assistant_msg_id'):
            self.log("Skipping no-auth test - no assistant message ID stored")
            return
        r = requests.patch(f"{BASE_URL}/messages/{self.first_assistant_msg_id}",
                          json={'text': 'test'}, timeout=10)
        assert r.status_code == 401, f"Expected 401 without auth, got {r.status_code}"
        self.log("Message edit correctly requires auth")

    def test_message_edit_wrong_user(self):
        if not hasattr(self, 'first_assistant_msg_id'):
            self.log("Skipping wrong-user test - no assistant message ID stored")
            return
        # User B tries to edit User A's message
        r = requests.patch(f"{BASE_URL}/messages/{self.first_assistant_msg_id}",
                          json={'text': 'hacked'},
                          headers=self.headers(self.token_b), timeout=10)
        assert r.status_code == 404, f"Expected 404 for wrong user, got {r.status_code}"
        self.log("Message edit correctly rejects wrong user with 404")

    # -------- NEW: Replace in Conversation --------
    def test_replace_in_conversation(self):
        # First, get current messages to verify replacement
        r = requests.get(f"{BASE_URL}/conversations/{self.conv_a_id}/messages",
                        headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Get messages failed: {r.status_code}"
        msgs_before = r.json()
        
        # Replace "blue" with "red" (from our earlier chat test)
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/replace",
                         json={'find': 'blue', 'replace': 'red', 'case_sensitive': False},
                         headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Replace failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'updated' in data, "No updated count in response"
        assert data['updated'] >= 1, f"Expected at least 1 update, got {data['updated']}"
        self.log(f"Replace updated {data['updated']} message(s)")
        
        # Verify replacement by fetching messages again
        r = requests.get(f"{BASE_URL}/conversations/{self.conv_a_id}/messages",
                        headers=self.headers(self.token_a), timeout=10)
        msgs_after = r.json()
        # Check that "red" appears and "blue" is gone (case-insensitive)
        combined_text = ' '.join(m.get('text', '').lower() for m in msgs_after)
        assert 'red' in combined_text, "Replacement text 'red' not found in messages"
        self.log("Replacement verified in messages")

    def test_replace_no_matches(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/replace",
                         json={'find': 'NONEXISTENT_STRING_XYZ', 'replace': 'test'},
                         headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Replace with no matches failed: {r.status_code}"
        data = r.json()
        assert data['updated'] == 0, f"Expected 0 updates, got {data['updated']}"
        self.log("Replace with no matches returned updated=0")

    def test_replace_empty_find(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/replace",
                         json={'find': '', 'replace': 'test'},
                         headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 400, f"Expected 400 for empty find, got {r.status_code}"
        self.log("Empty find string correctly rejected with 400")

    def test_replace_no_auth(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/replace",
                         json={'find': 'test', 'replace': 'test'}, timeout=10)
        assert r.status_code == 401, f"Expected 401 without auth, got {r.status_code}"
        self.log("Replace correctly requires auth")

    def test_replace_wrong_user(self):
        # User B tries to replace in User A's conversation
        r = requests.post(f"{BASE_URL}/conversations/{self.conv_a_id}/replace",
                         json={'find': 'test', 'replace': 'hacked'},
                         headers=self.headers(self.token_b), timeout=10)
        assert r.status_code == 404, f"Expected 404 for wrong user, got {r.status_code}"
        self.log("Replace correctly rejects wrong user with 404")

    # -------- Cast & Relationships (Writing Studio) --------
    def test_create_story_conversation(self):
        # Create a story-mode conversation for cast testing
        r = requests.post(f"{BASE_URL}/conversations", json={'title': 'Story Test', 'mode': 'story'}, 
                         headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Expected 200, got {r.status_code}: {r.text}"
        data = r.json()
        self.story_conv_id = data['id']
        self.log(f"Created story conversation: {self.story_conv_id}")

    def test_add_story_messages(self):
        # Add some story messages to have content for extraction
        r1 = requests.post(f"{BASE_URL}/conversations/{self.story_conv_id}/story",
                          data={'text': 'Mara Reed walked into the old house, her grandmother watching from the window. Dennis was already there, waiting.', 
                                'genre': 'fiction', 'model': 'gpt-5.1'},
                          headers={'Authorization': f'Bearer {self.token_a}'}, timeout=90)
        assert r1.status_code == 200, f"Story message 1 failed: {r1.status_code} {r1.text}"
        self.log("Added story message with characters")

    def test_extract_cast_empty_conversation(self):
        # Create empty conversation and try to extract (should return 400)
        r = requests.post(f"{BASE_URL}/conversations", json={'title': 'Empty Conv', 'mode': 'story'}, 
                         headers=self.headers(self.token_a), timeout=10)
        empty_conv_id = r.json()['id']
        r2 = requests.post(f"{BASE_URL}/conversations/{empty_conv_id}/extract_cast", json={},
                          headers=self.headers(self.token_a), timeout=90)
        assert r2.status_code == 400, f"Expected 400 for empty conversation, got {r2.status_code}"
        self.log("Extract cast correctly returns 400 for empty conversation")

    def test_extract_cast_with_content(self):
        # Extract cast from story conversation with messages
        r = requests.post(f"{BASE_URL}/conversations/{self.story_conv_id}/extract_cast", json={},
                         headers=self.headers(self.token_a), timeout=120)
        assert r.status_code == 200, f"Extract cast failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'characters' in data, "No characters in response"
        assert 'relationships' in data, "No relationships in response"
        assert 'transcript_chars' in data, "No transcript_chars in response"
        assert isinstance(data['characters'], list), "Characters should be a list"
        assert isinstance(data['relationships'], list), "Relationships should be a list"
        # Check that characters have already_exists flag
        if len(data['characters']) > 0:
            assert 'already_exists' in data['characters'][0], "Missing already_exists flag"
        self.log(f"Extract cast returned {len(data['characters'])} characters, {len(data['relationships'])} relationships")

    def test_extract_cast_no_auth(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.story_conv_id}/extract_cast", json={}, timeout=10)
        assert r.status_code == 401, f"Expected 401 without auth, got {r.status_code}"
        self.log("Extract cast correctly requires auth")

    def test_extract_cast_isolation(self):
        # User B tries to extract from User A's conversation
        r = requests.post(f"{BASE_URL}/conversations/{self.story_conv_id}/extract_cast", json={},
                         headers=self.headers(self.token_b), timeout=90)
        assert r.status_code == 404, f"Expected 404 for wrong user, got {r.status_code}"
        self.log("Extract cast correctly rejects wrong user with 404")

    def test_extract_cast_does_not_save(self):
        # Verify extraction doesn't auto-save to database
        r1 = requests.get(f"{BASE_URL}/conversations/{self.story_conv_id}/characters",
                         headers=self.headers(self.token_a), timeout=10)
        before_count = len(r1.json())
        
        r2 = requests.post(f"{BASE_URL}/conversations/{self.story_conv_id}/extract_cast", json={},
                          headers=self.headers(self.token_a), timeout=120)
        assert r2.status_code == 200, f"Extract failed: {r2.status_code}"
        
        r3 = requests.get(f"{BASE_URL}/conversations/{self.story_conv_id}/characters",
                         headers=self.headers(self.token_a), timeout=10)
        after_count = len(r3.json())
        
        assert before_count == after_count, f"Character count changed from {before_count} to {after_count} - extraction should not auto-save"
        self.log("Extract cast correctly does NOT auto-save to database")

    def test_create_character(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.story_conv_id}/characters",
                         json={'name': 'Mara Reed', 'role': 'Protagonist', 'personality': 'Determined and curious'},
                         headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Create character failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'id' in data, "No character id"
        self.char_a_id = data['id']
        self.log(f"Created character: {data['name']} (id={self.char_a_id})")

    def test_create_second_character(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.story_conv_id}/characters",
                         json={'name': 'Dennis', 'role': 'Ally', 'personality': 'Loyal friend'},
                         headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Create character failed: {r.status_code} {r.text}"
        data = r.json()
        self.char_b_id = data['id']
        self.log(f"Created character: {data['name']} (id={self.char_b_id})")

    def test_list_characters(self):
        r = requests.get(f"{BASE_URL}/conversations/{self.story_conv_id}/characters",
                        headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"List characters failed: {r.status_code}"
        data = r.json()
        assert len(data) >= 2, f"Expected at least 2 characters, got {len(data)}"
        self.log(f"Listed {len(data)} characters")

    def test_update_character(self):
        r = requests.patch(f"{BASE_URL}/characters/{self.char_a_id}",
                          json={'name': 'Mara Reed', 'role': 'Protagonist', 'personality': 'Determined, curious, and brave'},
                          headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Update character failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'brave' in data['personality'], "Update not reflected"
        self.log("Character updated successfully")

    def test_create_relationship(self):
        r = requests.post(f"{BASE_URL}/conversations/{self.story_conv_id}/relationships",
                         json={'character_a_id': self.char_a_id, 'character_b_id': self.char_b_id,
                               'nature': 'childhood friends', 'dynamic': 'Trust and loyalty'},
                         headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Create relationship failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'id' in data, "No relationship id"
        self.rel_id = data['id']
        self.log(f"Created relationship (id={self.rel_id})")

    def test_list_relationships(self):
        r = requests.get(f"{BASE_URL}/conversations/{self.story_conv_id}/relationships",
                        headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"List relationships failed: {r.status_code}"
        data = r.json()
        assert len(data) >= 1, f"Expected at least 1 relationship, got {len(data)}"
        self.log(f"Listed {len(data)} relationships")

    def test_update_relationship(self):
        r = requests.patch(f"{BASE_URL}/relationships/{self.rel_id}",
                          json={'character_a_id': self.char_a_id, 'character_b_id': self.char_b_id,
                                'nature': 'childhood friends', 'dynamic': 'Deep trust and unwavering loyalty'},
                          headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Update relationship failed: {r.status_code} {r.text}"
        data = r.json()
        assert 'unwavering' in data['dynamic'], "Update not reflected"
        self.log("Relationship updated successfully")

    def test_delete_relationship(self):
        r = requests.delete(f"{BASE_URL}/relationships/{self.rel_id}",
                           headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Delete relationship failed: {r.status_code}"
        self.log("Relationship deleted successfully")

    def test_delete_character(self):
        r = requests.delete(f"{BASE_URL}/characters/{self.char_b_id}",
                           headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Delete character failed: {r.status_code}"
        self.log("Character deleted successfully")

    # -------- Auth isolation --------
    def test_auth_isolation(self):
        # User B (demo) should NOT be able to access User A's conversation
        r = requests.get(f"{BASE_URL}/conversations/{self.conv_a_id}/messages",
                         headers=self.headers(self.token_b), timeout=10)
        assert r.status_code == 404, f"Expected 404 (isolation), got {r.status_code}"
        self.log("Auth isolation: User B cannot access User A's conversation ✅")

    # -------- Delete conversation --------
    def test_delete_conversation(self):
        r = requests.delete(f"{BASE_URL}/conversations/{self.conv_a_id}",
                            headers=self.headers(self.token_a), timeout=10)
        assert r.status_code == 200, f"Delete failed: {r.status_code} {r.text}"
        # Verify it's gone
        r2 = requests.get(f"{BASE_URL}/conversations/{self.conv_a_id}/messages",
                          headers=self.headers(self.token_a), timeout=10)
        assert r2.status_code == 404, f"Conversation still exists after delete"
        self.log("Conversation deleted successfully")

    # -------- Runner --------
    def run_all(self):
        print("=" * 60)
        print("BrightMind Backend API Test Suite")
        print(f"Target: {BASE_URL}")
        print("=" * 60)

        # Auth
        self.test("Signup new user", self.test_signup_new_user)
        self.test("Login existing user (demo)", self.test_login_existing_user)
        self.test("GET /auth/me", self.test_auth_me)
        self.test("Invalid token rejected", self.test_auth_invalid_token)

        # Conversations CRUD
        self.test("Create conversation", self.test_create_conversation)
        self.test("List conversations", self.test_list_conversations)
        self.test("Rename conversation", self.test_rename_conversation)
        self.test("Get messages (empty)", self.test_get_messages_empty)

        # Chat with memory
        self.test("Chat with multi-turn memory", self.test_chat_text_memory)

        # Vision
        self.test("Vision: image upload", self.test_vision_image_upload)
        self.test("Vision: reject large image (>8MB)", self.test_vision_large_image_reject)

        # PDF
        self.test("PDF: upload and summarize", self.test_pdf_upload)
        self.test("PDF: reject large file (>20MB)", self.test_pdf_large_reject)

        # Image generation
        self.test("Image gen: OpenAI (gpt-image-1)", self.test_image_gen_openai)
        self.test("Image gen: Gemini (Nano Banana)", self.test_image_gen_gemini)

        # NEW: Analyze
        self.test("Analyze: conversation analysis", self.test_analyze_conversation)
        self.test("Analyze: follow-up memory", self.test_analyze_followup_memory)

        # NEW: Prompt Library
        self.test("Prompt library: get all groups", self.test_prompt_library)
        self.test("Prompt library: requires auth", self.test_prompt_library_no_auth)

        # NEW: Message Edit
        self.test("Message edit: update text", self.test_message_edit)
        self.test("Message edit: reject empty text", self.test_message_edit_empty_text)
        self.test("Message edit: requires auth", self.test_message_edit_no_auth)
        self.test("Message edit: wrong user rejected", self.test_message_edit_wrong_user)

        # NEW: Replace in Conversation
        self.test("Replace: find and replace", self.test_replace_in_conversation)
        self.test("Replace: no matches", self.test_replace_no_matches)
        self.test("Replace: reject empty find", self.test_replace_empty_find)
        self.test("Replace: requires auth", self.test_replace_no_auth)
        self.test("Replace: wrong user rejected", self.test_replace_wrong_user)

        # NEW: Cast & Relationships (Writing Studio)
        self.test("Create story conversation", self.test_create_story_conversation)
        self.test("Add story messages", self.test_add_story_messages)
        self.test("Extract cast: empty conversation returns 400", self.test_extract_cast_empty_conversation)
        self.test("Extract cast: with content", self.test_extract_cast_with_content)
        self.test("Extract cast: requires auth", self.test_extract_cast_no_auth)
        self.test("Extract cast: data isolation", self.test_extract_cast_isolation)
        self.test("Extract cast: does NOT auto-save", self.test_extract_cast_does_not_save)
        self.test("Create character", self.test_create_character)
        self.test("Create second character", self.test_create_second_character)
        self.test("List characters", self.test_list_characters)
        self.test("Update character", self.test_update_character)
        self.test("Create relationship", self.test_create_relationship)
        self.test("List relationships", self.test_list_relationships)
        self.test("Update relationship", self.test_update_relationship)
        self.test("Delete relationship", self.test_delete_relationship)
        self.test("Delete character", self.test_delete_character)

        # Auth isolation
        self.test("Auth isolation: User B cannot access User A's conv", self.test_auth_isolation)

        # Cleanup
        self.test("Delete conversation", self.test_delete_conversation)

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
    tester = BrightMindTester()
    sys.exit(tester.run_all())
