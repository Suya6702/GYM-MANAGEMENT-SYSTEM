from fastapi import FastAPI, APIRouter, HTTPException, Depends, Query, UploadFile, File, Request
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
import uuid
import csv
import io
import json
import requests as http_requests
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone, timedelta
from auth import hash_password, verify_password, create_token, get_current_user

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

api = APIRouter(prefix="/api")

# ──────────────────────────────────────────
# Pydantic Models
# ──────────────────────────────────────────

class LoginRequest(BaseModel):
    login_id: Optional[str] = None  # username OR email
    email: Optional[str] = None  # backward compatibility
    password: str

class RegisterRequest(BaseModel):
    email: str
    password: str
    full_name: str
    role: str = "front_desk"
    login_id: Optional[str] = None

class MemberCreate(BaseModel):
    full_name: str
    mobile_number: str
    email: Optional[str] = None
    gender: str = "Male"
    date_of_birth: Optional[str] = None
    membership_plan_id: Optional[str] = None
    membership_start_date: Optional[str] = None
    assigned_trainer_id: Optional[str] = None
    emergency_contact: Optional[str] = None

class PlanCreate(BaseModel):
    name: str
    duration_days: int
    price: float
    features: Optional[str] = None
    is_active: bool = True

class ProgressCreate(BaseModel):
    weight: Optional[float] = None
    height: Optional[float] = None
    body_fat_percentage: Optional[float] = None
    chest: Optional[float] = None
    waist: Optional[float] = None
    hips: Optional[float] = None
    left_bicep: Optional[float] = None
    right_bicep: Optional[float] = None
    left_thigh: Optional[float] = None
    right_thigh: Optional[float] = None
    shoulders: Optional[float] = None
    notes: Optional[str] = None

class ExpenseCreate(BaseModel):
    date: str
    category: str
    sub_category: Optional[str] = None
    description: str
    amount: float
    payment_method: str = "Cash"
    vendor_name: Optional[str] = None
    notes: Optional[str] = None

class CashFlowCreate(BaseModel):
    type: str
    direction: str
    amount: float
    account: str = "Cash Safe"
    description: Optional[str] = None
    reference_id: Optional[str] = None

class StaffCreate(BaseModel):
    full_name: str
    mobile_number: str
    email: Optional[str] = None
    role: str = "Trainer"
    date_of_joining: Optional[str] = None
    employment_type: str = "Full-time"
    base_salary: float = 0
    salary_day: int = 1
    bank_account_number: Optional[str] = None
    bank_ifsc: Optional[str] = None
    emergency_contact: Optional[str] = None

class AttendanceCreate(BaseModel):
    date: str
    status: str = "Present"

class AdvanceCreate(BaseModel):
    amount: float
    reason: Optional[str] = None

class NotificationSend(BaseModel):
    recipient_id: str
    recipient_type: str = "member"
    template: str
    message: Optional[str] = None

class PaymentCreate(BaseModel):
    member_id: str
    amount: float
    method: str = "Cash"
    plan_id: Optional[str] = None
    notes: Optional[str] = None

class SettingsUpdate(BaseModel):
    gym_name: Optional[str] = None
    logo_url: Optional[str] = None
    banner_image_url: Optional[str] = None
    address: Optional[str] = None
    phone: Optional[str] = None
    email: Optional[str] = None
    currency: Optional[str] = None

class ThemeUpdate(BaseModel):
    primary_color: Optional[str] = None
    accent_color: Optional[str] = None
    sidebar_color: Optional[str] = None
    sidebar_text_color: Optional[str] = None
    background_color: Optional[str] = None
    text_color: Optional[str] = None
    font_family: Optional[str] = None
    dashboard_bg_url: Optional[str] = None
    login_bg_url: Optional[str] = None
    overlay_opacity: Optional[float] = None  # 0..1
    overlay_blur: Optional[int] = None  # px
    preset: Optional[str] = None

class WhatsAppConfig(BaseModel):
    phone_number_id: Optional[str] = None
    access_token: Optional[str] = None
    business_account_id: Optional[str] = None

class RazorpayConfig(BaseModel):
    key_id: Optional[str] = None
    key_secret: Optional[str] = None

class UserManageCreate(BaseModel):
    full_name: str
    mobile: Optional[str] = None
    email: Optional[str] = None
    login_id: str
    password: Optional[str] = None  # optional — server generates if omitted/auto
    generate_password: bool = False
    role: str = "front_desk"
    permissions: Optional[List[str]] = None  # if None, uses role defaults
    status: str = "Active"

class UserManageUpdate(BaseModel):
    full_name: Optional[str] = None
    mobile: Optional[str] = None
    email: Optional[str] = None
    role: Optional[str] = None
    permissions: Optional[List[str]] = None
    status: Optional[str] = None

class UserStatusUpdate(BaseModel):
    status: str  # "Active" | "Inactive"

class UserPasswordReset(BaseModel):
    new_password: Optional[str] = None
    generate: bool = False

class AdCampaignCreate(BaseModel):
    name: str
    platform: str
    start_date: str
    end_date: Optional[str] = None
    budget: float
    spend: float = 0
    leads_generated: int = 0
    conversions: int = 0
    notes: Optional[str] = None

class ReferralCreate(BaseModel):
    referrer_member_id: str
    referred_name: str
    referred_phone: str

# ──────────────────────────────────────────
# Helpers
# ──────────────────────────────────────────

def gen_id():
    return str(uuid.uuid4())

def now_iso():
    return datetime.now(timezone.utc).isoformat()

def clean_doc(doc):
    if doc and '_id' in doc:
        del doc['_id']
    return doc

def clean_docs(docs):
    return [clean_doc(d) for d in docs]

# ──────────────────────────────────────────
# PERMISSIONS CATALOG (Phase 4 — RBAC + permissions)
# ──────────────────────────────────────────

PERMISSIONS = [
    # group, key, label
    {"group": "Dashboard",     "key": "dashboard.view",   "label": "View Dashboard"},
    {"group": "Members",       "key": "members.view",     "label": "View Members"},
    {"group": "Members",       "key": "members.add",      "label": "Add Members"},
    {"group": "Members",       "key": "members.edit",     "label": "Edit Members"},
    {"group": "Members",       "key": "members.delete",   "label": "Delete Members"},
    {"group": "Payments",      "key": "payments.view",    "label": "View Payments"},
    {"group": "Payments",      "key": "payments.collect", "label": "Collect Payments"},
    {"group": "Payments",      "key": "payments.refund",  "label": "Refund Payments"},
    {"group": "Reports",       "key": "reports.view",     "label": "View Reports"},
    {"group": "Reports",       "key": "reports.export",   "label": "Export Reports"},
    {"group": "Staff",         "key": "staff.view",       "label": "View Staff"},
    {"group": "Staff",         "key": "staff.manage",     "label": "Manage Staff"},
    {"group": "Attendance",    "key": "attendance.mark",  "label": "Mark Attendance"},
    {"group": "Body Progress", "key": "progress.view",    "label": "View Progress"},
    {"group": "Body Progress", "key": "progress.update",  "label": "Update Progress"},
    {"group": "Expenses",      "key": "expenses.view",    "label": "View Expenses"},
    {"group": "Expenses",      "key": "expenses.add",     "label": "Add Expenses"},
    {"group": "Expenses",      "key": "expenses.edit",    "label": "Edit Expenses"},
    {"group": "Salary",        "key": "salary.view",      "label": "View Salary"},
    {"group": "Salary",        "key": "salary.manage",    "label": "Manage Salary"},
    {"group": "Settings",      "key": "settings.theme",   "label": "Theme Settings"},
    {"group": "Settings",      "key": "settings.users",   "label": "User Management"},
]
ALL_PERMISSION_KEYS = [p["key"] for p in PERMISSIONS]

ROLE_DEFAULT_PERMISSIONS = {
    "owner": ALL_PERMISSION_KEYS[:],
    "manager": [
        "dashboard.view",
        "members.view", "members.add", "members.edit",
        "payments.view", "payments.collect",
        "reports.view", "reports.export",
        "staff.view",
        "attendance.mark",
        "expenses.view", "expenses.add", "expenses.edit",
    ],
    "trainer": [
        "dashboard.view",
        "members.view",
        "progress.view", "progress.update",
        "attendance.mark",
    ],
    "front_desk": [
        "dashboard.view",
        "members.view", "members.add", "members.edit",
        "payments.view", "payments.collect",
        "attendance.mark",
    ],
}

def default_permissions_for(role: str) -> List[str]:
    return list(ROLE_DEFAULT_PERMISSIONS.get(role, []))

def _gen_password(prefix_hint: Optional[str] = None) -> str:
    """Memorable secure password: GYM@Name2026 or Trainer#1234"""
    import secrets
    base = (prefix_hint or "GYM").strip().split()[0][:8].capitalize() or "GYM"
    # 4-digit suffix
    n = secrets.randbelow(9000) + 1000
    sep = secrets.choice(["@", "#", "$"])
    return f"{base}{sep}{n}"

def _client_meta(request: Optional[Request]) -> Dict[str, str]:
    if not request:
        return {"ip": "", "user_agent": ""}
    ip = request.headers.get("x-forwarded-for", request.client.host if request.client else "")
    if ip and "," in ip:
        ip = ip.split(",")[0].strip()
    return {"ip": ip, "user_agent": request.headers.get("user-agent", "")[:300]}

async def require_owner(current_user: dict = Depends(get_current_user)):
    if current_user.get('role') != 'owner':
        raise HTTPException(status_code=403, detail="Owner access only")
    return current_user

# ──────────────────────────────────────────
# AUTH ROUTES
# ──────────────────────────────────────────

@api.post("/auth/login")
async def login(req: LoginRequest, request: Request):
    identifier = (req.login_id or req.email or "").strip()
    meta = _client_meta(request)
    if not identifier:
        raise HTTPException(status_code=400, detail="login_id or email required")
    user = await db.users.find_one({
        "$or": [
            {"login_id": identifier.lower()},
            {"email": identifier.lower()},
            {"email": identifier},
        ]
    }, {"_id": 0})

    if not user or not verify_password(req.password, user['password_hash']):
        await db.login_logs.insert_one({
            "id": gen_id(),
            "login_id": identifier,
            "user_id": user['id'] if user else None,
            "success": False,
            "reason": "Invalid credentials",
            "ip": meta["ip"],
            "user_agent": meta["user_agent"],
            "at": now_iso(),
        })
        raise HTTPException(status_code=401, detail="Invalid credentials")

    if (user.get('status') or 'Active') != 'Active':
        await db.login_logs.insert_one({
            "id": gen_id(),
            "login_id": identifier,
            "user_id": user['id'],
            "success": False,
            "reason": "Account inactive",
            "ip": meta["ip"],
            "user_agent": meta["user_agent"],
            "at": now_iso(),
        })
        raise HTTPException(status_code=403, detail="Your account is inactive. Contact gym owner.")

    # ensure permissions field exists
    perms = user.get('permissions') or default_permissions_for(user.get('role', 'front_desk'))

    token = create_token(user['id'], user['role'], user['email'])

    # update last_login + log success
    await db.users.update_one(
        {"id": user['id']},
        {"$set": {"last_login": now_iso(), "last_login_ip": meta["ip"], "last_user_agent": meta["user_agent"]}}
    )
    await db.login_logs.insert_one({
        "id": gen_id(),
        "login_id": user.get('login_id') or user.get('email'),
        "user_id": user['id'],
        "success": True,
        "reason": "OK",
        "ip": meta["ip"],
        "user_agent": meta["user_agent"],
        "at": now_iso(),
    })

    user.pop('password_hash', None)
    user['permissions'] = perms
    return {"access_token": token, "token_type": "bearer", "user": user}

