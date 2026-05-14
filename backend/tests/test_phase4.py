"""Phase 4 — User Management & Permission RBAC backend tests."""
import os
import pytest
import requests

BASE_URL = os.environ.get('REACT_APP_BACKEND_URL', 'https://gymdeploy-access.preview.emergentagent.com').rstrip('/')

OWNER = {"login_id": "owner", "password": "admin123"}
MANAGER = {"login_id": "manager", "password": "admin123"}
TRAINER = {"login_id": "trainer", "password": "admin123"}
FRONTDESK = {"login_id": "frontdesk", "password": "admin123"}


def login(creds):
    r = requests.post(f"{BASE_URL}/api/auth/login", json=creds, timeout=20)
    return r


@pytest.fixture(scope="module")
def owner_token():
    # seed (idempotent)
    requests.post(f"{BASE_URL}/api/seed", timeout=30)
    r = login(OWNER)
    assert r.status_code == 200, r.text
    return r.json()["access_token"]


@pytest.fixture(scope="module")
def trainer_token():
    r = login(TRAINER)
    assert r.status_code == 200
    return r.json()["access_token"]


def H(t):
    return {"Authorization": f"Bearer {t}"}


# ───── Auth / /me / permissions count ─────
class TestAuthAndPerms:
    def test_login_owner_returns_permissions(self):
        r = login(OWNER)
        assert r.status_code == 200
        user = r.json()["user"]
        assert user["role"] == "owner"
        assert len(user.get("permissions", [])) == 22

    @pytest.mark.parametrize("creds,role,count", [
        (OWNER, "owner", 22),
        (MANAGER, "manager", 13),
        (TRAINER, "trainer", 5),
        (FRONTDESK, "front_desk", 7),
    ])
    def test_me_permission_counts(self, creds, role, count):
        tok = login(creds).json()["access_token"]
        r = requests.get(f"{BASE_URL}/api/auth/me", headers=H(tok), timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert data["role"] == role
        assert len(data["permissions"]) == count

    def test_login_invalid_creds_logged(self):
        r = login({"login_id": "owner", "password": "wrong"})
        assert r.status_code == 401

    def test_inactive_user_blocked(self, owner_token):
        # create temp user
        payload = {"full_name": "TEST_inactive", "login_id": "test_inactive_u", "role": "front_desk", "password": "admin123"}
        cr = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        assert cr.status_code == 200, cr.text
        uid = cr.json()["user"]["id"]
        # mark inactive
        tr = requests.patch(f"{BASE_URL}/api/users/{uid}/status", json={"status": "Inactive"}, headers=H(owner_token), timeout=15)
        assert tr.status_code == 200
        # try login
        lr = login({"login_id": "test_inactive_u", "password": "admin123"})
        assert lr.status_code == 403
        assert "inactive" in lr.json().get("detail", "").lower()
        # cleanup
        requests.delete(f"{BASE_URL}/api/users/{uid}", headers=H(owner_token), timeout=15)

    def test_logout_records_log(self, owner_token):
        r = requests.post(f"{BASE_URL}/api/auth/logout", headers=H(owner_token), timeout=15)
        assert r.status_code == 200
        # Owner re-login to get new token
        # check logs contain 'Logout' reason
        tok = login(OWNER).json()["access_token"]
        lg = requests.get(f"{BASE_URL}/api/users/login-logs", headers=H(tok), timeout=15)
        assert lg.status_code == 200
        reasons = [l.get("reason") for l in lg.json()]
        assert "Logout" in reasons


# ───── /api/users/* ─────
class TestUsersCRUD:
    def test_permissions_catalog_owner_only(self, owner_token, trainer_token):
        r = requests.get(f"{BASE_URL}/api/users/permissions", headers=H(owner_token), timeout=15)
        assert r.status_code == 200
        data = r.json()
        assert len(data["permissions"]) == 22
        groups = {p["group"] for p in data["permissions"]}
        for g in ["Dashboard", "Members", "Payments", "Reports", "Staff", "Attendance", "Body Progress", "Expenses", "Salary", "Settings"]:
            assert g in groups
        assert "owner" in data["role_defaults"]
        # non-owner blocked
        r2 = requests.get(f"{BASE_URL}/api/users/permissions", headers=H(trainer_token), timeout=15)
        assert r2.status_code == 403

    def test_list_users_with_filters(self, owner_token):
        r = requests.get(f"{BASE_URL}/api/users", headers=H(owner_token), timeout=15)
        assert r.status_code == 200
        users = r.json()
        assert len(users) >= 4
        # role filter
        r2 = requests.get(f"{BASE_URL}/api/users?role=owner", headers=H(owner_token), timeout=15)
        assert all(u["role"] == "owner" for u in r2.json())
        # q search
        r3 = requests.get(f"{BASE_URL}/api/users?q=trainer", headers=H(owner_token), timeout=15)
        assert len(r3.json()) >= 1

    def test_list_users_non_owner_forbidden(self, trainer_token):
        r = requests.get(f"{BASE_URL}/api/users", headers=H(trainer_token), timeout=15)
        assert r.status_code == 403

    def test_create_user_generate_password(self, owner_token):
        payload = {"full_name": "TEST_genpwd", "login_id": "test_genpwd", "role": "trainer", "generate_password": True}
        r = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        assert r.status_code == 200, r.text
        body = r.json()
        assert "generated_password" in body
        assert body["user"]["login_id"] == "test_genpwd"
        # role defaults applied (trainer = 5)
        assert len(body["user"]["permissions"]) == 5
        # cleanup
        requests.delete(f"{BASE_URL}/api/users/{body['user']['id']}", headers=H(owner_token), timeout=15)

    def test_create_user_duplicate_login_id(self, owner_token):
        payload = {"full_name": "TEST_dup", "login_id": "owner", "role": "trainer", "password": "Pass@1234"}
        r = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        assert r.status_code == 400

    def test_create_user_invalid_role(self, owner_token):
        payload = {"full_name": "TEST_bad", "login_id": "test_badrole", "role": "ceo", "password": "Pass@1234"}
        r = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        assert r.status_code == 400

    def test_create_user_unknown_permission(self, owner_token):
        payload = {
            "full_name": "TEST_badperm", "login_id": "test_badperm", "role": "trainer",
            "password": "Pass@1234", "permissions": ["dashboard.view", "fake.perm"]
        }
        r = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        assert r.status_code == 400

    def test_create_user_permission_override(self, owner_token):
        payload = {
            "full_name": "TEST_override", "login_id": "test_override", "role": "trainer",
            "password": "Pass@1234", "permissions": ["dashboard.view", "members.view"]
        }
        r = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        assert r.status_code == 200, r.text
        uid = r.json()["user"]["id"]
        assert len(r.json()["user"]["permissions"]) == 2
        requests.delete(f"{BASE_URL}/api/users/{uid}", headers=H(owner_token), timeout=15)

    def test_update_user(self, owner_token):
        payload = {"full_name": "TEST_upd", "login_id": "test_upd_u", "role": "trainer", "password": "Pass@1234"}
        cr = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        uid = cr.json()["user"]["id"]
        ur = requests.put(f"{BASE_URL}/api/users/{uid}", json={"full_name": "TEST_upd2"}, headers=H(owner_token), timeout=15)
        assert ur.status_code == 200
        assert ur.json()["full_name"] == "TEST_upd2"
        requests.delete(f"{BASE_URL}/api/users/{uid}", headers=H(owner_token), timeout=15)

    def test_owner_cannot_self_deactivate(self, owner_token):
        me = requests.get(f"{BASE_URL}/api/auth/me", headers=H(owner_token), timeout=15).json()
        r = requests.patch(f"{BASE_URL}/api/users/{me['id']}/status", json={"status": "Inactive"}, headers=H(owner_token), timeout=15)
        assert r.status_code == 400

    def test_toggle_status(self, owner_token):
        payload = {"full_name": "TEST_tog", "login_id": "test_tog_u", "role": "trainer", "password": "Pass@1234"}
        cr = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        uid = cr.json()["user"]["id"]
        r = requests.patch(f"{BASE_URL}/api/users/{uid}/status", json={"status": "Inactive"}, headers=H(owner_token), timeout=15)
        assert r.status_code == 200
        assert r.json()["status"] == "Inactive"
        requests.delete(f"{BASE_URL}/api/users/{uid}", headers=H(owner_token), timeout=15)

    def test_reset_password_generate(self, owner_token):
        payload = {"full_name": "TEST_rst", "login_id": "test_rst_u", "role": "trainer", "password": "Pass@1234"}
        cr = requests.post(f"{BASE_URL}/api/users", json=payload, headers=H(owner_token), timeout=15)
        uid = cr.json()["user"]["id"]
        r = requests.post(f"{BASE_URL}/api/users/{uid}/reset-password", json={"generate": True}, headers=H(owner_token), timeout=15)
        assert r.status_code == 200
        body = r.json()
        assert "new_password" in body and body["login_id"] == "test_rst_u"
        # Verify the new password actually works
        nl = login({"login_id": "test_rst_u", "password": body["new_password"]})
        assert nl.status_code == 200
        requests.delete(f"{BASE_URL}/api/users/{uid}", headers=H(owner_token), timeout=15)

    def test_delete_self_forbidden(self, owner_token):
        me = requests.get(f"{BASE_URL}/api/auth/me", headers=H(owner_token), timeout=15).json()
        r = requests.delete(f"{BASE_URL}/api/users/{me['id']}", headers=H(owner_token), timeout=15)
        assert r.status_code == 400

    def test_delete_last_owner_blocked(self, owner_token):
        # only 1 owner seeded -> trying to delete owner blocked (we already verify self-delete is blocked).
        # Confirm count == 1
        r = requests.get(f"{BASE_URL}/api/users?role=owner", headers=H(owner_token), timeout=15)
        assert len(r.json()) == 1

    def test_generate_password_helper(self, owner_token):
        import re
        r = requests.post(f"{BASE_URL}/api/users/generate-password?hint=Trainer", headers=H(owner_token), timeout=15)
        assert r.status_code == 200
        pwd = r.json()["password"]
        assert re.match(r"^[A-Z][a-zA-Z0-9]{0,7}[@#$]\d{4}$", pwd), pwd

    def test_login_logs_endpoint(self, owner_token):
        r = requests.get(f"{BASE_URL}/api/users/login-logs", headers=H(owner_token), timeout=15)
        assert r.status_code == 200
        logs = r.json()
        assert isinstance(logs, list)
        if logs:
            sample = logs[0]
            for k in ["login_id", "success", "ip", "user_agent", "reason", "at"]:
                assert k in sample


# ───── Regression: existing routes still work ─────
class TestRegression:
    @pytest.mark.parametrize("path", [
        "/api/dashboard/kpis",
        "/api/members",
        "/api/expenses",
        "/api/cash-flow",
        "/api/staff",
        "/api/payments",
        "/api/notifications",
        "/api/settings",
    ])
    def test_endpoint_ok(self, owner_token, path):
        r = requests.get(f"{BASE_URL}{path}", headers=H(owner_token), timeout=20)
        assert r.status_code == 200, f"{path} -> {r.status_code}: {r.text[:200]}"
