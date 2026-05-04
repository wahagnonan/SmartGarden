"""
Quick auth test script
"""
import requests
import base64
import json

BASE_URL = "http://localhost:8000"

def test_register():
    """Test user registration"""
    print("\n=== TEST 1: REGISTER ===")
    try:
        response = requests.post(
            f"{BASE_URL}/api/auth/users/",
            json={
                "username": "testuser",
                "email": "test@test.com", 
                "password": "testpass123"
            }
        )
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text[:200]}")
        return response.status_code == 201
    except Exception as e:
        print(f"Error: {e}")
        return False

def test_login():
    """Test login and get JWT"""
    print("\n=== TEST 2: LOGIN (JWT) ===")
    try:
        response = requests.post(
            f"{BASE_URL}/api/auth/jwt/create/",
            json={
                "username": "testuser",
                "password": "testpass123"
            }
        )
        print(f"Status: {response.status_code}")
        data = response.json()
        if response.status_code == 200:
            print(f"Access token: {data.get('access', 'NONE')[:50]}...")
            print(f"Refresh token: {data.get('refresh', 'NONE')[:50]}...")
            return data.get('access')
        print(f"Response: {response.text[:200]}")
        return None
    except Exception as e:
        print(f"Error: {e}")
        return None

def test_protected(access_token):
    """Test protected endpoint"""
    print("\n=== TEST 3: PROTECTED ROUTE ===")
    try:
        response = requests.get(
            f"{BASE_URL}/api/auth/users/me/",
            headers={"Authorization": f"Bearer {access_token}"}
        )
        print(f"Status: {response.status_code}")
        print(f"Response: {response.text[:200]}")
        return response.status_code == 200
    except Exception as e:
        print(f"Error: {e}")
        return False

def test_no_token():
    """Test without token"""
    print("\n=== TEST 4: NO TOKEN ===")
    try:
        response = requests.get(f"{BASE_URL}/api/auth/users/me/")
        print(f"Status: {response.status_code}")
        return response.status_code == 401
    except Exception as e:
        print(f"Error: {e}")
        return False

def test_refresh(access_token):
    """Test token refresh"""
    print("\n=== TEST 5: REFRESH TOKEN ===")
    try:
        # First get refresh token from login
        login_response = requests.post(
            f"{BASE_URL}/api/auth/jwt/create/",
            json={"username": "testuser", "password": "testpass123"}
        )
        refresh = login_response.json().get('refresh')
        
        if refresh:
            response = requests.post(
                f"{BASE_URL}/api/auth/jwt/refresh/",
                json={"refresh": refresh}
            )
            print(f"Status: {response.status_code}")
            data = response.json()
            print(f"New access token: {data.get('access', 'NONE')[:50]}...")
            return response.status_code == 200
        return False
    except Exception as e:
        print(f"Error: {e}")
        return False

if __name__ == "__main__":
    print("AUTH TESTS")
    print("=" * 40)
    
    # Test register
    test_register()
    
    # Test login
    token = test_login()
    
    if token:
        # Test protected
        test_protected(token)
        
        # Test refresh
        test_refresh(token)
    
    # Test no token
    test_no_token()
    
    print("\n✅ Tests completed")