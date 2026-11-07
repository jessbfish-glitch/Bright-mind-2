"""Book Builder Photo Upload Test - Phase 27"""
import os
import sys
import requests
import io
from PIL import Image

BACKEND_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://presence-glow-1--1y2fk7ff.preview.emergentagent.com')
API_BASE = f'{BACKEND_URL}/api'

# Admin credentials (bypasses paywall)
ADMIN_EMAIL = 'admin@brightmind.dev'
ADMIN_PASSWORD = 'BrightMind2026!'

class BookBuilderTester:
    def __init__(self):
        self.token = None
        self.user_id = None
        self.project_id = None
        self.section_id = None
        self.photo_id = None
        self.photo_url = None
        self.tests_passed = 0
        self.tests_run = 0
    
    def log(self, msg):
        print(f'[TEST] {msg}')
    
    def req(self, method, endpoint, **kwargs):
        url = f'{API_BASE}/{endpoint}'
        headers = kwargs.pop('headers', {})
        if self.token:
            headers['Authorization'] = f'Bearer {self.token}'
        return requests.request(method, url, headers=headers, timeout=30, **kwargs)
    
    def test(self, name, fn):
        self.tests_run += 1
        self.log(f'\n🔍 {name}')
        try:
            fn()
            self.tests_passed += 1
            self.log(f'✅ PASSED')
            return True
        except AssertionError as e:
            self.log(f'❌ FAILED: {e}')
            return False
        except Exception as e:
            self.log(f'❌ ERROR: {e}')
            return False
    
    def login(self):
        r = self.req('POST', 'auth/login', json={
            'email': ADMIN_EMAIL,
            'password': ADMIN_PASSWORD
        })
        assert r.status_code == 200, f'Login failed: {r.status_code} {r.text}'
        data = r.json()
        self.token = data['token']
        self.user_id = data['user']['id']
        self.log(f'Logged in as {ADMIN_EMAIL}')
    
    def test_create_project(self):
        r = self.req('POST', 'book-projects', json={'title': 'Test Photo Upload'})
        assert r.status_code == 200, f'Create failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data
        assert 'photo_tray' in data
        assert data['photo_tray'] == []
        self.project_id = data['id']
        self.log(f'Project created: {self.project_id}')
    
    def test_upload_photo(self):
        # Create test image
        img = Image.new('RGB', (100, 100), color='red')
        buf = io.BytesIO()
        img.save(buf, format='JPEG')
        buf.seek(0)
        
        files = {'files': ('test.jpg', buf, 'image/jpeg')}
        r = self.req('POST', f'book-projects/{self.project_id}/photos', files=files)
        assert r.status_code == 200, f'Upload failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'photo_tray' in data
        assert 'added' in data
        assert len(data['added']) == 1
        assert data['added'][0]['url'].startswith('/api/book-images/')
        self.photo_id = data['added'][0]['id']
        self.photo_url = data['added'][0]['url']
        self.log(f'Photo uploaded: {self.photo_id}')
    
    def test_get_photo(self):
        image_id = self.photo_url.split('/')[-1]
        # Don't pass token for public image endpoint
        url = f'{API_BASE}/book-images/{image_id}'
        r = requests.get(url, timeout=30)
        assert r.status_code == 200, f'Get photo failed: {r.status_code}'
        assert r.headers['content-type'] in ['image/jpeg', 'image/png']
        assert len(r.content) > 0
        self.log(f'Photo retrieved: {len(r.content)} bytes')
    
    def test_add_section(self):
        r = self.req('POST', f'book-projects/{self.project_id}/sections', json={
            'source_type': 'freeform',
            'title': 'Test Section',
            'text': 'Test content'
        })
        assert r.status_code == 200, f'Add section failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'id' in data
        assert data['image_source'] == 'none'
        self.section_id = data['id']
        self.log(f'Section added: {self.section_id}')
    
    def test_apply_photo(self):
        r = self.req('PATCH', f'book-projects/{self.project_id}/sections/{self.section_id}', json={
            'image_url': self.photo_url,
            'image_source': 'upload'
        })
        assert r.status_code == 200, f'Apply photo failed: {r.status_code} {r.text}'
        data = r.json()
        assert data['image_url'] == self.photo_url
        assert data['image_source'] == 'upload'
        assert data['illustration_status'] == 'ready'
        self.log('Photo applied to section')
    
    def test_remove_photo(self):
        r = self.req('DELETE', f'book-projects/{self.project_id}/photos/{self.photo_id}')
        assert r.status_code == 200, f'Remove failed: {r.status_code} {r.text}'
        data = r.json()
        assert 'photo_tray' in data
        assert len(data['photo_tray']) == 0
        self.log('Photo removed')
    
    def run(self):
        self.log('=' * 70)
        self.log('Book Builder Photo Upload Test - Phase 27')
        self.log(f'Backend: {BACKEND_URL}')
        self.log('=' * 70)
        
        self.login()
        
        self.test('Create book project', self.test_create_project)
        if self.project_id:
            self.test('Upload photo', self.test_upload_photo)
            if self.photo_id:
                self.test('Get photo', self.test_get_photo)
                self.test('Add section', self.test_add_section)
                if self.section_id:
                    self.test('Apply photo to section', self.test_apply_photo)
                self.test('Remove photo', self.test_remove_photo)
        
        self.log('=' * 70)
        self.log(f'📊 RESULTS: {self.tests_passed}/{self.tests_run} tests passed')
        self.log('=' * 70)
        
        return self.tests_passed == self.tests_run

if __name__ == '__main__':
    tester = BookBuilderTester()
    success = tester.run()
    sys.exit(0 if success else 1)
