#!/usr/bin/env python3
"""
Comprehensive Backend API Tests for GymPro System
Tests all 8 modules: Auth, Dashboard, Members, Body Progress, Expenses, Cash Flow, Staff, Notifications, Payments
"""

import requests
import sys
import json
from datetime import datetime, timedelta

class GymProAPITester:
    def __init__(self, base_url="https://gymdeploy-access.preview.emergentagent.com/api"):
        self.base_url = base_url
        self.token = None
        self.headers = {'Content-Type': 'application/json'}
        self.tests_run = 0
        self.tests_passed = 0
        self.failed_tests = []
        self.user_data = None
        
        # Test data storage
        self.created_member_id = None
        self.created_staff_id = None
        self.created_plan_id = None

    def log_test(self, name, success, details=None):
        """Log test result"""
        self.tests_run += 1
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} - {name}")
        
        if success:
            self.tests_passed += 1
        else:
            self.failed_tests.append({"test": name, "details": details})
            if details:
                print(f"   Error: {details}")

    def make_request(self, method, endpoint, expected_status=200, data=None, skip_auth=False):
        """Make API request with error handling"""
        url = f"{self.base_url}{endpoint}"
        headers = self.headers.copy()
        
        if self.token and not skip_auth:
            headers['Authorization'] = f'Bearer {self.token}'
        
        try:
            if method == 'GET':
                response = requests.get(url, headers=headers, timeout=10)
            elif method == 'POST':
                response = requests.post(url, json=data, headers=headers, timeout=10)
            elif method == 'PUT':
                response = requests.put(url, json=data, headers=headers, timeout=10)
            elif method == 'DELETE':
                response = requests.delete(url, headers=headers, timeout=10)
            
            success = response.status_code == expected_status
            result_data = None
            
            if response.headers.get('content-type', '').startswith('application/json'):
                try:
                    result_data = response.json()
                except:
                    result_data = {"error": "Invalid JSON response"}
            
            return success, response.status_code, result_data
            
        except requests.exceptions.RequestException as e:
            return False, 0, {"error": str(e)}

    def test_health_check(self):
        """Test basic API health"""
        print("\n🔍 Testing API Health...")
        success, status_code, data = self.make_request('GET', '/', skip_auth=True)
        self.log_test("API Health Check", success, f"Status: {status_code}")
        
        success, status_code, data = self.make_request('GET', '/health', skip_auth=True)
        self.log_test("API Health Endpoint", success, f"Status: {status_code}")

    def test_seed_data(self):
        """Test seed data creation"""
        print("\n🌱 Testing Seed Data...")
        success, status_code, data = self.make_request('POST', '/seed', skip_auth=True)
        
        if success and data:
            seeded = data.get('seeded', False)
            message = data.get('message', '')
            self.log_test("Seed Data Creation", success, f"Seeded: {seeded}, Message: {message}")
            if 'credentials' in data:
                print(f"   Available credentials: {data['credentials']}")
        else:
            self.log_test("Seed Data Creation", False, f"Status: {status_code}, Data: {data}")

    def test_authentication(self):
        """Test login functionality"""
        print("\n🔐 Testing Authentication...")
        
        # Test with valid credentials
        login_data = {"email": "owner@gympro.com", "password": "admin123"}
        success, status_code, data = self.make_request('POST', '/auth/login', 200, login_data, skip_auth=True)
        
        if success and data:
            self.token = data.get('access_token')
            self.user_data = data.get('user')
            self.log_test("Owner Login", success, f"Token received: {bool(self.token)}")
            
            if self.user_data:
                print(f"   Logged in as: {self.user_data.get('full_name')} ({self.user_data.get('role')})")
        else:
            self.log_test("Owner Login", False, f"Status: {status_code}, Data: {data}")
            return False
        
        # Test /auth/me endpoint
        success, status_code, data = self.make_request('GET', '/auth/me')
        self.log_test("Get Current User", success, f"Status: {status_code}")
        
        # Test invalid credentials
        invalid_data = {"email": "invalid@test.com", "password": "wrong"}
        success, status_code, data = self.make_request('POST', '/auth/login', 401, invalid_data, skip_auth=True)
        self.log_test("Invalid Login (Expected 401)", success, f"Status: {status_code}")
        
        return bool(self.token)

    def test_dashboard_endpoints(self):
        """Test dashboard KPIs and charts"""
        print("\n📊 Testing Dashboard...")
        
        # Test KPIs
        success, status_code, data = self.make_request('GET', '/dashboard/kpis')
        if success and data:
            kpi_fields = ['total_members', 'active_members', 'revenue_this_month', 'expenses_this_month']
            has_required_fields = all(field in data for field in kpi_fields)
            self.log_test("Dashboard KPIs", has_required_fields, f"Fields present: {has_required_fields}")
            print(f"   Total Members: {data.get('total_members', 0)}")
            print(f"   Revenue this month: Rs.{data.get('revenue_this_month', 0):,}")
        else:
            self.log_test("Dashboard KPIs", False, f"Status: {status_code}")
        
        # Test Charts
        success, status_code, data = self.make_request('GET', '/dashboard/charts')
        if success and data:
            chart_fields = ['revenue_trend', 'expense_breakdown', 'plan_distribution', 'expiring_members']
            has_charts = all(field in data for field in chart_fields)
            self.log_test("Dashboard Charts", has_charts, f"Charts present: {has_charts}")
            print(f"   Revenue trend entries: {len(data.get('revenue_trend', []))}")
            print(f"   Expiring members: {len(data.get('expiring_members', []))}")
        else:
            self.log_test("Dashboard Charts", False, f"Status: {status_code}")

    def test_membership_plans(self):
        """Test membership plan endpoints"""
        print("\n📋 Testing Membership Plans...")
        
        # Get plans
        success, status_code, data = self.make_request('GET', '/membership-plans')
        if success and data:
            plans = data if isinstance(data, list) else []
            self.log_test("Get Membership Plans", success, f"Found {len(plans)} plans")
            if plans:
                print(f"   Sample plan: {plans[0].get('name')} - Rs.{plans[0].get('price', 0)}")
                self.created_plan_id = plans[0].get('id')
        else:
            self.log_test("Get Membership Plans", False, f"Status: {status_code}")

    def test_members_endpoints(self):
        """Test member management"""
        print("\n👥 Testing Members Management...")
        
        # List members
        success, status_code, data = self.make_request('GET', '/members')
        if success and data:
            members = data.get('members', [])
            total = data.get('total', 0)
            self.log_test("List Members", success, f"Total: {total}, Listed: {len(members)}")
            if members:
                print(f"   Sample member: {members[0].get('full_name')} ({members[0].get('membership_status')})")
        else:
            self.log_test("List Members", False, f"Status: {status_code}")
        
        # Create new member
        if self.created_plan_id:
            new_member = {
                "full_name": f"Test Member {datetime.now().strftime('%H%M%S')}",
                "mobile_number": f"9999{datetime.now().strftime('%H%M%S')}",
                "email": f"testmember{datetime.now().strftime('%H%M%S')}@test.com",
                "gender": "Male",
                "membership_plan_id": self.created_plan_id
            }
            
            success, status_code, data = self.make_request('POST', '/members', 200, new_member)
            if success and data:
                self.created_member_id = data.get('id')
                self.log_test("Create Member", success, f"Created member ID: {self.created_member_id}")
                print(f"   Created: {data.get('full_name')} with status {data.get('membership_status')}")
            else:
                self.log_test("Create Member", False, f"Status: {status_code}, Data: {data}")
        
        # Get member details
        if self.created_member_id:
            success, status_code, data = self.make_request('GET', f'/members/{self.created_member_id}')
            self.log_test("Get Member Details", success, f"Status: {status_code}")

    def test_body_progress(self):
        """Test body progress tracking"""
        print("\n💪 Testing Body Progress...")
        
        if not self.created_member_id:
            print("   Skipping - No member ID available")
            return
        
        # Get existing progress
        success, status_code, data = self.make_request('GET', f'/members/{self.created_member_id}/progress')
        entries = data if success and isinstance(data, list) else []
        self.log_test("Get Body Progress", success, f"Found {len(entries)} entries")
        
        # Add progress entry
        progress_data = {
            "weight": 75.5,
            "height": 175,
            "body_fat_percentage": 15.2,
            "chest": 95.0,
            "waist": 80.0,
            "notes": "Test progress entry"
        }
        
        success, status_code, data = self.make_request('POST', f'/members/{self.created_member_id}/progress', 200, progress_data)
        if success and data:
            self.log_test("Add Progress Entry", success, f"BMI calculated: {data.get('bmi')}")
        else:
            self.log_test("Add Progress Entry", False, f"Status: {status_code}")

    def test_expenses(self):
        """Test expense management"""
        print("\n💰 Testing Expenses...")
        
        # List expenses
        success, status_code, data = self.make_request('GET', '/expenses')
        if success and data:
            expenses = data.get('expenses', [])
            total = data.get('total', 0)
            self.log_test("List Expenses", success, f"Total: {total}, Listed: {len(expenses)}")
        else:
            self.log_test("List Expenses", False, f"Status: {status_code}")
        
        # Create expense
        expense_data = {
            "date": datetime.now().strftime('%Y-%m-%d'),
            "category": "Equipment Purchase",
            "description": "Test equipment expense",
            "amount": 5000.0,
            "payment_method": "Cash"
        }
        
        success, status_code, data = self.make_request('POST', '/expenses', 200, expense_data)
        if success and data:
            expense_id = data.get('id')
            self.log_test("Create Expense", success, f"Created expense ID: {expense_id}")
            print(f"   Created: {data.get('description')} - Rs.{data.get('amount')}")
        else:
            self.log_test("Create Expense", False, f"Status: {status_code}")

    def test_cash_flow(self):
        """Test cash flow management"""
        print("\n💸 Testing Cash Flow...")
        
        # Get account balances
        success, status_code, data = self.make_request('GET', '/cash-flow/balances')
        if success and data:
            self.log_test("Get Account Balances", success, f"Accounts: {len(data)}")
            for account, balance_info in data.items():
                print(f"   {account}: Rs.{balance_info.get('balance', 0):,}")
        else:
            self.log_test("Get Account Balances", False, f"Status: {status_code}")
        
        # List transactions
        success, status_code, data = self.make_request('GET', '/cash-flow')
        if success and data:
            transactions = data.get('transactions', [])
            self.log_test("List Cash Flow", success, f"Transactions: {len(transactions)}")
        else:
            self.log_test("List Cash Flow", False, f"Status: {status_code}")

    def test_staff_management(self):
        """Test staff management"""
        print("\n👔 Testing Staff Management...")
        
        # List staff
        success, status_code, data = self.make_request('GET', '/staff')
        if success and isinstance(data, list):
            self.log_test("List Staff", success, f"Staff count: {len(data)}")
            if data:
                print(f"   Sample staff: {data[0].get('full_name')} ({data[0].get('role')})")
        else:
            self.log_test("List Staff", False, f"Status: {status_code}")
        
        # Create staff member
        staff_data = {
            "full_name": f"Test Staff {datetime.now().strftime('%H%M%S')}",
            "mobile_number": f"8888{datetime.now().strftime('%H%M%S')}",
            "role": "Trainer",
            "base_salary": 25000.0
        }
        
        success, status_code, data = self.make_request('POST', '/staff', 200, staff_data)
        if success and data:
            self.created_staff_id = data.get('id')
            self.log_test("Create Staff", success, f"Created staff ID: {self.created_staff_id}")
        else:
            self.log_test("Create Staff", False, f"Status: {status_code}")
        
        # Test attendance if staff created
        if self.created_staff_id:
            attendance_data = {
                "date": datetime.now().strftime('%Y-%m-%d'),
                "status": "Present"
            }
            success, status_code, data = self.make_request('POST', f'/staff/{self.created_staff_id}/attendance', 200, attendance_data)
            self.log_test("Mark Attendance", success, f"Status: {status_code}")

    def test_notifications(self):
        """Test notification system (mocked)"""
        print("\n📱 Testing Notifications...")
        
        # List notifications
        success, status_code, data = self.make_request('GET', '/notifications')
        if success and data:
            notifications = data.get('notifications', [])
            self.log_test("List Notifications", success, f"Notifications: {len(notifications)}")
        else:
            self.log_test("List Notifications", False, f"Status: {status_code}")
        
        # Send notification (mocked)
        if self.created_member_id:
            notif_data = {
                "recipient_id": self.created_member_id,
                "recipient_type": "member",
                "template": "membership_expiry_reminder",
                "message": "Test notification"
            }
            
            success, status_code, data = self.make_request('POST', '/notifications/send', 200, notif_data)
            if success and data:
                status = data.get('status', '')
                self.log_test("Send Notification (Mocked)", success, f"Status: {status}")
                print(f"   Sent to: {data.get('recipient_name')} - {data.get('message')}")
            else:
                self.log_test("Send Notification (Mocked)", False, f"Status: {status_code}")

    def test_payments(self):
        """Test payment recording (manual)"""
        print("\n💳 Testing Payments...")
        
        # List payments
        success, status_code, data = self.make_request('GET', '/payments')
        if success and data:
            payments = data.get('payments', [])
            self.log_test("List Payments", success, f"Payments: {len(payments)}")
        else:
            self.log_test("List Payments", False, f"Status: {status_code}")
        
        # Record payment
        if self.created_member_id and self.created_plan_id:
            payment_data = {
                "member_id": self.created_member_id,
                "amount": 1500.0,
                "method": "Cash",
                "plan_id": self.created_plan_id,
                "notes": "Test payment"
            }
            
            success, status_code, data = self.make_request('POST', '/payments', 200, payment_data)
            if success and data:
                self.log_test("Record Payment", success, f"Payment ID: {data.get('id')}")
                print(f"   Recorded: Rs.{data.get('amount')} via {data.get('method')}")
            else:
                self.log_test("Record Payment", False, f"Status: {status_code}")

    def test_settings(self):
        """Test settings endpoints (Phase 2)"""
        print("\n⚙️ Testing Settings (Phase 2)...")
        
        # Get settings
        success, status_code, data = self.make_request('GET', '/settings')
        if success and data:
            has_required = all(k in data for k in ['gym_name', 'theme', 'whatsapp', 'razorpay'])
            self.log_test("Get Settings", has_required, f"Has required fields: {has_required}")
            print(f"   Gym Name: {data.get('gym_name')}")
            print(f"   WhatsApp configured: {data.get('whatsapp', {}).get('configured', False)}")
            print(f"   Razorpay configured: {data.get('razorpay', {}).get('configured', False)}")
        else:
            self.log_test("Get Settings", False, f"Status: {status_code}")
        
        # Update profile
        profile_data = {
            "gym_name": "GymPro Test Gym",
            "logo_url": "https://example.com/logo.png",
            "currency": "INR"
        }
        success, status_code, data = self.make_request('PUT', '/settings/profile', 200, profile_data)
        self.log_test("Update Profile Settings", success, f"Status: {status_code}")
        
        # Update theme
        theme_data = {
            "primary_color": "#F97316",
            "accent_color": "#3B82F6"
        }
        success, status_code, data = self.make_request('PUT', '/settings/theme', 200, theme_data)
        self.log_test("Update Theme Settings", success, f"Status: {status_code}")

    def test_ad_campaigns(self):
        """Test ad campaigns endpoints (Phase 2)"""
        print("\n📢 Testing Ad Campaigns (Phase 2)...")
        
        # List campaigns
        success, status_code, data = self.make_request('GET', '/ad-campaigns')
        if success and isinstance(data, list):
            self.log_test("List Ad Campaigns", success, f"Campaigns: {len(data)}")
        else:
            self.log_test("List Ad Campaigns", False, f"Status: {status_code}")
        
        # Create campaign
        campaign_data = {
            "name": f"Test Campaign {datetime.now().strftime('%H%M%S')}",
            "platform": "Google Ads",
            "start_date": datetime.now().strftime('%Y-%m-%d'),
            "budget": 10000.0,
            "spend": 5000.0,
            "leads_generated": 50,
            "conversions": 10
        }
        
        success, status_code, data = self.make_request('POST', '/ad-campaigns', 200, campaign_data)
        if success and data:
            campaign_id = data.get('id')
            self.log_test("Create Ad Campaign", success, f"Campaign ID: {campaign_id}")
            print(f"   Created: {data.get('name')} - Budget: Rs.{data.get('budget')}")
            
            # Update campaign
            update_data = {**campaign_data, "spend": 6000.0, "conversions": 12}
            success, status_code, data = self.make_request('PUT', f'/ad-campaigns/{campaign_id}', 200, update_data)
            self.log_test("Update Ad Campaign", success, f"Status: {status_code}")
            
            # Delete campaign
            success, status_code, data = self.make_request('DELETE', f'/ad-campaigns/{campaign_id}', 200)
            self.log_test("Delete Ad Campaign", success, f"Status: {status_code}")
        else:
            self.log_test("Create Ad Campaign", False, f"Status: {status_code}")

    def test_member_checkin(self):
        """Test member check-in/out endpoints (Phase 2)"""
        print("\n🚪 Testing Member Check-In/Out (Phase 2)...")
        
        if not self.created_member_id:
            print("   Skipping - No member ID available")
            return
        
        # Check-in member
        success, status_code, data = self.make_request('POST', f'/members/{self.created_member_id}/check-in', 200)
        if success and data:
            self.log_test("Member Check-In", success, f"Checked in at: {data.get('check_in')}")
        else:
            self.log_test("Member Check-In", False, f"Status: {status_code}, Data: {data}")
        
        # Get attendance list
        success, status_code, data = self.make_request('GET', '/member-attendance')
        if success and data:
            entries = data.get('entries', [])
            self.log_test("Get Member Attendance", success, f"Entries: {len(entries)}")
        else:
            self.log_test("Get Member Attendance", False, f"Status: {status_code}")
        
        # Check-out member
        success, status_code, data = self.make_request('POST', f'/members/{self.created_member_id}/check-out', 200)
        if success and data:
            self.log_test("Member Check-Out", success, f"Checked out at: {data.get('check_out')}")
        else:
            self.log_test("Member Check-Out", False, f"Status: {status_code}")

    def test_gym_utilization(self):
        """Test gym utilization endpoint (Phase 2)"""
        print("\n📊 Testing Gym Utilization (Phase 2)...")
        
        success, status_code, data = self.make_request('GET', '/gym-utilization')
        if success and data:
            has_fields = all(k in data for k in ['currently_present', 'total_visits_today', 'active_members', 'utilization_pct'])
            self.log_test("Get Gym Utilization", has_fields, f"Has required fields: {has_fields}")
            print(f"   Currently present: {data.get('currently_present')}")
            print(f"   Total visits today: {data.get('total_visits_today')}")
            print(f"   Utilization: {data.get('utilization_pct')}%")
        else:
            self.log_test("Get Gym Utilization", False, f"Status: {status_code}")

    def test_referrals(self):
        """Test referral tracking endpoints (Phase 2)"""
        print("\n🎁 Testing Referrals (Phase 2)...")
        
        if not self.created_member_id:
            print("   Skipping - No member ID available")
            return
        
        # List referrals
        success, status_code, data = self.make_request('GET', '/referrals')
        if success and isinstance(data, list):
            self.log_test("List Referrals", success, f"Referrals: {len(data)}")
        else:
            self.log_test("List Referrals", False, f"Status: {status_code}")
        
        # Create referral
        referral_data = {
            "referrer_member_id": self.created_member_id,
            "referred_name": f"Referred Person {datetime.now().strftime('%H%M%S')}",
            "referred_phone": f"7777{datetime.now().strftime('%H%M%S')}"
        }
        
        success, status_code, data = self.make_request('POST', '/referrals', 200, referral_data)
        if success and data:
            referral_id = data.get('id')
            self.log_test("Create Referral", success, f"Referral ID: {referral_id}")
            print(f"   Created: {data.get('referred_name')} referred by {data.get('referrer_name')}")
            
            # Convert referral
            success, status_code, data = self.make_request('PUT', f'/referrals/{referral_id}/convert?member_id=test_member', 200)
            if success and data:
                self.log_test("Convert Referral", success, f"Status: {data.get('status')}")
            else:
                self.log_test("Convert Referral", False, f"Status: {status_code}")
        else:
            self.log_test("Create Referral", False, f"Status: {status_code}")

    def run_all_tests(self):
        """Run comprehensive test suite"""
        print("🚀 Starting GymPro Backend API Tests...")
        print(f"📡 Testing against: {self.base_url}")
        
        # Run tests in order
        self.test_health_check()
        self.test_seed_data()
        
        if not self.test_authentication():
            print("\n❌ Authentication failed - stopping tests")
            return False
        
        self.test_dashboard_endpoints()
        self.test_membership_plans()
        self.test_members_endpoints()
        self.test_body_progress()
        self.test_expenses()
        self.test_cash_flow()
        self.test_staff_management()
        self.test_notifications()
        self.test_payments()
        
        # Phase 2 tests
        print("\n" + "="*50)
        print("🆕 PHASE 2 FEATURES TESTING")
        print("="*50)
        self.test_settings()
        self.test_ad_campaigns()
        self.test_member_checkin()
        self.test_gym_utilization()
        self.test_referrals()
        
        # Print summary
        self.print_summary()
        return self.tests_passed == self.tests_run

    def print_summary(self):
        """Print test results summary"""
        print(f"\n📊 TEST RESULTS SUMMARY")
        print(f"{'='*50}")
        print(f"Total Tests: {self.tests_run}")
        print(f"Passed: {self.tests_passed}")
        print(f"Failed: {len(self.failed_tests)}")
        print(f"Success Rate: {(self.tests_passed/self.tests_run*100):.1f}%" if self.tests_run > 0 else "0%")
        
        if self.failed_tests:
            print(f"\n❌ FAILED TESTS:")
            for fail in self.failed_tests:
                print(f"   • {fail['test']}: {fail['details']}")
        
        print(f"\n{'='*50}")


def main():
    """Run the test suite"""
    tester = GymProAPITester()
    success = tester.run_all_tests()
    return 0 if success else 1


if __name__ == "__main__":
    exit_code = main()
    sys.exit(exit_code)