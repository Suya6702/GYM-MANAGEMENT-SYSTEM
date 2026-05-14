# Test Credentials — GymPro Management System

> All accounts share the same password: `admin123`. Each can be used to log in via either **login_id** (username) or **email**.

| Role        | login_id   | email                | password  | Access                                    |
|-------------|------------|----------------------|-----------|-------------------------------------------|
| Owner       | owner      | owner@gympro.com     | admin123  | Full access to all modules + Theme/Settings |
| Manager     | manager    | manager@gympro.com   | admin123  | Members, Staff, Body Progress, Reports, Settings (read) |
| Trainer     | trainer    | trainer@gympro.com   | admin123  | Body Progress, Notifications, Check-In, Members (read) |
| Front Desk  | frontdesk  | desk@gympro.com      | admin123  | Members, Payments, Check-In, Notifications, Referrals |

## Seed
- Trigger via POST `/api/seed` or click **"Load Demo Data"** on the login page.
- Idempotent — won't reseed if users already exist.

## Login API
```bash
curl -X POST $REACT_APP_BACKEND_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login_id":"owner","password":"admin123"}'
# Legacy email also still works:
# -d '{"email":"owner@gympro.com","password":"admin123"}'
```
