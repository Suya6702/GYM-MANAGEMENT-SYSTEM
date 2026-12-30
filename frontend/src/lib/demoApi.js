// Client-side demo data & in-memory API adapter for backend-free showcase mode.
// Activated automatically whenever REACT_APP_BACKEND_URL is not configured.

const DAY_MS = 24 * 60 * 60 * 1000;
const fmtDate = (d) => d.toISOString().split('T')[0];
const fmtMonth = (d) =>
  d.toLocaleString('en-US', { month: 'short', year: 'numeric' });
const daysAgo = (n) => new Date(Date.now() - n * DAY_MS);
const daysAhead = (n) => new Date(Date.now() + n * DAY_MS);
const makeId = (prefix) =>
  `${prefix}-${Math.random().toString(36).slice(2, 10)}`;

export const DEMO_USER = {
  id: 'user-owner',
  email: 'owner@gympro.com',
  full_name: 'Rajesh Kumar',
  role: 'owner',
};

const DEMO_USERS = [
  DEMO_USER,
  { id: 'user-manager', email: 'manager@gympro.com', full_name: 'Priya Sharma', role: 'manager' },
  { id: 'user-trainer', email: 'trainer@gympro.com', full_name: 'Vikram Singh', role: 'trainer' },
  { id: 'user-desk', email: 'desk@gympro.com', full_name: 'Anita Patel', role: 'front_desk' },
];