@api.post("/auth/logout")
async def logout(request: Request, current_user: dict = Depends(get_current_user)):
    meta = _client_meta(request)
    await db.login_logs.insert_one({
        "id": gen_id(),
        "user_id": current_user.get('user_id'),
        "login_id": current_user.get('email'),
        "success": True,
        "reason": "Logout",
        "ip": meta["ip"],
        "user_agent": meta["user_agent"],
        "at": now_iso(),
    })
    return {"message": "Logged out"}

@api.post("/auth/register")
async def register(req: RegisterRequest, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Only owner/manager can register users")
    existing = await db.users.find_one({"email": req.email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    if req.login_id:
        existing_lid = await db.users.find_one({"login_id": req.login_id.lower()})
        if existing_lid:
            raise HTTPException(status_code=400, detail="Login ID already taken")
    user = {
        "id": gen_id(),
        "email": req.email,
        "login_id": (req.login_id or req.email.split('@')[0]).lower(),
        "password_hash": hash_password(req.password),
        "full_name": req.full_name,
        "role": req.role,
        "created_at": now_iso()
    }
    await db.users.insert_one(user)
    user.pop('_id', None)
    del user['password_hash']
    return user

@api.get("/auth/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    user = await db.users.find_one({"id": current_user['user_id']}, {"_id": 0, "password_hash": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    if not user.get('permissions'):
        user['permissions'] = default_permissions_for(user.get('role', 'front_desk'))
    return user

# ──────────────────────────────────────────
# DASHBOARD ROUTES
# ──────────────────────────────────────────

@api.get("/dashboard/kpis")
async def get_dashboard_kpis(current_user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    month_start = datetime.now(timezone.utc).strftime('%Y-%m-01')

    total_members = await db.members.count_documents({"is_deleted": {"$ne": True}})
    active_members = await db.members.count_documents({"membership_status": "Active", "is_deleted": {"$ne": True}})
    expiring_today = await db.members.count_documents({"membership_end_date": today, "is_deleted": {"$ne": True}})

    expired_not_renewed = await db.members.count_documents({
        "membership_status": "Expired",
        "is_deleted": {"$ne": True}
    })

    # Revenue this month
    pipeline_rev = [
        {"$match": {"date": {"$gte": month_start}, "status": "completed"}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    rev_result = await db.payments.aggregate(pipeline_rev).to_list(1)
    revenue_this_month = rev_result[0]['total'] if rev_result else 0

    # Expenses this month
    pipeline_exp = [
        {"$match": {"date": {"$gte": month_start}}},
        {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
    ]
    exp_result = await db.expenses.aggregate(pipeline_exp).to_list(1)
    expenses_this_month = exp_result[0]['total'] if exp_result else 0

    staff_count = await db.staff.count_documents({"status": "Active"})

    new_members_month = await db.members.count_documents({
        "join_date": {"$gte": month_start},
        "is_deleted": {"$ne": True}
    })

    # Expiring in next 7 days
    next_week = (datetime.now(timezone.utc) + timedelta(days=7)).strftime('%Y-%m-%d')
    expiring_soon = await db.members.count_documents({
        "membership_end_date": {"$gte": today, "$lte": next_week},
        "membership_status": "Active",
        "is_deleted": {"$ne": True}
    })

    return {
        "total_members": total_members,
        "active_members": active_members,
        "expiring_today": expiring_today,
        "expired_not_renewed": expired_not_renewed,
        "revenue_this_month": revenue_this_month,
        "expenses_this_month": expenses_this_month,
        "net_cash_flow": revenue_this_month - expenses_this_month,
        "staff_count": staff_count,
        "new_members_month": new_members_month,
        "expiring_soon": expiring_soon
    }

@api.get("/dashboard/charts")
async def get_dashboard_charts(current_user: dict = Depends(get_current_user)):
    # Revenue trend - last 6 months
    revenue_trend = []
    for i in range(5, -1, -1):
        d = datetime.now(timezone.utc) - timedelta(days=30 * i)
        m_start = d.strftime('%Y-%m-01')
        m_end_d = d.replace(day=28) + timedelta(days=4)
        m_end = m_end_d.replace(day=1).strftime('%Y-%m-%d')
        pipeline = [
            {"$match": {"date": {"$gte": m_start, "$lt": m_end}, "status": "completed"}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        result = await db.payments.aggregate(pipeline).to_list(1)
        revenue_trend.append({
            "month": d.strftime('%b %Y'),
            "revenue": result[0]['total'] if result else 0
        })

    # Expense breakdown by category
    pipeline_cat = [
        {"$group": {"_id": "$category", "total": {"$sum": "$amount"}}},
        {"$sort": {"total": -1}}
    ]
    cat_result = await db.expenses.aggregate(pipeline_cat).to_list(20)
    expense_breakdown = [{"category": r['_id'], "amount": r['total']} for r in cat_result]

    # Plan distribution
    pipeline_plan = [
        {"$match": {"is_deleted": {"$ne": True}}},
        {"$group": {"_id": "$plan_name", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}}
    ]
    plan_result = await db.members.aggregate(pipeline_plan).to_list(20)
    plan_distribution = [{"plan": r['_id'] or 'No Plan', "count": r['count']} for r in plan_result]

    # Expiring members list
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    next_week = (datetime.now(timezone.utc) + timedelta(days=7)).strftime('%Y-%m-%d')
    expiring = await db.members.find(
        {"membership_end_date": {"$lte": next_week}, "membership_status": {"$in": ["Active", "Expired"]}, "is_deleted": {"$ne": True}},
        {"_id": 0}
    ).sort("membership_end_date", 1).to_list(50)

    return {
        "revenue_trend": revenue_trend,
        "expense_breakdown": expense_breakdown,
        "plan_distribution": plan_distribution,
        "expiring_members": expiring
    }

# ──────────────────────────────────────────
# MEMBERSHIP PLAN ROUTES
# ──────────────────────────────────────────

@api.get("/membership-plans")
async def list_plans(current_user: dict = Depends(get_current_user)):
    plans = await db.membership_plans.find({}, {"_id": 0}).to_list(100)
    return plans

@api.post("/membership-plans")
async def create_plan(req: PlanCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    plan = {
        "id": gen_id(),
        "name": req.name,
        "duration_days": req.duration_days,
        "price": req.price,
        "features": req.features,
        "is_active": req.is_active,
        "created_at": now_iso()
    }
    await db.membership_plans.insert_one(plan)
    del plan['_id']
    return plan

@api.put("/membership-plans/{plan_id}")
async def update_plan(plan_id: str, req: PlanCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    update_data = req.model_dump(exclude_none=True)
    result = await db.membership_plans.update_one({"id": plan_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    plan = await db.membership_plans.find_one({"id": plan_id}, {"_id": 0})
    return plan

@api.delete("/membership-plans/{plan_id}")
async def delete_plan(plan_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    result = await db.membership_plans.delete_one({"id": plan_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Plan not found")
    return {"message": "Plan deleted"}

# ──────────────────────────────────────────
# MEMBER ROUTES
# ──────────────────────────────────────────

@api.get("/members")
async def list_members(
    status: Optional[str] = None,
    search: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    query = {"is_deleted": {"$ne": True}}
    if status:
        query["membership_status"] = status
    if search:
        query["$or"] = [
            {"full_name": {"$regex": search, "$options": "i"}},
            {"mobile_number": {"$regex": search, "$options": "i"}},
            {"id": {"$regex": search, "$options": "i"}}
        ]
    total = await db.members.count_documents(query)
    members = await db.members.find(query, {"_id": 0}).sort("created_at", -1).skip((page-1)*limit).limit(limit).to_list(limit)
    return {"members": members, "total": total, "page": page, "limit": limit}

@api.post("/members")
async def create_member(req: MemberCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager', 'front_desk']:
        raise HTTPException(status_code=403, detail="Not authorized")

    plan = None
    plan_name = None
    end_date = None
    start_date = req.membership_start_date or datetime.now(timezone.utc).strftime('%Y-%m-%d')

    if req.membership_plan_id:
        plan = await db.membership_plans.find_one({"id": req.membership_plan_id}, {"_id": 0})
        if plan:
            plan_name = plan['name']
            sd = datetime.strptime(start_date, '%Y-%m-%d')
            end_date = (sd + timedelta(days=plan['duration_days'])).strftime('%Y-%m-%d')

    member = {
        "id": gen_id(),
        "full_name": req.full_name,
        "mobile_number": req.mobile_number,
        "email": req.email,
        "gender": req.gender,
        "date_of_birth": req.date_of_birth,
        "membership_plan_id": req.membership_plan_id,
        "plan_name": plan_name,
        "membership_start_date": start_date,
        "membership_end_date": end_date,
        "membership_status": "Active" if end_date else "Pending",
        "assigned_trainer_id": req.assigned_trainer_id,
        "emergency_contact": req.emergency_contact,
        "join_date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "is_deleted": False,
        "created_at": now_iso()
    }
    await db.members.insert_one(member)
    del member['_id']
    return member

@api.get("/members/{member_id}")
async def get_member(member_id: str, current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({"id": member_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    return member

@api.put("/members/{member_id}")
async def update_member(member_id: str, req: MemberCreate, current_user: dict = Depends(get_current_user)):
    update_data = req.model_dump(exclude_none=True)

    if 'membership_plan_id' in update_data and update_data['membership_plan_id']:
        plan = await db.membership_plans.find_one({"id": update_data['membership_plan_id']}, {"_id": 0})
        if plan:
            update_data['plan_name'] = plan['name']
            start = update_data.get('membership_start_date') or datetime.now(timezone.utc).strftime('%Y-%m-%d')
            sd = datetime.strptime(start, '%Y-%m-%d')
            update_data['membership_end_date'] = (sd + timedelta(days=plan['duration_days'])).strftime('%Y-%m-%d')
            update_data['membership_status'] = 'Active'

    result = await db.members.update_one({"id": member_id, "is_deleted": {"$ne": True}}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")
    member = await db.members.find_one({"id": member_id}, {"_id": 0})
    return member

@api.delete("/members/{member_id}")
async def delete_member(member_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized to delete members")
    result = await db.members.update_one({"id": member_id}, {"$set": {"is_deleted": True}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Member not found")
    return {"message": "Member deleted"}

# ──────────────────────────────────────────
# BODY PROGRESS ROUTES
# ──────────────────────────────────────────

@api.get("/members/{member_id}/progress")
async def get_progress(member_id: str, current_user: dict = Depends(get_current_user)):
    entries = await db.body_progress.find({"member_id": member_id}, {"_id": 0}).sort("date", -1).to_list(100)
    return entries

@api.post("/members/{member_id}/progress")
async def add_progress(member_id: str, req: ProgressCreate, current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({"id": member_id, "is_deleted": {"$ne": True}})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    bmi = None
    if req.weight and req.height and req.height > 0:
        height_m = req.height / 100
        bmi = round(req.weight / (height_m ** 2), 1)

    entry = {
        "id": gen_id(),
        "member_id": member_id,
        "date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "weight": req.weight,
        "height": req.height,
        "bmi": bmi,
        "body_fat_percentage": req.body_fat_percentage,
        "chest": req.chest,
        "waist": req.waist,
        "hips": req.hips,
        "left_bicep": req.left_bicep,
        "right_bicep": req.right_bicep,
        "left_thigh": req.left_thigh,
        "right_thigh": req.right_thigh,
        "shoulders": req.shoulders,
        "notes": req.notes,
        "recorded_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.body_progress.insert_one(entry)
    del entry['_id']
    return entry

# ──────────────────────────────────────────
# EXPENSE ROUTES
# ──────────────────────────────────────────

@api.get("/expenses")
async def list_expenses(
    category: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    query = {}
    if category:
        query["category"] = category
    if date_from:
        query.setdefault("date", {})["$gte"] = date_from
    if date_to:
        query.setdefault("date", {})["$lte"] = date_to
    total = await db.expenses.count_documents(query)
    expenses = await db.expenses.find(query, {"_id": 0}).sort("date", -1).skip((page-1)*limit).limit(limit).to_list(limit)
    return {"expenses": expenses, "total": total, "page": page}

@api.post("/expenses")
async def create_expense(req: ExpenseCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    expense = {
        "id": gen_id(),
        "date": req.date,
        "category": req.category,
        "sub_category": req.sub_category,
        "description": req.description,
        "amount": req.amount,
        "payment_method": req.payment_method,
        "vendor_name": req.vendor_name,
        "notes": req.notes,
        "created_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.expenses.insert_one(expense)
    del expense['_id']

    # Auto-create cash flow entry
    cf = {
        "id": gen_id(),
        "type": "Expense Payment",
        "direction": "OUT",
        "amount": req.amount,
        "account": "Cash Safe",
        "description": f"Expense: {req.category} - {req.description}",
        "reference_id": expense['id'],
        "date": req.date,
        "created_at": now_iso()
    }
    await db.cash_flow.insert_one(cf)

    return expense

@api.put("/expenses/{expense_id}")
async def update_expense(expense_id: str, req: ExpenseCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    update_data = req.model_dump(exclude_none=True)
    result = await db.expenses.update_one({"id": expense_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    expense = await db.expenses.find_one({"id": expense_id}, {"_id": 0})
    return expense

@api.delete("/expenses/{expense_id}")
async def delete_expense(expense_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    result = await db.expenses.delete_one({"id": expense_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Expense not found")
    return {"message": "Expense deleted"}

# ──────────────────────────────────────────
# CASH FLOW ROUTES
# ──────────────────────────────────────────

@api.get("/cash-flow")
async def list_cash_flow(
    direction: Optional[str] = None,
    account: Optional[str] = None,
    date_from: Optional[str] = None,
    date_to: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    query = {}
    if direction:
        query["direction"] = direction
    if account:
        query["account"] = account
    if date_from:
        query.setdefault("date", {})["$gte"] = date_from
    if date_to:
        query.setdefault("date", {})["$lte"] = date_to
    total = await db.cash_flow.count_documents(query)
    entries = await db.cash_flow.find(query, {"_id": 0}).sort("created_at", -1).skip((page-1)*limit).limit(limit).to_list(limit)
    return {"transactions": entries, "total": total, "page": page}

@api.post("/cash-flow")
async def create_cash_flow(req: CashFlowCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    entry = {
        "id": gen_id(),
        "type": req.type,
        "direction": req.direction,
        "amount": req.amount,
        "account": req.account,
        "description": req.description,
        "reference_id": req.reference_id,
        "date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "created_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.cash_flow.insert_one(entry)
    del entry['_id']
    return entry

@api.get("/cash-flow/balances")
async def get_account_balances(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    accounts = ["Cash Safe", "Bank Account", "UPI/Digital"]
    balances = {}
    for acc in accounts:
        pipeline_in = [
            {"$match": {"account": acc, "direction": "IN"}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        pipeline_out = [
            {"$match": {"account": acc, "direction": "OUT"}},
            {"$group": {"_id": None, "total": {"$sum": "$amount"}}}
        ]
        in_result = await db.cash_flow.aggregate(pipeline_in).to_list(1)
        out_result = await db.cash_flow.aggregate(pipeline_out).to_list(1)
        total_in = in_result[0]['total'] if in_result else 0
        total_out = out_result[0]['total'] if out_result else 0
        balances[acc] = {"balance": total_in - total_out, "total_in": total_in, "total_out": total_out}
    return balances

# ──────────────────────────────────────────
# STAFF ROUTES
# ──────────────────────────────────────────

@api.get("/staff")
async def list_staff(current_user: dict = Depends(get_current_user)):
    staff = await db.staff.find({"status": {"$ne": "Deleted"}}, {"_id": 0}).to_list(100)
    return staff

@api.post("/staff")
async def create_staff(req: StaffCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    staff_member = {
        "id": gen_id(),
        "full_name": req.full_name,
        "mobile_number": req.mobile_number,
        "email": req.email,
        "role": req.role,
        "date_of_joining": req.date_of_joining or datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "employment_type": req.employment_type,
        "base_salary": req.base_salary,
        "salary_day": req.salary_day,
        "bank_account_number": req.bank_account_number,
        "bank_ifsc": req.bank_ifsc,
        "emergency_contact": req.emergency_contact,
        "status": "Active",
        "created_at": now_iso()
    }
    await db.staff.insert_one(staff_member)
    del staff_member['_id']
    return staff_member

@api.get("/staff/{staff_id}")
async def get_staff(staff_id: str, current_user: dict = Depends(get_current_user)):
    staff = await db.staff.find_one({"id": staff_id, "status": {"$ne": "Deleted"}}, {"_id": 0})
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")
    return staff

@api.put("/staff/{staff_id}")
async def update_staff(staff_id: str, req: StaffCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    update_data = req.model_dump(exclude_none=True)
    result = await db.staff.update_one({"id": staff_id}, {"$set": update_data})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Staff not found")
    staff = await db.staff.find_one({"id": staff_id}, {"_id": 0})
    return staff

@api.delete("/staff/{staff_id}")
async def delete_staff(staff_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    result = await db.staff.update_one({"id": staff_id}, {"$set": {"status": "Deleted"}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Staff not found")
    return {"message": "Staff deleted"}

# ──────────────────────────────────────────
# ATTENDANCE ROUTES
# ──────────────────────────────────────────

@api.get("/staff/{staff_id}/attendance")
async def get_attendance(
    staff_id: str,
    month: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query = {"staff_id": staff_id}
    if month:
        query["date"] = {"$regex": f"^{month}"}
    entries = await db.attendance.find(query, {"_id": 0}).sort("date", -1).to_list(100)
    return entries

@api.post("/staff/{staff_id}/attendance")
async def mark_attendance(staff_id: str, req: AttendanceCreate, current_user: dict = Depends(get_current_user)):
    existing = await db.attendance.find_one({"staff_id": staff_id, "date": req.date})
    if existing:
        await db.attendance.update_one({"staff_id": staff_id, "date": req.date}, {"$set": {"status": req.status}})
        updated = await db.attendance.find_one({"staff_id": staff_id, "date": req.date}, {"_id": 0})
        return updated

    entry = {
        "id": gen_id(),
        "staff_id": staff_id,
        "date": req.date,
        "status": req.status,
        "marked_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.attendance.insert_one(entry)
    del entry['_id']
    return entry

# ──────────────────────────────────────────
# SALARY ROUTES
# ──────────────────────────────────────────

@api.get("/staff/{staff_id}/salary/compute")
async def compute_salary(staff_id: str, month: str = Query(..., description="YYYY-MM"), current_user: dict = Depends(get_current_user)):
    staff = await db.staff.find_one({"id": staff_id}, {"_id": 0})
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")

    # Count attendance
    attendance = await db.attendance.find({"staff_id": staff_id, "date": {"$regex": f"^{month}"}}, {"_id": 0}).to_list(50)
    present_days = sum(1 for a in attendance if a['status'] == 'Present')
    half_days = sum(0.5 for a in attendance if a['status'] == 'Half-day')
    effective_days = present_days + half_days

    # Working days in month (approx 26)
    year, m = int(month.split('-')[0]), int(month.split('-')[1])
    import calendar
    total_days_in_month = calendar.monthrange(year, m)[1]
    working_days = total_days_in_month - 4  # Approx 4 Sundays

    base = staff.get('base_salary', 0)
    computed = round((base / working_days) * effective_days, 2) if working_days > 0 else 0

    # Advances in this month
    advances = await db.advances.find({"staff_id": staff_id, "date": {"$regex": f"^{month}"}, "deducted": {"$ne": True}}, {"_id": 0}).to_list(50)
    total_advances = sum(a['amount'] for a in advances)

    net_payable = round(computed - total_advances, 2)

    return {
        "staff_id": staff_id,
        "staff_name": staff['full_name'],
        "month": month,
        "base_salary": base,
        "working_days": working_days,
        "present_days": present_days,
        "half_days": int(half_days * 2),
        "effective_days": effective_days,
        "computed_salary": computed,
        "total_advances": total_advances,
        "advances_detail": advances,
        "net_payable": net_payable
    }

@api.post("/staff/{staff_id}/salary/disburse")
async def disburse_salary(staff_id: str, month: str = Query(...), current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can disburse salary")

    # Check if already disbursed
    existing = await db.salary_records.find_one({"staff_id": staff_id, "month": month})
    if existing:
        raise HTTPException(status_code=400, detail="Salary already disbursed for this month")

    # Compute
    computation = await compute_salary(staff_id, month, current_user)

    record = {
        "id": gen_id(),
        "staff_id": staff_id,
        "staff_name": computation['staff_name'],
        "month": month,
        "base_salary": computation['base_salary'],
        "computed_salary": computation['computed_salary'],
        "total_advances": computation['total_advances'],
        "net_payable": computation['net_payable'],
        "status": "Disbursed",
        "disbursed_date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "disbursed_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.salary_records.insert_one(record)
    del record['_id']

    # Mark advances as deducted
    await db.advances.update_many(
        {"staff_id": staff_id, "date": {"$regex": f"^{month}"}, "deducted": {"$ne": True}},
        {"$set": {"deducted": True}}
    )

    # Create cash flow entry
    cf = {
        "id": gen_id(),
        "type": "Staff Salary Payment",
        "direction": "OUT",
        "amount": computation['net_payable'],
        "account": "Bank Account",
        "description": f"Salary: {computation['staff_name']} - {month}",
        "reference_id": record['id'],
        "date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "created_at": now_iso()
    }
    await db.cash_flow.insert_one(cf)

    return record

@api.get("/staff/{staff_id}/salary-records")
async def get_salary_records(staff_id: str, current_user: dict = Depends(get_current_user)):
    records = await db.salary_records.find({"staff_id": staff_id}, {"_id": 0}).sort("month", -1).to_list(50)
    return records

# ──────────────────────────────────────────
# ADVANCE ROUTES
# ──────────────────────────────────────────

@api.get("/staff/{staff_id}/advances")
async def get_advances(staff_id: str, current_user: dict = Depends(get_current_user)):
    advances = await db.advances.find({"staff_id": staff_id}, {"_id": 0}).sort("date", -1).to_list(50)
    return advances

@api.post("/staff/{staff_id}/advances")
async def create_advance(staff_id: str, req: AdvanceCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")

    staff = await db.staff.find_one({"id": staff_id}, {"_id": 0})
    if not staff:
        raise HTTPException(status_code=404, detail="Staff not found")

    advance = {
        "id": gen_id(),
        "staff_id": staff_id,
        "amount": req.amount,
        "reason": req.reason,
        "date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "deducted": False,
        "created_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.advances.insert_one(advance)
    del advance['_id']

    # Cash flow
    cf = {
        "id": gen_id(),
        "type": "Staff Advance Payment",
        "direction": "OUT",
        "amount": req.amount,
        "account": "Cash Safe",
        "description": f"Advance: {staff['full_name']} - {req.reason or 'N/A'}",
        "reference_id": advance['id'],
        "date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "created_at": now_iso()
    }
    await db.cash_flow.insert_one(cf)

    return advance

# ──────────────────────────────────────────
# NOTIFICATION ROUTES (MOCKED)
# ──────────────────────────────────────────

@api.get("/notifications")
async def list_notifications(
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    total = await db.notification_logs.count_documents({})
    logs = await db.notification_logs.find({}, {"_id": 0}).sort("sent_at", -1).skip((page-1)*limit).limit(limit).to_list(limit)
    return {"notifications": logs, "total": total, "page": page}

@api.post("/notifications/send")
async def send_notification(req: NotificationSend, current_user: dict = Depends(get_current_user)):
    recipient_name = "Unknown"
    recipient_phone = ""
    if req.recipient_type == "member":
        member = await db.members.find_one({"id": req.recipient_id}, {"_id": 0})
        if member:
            recipient_name = member['full_name']
            recipient_phone = member.get('mobile_number', '')
    elif req.recipient_type == "staff":
        staff = await db.staff.find_one({"id": req.recipient_id}, {"_id": 0})
        if staff:
            recipient_name = staff['full_name']
            recipient_phone = staff.get('mobile_number', '')

    # Try real WhatsApp if configured
    wa_result = await send_whatsapp_message(
        recipient_phone,
        req.template,
        {"name": recipient_name, "message": req.message or ""}
    )

    log = {
        "id": gen_id(),
        "recipient_id": req.recipient_id,
        "recipient_name": recipient_name,
        "recipient_type": req.recipient_type,
        "template": req.template,
        "message": req.message or f"WhatsApp {req.template} sent to {recipient_name}",
        "status": "Sent (Live)" if wa_result.get('mode') == 'live' and wa_result.get('success') else "Sent (Mocked)" if wa_result.get('mode') == 'mocked' else "Failed",
        "whatsapp_message_id": wa_result.get('message_id'),
        "delivery_mode": wa_result.get('mode', 'mocked'),
        "sent_at": now_iso(),
        "delivery_status": "Delivered" if wa_result.get('success') else "Failed"
    }
    await db.notification_logs.insert_one(log)
    del log['_id']
    return log

# ──────────────────────────────────────────
# PAYMENT ROUTES (MANUAL RECORDING)
# ──────────────────────────────────────────

@api.get("/payments")
async def list_payments(
    member_id: Optional[str] = None,
    page: int = 1,
    limit: int = 50,
    current_user: dict = Depends(get_current_user)
):
    query = {}
    if member_id:
        query["member_id"] = member_id
    total = await db.payments.count_documents(query)
    payments = await db.payments.find(query, {"_id": 0}).sort("date", -1).skip((page-1)*limit).limit(limit).to_list(limit)
    return {"payments": payments, "total": total, "page": page}

@api.post("/payments")
async def record_payment(req: PaymentCreate, current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({"id": req.member_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")

    payment = {
        "id": gen_id(),
        "member_id": req.member_id,
        "member_name": member['full_name'],
        "amount": req.amount,
        "method": req.method,
        "plan_id": req.plan_id,
        "notes": req.notes,
        "status": "completed",
        "date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "recorded_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.payments.insert_one(payment)
    del payment['_id']

    # If plan_id provided, update membership
    if req.plan_id:
        plan = await db.membership_plans.find_one({"id": req.plan_id}, {"_id": 0})
        if plan:
            start = datetime.now(timezone.utc).strftime('%Y-%m-%d')
            end = (datetime.now(timezone.utc) + timedelta(days=plan['duration_days'])).strftime('%Y-%m-%d')
            await db.members.update_one({"id": req.member_id}, {"$set": {
                "membership_plan_id": req.plan_id,
                "plan_name": plan['name'],
                "membership_start_date": start,
                "membership_end_date": end,
                "membership_status": "Active"
            }})

    # Cash flow
    cf = {
        "id": gen_id(),
        "type": f"Member Payment ({req.method})",
        "direction": "IN",
        "amount": req.amount,
        "account": "Cash Safe" if req.method == "Cash" else "Bank Account",
        "description": f"Payment: {member['full_name']} - Rs.{req.amount}",
        "reference_id": payment['id'],
        "date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "created_at": now_iso()
    }
    await db.cash_flow.insert_one(cf)

    return payment

@api.post("/payment-links/generate")
async def generate_payment_link(member_id: str = Query(...), plan_id: str = Query(...), current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({"id": member_id}, {"_id": 0})
    plan = await db.membership_plans.find_one({"id": plan_id}, {"_id": 0})
    if not member or not plan:
        raise HTTPException(status_code=404, detail="Member or plan not found")

    link = {
        "id": gen_id(),
        "member_id": member_id,
        "member_name": member['full_name'],
        "plan_id": plan_id,
        "plan_name": plan['name'],
        "amount": plan['price'],
        "token": str(uuid.uuid4())[:8],
        "url": f"[MOCKED] https://pay.gympro.com/{str(uuid.uuid4())[:8]}",
        "expires_at": (datetime.now(timezone.utc) + timedelta(hours=48)).isoformat(),
        "used": False,
        "created_at": now_iso()
    }
    await db.payment_links.insert_one(link)
    del link['_id']
    return link

# ──────────────────────────────────────────
# SEED DATA
# ──────────────────────────────────────────

@api.post("/seed")
async def seed_data():
    # Check if already seeded
    user_count = await db.users.count_documents({})
    if user_count > 0:
        return {"message": "Data already seeded", "seeded": False}

    import random  # Only used for generating demo/seed data, not for security operations
    import secrets

    # Users
    users = [
        {"id": gen_id(), "email": "owner@gympro.com", "login_id": "owner", "mobile": "9000000001", "password_hash": hash_password("admin123"), "full_name": "Rajesh Kumar", "role": "owner", "permissions": default_permissions_for("owner"), "status": "Active", "created_at": now_iso()},
        {"id": gen_id(), "email": "manager@gympro.com", "login_id": "manager", "mobile": "9000000002", "password_hash": hash_password("admin123"), "full_name": "Priya Sharma", "role": "manager", "permissions": default_permissions_for("manager"), "status": "Active", "created_at": now_iso()},
        {"id": gen_id(), "email": "trainer@gympro.com", "login_id": "trainer", "mobile": "9000000003", "password_hash": hash_password("admin123"), "full_name": "Vikram Singh", "role": "trainer", "permissions": default_permissions_for("trainer"), "status": "Active", "created_at": now_iso()},
        {"id": gen_id(), "email": "desk@gympro.com", "login_id": "frontdesk", "mobile": "9000000004", "password_hash": hash_password("admin123"), "full_name": "Anita Patel", "role": "front_desk", "permissions": default_permissions_for("front_desk"), "status": "Active", "created_at": now_iso()},
    ]
    await db.users.insert_many(users)

    # Plans
    plans = [
        {"id": gen_id(), "name": "Monthly", "duration_days": 30, "price": 1500, "features": "Gym access, Locker", "is_active": True, "created_at": now_iso()},
        {"id": gen_id(), "name": "Quarterly", "duration_days": 90, "price": 4000, "features": "Gym access, Locker, 1 PT session/week", "is_active": True, "created_at": now_iso()},
        {"id": gen_id(), "name": "Half-Yearly", "duration_days": 180, "price": 7000, "features": "Gym access, Locker, 2 PT sessions/week", "is_active": True, "created_at": now_iso()},
        {"id": gen_id(), "name": "Annual", "duration_days": 365, "price": 12000, "features": "Full access, Locker, Unlimited PT, Diet plan", "is_active": True, "created_at": now_iso()},
    ]
    await db.membership_plans.insert_many(plans)

    trainer_id = users[2]['id']

    # Members
    member_names = [
        ("Amit Verma", "M", "9876543210"), ("Sneha Gupta", "F", "9876543211"),
        ("Rohit Mehta", "M", "9876543212"), ("Kavita Joshi", "F", "9876543213"),
        ("Arjun Reddy", "M", "9876543214"), ("Neha Agarwal", "F", "9876543215"),
        ("Sanjay Patel", "M", "9876543216"), ("Pooja Nair", "F", "9876543217"),
        ("Deepak Chauhan", "M", "9876543218"), ("Ritika Malhotra", "F", "9876543219"),
        ("Karan Kapoor", "M", "9876543220"), ("Divya Rao", "F", "9876543221"),
        ("Manish Tiwari", "M", "9876543222"), ("Swati Kulkarni", "F", "9876543223"),
        ("Vishal Yadav", "M", "9876543224"),
    ]

    members = []
    today = datetime.now(timezone.utc)
    for i, (name, gender, phone) in enumerate(member_names):
        plan = random.choice(plans)
        days_ago = random.randint(1, 120)
        start = today - timedelta(days=days_ago)
        end = start + timedelta(days=plan['duration_days'])
        status = "Active" if end > today else "Expired"

        # Some expiring soon
        if i < 3:
            end = today + timedelta(days=random.randint(1, 5))
            status = "Active"
        elif i < 5:
            end = today - timedelta(days=random.randint(1, 10))
            status = "Expired"

        members.append({
            "id": gen_id(),
            "full_name": name,
            "mobile_number": phone,
            "email": f"{name.split()[0].lower()}@email.com",
            "gender": gender,
            "date_of_birth": f"199{random.randint(0,9)}-0{random.randint(1,9)}-{random.randint(10,28)}",
            "membership_plan_id": plan['id'],
            "plan_name": plan['name'],
            "membership_start_date": start.strftime('%Y-%m-%d'),
            "membership_end_date": end.strftime('%Y-%m-%d'),
            "membership_status": status,
            "assigned_trainer_id": trainer_id if random.random() > 0.3 else None,
            "emergency_contact": f"98765{random.randint(10000,99999)}",
            "join_date": (today - timedelta(days=random.randint(30, 365))).strftime('%Y-%m-%d'),
            "is_deleted": False,
            "created_at": now_iso()
        })
    await db.members.insert_many(members)

    # Payments (past months)
    payments = []
    for m in members:
        payment_date = m['membership_start_date']
        plan_doc = next((p for p in plans if p['id'] == m['membership_plan_id']), None)
        if plan_doc:
            payments.append({
                "id": gen_id(),
                "member_id": m['id'],
                "member_name": m['full_name'],
                "amount": plan_doc['price'],
                "method": random.choice(["Cash", "UPI", "Card", "Bank Transfer"]),
                "plan_id": plan_doc['id'],
                "status": "completed",
                "date": payment_date,
                "recorded_by": users[0]['id'],
                "created_at": now_iso()
            })
    # Extra payments for revenue history
    for month_offset in range(1, 6):
        d = today - timedelta(days=30 * month_offset)
        for _ in range(random.randint(3, 8)):
            plan = random.choice(plans)
            payments.append({
                "id": gen_id(),
                "member_id": random.choice(members)['id'],
                "member_name": random.choice(member_names)[0],
                "amount": plan['price'],
                "method": random.choice(["Cash", "UPI", "Card"]),
                "plan_id": plan['id'],
                "status": "completed",
                "date": (d + timedelta(days=random.randint(0, 25))).strftime('%Y-%m-%d'),
                "recorded_by": users[0]['id'],
                "created_at": now_iso()
            })
    await db.payments.insert_many(payments)

    # Expenses
    expense_categories = ["Gym Operations", "Equipment Purchase", "Advertising & Marketing", "Supplements & Retail", "Software & Subscriptions", "Miscellaneous"]
    expenses = []
    for month_offset in range(0, 6):
        d = today - timedelta(days=30 * month_offset)
        for _ in range(random.randint(3, 7)):
            cat = random.choice(expense_categories)
            expenses.append({
                "id": gen_id(),
                "date": (d + timedelta(days=random.randint(0, 25))).strftime('%Y-%m-%d'),
                "category": cat,
                "sub_category": None,
                "description": f"{cat} expense",
                "amount": random.randint(500, 15000),
                "payment_method": random.choice(["Cash", "Bank Transfer", "UPI"]),
                "vendor_name": random.choice(["PowerFit Supplies", "Metro Electric", "Digital Ads Co", "CleanPro Services", None]),
                "notes": None,
                "created_by": users[0]['id'],
                "created_at": now_iso()
            })
    await db.expenses.insert_many(expenses)

    # Cash flow entries from payments and expenses
    cash_flows = []
    for p in payments:
        cash_flows.append({
            "id": gen_id(),
            "type": f"Member Payment ({p['method']})",
            "direction": "IN",
            "amount": p['amount'],
            "account": "Cash Safe" if p['method'] == "Cash" else "Bank Account",
            "description": f"Payment: {p['member_name']}",
            "reference_id": p['id'],
            "date": p['date'],
            "created_at": now_iso()
        })
    for e in expenses:
        cash_flows.append({
            "id": gen_id(),
            "type": "Expense Payment",
            "direction": "OUT",
            "amount": e['amount'],
            "account": "Cash Safe" if e['payment_method'] == "Cash" else "Bank Account",
            "description": f"Expense: {e['category']}",
            "reference_id": e['id'],
            "date": e['date'],
            "created_at": now_iso()
        })
    # Owner withdrawals
    for month_offset in range(0, 4):
        d = today - timedelta(days=30 * month_offset)
        cash_flows.append({
            "id": gen_id(),
            "type": "Owner Withdrawal",
            "direction": "OUT",
            "amount": random.randint(10000, 30000),
            "account": "Cash Safe",
            "description": "Owner monthly withdrawal",
            "reference_id": None,
            "date": (d + timedelta(days=15)).strftime('%Y-%m-%d'),
            "created_at": now_iso()
        })
    await db.cash_flow.insert_many(cash_flows)

    # Staff
    staff_list = [
        {"id": gen_id(), "full_name": "Vikram Singh", "mobile_number": "9988776655", "email": "vikram@gympro.com", "role": "Trainer", "date_of_joining": "2024-01-15", "employment_type": "Full-time", "base_salary": 25000, "salary_day": 1, "status": "Active", "created_at": now_iso()},
        {"id": gen_id(), "full_name": "Meera Nair", "mobile_number": "9988776656", "email": "meera@gympro.com", "role": "Trainer", "date_of_joining": "2024-06-01", "employment_type": "Full-time", "base_salary": 22000, "salary_day": 1, "status": "Active", "created_at": now_iso()},
        {"id": gen_id(), "full_name": "Anita Patel", "mobile_number": "9988776657", "email": "anita@gympro.com", "role": "Front Desk", "date_of_joining": "2024-03-10", "employment_type": "Full-time", "base_salary": 18000, "salary_day": 1, "status": "Active", "created_at": now_iso()},
        {"id": gen_id(), "full_name": "Raju Kumar", "mobile_number": "9988776658", "email": "raju@gympro.com", "role": "Cleaner", "date_of_joining": "2024-02-01", "employment_type": "Part-time", "base_salary": 12000, "salary_day": 5, "status": "Active", "created_at": now_iso()},
    ]
    await db.staff.insert_many(staff_list)

    # Attendance for current month
    attendance_entries = []
    current_month_start = today.replace(day=1)
    for staff_m in staff_list:
        for day_offset in range(min(today.day - 1, 28)):
            d = current_month_start + timedelta(days=day_offset)
            if d.weekday() == 6:  # Skip Sunday
                continue
            status = random.choices(["Present", "Absent", "Half-day"], weights=[80, 10, 10])[0]
            attendance_entries.append({
                "id": gen_id(),
                "staff_id": staff_m['id'],
                "date": d.strftime('%Y-%m-%d'),
                "status": status,
                "marked_by": users[0]['id'],
                "created_at": now_iso()
            })
    if attendance_entries:
        await db.attendance.insert_many(attendance_entries)

    # Body progress for some members
    progress_entries = []
    for m in members[:5]:
        base_weight = random.randint(60, 95)
        for week in range(4):
            d = today - timedelta(days=7 * (3 - week))
            weight = round(base_weight - (week * random.uniform(0.3, 0.8)), 1)
            height = random.randint(155, 185)
            bmi = round(weight / ((height / 100) ** 2), 1)
            progress_entries.append({
                "id": gen_id(),
                "member_id": m['id'],
                "date": d.strftime('%Y-%m-%d'),
                "weight": weight,
                "height": height,
                "bmi": bmi,
                "body_fat_percentage": round(random.uniform(12, 30), 1),
                "chest": round(random.uniform(85, 110), 1),
                "waist": round(random.uniform(70, 95), 1),
                "hips": round(random.uniform(85, 105), 1),
                "left_bicep": round(random.uniform(28, 40), 1),
                "right_bicep": round(random.uniform(28, 40), 1),
                "left_thigh": round(random.uniform(48, 62), 1),
                "right_thigh": round(random.uniform(48, 62), 1),
                "shoulders": round(random.uniform(100, 130), 1),
                "notes": None,
                "recorded_by": users[2]['id'],
                "created_at": now_iso()
            })
    if progress_entries:
        await db.body_progress.insert_many(progress_entries)

    # Notification logs
    notif_logs = []
    for m in members[:5]:
        notif_logs.append({
            "id": gen_id(),
            "recipient_id": m['id'],
            "recipient_name": m['full_name'],
            "recipient_type": "member",
            "template": "membership_expiry_reminder",
            "message": f"Hi {m['full_name']}, your membership is expiring soon!",
            "status": "Sent (Mocked)",
            "sent_at": (today - timedelta(days=random.randint(0, 7))).isoformat(),
            "delivery_status": "Delivered (Mocked)"
        })
    if notif_logs:
        await db.notification_logs.insert_many(notif_logs)

    return {"message": "Seed data created successfully", "seeded": True, "credentials": {
        "owner": {"login_id": "owner", "email": "owner@gympro.com", "password": "admin123"},
        "manager": {"login_id": "manager", "email": "manager@gympro.com", "password": "admin123"},
        "trainer": {"login_id": "trainer", "email": "trainer@gympro.com", "password": "admin123"},
        "front_desk": {"login_id": "frontdesk", "email": "desk@gympro.com", "password": "admin123"}
    }}

# ──────────────────────────────────────────
# SETTINGS ROUTES (Plug & Play Config)
# ──────────────────────────────────────────

DEFAULT_SETTINGS = {
    "id": "gym_settings",
    "gym_name": "GymPro Fitness",
    "logo_url": "",
    "banner_image_url": "",
    "address": "",
    "phone": "",
    "email": "",
    "currency": "INR",
    "theme": {
        "primary_color": "#F97316",
        "accent_color": "#3B82F6",
        "sidebar_color": "#18181B",
        "sidebar_text_color": "#FAFAFA",
        "background_color": "#09090B",
        "text_color": "#FAFAFA",
        "font_family": "Inter",
        "dashboard_bg_url": "",
        "login_bg_url": "",
        "overlay_opacity": 0.6,
        "overlay_blur": 8,
        "preset": "electric-orange",
    },
    "whatsapp": {"phone_number_id": "", "access_token": "", "business_account_id": "", "configured": False},
    "razorpay": {"key_id": "", "key_secret": "", "configured": False},
}

async def get_settings():
    settings = await db.settings.find_one({"id": "gym_settings"}, {"_id": 0})
    if not settings:
        await db.settings.insert_one({**DEFAULT_SETTINGS})
        settings = {k: v for k, v in DEFAULT_SETTINGS.items()}
    return settings

@api.get("/settings")
async def api_get_settings(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    settings = await get_settings()
    # Mask sensitive keys for non-owner
    if current_user['role'] != 'owner':
        if settings.get('razorpay', {}).get('key_secret'):
            settings['razorpay']['key_secret'] = '***hidden***'
        if settings.get('whatsapp', {}).get('access_token'):
            settings['whatsapp']['access_token'] = '***hidden***'
    return settings

@api.get("/settings/public")
async def get_public_settings():
    """Public endpoint for theme/branding (no auth needed)"""
    settings = await get_settings()
    return {
        "gym_name": settings.get("gym_name", "GymPro"),
        "logo_url": settings.get("logo_url", ""),
        "banner_image_url": settings.get("banner_image_url", ""),
        "theme": settings.get("theme", {}),
        "currency": settings.get("currency", "INR")
    }

@api.put("/settings/profile")
async def update_profile(req: SettingsUpdate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update settings")
    update = {k: v for k, v in req.model_dump().items() if v is not None}
    if update:
        await db.settings.update_one({"id": "gym_settings"}, {"$set": update}, upsert=True)
    settings = await get_settings()
    return settings

@api.put("/settings/theme")
async def update_theme(req: ThemeUpdate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update theme")
    update = {}
    for k, v in req.model_dump().items():
        if v is not None:
            update[f"theme.{k}"] = v
    if update:
        await db.settings.update_one({"id": "gym_settings"}, {"$set": update}, upsert=True)
    return await get_settings()

@api.put("/settings/whatsapp")
async def update_whatsapp_config(req: WhatsAppConfig, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update")
    update = {}
    for k, v in req.model_dump().items():
        if v is not None:
            update[f"whatsapp.{k}"] = v
    configured = bool(req.phone_number_id and req.access_token)
    update["whatsapp.configured"] = configured
    await db.settings.update_one({"id": "gym_settings"}, {"$set": update}, upsert=True)
    return await get_settings()

@api.put("/settings/razorpay")
async def update_razorpay_config(req: RazorpayConfig, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update")
    update = {}
    for k, v in req.model_dump().items():
        if v is not None:
            update[f"razorpay.{k}"] = v
    configured = bool(req.key_id and req.key_secret)
    update["razorpay.configured"] = configured
    await db.settings.update_one({"id": "gym_settings"}, {"$set": update}, upsert=True)
    return await get_settings()

# ──────────────────────────────────────────
# RAZORPAY PAYMENT LINK ROUTES
# ──────────────────────────────────────────

@api.post("/razorpay/create-link")
async def create_razorpay_link(member_id: str = Query(...), plan_id: str = Query(...), current_user: dict = Depends(get_current_user)):
    settings = await get_settings()
    rz = settings.get('razorpay', {})
    if not rz.get('configured') or not rz.get('key_id') or not rz.get('key_secret'):
        raise HTTPException(status_code=400, detail="Razorpay not configured. Go to Settings > Razorpay to add API keys.")

    member = await db.members.find_one({"id": member_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    plan = await db.membership_plans.find_one({"id": plan_id}, {"_id": 0})
    if not member or not plan:
        raise HTTPException(status_code=404, detail="Member or plan not found")

    import razorpay
    rz_client = razorpay.Client(auth=(rz['key_id'], rz['key_secret']))

    try:
        link_data = rz_client.payment_link.create({
            "amount": int(plan['price'] * 100),
            "currency": settings.get('currency', 'INR'),
            "description": f"Membership: {plan['name']} for {member['full_name']}",
            "customer": {
                "name": member['full_name'],
                "contact": member.get('mobile_number', ''),
                "email": member.get('email', '')
            },
            "notify": {"sms": True, "email": True},
            "callback_url": "",
            "callback_method": "get",
            "notes": {
                "member_id": member_id,
                "plan_id": plan_id,
                "gym_settings_id": "gym_settings"
            },
            "expire_by": int((datetime.now(timezone.utc) + timedelta(hours=48)).timestamp())
        })

        record = {
            "id": gen_id(),
            "razorpay_link_id": link_data.get("id"),
            "short_url": link_data.get("short_url"),
            "member_id": member_id,
            "member_name": member['full_name'],
            "plan_id": plan_id,
            "plan_name": plan['name'],
            "amount": plan['price'],
            "status": "created",
            "created_at": now_iso()
        }
        await db.payment_links.insert_one(record)
        del record['_id']
        return record
    except Exception as e:
        logger.error(f"Razorpay error: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Razorpay error: {str(e)}")

@api.post("/razorpay/webhook")
async def razorpay_webhook(request: Request):
    """Public webhook - no auth. Auto-renews membership on payment."""
    try:
        payload = await request.json()
        event = payload.get("event", "")

        if event == "payment_link.paid":
            pl = payload.get("payload", {}).get("payment_link", {}).get("entity", {})
            notes = pl.get("notes", {})
            member_id = notes.get("member_id")
            plan_id = notes.get("plan_id")

            if member_id and plan_id:
                plan = await db.membership_plans.find_one({"id": plan_id}, {"_id": 0})
                if plan:
                    start = datetime.now(timezone.utc).strftime('%Y-%m-%d')
                    end = (datetime.now(timezone.utc) + timedelta(days=plan['duration_days'])).strftime('%Y-%m-%d')
                    await db.members.update_one({"id": member_id}, {"$set": {
                        "membership_plan_id": plan_id,
                        "plan_name": plan['name'],
                        "membership_start_date": start,
                        "membership_end_date": end,
                        "membership_status": "Active"
                    }})

                    member = await db.members.find_one({"id": member_id}, {"_id": 0})
                    payment = {
                        "id": gen_id(),
                        "member_id": member_id,
                        "member_name": member['full_name'] if member else "Unknown",
                        "amount": pl.get("amount", 0) / 100,
                        "method": "Razorpay Online",
                        "plan_id": plan_id,
                        "status": "completed",
                        "razorpay_link_id": pl.get("id"),
                        "date": start,
                        "recorded_by": "razorpay_webhook",
                        "created_at": now_iso()
                    }
                    await db.payments.insert_one(payment)

                    cf = {
                        "id": gen_id(),
                        "type": "Member Payment (Razorpay)",
                        "direction": "IN",
                        "amount": payment['amount'],
                        "account": "Bank Account",
                        "description": f"Razorpay: {member['full_name'] if member else 'Unknown'}",
                        "reference_id": payment['id'],
                        "date": start,
                        "created_at": now_iso()
                    }
                    await db.cash_flow.insert_one(cf)

                    # Update payment link status
                    await db.payment_links.update_one(
                        {"razorpay_link_id": pl.get("id")},
                        {"$set": {"status": "paid"}}
                    )

                    logger.info(f"Razorpay webhook: Auto-renewed {member_id} for plan {plan_id}")

        return {"status": "ok"}
    except Exception as e:
        logger.error(f"Razorpay webhook error: {str(e)}")
        return {"status": "error"}

# ──────────────────────────────────────────
# WHATSAPP REAL SEND (Meta Cloud API)
# ──────────────────────────────────────────

async def send_whatsapp_message(phone: str, template_name: str, variables: dict):
    """Send real WhatsApp message if credentials configured, else mock"""
    settings = await get_settings()
    wa = settings.get('whatsapp', {})

    if wa.get('configured') and wa.get('access_token') and wa.get('phone_number_id'):
        try:
            body_params = [{"type": "text", "text": str(v)} for v in variables.values()]
            payload = {
                "messaging_product": "whatsapp",
                "to": phone.lstrip('+'),
                "type": "template",
                "template": {
                    "name": template_name,
                    "language": {"code": "en"},
                    "components": [{"type": "body", "parameters": body_params}] if body_params else []
                }
            }
            headers = {
                "Authorization": f"Bearer {wa['access_token']}",
                "Content-Type": "application/json"
            }
            url = f"https://graph.facebook.com/v21.0/{wa['phone_number_id']}/messages"
            resp = http_requests.post(url, json=payload, headers=headers, timeout=10)
            if resp.status_code == 200:
                data = resp.json()
                return {"success": True, "message_id": data.get("messages", [{}])[0].get("id"), "mode": "live"}
            else:
                return {"success": False, "error": resp.text, "mode": "live"}
        except Exception as e:
            return {"success": False, "error": str(e), "mode": "live"}
    else:
        return {"success": True, "message_id": f"mock_{gen_id()[:8]}", "mode": "mocked"}

# ──────────────────────────────────────────
# CSV MEMBER IMPORT
# ──────────────────────────────────────────

@api.post("/members/import-csv")
async def import_members_csv(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")

    content = await file.read()
    text = content.decode('utf-8')
    reader = csv.DictReader(io.StringIO(text))

    imported = 0
    errors = []
    plans_cache = {}
    all_plans = await db.membership_plans.find({}, {"_id": 0}).to_list(100)
    for p in all_plans:
        plans_cache[p['name'].lower()] = p

    for i, row in enumerate(reader):
        try:
            name = row.get('full_name', '').strip()
            phone = row.get('mobile_number', '').strip()
            if not name or not phone:
                errors.append(f"Row {i+2}: Missing name or phone")
                continue

            plan_name = row.get('plan', '').strip().lower()
            plan = plans_cache.get(plan_name)
            start = row.get('start_date', datetime.now(timezone.utc).strftime('%Y-%m-%d')).strip()
            end_date = None
            if plan:
                sd = datetime.strptime(start, '%Y-%m-%d')
                end_date = (sd + timedelta(days=plan['duration_days'])).strftime('%Y-%m-%d')

            member = {
                "id": gen_id(),
                "full_name": name,
                "mobile_number": phone,
                "email": row.get('email', '').strip() or None,
                "gender": row.get('gender', 'Male').strip(),
                "date_of_birth": row.get('date_of_birth', '').strip() or None,
                "membership_plan_id": plan['id'] if plan else None,
                "plan_name": plan['name'] if plan else None,
                "membership_start_date": start,
                "membership_end_date": end_date,
                "membership_status": "Active" if end_date else "Pending",
                "assigned_trainer_id": None,
                "emergency_contact": row.get('emergency_contact', '').strip() or None,
                "join_date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
                "is_deleted": False,
                "created_at": now_iso()
            }
            await db.members.insert_one(member)
            imported += 1
        except Exception as e:
            errors.append(f"Row {i+2}: {str(e)}")

    return {"imported": imported, "errors": errors, "total_rows": imported + len(errors)}

@api.get("/members/csv-template")
async def get_csv_template():
    return {"columns": ["full_name", "mobile_number", "email", "gender", "plan", "start_date", "date_of_birth", "emergency_contact"],
            "example_row": ["John Doe", "9876543210", "john@email.com", "Male", "Monthly", "2025-01-15", "1990-05-20", "9876543211"]}

# ──────────────────────────────────────────
# AD CAMPAIGN CPA TRACKING
# ──────────────────────────────────────────

@api.get("/ad-campaigns")
async def list_ad_campaigns(current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    campaigns = await db.ad_campaigns.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    for c in campaigns:
        c['cpa'] = round(c['spend'] / c['conversions'], 2) if c.get('conversions', 0) > 0 else 0
        c['cpl'] = round(c['spend'] / c['leads_generated'], 2) if c.get('leads_generated', 0) > 0 else 0
        c['conversion_rate'] = round((c.get('conversions', 0) / c.get('leads_generated', 1)) * 100, 1) if c.get('leads_generated', 0) > 0 else 0
    return campaigns

@api.post("/ad-campaigns")
async def create_ad_campaign(req: AdCampaignCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    campaign = {
        "id": gen_id(),
        **req.model_dump(),
        "status": "Active",
        "created_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.ad_campaigns.insert_one(campaign)
    del campaign['_id']
    return campaign

@api.put("/ad-campaigns/{campaign_id}")
async def update_ad_campaign(campaign_id: str, req: AdCampaignCreate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    update = req.model_dump(exclude_none=True)
    result = await db.ad_campaigns.update_one({"id": campaign_id}, {"$set": update})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Campaign not found")
    camp = await db.ad_campaigns.find_one({"id": campaign_id}, {"_id": 0})
    return camp

@api.delete("/ad-campaigns/{campaign_id}")
async def delete_ad_campaign(campaign_id: str, current_user: dict = Depends(get_current_user)):
    if current_user['role'] not in ['owner', 'manager']:
        raise HTTPException(status_code=403, detail="Not authorized")
    result = await db.ad_campaigns.delete_one({"id": campaign_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Campaign not found")
    return {"message": "Campaign deleted"}

# ──────────────────────────────────────────
# MEMBER CHECK-IN / CHECK-OUT
# ──────────────────────────────────────────

@api.post("/members/{member_id}/check-in")
async def member_check_in(member_id: str, current_user: dict = Depends(get_current_user)):
    member = await db.members.find_one({"id": member_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not member:
        raise HTTPException(status_code=404, detail="Member not found")
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    existing = await db.member_attendance.find_one({"member_id": member_id, "date": today, "check_out": None})
    if existing:
        raise HTTPException(status_code=400, detail="Already checked in today")
    entry = {
        "id": gen_id(),
        "member_id": member_id,
        "member_name": member['full_name'],
        "date": today,
        "check_in": datetime.now(timezone.utc).isoformat(),
        "check_out": None,
        "marked_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.member_attendance.insert_one(entry)
    del entry['_id']
    return entry

@api.post("/members/{member_id}/check-out")
async def member_check_out(member_id: str, current_user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    entry = await db.member_attendance.find_one({"member_id": member_id, "date": today, "check_out": None})
    if not entry:
        raise HTTPException(status_code=400, detail="No active check-in found")
    await db.member_attendance.update_one(
        {"member_id": member_id, "date": today, "check_out": None},
        {"$set": {"check_out": datetime.now(timezone.utc).isoformat()}}
    )
    updated = await db.member_attendance.find_one({"member_id": member_id, "date": today}, {"_id": 0})
    return updated

@api.get("/member-attendance")
async def list_member_attendance(
    date: Optional[str] = None,
    current_user: dict = Depends(get_current_user)
):
    query_date = date or datetime.now(timezone.utc).strftime('%Y-%m-%d')
    entries = await db.member_attendance.find({"date": query_date}, {"_id": 0}).sort("check_in", -1).to_list(500)
    return {"date": query_date, "entries": entries, "total": len(entries)}

# ──────────────────────────────────────────
# REVENUE FORECASTING
# ──────────────────────────────────────────

@api.get("/dashboard/forecast")
async def revenue_forecast(current_user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc)
    forecast = []
    for i in range(1, 13):
        d = today + timedelta(days=30 * i)
        month_start = d.replace(day=1).strftime('%Y-%m-%d')
        month_end_d = d.replace(day=28) + timedelta(days=4)
        month_end = month_end_d.replace(day=1).strftime('%Y-%m-%d')

        # Count members expiring in this month (potential renewals)
        expiring = await db.members.count_documents({
            "membership_end_date": {"$gte": month_start, "$lt": month_end},
            "membership_status": "Active",
            "is_deleted": {"$ne": True}
        })

        # Average revenue per member (from plan prices)
        pipeline = [
            {"$match": {"is_deleted": {"$ne": True}, "membership_plan_id": {"$ne": None}}},
            {"$lookup": {"from": "membership_plans", "localField": "membership_plan_id", "foreignField": "id", "as": "plan_doc"}},
            {"$unwind": {"path": "$plan_doc", "preserveNullAndEmptyArrays": True}},
            {"$group": {"_id": None, "avg_price": {"$avg": "$plan_doc.price"}}}
        ]
        avg_result = await db.members.aggregate(pipeline).to_list(1)
        avg_price = avg_result[0]['avg_price'] if avg_result and avg_result[0].get('avg_price') else 2000

        # Assume 70% renewal rate
        expected_revenue = round(expiring * avg_price * 0.7, 0)

        forecast.append({
            "month": d.strftime('%b %Y'),
            "expiring_members": expiring,
            "expected_renewals": round(expiring * 0.7),
            "expected_revenue": expected_revenue,
            "avg_plan_price": round(avg_price)
        })
    return forecast

# ──────────────────────────────────────────
# MEMBER REFERRAL TRACKING
# ──────────────────────────────────────────

@api.post("/referrals")
async def create_referral(req: ReferralCreate, current_user: dict = Depends(get_current_user)):
    referrer = await db.members.find_one({"id": req.referrer_member_id, "is_deleted": {"$ne": True}}, {"_id": 0})
    if not referrer:
        raise HTTPException(status_code=404, detail="Referrer not found")

    referral = {
        "id": gen_id(),
        "referrer_member_id": req.referrer_member_id,
        "referrer_name": referrer['full_name'],
        "referred_name": req.referred_name,
        "referred_phone": req.referred_phone,
        "status": "Pending",
        "converted": False,
        "converted_member_id": None,
        "date": datetime.now(timezone.utc).strftime('%Y-%m-%d'),
        "created_by": current_user['user_id'],
        "created_at": now_iso()
    }
    await db.referrals.insert_one(referral)
    del referral['_id']
    return referral

@api.get("/referrals")
async def list_referrals(current_user: dict = Depends(get_current_user)):
    referrals = await db.referrals.find({}, {"_id": 0}).sort("created_at", -1).to_list(200)
    return referrals

@api.put("/referrals/{referral_id}/convert")
async def convert_referral(referral_id: str, member_id: str = Query(...), current_user: dict = Depends(get_current_user)):
    result = await db.referrals.update_one(
        {"id": referral_id},
        {"$set": {"status": "Converted", "converted": True, "converted_member_id": member_id}}
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Referral not found")
    ref = await db.referrals.find_one({"id": referral_id}, {"_id": 0})
    return ref

# ──────────────────────────────────────────
# GYM CAPACITY / UTILIZATION
# ──────────────────────────────────────────

@api.get("/gym-utilization")
async def get_gym_utilization(current_user: dict = Depends(get_current_user)):
    today = datetime.now(timezone.utc).strftime('%Y-%m-%d')
    checked_in = await db.member_attendance.count_documents({"date": today, "check_out": None})
    total_today = await db.member_attendance.count_documents({"date": today})
    active_members = await db.members.count_documents({"membership_status": "Active", "is_deleted": {"$ne": True}})

    # Hourly distribution for today
    entries = await db.member_attendance.find({"date": today}, {"_id": 0}).to_list(500)
    hourly = {}
    for e in entries:
        if e.get('check_in'):
            h = e['check_in'][11:13]
            hourly[h] = hourly.get(h, 0) + 1
    hourly_data = [{"hour": f"{h}:00", "count": c} for h, c in sorted(hourly.items())]

    return {
        "currently_present": checked_in,
        "total_visits_today": total_today,
        "active_members": active_members,
        "utilization_pct": round((total_today / max(active_members, 1)) * 100, 1),
        "hourly_distribution": hourly_data
    }

@api.get("/")
async def root():
    return {"message": "GymPro API v1.0", "status": "running"}

@api.get("/health")
async def health():
    return {"status": "healthy"}

# ──────────────────────────────────────────
# THEME / APPEARANCE — Phase 3
# ──────────────────────────────────────────

UPLOADS_DIR = ROOT_DIR / 'uploads'
UPLOADS_DIR.mkdir(exist_ok=True)
ALLOWED_IMG_EXT = {".png", ".jpg", ".jpeg", ".webp", ".svg", ".gif"}

THEME_PRESETS = {
    "electric-orange": {"primary_color": "#F97316", "accent_color": "#3B82F6", "sidebar_color": "#18181B", "background_color": "#09090B"},
    "royal-blue":      {"primary_color": "#3B82F6", "accent_color": "#06B6D4", "sidebar_color": "#0F172A", "background_color": "#0B1220"},
    "forest-green":    {"primary_color": "#22C55E", "accent_color": "#84CC16", "sidebar_color": "#0B1A12", "background_color": "#071A0D"},
    "midnight-purple": {"primary_color": "#8B5CF6", "accent_color": "#EC4899", "sidebar_color": "#1A1130", "background_color": "#0E0820"},
    "crimson":         {"primary_color": "#EF4444", "accent_color": "#F59E0B", "sidebar_color": "#1A0808", "background_color": "#140404"},
    "platinum-light":  {"primary_color": "#0F172A", "accent_color": "#3B82F6", "sidebar_color": "#F1F5F9", "background_color": "#FFFFFF", "sidebar_text_color": "#0F172A", "text_color": "#0F172A"},
}

@api.get("/theme")
async def get_theme():
    """Public theme endpoint — no auth required, used by login page."""
    settings = await get_settings()
    return {
        "gym_name": settings.get("gym_name", "GymPro"),
        "logo_url": settings.get("logo_url", ""),
        "theme": settings.get("theme", {}),
    }

@api.get("/theme/presets")
async def list_theme_presets():
    return [{"key": k, **v} for k, v in THEME_PRESETS.items()]

@api.put("/theme/update")
async def theme_update(req: ThemeUpdate, current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update theme")
    update = {}
    # If a preset is supplied, expand it as defaults first
    if req.preset and req.preset in THEME_PRESETS:
        for k, v in THEME_PRESETS[req.preset].items():
            update[f"theme.{k}"] = v
        update["theme.preset"] = req.preset
    for k, v in req.model_dump(exclude={"preset"}).items():
        if v is not None:
            update[f"theme.{k}"] = v
    if update:
        await db.settings.update_one({"id": "gym_settings"}, {"$set": update}, upsert=True)
    return await get_settings()

@api.post("/theme/apply-preset")
async def apply_preset(preset: str = Query(...), current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update theme")
    if preset not in THEME_PRESETS:
        raise HTTPException(status_code=400, detail="Unknown preset")
    update = {f"theme.{k}": v for k, v in THEME_PRESETS[preset].items()}
    update["theme.preset"] = preset
    await db.settings.update_one({"id": "gym_settings"}, {"$set": update}, upsert=True)
    return await get_settings()

async def _save_upload(file: UploadFile, prefix: str) -> str:
    ext = Path(file.filename or "").suffix.lower()
    if ext not in ALLOWED_IMG_EXT:
        raise HTTPException(status_code=400, detail=f"Unsupported file type {ext}")
    contents = await file.read()
    if len(contents) > 5 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 5MB)")
    fname = f"{prefix}_{gen_id()}{ext}"
    dest = UPLOADS_DIR / fname
    dest.write_bytes(contents)
    return f"/api/uploads/{fname}"

@api.post("/theme/upload-logo")
async def upload_logo(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update branding")
    url = await _save_upload(file, "logo")
    await db.settings.update_one({"id": "gym_settings"}, {"$set": {"logo_url": url}}, upsert=True)
    return {"url": url}

@api.post("/theme/upload-dashboard-bg")
async def upload_dashboard_bg(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update theme")
    url = await _save_upload(file, "dashboard_bg")
    await db.settings.update_one({"id": "gym_settings"}, {"$set": {"theme.dashboard_bg_url": url}}, upsert=True)
    return {"url": url}

@api.post("/theme/upload-login-bg")
async def upload_login_bg(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can update theme")
    url = await _save_upload(file, "login_bg")
    await db.settings.update_one({"id": "gym_settings"}, {"$set": {"theme.login_bg_url": url}}, upsert=True)
    return {"url": url}

@api.delete("/theme/reset")
async def reset_theme(current_user: dict = Depends(get_current_user)):
    if current_user['role'] != 'owner':
        raise HTTPException(status_code=403, detail="Only owner can reset theme")
    await db.settings.update_one(
        {"id": "gym_settings"},
        {"$set": {"theme": DEFAULT_SETTINGS["theme"]}},
        upsert=True,
    )
    return await get_settings()

@app.on_event("startup")
async def _backfill_login_ids():
    """Ensure existing seeded users have login_id, status, and permissions (idempotent)."""
    try:
        cursor = db.users.find({}, {"_id": 0, "id": 1, "email": 1, "login_id": 1, "role": 1, "status": 1, "permissions": 1})
        async for u in cursor:
            updates = {}
            email = (u.get('email') or '').lower()
            if not u.get('login_id') and email:
                mapping = {
                    "owner@gympro.com": "owner",
                    "manager@gympro.com": "manager",
                    "trainer@gympro.com": "trainer",
                    "desk@gympro.com": "frontdesk",
                }
                updates["login_id"] = mapping.get(email, email.split('@')[0])
            if not u.get('status'):
                updates["status"] = "Active"
            if not u.get('permissions'):
                updates["permissions"] = default_permissions_for(u.get('role', 'front_desk'))
            if updates:
                await db.users.update_one({"id": u['id']}, {"$set": updates})
    except Exception as e:
        logger.warning(f"User backfill skipped: {e}")

# ──────────────────────────────────────────
# USER MANAGEMENT (Phase 4) — Owner only
# ──────────────────────────────────────────

@app.on_event("startup")
async def _backfill_users():
    """Ensure existing seeded users have login_id, status, and permissions (idempotent)."""
    try:
        cursor = db.users.find({}, {"_id": 0, "id": 1, "email": 1, "login_id": 1, "role": 1, "status": 1, "permissions": 1})
        async for u in cursor:
            updates = {}
            email = (u.get('email') or '').lower()
            if not u.get('login_id') and email:
                mapping = {
                    "owner@gympro.com": "owner",
                    "manager@gympro.com": "manager",
                    "trainer@gympro.com": "trainer",
                    "desk@gympro.com": "frontdesk",
                }
                updates["login_id"] = mapping.get(email, email.split('@')[0])
            if not u.get('status'):
                updates["status"] = "Active"
            if not u.get('permissions'):
                updates["permissions"] = default_permissions_for(u.get('role', 'front_desk'))
            if updates:
                await db.users.update_one({"id": u['id']}, {"$set": updates})
    except Exception as e:
        logger.warning(f"User backfill skipped: {e}")

@api.get("/users/permissions")
async def list_permissions(current_user: dict = Depends(require_owner)):
    return {"permissions": PERMISSIONS, "role_defaults": ROLE_DEFAULT_PERMISSIONS}

@api.get("/users")
async def list_users(
    q: Optional[str] = None,
    role: Optional[str] = None,
    status: Optional[str] = None,
    current_user: dict = Depends(require_owner)
):
    query: Dict[str, Any] = {}
    if role:
        query["role"] = role
    if status:
        query["status"] = status
    if q:
        rx = {"$regex": q, "$options": "i"}
        query["$or"] = [{"full_name": rx}, {"login_id": rx}, {"email": rx}, {"mobile": rx}]
    users = await db.users.find(query, {"_id": 0, "password_hash": 0}).sort("created_at", -1).to_list(500)
    # Ensure permissions are populated in the response
    for u in users:
        if not u.get('permissions'):
            u['permissions'] = default_permissions_for(u.get('role', 'front_desk'))
        u.setdefault('status', 'Active')
    return users

@api.post("/users")
async def create_user(req: UserManageCreate, current_user: dict = Depends(require_owner)):
    if req.role not in ROLE_DEFAULT_PERMISSIONS:
        raise HTTPException(status_code=400, detail="Invalid role")
    login_id = req.login_id.strip().lower()
    if not login_id:
        raise HTTPException(status_code=400, detail="login_id required")
    if await db.users.find_one({"login_id": login_id}):
        raise HTTPException(status_code=400, detail="Login ID already taken")
    if req.email and await db.users.find_one({"email": req.email.lower()}):
        raise HTTPException(status_code=400, detail="Email already registered")

    plain_password = req.password
    if req.generate_password or not plain_password:
        plain_password = _gen_password(req.role.capitalize() or req.full_name)

    perms = req.permissions if req.permissions is not None else default_permissions_for(req.role)
    # Validate provided permission keys
    invalid = [p for p in perms if p not in ALL_PERMISSION_KEYS]
    if invalid:
        raise HTTPException(status_code=400, detail=f"Unknown permissions: {invalid}")

    user = {
        "id": gen_id(),
        "full_name": req.full_name,
        "mobile": req.mobile or "",
        "email": (req.email or "").lower(),
        "login_id": login_id,
        "password_hash": hash_password(plain_password),
        "role": req.role,
        "permissions": perms,
        "status": req.status if req.status in ("Active", "Inactive") else "Active",
        "gym_id": "default",
        "created_by": current_user.get('user_id'),
        "created_at": now_iso(),
        "last_login": None,
    }
    await db.users.insert_one(user)
    user.pop('_id', None)
    user.pop('password_hash', None)
    # Return plaintext password ONCE so owner can copy/share
    return {"user": user, "generated_password": plain_password}

@api.put("/users/{user_id}")
async def update_user(user_id: str, req: UserManageUpdate, current_user: dict = Depends(require_owner)):
    existing = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not existing:
        raise HTTPException(status_code=404, detail="User not found")
    update: Dict[str, Any] = {}
    if req.full_name is not None: update["full_name"] = req.full_name
    if req.mobile is not None: update["mobile"] = req.mobile
    if req.email is not None: update["email"] = req.email.lower()
    if req.role is not None:
        if req.role not in ROLE_DEFAULT_PERMISSIONS:
            raise HTTPException(status_code=400, detail="Invalid role")
        update["role"] = req.role
    if req.permissions is not None:
        invalid = [p for p in req.permissions if p not in ALL_PERMISSION_KEYS]
        if invalid:
            raise HTTPException(status_code=400, detail=f"Unknown permissions: {invalid}")
        update["permissions"] = req.permissions
    if req.status is not None:
        if req.status not in ("Active", "Inactive"):
            raise HTTPException(status_code=400, detail="Status must be Active or Inactive")
        update["status"] = req.status

    if not update:
        raise HTTPException(status_code=400, detail="No fields to update")

    # Don't allow an owner to lock themselves out
    if user_id == current_user.get('user_id') and update.get('status') == 'Inactive':
        raise HTTPException(status_code=400, detail="Cannot deactivate your own owner account")

    await db.users.update_one({"id": user_id}, {"$set": update})
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return user

@api.patch("/users/{user_id}/status")
async def toggle_user_status(user_id: str, req: UserStatusUpdate, current_user: dict = Depends(require_owner)):
    if req.status not in ("Active", "Inactive"):
        raise HTTPException(status_code=400, detail="Status must be Active or Inactive")
    if user_id == current_user.get('user_id') and req.status == 'Inactive':
        raise HTTPException(status_code=400, detail="Cannot deactivate your own owner account")
    result = await db.users.update_one({"id": user_id}, {"$set": {"status": req.status}})
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="User not found")
    user = await db.users.find_one({"id": user_id}, {"_id": 0, "password_hash": 0})
    return user

@api.post("/users/{user_id}/reset-password")
async def reset_user_password(user_id: str, req: UserPasswordReset, current_user: dict = Depends(require_owner)):
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    new_pwd = req.new_password
    if req.generate or not new_pwd:
        new_pwd = _gen_password((user.get('full_name') or user.get('role') or 'GYM'))
    if len(new_pwd) < 6:
        raise HTTPException(status_code=400, detail="Password too short (min 6)")
    await db.users.update_one({"id": user_id}, {"$set": {"password_hash": hash_password(new_pwd), "password_reset_at": now_iso()}})
    return {"message": "Password reset", "new_password": new_pwd, "login_id": user.get('login_id')}

@api.delete("/users/{user_id}")
async def delete_user(user_id: str, current_user: dict = Depends(require_owner)):
    if user_id == current_user.get('user_id'):
        raise HTTPException(status_code=400, detail="Cannot delete your own account")
    user = await db.users.find_one({"id": user_id}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    # Refuse to delete last remaining owner
    if user.get('role') == 'owner':
        owner_count = await db.users.count_documents({"role": "owner"})
        if owner_count <= 1:
            raise HTTPException(status_code=400, detail="Cannot delete the last owner")
    await db.users.delete_one({"id": user_id})
    return {"message": "User deleted"}

@api.get("/users/login-logs")
async def list_login_logs(
    user_id: Optional[str] = None,
    success: Optional[bool] = None,
    limit: int = 100,
    current_user: dict = Depends(require_owner)
):
    query: Dict[str, Any] = {}
    if user_id:
        query["user_id"] = user_id
    if success is not None:
        query["success"] = success
    logs = await db.login_logs.find(query, {"_id": 0}).sort("at", -1).limit(min(limit, 500)).to_list(min(limit, 500))
    return logs

@api.post("/users/generate-password")
async def generate_password_preview(current_user: dict = Depends(require_owner), hint: Optional[str] = Query(None)):
    return {"password": _gen_password(hint)}


app.include_router(api)
app.mount("/api/uploads", StaticFiles(directory=str(UPLOADS_DIR)), name="uploads")

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
