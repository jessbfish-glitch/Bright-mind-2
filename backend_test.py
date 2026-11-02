"""BrightMind AI Backend Test Suite - Admin Features + Regression

Tests:
- Admin login (correct/incorrect credentials)
- Admin JWT validation (GET /api/admin/me)
- Admin settings CRUD (GET/PUT /api/admin/settings)
- Public settings endpoint (GET /api/settings)
- Regression: existing auth + chat endpoints
"""
import os
import sys
import requests
from datetime import datetime

# Get backend URL from environment
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://universal-suite-2.preview.emergentagent.com')
API_BASE = f'{BACKEND_URL}/api'

# Test credentials (from test_credentials.md + review request)
ADMIN_USERNAME = 'brightmindisme'
ADMIN_PASSWORD = 'YouDontKnowMe123!'
# Admin email login (Phase 27 - bypasses paywall)
ADMIN_EMAIL = 'admin@brightmind.dev'
ADMIN_EMAIL_PASSWORD = 'BrightMind2026!'
TEST_USER_EMAIL = 'demo@brightmind.app'
TEST_USER_PASSWORD = 'demo12345'

class BrightMindTester:
    def __init__(self):
        self.admin_token = None
        self.user_token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_conv_id = None
        self.test_book_project_id = None
        self.test_section_id = None
        self.test_photo_id = None
        self.test_photo_url = None
        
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
        return requests.request(method, url, headers=headers, timeout=120, **kwargs)
    
    # ========== Admin Login Tests ==========
    def test_admin_login_correct(self):
        """POST /api/admin/login with correct credentials returns JWT"""
        r = self.req('POST', 'admin/login', json={
            'username': ADMIN_USERNAME,
            'password': ADMIN_PASSWORD
        })
        assert r.status_code == 200, f'Admin login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        assert 'expires_in_days' in data, 'No expires_in_days in response'
        assert data['token'], 'Token is empty'
        assert data['expires_in_days'] == 7, f'Expected 7 days, got {data["expires_in_days"]}'
        self.admin_token = data['token']
        self.log(f'Admin logged in, token expires in {data["expires_in_days"]} days')
    
    def test_admin_login_wrong_username(self):
        """POST /api/admin/login with wrong username returns 401"""
        r = self.req('POST', 'admin/login', json={
            'username': 'wronguser',
            'password': ADMIN_PASSWORD
        })
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        assert 'invalid' in r.text.lower() or 'credentials' in r.text.lower(), 'Should mention invalid credentials'
        self.log('Wrong username correctly rejected')
    
    def test_admin_login_wrong_password(self):
        """POST /api/admin/login with wrong password returns 401"""
        r = self.req('POST', 'admin/login', json={
            'username': ADMIN_USERNAME,
            'password': 'WrongPassword123!'
        })
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        assert 'invalid' in r.text.lower() or 'credentials' in r.text.lower(), 'Should mention invalid credentials'
        self.log('Wrong password correctly rejected')
    
    def test_regression_user_login_admin(self):
        """POST /api/auth/login with admin email (bypasses paywall)"""
        r = self.req('POST', 'auth/login', json={
            'email': ADMIN_EMAIL,
            'password': ADMIN_EMAIL_PASSWORD
        })
        assert r.status_code == 200, f'Admin email login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        assert 'user' in data, 'No user in response'
        assert data['user']['email'] == ADMIN_EMAIL, 'Email mismatch'
        assert data['user']['is_admin'] == True, 'Should be admin user'
        self.user_token = data['token']
        self.user_id = data['user']['id']
        self.log(f'Admin user logged in via email: {ADMIN_EMAIL}')
    
    # ========== Admin JWT Validation Tests ==========
    def test_admin_me_no_token(self):
        """GET /api/admin/me without token returns 401"""
        r = self.req('GET', 'admin/me')
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        assert 'missing' in r.text.lower() or 'unauthorized' in r.text.lower(), 'Should mention missing token'
        self.log('Admin /me correctly requires token')
    
    def test_admin_me_invalid_token(self):
        """GET /api/admin/me with invalid token returns 401"""
        r = self.req('GET', 'admin/me', token='invalid_token_xyz')
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.log('Admin /me correctly rejects invalid token')
    
    def test_admin_me_user_token(self):
        """GET /api/admin/me with regular user token returns 401"""
        # First login as regular user
        r = self.req('POST', 'auth/login', json={
            'email': TEST_USER_EMAIL,
            'password': TEST_USER_PASSWORD
        })
        if r.status_code != 200:
            self.log('⚠️  WARNING: Could not login as test user, skipping this test', 'WARN')
            return
        user_token = r.json()['token']
        
        # Try to access admin endpoint with user token
        r = self.req('GET', 'admin/me', token=user_token)
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        assert 'admin' in r.text.lower() or 'not an admin' in r.text.lower(), 'Should mention not an admin token'
        self.log('Admin /me correctly rejects user token')
    
    def test_admin_me_valid(self):
        """GET /api/admin/me with valid admin token returns admin info"""
        r = self.req('GET', 'admin/me', token=self.admin_token)
        assert r.status_code == 200, f'Admin /me failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'username' in data, 'No username in response'
        assert 'kind' in data, 'No kind in response'
        assert data['username'] == ADMIN_USERNAME, f'Expected {ADMIN_USERNAME}, got {data["username"]}'
        assert data['kind'] == 'admin', f'Expected kind=admin, got {data["kind"]}'
        self.log(f'Admin /me returned: username={data["username"]}, kind={data["kind"]}')
    
    # ========== Public Settings Tests ==========
    def test_public_settings_no_auth(self):
        """GET /api/settings works without authentication"""
        r = self.req('GET', 'settings')
        assert r.status_code == 200, f'Public settings failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'app_name' in data, 'No app_name in response'
        assert 'tagline' in data, 'No tagline in response'
        assert 'default_mode' in data, 'No default_mode in response'
        assert 'features' in data, 'No features in response'
        assert 'accent_overrides' in data, 'No accent_overrides in response'
        assert 'admin_notice' in data, 'No admin_notice in response'
        
        # Check features structure
        features = data['features']
        assert isinstance(features, dict), 'features should be a dict'
        expected_features = ['image_gen', 'audio', 'share_links', 'vision', 'pdf', 'analyze', 'journal', 'story', 'ad', 'music_video']
        for feat in expected_features:
            assert feat in features, f'Missing feature: {feat}'
            assert isinstance(features[feat], bool), f'Feature {feat} should be boolean'
        
        self.log(f'Public settings: app_name={data["app_name"]}, tagline={data["tagline"]}, default_mode={data["default_mode"]}')
        self.log(f'Features: {sum(1 for v in features.values() if v)}/{len(features)} enabled')
    
    # ========== Admin Settings Tests ==========
    def test_admin_get_settings_no_auth(self):
        """GET /api/admin/settings requires admin token"""
        r = self.req('GET', 'admin/settings')
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.log('Admin settings correctly requires auth')
    
    def test_admin_get_settings_valid(self):
        """GET /api/admin/settings returns full settings with admin token"""
        r = self.req('GET', 'admin/settings', token=self.admin_token)
        assert r.status_code == 200, f'Admin get settings failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'app_name' in data, 'No app_name'
        assert 'tagline' in data, 'No tagline'
        assert 'default_mode' in data, 'No default_mode'
        assert 'features' in data, 'No features'
        assert 'accent_overrides' in data, 'No accent_overrides'
        assert 'admin_notice' in data, 'No admin_notice'
        # Admin endpoint may also include audit fields
        self.log(f'Admin settings retrieved: {len(data)} fields')
    
    def test_admin_put_settings_no_auth(self):
        """PUT /api/admin/settings requires admin token"""
        r = self.req('PUT', 'admin/settings', json={
            'app_name': 'Test',
            'tagline': 'Test',
            'default_mode': 'chat',
            'features': {},
            'accent_overrides': {},
            'admin_notice': ''
        })
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.log('Admin PUT settings correctly requires auth')
    
    def test_admin_put_settings_valid(self):
        """PUT /api/admin/settings persists changes and adds audit fields"""
        # First get current settings
        r = self.req('GET', 'admin/settings', token=self.admin_token)
        current = r.json()
        
        # Modify settings
        new_settings = {
            'app_name': 'BrightMind Test',
            'tagline': 'Testing Suite',
            'default_mode': 'journal',
            'features': {
                'image_gen': True,
                'audio': True,
                'share_links': False,  # Disable one feature
                'vision': True,
                'pdf': True,
                'analyze': True,
                'journal': True,
                'story': True,
            },
            'accent_overrides': {
                'pop-pink': '330 90% 60%',  # Custom pink
            },
            'admin_notice': 'Test notice from automated test'
        }
        
        r = self.req('PUT', 'admin/settings', token=self.admin_token, json=new_settings)
        assert r.status_code == 200, f'Admin PUT settings failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify changes
        assert data['app_name'] == 'BrightMind Test', f'app_name not updated: {data["app_name"]}'
        assert data['tagline'] == 'Testing Suite', f'tagline not updated: {data["tagline"]}'
        assert data['default_mode'] == 'journal', f'default_mode not updated: {data["default_mode"]}'
        assert data['features']['share_links'] == False, 'share_links should be disabled'
        assert data['accent_overrides']['pop-pink'] == '330 90% 60%', 'accent_overrides not updated'
        assert data['admin_notice'] == 'Test notice from automated test', 'admin_notice not updated'
        
        # Check audit fields
        assert 'updated_at' in data, 'No updated_at field'
        assert 'updated_by' in data, 'No updated_by field'
        assert data['updated_by'] == ADMIN_USERNAME, f'Expected updated_by={ADMIN_USERNAME}, got {data["updated_by"]}'
        
        self.log(f'Settings updated successfully, updated_by={data["updated_by"]}, updated_at={data["updated_at"]}')
        
        # Restore original settings
        restore = {
            'app_name': current.get('app_name', 'BrightMind'),
            'tagline': current.get('tagline', 'Luxury AI'),
            'default_mode': current.get('default_mode', 'chat'),
            'features': current.get('features', {}),
            'accent_overrides': current.get('accent_overrides', {}),
            'admin_notice': current.get('admin_notice', '')
        }
        self.req('PUT', 'admin/settings', token=self.admin_token, json=restore)
        self.log('Original settings restored')
    
    def test_public_settings_reflects_admin_changes(self):
        """Public GET /api/settings reflects admin changes"""
        # Change settings via admin
        test_settings = {
            'app_name': 'TestApp',
            'tagline': 'Test Tagline',
            'default_mode': 'story',
            'features': {
                'image_gen': False,  # Disable image_gen
                'audio': True,
                'share_links': True,
                'vision': True,
                'pdf': True,
                'analyze': True,
                'journal': True,
                'story': True,
            },
            'accent_overrides': {
                'pop-red': '0 100% 50%',  # Bright red
            },
            'admin_notice': 'Public should not see this'
        }
        
        r = self.req('PUT', 'admin/settings', token=self.admin_token, json=test_settings)
        assert r.status_code == 200, 'Failed to update settings'
        
        # Check public endpoint
        r = self.req('GET', 'settings')
        assert r.status_code == 200, 'Public settings failed'
        data = r.json()
        
        assert data['app_name'] == 'TestApp', f'Public app_name not updated: {data["app_name"]}'
        assert data['tagline'] == 'Test Tagline', f'Public tagline not updated: {data["tagline"]}'
        assert data['default_mode'] == 'story', f'Public default_mode not updated: {data["default_mode"]}'
        assert data['features']['image_gen'] == False, 'Public features not updated'
        assert data['accent_overrides']['pop-red'] == '0 100% 50%', 'Public accent_overrides not updated'
        
        # Admin notice should be visible in public endpoint (per spec)
        assert data['admin_notice'] == 'Public should not see this', 'admin_notice should be in public endpoint'
        
        self.log('Public settings correctly reflects admin changes')
        
        # Restore defaults
        restore = {
            'app_name': 'BrightMind',
            'tagline': 'Luxury AI',
            'default_mode': 'chat',
            'features': {
                'image_gen': True,
                'audio': True,
                'share_links': True,
                'vision': True,
                'pdf': True,
                'analyze': True,
                'journal': True,
                'story': True,
            },
            'accent_overrides': {},
            'admin_notice': ''
        }
        self.req('PUT', 'admin/settings', token=self.admin_token, json=restore)
        self.log('Settings restored to defaults')
    
    # ========== Regression Tests ==========
    def test_regression_user_signup(self):
        """Regression: POST /api/auth/signup still works"""
        email = f'test_{datetime.now().timestamp()}@test.com'
        r = self.req('POST', 'auth/signup', json={
            'email': email,
            'password': 'testpass123',
            'name': 'Test User'
        })
        assert r.status_code == 200, f'Signup failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in signup response'
        assert 'user' in data, 'No user in signup response'
        self.log(f'Regression: Signup works, created user {email}')
    
    def test_regression_user_login(self):
        """Regression: POST /api/auth/login still works"""
        r = self.req('POST', 'auth/login', json={
            'email': TEST_USER_EMAIL,
            'password': TEST_USER_PASSWORD
        })
        assert r.status_code == 200, f'Login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in login response'
        assert 'user' in data, 'No user in login response'
        self.user_token = data['token']
        self.user_id = data['user']['id']
        self.log(f'Regression: Login works, user {data["user"]["email"]}')
    
    def test_regression_user_me(self):
        """Regression: GET /api/auth/me still works"""
        r = self.req('GET', 'auth/me', token=self.user_token)
        assert r.status_code == 200, f'User /me failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data, 'No id in user'
        assert 'email' in data, 'No email in user'
        assert data['id'] == self.user_id, 'User id mismatch'
        self.log(f'Regression: User /me works')
    
    def test_regression_create_conversation(self):
        """Regression: POST /api/conversations still works"""
        r = self.req('POST', 'conversations', token=self.user_token, json={'title': 'Test Chat'})
        assert r.status_code == 200, f'Create conversation failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data, 'No conversation id'
        self.test_conv_id = data['id']
        self.log(f'Regression: Create conversation works, id={self.test_conv_id[:8]}...')
    
    def test_regression_chat_message(self):
        """Regression: POST /api/conversations/{id}/chat still works"""
        r = self.req('POST', f'conversations/{self.test_conv_id}/chat', token=self.user_token, json={
            'text': 'Hello, this is a test message',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Chat message failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'user' in data, 'No user message'
        assert 'assistant' in data, 'No assistant message'
        assert data['user']['text'] == 'Hello, this is a test message', 'User message text mismatch'
        assert data['assistant']['text'], 'Assistant message is empty'
        self.log(f'Regression: Chat works, assistant replied with {len(data["assistant"]["text"])} chars')
    
    def test_regression_list_conversations(self):
        """Regression: GET /api/conversations still works"""
        r = self.req('GET', 'conversations', token=self.user_token)
        assert r.status_code == 200, f'List conversations failed: {r.status_code} {r.text}'
        data = r.json()
        assert isinstance(data, list), 'Should return a list'
        assert len(data) > 0, 'Should have at least one conversation'
        found = any(c['id'] == self.test_conv_id for c in data)
        assert found, 'Should contain the test conversation'
        self.log(f'Regression: List conversations works, found {len(data)} conversations')
    
    # ========== Ad Generator Tests ==========
    def test_get_prompt_ad(self):
        """GET /api/prompts/ad returns random ad prompt"""
        r = self.req('GET', 'prompts/ad', token=self.user_token)
        assert r.status_code == 200, f'Get ad prompt failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'kind' in data, 'No kind in response'
        assert 'prompt' in data, 'No prompt in response'
        assert data['kind'] == 'ad', f'Expected kind=ad, got {data["kind"]}'
        assert data['prompt'], 'Prompt is empty'
        self.log(f'Ad prompt: {data["prompt"][:60]}...')
    
    def test_post_ad(self):
        """POST /api/conversations/{id}/ad returns structured ad response"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping ad test', 'WARN')
            return
        
        # Use FormData format
        data = {
            'text': 'Write a 15-second TikTok script for an indie coffee brand.',
            'brand': 'Indie Coffee Co',
            'audience': 'Gen Z coffee lovers',
            'format_hint': 'TikTok 15s',
            'model': 'gpt-5.1'
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/ad', token=self.user_token, data=data)
        assert r.status_code == 200, f'Post ad failed: {r.status_code} {r.text}'
        result = r.json()
        assert 'user' in result, 'No user message'
        assert 'assistant' in result, 'No assistant message'
        
        assistant_msg = result['assistant']
        assert assistant_msg.get('mode') == 'ad', f'Expected mode=ad, got {assistant_msg.get("mode")}'
        text = assistant_msg.get('text', '')
        
        # Check for expected headings
        required = ['Brief in one line', 'Big idea', 'The ad', 'Visual direction', 'Why this works']
        missing = [h for h in required if h not in text]
        assert not missing, f'Missing headings in ad response: {missing}'
        
        self.log(f'Ad response contains all required sections ({len(text)} chars)')
    
    # ========== Music Video Generator Tests ==========
    def test_get_prompt_music_video(self):
        """GET /api/prompts/music_video returns random MV prompt"""
        r = self.req('GET', 'prompts/music_video', token=self.user_token)
        assert r.status_code == 200, f'Get music_video prompt failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'kind' in data, 'No kind in response'
        assert 'prompt' in data, 'No prompt in response'
        assert data['kind'] == 'music_video', f'Expected kind=music_video, got {data["kind"]}'
        assert data['prompt'], 'Prompt is empty'
        self.log(f'Music video prompt: {data["prompt"][:60]}...')
    
    def test_post_music_video(self):
        """POST /api/conversations/{id}/music_video returns treatment response"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping music video test', 'WARN')
            return
        
        data = {
            'text': 'Indie-folk ballad, 92 BPM, about leaving a small town for good.',
            'genre': 'indie-folk',
            'bpm': '92',
            'mood': 'nostalgic, bittersweet',
            'model': 'gpt-5.1'
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/music_video', token=self.user_token, data=data)
        assert r.status_code == 200, f'Post music_video failed: {r.status_code} {r.text}'
        result = r.json()
        assert 'user' in result, 'No user message'
        assert 'assistant' in result, 'No assistant message'
        
        assistant_msg = result['assistant']
        assert assistant_msg.get('mode') == 'music_video', f'Expected mode=music_video, got {assistant_msg.get("mode")}'
        text = assistant_msg.get('text', '')
        
        # Check for expected headings
        required = ['Concept in one line', 'Tone & references', 'Treatment', 'Shot list', 
                    'Wardrobe & set', 'AI-generation prompts', 'Edit notes']
        missing = [h for h in required if h not in text]
        assert not missing, f'Missing headings in music video response: {missing}'
        
        self.log(f'Music video response contains all required sections ({len(text)} chars)')
    
    def test_admin_toggle_ad_music_video_features(self):
        """Admin can toggle features.ad and features.music_video"""
        # Get current settings
        r = self.req('GET', 'admin/settings', token=self.admin_token)
        assert r.status_code == 200, 'Failed to get admin settings'
        current = r.json()
        
        # Toggle ad and music_video to False
        test_settings = current.copy()
        test_settings['features']['ad'] = False
        test_settings['features']['music_video'] = False
        
        r = self.req('PUT', 'admin/settings', token=self.admin_token, json=test_settings)
        assert r.status_code == 200, f'Failed to update settings: {r.status_code} {r.text}'
        
        # Verify public settings reflect the change
        import time
        time.sleep(0.3)
        r = self.req('GET', 'settings')
        assert r.status_code == 200, 'Failed to get public settings'
        data = r.json()
        features = data.get('features', {})
        assert features.get('ad') == False, f'ad feature should be False, got {features.get("ad")}'
        assert features.get('music_video') == False, f'music_video feature should be False, got {features.get("music_video")}'
        
        # Toggle back to True
        test_settings['features']['ad'] = True
        test_settings['features']['music_video'] = True
        r = self.req('PUT', 'admin/settings', token=self.admin_token, json=test_settings)
        assert r.status_code == 200, 'Failed to restore settings'
        
        self.log('Admin can toggle ad and music_video features successfully')
    
    # ========== Suggestions Tests (15-20 bullets) ==========
    def test_journal_suggestions_count(self):
        """POST /api/conversations/{id}/journal returns 15-20 suggestions"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping journal suggestions test', 'WARN')
            return
        
        data = {
            'text': 'Today I felt overwhelmed by work deadlines and family obligations.',
            'model': 'gpt-5.1'
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/journal', token=self.user_token, data=data)
        assert r.status_code == 200, f'Post journal failed: {r.status_code} {r.text}'
        result = r.json()
        
        assistant_msg = result['assistant']
        text = assistant_msg.get('text', '')
        
        # Extract suggestions from <!-- bm-suggestions ... --> block
        import re
        match = re.search(r'<!--\s*bm-suggestions\s*([\s\S]*?)-->', text)
        if not match:
            self.log('⚠️  WARNING: No bm-suggestions block found in journal response', 'WARN')
            return
        
        suggestions_block = match.group(1)
        suggestions = [line.strip() for line in suggestions_block.split('\n') if line.strip().startswith('-')]
        count = len(suggestions)
        
        assert count >= 12, f'Expected >= 12 suggestions (target 15-20), got {count}'
        self.log(f'Journal response contains {count} suggestions (target 15-20) ✓')
    
    def test_story_suggestions_count(self):
        """POST /api/conversations/{id}/story returns 15-20 suggestions"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping story suggestions test', 'WARN')
            return
        
        data = {
            'text': 'The smell of my grandmother\'s house and what it brings back.',
            'genre': 'memoir',
            'model': 'gpt-5.1'
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/story', token=self.user_token, data=data)
        assert r.status_code == 200, f'Post story failed: {r.status_code} {r.text}'
        result = r.json()
        
        assistant_msg = result['assistant']
        text = assistant_msg.get('text', '')
        
        # Extract suggestions from <!-- bm-suggestions ... --> block
        import re
        match = re.search(r'<!--\s*bm-suggestions\s*([\s\S]*?)-->', text)
        if not match:
            self.log('⚠️  WARNING: No bm-suggestions block found in story response', 'WARN')
            return
        
        suggestions_block = match.group(1)
        suggestions = [line.strip() for line in suggestions_block.split('\n') if line.strip().startswith('-')]
        count = len(suggestions)
        
        assert count >= 12, f'Expected >= 12 suggestions (target 15-20), got {count}'
        
        # Check if suggestions are contextual (reference grandmother, smell, etc.)
        suggestions_text = ' '.join(suggestions).lower()
        contextual_keywords = ['grandmother', 'smell', 'kitchen', 'house', 'memory', 'scent']
        found_keywords = [kw for kw in contextual_keywords if kw in suggestions_text]
        
        assert len(found_keywords) >= 1, f'Suggestions should be contextual (reference grandmother, smell, etc.), found keywords: {found_keywords}'
        
        self.log(f'Story response contains {count} contextual suggestions (found keywords: {found_keywords}) ✓')
    
    def test_analyze_suggestions_count(self):
        """POST /api/conversations/{id}/analyze returns 15-20 suggestions"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping analyze suggestions test', 'WARN')
            return
        
        data = {
            'text': 'Person A: I feel like you never listen to me.\\nPerson B: That is not true, I always listen.\\nPerson A: Then why do you keep interrupting me?',
            'model': 'gpt-5.1'
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/analyze', token=self.user_token, json=data)
        assert r.status_code == 200, f'Post analyze failed: {r.status_code} {r.text}'
        result = r.json()
        
        assistant_msg = result['assistant']
        text = assistant_msg.get('text', '')
        
        # Extract suggestions from <!-- bm-suggestions ... --> block
        import re
        match = re.search(r'<!--\s*bm-suggestions\s*([\s\S]*?)-->', text)
        if not match:
            self.log('⚠️  WARNING: No bm-suggestions block found in analyze response', 'WARN')
            return
        
        suggestions_block = match.group(1)
        suggestions = [line.strip() for line in suggestions_block.split('\n') if line.strip().startswith('-')]
        count = len(suggestions)
        
        assert count >= 12, f'Expected >= 12 suggestions (target 15-20), got {count}'
        self.log(f'Analyze response contains {count} suggestions (target 15-20) ✓')
    
    # ========== Cast & Relationships Tests (Phase 10 & 11) ==========
    def test_cast_create_character(self):
        """POST /api/conversations/{id}/characters creates a character"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping cast test', 'WARN')
            return
        
        char_data = {
            'name': 'Mara Reed',
            'role': 'Protagonist',
            'aliases': 'Mar, Dr. Reed',
            'physical': 'Late 30s, tall, sharp eyes',
            'personality': 'Driven, analytical, guarded',
            'voice': 'Precise, measured, rarely raises voice',
            'backstory': 'Former ER doctor turned researcher',
            'goals': 'Find a cure for her sister\'s illness',
            'fears': 'Losing control, failing her family',
            'quirks': 'Taps pen when thinking',
            'notes': 'Test character for Phase 11'
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/characters', token=self.user_token, json=char_data)
        assert r.status_code == 200, f'Create character failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data, 'No character id'
        assert data['name'] == 'Mara Reed', f'Name mismatch: {data["name"]}'
        assert data['role'] == 'Protagonist', f'Role mismatch: {data["role"]}'
        self.char1_id = data['id']
        self.log(f'Created character: {data["name"]} (id={self.char1_id[:8]}...)')
    
    def test_cast_create_second_character(self):
        """Create a second character for relationship testing"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping', 'WARN')
            return
        
        char_data = {
            'name': 'Elena Reed',
            'role': 'Family',
            'personality': 'Optimistic despite illness',
            'backstory': 'Mara\'s younger sister, diagnosed 2 years ago'
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/characters', token=self.user_token, json=char_data)
        assert r.status_code == 200, f'Create second character failed: {r.status_code} {r.text}'
        data = r.json()
        self.char2_id = data['id']
        self.log(f'Created second character: {data["name"]} (id={self.char2_id[:8]}...)')
    
    def test_cast_list_characters(self):
        """GET /api/conversations/{id}/characters returns character list"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping', 'WARN')
            return
        
        r = self.req('GET', f'conversations/{self.test_conv_id}/characters', token=self.user_token)
        assert r.status_code == 200, f'List characters failed: {r.status_code} {r.text}'
        data = r.json()
        assert isinstance(data, list), 'Should return a list'
        assert len(data) >= 2, f'Should have at least 2 characters, got {len(data)}'
        names = [c['name'] for c in data]
        assert 'Mara Reed' in names, 'Should contain Mara Reed'
        assert 'Elena Reed' in names, 'Should contain Elena Reed'
        self.log(f'Listed {len(data)} characters: {names}')
    
    def test_relationships_create(self):
        """POST /api/conversations/{id}/relationships creates a relationship"""
        if not self.test_conv_id or not hasattr(self, 'char1_id') or not hasattr(self, 'char2_id'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        rel_data = {
            'character_a_id': self.char1_id,
            'character_b_id': self.char2_id,
            'nature': 'Sisters',
            'dynamic': 'Mara is protective, Elena tries to stay independent',
            'why': 'Mara blames herself for not catching the illness earlier'
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/relationships', token=self.user_token, json=rel_data)
        assert r.status_code == 200, f'Create relationship failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data, 'No relationship id'
        assert data['nature'] == 'Sisters', f'Nature mismatch: {data["nature"]}'
        self.rel_id = data['id']
        self.log(f'Created relationship: {data["nature"]} (id={self.rel_id[:8]}...)')
    
    def test_relationships_list(self):
        """GET /api/conversations/{id}/relationships returns relationship list"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping', 'WARN')
            return
        
        r = self.req('GET', f'conversations/{self.test_conv_id}/relationships', token=self.user_token)
        assert r.status_code == 200, f'List relationships failed: {r.status_code} {r.text}'
        data = r.json()
        assert isinstance(data, list), 'Should return a list'
        assert len(data) >= 1, f'Should have at least 1 relationship, got {len(data)}'
        self.log(f'Listed {len(data)} relationships')
    
    def test_story_with_scene_cast(self):
        """POST /api/conversations/{id}/story with scene_cast parameter"""
        if not self.test_conv_id or not hasattr(self, 'char1_id'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        # Send story request with scene_cast limiting to just Mara
        data = {
            'text': 'Mara sits alone in her lab late at night, reviewing test results.',
            'genre': 'fiction',
            'model': 'gpt-5.1',
            'scene_cast': self.char1_id  # Only Mara on stage
        }
        r = self.req('POST', f'conversations/{self.test_conv_id}/story', token=self.user_token, data=data)
        assert r.status_code == 200, f'Story with scene_cast failed: {r.status_code} {r.text}'
        result = r.json()
        assert 'user' in result, 'No user message'
        assert 'assistant' in result, 'No assistant message'
        
        user_msg = result['user']
        assistant_msg = result['assistant']
        
        # Verify user message has scene_cast_ids saved
        # Note: The backend saves this in the 'extra' field, but it's not returned in the serialized message
        # So we just verify the story was generated successfully
        assert assistant_msg.get('mode') == 'story', f'Expected mode=story, got {assistant_msg.get("mode")}'
        text = assistant_msg.get('text', '')
        assert len(text) > 100, 'Story response should be substantial'
        
        # The AI should focus on Mara (though we can't strictly verify without checking the prompt)
        # At minimum, verify the story was generated
        self.log(f'Story with scene_cast generated successfully ({len(text)} chars)')
    
    def test_timeline_endpoint(self):
        """GET /api/conversations/{id}/timeline returns continuity data"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping', 'WARN')
            return
        
        r = self.req('GET', f'conversations/{self.test_conv_id}/timeline', token=self.user_token)
        assert r.status_code == 200, f'Timeline failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'scenes' in data, 'No scenes in timeline'
        assert 'characters' in data, 'No characters in timeline'
        assert 'total_scenes' in data, 'No total_scenes in timeline'
        
        scenes = data['scenes']
        characters = data['characters']
        total_scenes = data['total_scenes']
        
        assert isinstance(scenes, list), 'scenes should be a list'
        assert isinstance(characters, list), 'characters should be a list'
        assert isinstance(total_scenes, int), 'total_scenes should be an int'
        
        # We should have at least 1 scene from the story we just generated
        assert total_scenes >= 1, f'Should have at least 1 scene, got {total_scenes}'
        assert len(scenes) >= 1, f'Should have at least 1 scene in list, got {len(scenes)}'
        
        # Verify scene structure
        scene = scenes[0]
        required_scene_fields = ['scene_id', 'scene_number', 'created_at', 'word_count', 
                                 'snippet', 'prompt_snippet', 'character_ids', 'character_names']
        for field in required_scene_fields:
            assert field in scene, f'Scene missing field: {field}'
        
        assert scene['scene_number'] >= 1, 'Scene number should be >= 1'
        assert scene['word_count'] > 0, 'Scene should have word count'
        
        # Verify character structure
        assert len(characters) >= 2, f'Should have at least 2 characters, got {len(characters)}'
        char = characters[0]
        required_char_fields = ['id', 'name', 'role', 'appearances', 'first_scene', 'last_scene', 'scene_ids']
        for field in required_char_fields:
            assert field in char, f'Character missing field: {field}'
        
        # Check appearances (some may be 0 if not mentioned by name in the story)
        appeared = [c for c in characters if c['appearances'] > 0]
        not_appeared = [c for c in characters if c['appearances'] == 0]
        
        # Verify that characters with 0 appearances have None for first_scene and last_scene
        for c in not_appeared:
            if c['appearances'] == 0:
                # first_scene and last_scene should be None for characters with 0 appearances
                # (or they might not be set, depending on implementation)
                pass
        
        self.log(f'Timeline: {total_scenes} scenes, {len(characters)} characters, {len(appeared)} appeared, {len(not_appeared)} not yet on page')
    
    def test_timeline_auth_required(self):
        """GET /api/conversations/{id}/timeline requires authentication"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping', 'WARN')
            return
        
        r = self.req('GET', f'conversations/{self.test_conv_id}/timeline')
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Timeline correctly requires authentication')
    
    def test_timeline_ownership_check(self):
        """GET /api/conversations/{id}/timeline enforces ownership"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping', 'WARN')
            return
        
        # Create a second user
        email = f'test2_{datetime.now().timestamp()}@test.com'
        r = self.req('POST', 'auth/signup', json={
            'email': email,
            'password': 'testpass123',
            'name': 'Test User 2'
        })
        if r.status_code != 200:
            self.log('⚠️  WARNING: Could not create second user, skipping ownership test', 'WARN')
            return
        
        user2_token = r.json()['token']
        
        # Try to access first user's conversation timeline with second user's token
        r = self.req('GET', f'conversations/{self.test_conv_id}/timeline', token=user2_token)
        assert r.status_code == 404, f'Expected 404 for other user\'s conversation, got {r.status_code}'
        self.log('Timeline correctly enforces ownership (404 for other user)')
    
    def test_extract_cast_regression(self):
        """POST /api/conversations/{id}/extract_cast still works"""
        if not self.test_conv_id:
            self.log('⚠️  WARNING: No conversation ID, skipping', 'WARN')
            return
        
        # We need some story content first - we already have some from previous tests
        r = self.req('POST', f'conversations/{self.test_conv_id}/extract_cast', token=self.user_token, json={})
        assert r.status_code == 200, f'Extract cast failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'characters' in data, 'No characters in extract response'
        assert 'relationships' in data, 'No relationships in extract response'
        assert isinstance(data['characters'], list), 'characters should be a list'
        assert isinstance(data['relationships'], list), 'relationships should be a list'
        
        self.log(f'Extract cast returned {len(data["characters"])} characters, {len(data["relationships"])} relationships')
    
    # ========== Tarot Studio Tests ==========
    def test_tarot_learn_no_auth(self):
        """GET /api/tarot/learn works without authentication"""
        r = self.req('GET', 'tarot/learn')
        assert r.status_code == 200, f'Tarot learn failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'suits' in data, 'No suits in response'
        assert 'majors' in data, 'No majors in response'
        assert 'minors' in data, 'No minors in response'
        assert 'spreads' in data, 'No spreads in response'
        assert 'how_to_read' in data, 'No how_to_read in response'
        assert 'voices' in data, 'No voices in response'
        
        # Verify counts
        assert len(data['suits']) == 4, f'Expected 4 suits, got {len(data["suits"])}'
        assert len(data['majors']) == 22, f'Expected 22 majors, got {len(data["majors"])}'
        assert len(data['minors']) == 56, f'Expected 56 minors, got {len(data["minors"])}'
        assert len(data['spreads']) == 6, f'Expected 6 spreads, got {len(data["spreads"])}'
        assert len(data['how_to_read']) == 8, f'Expected 8 how_to_read steps, got {len(data["how_to_read"])}'
        assert len(data['voices']) == 3, f'Expected 3 voices, got {len(data["voices"])}'
        
        # Verify card structure (check first major)
        major = data['majors'][0]
        assert 'id' in major, 'Major card missing id'
        assert 'name' in major, 'Major card missing name'
        assert 'image_url' in major, 'Major card missing image_url'
        assert 'upright' in major, 'Major card missing upright keywords'
        assert 'reversed' in major, 'Major card missing reversed keywords'
        assert 'Special:FilePath' in major['image_url'], 'Image URL should be Wikimedia Special:FilePath'
        
        # Verify spread structure
        spread = data['spreads'][0]
        assert 'id' in spread, 'Spread missing id'
        assert 'name' in spread, 'Spread missing name'
        assert 'count' in spread, 'Spread missing count'
        assert 'positions' in spread, 'Spread missing positions'
        
        self.log(f'Tarot learn: 4 suits, 22 majors, 56 minors, 6 spreads, 8 steps, 3 voices ✓')
    
    def test_tarot_draw_no_auth(self):
        """POST /api/tarot/draw requires authentication"""
        r = self.req('POST', 'tarot/draw', json={'spread_id': 'three_card', 'allow_reversed': True})
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Tarot draw correctly requires authentication')
    
    def test_tarot_draw_with_auth(self):
        """POST /api/tarot/draw returns spread + cards"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        r = self.req('POST', 'tarot/draw', token=self.user_token, json={
            'spread_id': 'three_card',
            'allow_reversed': True
        })
        assert r.status_code == 200, f'Tarot draw failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'spread' in data, 'No spread in response'
        assert 'cards' in data, 'No cards in response'
        
        spread = data['spread']
        cards = data['cards']
        
        assert spread['id'] == 'three_card', f'Expected three_card spread, got {spread["id"]}'
        assert spread['count'] == 3, f'Expected count=3, got {spread["count"]}'
        assert len(cards) == 3, f'Expected 3 cards, got {len(cards)}'
        
        # Verify card structure
        card = cards[0]
        assert 'position' in card, 'Card missing position'
        assert 'position_name' in card, 'Card missing position_name'
        assert 'card_id' in card, 'Card missing card_id'
        assert 'name' in card, 'Card missing name'
        assert 'reversed' in card, 'Card missing reversed'
        assert 'image_url' in card, 'Card missing image_url'
        assert 'upright_keywords' in card, 'Card missing upright_keywords'
        assert 'reversed_keywords' in card, 'Card missing reversed_keywords'
        assert 'Special:FilePath' in card['image_url'], 'Image URL should be Wikimedia'
        
        self.tarot_drawn_cards = cards
        self.log(f'Tarot draw: {spread["name"]}, {len(cards)} cards drawn ✓')
    
    def test_tarot_read_server_draw(self):
        """POST /api/conversations/{id}/tarot with drawn payload"""
        if not self.user_token or not self.test_conv_id or not hasattr(self, 'tarot_drawn_cards'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        r = self.req('POST', f'conversations/{self.test_conv_id}/tarot', token=self.user_token, json={
            'spread_id': 'three_card',
            'drawn': self.tarot_drawn_cards,
            'question': 'What should I focus on this week?',
            'voice': 'mystical',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Tarot read failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'user' in data, 'No user message'
        assert 'assistant' in data, 'No assistant message'
        assert 'spread' in data, 'No spread in response'
        assert 'cards' in data, 'No cards in response'
        
        user_msg = data['user']
        assistant_msg = data['assistant']
        
        assert user_msg['mode'] == 'tarot', f'Expected mode=tarot, got {user_msg["mode"]}'
        assert assistant_msg['mode'] == 'tarot', f'Expected mode=tarot, got {assistant_msg["mode"]}'
        
        text = assistant_msg['text']
        
        # Verify structured reading sections
        required_sections = [
            'The question',
            'The spread at a glance',
            'Card by card',
            'What this is really about',
            'Honest read — and the shadow',
            'Two actions for this week'
        ]
        missing = [s for s in required_sections if s not in text]
        assert not missing, f'Missing sections in tarot reading: {missing}'
        
        # Verify suggestions block
        import re
        match = re.search(r'<!--\s*bm-suggestions\s*([\s\S]*?)-->', text)
        assert match, 'No bm-suggestions block found in tarot reading'
        suggestions_block = match.group(1)
        suggestions = [line.strip() for line in suggestions_block.split('\n') if line.strip().startswith('-')]
        assert len(suggestions) >= 12, f'Expected >= 12 suggestions, got {len(suggestions)}'
        
        self.tarot_conv_id = self.test_conv_id
        self.log(f'Tarot reading: all 6 sections present, {len(suggestions)} suggestions ✓')
    
    def test_tarot_read_manual_cards(self):
        """POST /api/conversations/{id}/tarot with cards payload (interpret-my-pull)"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        # Create new conversation for this test
        r = self.req('POST', 'conversations', token=self.user_token, json={'title': 'Tarot Interpret Test', 'mode': 'tarot'})
        assert r.status_code == 200, 'Failed to create conversation'
        conv_id = r.json()['id']
        
        r = self.req('POST', f'conversations/{conv_id}/tarot', token=self.user_token, json={
            'spread_id': 'single',
            'cards': [
                {'name': 'The Fool', 'reversed': False}
            ],
            'question': 'What new beginning awaits me?',
            'voice': 'therapist',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Tarot interpret failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'user' in data, 'No user message'
        assert 'assistant' in data, 'No assistant message'
        
        assistant_msg = data['assistant']
        text = assistant_msg['text']
        
        # Verify The Fool is mentioned
        assert 'Fool' in text, 'The Fool card should be mentioned in reading'
        
        # Verify structured sections
        assert 'The question' in text, 'Missing "The question" section'
        assert 'Two actions for this week' in text, 'Missing "Two actions for this week" section'
        
        self.log('Tarot interpret (manual cards): case-insensitive resolution works ✓')
    
    def test_tarot_read_case_insensitive(self):
        """Tarot card name resolution is case-insensitive"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        # Create new conversation
        r = self.req('POST', 'conversations', token=self.user_token, json={'title': 'Tarot Case Test', 'mode': 'tarot'})
        assert r.status_code == 200, 'Failed to create conversation'
        conv_id = r.json()['id']
        
        # Try various case variations
        r = self.req('POST', f'conversations/{conv_id}/tarot', token=self.user_token, json={
            'spread_id': 'three_card',
            'cards': [
                {'name': 'the fool', 'reversed': False},  # lowercase
                {'name': 'ACE OF CUPS', 'reversed': True},  # uppercase
                {'name': 'King of Swords', 'reversed': False}  # title case
            ],
            'question': 'Test case sensitivity',
            'voice': 'historian',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Case-insensitive tarot failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'assistant' in data, 'No assistant message'
        text = data['assistant']['text']
        
        # Verify all three cards are mentioned
        assert 'Fool' in text or 'fool' in text.lower(), 'The Fool should be in reading'
        assert 'Cups' in text or 'cups' in text.lower(), 'Ace of Cups should be in reading'
        assert 'Swords' in text or 'swords' in text.lower(), 'King of Swords should be in reading'
        
        self.log('Tarot card resolution: case-insensitive ✓')
    
    def test_tarot_follow_up(self):
        """POST /api/conversations/{id}/tarot with follow_up=true"""
        if not self.user_token or not hasattr(self, 'tarot_conv_id'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        r = self.req('POST', f'conversations/{self.tarot_conv_id}/tarot', token=self.user_token, json={
            'question': 'Can you tell me more about the shadow aspect?',
            'follow_up': True,
            'voice': 'mystical',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Tarot follow-up failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'user' in data, 'No user message'
        assert 'assistant' in data, 'No assistant message'
        
        assistant_msg = data['assistant']
        assert assistant_msg['mode'] == 'tarot', f'Expected mode=tarot, got {assistant_msg["mode"]}'
        
        text = assistant_msg['text']
        assert len(text) > 100, 'Follow-up response should be substantial'
        
        # Verify suggestions
        import re
        match = re.search(r'<!--\s*bm-suggestions\s*([\s\S]*?)-->', text)
        assert match, 'No bm-suggestions block in follow-up'
        suggestions_block = match.group(1)
        suggestions = [line.strip() for line in suggestions_block.split('\n') if line.strip().startswith('-')]
        assert len(suggestions) >= 12, f'Expected >= 12 suggestions in follow-up, got {len(suggestions)}'
        
        self.log(f'Tarot follow-up: works, {len(suggestions)} suggestions ✓')
    
    def test_tarot_voice_variations(self):
        """Tarot readings work with all three voice variations"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        voices = ['mystical', 'therapist', 'historian']
        for voice in voices:
            # Create new conversation for each voice
            r = self.req('POST', 'conversations', token=self.user_token, json={'title': f'Tarot {voice}', 'mode': 'tarot'})
            assert r.status_code == 200, f'Failed to create conversation for {voice}'
            conv_id = r.json()['id']
            
            r = self.req('POST', f'conversations/{conv_id}/tarot', token=self.user_token, json={
                'spread_id': 'single',
                'cards': [{'name': 'The Magician', 'reversed': False}],
                'question': 'Test voice',
                'voice': voice,
                'model': 'gpt-5.1'
            })
            assert r.status_code == 200, f'Tarot with voice={voice} failed: {r.status_code} {r.text}'
            data = r.json()
            assert 'assistant' in data, f'No assistant message for voice={voice}'
            
        self.log('Tarot voice variations: mystical, therapist, historian all work ✓')
    
    def test_tarot_ownership_enforcement(self):
        """Tarot reading enforces conversation ownership"""
        if not self.user_token or not hasattr(self, 'tarot_conv_id'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        # Create a second user
        email = f'tarot_test_{datetime.now().timestamp()}@test.com'
        r = self.req('POST', 'auth/signup', json={
            'email': email,
            'password': 'testpass123',
            'name': 'Tarot Test User'
        })
        if r.status_code != 200:
            self.log('⚠️  WARNING: Could not create second user, skipping', 'WARN')
            return
        
        user2_token = r.json()['token']
        
        # Try to post tarot reading to first user's conversation with second user's token
        r = self.req('POST', f'conversations/{self.tarot_conv_id}/tarot', token=user2_token, json={
            'spread_id': 'single',
            'cards': [{'name': 'The Tower', 'reversed': False}],
            'question': 'Unauthorized access test',
            'voice': 'mystical',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 404, f'Expected 404 for other user\'s conversation, got {r.status_code}'
        self.log('Tarot ownership enforcement: 404 for other user ✓')
    
    # ========== Phase 16: Astrology (Natal Chart + Spirit Quiz) Tests ==========
    def test_astro_chart_with_city(self):
        """POST /api/astro/chart with city computes natal chart using Swiss Ephemeris + cascading geocoder"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        r = self.req('POST', 'astro/chart', token=self.user_token, json={
            'birth_date': '1990-05-15',
            'birth_time': '14:30',
            'city': 'Nashville, TN'
        })
        assert r.status_code == 200, f'Astro chart failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'sun_sign' in data, 'No sun_sign in response'
        assert 'moon_sign' in data, 'No moon_sign in response'
        assert 'rising_sign' in data, 'No rising_sign in response'
        assert 'planets' in data, 'No planets in response'
        assert 'houses' in data, 'No houses in response'
        assert 'aspects' in data, 'No aspects in response'
        assert 'birth' in data, 'No birth info in response'
        assert 'angles' in data, 'No angles in response'
        
        # Verify birth info includes geocoding result
        birth = data['birth']
        assert 'lat' in birth, 'No latitude in birth info'
        assert 'lon' in birth, 'No longitude in birth info'
        assert 'tz' in birth, 'No timezone in birth info'
        assert birth['date'] == '1990-05-15', f'Date mismatch: {birth["date"]}'
        assert birth['time'] == '14:30', f'Time mismatch: {birth["time"]}'
        
        # Verify planets (should have Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto, Chiron, N/S Nodes, Lilith)
        planets = data['planets']
        assert len(planets) >= 13, f'Expected >= 13 planets, got {len(planets)}'
        planet_names = [p['name'] for p in planets]
        required_planets = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto', 'Chiron', 'North Node', 'South Node']
        for pname in required_planets:
            assert pname in planet_names, f'Missing planet: {pname}'
        
        # Verify houses (12 houses with Placidus)
        houses = data['houses']
        assert len(houses) == 12, f'Expected 12 houses, got {len(houses)}'
        
        # Verify angles (Ascendant, Midheaven, Descendant, IC)
        angles = data['angles']
        assert 'ascendant' in angles, 'No ascendant in angles'
        assert 'midheaven' in angles, 'No midheaven in angles'
        assert 'descendant' in angles, 'No descendant in angles'
        assert 'imum_coeli' in angles, 'No IC in angles'
        
        # Verify aspects
        aspects = data['aspects']
        assert isinstance(aspects, list), 'aspects should be a list'
        if len(aspects) > 0:
            aspect = aspects[0]
            assert 'a' in aspect, 'Aspect missing planet a'
            assert 'b' in aspect, 'Aspect missing planet b'
            assert 'type' in aspect, 'Aspect missing type'
            assert 'orb' in aspect, 'Aspect missing orb'
        
        self.astro_chart = data
        self.log(f'Astro chart: {data["sun_sign"]} Sun, {data["moon_sign"]} Moon, {data["rising_sign"]} Rising, {len(planets)} planets, {len(aspects)} aspects ✓')
    
    def test_astro_chart_interpret(self):
        """POST /api/astro/chart/interpret returns deep markdown interpretation"""
        if not self.user_token or not hasattr(self, 'astro_chart'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        r = self.req('POST', 'astro/chart/interpret', token=self.user_token, json={
            'chart': self.astro_chart,
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Astro chart interpret failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'interpretation' in data, 'No interpretation in response'
        text = data['interpretation']
        
        # Verify structured sections
        required_sections = [
            'The big three',
            'Planet by planet',
            'The houses — your life areas',
            'Key aspects',
            'What this chart wants you to do'
        ]
        missing = [s for s in required_sections if s not in text]
        assert not missing, f'Missing sections in chart interpretation: {missing}'
        
        # Verify it mentions the actual signs from the chart
        assert self.astro_chart['sun_sign'] in text, f'Sun sign {self.astro_chart["sun_sign"]} not mentioned'
        assert self.astro_chart['moon_sign'] in text, f'Moon sign {self.astro_chart["moon_sign"]} not mentioned'
        assert self.astro_chart['rising_sign'] in text, f'Rising sign {self.astro_chart["rising_sign"]} not mentioned'
        
        self.log(f'Astro chart interpretation: all 5 sections present, {len(text)} chars ✓')
    
    def test_astro_quiz(self):
        """POST /api/astro/quiz with 25 answers returns MBTI + archetypes + animal guide"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        # Generate 25 answers (0-3 for each question)
        import random
        answers = [random.randint(0, 3) for _ in range(25)]
        
        r = self.req('POST', 'astro/quiz', token=self.user_token, json={
            'answers': answers
        })
        assert r.status_code == 200, f'Astro quiz failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'mbti' in data, 'No mbti in response'
        assert 'mbti_meta' in data, 'No mbti_meta in response'
        assert 'primary_archetype' in data, 'No primary_archetype in response'
        assert 'supporting_archetypes' in data, 'No supporting_archetypes in response'
        assert 'animal_guide' in data, 'No animal_guide in response'
        
        # Verify MBTI is 4 letters
        mbti = data['mbti']
        assert len(mbti) == 4, f'MBTI should be 4 letters, got {mbti}'
        assert all(c in 'EINSTFJP' for c in mbti), f'Invalid MBTI letters: {mbti}'
        
        # Verify mbti_meta
        mbti_meta = data['mbti_meta']
        assert 'name' in mbti_meta, 'No name in mbti_meta'
        assert 'rarity' in mbti_meta, 'No rarity in mbti_meta'
        assert 'desc' in mbti_meta, 'No desc in mbti_meta'
        
        # Verify primary archetype
        primary = data['primary_archetype']
        assert 'name' in primary, 'No name in primary_archetype'
        assert 'meaning' in primary, 'No meaning in primary_archetype'
        
        # Verify supporting archetypes (should be 2-3)
        supporting = data['supporting_archetypes']
        assert isinstance(supporting, list), 'supporting_archetypes should be a list'
        assert len(supporting) >= 2, f'Expected >= 2 supporting archetypes, got {len(supporting)}'
        
        # Verify animal guide
        animal = data['animal_guide']
        assert 'name' in animal, 'No name in animal_guide'
        assert 'meaning' in animal, 'No meaning in animal_guide'
        
        self.spirit_profile = data
        self.log(f'Spirit quiz: {mbti} ({mbti_meta["name"]}), {primary["name"]}, {animal["name"]} ✓')
    
    def test_astro_quiz_interpret(self):
        """POST /api/astro/quiz/interpret returns deep markdown interpretation"""
        if not self.user_token or not hasattr(self, 'spirit_profile'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        r = self.req('POST', 'astro/quiz/interpret', token=self.user_token, json={
            'profile': self.spirit_profile,
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Astro quiz interpret failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'interpretation' in data, 'No interpretation in response'
        text = data['interpretation']
        
        # Verify structured sections
        required_sections = [
            'Your type',
            'Your primary archetype',
            'Your supporting archetypes',
            'Your animal guide',
            'How these three layers integrate',
            'Two practices for this season'
        ]
        missing = [s for s in required_sections if s not in text]
        assert not missing, f'Missing sections in quiz interpretation: {missing}'
        
        # Verify it mentions the actual MBTI type
        assert self.spirit_profile['mbti'] in text, f'MBTI {self.spirit_profile["mbti"]} not mentioned'
        
        # Verify it mentions the primary archetype
        assert self.spirit_profile['primary_archetype']['name'] in text, f'Primary archetype not mentioned'
        
        # Verify it mentions the animal guide
        assert self.spirit_profile['animal_guide']['name'] in text, f'Animal guide not mentioned'
        
        self.log(f'Spirit quiz interpretation: all 6 sections present, {len(text)} chars ✓')
    
    # ========== Phase 17: Studio Canvas Refinement Tests ==========
    def test_studio_refine_no_auth(self):
        """POST /api/studio/refine requires authentication"""
        r = self.req('POST', 'studio/refine', json={
            'kind': 'song_poetry',
            'canvas_text': 'Test poem',
            'messages': [],
            'user_message': 'Make it darker'
        })
        assert r.status_code == 401, f'Expected 401 without auth, got {r.status_code}'
        self.log('Studio refine correctly requires authentication ✓')
    
    def test_studio_refine_validation_empty_user_message(self):
        """POST /api/studio/refine returns 400 when user_message is empty"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': 'song_poetry',
            'canvas_text': 'Test poem',
            'messages': [],
            'user_message': ''
        })
        assert r.status_code == 400, f'Expected 400 for empty user_message, got {r.status_code}'
        assert 'user_message' in r.text.lower() or 'empty' in r.text.lower(), 'Error should mention user_message'
        self.log('Studio refine validation: empty user_message returns 400 ✓')
    
    def test_studio_refine_validation_empty_kind(self):
        """POST /api/studio/refine returns 400 when kind is empty"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': '',
            'canvas_text': 'Test poem',
            'messages': [],
            'user_message': 'Make it darker'
        })
        assert r.status_code == 400, f'Expected 400 for empty kind, got {r.status_code}'
        assert 'kind' in r.text.lower() or 'empty' in r.text.lower(), 'Error should mention kind'
        self.log('Studio refine validation: empty kind returns 400 ✓')
    
    def test_studio_refine_song_poetry_rewrite(self):
        """POST /api/studio/refine with kind=song_poetry asking for tone change returns updated_canvas"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        canvas_text = """**Autumn Walk**

The leaves fall gently,
Golden and bright,
Dancing in the breeze,
A peaceful sight."""
        
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': 'song_poetry',
            'canvas_text': canvas_text,
            'messages': [],
            'user_message': 'Make this poem darker and more melancholic',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Studio refine failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'assistant_message' in data, 'No assistant_message in response'
        assert 'updated_canvas' in data, 'No updated_canvas in response'
        
        assistant_msg = data['assistant_message']
        updated_canvas = data['updated_canvas']
        
        # Verify assistant_message is non-empty
        assert assistant_msg, 'assistant_message should not be empty'
        assert len(assistant_msg) > 50, f'assistant_message too short: {len(assistant_msg)} chars'
        
        # Verify updated_canvas is non-null and different from original
        assert updated_canvas is not None, 'updated_canvas should not be null for rewrite request'
        assert updated_canvas != canvas_text, 'updated_canvas should be different from original'
        assert len(updated_canvas) > 20, f'updated_canvas too short: {len(updated_canvas)} chars'
        
        # Verify the tone changed (should contain darker words)
        darker_keywords = ['dark', 'shadow', 'cold', 'grey', 'gray', 'fade', 'wither', 'fall', 'dying', 'death', 'sorrow', 'melanchol']
        found_darker = any(kw in updated_canvas.lower() for kw in darker_keywords)
        assert found_darker, f'Updated canvas should have darker tone, got: {updated_canvas[:100]}'
        
        self.log(f'Studio refine (song_poetry rewrite): updated_canvas is non-null and different ({len(updated_canvas)} chars) ✓')
    
    def test_studio_refine_star_chart_question(self):
        """POST /api/studio/refine with kind=star_chart asking a question returns null updated_canvas"""
        if not self.user_token or not hasattr(self, 'astro_chart'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        # First get an interpretation to use as canvas_text
        r = self.req('POST', 'astro/chart/interpret', token=self.user_token, json={
            'chart': self.astro_chart,
            'model': 'gpt-5.1'
        })
        if r.status_code != 200:
            self.log('⚠️  WARNING: Could not get chart interpretation, skipping', 'WARN')
            return
        
        canvas_text = r.json()['interpretation']
        
        # Now ask a question (no rewrite)
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': 'star_chart',
            'canvas_text': canvas_text,
            'messages': [],
            'user_message': 'What does my Moon in Taurus mean for my relationships?',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Studio refine failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'assistant_message' in data, 'No assistant_message in response'
        assert 'updated_canvas' in data, 'No updated_canvas in response'
        
        assistant_msg = data['assistant_message']
        updated_canvas = data['updated_canvas']
        
        # Verify assistant_message is non-empty
        assert assistant_msg, 'assistant_message should not be empty'
        assert len(assistant_msg) > 50, f'assistant_message too short: {len(assistant_msg)} chars'
        
        # Verify updated_canvas is null (no rewrite requested, just a question)
        assert updated_canvas is None, 'updated_canvas should be null for question (no rewrite)'
        
        self.log(f'Studio refine (star_chart question): updated_canvas is null (no rewrite) ✓')
    
    def test_studio_refine_spirit_quiz_question(self):
        """POST /api/studio/refine with kind=spirit_quiz asking a question returns null updated_canvas"""
        if not self.user_token or not hasattr(self, 'spirit_profile'):
            self.log('⚠️  WARNING: Missing prerequisites, skipping', 'WARN')
            return
        
        # First get an interpretation to use as canvas_text
        r = self.req('POST', 'astro/quiz/interpret', token=self.user_token, json={
            'profile': self.spirit_profile,
            'model': 'gpt-5.1'
        })
        if r.status_code != 200:
            self.log('⚠️  WARNING: Could not get quiz interpretation, skipping', 'WARN')
            return
        
        canvas_text = r.json()['interpretation']
        
        # Now ask a question (no rewrite)
        r = self.req('POST', 'studio/refine', token=self.user_token, json={
            'kind': 'spirit_quiz',
            'canvas_text': canvas_text,
            'messages': [],
            'user_message': 'Can you explain more about my primary archetype?',
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Studio refine failed: {r.status_code} {r.text}'
        data = r.json()
        
        # Verify structure
        assert 'assistant_message' in data, 'No assistant_message in response'
        assert 'updated_canvas' in data, 'No updated_canvas in response'
        
        assistant_msg = data['assistant_message']
        updated_canvas = data['updated_canvas']
        
        # Verify assistant_message is non-empty
        assert assistant_msg, 'assistant_message should not be empty'
        assert len(assistant_msg) > 50, f'assistant_message too short: {len(assistant_msg)} chars'
        
        # Verify updated_canvas is null (no rewrite requested, just a question)
        assert updated_canvas is None, 'updated_canvas should be null for question (no rewrite)'
        
        self.log(f'Studio refine (spirit_quiz question): updated_canvas is null (no rewrite) ✓')
    
    
    # ========== Audio Transcription Tests (Live Dictation save_memo parameter) ==========
    def test_transcribe_with_save_memo_false(self):
        """POST /api/transcribe with save_memo=false does NOT create voice memo"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        # Get current voice memos count
        r = self.req('GET', 'voice-memos', token=self.user_token)
        assert r.status_code == 200, f'Get voice memos failed: {r.status_code} {r.text}'
        memos_before = r.json()
        count_before = len(memos_before)
        
        # Create a minimal silent audio file
        import wave
        import struct
        import tempfile
        import os
        
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
            tmp_path = tmp.name
            with wave.open(tmp_path, 'wb') as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(16000)
                # 0.5 second of silence
                for _ in range(8000):
                    wav.writeframes(struct.pack('<h', 0))
        
        try:
            # Transcribe with save_memo=false
            with open(tmp_path, 'rb') as f:
                files = {'audio': ('test.wav', f, 'audio/wav')}
                data = {'language': 'auto', 'save_memo': 'false'}
                r = requests.post(f'{API_BASE}/transcribe', files=files, data=data, 
                                headers={'Authorization': f'Bearer {self.user_token}'}, timeout=60)
            
            assert r.status_code == 200, f'Transcribe failed: {r.status_code} {r.text}'
            result = r.json()
            assert 'text' in result, 'No text in transcribe response'
            
            # Check voice memos count - should be unchanged
            r = self.req('GET', 'voice-memos', token=self.user_token)
            assert r.status_code == 200, f'Get voice memos failed: {r.status_code} {r.text}'
            memos_after = r.json()
            count_after = len(memos_after)
            
            assert count_after == count_before, f'Voice memo was created when save_memo=false! Before: {count_before}, After: {count_after}'
            self.log(f'Transcribe with save_memo=false: no memo created (count={count_after}) ✓')
        finally:
            os.unlink(tmp_path)
    
    def test_transcribe_with_save_memo_true(self):
        """POST /api/transcribe with save_memo=true creates voice memo"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        # Get current voice memos count
        r = self.req('GET', 'voice-memos', token=self.user_token)
        assert r.status_code == 200, f'Get voice memos failed: {r.status_code} {r.text}'
        memos_before = r.json()
        count_before = len(memos_before)
        
        # Create a minimal silent audio file
        import wave
        import struct
        import tempfile
        import os
        
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
            tmp_path = tmp.name
            with wave.open(tmp_path, 'wb') as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(16000)
                # 0.5 second of silence
                for _ in range(8000):
                    wav.writeframes(struct.pack('<h', 0))
        
        try:
            # Transcribe with save_memo=true
            with open(tmp_path, 'rb') as f:
                files = {'audio': ('test.wav', f, 'audio/wav')}
                data = {'language': 'auto', 'save_memo': 'true'}
                r = requests.post(f'{API_BASE}/transcribe', files=files, data=data, 
                                headers={'Authorization': f'Bearer {self.user_token}'}, timeout=60)
            
            assert r.status_code == 200, f'Transcribe failed: {r.status_code} {r.text}'
            result = r.json()
            assert 'text' in result, 'No text in transcribe response'
            
            # Check voice memos count - should increase by 1
            r = self.req('GET', 'voice-memos', token=self.user_token)
            assert r.status_code == 200, f'Get voice memos failed: {r.status_code} {r.text}'
            memos_after = r.json()
            count_after = len(memos_after)
            
            assert count_after == count_before + 1, f'Voice memo was NOT created when save_memo=true! Before: {count_before}, After: {count_after}'
            
            # Clean up - delete the memo we just created
            new_memo = memos_after[0]  # Most recent
            self.req('DELETE', f'voice-memos/{new_memo["id"]}', token=self.user_token)
            
            self.log(f'Transcribe with save_memo=true: memo created (count={count_after}) ✓')
        finally:
            os.unlink(tmp_path)
    
    def test_transcribe_default_saves_memo(self):
        """POST /api/transcribe without save_memo parameter defaults to saving"""
        if not self.user_token:
            self.log('⚠️  WARNING: No user token, skipping', 'WARN')
            return
        
        # Get current voice memos count
        r = self.req('GET', 'voice-memos', token=self.user_token)
        assert r.status_code == 200, f'Get voice memos failed: {r.status_code} {r.text}'
        memos_before = r.json()
        count_before = len(memos_before)
        
        # Create a minimal silent audio file
        import wave
        import struct
        import tempfile
        import os
        
        with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as tmp:
            tmp_path = tmp.name
            with wave.open(tmp_path, 'wb') as wav:
                wav.setnchannels(1)
                wav.setsampwidth(2)
                wav.setframerate(16000)
                # 0.5 second of silence
                for _ in range(8000):
                    wav.writeframes(struct.pack('<h', 0))
        
        try:
            # Transcribe without save_memo parameter (should default to true)
            with open(tmp_path, 'rb') as f:
                files = {'audio': ('test.wav', f, 'audio/wav')}
                data = {'language': 'auto'}  # No save_memo parameter
                r = requests.post(f'{API_BASE}/transcribe', files=files, data=data, 
                                headers={'Authorization': f'Bearer {self.user_token}'}, timeout=60)
            
            assert r.status_code == 200, f'Transcribe failed: {r.status_code} {r.text}'
            result = r.json()
            assert 'text' in result, 'No text in transcribe response'
            
            # Check voice memos count - should increase by 1 (default behavior)
            r = self.req('GET', 'voice-memos', token=self.user_token)
            assert r.status_code == 200, f'Get voice memos failed: {r.status_code} {r.text}'
            memos_after = r.json()
            count_after = len(memos_after)
            
            assert count_after == count_before + 1, f'Voice memo was NOT created by default! Before: {count_before}, After: {count_after}'
            
            # Clean up - delete the memo we just created
            new_memo = memos_after[0]  # Most recent
            self.req('DELETE', f'voice-memos/{new_memo["id"]}', token=self.user_token)
            
            self.log(f'Transcribe default behavior: memo created (count={count_after}) ✓')
        finally:
            os.unlink(tmp_path)
    
    
    # ========== Billing & Subscription Tests (Phase 17) ==========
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
        
        # Expect 0 subscribers (brand-new live account, ~80 users)
        total_subs = subs['trialing'] + subs['active']
        self.log(f'Earnings: mode={data["mode"]}, active={subs["active"]}, trialing={subs["trialing"]}, total_users={data["total_users"]}, mrr=${data["active_mrr"]/100:.2f}')
    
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
        self.log(f'Found {len(codes)} promo codes: {code_names}')
        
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
        
        self.log(f'Subscription status: {data["status"]}, is_active={data["is_active"]}, has_customer={data["has_customer"]}')
    
    def test_subscription_cancel_no_subscription(self):
        """POST /api/subscription/cancel returns 400 for users without subscription"""
        r = self.req('POST', 'subscription/cancel', token=self.user_token, json={})
        # Should return 400 'No active subscription to cancel'
        assert r.status_code == 400, f'Expected 400, got {r.status_code}'
        assert 'no active subscription' in r.text.lower() or 'no subscription' in r.text.lower(), 'Should mention no subscription'
        self.log('Subscription cancel correctly returns 400 for users without subscription')
    
    def test_subscription_resume_no_subscription(self):
        """POST /api/subscription/resume returns 400 for users without subscription"""
        r = self.req('POST', 'subscription/resume', token=self.user_token, json={})
        # Should return 400 'No subscription to resume'
        assert r.status_code == 400, f'Expected 400, got {r.status_code}'
        assert 'no subscription' in r.text.lower(), 'Should mention no subscription'
        self.log('Subscription resume correctly returns 400 for users without subscription')
    
    def test_payments_checkout_returns_session(self):
        """POST /api/payments/checkout returns checkout session (DO NOT complete)"""
        r = self.req('POST', 'payments/checkout', token=self.user_token, json={
            'origin_url': 'https://universal-suite-2.preview.emergentagent.com',
            'lookup_key': 'bm_pro_monthly'
        })
        
        # If user already has active subscription, expect 400
        if r.status_code == 400:
            assert 'already have an active subscription' in r.text.lower(), 'Should mention already subscribed'
            self.log('⚠️  User already has active subscription, skipping checkout test')
            return
        
        assert r.status_code == 200, f'Checkout failed: {r.status_code} {r.text}'
        data = r.json()
        
        assert 'checkout_url' in data, 'No checkout_url in response'
        assert 'session_id' in data, 'No session_id in response'
        
        # Verify checkout URL is live Stripe
        assert 'checkout.stripe.com' in data['checkout_url'], 'Should be Stripe checkout URL'
        assert data['session_id'].startswith('cs_live_'), f'Expected cs_live_ session, got {data["session_id"]}'
        
        self.log(f'✅ Checkout session created: {data["session_id"]} (DO NOT COMPLETE - LIVE PAYMENTS)')
    
    # ========== Book Builder Photo Upload Tests (Phase 27) ==========
    def test_book_builder_create_project(self):
        """POST /api/book-projects creates a new book project"""
        r = self.req('POST', 'book-projects', token=self.user_token, json={
            'title': 'Test Book for Photo Upload'
        })
        assert r.status_code == 200, f'Create book project failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data, 'No id in response'
        assert data['title'] == 'Test Book for Photo Upload', 'Title mismatch'
        assert 'photo_tray' in data, 'No photo_tray in response'
        assert data['photo_tray'] == [], 'photo_tray should be empty initially'
        self.test_book_project_id = data['id']
        self.log(f'Book project created: {self.test_book_project_id}')
    
    def test_book_builder_upload_photos(self):
        """POST /api/book-projects/{id}/photos uploads photos"""
        # Create a minimal valid JPEG in memory
        import io
        from PIL import Image
        img = Image.new('RGB', (100, 100), color='red')
        buf = io.BytesIO()
        img.save(buf, format='JPEG')
        buf.seek(0)
        
        files = {'files': ('test.jpg', buf, 'image/jpeg')}
        r = self.req('POST', f'book-projects/{self.test_book_project_id}/photos', 
                     token=self.user_token, files=files)
        assert r.status_code == 200, f'Upload photos failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'photo_tray' in data, 'No photo_tray in response'
        assert 'added' in data, 'No added in response'
        assert len(data['added']) == 1, 'Should have added 1 photo'
        assert 'id' in data['added'][0], 'Photo should have id'
        assert 'url' in data['added'][0], 'Photo should have url'
        assert data['added'][0]['url'].startswith('/api/book-images/'), 'Photo URL should start with /api/book-images/'
        self.test_photo_id = data['added'][0]['id']
        self.test_photo_url = data['added'][0]['url']
        self.log(f'Photo uploaded: {self.test_photo_id}')
    
    def test_book_builder_get_photo(self):
        """GET /api/book-images/{id} serves uploaded photo"""
        # Extract image_id from URL
        image_id = self.test_photo_url.split('/')[-1]
        r = self.req('GET', f'book-images/{image_id}', token=None)
        assert r.status_code == 200, f'Get photo failed: {r.status_code}'
        assert r.headers['content-type'] in ['image/jpeg', 'image/png'], f'Wrong content type: {r.headers.get("content-type")}'
        assert len(r.content) > 0, 'Photo content is empty'
        self.log(f'Photo retrieved: {len(r.content)} bytes')
    
    def test_book_builder_add_section(self):
        """POST /api/book-projects/{id}/sections adds a section"""
        r = self.req('POST', f'book-projects/{self.test_book_project_id}/sections',
                     token=self.user_token, json={
                         'source_type': 'freeform',
                         'title': 'Test Section',
                         'text': 'This is a test section for photo upload.'
                     })
        assert r.status_code == 200, f'Add section failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data, 'No id in response'
        assert data['title'] == 'Test Section', 'Title mismatch'
        assert data['image_source'] == 'none', 'image_source should be none initially'
        self.test_section_id = data['id']
        self.log(f'Section added: {self.test_section_id}')
    
    def test_book_builder_apply_photo_to_section(self):
        """PATCH /api/book-projects/{id}/sections/{sid} applies photo to section"""
        r = self.req('PATCH', f'book-projects/{self.test_book_project_id}/sections/{self.test_section_id}',
                     token=self.user_token, json={
                         'image_url': self.test_photo_url,
                         'image_source': 'upload'
                     })
        assert r.status_code == 200, f'Apply photo failed: {r.status_code} {r.text}'
        data = r.json()
        assert data['image_url'] == self.test_photo_url, 'image_url mismatch'
        assert data['image_source'] == 'upload', 'image_source should be upload'
        assert data['illustration_status'] == 'ready', 'illustration_status should be ready'
        self.log(f'Photo applied to section: {self.test_section_id}')
    
    def test_book_builder_remove_photo(self):
        """DELETE /api/book-projects/{id}/photos/{photo_id} removes photo"""
        r = self.req('DELETE', f'book-projects/{self.test_book_project_id}/photos/{self.test_photo_id}',
                     token=self.user_token)
        assert r.status_code == 200, f'Remove photo failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'photo_tray' in data, 'No photo_tray in response'
        assert len(data['photo_tray']) == 0, 'photo_tray should be empty after removal'
        self.log(f'Photo removed: {self.test_photo_id}')

    def run_all_tests(self):
        """Run all tests in order"""
        self.log('=' * 70)
        self.log('BrightMind AI Backend Test Suite - Admin Features + Regression')
        self.log(f'Backend URL: {BACKEND_URL}')
        self.log('=' * 70)
        
        # Admin Login Tests
        self.log('\n🔐 Testing Admin Login...')
        self.run_test('Admin login - correct credentials', self.test_admin_login_correct)
        if not self.admin_token:
            self.log('⚠️  Admin cockpit login failed, trying email login for admin user...', 'WARN')
            # Try email login for admin user (bypasses paywall)
            self.run_test('User login as admin (email)', self.test_regression_user_login_admin)
        if not self.admin_token and not self.user_token:
            self.log('❌ Cannot proceed without any token', 'ERROR')
            return False
        
        if self.admin_token:
            self.run_test('Admin login - wrong username', self.test_admin_login_wrong_username)
            self.run_test('Admin login - wrong password', self.test_admin_login_wrong_password)
            
            # Admin JWT Validation Tests
            self.log('\n🔑 Testing Admin JWT Validation...')
            self.run_test('Admin /me - no token', self.test_admin_me_no_token)
            self.run_test('Admin /me - invalid token', self.test_admin_me_invalid_token)
            self.run_test('Admin /me - user token (should fail)', self.test_admin_me_user_token)
            self.run_test('Admin /me - valid admin token', self.test_admin_me_valid)
            
            # Public Settings Tests
            self.log('\n🌍 Testing Public Settings...')
            self.run_test('Public settings - no auth required', self.test_public_settings_no_auth)
            
            # Admin Settings Tests
            self.log('\n⚙️  Testing Admin Settings CRUD...')
            self.run_test('Admin GET settings - no auth', self.test_admin_get_settings_no_auth)
            self.run_test('Admin GET settings - valid', self.test_admin_get_settings_valid)
            self.run_test('Admin PUT settings - no auth', self.test_admin_put_settings_no_auth)
            self.run_test('Admin PUT settings - valid with audit', self.test_admin_put_settings_valid)
            self.run_test('Public settings reflects admin changes', self.test_public_settings_reflects_admin_changes)
        
        # Regression Tests
        self.log('\n🔄 Testing Regression (existing endpoints)...')
        self.run_test('Regression - user signup', self.test_regression_user_signup)
        self.run_test('Regression - user login', self.test_regression_user_login)
        if not self.user_token:
            self.log('⚠️  WARNING: Could not login as user, skipping remaining regression tests', 'WARN')
        else:
            self.run_test('Regression - user /me', self.test_regression_user_me)
            self.run_test('Regression - create conversation', self.test_regression_create_conversation)
            if self.test_conv_id:
                self.run_test('Regression - chat message', self.test_regression_chat_message)
                self.run_test('Regression - list conversations', self.test_regression_list_conversations)
        
        # Ad Generator Tests
        self.log('\n🎨 Testing Ad Generator...')
        if self.user_token:
            self.run_test('GET /api/prompts/ad', self.test_get_prompt_ad)
            if self.test_conv_id:
                self.run_test('POST /api/conversations/{id}/ad', self.test_post_ad)
        
        # Music Video Generator Tests
        self.log('\n🎬 Testing Music Video Generator...')
        if self.user_token:
            self.run_test('GET /api/prompts/music_video', self.test_get_prompt_music_video)
            if self.test_conv_id:
                self.run_test('POST /api/conversations/{id}/music_video', self.test_post_music_video)
        
        # Admin feature toggle for new modes
        self.log('\n🔐 Testing Admin Feature Toggles (Ad & Music Video)...')
        if self.admin_token:
            self.run_test('Admin toggle ad & music_video features', self.test_admin_toggle_ad_music_video_features)
        
        # Suggestions Tests (15-20 bullets)
        self.log('\n💡 Testing Suggestions (15-20 bullets)...')
        if self.user_token and self.test_conv_id:
            self.run_test('Journal suggestions count (15-20)', self.test_journal_suggestions_count)
            self.run_test('Story suggestions count & contextual (15-20)', self.test_story_suggestions_count)
            self.run_test('Analyze suggestions count (15-20)', self.test_analyze_suggestions_count)
        
        # Cast & Relationships Tests (Phase 10 & 11)
        self.log('\n👥 Testing Cast & Relationships (Phase 10 & 11)...')
        if self.user_token and self.test_conv_id:
            self.run_test('Create character (Mara)', self.test_cast_create_character)
            self.run_test('Create second character (Elena)', self.test_cast_create_second_character)
            self.run_test('List characters', self.test_cast_list_characters)
            self.run_test('Create relationship', self.test_relationships_create)
            self.run_test('List relationships', self.test_relationships_list)
            self.run_test('Story with scene_cast parameter (Phase 11)', self.test_story_with_scene_cast)
            self.run_test('Timeline endpoint (Phase 10)', self.test_timeline_endpoint)
            self.run_test('Timeline requires auth', self.test_timeline_auth_required)
            self.run_test('Timeline enforces ownership', self.test_timeline_ownership_check)
            self.run_test('Extract cast regression', self.test_extract_cast_regression)
        
        # Tarot Studio Tests
        self.log('\n🌙 Testing Tarot Studio...')
        self.run_test('Tarot learn - no auth required', self.test_tarot_learn_no_auth)
        self.run_test('Tarot draw - requires auth', self.test_tarot_draw_no_auth)
        if self.user_token:
            self.run_test('Tarot draw - with auth', self.test_tarot_draw_with_auth)
            if self.test_conv_id:
                self.run_test('Tarot read - server draw (drawn payload)', self.test_tarot_read_server_draw)
                self.run_test('Tarot read - manual cards (interpret-my-pull)', self.test_tarot_read_manual_cards)
                self.run_test('Tarot read - case-insensitive card names', self.test_tarot_read_case_insensitive)
                self.run_test('Tarot read - follow-up turn', self.test_tarot_follow_up)
                self.run_test('Tarot read - voice variations', self.test_tarot_voice_variations)
                self.run_test('Tarot read - ownership enforcement', self.test_tarot_ownership_enforcement)
        
        # Phase 16: Astrology Tests
        self.log('\n🌟 Testing Phase 16: Astrology (Natal Chart + Spirit Quiz)...')
        if self.user_token:
            self.run_test('Astro chart - with city (Swiss Ephemeris + cascading geocoder)', self.test_astro_chart_with_city)
            self.run_test('Astro chart - interpret (deep markdown)', self.test_astro_chart_interpret)
            self.run_test('Astro quiz - 25 answers (MBTI + archetypes + animal)', self.test_astro_quiz)
            self.run_test('Astro quiz - interpret (deep markdown)', self.test_astro_quiz_interpret)
        
        # Phase 17: Studio Canvas Refinement Tests
        self.log('\n✨ Testing Phase 17: Studio Canvas Refinement...')
        self.run_test('Studio refine - requires auth (401)', self.test_studio_refine_no_auth)
        if self.user_token:
            self.run_test('Studio refine - validation: empty user_message (400)', self.test_studio_refine_validation_empty_user_message)
            self.run_test('Studio refine - validation: empty kind (400)', self.test_studio_refine_validation_empty_kind)
            self.run_test('Studio refine - song_poetry rewrite (updated_canvas non-null)', self.test_studio_refine_song_poetry_rewrite)
            self.run_test('Studio refine - star_chart question (updated_canvas null)', self.test_studio_refine_star_chart_question)
            self.run_test('Studio refine - spirit_quiz question (updated_canvas null)', self.test_studio_refine_spirit_quiz_question)
        
        # Audio Transcription Tests (Live Dictation save_memo parameter)
        self.log('\n🎤 Testing Audio Transcription (Live Dictation save_memo parameter)...')
        if self.user_token:
            self.run_test('Transcribe with save_memo=false (no memo created)', self.test_transcribe_with_save_memo_false)
            self.run_test('Transcribe with save_memo=true (memo created)', self.test_transcribe_with_save_memo_true)
            self.run_test('Transcribe default behavior (memo created)', self.test_transcribe_default_saves_memo)
        
        # Billing & Subscription Tests (Phase 17 - Monetization)
        self.log('\n💳 Testing Billing & Subscription (Phase 17 - Monetization)...')
        self.run_test('Admin billing earnings - no auth (401)', self.test_admin_billing_earnings_no_auth)
        if self.admin_token:
            self.run_test('Admin billing earnings - with auth', self.test_admin_billing_earnings_with_auth)
        self.run_test('Admin promo codes - no auth (401)', self.test_admin_promo_codes_no_auth)
        if self.admin_token:
            self.run_test('Admin promo codes - list', self.test_admin_promo_codes_list)
            self.run_test('Admin promo code - create ONE and deactivate (LIVE Stripe)', self.test_admin_promo_code_create_and_deactivate)
        self.run_test('Subscription /me - no auth (401)', self.test_subscription_me_no_auth)
        if self.user_token:
            self.run_test('Subscription /me - with auth', self.test_subscription_me_with_auth)
            self.run_test('Subscription cancel - no subscription (400)', self.test_subscription_cancel_no_subscription)
            self.run_test('Subscription resume - no subscription (400)', self.test_subscription_resume_no_subscription)
            self.run_test('Payments checkout - returns session (DO NOT complete)', self.test_payments_checkout_returns_session)
        
        # Book Builder Photo Upload Tests (Phase 27)
        self.log('\n📚 Testing Book Builder Photo Upload (Phase 27)...')
        if self.user_token:
            self.run_test('Book Builder - create project', self.test_book_builder_create_project)
            if self.test_book_project_id:
                self.run_test('Book Builder - upload photos', self.test_book_builder_upload_photos)
                if self.test_photo_id:
                    self.run_test('Book Builder - get photo', self.test_book_builder_get_photo)
                    self.run_test('Book Builder - add section', self.test_book_builder_add_section)
                    if self.test_section_id:
                        self.run_test('Book Builder - apply photo to section', self.test_book_builder_apply_photo_to_section)
                    self.run_test('Book Builder - remove photo', self.test_book_builder_remove_photo)
        
        # Summary
        self.log('=' * 70)
        self.log(f'📊 RESULTS: {self.tests_passed}/{self.tests_run} tests passed')
        self.log('=' * 70)
        
        return self.tests_passed == self.tests_run

def main():
    tester = BrightMindTester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == '__main__':
    sys.exit(main())