function createInitialStore() {
  const today = new Date();
  const todayStr = fmtDate(today);
  const currentMonth = todayStr.slice(0, 7);

  const plans = [
    { id: 'plan-monthly', name: 'Monthly', duration_days: 30, price: 1500, features: 'Gym access, Locker', is_active: true },
    { id: 'plan-quarterly', name: 'Quarterly', duration_days: 90, price: 4000, features: 'Gym access, Locker, 1 PT session/week', is_active: true },
    { id: 'plan-half', name: 'Half-Yearly', duration_days: 180, price: 7000, features: 'Gym access, Locker, 2 PT sessions/week', is_active: true },
    { id: 'plan-annual', name: 'Annual', duration_days: 365, price: 12000, features: 'Full access, Locker, Unlimited PT, Diet plan', is_active: true },
  ];

  const memberSeed = [
    ['Amit Verma', 'M', '9876543210', 'plan-quarterly', 88, 2, 'Active'],
    ['Sneha Gupta', 'F', '9876543211', 'plan-monthly', 26, 4, 'Active'],
    ['Rohit Mehta', 'M', '9876543212', 'plan-half', 175, 5, 'Active'],
    ['Kavita Joshi', 'F', '9876543213', 'plan-monthly', 34, -4, 'Expired'],
    ['Arjun Reddy', 'M', '9876543214', 'plan-quarterly', 97, -7, 'Expired'],
    ['Neha Agarwal', 'F', '9876543215', 'plan-annual', 110, 255, 'Active'],
    ['Sanjay Patel', 'M', '9876543216', 'plan-quarterly', 35, 55, 'Active'],
    ['Pooja Nair', 'F', '9876543217', 'plan-half', 60, 120, 'Active'],
    ['Deepak Chauhan', 'M', '9876543218', 'plan-annual', 150, 215, 'Active'],
    ['Ritika Malhotra', 'F', '9876543219', 'plan-monthly', 10, 20, 'Active'],
    ['Karan Kapoor', 'M', '9876543220', 'plan-quarterly', 18, 72, 'Active'],
    ['Divya Rao', 'F', '9876543221', 'plan-half', 42, 138, 'Active'],
    ['Manish Tiwari', 'M', '9876543222', 'plan-monthly', 5, 25, 'Active'],
    ['Swati Kulkarni', 'F', '9876543223', 'plan-annual', 90, 275, 'Active'],
    ['Vishal Yadav', 'M', '9876543224', 'plan-quarterly', 12, 78, 'Active'],
  ];

  const members = memberSeed.map(([name, gender, phone, planId, startAgo, endDelta, status], i) => {
    const plan = plans.find((p) => p.id === planId);
    const joinDaysAgo = i >= 11 ? (i - 10) * 3 : 60 + i * 18;
    return {
      id: `mem-${i + 1}`,
      full_name: name,
      mobile_number: phone,
      email: `${name.split(' ')[0].toLowerCase()}@email.com`,
      gender,
      date_of_birth: `199${i % 9}-0${(i % 9) + 1}-${10 + (i % 18)}`,
      membership_plan_id: plan.id,
      plan_name: plan.name,
      membership_start_date: fmtDate(daysAgo(startAgo)),
      membership_end_date: endDelta >= 0 ? fmtDate(daysAhead(endDelta)) : fmtDate(daysAgo(-endDelta)),
      membership_status: status,
      assigned_trainer_id: i % 3 === 0 ? 'staff-2' : 'staff-1',
      emergency_contact: `98765${10000 + i * 137}`,
      join_date: fmtDate(daysAgo(joinDaysAgo)),
      is_deleted: false,
      created_at: daysAgo(joinDaysAgo).toISOString(),
    };
  });

  const methods = ['UPI', 'Cash', 'Card', 'Bank Transfer'];
  const payments = [];
  // Current month + historical 5 months
  const monthlyPaymentAmounts = [
    [4000, 1500, 7000, 12000, 4000, 1500, 12000, 4000],
    [12000, 7000, 4000, 1500, 7000, 4000, 4000],
    [7000, 4000, 4000, 1500, 12000, 4000],
    [4000, 7000, 1500, 12000, 7000, 4000, 1500],
    [12000, 7000, 4000, 4000, 1500, 7000, 4000, 1500],
    [12000, 7000, 4000, 4000, 1500, 7000, 12000],
  ];
  monthlyPaymentAmounts.forEach((amts, idx) => {
    const monthsBack = 5 - idx;
    amts.forEach((amount, j) => {
      const member = members[(idx * 3 + j) % members.length];
      const dt = new Date(today.getFullYear(), today.getMonth() - monthsBack, Math.min(2 + j * 3, 27));
      const method = methods[(idx + j) % methods.length];
      const plan = plans.find((p) => p.price === amount) || plans[0];
      payments.push({
        id: `pay-${idx}-${j}`,
        member_id: member.id,
        member_name: member.full_name,
        amount,
        method,
        plan_id: plan.id,
        status: 'completed',
        date: fmtDate(dt),
        notes: `${plan.name} membership renewal`,
        created_at: dt.toISOString(),
      });
    });
  });

  const expenses = [
    { id: 'exp-1', date: fmtDate(daysAgo(2)), category: 'Gym Operations', description: 'Electricity & water bill', amount: 8500, payment_method: 'Bank Transfer', vendor_name: 'Metro Electric', notes: '' },
    { id: 'exp-2', date: fmtDate(daysAgo(5)), category: 'Advertising & Marketing', description: 'Instagram lead campaign', amount: 6500, payment_method: 'UPI', vendor_name: 'Digital Ads Co', notes: '' },
    { id: 'exp-3', date: fmtDate(daysAgo(8)), category: 'Equipment Purchase', description: 'Adjustable dumbbell rack', amount: 14500, payment_method: 'Bank Transfer', vendor_name: 'PowerFit Supplies', notes: '' },
    { id: 'exp-4', date: fmtDate(daysAgo(11)), category: 'Supplements & Retail', description: 'Whey protein restock', amount: 5200, payment_method: 'Cash', vendor_name: 'NutriPro Wholesale', notes: '' },
    { id: 'exp-5', date: fmtDate(daysAgo(14)), category: 'Software & Subscriptions', description: 'Billing & WhatsApp tools', amount: 1900, payment_method: 'Card', vendor_name: 'SaaS Suite', notes: '' },
    { id: 'exp-6', date: fmtDate(daysAgo(20)), category: 'Miscellaneous', description: 'Cleaning supplies & towels', amount: 2400, payment_method: 'Cash', vendor_name: 'CleanPro Services', notes: '' },
    { id: 'exp-7', date: fmtDate(daysAgo(38)), category: 'Gym Operations', description: 'Monthly facility rent', amount: 18000, payment_method: 'Bank Transfer', vendor_name: 'Skyline Properties', notes: '' },
    { id: 'exp-8', date: fmtDate(daysAgo(44)), category: 'Equipment Purchase', description: 'Treadmill belt servicing', amount: 4800, payment_method: 'UPI', vendor_name: 'PowerFit Supplies', notes: '' },
  ];

  const cashFlow = [
    ...payments.slice(-14).map((p) => ({
      id: `cf-p-${p.id}`,
      type: `Member Payment (${p.method})`,
      direction: 'IN',
      amount: p.amount,
      account: p.method === 'Cash' ? 'Cash Safe' : p.method === 'UPI' ? 'UPI/Digital' : 'Bank Account',
      description: `Payment: ${p.member_name}`,
      reference_id: p.id,
      date: p.date,
      created_at: p.created_at,
    })),
    ...expenses.map((e) => ({
      id: `cf-e-${e.id}`,
      type: 'Expense Payment',
      direction: 'OUT',
      amount: e.amount,
      account: e.payment_method === 'Cash' ? 'Cash Safe' : e.payment_method === 'UPI' ? 'UPI/Digital' : 'Bank Account',
      description: `Expense: ${e.description}`,
      reference_id: e.id,
      date: e.date,
      created_at: `${e.date}T10:00:00Z`,
    })),
    {
      id: 'cf-w-1',
      type: 'Owner Withdrawal',
      direction: 'OUT',
      amount: 15000,
      account: 'Cash Safe',
      description: 'Monthly owner draw',
      reference_id: null,
      date: fmtDate(daysAgo(12)),
      created_at: daysAgo(12).toISOString(),
    },
  ].sort((a, b) => (a.date < b.date ? 1 : -1));

  const staff = [
    { id: 'staff-1', full_name: 'Vikram Singh', mobile_number: '9988776655', email: 'vikram@gympro.com', role: 'Trainer', date_of_joining: '2024-01-15', employment_type: 'Full-time', base_salary: 25000, salary_day: 1, status: 'Active' },
    { id: 'staff-2', full_name: 'Meera Nair', mobile_number: '9988776656', email: 'meera@gympro.com', role: 'Trainer', date_of_joining: '2024-06-01', employment_type: 'Full-time', base_salary: 22000, salary_day: 1, status: 'Active' },
    { id: 'staff-3', full_name: 'Anita Patel', mobile_number: '9988776657', email: 'anita@gympro.com', role: 'Front Desk', date_of_joining: '2024-03-10', employment_type: 'Full-time', base_salary: 18000, salary_day: 1, status: 'Active' },
    { id: 'staff-4', full_name: 'Raju Kumar', mobile_number: '9988776658', email: 'raju@gympro.com', role: 'Cleaner', date_of_joining: '2024-02-01', employment_type: 'Part-time', base_salary: 12000, salary_day: 5, status: 'Active' },
  ];

  const staffAttendance = [];
  staff.forEach((s, si) => {
    const days = Math.min(today.getDate(), 24);
    for (let d = 1; d <= days; d++) {
      const dt = new Date(today.getFullYear(), today.getMonth(), d);
      if (dt.getDay() === 0) continue;
      const st = (d + si) % 11 === 0 ? 'Absent' : (d + si) % 9 === 0 ? 'Half-day' : 'Present';
      staffAttendance.push({
        id: `satt-${s.id}-${d}`,
        staff_id: s.id,
        date: fmtDate(dt),
        status: st,
      });
    }
  });

  const advances = [
    { id: 'adv-1', staff_id: 'staff-1', amount: 3000, reason: 'Medical expense', date: fmtDate(daysAgo(9)), deducted: false },
    { id: 'adv-2', staff_id: 'staff-3', amount: 2000, reason: 'Personal advance', date: fmtDate(daysAgo(14)), deducted: false },
  ];

  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevMonth = fmtDate(prevMonthDate).slice(0, 7);
  const salaryRecords = staff.map((s) => ({
    id: `sal-${s.id}`,
    staff_id: s.id,
    month: prevMonth,
    base_salary: s.base_salary,
    effective_days: 25,
    computed_salary: Math.round((s.base_salary / 26) * 25),
    total_advances: 0,
    net_payable: Math.round((s.base_salary / 26) * 25),
    status: 'Paid',
    disbursed_at: fmtDate(new Date(today.getFullYear(), today.getMonth(), 2)),
  }));

  const bodyProgress = {};
  members.slice(0, 6).forEach((m, i) => {
    const baseW = 72 + i * 3.5;
    const height = 165 + (i % 4) * 5;
    bodyProgress[m.id] = [0, 1, 2, 3, 4].map((w) => {
      const weight = Number((baseW - w * 0.7).toFixed(1));
      const bmi = Number((weight / (height / 100) ** 2).toFixed(1));
      return {
        id: `prog-${m.id}-${w}`,
        member_id: m.id,
        date: fmtDate(daysAgo((4 - w) * 7)),
        weight,
        height,
        bmi,
        body_fat_percentage: Number((22 - w * 0.5 + (i % 3)).toFixed(1)),
        chest: Number((94 + w * 0.4 + i).toFixed(1)),
        waist: Number((84 - w * 0.6 + (i % 4)).toFixed(1)),
        hips: Number((96 - w * 0.3).toFixed(1)),
        left_bicep: Number((33 + w * 0.25).toFixed(1)),
        right_bicep: Number((33.2 + w * 0.25).toFixed(1)),
        left_thigh: Number((54 + w * 0.2).toFixed(1)),
        right_thigh: Number((54.1 + w * 0.2).toFixed(1)),
        shoulders: Number((112 + w * 0.35).toFixed(1)),
        notes: w === 4 ? 'Strong consistency this week' : '',
      };
    });
  });

  const notifications = members.slice(0, 5).map((m, i) => ({
    id: `notif-${i + 1}`,
    recipient_id: m.id,
    recipient_name: m.full_name,
    recipient_type: 'member',
    template: i < 3 ? 'membership_expiry_reminder' : 'welcome_message',
    message:
      i < 3
        ? `Hi ${m.full_name}, your ${m.plan_name} membership is expiring soon. Renew today to avoid interruption!`
        : `Welcome to GymPro, ${m.full_name}! Your fitness journey starts now.`,
    status: 'Sent (Demo)',
    sent_at: daysAgo(i).toISOString(),
    delivery_status: 'Delivered (Demo)',
  }));

  const adCampaigns = [
    {
      id: 'camp-1',
      name: 'New Year Transformation',
      platform: 'Instagram',
      start_date: fmtDate(daysAgo(28)),
      end_date: fmtDate(daysAhead(15)),
      budget: 25000,
      spend: 18400,
      leads_generated: 92,
      conversions: 24,
      status: 'Active',
      notes: 'Reels + local geo-targeting (5 km radius)',
    },
    {
      id: 'camp-2',
      name: 'Corporate Fitness Offer',
      platform: 'Google Ads',
      start_date: fmtDate(daysAgo(45)),
      end_date: fmtDate(daysAhead(5)),
      budget: 18000,
      spend: 12600,
      leads_generated: 54,
      conversions: 15,
      status: 'Active',
      notes: 'Search keywords: gym near me, personal trainer',
    },
    {
      id: 'camp-3',
      name: 'Refer & Save Launch',
      platform: 'Facebook',
      start_date: fmtDate(daysAgo(20)),
      end_date: fmtDate(daysAhead(25)),
      budget: 12000,
      spend: 7200,
      leads_generated: 40,
      conversions: 11,
      status: 'Active',
      notes: 'Retargeting past visitors',
    },
  ];

  const referrals = [
    { id: 'ref-1', referrer_member_id: 'mem-1', referrer_name: 'Amit Verma', referred_name: 'Siddharth Joshi', referred_phone: '9822110011', status: 'Converted', converted: true, converted_member_id: 'mem-13', date: fmtDate(daysAgo(14)) },
    { id: 'ref-2', referrer_member_id: 'mem-6', referrer_name: 'Neha Agarwal', referred_name: 'Tanvi Deshmukh', referred_phone: '9822110022', status: 'Pending', converted: false, converted_member_id: null, date: fmtDate(daysAgo(6)) },
    { id: 'ref-3', referrer_member_id: 'mem-9', referrer_name: 'Deepak Chauhan', referred_name: 'Nikhil Sharma', referred_phone: '9822110033', status: 'Pending', converted: false, converted_member_id: null, date: fmtDate(daysAgo(2)) },
  ];

  const memberAttendance = [
    { id: 'ma-1', member_id: 'mem-1', member_name: 'Amit Verma', date: todayStr, check_in: `${todayStr}T06:30:00Z`, check_out: `${todayStr}T07:45:00Z` },
    { id: 'ma-2', member_id: 'mem-6', member_name: 'Neha Agarwal', date: todayStr, check_in: `${todayStr}T07:10:00Z`, check_out: `${todayStr}T08:20:00Z` },
    { id: 'ma-3', member_id: 'mem-9', member_name: 'Deepak Chauhan', date: todayStr, check_in: `${todayStr}T08:05:00Z`, check_out: null },
    { id: 'ma-4', member_id: 'mem-11', member_name: 'Karan Kapoor', date: todayStr, check_in: `${todayStr}T17:15:00Z`, check_out: null },
    { id: 'ma-5', member_id: 'mem-14', member_name: 'Swati Kulkarni', date: todayStr, check_in: `${todayStr}T18:00:00Z`, check_out: null },
  ];

  const settings = {
    id: 'gym_settings',
    gym_name: 'GymPro Fitness',
    logo_url: '',
    banner_image_url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=1400&q=80',
    address: '42 MG Road, Indiranagar, Bengaluru',
    phone: '+91 98765 00000',
    email: 'hello@gympro.com',
    currency: 'INR',
    theme: { primary_color: '#F97316', accent_color: '#3B82F6', sidebar_color: '#18181B' },
    whatsapp: { phone_number_id: '', access_token: '', business_account_id: '', configured: false },
    razorpay: { key_id: '', key_secret: '', configured: false },
  };

  return {
    todayStr,
    currentMonth,
    plans,
    members,
    payments,
    expenses,
    cashFlow,
    staff,
    staffAttendance,
    advances,
    salaryRecords,
    bodyProgress,
    notifications,
    adCampaigns,
    referrals,
    memberAttendance,
    settings,
  };
}

