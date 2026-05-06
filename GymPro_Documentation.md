# GymPro Management System — Complete Software Documentation

## 1. PROJECT OVERVIEW

**Product Name:** GymPro Management System  
**Version:** 2.0  
**Type:** Full-Stack SaaS Web Application  
**Purpose:** Complete gym operations management — memberships, finances, staff, member progress, marketing, and automated notifications.

---

## 2. TECHNOLOGY STACK

| Component | Technology | Version | Purpose |
|-----------|-----------|---------|---------|
| Frontend Framework | React | 18.x | Single-page application UI |
| CSS Framework | Tailwind CSS | 3.x | Utility-first styling |
| UI Components | shadcn/ui | Latest | Pre-built accessible components |
| Charts | Recharts | 2.x | Data visualization (line, bar, pie) |
| Backend Framework | FastAPI (Python) | 0.100+ | REST API server |
| Database | MongoDB | 6.x | NoSQL document database |
| Authentication | JWT + bcrypt | - | Secure token-based auth |
| Payment Gateway | Razorpay | 2.x SDK | Online payment links |
| Notifications | Meta WhatsApp Business API | v21.0 | Automated member messaging |
| HTTP Client | Axios | 1.x | Frontend API calls |
| Routing | React Router | 6.x | Client-side routing |

---

## 3. SYSTEM ARCHITECTURE

```
┌──────────────────────────────────────────────────────────────────┐
│                         FRONTEND (React)                          │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │  Login   │ │Dashboard │ │ Members  │ │ Settings (Theme, │   │
│  │  Page    │ │  + KPIs  │ │   CRUD   │ │ API Keys Config) │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │Expenses  │ │Cash Flow │ │  Staff   │ │  Ad Campaigns    │   │
│  │   Mgmt   │ │   Mgmt   │ │+ Salary  │ │  CPA Tracking    │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
│  ┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────┐   │
│  │  Body    │ │Payments  │ │Check-In/ │ │   Referral       │   │
│  │Progress  │ │Recording │ │Check-Out │ │   Program        │   │
│  └──────────┘ └──────────┘ └──────────┘ └──────────────────┘   │
└───────────────────────────────┬──────────────────────────────────┘
                                │ HTTPS / REST API
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│                      BACKEND (FastAPI / Python)                    │
│  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────────┐│
│  │  Auth   │ │Dashboard │ │ Members  │ │   Settings (Plug     ││
│  │  JWT    │ │   KPIs   │ │   CRUD   │ │   & Play Config)     ││
│  └─────────┘ └──────────┘ └──────────┘ └──────────────────────┘│
│  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────────┐│
│  │Expenses │ │Cash Flow │ │  Staff   │ │ Razorpay Integration ││
│  │  CRUD   │ │  Ledger  │ │+ Salary  │ │ (Dynamic API Keys)   ││
│  └─────────┘ └──────────┘ └──────────┘ └──────────────────────┘│
│  ┌─────────┐ ┌──────────┐ ┌──────────┐ ┌──────────────────────┐│
│  │Progress │ │Payments  │ │CSV Import│ │  WhatsApp Meta API   ││
│  │Tracking │ │+ Webhook │ │  Bulk    │ │  (Dynamic Creds)     ││
│  └─────────┘ └──────────┘ └──────────┘ └──────────────────────┘│
└───────────────────────────────┬──────────────────────────────────┘
                                │
                                ▼
┌──────────────────────────────────────────────────────────────────┐
│                        DATABASE (MongoDB)                          │
│  Collections:                                                     │
│  • users            • members           • membership_plans        │
│  • body_progress    • expenses          • cash_flow               │
│  • staff            • attendance         • salary_records          │
│  • advances         • payments          • payment_links           │
│  • notification_logs • settings          • ad_campaigns           │
│  • referrals        • member_attendance                           │
└──────────────────────────────────────────────────────────────────┘
                                │
              ┌─────────────────┼─────────────────┐
              ▼                 ▼                  ▼
     ┌─────────────┐  ┌──────────────┐  ┌──────────────┐
     │  Razorpay   │  │   WhatsApp   │  │   Revenue    │
     │  Payment    │  │   Business   │  │   Forecast   │
     │  Gateway    │  │   Cloud API  │  │   Engine     │
     └─────────────┘  └──────────────┘  └──────────────┘
```

