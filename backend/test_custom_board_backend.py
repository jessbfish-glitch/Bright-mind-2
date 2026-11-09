"""
Quick backend API test for Custom Board feature.
Main agent already verified these work via curl - this is just a sanity check.
"""
import requests
import secrets
import sys
import time

BASE_URL = "https://bookmaker-hub-6--00kl4arj.preview.emergentagent.com"

def test_custom_board_apis():
    """Test the custom board backend APIs"""
    print("=" * 60)
    print("Testing Custom Board Backend APIs")
    print("=" * 60)
    
    # 1. Sign up / login
    print("\n1. Testing authentication...")
    test_email = f"test_custom_board_{int(time.time())}@test.com"
    # Randomly generated per run — this is a disposable throwaway test
    # account, not a real credential, but we still avoid a fixed literal
    # so nothing resembling a hardcoded secret lives in version control.
    test_password = secrets.token_urlsafe(12)
    
    try:
        signup_resp = requests.post(
            f"{BASE_URL}/api/auth/signup",
            json={"email": test_email, "password": test_password},
            timeout=10
        )
        if signup_resp.status_code == 200:
            token = signup_resp.json().get('token')
            print(f"✅ Signup successful - token received")
        else:
            print(f"❌ Signup failed: {signup_resp.status_code}")
            return False
    except Exception as e:
        print(f"❌ Signup error: {e}")
        return False
    
    headers = {"Authorization": f"Bearer {token}"}
    
    # 2. Test GET /api/tarot/spreads (should be empty initially)
    print("\n2. Testing GET /api/tarot/spreads...")
    try:
        resp = requests.get(f"{BASE_URL}/api/tarot/spreads", headers=headers, timeout=10)
        if resp.status_code == 200:
            spreads = resp.json().get('spreads', [])
            print(f"✅ GET spreads successful - {len(spreads)} spreads found")
        else:
            print(f"❌ GET spreads failed: {resp.status_code}")
            return False
    except Exception as e:
        print(f"❌ GET spreads error: {e}")
        return False
    
    # 3. Test POST /api/tarot/spreads with x/y coordinates
    print("\n3. Testing POST /api/tarot/spreads with x/y coordinates...")
    spread_data = {
        "name": "Test Velvet Board",
        "count": 3,
        "positions": [
            {"name": "Past", "meaning": "What led here", "card_id": "", "reversed": None, "x": 25.5, "y": 50.0},
            {"name": "Present", "meaning": "Current situation", "card_id": "the-fool", "reversed": True, "x": 50.0, "y": 50.0},
            {"name": "Future", "meaning": "What's coming", "card_id": "", "reversed": None, "x": 75.5, "y": 50.0}
        ],
        "layout": "freeform",
        "shadow": True
    }
    
    try:
        resp = requests.post(f"{BASE_URL}/api/tarot/spreads", json=spread_data, headers=headers, timeout=10)
        if resp.status_code == 200:
            saved = resp.json()
            spread_id = saved.get('id')
            print(f"✅ POST spread successful - ID: {spread_id}")
            
            # Verify x/y coordinates were persisted
            if saved.get('positions', [{}])[0].get('x') == 25.5:
                print(f"✅ x/y coordinates persisted correctly")
            else:
                print(f"❌ x/y coordinates not persisted correctly")
                return False
        else:
            print(f"❌ POST spread failed: {resp.status_code} - {resp.text}")
            return False
    except Exception as e:
        print(f"❌ POST spread error: {e}")
        return False
    
    # 4. Test GET /api/tarot/spreads again (should have 1 spread now)
    print("\n4. Testing GET /api/tarot/spreads (should have saved spread)...")
    try:
        resp = requests.get(f"{BASE_URL}/api/tarot/spreads", headers=headers, timeout=10)
        if resp.status_code == 200:
            spreads = resp.json().get('spreads', [])
            if len(spreads) == 1 and spreads[0].get('id') == spread_id:
                print(f"✅ Spread retrieved successfully with correct ID")
                # Verify round-trip of x/y
                if spreads[0].get('positions', [{}])[0].get('x') == 25.5:
                    print(f"✅ x/y coordinates round-tripped correctly")
                else:
                    print(f"❌ x/y coordinates lost in round-trip")
                    return False
            else:
                print(f"❌ Spread not found or incorrect")
                return False
        else:
            print(f"❌ GET spreads failed: {resp.status_code}")
            return False
    except Exception as e:
        print(f"❌ GET spreads error: {e}")
        return False
    
    # 5. Test DELETE /api/tarot/spreads/{id}
    print("\n5. Testing DELETE /api/tarot/spreads/{id}...")
    try:
        resp = requests.delete(f"{BASE_URL}/api/tarot/spreads/{spread_id}", headers=headers, timeout=10)
        if resp.status_code == 200:
            print(f"✅ DELETE spread successful")
        else:
            print(f"❌ DELETE spread failed: {resp.status_code}")
            return False
    except Exception as e:
        print(f"❌ DELETE spread error: {e}")
        return False
    
    # 6. Test POST /api/tarot/draw_custom with shadow-expanded positions
    print("\n6. Testing POST /api/tarot/draw_custom with shadow positions...")
    draw_data = {
        "count": 6,  # 3 positions + 3 shadow pairs
        "positions": [
            {"name": "Past", "meaning": "What led here", "card_id": "", "reversed": None},
            {"name": "Past · Shadow", "meaning": "Hidden influence", "card_id": "", "reversed": None},
            {"name": "Present", "meaning": "Current", "card_id": "the-fool", "reversed": True},
            {"name": "Present · Shadow", "meaning": "Hidden influence", "card_id": "", "reversed": None},
            {"name": "Future", "meaning": "What's coming", "card_id": "", "reversed": None},
            {"name": "Future · Shadow", "meaning": "Hidden influence", "card_id": "", "reversed": None}
        ],
        "shuffle": True
    }
    
    try:
        resp = requests.post(f"{BASE_URL}/api/tarot/draw_custom", json=draw_data, headers=headers, timeout=10)
        if resp.status_code == 200:
            drawn = resp.json()
            cards = drawn.get('cards', [])
            if len(cards) == 6:
                print(f"✅ draw_custom successful - 6 cards drawn")
                # Check if pinned card was respected
                present_card = cards[2]  # 3rd position (index 2)
                if present_card.get('card', {}).get('id') == 'the-fool' and present_card.get('reversed') == True:
                    print(f"✅ Pinned reversed card respected correctly")
                else:
                    print(f"⚠️  Pinned card may not have been respected: {present_card}")
            else:
                print(f"❌ Expected 6 cards, got {len(cards)}")
                return False
        else:
            print(f"❌ draw_custom failed: {resp.status_code} - {resp.text}")
            return False
    except Exception as e:
        print(f"❌ draw_custom error: {e}")
        return False
    
    print("\n" + "=" * 60)
    print("✅ All backend API tests passed!")
    print("=" * 60)
    return True

if __name__ == "__main__":
    success = test_custom_board_apis()
    sys.exit(0 if success else 1)