let store = createInitialStore();

const ok = (data, status = 200, config = {}) => ({
  data,
  status,
  statusText: 'OK',
  headers: {},
  config,
});

const fail = (detail, status = 400, config = {}) => {
  const err = new Error(detail);
  err.response = { data: { detail }, status, statusText: 'Error', headers: {}, config };
  throw err;
};

function enrichCampaign(c) {
  return {
    ...c,
    cpa: c.conversions > 0 ? Number((c.spend / c.conversions).toFixed(2)) : 0,
    cpl: c.leads_generated > 0 ? Number((c.spend / c.leads_generated).toFixed(2)) : 0,
    conversion_rate: c.leads_generated > 0 ? Number(((c.conversions / c.leads_generated) * 100).toFixed(1)) : 0,
  };
}

function computeBalances() {
  const accounts = ['Cash Safe', 'Bank Account', 'UPI/Digital'];
  const balances = {};
  for (const acc of accounts) {
    const total_in = store.cashFlow
      .filter((t) => t.account === acc && t.direction === 'IN')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    const total_out = store.cashFlow
      .filter((t) => t.account === acc && t.direction === 'OUT')
      .reduce((s, t) => s + Number(t.amount || 0), 0);
    balances[acc] = { balance: total_in - total_out, total_in, total_out };
  }
  return balances;
}