---

## 4. MODULES & FEATURES

### Module 1: Authentication & RBAC
- JWT-based login/logout
- 4 roles: Owner, Manager, Trainer, Front Desk
- Role-based sidebar navigation
- Secure password hashing (bcrypt)

### Module 2: Owner Dashboard
- 8 KPI cards (Total Members, Active, Revenue, Expenses, etc.)
- Revenue trend line chart (6 months)
- Expense breakdown donut chart
- Plan distribution bar chart
- Expiring members alert table
- Revenue forecasting (12-month projection)
- Dynamic gym branding (logo + banner image)

### Module 3: Membership Management
- Full CRUD for members
- Membership plans (Monthly, Quarterly, Half-Yearly, Annual)
- Auto expiry calculation
- Status tracking (Active, Expired, Pending)
- CSV bulk import with template
- Search and filter functionality

### Module 4: Body Progress Tracking
- 11 body measurements per entry
- Auto BMI calculation
- Weight/BMI/Body Fat trend charts
- Per-member progress history
- Split-panel UI (select member + view data)

### Module 5: Expense Management
- Category-based tracking (6 categories)
- Date filtering
- Category breakdown pie chart
- Auto cash-flow entry creation
- Add/Edit/Delete expenses
- Vendor tracking

### Module 6: Cash Flow Management
- 3 account types (Cash Safe, Bank Account, UPI/Digital)
- Real-time balance calculation
- Money In / Money Out tracking
- 7-day bar chart visualization
- Transfer types (Owner Withdrawal, Staff Salary, Vendor Payment, etc.)
- Automatic entries from payments/expenses

### Module 7: Staff & Salary Management
- Staff profiles with roles
- Daily attendance marking (Present/Absent/Half-day/Leave)
- Salary computation based on attendance
- Advance tracking with auto-deduction
- Salary disbursement with approval flow
- Cash flow integration for salary payments

### Module 8: Payment System
- Manual payment recording
- Auto membership renewal on payment
- Razorpay payment link generation (plug & play)
- Webhook handling for online payments
- Payment method tracking (Cash, UPI, Card, Bank Transfer)
- Payment history per member

### Module 9: WhatsApp Notifications
- Meta WhatsApp Business Cloud API integration
- Template-based messaging
- Membership expiry reminders
- Payment receipts
- Custom messages
- Delivery status logging
- Mocked mode when credentials not configured

### Module 10: Ad Campaign CPA Tracking
- Campaign CRUD (Google, Facebook, Instagram, YouTube, etc.)
- Budget vs Spend tracking
- Leads generated tracking
- Conversion tracking
- Auto CPA (Cost Per Acquisition) calculation
- Auto CPL (Cost Per Lead) calculation
- Conversion rate percentage
- Performance bar chart

### Module 11: Member Check-In/Out
- Quick check-in/out interface
- Real-time gym occupancy
- Hourly distribution chart
- Utilization percentage
- Date-based attendance log

### Module 12: Referral Program
- Track member referrals
- Referrer identification
- Conversion status tracking
- Conversion rate metrics
- Summary KPIs

### Module 13: Settings (Plug & Play)
- **Gym Profile**: Name, Logo, Banner Image, Address, Phone, Email
- **Theme**: Primary Color, Accent Color, Sidebar Color (live preview)
- **WhatsApp Config**: Phone Number ID, Access Token, Business Account ID
- **Razorpay Config**: Key ID, Key Secret
- All changes applied instantly — no developer needed

---

## 5. DATABASE SCHEMA

### users
```json
{
  "id": "uuid",
  "email": "string",
  "password_hash": "bcrypt",
  "full_name": "string",
  "role": "owner|manager|trainer|front_desk",
  "created_at": "ISO datetime"
}
```

### members
```json
{
  "id": "uuid",
  "full_name": "string",
  "mobile_number": "string",
  "email": "string|null",
  "gender": "Male|Female|Other",
  "date_of_birth": "YYYY-MM-DD|null",
  "membership_plan_id": "uuid|null",
  "plan_name": "string|null",
  "membership_start_date": "YYYY-MM-DD",
  "membership_end_date": "YYYY-MM-DD|null",
  "membership_status": "Active|Expired|Pending|Suspended",
  "assigned_trainer_id": "uuid|null",
  "emergency_contact": "string|null",
  "join_date": "YYYY-MM-DD",
  "is_deleted": "boolean"
}
```

