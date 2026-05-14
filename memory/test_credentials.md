# Test Credentials — GymPro Management System

> All seeded accounts share the same password: `admin123`. Each can log in via **login_id** (username) or **email**.

| Role        | login_id   | email                | password  | Permissions |
|-------------|------------|----------------------|-----------|-------------|
| Owner       | owner      | owner@gympro.com     | admin123  | All 22       |
| Manager     | manager    | manager@gympro.com   | admin123  | 13 (members, payments, reports, staff view, attendance, expenses) |
| Trainer     | trainer    | trainer@gympro.com   | admin123  | 5 (dashboard, members.view, progress.view/update, attendance.mark) |
| Front Desk  | frontdesk  | desk@gympro.com      | admin123  | 7 (dashboard, members CRU, payments, attendance) |

## Phase 4 — User Management Notes
- Owner can create/edit/delete users via Settings → User Management
- Generated passwords look like `Trainer@5969` or `GYM@1234`
- Inactive users get `403` with detail: **"Your account is inactive. Contact gym owner."**
- `/api/auth/logout` records logout in `login_logs` collection

## Seed
- POST `/api/seed` (idempotent) or click **"Load Demo Data"** on login page.

## Login API
```bash
# By login_id
curl -X POST $REACT_APP_BACKEND_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"login_id":"owner","password":"admin123"}'

# By email still works
curl -X POST $REACT_APP_BACKEND_URL/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"owner@gympro.com","password":"admin123"}'
```
