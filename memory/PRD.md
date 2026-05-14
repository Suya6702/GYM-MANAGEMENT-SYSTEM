# GymPro Management System — PRD

## Original Problem Statement
Build a comprehensive Gym Management System with all gym operations in one place: Membership Management, Owner Dashboard, Body Progress Tracking, Expense Management, Cash Flow Management, Staff & Salary Management, WhatsApp Notifications, Payment Integration (Razorpay), Plug-and-play Settings, Ad Campaigns, Referrals, Member Check-in. Phase 3 added Role-Based Access Control and Dynamic Gym Theme Customization.

## Architecture
- **Frontend**: React + Tailwind CSS + shadcn/ui + Recharts
- **Backend**: FastAPI (Python) + MongoDB (motor)
- **Auth**: JWT with bcrypt, RBAC (Owner, Manager, Trainer, Front Desk), login by **login_id** OR email
- **Theme**: Dynamic CSS-var injection driven by `/api/theme` (no page refresh required)
- **Static uploads**: `/api/uploads/*` (FastAPI StaticFiles mount, served via the same `/api` ingress)

## User Personas / RBAC Matrix
| Role | Sidebar Nav | Destructive ops |
|------|-------------|------------------|
| Owner | All 12 modules + Settings | Full |
| Manager | All except Theme writes | Members/Staff/Expenses (CRUD), no theme |
| Trainer | Dashboard, Members(R), Body Progress, Check-In, Notifications | Body Progress only |
| Front Desk | Dashboard, Members(R/U/C), Payments, Check-In, Notifications, Referrals | **Cannot delete members** |

## What's Been Implemented

### Phase 1 (Core MVP)
- 8 modules: Dashboard, Members, Body Progress, Expenses, Cash Flow, Staff, Payments, Notifications
- JWT auth, dark theme UI with Barlow Condensed headings

### Phase 2 (Plug & Play)
- Settings page (Gym Profile, Theme, WhatsApp, Razorpay)
- Razorpay payment links + webhook auto-renewal
- WhatsApp Business Cloud API (real + mock fallback)
- CSV bulk member import
- Ad Campaign CPA tracking
- Member check-in/check-out with utilization
- Revenue forecasting
- Member referral program

### Phase 3 — RBAC + Dynamic Theme Customization (Feb 2026) ✅
- login by login_id (username) OR email
- ROLE_ROUTES + ProtectedRoute role checks, sidebar filtered by role
- Theme APIs: `/api/theme*`, presets, image uploads served via `/api/uploads/*`
- Settings → Appearance tab with Presets/Colors/Backgrounds/Branding/Live Preview
- Fixed RBAC gap: front_desk can no longer DELETE members

### Phase 4 — User Management + Permission-based RBAC (Feb 2026) ✅
**Backend**
- 22-permission catalog, grouped (Dashboard/Members/Payments/Reports/Staff/Attendance/Body Progress/Expenses/Salary/Settings)
- `ROLE_DEFAULT_PERMISSIONS` map: owner=22, manager=13, trainer=5, front_desk=7
- Endpoints (owner-only): `GET/POST /api/users`, `PUT/DELETE /api/users/{id}`, `PATCH /api/users/{id}/status`, `POST /api/users/{id}/reset-password`, `POST /api/users/generate-password`, `GET /api/users/permissions`, `GET /api/users/login-logs`
- `POST /api/auth/logout` (records logout to login_logs)
- Inactive user login → **403 "Your account is inactive. Contact gym owner."** (and logged)
- All login attempts (success + failure) logged with IP + user-agent + reason
- `last_login`, `last_login_ip`, `last_user_agent` tracked on the user document
- Password generator pattern: `<Capitalized prefix><@/#/$><4-digit suffix>` e.g. `Trainer@5969`
- `/api/auth/me` now returns the user's `permissions[]` (backfilled for legacy users on startup)

**Frontend**
- New `UserManagementPanel` (`/app/frontend/src/pages/UserManagementPanel.js`)
- Settings → **User Management** tab (Owner only) with two sub-tabs:
  - **Users**: searchable list (Name, Login ID, Role, Status, Last Login, Actions). Search + Role filter + Status filter. Per-row actions: Edit · Toggle Status · Reset Password · Delete.
  - **Login Activity**: When · Login ID · Status · Reason · IP · Device/Browser
- Add/Edit dialog with: full_name, mobile, email, login_id (disabled in edit), password + confirm, **Generate Password** button, role dropdown (auto-loads role defaults), status, **22-permission grid**
- Credential display banner after create / reset → **Copy Credentials** button (clipboard)
- Reset-password dialog: server-generated secure password
- **Dynamic sidebar from `permissions[]`** via `PATH_PERMISSIONS` map (no longer role-hardcoded)
- App-load refresh of `/auth/me` to keep permissions current

## Testing Results
- Iteration 4 (Phase 4): Backend 32/32 pass, Frontend ~95% (1 nit fixed: trainer no longer sees Referrals)
- Iteration 3 (Phase 3): Backend 38/38, Frontend 100%
- Iteration 1 (Phases 1+2): 98% overall

## Prioritized Backlog
### P1
- Automated membership expiry email/SMS fallback (with templates)
- PDF report exports (Dashboard, P&L, salary slips)
- Revenue forecasting refinement (seasonality)

### P2
- Refactor `seed_data()` (261-line monolith) into seed helpers
- Refactor `BodyProgressPage` & `MemberDetailPage` (extract custom hooks)
- Before/after photo comparison slider
- Birthday greeting automation
- Year-over-year expense comparison
- Leave balance tracking

## Demo Credentials
See `/app/memory/test_credentials.md` (pwd: `admin123`).
- Owner: `owner` or `owner@gympro.com`
- Manager: `manager` or `manager@gympro.com`
- Trainer: `trainer` or `trainer@gympro.com`
- Front Desk: `frontdesk` or `desk@gympro.com`
