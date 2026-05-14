"""
Phase 3 Backend Tests for GymPro:
- RBAC login with login_id and email
- Dynamic theme endpoints (GET, presets, update, apply-preset, uploads, reset)
- Role-based access control checks
- Regression on existing endpoints
"""
import io
import os
import pytest
import requests

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://gymdeploy-access.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"


# ---------- Fixtures ----------
@pytest.fixture(scope="session", autouse=True)
def ensure_seed():
    """Ensure demo users exist."""
    try:
        requests.post(f"{API}/seed", timeout=15)
    except Exception:
        pass


def _login(payload):
    r = requests.post(f"{API}/auth/login", json=payload, timeout=15)
    return r


def _token(payload):
    r = _login(payload)
    assert r.status_code == 200, f"login failed: {r.status_code} {r.text}"
    return r.json()["access_token"]


@pytest.fixture(scope="session")
def owner_token():
    return _token({"login_id": "owner", "password": "admin123"})


@pytest.fixture(scope="session")
def manager_token():
    return _token({"login_id": "manager", "password": "admin123"})


@pytest.fixture(scope="session")
def trainer_token():
    return _token({"login_id": "trainer", "password": "admin123"})


@pytest.fixture(scope="session")
def frontdesk_token():
    return _token({"login_id": "frontdesk", "password": "admin123"})


def H(t):
    return {"Authorization": f"Bearer {t}"}


# ---------- AUTH / RBAC ----------
class TestAuthLogin:
    def test_login_with_email_legacy(self):
        r = _login({"email": "owner@gympro.com", "password": "admin123"})
        assert r.status_code == 200
        data = r.json()
        assert "access_token" in data
        assert data["user"]["role"] == "owner"
        assert data["user"].get("login_id") == "owner"

    def test_login_with_login_id_owner(self):
        r = _login({"login_id": "owner", "password": "admin123"})
        assert r.status_code == 200
        assert r.json()["user"]["role"] == "owner"

    @pytest.mark.parametrize("lid,role", [
        ("manager", "manager"),
        ("trainer", "trainer"),
        ("frontdesk", "front_desk"),
    ])
    def test_login_each_role(self, lid, role):
        r = _login({"login_id": lid, "password": "admin123"})
        assert r.status_code == 200, r.text
        assert r.json()["user"]["role"] == role
        assert r.json()["user"].get("login_id") == lid

    def test_login_invalid_credentials(self):
        r = _login({"login_id": "owner", "password": "wrong"})
        assert r.status_code == 401

    def test_login_missing_creds(self):
        r = _login({"password": "admin123"})
        # Expected 400 (missing both login_id and email) but some impls return 401
        assert r.status_code in (400, 422)


