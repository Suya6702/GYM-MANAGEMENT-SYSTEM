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
**RBAC (login_id-based)**
- New `login_id` (username) field on users; backward compatible with email login
- LoginPage UI: "Login ID or Email" field
- Frontend `ROLE_ROUTES` matrix + `ProtectedRoute` redirects unauthorized routes to `/dashboard`
- Sidebar nav filtered per role
- Demo credentials: `owner` / `manager` / `trainer` / `frontdesk` (all pwd `admin123`)
- Fixed RBAC gap: front_desk **cannot** DELETE members (was 200, now 403)

**Dynamic Theme**
- New endpoints:
  - `GET /api/theme` (public)
  - `GET /api/theme/presets` (6 presets)
  - `PUT /api/theme/update` (owner)
  - `POST /api/theme/apply-preset?preset=...` (owner)
  - `POST /api/theme/upload-logo|upload-dashboard-bg|upload-login-bg` (owner, 5 MB max)
  - `DELETE /api/theme/reset` (owner)
- Theme fields: `primary_color`, `accent_color`, `sidebar_color`, `sidebar_text_color`, `background_color`, `text_color`, `font_family`, `dashboard_bg_url`, `login_bg_url`, `overlay_opacity`, `overlay_blur`, `preset`
- Settings → **Appearance** tab: Presets · Colors · Backgrounds & Overlay · Branding · **Live Preview** card
- Uploaded images served from `/api/uploads/*`
- Theme applied via CSS variables (`document.documentElement.style.setProperty(...)`) — no page refresh
- Dashboard background + login background render at runtime with overlay opacity/blur controls

## Testing Results — Iteration 3 (Phase 3)
- Backend: 38/38 pytest pass after RBAC fix (was 37/38)
- Frontend: 100% of Phase 3 flows pass (RBAC nav filter, role URL guard, all Appearance UI elements, preset apply, theme save, image uploads, sidebar logo/branding)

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