export async function demoAdapter(config) {
  const method = (config.method || 'get').toLowerCase();
  const rawUrl = config.url || '';
  const [pathPart, qs] = rawUrl.split('?');
  const path = pathPart.replace(/^\/api/, '') || '/';
  const params = { ...(config.params || {}) };
  if (qs) {
    new URLSearchParams(qs).forEach((v, k) => {
      params[k] = v;
    });
  }
  let body = config.data;
  if (typeof body === 'string' && body) {
    try { body = JSON.parse(body); } catch {}
  }

  // Auth & Seed
  if (method === 'post' && path === '/auth/login') {
    const found = DEMO_USERS.find((u) => u.email === body?.email) || DEMO_USER;
    return ok({ access_token: 'demo-token', token_type: 'bearer', user: found }, 200, config);
  }
  if (method === 'get' && path === '/auth/me') return ok(DEMO_USER, 200, config);
  if (method === 'post' && path === '/seed') {
    store = createInitialStore();
    return ok({ message: 'Demo data ready', seeded: true }, 200, config);
  }

  // Settings
  if (method === 'get' && path === '/settings/public') {
    const { gym_name, logo_url, banner_image_url, theme, currency } = store.settings;
    return ok({ gym_name, logo_url, banner_image_url, theme, currency }, 200, config);
  }
  if (method === 'get' && path === '/settings') return ok(store.settings, 200, config);
  if (method === 'put' && path === '/settings/profile') {
    store.settings = { ...store.settings, ...body };
    return ok(store.settings, 200, config);
  }
  if (method === 'put' && path === '/settings/theme') {
    store.settings.theme = { ...store.settings.theme, ...body };
    return ok(store.settings, 200, config);
  }
  if (method === 'put' && path === '/settings/whatsapp') {
    store.settings.whatsapp = { ...store.settings.whatsapp, ...body, configured: Boolean(body?.phone_number_id) };
    return ok(store.settings, 200, config);
  }
  if (method === 'put' && path === '/settings/razorpay') {
    store.settings.razorpay = { ...store.settings.razorpay, ...body, configured: Boolean(body?.key_id) };
    return ok(store.settings, 200, config);
  }

  // Dashboard
  if (method === 'get' && path === '/dashboard/kpis') {
    const today = new Date();
    const todayStr = fmtDate(today);
    const monthStart = `${todayStr.slice(0, 7)}-01`;
    const nextWeek = fmtDate(daysAhead(7));
    const active = store.members.filter((m) => !m.is_deleted);
    const revenue = store.payments
      .filter((p) => p.date >= monthStart && p.status === 'completed')
      .reduce((s, p) => s + Number(p.amount || 0), 0);
    const expensesTotal = store.expenses
      .filter((e) => e.date >= monthStart)
      .reduce((s, e) => s + Number(e.amount || 0), 0);
    return ok({
      total_members: active.length,
      active_members: active.filter((m) => m.membership_status === 'Active').length,
      expiring_today: active.filter((m) => m.membership_end_date === todayStr).length,
      expired_not_renewed: active.filter((m) => m.membership_status === 'Expired').length,
      revenue_this_month: revenue,
      expenses_this_month: expensesTotal,
      net_cash_flow: revenue - expensesTotal,
      staff_count: store.staff.filter((s) => s.status === 'Active').length,
      new_members_month: active.filter((m) => m.join_date >= monthStart).length,
      expiring_soon: active.filter((m) => m.membership_status === 'Active' && m.membership_end_date >= todayStr && m.membership_end_date <= nextWeek).length,
    }, 200, config);
  }
  if (method === 'get' && path === '/dashboard/charts') {
    const today = new Date();
    const revenue_trend = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(today.getFullYear(), today.getMonth() - i, 1);
      const prefix = fmtDate(d).slice(0, 7);
      const rev = store.payments
        .filter((p) => p.date.startsWith(prefix) && p.status === 'completed')
        .reduce((s, p) => s + Number(p.amount || 0), 0);
      revenue_trend.push({ month: fmtMonth(d), revenue: rev });
    }
    const catMap = {};
    store.expenses.forEach((e) => { catMap[e.category] = (catMap[e.category] || 0) + Number(e.amount || 0); });
    const expense_breakdown = Object.entries(catMap)
      .map(([category, amount]) => ({ category, amount }))
      .sort((a, b) => b.amount - a.amount);

    const planMap = {};
    store.members.filter((m) => !m.is_deleted).forEach((m) => {
      const k = m.plan_name || 'No Plan';
      planMap[k] = (planMap[k] || 0) + 1;
    });
    const plan_distribution = Object.entries(planMap)
      .map(([plan, count]) => ({ plan, count }))
      .sort((a, b) => b.count - a.count);

    const nextWeek = fmtDate(daysAhead(7));
    const expiring_members = store.members
      .filter((m) => !m.is_deleted && m.membership_end_date <= nextWeek)
      .sort((a, b) => (a.membership_end_date > b.membership_end_date ? 1 : -1));

    return ok({ revenue_trend, expense_breakdown, plan_distribution, expiring_members }, 200, config);
  }

  // Plans
  if (method === 'get' && path === '/membership-plans') return ok(store.plans, 200, config);

  // Members
  if (method === 'get' && path === '/members') {
    let list = store.members.filter((m) => !m.is_deleted);
    if (params.search) {
      const q = String(params.search).toLowerCase();
      list = list.filter((m) => m.full_name.toLowerCase().includes(q) || m.mobile_number.includes(q));
    }
    if (params.status && params.status !== 'all') {
      list = list.filter((m) => m.membership_status === params.status);
    }
    return ok({ members: list, total: list.length, page: 1, limit: Number(params.limit || 50) }, 200, config);
  }
  if (method === 'post' && path === '/members') {
    const plan = store.plans.find((p) => p.id === body?.membership_plan_id);
    const start = body?.membership_start_date || fmtDate(new Date());
    const endDate = new Date(start);
    endDate.setDate(endDate.getDate() + (plan?.duration_days || 30));
    const member = {
      id: makeId('mem'),
      ...body,
      plan_name: plan?.name || 'Monthly',
      membership_start_date: start,
      membership_end_date: fmtDate(endDate),
      membership_status: 'Active',
      join_date: fmtDate(new Date()),
      is_deleted: false,
      created_at: new Date().toISOString(),
    };
    store.members.unshift(member);
    return ok(member, 201, config);
  }
  const memberProgMatch = path.match(/^\/members\/([^/]+)\/progress$/);
  if (memberProgMatch) {
    const id = memberProgMatch[1];
    if (method === 'get') return ok(store.bodyProgress[id] || [], 200, config);
    if (method === 'post') {
      const w = Number(body?.weight || 0);
      const h = Number(body?.height || 0);
      const bmi = w && h ? Number((w / (h / 100) ** 2).toFixed(1)) : null;
      const entry = { id: makeId('prog'), member_id: id, date: fmtDate(new Date()), ...body, bmi };
      store.bodyProgress[id] = [...(store.bodyProgress[id] || []), entry];
      return ok(entry, 201, config);
    }
  }
  const checkInMatch = path.match(/^\/members\/([^/]+)\/(check-in|check-out)$/);
  if (checkInMatch && method === 'post') {
    const [, id, action] = checkInMatch;
    const todayStr = fmtDate(new Date());
    const member = store.members.find((m) => m.id === id);
    if (!member) fail('Member not found', 404, config);
    if (action === 'check-in') {
      const exists = store.memberAttendance.find((a) => a.member_id === id && a.date === todayStr && !a.check_out);
      if (exists) fail('Already checked in today', 400, config);
      const entry = {
        id: makeId('ma'),
        member_id: id,
        member_name: member.full_name,
        date: todayStr,
        check_in: new Date().toISOString(),
        check_out: null,
      };
      store.memberAttendance.unshift(entry);
      return ok(entry, 201, config);
    } else {
      const entry = store.memberAttendance.find((a) => a.member_id === id && a.date === todayStr && !a.check_out);
      if (!entry) fail('No active check-in found', 400, config);
      entry.check_out = new Date().toISOString();
      return ok(entry, 200, config);
    }
  }
  const memberIdMatch = path.match(/^\/members\/([^/]+)$/);
  if (memberIdMatch && method === 'get') {
    const m = store.members.find((x) => x.id === memberIdMatch[1]);
    if (!m) fail('Member not found', 404, config);
    return ok(m, 200, config);
  }

  // Member attendance & utilization
  if (method === 'get' && path === '/member-attendance') {
    const queryDate = params.date || fmtDate(new Date());
    const entries = store.memberAttendance.filter((a) => a.date === queryDate);
    return ok({ date: queryDate, entries, total: entries.length }, 200, config);
  }
  if (method === 'get' && path === '/gym-utilization') {
    const todayStr = fmtDate(new Date());
    const entries = store.memberAttendance.filter((a) => a.date === todayStr);
    const checkedIn = entries.filter((a) => !a.check_out).length;
    const activeMembers = store.members.filter((m) => !m.is_deleted && m.membership_status === 'Active').length;
    const hourly = {};
    entries.forEach((e) => {
      const h = (e.check_in || '').slice(11, 13) || '08';
      hourly[h] = (hourly[h] || 0) + 1;
    });
    const hourly_distribution = Object.entries(hourly)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([h, count]) => ({ hour: `${h}:00`, count }));
    return ok({
      currently_present: checkedIn,
      total_visits_today: entries.length,
      active_members: activeMembers,
      utilization_pct: Number(((entries.length / Math.max(activeMembers, 1)) * 100).toFixed(1)),
      hourly_distribution,
    }, 200, config);
  }

  // Expenses
  if (method === 'get' && path === '/expenses') {
    let list = [...store.expenses];
    if (params.category && params.category !== 'all') {
      list = list.filter((e) => e.category === params.category);
    }
    return ok({ expenses: list, total: list.length, page: 1 }, 200, config);
  }
  if (method === 'post' && path === '/expenses') {
    const exp = { id: makeId('exp'), ...body, amount: Number(body?.amount || 0), created_at: new Date().toISOString() };
    store.expenses.unshift(exp);
    store.cashFlow.unshift({
      id: makeId('cf'),
      type: 'Expense Payment',
      direction: 'OUT',
      amount: exp.amount,
      account: exp.payment_method === 'Cash' ? 'Cash Safe' : exp.payment_method === 'UPI' ? 'UPI/Digital' : 'Bank Account',
      description: `Expense: ${exp.description}`,
      reference_id: exp.id,
      date: exp.date,
    });
    return ok(exp, 201, config);
  }
  const expIdMatch = path.match(/^\/expenses\/([^/]+)$/);
  if (expIdMatch && method === 'delete') {
    store.expenses = store.expenses.filter((e) => e.id !== expIdMatch[1]);
    return ok({ message: 'Expense deleted' }, 200, config);
  }

  // Cash flow
  if (method === 'get' && path === '/cash-flow/balances') return ok(computeBalances(), 200, config);
  if (method === 'get' && path === '/cash-flow') {
    let list = [...store.cashFlow];
    if (params.direction && params.direction !== 'all') list = list.filter((t) => t.direction === params.direction);
    if (params.account && params.account !== 'all') list = list.filter((t) => t.account === params.account);
    return ok({ transactions: list, total: list.length, page: 1 }, 200, config);
  }
  if (method === 'post' && path === '/cash-flow') {
    const tx = { id: makeId('cf'), ...body, amount: Number(body?.amount || 0), date: fmtDate(new Date()), created_at: new Date().toISOString() };
    store.cashFlow.unshift(tx);
    return ok(tx, 201, config);
  }

  // Payments
  if (method === 'get' && path === '/payments') {
    let list = [...store.payments].sort((a, b) => (a.date < b.date ? 1 : -1));
    if (params.member_id) list = list.filter((p) => p.member_id === params.member_id);
    return ok({ payments: list, total: list.length, page: 1 }, 200, config);
  }
  if (method === 'post' && path === '/payments') {
    const member = store.members.find((m) => m.id === body?.member_id);
    const p = {
      id: makeId('pay'),
      ...body,
      member_name: member?.full_name || 'Member',
      amount: Number(body?.amount || 0),
      status: 'completed',
      date: fmtDate(new Date()),
      created_at: new Date().toISOString(),
    };
    store.payments.unshift(p);
    store.cashFlow.unshift({
      id: makeId('cf'),
      type: `Member Payment (${p.method})`,
      direction: 'IN',
      amount: p.amount,
      account: p.method === 'Cash' ? 'Cash Safe' : p.method === 'UPI' ? 'UPI/Digital' : 'Bank Account',
      description: `Payment: ${p.member_name}`,
      reference_id: p.id,
      date: p.date,
    });
    return ok(p, 201, config);
  }

  // Staff
  if (method === 'get' && path === '/staff') return ok(store.staff, 200, config);
  if (method === 'post' && path === '/staff') {
    const s = { id: makeId('staff'), ...body, status: 'Active' };
    store.staff.unshift(s);
    return ok(s, 201, config);
  }
  const staffAttMatch = path.match(/^\/staff\/([^/]+)\/attendance$/);
  if (staffAttMatch) {
    const sid = staffAttMatch[1];
    if (method === 'get') {
      const m = params.month || store.currentMonth;
      return ok(store.staffAttendance.filter((a) => a.staff_id === sid && a.date.startsWith(m)), 200, config);
    }
    if (method === 'post') {
      const existing = store.staffAttendance.find((a) => a.staff_id === sid && a.date === body?.date);
      if (existing) { existing.status = body.status; return ok(existing, 200, config); }
      const entry = { id: makeId('satt'), staff_id: sid, date: body?.date, status: body?.status };
      store.staffAttendance.push(entry);
      return ok(entry, 201, config);
    }
  }
  const staffAdvMatch = path.match(/^\/staff\/([^/]+)\/advances$/);
  if (staffAdvMatch) {
    const sid = staffAdvMatch[1];
    if (method === 'get') return ok(store.advances.filter((a) => a.staff_id === sid), 200, config);
    if (method === 'post') {
      const adv = { id: makeId('adv'), staff_id: sid, amount: Number(body?.amount || 0), reason: body?.reason || '', date: fmtDate(new Date()), deducted: false };
      store.advances.unshift(adv);
      return ok(adv, 201, config);
    }
  }
  const staffSalCompMatch = path.match(/^\/staff\/([^/]+)\/salary\/compute$/);
  if (staffSalCompMatch && method === 'get') {
    const sid = staffSalCompMatch[1];
    const staffObj = store.staff.find((s) => s.id === sid);
    const month = params.month || store.currentMonth;
    const att = store.staffAttendance.filter((a) => a.staff_id === sid && a.date.startsWith(month));
    const present_days = att.filter((a) => a.status === 'Present').length;
    const half_days = att.filter((a) => a.status === 'Half-day').length;
    const effective_days = present_days + half_days * 0.5;
    const working_days = 26;
    const computed_salary = Number(((staffObj.base_salary / working_days) * effective_days).toFixed(2));
    const advs = store.advances.filter((a) => a.staff_id === sid && a.date.startsWith(month) && !a.deducted);
    const total_advances = advs.reduce((s, a) => s + a.amount, 0);
    return ok({
      staff_id: sid,
      staff_name: staffObj.full_name,
      month,
      base_salary: staffObj.base_salary,
      working_days,
      present_days,
      half_days,
      effective_days,
      computed_salary,
      total_advances,
      advances_detail: advs,
      net_payable: Number((computed_salary - total_advances).toFixed(2)),
    }, 200, config);
  }
  const staffSalDisbMatch = path.match(/^\/staff\/([^/]+)\/salary\/disburse$/);
  if (staffSalDisbMatch && method === 'post') {
    const sid = staffSalDisbMatch[1];
    const staffObj = store.staff.find((s) => s.id === sid);
    const month = params.month || store.currentMonth;
    const rec = {
      id: makeId('sal'),
      staff_id: sid,
      month,
      base_salary: staffObj.base_salary,
      effective_days: 22,
      computed_salary: staffObj.base_salary,
      total_advances: 0,
      net_payable: staffObj.base_salary,
      status: 'Paid',
      disbursed_at: fmtDate(new Date()),
    };
    store.salaryRecords.unshift(rec);
    return ok(rec, 201, config);
  }
  const staffSalRecMatch = path.match(/^\/staff\/([^/]+)\/salary-records$/);
  if (staffSalRecMatch && method === 'get') {
    return ok(store.salaryRecords.filter((r) => r.staff_id === staffSalRecMatch[1]), 200, config);
  }
  const staffIdMatch = path.match(/^\/staff\/([^/]+)$/);
  if (staffIdMatch && method === 'get') {
    const s = store.staff.find((x) => x.id === staffIdMatch[1]);
    if (!s) fail('Staff not found', 404, config);
    return ok(s, 200, config);
  }

  // Notifications
  if (method === 'get' && path === '/notifications') {
    return ok({ notifications: store.notifications, total: store.notifications.length, page: 1 }, 200, config);
  }
  if (method === 'post' && path === '/notifications/send') {
    const member = store.members.find((m) => m.id === body?.recipient_id);
    const log = {
      id: makeId('notif'),
      ...body,
      recipient_name: member?.full_name || 'Recipient',
      message: body?.message || `Simulated ${body?.template} notification`,
      status: 'Sent (Demo)',
      sent_at: new Date().toISOString(),
      delivery_status: 'Delivered (Demo)',
    };
    store.notifications.unshift(log);
    return ok(log, 201, config);
  }

  // Ad campaigns
  if (method === 'get' && path === '/ad-campaigns') {
    return ok(store.adCampaigns.map(enrichCampaign), 200, config);
  }
  if (method === 'post' && path === '/ad-campaigns') {
    const c = { id: makeId('camp'), ...body, status: 'Active' };
    store.adCampaigns.unshift(c);
    return ok(enrichCampaign(c), 201, config);
  }
  const campIdMatch = path.match(/^\/ad-campaigns\/([^/]+)$/);
  if (campIdMatch) {
    const cid = campIdMatch[1];
    if (method === 'put') {
      const idx = store.adCampaigns.findIndex((c) => c.id === cid);
      if (idx === -1) fail('Campaign not found', 404, config);
      store.adCampaigns[idx] = { ...store.adCampaigns[idx], ...body };
      return ok(enrichCampaign(store.adCampaigns[idx]), 200, config);
    }
    if (method === 'delete') {
      store.adCampaigns = store.adCampaigns.filter((c) => c.id !== cid);
      return ok({ message: 'Campaign deleted' }, 200, config);
    }
  }

  // Referrals
  if (method === 'get' && path === '/referrals') return ok(store.referrals, 200, config);
  if (method === 'post' && path === '/referrals') {
    const referrer = store.members.find((m) => m.id === body?.referrer_member_id);
    const ref = {
      id: makeId('ref'),
      ...body,
      referrer_name: referrer?.full_name || 'Member',
      status: 'Pending',
      converted: false,
      converted_member_id: null,
      date: fmtDate(new Date()),
    };
    store.referrals.unshift(ref);
    return ok(ref, 201, config);
  }
  const refConvMatch = path.match(/^\/referrals\/([^/]+)\/convert$/);
  if (refConvMatch && method === 'put') {
    const ref = store.referrals.find((r) => r.id === refConvMatch[1]);
    if (!ref) fail('Referral not found', 404, config);
    ref.status = 'Converted';
    ref.converted = true;
    ref.converted_member_id = params.member_id || 'manual';
    return ok(ref, 200, config);
  }

  return ok({}, 200, config);
}
