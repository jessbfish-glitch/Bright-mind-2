"""BrightMind AI Backend Test Suite - Iteration 5 Features

Tests:
- Audio transcription endpoint (POST /api/transcribe)
- Analyze with context fields (participants, relationship, user_role, extra_context)
- Conversation tags (PATCH /api/conversations/{id} with tags)
- Export markdown (GET /api/conversations/{id}/export.md)
- Auth isolation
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
        self.log('BrightMind AI Backend Test Suite - Iteration 5')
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
        
        # Audio transcription tests
        self.run_test('Transcribe - no auth', self.test_transcribe_no_auth)
        self.run_test('Transcribe - empty file', self.test_transcribe_empty_file)
        self.run_test('Transcribe - file too large', self.test_transcribe_too_large)
        self.run_test('Transcribe - valid audio', self.test_transcribe_valid_audio)
        
        # Analyze tests
        self.run_test('Analyze - without context (backward compat)', self.test_analyze_without_context)
        self.run_test('Analyze - with full context', self.test_analyze_with_full_context)
        
        # Tags tests
        self.run_test('Tags - update title only', self.test_tags_update_title_only)
        self.run_test('Tags - update tags only', self.test_tags_update_tags_only)
        self.run_test('Tags - normalization (lowercase, trim, dedupe)', self.test_tags_normalization)
        self.run_test('Tags - max 12 limit', self.test_tags_max_12)
        self.run_test('Tags - combined title+tags update', self.test_tags_combined_update)
        
        # Export tests
        self.run_test('Export markdown - no auth', self.test_export_markdown_no_auth)
        self.run_test('Export markdown - valid', self.test_export_markdown_valid)
        self.run_test('Export markdown - with tags', self.test_export_markdown_with_tags)
        
        # Auth isolation
        self.run_test('Auth isolation - export endpoint', self.test_auth_isolation_export)
        self.run_test('Auth isolation - transcribe endpoint', self.test_auth_isolation_transcribe)
        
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