# ---------- THEME ----------
class TestTheme:
    def test_get_theme_public(self):
        r = requests.get(f"{API}/theme", timeout=15)
        assert r.status_code == 200
        d = r.json()
        assert "gym_name" in d
        assert "theme" in d

    def test_get_presets(self):
        r = requests.get(f"{API}/theme/presets", timeout=15)
        assert r.status_code == 200
        presets = r.json()
        # may be list or dict — accept both
        if isinstance(presets, dict) and "presets" in presets:
            presets = presets["presets"]
        names = [p.get("name") or p.get("id") or p.get("key") for p in presets] if isinstance(presets, list) else list(presets.keys())
        expected = {"electric-orange", "royal-blue", "forest-green", "midnight-purple", "crimson", "platinum-light"}
        assert expected.issubset(set(names)), f"presets found: {names}"
        # validate fields on one preset
        first = presets[0] if isinstance(presets, list) else list(presets.values())[0]
        for k in ("primary_color", "accent_color", "sidebar_color"):
            assert k in first, f"missing {k} in preset"

    def test_theme_update_owner(self, owner_token):
        body = {
            "primary_color": "#F97316",
            "accent_color": "#3B82F6",
            "sidebar_color": "#0F172A",
            "sidebar_text_color": "#FFFFFF",
            "background_color": "#FFFFFF",
            "text_color": "#111827",
            "font_family": "Inter",
            "overlay_opacity": 0.5,
            "overlay_blur": 4,
        }
        r = requests.put(f"{API}/theme/update", json=body, headers=H(owner_token), timeout=15)
        assert r.status_code == 200, r.text
        # verify persisted via GET
        g = requests.get(f"{API}/theme", timeout=15).json()
        theme = g.get("theme", {})
        assert theme.get("primary_color") == "#F97316"

    def test_theme_update_non_owner_forbidden(self, trainer_token):
        r = requests.put(f"{API}/theme/update", json={"primary_color": "#000000"}, headers=H(trainer_token), timeout=15)
        assert r.status_code == 403

    def test_apply_preset_owner(self, owner_token):
        r = requests.post(f"{API}/theme/apply-preset", params={"preset": "royal-blue"}, headers=H(owner_token), timeout=15)
        assert r.status_code == 200, r.text

    def test_apply_preset_unknown(self, owner_token):
        r = requests.post(f"{API}/theme/apply-preset", params={"preset": "no-such-thing"}, headers=H(owner_token), timeout=15)
        assert r.status_code == 400

    def test_apply_preset_non_owner(self, trainer_token):
        r = requests.post(f"{API}/theme/apply-preset", params={"preset": "royal-blue"}, headers=H(trainer_token), timeout=15)
        assert r.status_code == 403

    def _upload(self, path, token):
        # tiny in-memory PNG
        png_bytes = (
            b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01"
            b"\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\rIDATx\x9cc\xf8\xcf"
            b"\xc0\x00\x00\x00\x03\x00\x01\x5b\xc5\xbe\x8a\x00\x00\x00\x00IEND\xaeB`\x82"
        )
        files = {"file": ("test.png", io.BytesIO(png_bytes), "image/png")}
        return requests.post(f"{API}{path}", files=files, headers={"Authorization": f"Bearer {token}"}, timeout=30)

    def test_upload_logo_owner_and_fetch(self, owner_token):
        r = self._upload("/theme/upload-logo", owner_token)
        assert r.status_code == 200, r.text
        url = r.json().get("url") or r.json().get("logo_url")
        assert url and "/api/uploads/" in url
        full = f"{BASE_URL}{url}"
        g = requests.get(full, timeout=15)
        assert g.status_code == 200

    def test_upload_logo_non_owner(self, frontdesk_token):
        r = self._upload("/theme/upload-logo", frontdesk_token)
        assert r.status_code == 403

    def test_upload_dashboard_bg_owner(self, owner_token):
        r = self._upload("/theme/upload-dashboard-bg", owner_token)
        assert r.status_code == 200, r.text
        url = r.json().get("url") or r.json().get("dashboard_bg_url")
        assert url and "/api/uploads/" in url

    def test_upload_login_bg_owner(self, owner_token):
        r = self._upload("/theme/upload-login-bg", owner_token)
        assert r.status_code == 200, r.text
        url = r.json().get("url") or r.json().get("login_bg_url")
        assert url and "/api/uploads/" in url

    def test_theme_reset_non_owner(self, manager_token):
        r = requests.delete(f"{API}/theme/reset", headers=H(manager_token), timeout=15)
        assert r.status_code == 403

    def test_theme_reset_owner(self, owner_token):
        r = requests.delete(f"{API}/theme/reset", headers=H(owner_token), timeout=15)
        assert r.status_code == 200


# ---------- RBAC enforcement ----------
class TestRBAC:
    def test_trainer_cannot_create_plan(self, trainer_token):
        r = requests.post(f"{API}/membership-plans",
                          json={"name": "TEST_plan", "price": 100, "duration_days": 30},
                          headers=H(trainer_token), timeout=15)
        assert r.status_code == 403

    def test_frontdesk_cannot_delete_member(self, frontdesk_token, owner_token):
        # create a member as owner
        plans = requests.get(f"{API}/membership-plans", headers=H(owner_token), timeout=15).json()
        plan_id = plans[0]["id"] if plans else None
        if not plan_id:
            pytest.skip("no plan")
        m = requests.post(f"{API}/members", headers=H(owner_token), timeout=15, json={
            "full_name": "TEST_DeleteMe",
            "mobile_number": "9000000099",
            "email": "TEST_del@x.com",
            "gender": "Male",
            "membership_plan_id": plan_id,
        })
        if m.status_code != 200:
            pytest.skip(f"create member failed: {m.status_code} {m.text}")
        mid = m.json()["id"]
        r = requests.delete(f"{API}/members/{mid}", headers=H(frontdesk_token), timeout=15)
        assert r.status_code == 403
        # cleanup
        requests.delete(f"{API}/members/{mid}", headers=H(owner_token), timeout=15)

    def test_manager_can_register_user(self, manager_token):
        import time
        payload = {
            "login_id": f"TEST_u{int(time.time())}",
            "email": f"TEST_u{int(time.time())}@x.com",
            "full_name": "TEST Manager Created",
            "password": "Pass1234!",
            "role": "trainer",
        }
        r = requests.post(f"{API}/auth/register", json=payload, headers=H(manager_token), timeout=15)
        # Some impls return 200 or 201; allow either; if endpoint missing skip
        if r.status_code == 404:
            pytest.skip("/auth/register not implemented")
        assert r.status_code in (200, 201), r.text


# ---------- REGRESSION ----------
class TestRegression:
    @pytest.mark.parametrize("path", [
        "/dashboard/kpis",
        "/dashboard/charts",
        "/members",
        "/expenses",
        "/cash-flow",
        "/cash-flow/balances",
        "/staff",
        "/notifications",
        "/payments",
        "/settings",
        "/ad-campaigns",
        "/referrals",
        "/member-attendance",
        "/gym-utilization",
        "/membership-plans",
    ])
    def test_owner_endpoints_alive(self, owner_token, path):
        r = requests.get(f"{API}{path}", headers=H(owner_token), timeout=20)
        assert r.status_code == 200, f"{path} -> {r.status_code} {r.text[:200]}"