### membership_plans
```json
{
  "id": "uuid",
  "name": "string",
  "duration_days": "integer",
  "price": "float",
  "features": "string|null",
  "is_active": "boolean"
}
```

### body_progress
```json
{
  "id": "uuid",
  "member_id": "uuid",
  "date": "YYYY-MM-DD",
  "weight": "float", "height": "float", "bmi": "float",
  "body_fat_percentage": "float",
  "chest": "float", "waist": "float", "hips": "float",
  "left_bicep": "float", "right_bicep": "float",
  "left_thigh": "float", "right_thigh": "float",
  "shoulders": "float",
  "notes": "string|null"
}
```

### expenses
```json
{
  "id": "uuid",
  "date": "YYYY-MM-DD",
  "category": "string",
  "description": "string",
  "amount": "float",
  "payment_method": "Cash|Bank Transfer|UPI|Card",
  "vendor_name": "string|null"
}
```

### cash_flow
```json
{
  "id": "uuid",
  "type": "string",
  "direction": "IN|OUT",
  "amount": "float",
  "account": "Cash Safe|Bank Account|UPI/Digital",
  "description": "string|null",
  "reference_id": "uuid|null",
  "date": "YYYY-MM-DD"
}
```

### staff
```json
{
  "id": "uuid",
  "full_name": "string",
  "mobile_number": "string",
  "role": "Trainer|Manager|Front Desk|Cleaner|Other",
  "employment_type": "Full-time|Part-time|Contract",
  "base_salary": "float",
  "salary_day": "integer",
  "status": "Active|Deleted"
}
```

### settings
```json
{
  "id": "gym_settings",
  "gym_name": "string",
  "logo_url": "string",
  "banner_image_url": "string",
  "theme": { "primary_color": "#hex", "accent_color": "#hex", "sidebar_color": "#hex" },
  "whatsapp": { "phone_number_id": "", "access_token": "", "configured": "boolean" },
  "razorpay": { "key_id": "", "key_secret": "", "configured": "boolean" }
}
```

---

## 6. API ENDPOINTS (40+ REST Endpoints)

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/login | Login with email/password |
| POST | /api/auth/register | Register new user (owner only) |
| GET | /api/auth/me | Get current user |

### Dashboard
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/dashboard/kpis | All KPI metrics |
| GET | /api/dashboard/charts | Chart data (revenue, expenses, plans) |
| GET | /api/dashboard/forecast | 12-month revenue forecast |

### Members
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/members | List with search/filter/pagination |
| POST | /api/members | Create member |
| GET | /api/members/{id} | Get member detail |
| PUT | /api/members/{id} | Update member |
| DELETE | /api/members/{id} | Soft delete |
| POST | /api/members/import-csv | Bulk CSV import |
| GET | /api/members/csv-template | Get CSV template |
| POST | /api/members/{id}/check-in | Check in |
| POST | /api/members/{id}/check-out | Check out |
| GET | /api/members/{id}/progress | Get body progress |
| POST | /api/members/{id}/progress | Add progress entry |

### Plans
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/membership-plans | List plans |
| POST | /api/membership-plans | Create plan |
| PUT | /api/membership-plans/{id} | Update plan |
| DELETE | /api/membership-plans/{id} | Delete plan |

### Expenses
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/expenses | List with filters |
| POST | /api/expenses | Create (auto cash-flow entry) |
| PUT | /api/expenses/{id} | Update |
| DELETE | /api/expenses/{id} | Delete |

### Cash Flow
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/cash-flow | List transactions |
| POST | /api/cash-flow | Record transaction |
| GET | /api/cash-flow/balances | Account balances |

### Staff
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/staff | List staff |
| POST | /api/staff | Create |
| GET | /api/staff/{id} | Get detail |
| PUT | /api/staff/{id} | Update |
| DELETE | /api/staff/{id} | Soft delete |
| GET | /api/staff/{id}/attendance | Get attendance |
| POST | /api/staff/{id}/attendance | Mark attendance |
| GET | /api/staff/{id}/salary/compute | Compute salary |
| POST | /api/staff/{id}/salary/disburse | Disburse salary |
| GET | /api/staff/{id}/advances | List advances |
| POST | /api/staff/{id}/advances | Record advance |

