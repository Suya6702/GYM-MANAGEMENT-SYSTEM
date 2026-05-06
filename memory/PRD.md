# GymPro Management System — PRD

## Original Problem Statement
Build a comprehensive Gym Management System with 8 modules: Membership Management, Owner Dashboard, Body Progress Tracking, Expense Management, Cash Flow Management, Staff & Salary Management, WhatsApp Notifications (mocked), and Payment Integration (mocked). JWT auth with role-based access.

## Architecture
- **Frontend**: React + Tailwind CSS + shadcn/ui + Recharts
- **Backend**: FastAPI (Python) + MongoDB (motor)
- **Auth**: JWT with bcrypt password hashing, RBAC (Owner, Manager, Trainer, Front Desk)
- **Theme**: Dark mode, Zinc + Electric Orange (#F97316), Barlow Condensed headings

## User Personas
| Role | Access |
|------|--------|
| Owner | Full dashboard, all modules, financial management |
| Manager | Members, staff, reports (no financial management) |
| Trainer | Body progress tracking, notifications only |
| Front Desk | Members, payments, notifications |

## Core Requirements
1. JWT Authentication with role-based access control
2. Owner Dashboard with 8 KPI cards + 4 charts
3. Membership CRUD with plan management and auto expiry tracking
4. Body Progress with measurements, BMI auto-calc, line charts
5. Expense management with categories and donut chart breakdown
6. Cash Flow tracking with account balances (Cash Safe, Bank, UPI)
7. Staff management with attendance, salary computation, advances
8. Notification system (WhatsApp MOCKED) with templates and logs
9. Payment recording (manual) with auto membership renewal

## What's Been Implemented (Feb 2026)
- [x] Complete backend API (25+ endpoints) — all passing
- [x] JWT auth with 4 roles (Owner, Manager, Trainer, Front Desk)
- [x] Seed data endpoint with 15 members, 4 plans, expenses, cash flow, staff, attendance
- [x] Owner Dashboard with KPI grid + Revenue/Expense/Plan charts + Expiring members table
- [x] Members page with search, filter, add dialog, member detail with progress
- [x] Body Progress page with split-panel member select, measurement form, charts
- [x] Expenses page with category breakdown chart, add/delete, filters
- [x] Cash Flow page with 3 account balance cards, bar chart, transaction recording
- [x] Staff page with cards grid, detail page with attendance/salary/advances tabs
- [x] Salary computation with attendance-based calc, advance deductions, disbursement
- [x] Notifications page (WhatsApp MOCKED) with log table and send dialog
- [x] Payments page with record payment dialog and auto membership renewal
- [x] Dark theme UI with Barlow Condensed headings, responsive design
- [x] Sidebar navigation with role-based filtering

### Phase 2 (Feb 2026 - Plug & Play)
- [x] Settings page: Gym Profile, Theme, WhatsApp API config, Razorpay API config
- [x] Dynamic theme system (color picker → CSS vars applied instantly)
- [x] Dynamic gym branding (logo + banner image on dashboard)
- [x] Razorpay integration (payment link generation, webhook auto-renewal)
- [x] WhatsApp Business API (real send when configured, mocked fallback)
- [x] CSV bulk member import with template
- [x] Ad Campaign CPA tracking (platform, budget, spend, leads, conversions)
- [x] Member check-in/check-out with gym utilization tracking
- [x] Revenue forecasting (12-month projection based on renewals)
- [x] Member referral program tracking
- [x] Code quality fixes (empty catches, array keys, hook deps, memos)

## Testing Results
- Backend: 100% (25/25 tests passed)
- Frontend: 95% (minor Playwright-specific overlay issue)
- Overall: 98% pass rate

## Prioritized Backlog
### P0 (Next)
- CSV bulk member import
- WhatsApp Business API integration (real credentials)
- Payment gateway integration (Razorpay/Stripe)

### P1
- PDF report exports (Dashboard, P&L, salary slips)
- Ad campaign tracking sub-module
- Member check-in system (QR/PIN)

### P2
- Before/after photo comparison slider
- Birthday greeting automation
- Year-over-year expense comparison
- Low cash balance alerts configuration
- Leave balance tracking

## Demo Credentials
- Owner: owner@gympro.com / admin123
- Manager: manager@gympro.com / admin123
- Trainer: trainer@gympro.com / admin123
- Front Desk: desk@gympro.com / admin123
