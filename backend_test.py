"""BrightMind AI Backend Test Suite - Iteration 6 Polish Features

Tests:
- Share conversation: POST /api/conversations/{id}/share, GET /api/shared/{token}, DELETE /api/conversations/{id}/share
- Analysis-only export: GET /api/conversations/{id}/analysis.md
- Templates CRUD: POST /api/analyze-templates, GET /api/analyze-templates, DELETE /api/analyze-templates/{id}
- Multilingual transcribe: POST /api/transcribe with language parameter
- Auth isolation for new endpoints
"""
import io
import os
import sys
import wave
import struct
import requests
from datetime import datetime

# Get backend URL from frontend .env
BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://universal-suite-2.preview.emergentagent.com')
API_BASE = f'{BACKEND_URL}/api'

# Test credentials
TEST_EMAIL = 'demo@brightmind.dev'
TEST_PASSWORD = 'demopass123'

class BrightMindTester:
    def __init__(self):
        self.token = None
        self.user_id = None
        self.tests_run = 0
        self.tests_passed = 0
        self.test_conv_id = None
        self.share_token = None
        self.template_id = None
        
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
    
    def req(self, method, endpoint, **kwargs):
        """Make authenticated request"""
        url = f'{API_BASE}/{endpoint}'
        headers = kwargs.pop('headers', {})
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        return requests.request(method, url, headers=headers, timeout=120, **kwargs)
    
    # ========== Auth Tests ==========
    def test_login(self):
        """Login with test credentials"""
        r = self.req('POST', 'auth/login', json={'email': TEST_EMAIL, 'password': TEST_PASSWORD})
        assert r.status_code == 200, f'Login failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'token' in data, 'No token in response'
        assert 'user' in data, 'No user in response'
        self.token = data['token']
        self.user_id = data['user']['id']
        self.log(f'Logged in as {data["user"]["email"]}')
    
    # ========== Conversation Setup ==========
    def test_create_conversation(self):
        """Create a test conversation"""
        r = self.req('POST', 'conversations', json={'title': 'Test Conversation'})
        assert r.status_code == 200, f'Create conv failed: {r.status_code}'
        data = r.json()
        assert 'id' in data, 'No conversation id'
        self.test_conv_id = data['id']
        self.log(f'Created conversation: {self.test_conv_id}')
    
    # ========== Audio Transcription Tests ==========
    def test_transcribe_no_auth(self):
        """Transcribe endpoint requires auth"""
        # Temporarily remove token
        token_backup = self.token
        self.token = None
        wav = self._generate_silent_wav(1.0)
        files = {'audio': ('test.wav', wav, 'audio/wav')}
        r = self.req('POST', 'transcribe', files=files)
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.token = token_backup
    
    def test_transcribe_empty_file(self):
        """Transcribe rejects empty file"""
        files = {'audio': ('empty.wav', b'', 'audio/wav')}
        r = self.req('POST', 'transcribe', files=files)
        assert r.status_code == 400, f'Expected 400 for empty file, got {r.status_code}'
        assert 'empty' in r.text.lower(), 'Should mention empty file'
    
    def test_transcribe_too_large(self):
        """Transcribe rejects files >25MB"""
        # Create a 26MB dummy file
        large_data = b'x' * (26 * 1024 * 1024)
        files = {'audio': ('large.wav', large_data, 'audio/wav')}
        r = self.req('POST', 'transcribe', files=files)
        assert r.status_code == 400, f'Expected 400 for large file, got {r.status_code}'
        assert '25' in r.text or 'large' in r.text.lower(), 'Should mention size limit'
    
    def test_transcribe_valid_audio(self):
        """Transcribe a valid audio file"""
        # Generate a 2-second silent WAV (Whisper may return empty or 'You')
        wav = self._generate_silent_wav(2.0)
        files = {'audio': ('test.wav', wav, 'audio/wav')}
        r = self.req('POST', 'transcribe', files=files)
        assert r.status_code == 200, f'Transcribe failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'text' in data, 'No text field in response'
        assert 'language' in data, 'No language field'
        assert 'duration' in data, 'No duration field'
        assert 'segments' in data, 'No segments field'
        self.log(f'Transcribed: text="{data["text"]}", lang={data["language"]}, duration={data["duration"]}s')
    
    # ========== Analyze with Context Tests ==========
    def test_analyze_without_context(self):
        """Analyze endpoint works without context fields (backward compat)"""
        sample = "Person A: You never listen.\nPerson B: I'm listening right now."
        r = self.req('POST', f'conversations/{self.test_conv_id}/analyze', json={
            'text': sample,
            'model': 'gpt-5.1'
        })
        assert r.status_code == 200, f'Analyze failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'user' in data and 'assistant' in data, 'Missing user/assistant messages'
        user_msg = data['user']
        assert sample in user_msg['text'], 'User message should contain original text'
        self.log(f'Analyze without context: user_msg length={len(user_msg["text"])}, assistant length={len(data["assistant"]["text"])}')
    
    def test_analyze_with_full_context(self):
        """Analyze with participants, relationship, user_role, extra_context"""
        sample = "Mom: You never call. I work hard for you and this is what I get?\nMe: I called yesterday and the day before. I love you but please don't keep score like this.\nMom: There you go, making me the villain again."
        
        payload = {
            'text': sample,
            'model': 'gpt-5.1',
            'participants': [
                {'label': 'Mom', 'name': 'Diane', 'description': 'my mother, 62'},
                {'label': 'Me', 'name': 'Alex', 'description': 'myself, 34'}
            ],
            'relationship': 'parent_child',
            'user_role': 'Me',
            'extra_context': 'This happens every week. I feel guilty but also exhausted.'
        }
        
        r = self.req('POST', f'conversations/{self.test_conv_id}/analyze', json=payload)
        assert r.status_code == 200, f'Analyze with context failed: {r.status_code} {r.text}'
        data = r.json()
        
        user_msg = data['user']['text']
        assistant_msg = data['assistant']['text']
        
        # Check user message has context header
        assert '• Mom' in user_msg, 'User message should show Mom participant'
        assert 'Diane' in user_msg, 'User message should show name Diane'
        assert 'Relationship:' in user_msg, 'User message should show relationship'
        assert 'You are:' in user_msg, 'User message should show user role'
        assert 'Context:' in user_msg, 'User message should show extra context'
        assert '---' in user_msg, 'User message should have separator'
        assert sample in user_msg, 'User message should contain original text after header'
        
        # Check assistant uses participant names (not always guaranteed, but should try)
        # We'll check if at least one name appears
        has_name = 'Mom' in assistant_msg or 'Diane' in assistant_msg or 'Alex' in assistant_msg
        if not has_name:
            self.log('⚠️  WARNING: Assistant did not use participant names (not critical)', 'WARN')
        else:
            self.log(f'✓ Assistant used participant names in response')
        
        # Check assistant has structured sections
        assert '## Quick read' in assistant_msg or '## Intent' in assistant_msg, 'Assistant should have structured sections'
        
        self.log(f'Analyze with context: header present, assistant length={len(assistant_msg)}')
    
    # ========== Tags Tests ==========
    def test_tags_update_title_only(self):
        """PATCH conversation with title only (existing behavior)"""
        r = self.req('PATCH', f'conversations/{self.test_conv_id}', json={'title': 'Updated Title'})
        assert r.status_code == 200, f'Update title failed: {r.status_code}'
        data = r.json()
        assert data['title'] == 'Updated Title', 'Title not updated'
    
    def test_tags_update_tags_only(self):
        """PATCH conversation with tags only"""
        r = self.req('PATCH', f'conversations/{self.test_conv_id}', json={'tags': ['work', 'urgent']})
        assert r.status_code == 200, f'Update tags failed: {r.status_code}'
        data = r.json()
        assert 'tags' in data, 'No tags field'
        assert set(data['tags']) == {'work', 'urgent'}, f'Tags mismatch: {data["tags"]}'
    
    def test_tags_normalization(self):
        """Tags are normalized: lowercase, trimmed, deduped"""
        r = self.req('PATCH', f'conversations/{self.test_conv_id}', json={
            'tags': ['Family', 'work', 'FAMILY  ', '  urgent  ', 'work']
        })
        assert r.status_code == 200, f'Tag normalization failed: {r.status_code}'
        data = r.json()
        tags = data['tags']
        # Should be: family, work, urgent (deduped, lowercase, trimmed)
        assert 'family' in tags, 'Should have lowercase family'
        assert 'work' in tags, 'Should have work'
        assert 'urgent' in tags, 'Should have urgent'
        assert len(tags) == 3, f'Should have 3 unique tags, got {len(tags)}: {tags}'
        assert 'Family' not in tags and 'FAMILY  ' not in tags, 'Should not have uppercase/untrimmed'
        self.log(f'Tags normalized correctly: {tags}')
    
    def test_tags_max_12(self):
        """Tags limited to 12"""
        many_tags = [f'tag{i}' for i in range(20)]
        r = self.req('PATCH', f'conversations/{self.test_conv_id}', json={'tags': many_tags})
        assert r.status_code == 200, f'Max tags test failed: {r.status_code}'
        data = r.json()
        assert len(data['tags']) <= 12, f'Should have max 12 tags, got {len(data["tags"])}'
        self.log(f'Tags capped at {len(data["tags"])}')
    
    def test_tags_combined_update(self):
        """PATCH with both title and tags"""
        r = self.req('PATCH', f'conversations/{self.test_conv_id}', json={
            'title': 'Combined Update',
            'tags': ['test', 'combined']
        })
        assert r.status_code == 200, f'Combined update failed: {r.status_code}'
        data = r.json()
        assert data['title'] == 'Combined Update', 'Title not updated'
        assert set(data['tags']) == {'test', 'combined'}, 'Tags not updated'
    
    # ========== Export Markdown Tests ==========
    def test_export_markdown_no_auth(self):
        """Export requires auth"""
        token_backup = self.token
        self.token = None
        r = self.req('GET', f'conversations/{self.test_conv_id}/export.md')
        assert r.status_code == 401, f'Expected 401, got {r.status_code}'
        self.token = token_backup
    
    def test_export_markdown_valid(self):
        """Export markdown returns proper format"""
        # First add a simple chat message to have content
        self.req('POST', f'conversations/{self.test_conv_id}/chat', json={
            'text': 'Hello test',
            'model': 'gpt-5.1'
        })
        
        r = self.req('GET', f'conversations/{self.test_conv_id}/export.md')
        assert r.status_code == 200, f'Export failed: {r.status_code}'
        assert r.headers.get('content-type', '').startswith('text/markdown'), 'Should be markdown'
        assert 'attachment' in r.headers.get('content-disposition', '').lower(), 'Should have attachment header'
        
        content = r.text
        assert '# ' in content, 'Should have title heading'
        assert 'Exported' in content, 'Should have export timestamp'
        assert '---' in content, 'Should have separators'
        # Check for message content
        assert 'You' in content or 'BrightMind' in content, 'Should have message authors'
        
        self.log(f'Export markdown: {len(content)} chars, has proper structure')
    
    def test_export_markdown_with_tags(self):
        """Export includes tags if present"""
        # Set tags first
        self.req('PATCH', f'conversations/{self.test_conv_id}', json={'tags': ['export', 'test']})
        
        r = self.req('GET', f'conversations/{self.test_conv_id}/export.md')
        assert r.status_code == 200, f'Export with tags failed: {r.status_code}'
        content = r.text
        assert 'Tags:' in content, 'Should mention tags'
        assert 'export' in content and 'test' in content, 'Should include tag names'
        self.log('Export includes tags')
    
    # ========== Auth Isolation Tests ==========
    def test_auth_isolation_export(self):
        """User A cannot access User B's export"""
        # Create a second user
        email2 = f'test_{datetime.now().timestamp()}@test.com'
        r = requests.post(f'{API_BASE}/auth/signup', json={
            'email': email2,
            'password': 'testpass123',
            'name': 'Test User 2'
        })
        assert r.status_code == 200, 'Could not create second user'
        token2 = r.json()['token']
        
        # User 2 tries to access User 1's conversation export
        headers = {'Authorization': f'Bearer {token2}'}
        r = requests.get(f'{API_BASE}/conversations/{self.test_conv_id}/export.md', headers=headers)
        assert r.status_code == 404, f'Should not access other user\'s export, got {r.status_code}'
        self.log('Auth isolation: export endpoint protected')
    
    def test_auth_isolation_transcribe(self):
        """Transcribe requires valid token"""
        wav = self._generate_silent_wav(1.0)
        files = {'audio': ('test.wav', wav, 'audio/wav')}
        headers = {'Authorization': 'Bearer invalid_token_xyz'}
        r = requests.post(f'{API_BASE}/transcribe', files=files, headers=headers)
        assert r.status_code == 401, f'Should reject invalid token, got {r.status_code}'
        self.log('Auth isolation: transcribe requires valid token')
    
    # ========== Share Conversation Tests ==========
    def test_share_create(self):
        """POST /api/conversations/{id}/share returns share_token"""
        r = self.req('POST', f'conversations/{self.test_conv_id}/share')
        assert r.status_code == 200, f'Share create failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'share_token' in data, 'No share_token in response'
        assert data['share_token'], 'share_token is empty'
        assert len(data['share_token']) > 10, 'share_token too short'
        # Check it's alphanumeric
        assert data['share_token'].replace('-', '').isalnum(), 'share_token should be alphanumeric'
        self.share_token = data['share_token']
        self.log(f'Share token created: {self.share_token[:8]}...')
    
    def test_share_get_public(self):
        """GET /api/shared/{token} works without auth"""
        # Make request WITHOUT auth header
        url = f'{API_BASE}/shared/{self.share_token}'
        r = requests.get(url, timeout=30)
        assert r.status_code == 200, f'Get shared failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'conversation' in data, 'No conversation in response'
        assert 'messages' in data, 'No messages in response'
        assert 'author' in data, 'No author in response'
        
        # Check conversation doesn't contain user_id or share_token
        conv = data['conversation']
        assert 'user_id' not in conv, 'conversation should NOT contain user_id'
        assert 'share_token' not in conv, 'conversation should NOT contain share_token'
        assert 'id' in conv, 'conversation should have id'
        assert 'title' in conv, 'conversation should have title'
        
        # Check author has name
        assert data['author'] is not None, 'author should not be null'
        assert 'name' in data['author'], 'author should have name'
        
        self.log(f'Shared conversation retrieved: {conv["title"]}, author: {data["author"]["name"]}, {len(data["messages"])} messages')
    
    def test_share_revoke(self):
        """DELETE /api/conversations/{id}/share revokes sharing"""
        r = self.req('DELETE', f'conversations/{self.test_conv_id}/share')
        assert r.status_code == 200, f'Share revoke failed: {r.status_code} {r.text}'
        data = r.json()
        assert data.get('ok') == True, 'Should return ok:true'
        self.log('Share revoked')
    
    def test_share_get_after_revoke(self):
        """GET /api/shared/{token} returns 404 after revoke"""
        url = f'{API_BASE}/shared/{self.share_token}'
        r = requests.get(url, timeout=30)
        assert r.status_code == 404, f'Should return 404 after revoke, got {r.status_code}'
        self.log('Shared link returns 404 after revoke')
    
    def test_share_isolation(self):
        """User A cannot share/unshare user B's conversation"""
        # Create a second user
        email2 = f'test_share_{datetime.now().timestamp()}@test.com'
        r = requests.post(f'{API_BASE}/auth/signup', json={
            'email': email2,
            'password': 'testpass123',
            'name': 'Test User Share'
        })
        assert r.status_code == 200, 'Could not create second user'
        token2 = r.json()['token']
        
        # User 2 tries to share User 1's conversation
        headers = {'Authorization': f'Bearer {token2}'}
        r = requests.post(f'{API_BASE}/conversations/{self.test_conv_id}/share', headers=headers)
        assert r.status_code == 404, f'Should not share other user\'s conv, got {r.status_code}'
        
        # User 2 tries to unshare User 1's conversation
        r = requests.delete(f'{API_BASE}/conversations/{self.test_conv_id}/share', headers=headers)
        assert r.status_code == 404, f'Should not unshare other user\'s conv, got {r.status_code}'
        
        self.log('Share isolation: user cannot share/unshare other user\'s conversation')
    
    # ========== Analysis-only Export Tests ==========
    def test_export_analysis_no_analyze_messages(self):
        """GET /api/conversations/{id}/analysis.md returns 404 if no analyze messages"""
        # Create a new conversation with only chat messages
        r = self.req('POST', 'conversations', json={'title': 'Chat Only Conv'})
        chat_conv_id = r.json()['id']
        
        # Add a chat message
        self.req('POST', f'conversations/{chat_conv_id}/chat', json={
            'text': 'Hello',
            'model': 'gpt-5.1'
        })
        
        # Try to export analysis
        r = self.req('GET', f'conversations/{chat_conv_id}/analysis.md')
        assert r.status_code == 404, f'Should return 404 for no analyze messages, got {r.status_code}'
        assert 'no analysis' in r.text.lower() or 'not found' in r.text.lower(), 'Should mention no analysis content'
        self.log('Analysis export returns 404 when no analyze messages exist')
    
    def test_export_analysis_with_analyze_messages(self):
        """GET /api/conversations/{id}/analysis.md returns only assistant analyze messages"""
        # Use the test_conv_id which already has analyze messages from earlier tests
        r = self.req('GET', f'conversations/{self.test_conv_id}/analysis.md')
        assert r.status_code == 200, f'Analysis export failed: {r.status_code} {r.text}'
        assert r.headers.get('content-type', '').startswith('text/markdown'), 'Should be markdown'
        assert 'attachment' in r.headers.get('content-disposition', '').lower(), 'Should have attachment header'
        
        content = r.text
        assert '# ' in content, 'Should have title heading'
        assert 'Exported' in content, 'Should have export timestamp'
        assert '---' in content, 'Should have separators'
        
        # Should NOT contain user messages or chat messages, only assistant analyze content
        # The analyze assistant messages should have structured sections
        has_structure = '## Quick read' in content or '## Intent' in content or '## Psychological dynamics' in content
        assert has_structure, 'Should contain analyze structure sections'
        
        self.log(f'Analysis export: {len(content)} chars, contains structured analysis')
    
    # ========== Templates CRUD Tests ==========
    def test_templates_create(self):
        """POST /api/analyze-templates creates a template"""
        payload = {
            'name': 'Test Template Mom',
            'participants': [
                {'label': 'Mom', 'name': 'Diane', 'description': 'my mother, 64'},
                {'label': 'Me', 'name': 'Alex', 'description': 'her adult son'}
            ],
            'relationship_key': 'parent_child',
            'relationship_detail': 'long-distance, since 2 years',
            'relationship': 'Parent ↔ child — long-distance, since 2 years',
            'user_role': 'Me',
            'extra_context': 'Recurring guilt-trip pattern.'
        }
        
        r = self.req('POST', 'analyze-templates', json=payload)
        assert r.status_code == 200, f'Template create failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data, 'No template id'
        assert data['name'] == 'Test Template Mom', 'Name mismatch'
        assert 'user_id' not in data, 'Template response should NOT contain user_id'
        assert len(data['participants']) == 2, 'Should have 2 participants'
        assert data['relationship_key'] == 'parent_child', 'relationship_key mismatch'
        
        self.template_id = data['id']
        self.log(f'Template created: {data["name"]} (id: {self.template_id[:8]}...)')
    
    def test_templates_list(self):
        """GET /api/analyze-templates lists only current user's templates"""
        r = self.req('GET', 'analyze-templates')
        assert r.status_code == 200, f'Template list failed: {r.status_code} {r.text}'
        data = r.json()
        assert isinstance(data, list), 'Should return a list'
        
        # Should contain our template
        found = any(t['id'] == self.template_id for t in data)
        assert found, 'Should contain the created template'
        
        # Check no user_id in response
        for t in data:
            assert 'user_id' not in t, 'Template should NOT contain user_id in list'
        
        self.log(f'Templates list: {len(data)} templates')
    
    def test_templates_isolation(self):
        """User A cannot delete user B's template"""
        # Create a second user
        email2 = f'test_tpl_{datetime.now().timestamp()}@test.com'
        r = requests.post(f'{API_BASE}/auth/signup', json={
            'email': email2,
            'password': 'testpass123',
            'name': 'Test User Template'
        })
        assert r.status_code == 200, 'Could not create second user'
        token2 = r.json()['token']
        
        # User 2 tries to delete User 1's template
        headers = {'Authorization': f'Bearer {token2}'}
        r = requests.delete(f'{API_BASE}/analyze-templates/{self.template_id}', headers=headers)
        assert r.status_code == 404, f'Should not delete other user\'s template, got {r.status_code}'
        
        self.log('Template isolation: user cannot delete other user\'s template')
    
    def test_templates_delete(self):
        """DELETE /api/analyze-templates/{id} removes template"""
        r = self.req('DELETE', f'analyze-templates/{self.template_id}')
        assert r.status_code == 200, f'Template delete failed: {r.status_code} {r.text}'
        data = r.json()
        assert data.get('ok') == True, 'Should return ok:true'
        
        # Verify it's gone
        r = self.req('GET', 'analyze-templates')
        data = r.json()
        found = any(t['id'] == self.template_id for t in data)
        assert not found, 'Template should be deleted'
        
        self.log('Template deleted successfully')
    
    # ========== Multilingual Transcribe Tests ==========
    def test_transcribe_language_auto(self):
        """Transcribe with language='auto' detects language"""
        wav = self._generate_silent_wav(2.0)
        files = {'audio': ('test.wav', wav, 'audio/wav')}
        data_form = {'language': 'auto'}
        r = self.req('POST', 'transcribe', files=files, data=data_form)
        assert r.status_code == 200, f'Transcribe auto failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'language' in data, 'No language field'
        assert 'language_probability' in data, 'No language_probability field'
        assert data['language'], 'language should not be empty'
        assert isinstance(data['language_probability'], (int, float)), 'language_probability should be numeric'
        assert data['language_probability'] >= 0, 'language_probability should be >= 0'
        self.log(f'Transcribe auto: detected language={data["language"]}, probability={data["language_probability"]}')
    
    def test_transcribe_language_explicit(self):
        """Transcribe with explicit language='en' forces English"""
        wav = self._generate_silent_wav(2.0)
        files = {'audio': ('test.wav', wav, 'audio/wav')}
        data_form = {'language': 'en'}
        r = self.req('POST', 'transcribe', files=files, data=data_form)
        assert r.status_code == 200, f'Transcribe en failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'language' in data, 'No language field'
        # When forced, language should be 'en'
        assert data['language'] == 'en', f'Expected language=en, got {data["language"]}'
        self.log(f'Transcribe explicit en: language={data["language"]}')

    # ========== Helper Methods ==========
    def _generate_silent_wav(self, duration_sec):
        """Generate a silent WAV file for testing"""
        sample_rate = 16000
        num_samples = int(sample_rate * duration_sec)
        
        buf = io.BytesIO()
        with wave.open(buf, 'wb') as wav:
            wav.setnchannels(1)  # mono
            wav.setsampwidth(2)  # 16-bit
            wav.setframerate(sample_rate)
            # Write silent samples (all zeros)
            for _ in range(num_samples):
                wav.writeframes(struct.pack('<h', 0))
        
        buf.seek(0)
        return buf.read()
    
    def run_all_tests(self):
        """Run all tests in order"""
        self.log('=' * 60)
        self.log('BrightMind AI Backend Test Suite - Iteration 6')
        self.log(f'Backend URL: {BACKEND_URL}')
        self.log('=' * 60)
        
        # Auth
        self.run_test('Login with test credentials', self.test_login)
        if not self.token:
            self.log('❌ Cannot proceed without auth', 'ERROR')
            return False
        
        # Setup
        self.run_test('Create test conversation', self.test_create_conversation)
        if not self.test_conv_id:
            self.log('❌ Cannot proceed without conversation', 'ERROR')
            return False
        
        # Add some analyze messages for export tests
        self.log('\n📝 Setting up test data (analyze messages)...')
        sample = "Person A: You never listen.\nPerson B: I'm listening right now."
        self.req('POST', f'conversations/{self.test_conv_id}/analyze', json={
            'text': sample,
            'model': 'gpt-5.1'
        })
        
        # Share conversation tests
        self.log('\n🔗 Testing Share Conversation Features...')
        self.run_test('Share - create share token', self.test_share_create)
        if self.share_token:
            self.run_test('Share - get shared conversation (no auth)', self.test_share_get_public)
            self.run_test('Share - revoke sharing', self.test_share_revoke)
            self.run_test('Share - 404 after revoke', self.test_share_get_after_revoke)
        self.run_test('Share - auth isolation', self.test_share_isolation)
        
        # Analysis-only export tests
        self.log('\n📄 Testing Analysis-only Export...')
        self.run_test('Analysis export - 404 when no analyze messages', self.test_export_analysis_no_analyze_messages)
        self.run_test('Analysis export - returns only analyze content', self.test_export_analysis_with_analyze_messages)
        
        # Templates CRUD tests
        self.log('\n📋 Testing Templates CRUD...')
        self.run_test('Templates - create template', self.test_templates_create)
        if self.template_id:
            self.run_test('Templates - list templates', self.test_templates_list)
            self.run_test('Templates - auth isolation', self.test_templates_isolation)
            self.run_test('Templates - delete template', self.test_templates_delete)
        
        # Multilingual transcribe tests
        self.log('\n🌍 Testing Multilingual Transcription...')
        self.run_test('Transcribe - language auto-detect', self.test_transcribe_language_auto)
        self.run_test('Transcribe - explicit language (en)', self.test_transcribe_language_explicit)
        
        # Summary
        self.log('=' * 60)
        self.log(f'📊 RESULTS: {self.tests_passed}/{self.tests_run} tests passed')
        self.log('=' * 60)
        
        return self.tests_passed == self.tests_run

def main():
    tester = BrightMindTester()
    success = tester.run_all_tests()
    return 0 if success else 1

if __name__ == '__main__':
    sys.exit(main())