### Payments
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/payments | List payments |
| POST | /api/payments | Record manual payment |
| POST | /api/razorpay/create-link | Generate Razorpay link |
| POST | /api/razorpay/webhook | Handle payment webhook |

### Notifications
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/notifications | List logs |
| POST | /api/notifications/send | Send (real or mocked) |

### Ad Campaigns
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/ad-campaigns | List campaigns |
| POST | /api/ad-campaigns | Create |
| PUT | /api/ad-campaigns/{id} | Update |
| DELETE | /api/ad-campaigns/{id} | Delete |

### Referrals
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/referrals | List referrals |
| POST | /api/referrals | Create referral |
| PUT | /api/referrals/{id}/convert | Mark as converted |

### Settings
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/settings | Get all settings |
| GET | /api/settings/public | Get public theme/branding |
| PUT | /api/settings/profile | Update gym profile |
| PUT | /api/settings/theme | Update colors |
| PUT | /api/settings/whatsapp | Update WhatsApp keys |
| PUT | /api/settings/razorpay | Update Razorpay keys |

### Utilization
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/member-attendance | Today's member attendance |
| GET | /api/gym-utilization | Gym capacity/utilization |

---

## 7. WIREFRAME / PAGE LAYOUT

### Login Page
```
┌─────────────────────────────────────────────────────┐
│  [Gym Image]    │    SIGN IN                        │
│  Left panel     │    ─────────                      │
│  with gym       │    Email: [_______________]       │
│  photo +        │    Password: [___________]        │
│  branding       │                                   │
│                 │    [    SIGN IN    ]               │
│  "GymPro"       │                                   │
│  tagline        │    [Load Demo Data]               │
│                 │    owner@gympro.com / admin123     │
└─────────────────────────────────────────────────────┘
```

### Dashboard (Owner View)
```
┌──────────────────────────────────────────────────────┐
│ SIDEBAR │  DASHBOARD                                  │
│ ─────── │  ┌────┐ ┌────┐ ┌────┐ ┌────┐              │
│ Dashboard│  │ 15 │ │ 11 │ │Rs. │ │ 4  │ ...4 more   │
│ Members  │  │Memb│ │Act │ │Rev │ │Exp │              │
│ Check-In │  └────┘ └────┘ └────┘ └────┘              │
│ Expenses │  ┌──────────────────┐ ┌─────────┐         │
│ Cash Flow│  │ Revenue Trend    │ │Expense  │         │
│ Staff    │  │ ▁▂▃▅▆▇ Line    │ │Pie Chart│         │
│ Progress │  └──────────────────┘ └─────────┘         │
│ Payments │  ┌──────────┐ ┌──────────────────┐        │
│ Campaigns│  │Plan Dist │ │ Expiring Members │        │
│ Referrals│  │Bar Chart │ │ Table            │        │
│ Notifs   │  └──────────┘ └──────────────────┘        │
│ Settings │                                            │
└──────────────────────────────────────────────────────┘
```

### Members Page
```
┌──────────────────────────────────────────────────────┐
│  MEMBERS                    [+ Add Member]            │
│  15 total members                                     │
│  ┌─────────────────────┐ ┌────────────┐              │
│  │ Search by name/phone │ │Status ▾   │              │
│  └─────────────────────┘ └────────────┘              │
│  ┌──────────────────────────────────────────────────┐│
│  │ Name     │ Contact  │ Plan    │ Expiry │ Status ││
│  │──────────│──────────│─────────│────────│────────││
│  │ Amit V.  │ 98765... │Monthly  │ 3d left│ Active ││
│  │ Sneha G. │ 98765... │Annual   │ 2d ovr │Expired ││
│  │ ...      │          │         │        │        ││
│  └──────────────────────────────────────────────────┘│
└──────────────────────────────────────────────────────┘
```

### Settings Page
```
┌──────────────────────────────────────────────────────┐
│  SETTINGS                                             │
│  [Profile] [Theme] [WhatsApp] [Razorpay]             │
│  ─────────────────────────────────────────           │
│  Gym Name: [GymPro Fitness        ]                  │
│  Logo URL: [https://...           ] [preview]        │
│  Banner:   [https://...           ] [preview]        │
│  Address:  [_______________]                         │
│  Phone:    [_______________]                         │
│                                                      │
│  [SAVE PROFILE]                                      │
└──────────────────────────────────────────────────────┘
```

### Check-In Page
```
┌──────────────────────────────────────────────────────┐
│  MEMBER CHECK-IN / CHECK-OUT                          │
│  ┌────┐ ┌────┐ ┌────┐ ┌────┐                        │
│  │ 12 │ │ 35 │ │ 48 │ │72% │                        │
│  │ In │ │Visit│ │Actv│ │Util│                        │
│  └────┘ └────┘ └────┘ └────┘                        │
│  ┌───────────────────┐ ┌────────────────────────┐    │
│  │Quick Check-In     │ │ Attendance Log          │    │
│  │Search: [_______]  │ │ Name    │ In  │Out│St │    │
│  │ Amit V.   [IN]   │ │ Amit    │8:30│  - │In │    │
│  │ Sneha G.  [OUT]  │ │ Sneha   │7:15│9:20│Out│    │
│  │ Rohit M.  [IN]   │ │         │    │    │   │    │
│  └───────────────────┘ └────────────────────────┘    │
└──────────────────────────────────────────────────────┘
```

---

## 8. USER ROLES & PERMISSIONS

| Feature | Owner | Manager | Trainer | Front Desk |
|---------|-------|---------|---------|------------|
| Dashboard (Full) | Yes | Yes | No | No |
| Members CRUD | Yes | Yes | No | Yes |
| Body Progress | Yes | Yes | Yes | No |
| Expenses | Yes | Yes | No | No |
| Cash Flow | Yes | Yes | No | No |
| Staff Management | Yes | Yes | No | No |
| Salary Disbursement | Yes | No | No | No |
| Payments | Yes | Yes | No | Yes |
| Settings | Yes | No | No | No |
| Notifications | Yes | Yes | Yes | Yes |
| Ad Campaigns | Yes | Yes | No | No |
| Referrals | Yes | Yes | Yes | Yes |
| Check-In/Out | Yes | Yes | Yes | Yes |

---

## 9. KEY FLOWS

### Auto Membership Renewal via Razorpay:
1. Owner generates payment link for expiring member
2. Member receives WhatsApp notification with link
3. Member pays online via Razorpay
4. Razorpay sends webhook to `/api/razorpay/webhook`
5. System auto-updates membership dates
6. Payment recorded in system
7. Cash flow entry created
8. Member status set to "Active"

### Salary Computation Flow:
1. Staff attendance marked daily (Present/Absent/Half-day)
2. Owner opens staff detail > Salary tab
3. Clicks "Compute for Month"
4. System calculates: (Base / Working Days) * Effective Days
5. Deducts any pending advances
6. Shows net payable
7. Owner clicks "Approve & Disburse"
8. Salary record created, advances marked as deducted
9. Cash flow OUT entry auto-created

---

## 10. DEPLOYMENT REQUIREMENTS

### Minimum Server Requirements:
- 1 CPU core, 1GB RAM, 10GB storage
- Python 3.11+
- Node.js 18+
- MongoDB 6.0+
- HTTPS enabled

### Environment Variables:
```
# Backend
MONGO_URL=mongodb://...
DB_NAME=gympro
JWT_SECRET=your-secret-key
CORS_ORIGINS=https://yourdomain.com

# Frontend
REACT_APP_BACKEND_URL=https://api.yourdomain.com
```

### All API keys (Razorpay, WhatsApp) are configured via Settings UI — no .env changes needed!

---

## 11. DEMO CREDENTIALS

| Role | Email | Password |
|------|-------|----------|
| Owner | owner@gympro.com | admin123 |
| Manager | manager@gympro.com | admin123 |
| Trainer | trainer@gympro.com | admin123 |
| Front Desk | desk@gympro.com | admin123 |

---

## 12. FUTURE ROADMAP

- [ ] SMS fallback notifications (Twilio)
- [ ] Email notifications (SendGrid)
- [ ] Equipment inventory management
- [ ] Diet plan module
- [ ] Mobile app (React Native)
- [ ] Multi-branch support
- [ ] Automated backup to cloud
- [ ] Year-over-year analytics
- [ ] Member birthday auto-greetings
- [ ] Batch WhatsApp messaging
- [ ] Custom report builder

---

*Generated: February 2026*  
*Software Version: GymPro 2.0*
