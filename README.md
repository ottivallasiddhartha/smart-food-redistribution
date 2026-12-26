# Smart Food Redistribution & Reward System

> **A Full-Stack Digital Platform for Redistributing Safe Surplus Food with Smart Matching, Role-Based Dashboards, and Verified Impact Rewards.**

---

## 1. Project Overview

The **Smart Food Redistribution and Reward System** is an end-to-end web platform designed to eliminate edible food waste by connecting commercial food donors (caterers, restaurants, supermarkets) with partner recipient organizations (shelters, community kitchens, food banks), supported by volunteer couriers and governed by administrators.

### Core Philosophy
- **Food Safety First:** Mandatory safety certifications before publication; automated expiration cutoffs.
- **Privacy Protection:** Donor contact details and pickup instructions remain masked until requests are approved.
- **Algorithmic Transparency:** Surplus food items are ranked through a configurable, multi-factor **Smart Match Score** heuristic (availability window, proximity, quantity fit, category, timing).
- **Verified Recognition:** Non-hardcoded, admin-configurable reward points automatically awarded to participants upon verified handover completion, backed by an immutable administrative audit log.

---

## 2. Technology Stack

### Frontend
- **Framework:** React 18, Vite
- **Routing:** React Router v6
- **Styling:** Tailwind CSS (custom eco-sustainability color scheme), PostCSS, Autoprefixer
- **Icons:** Lucide React & React Icons
- **Data Visualizations:** Recharts (responsive bar and donut charts)
- **HTTP Client:** Axios with JWT bearer interceptors and automated 401 handling

### Backend
- **Runtime:** Node.js, Express.js
- **Architecture:** RESTful API with MVC pattern
- **Security:** Helmet headers, CORS policies, Express-rate-limit protection on authentication routes
- **Authentication:** JSON Web Tokens (JWT) with bcrypt password hashing
- **Validation:** express-validator schema rules for requests, listings, and configurations
- **Logging:** Morgan and central error handling with production safe responses

### Database & ORM
- **Database:** MongoDB
- **ODM:** Mongoose 8
- **Zero-Friction Dev Fallback:** Integrated embedded in-memory MongoDB server (`mongodb-memory-server`) allowing instant zero-configuration development and automated testing if an external MongoDB instance is not configured.

---

## 3. Project Structure

```
smart-food-redistribution/
│
├── client/                               # React + Vite Frontend
│   ├── public/
│   ├── src/
│   │   ├── components/                   # Reusable UI components
│   │   │   ├── Navbar.jsx                # Brand navigation, notifications, role switcher
│   │   │   ├── Footer.jsx                # Food safety disclaimer, platform links
│   │   │   ├── FoodCard.jsx              # Surplus card with countdown & smart match
│   │   │   ├── SmartMatchBadge.jsx       # Transparent breakdown modal
│   │   │   ├── StatCard.jsx              # Dashboard KPI cards
│   │   │   ├── StatusBadge.jsx           # Normalized color-coded status badges
│   │   │   ├── Modal.jsx                 # Accessible dialog modal
│   │   │   ├── ConfirmDialog.jsx         # Action confirmation modal
│   │   │   ├── LoadingSpinner.jsx        # Async loading indicators
│   │   │   └── EmptyState.jsx            # Fallback zero-data states
│   │   ├── pages/                        # View pages
│   │   │   ├── LandingPage.jsx           # Hero, live DB metrics, workflow steps
│   │   │   ├── AboutPage.jsx             # Mission, UN SDG alignment, food safety
│   │   │   ├── HowItWorksPage.jsx        # Step-by-step role guides
│   │   │   ├── LoginPage.jsx             # Auth form + One-click demo fillers
│   │   │   ├── RegisterPage.jsx          # Role-based multi-step registration
│   │   │   ├── FoodDiscoveryPage.jsx     # Multi-faceted search & filter
│   │   │   ├── FoodDetailsPage.jsx       # Full food details & request modal
│   │   │   ├── ProfilePage.jsx           # Profile & organization editor
│   │   │   ├── NotificationsPage.jsx     # User alerts & read state management
│   │   │   ├── RewardsPage.jsx           # Points balance, tier badges & history
│   │   │   ├── HistoryPage.jsx           # Completed redistributions archive
│   │   │   ├── UnauthorizedPage.jsx      # 403 Forbidden page
│   │   │   ├── donor/                    # Donor Dashboard Suite
│   │   │   │   ├── DonorDashboard.jsx    # Metrics, charts, incoming alerts
│   │   │   │   ├── DonorListings.jsx     # Food inventory management
│   │   │   │   ├── CreateListing.jsx     # Food creation + safety checkbox
│   │   │   │   ├── EditListing.jsx       # Update listings
│   │   │   │   └── DonorRequests.jsx     # Approve, reject & confirm handover
│   │   │   ├── recipient/                # Recipient Dashboard Suite
│   │   │   │   ├── RecipientDashboard.jsx# Metrics & active requests
│   │   │   │   └── RecipientRequests.jsx # Pickups & confirm collection
│   │   │   ├── volunteer/                # Volunteer Dashboard Suite
│   │   │   │   ├── VolunteerDashboard.jsx# Metrics & missions
│   │   │   │   └── VolunteerTasks.jsx    # Claim pickup tasks & support
│   │   │   └── admin/                    # Admin Management Suite
│   │   │       ├── AdminDashboard.jsx    # 9 KPIs & system analytics charts
│   │   │       ├── AdminUsers.jsx        # User activation, suspension & role updates
│   │   │       ├── AdminListings.jsx     # Content & food safety moderation
│   │   │       ├── AdminRequests.jsx     # Pipeline tracking
│   │   │       ├── AdminRedistributions.jsx# Handover logs & verification codes
│   │   │       ├── AdminRewards.jsx      # Points disbursements & reversals
│   │   │       ├── AdminRewardRules.jsx  # Configurable rules engine
│   │   │       ├── AdminAnalytics.jsx    # Empirical metrics & diversion rates
│   │   │       ├── AdminAuditLogs.jsx    # Security audit trail
│   │   │       └── AdminSettings.jsx     # Smart match weights tuning
│   │   ├── layouts/
│   │   │   └── DashboardLayout.jsx       # Role-specific sidebar & mobile drawer
│   │   ├── context/
│   │   │   ├── AuthContext.jsx           # JWT session, user state, role guards
│   │   │   └── NotificationContext.jsx   # Real-time alert polling & unread badge
│   │   ├── services/
│   │   │   └── api.js                    # Axios instance with interceptors
│   │   ├── App.jsx                       # Main router & role guards
│   │   ├── main.jsx                      # React DOM render
│   │   └── index.css                     # Tailwind base styles & custom scrollbars
│   ├── vite.config.js                    # Vite configuration with /api proxy
│   ├── tailwind.config.js                # Custom emerald brand palette
│   ├── postcss.config.js
│   └── package.json
│
├── server/                               # Node.js + Express Backend
│   ├── config/
│   │   └── db.js                         # MongoDB connection + in-memory fallback
│   ├── controllers/                      # Request handlers
│   │   ├── authController.js
│   │   ├── userController.js
│   │   ├── foodController.js
│   │   ├── requestController.js
│   │   ├── redistributionController.js
│   │   ├── rewardController.js
│   │   ├── adminController.js
│   │   └── notificationController.js
│   ├── middleware/                       # Middleware
│   │   ├── auth.js                       # JWT verification & role authorization
│   │   ├── validation.js                 # express-validator schemas
│   │   └── errorHandler.js               # Central error handling
│   ├── models/                           # Mongoose data models
│   │   ├── User.js
│   │   ├── FoodListing.js
│   │   ├── FoodRequest.js
│   │   ├── Redistribution.js
│   │   ├── Reward.js
│   │   ├── RewardRule.js
│   │   ├── Notification.js
│   │   ├── AdminLog.js
│   │   └── SystemSetting.js
│   ├── routes/                           # API routes
│   │   ├── authRoutes.js
│   │   ├── userRoutes.js
│   │   ├── foodRoutes.js
│   │   ├── requestRoutes.js
│   │   ├── redistributionRoutes.js
│   │   ├── rewardRoutes.js
│   │   ├── adminRoutes.js
│   │   └── notificationRoutes.js
│   ├── services/                         # Business logic services
│   │   ├── matchingService.js            # Smart match calculation & breakdown
│   │   ├── rewardService.js              # Rules, duplicate check & milestones
│   │   ├── notificationService.js        # In-app notifications
│   │   └── auditService.js               # Administrative audit logger
│   ├── seed/
│   │   └── seed.js                       # Demo environment database seeder
│   ├── tests/
│   │   └── run-tests.js                  # 11-step automated unit & integration tests
│   ├── app.js                            # Express app configuration
│   ├── server.js                         # HTTP server bootstrap
│   ├── .env                              # Server environment variables
│   └── package.json
│
├── .env.example                          # Environment template
├── .gitignore                            # Git ignore rules
├── package.json                          # Monorepo orchestration scripts
└── README.md                             # Comprehensive project documentation
```

---

## 4. User Roles & Capabilities

| Capability / Action | Donor | Recipient | Volunteer | Administrator |
|---|:---:|:---:|:---:|:---:|
| Register & Authenticate | ✅ | ✅ | ✅ | ✅ |
| Create & Manage Surplus Listings | ✅ | ❌ | ❌ | ✅ |
| Declare Mandatory Food Safety | ✅ | ❌ | ❌ | ✅ |
| Browse & Search Food with Smart Match | ✅ | ✅ | ✅ | ✅ |
| Submit Portioned Food Requests | ❌ | ✅ | ❌ | ✅ |
| Approve / Reject Food Requests | ✅ | ❌ | ❌ | ✅ |
| Confirm Food Collection | ❌ | ✅ | ✅ | ✅ |
| Confirm Handover & Complete Transfer | ✅ | ❌ | ❌ | ✅ |
| Claim Delivery Transport Tasks | ❌ | ❌ | ✅ | ✅ |
| Earn Configured Reward Points | ✅ (+10) | ✅ (+10) | ✅ (+5) | N/A |
| View Milestone Progression | ✅ | ✅ | ✅ | ✅ |
| In-App Notification Alerts | ✅ | ✅ | ✅ | ✅ |
| Manage User Accounts & Statuses | ❌ | ❌ | ❌ | ✅ |
| Moderate Listings Across Catalog | ❌ | ❌ | ❌ | ✅ |
| Configure Reward Rules & Reverse Rewards | ❌ | ❌ | ❌ | ✅ |
| Tune Smart Match Algorithm Weights | ❌ | ❌ | ❌ | ✅ |
| Inspect Security Audit Logs | ❌ | ❌ | ❌ | ✅ |

---

## 5. Smart Matching Algorithm

The Smart Match Score is a transparent coordination heuristic that ranks food listings based on 5 configurable criteria. It is displayed as a percentage match (e.g. `92% Match`) with a detailed breakdown modal.

### Mathematical Formula
$$\text{SmartMatchScore} = \sum (\text{Ratio}_i \times \text{Weight}_i)$$

Where standard default weights are configured in `SystemSetting`:
1. **Availability Window ($W = 30\%$):** Evaluates time remaining until `availableUntil`. Over 6 hours: 100% ratio; 3-6 hours: 85%; 1-3 hours: 65%; <1 hour: 35%; Expired: 0%.
2. **Location & Proximity ($W = 25\%$):** Evaluates geographic coordinates using the Haversine distance formula or city locality matching. <3 km: 100%; 3-10 km: 85%; 10-25 km: 65%; >25 km: 40%.
3. **Quantity Compatibility ($W = 20\%$):** Evaluates standard community batch sizing (10–100 portions: 100%; >100 bulk: 85%; 3–9 portions: 75%; 1–2 portions: 60%).
4. **Food Category Priority ($W = 15\%$):** Evaluates recipient dietary preferences and nutritious staples (Cooked Meals, Groceries, Vegetables).
5. **Preparation Timing & Freshness ($W = 10\%$):** Evaluates listing creation age. <2 hours: 100%; <6 hours: 85%; <24 hours: 70%.

*Note: Weights can be tuned by administrators in `/admin/settings` provided their total equals exactly 100%.*

---

## 6. Configurable Reward System

Points are dynamically awarded through active `RewardRule` records stored in the database:
- `COMPLETED_DONATION`: Awarded to Donor upon completion (Default: **10 points**).
- `SUCCESSFUL_REDISTRIBUTION`: Awarded to Recipient upon verified pickup (Default: **10 points**).
- `VOLUNTEER_SUPPORT`: Awarded to Volunteer courier upon confirmed transport support (Default: **5 points**).
- `MILESTONE_100`: Bonus awarded upon crossing 100 lifetime points (Default: **25 bonus points**).

### Safeguards
- **Duplicate Prevention:** MongoDB compound index and query checks prevent duplicate rewards for the same user, redistribution transaction, and rule key.
- **Administrative Reversal:** Administrators can reverse rewards with a mandatory written justification. Reversals deduct points from the user balance and log to `AdminLog`.

---

## 7. Development Credentials (Demo Only)

All demo accounts share the development password:
```
DemoPassword123!
```

| Role | Email | Organization Name | Purpose |
|---|---|---|---|
| **Administrator** | `admin@example.com` | Smart Food Authority | Governance, audits, rule tuning |
| **Food Donor** | `donor@example.com` | City Harvest Catering Co. | Surplus meal publishing, request approval |
| **Recipient** | `recipient@example.com` | Hope Community Care | Food discovery, requests, pickups |
| **Volunteer** | `volunteer@example.com` | Green Dispatch Collective | Delivery transport coordination |

*On the `/login` page, convenient single-click autofill buttons are available for all four roles.*

---

## 8. Installation & Setup Guide

### Prerequisites
- **Node.js:** v18.0.0 or higher
- **npm:** v9.0.0 or higher
- *(Optional)* Local MongoDB or MongoDB Atlas URI (If not provided, the embedded MongoDB server starts automatically).

### Step 1: Install Dependencies
From the project root:
```bash
# Install backend dependencies
cd server
npm install

# Install frontend dependencies
cd ../client
npm install
```

### Step 2: Environment Configuration
Create `server/.env` (or use the included defaults):
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
JWT_SECRET=super_secret_jwt_key_for_smart_food_redistribution_2026
# Leave MONGO_URI blank to use zero-config embedded MongoDB, or provide your URI:
MONGO_URI=
```

### Step 3: Seed the Database
Populate demo users, default reward rules, system settings, sample food listings, and audit logs:
```bash
cd server
npm run seed
```

### Step 4: Run the Application
In terminal 1 (Backend Server):
```bash
cd server
npm start
# Server runs on http://localhost:5000
```

In terminal 2 (Frontend Client):
```bash
cd client
npm run dev
# Client runs on http://localhost:5173
```

---

## 9. Automated Testing Suite

The backend includes an automated test script covering all 11 core functional modules:
```bash
cd server
npm test
```

### Test Coverage Results
```
======================================================
🧪 RUNNING COMPREHENSIVE AUTOMATED TESTS FOR SMART FOOD
======================================================
  ✅ PASS: 1. User Registration (Donor, Recipient, Admin)
  ✅ PASS: 2. User Login and Profile Fetch
  ✅ PASS: 3. Role-Based Authorization Restrictions
  ✅ PASS: 4. Create Food Listing with Safety Acknowledgement
  ✅ PASS: 5. Search Food & Calculate Smart Match Score
  ✅ PASS: 6. Create Food Request with Quantity Validation
  ✅ PASS: 7. Approve Food Request & Create Redistribution Transaction
  ✅ PASS: 8. Confirm Collection, Handover & Automated Rewards Disbursement
  ✅ PASS: 9. Duplicate Reward Prevention Check
  ✅ PASS: 10. Expired Food Listing Rejection
  ✅ PASS: 11. Admin Analytics, User Management & Audit Logging
======================================================
🏁 TEST SUMMARY: 11 Passed, 0 Failed
🎉 ALL BACKEND UNIT AND INTEGRATION TESTS PASSED!
```

---

## 10. Complete 20-Step End-to-End Demo Workflow

To demonstrate the full project during a live presentation:

1. **Step 1:** Navigate to `http://localhost:5173/login`. Click **Donor** demo autofill and sign in (`donor@example.com`).
2. **Step 2:** Click **+ Add Food Listing**. Fill in:
   - Food Name: `Vegetable Rice`
   - Category: `Cooked Meals`
   - Quantity: `20 Meals`
   - Window: `8 hours`
   - Check the **Mandatory Food Safety Certification** checkbox. Click **Publish Food Listing**.
3. **Step 3:** Click the profile icon in the top right and click **Sign Out**.
4. **Step 4:** Navigate to `/login`. Click **Recipient** demo autofill (`recipient@example.com`) and sign in.
5. **Step 5:** Navigate to **Find Food** (`/food`).
6. **Step 6:** In the search bar, type `Vegetable Rice`. Notice the dynamic **Smart Match Score** badge.
7. **Step 7:** Click **View Details & Request** on the card. View the transparent algorithmic score breakdown.
8. **Step 8:** Click **Request Surplus Portions**, enter `5 Meals`, and click **Confirm Request**.
9. **Step 9:** Click **Sign Out**.
10. **Step 10:** Log in as **Donor** (`donor@example.com`).
11. **Step 11:** Navigate to **Food Requests** (`/donor/requests`).
12. **Step 12:** Review the request for 5 meals from Hope Community Care. Click **Approve & Schedule Handover**.
13. **Step 13:** Sign out and log in as **Recipient** (`recipient@example.com`). Inspect the **Notification Bell** (alert badge received).
14. **Step 14:** In **My Requests**, view the generated **Handover Verification Code** and click **Confirm Food Collection**.
15. **Step 15:** Log back in as **Donor** (`donor@example.com`). Go to **Food Requests** -> **Active Handovers**.
16. **Step 16:** Click **Confirm Handover Complete**. Status transitions to `COMPLETED`.
17. **Step 17:** Reward points are automatically awarded (+10 pts to donor, +10 pts to recipient) based on database rules!
18. **Step 18:** Notice the top-right points badge increments immediately.
19. **Step 19:** Navigate to **History** (`/history`) to view the permanent completion entry.
20. **Step 20:** Sign in as **Admin** (`admin@example.com`). Open **System Overview** (`/admin/dashboard`) to see updated transaction charts, inspect **Reward Transactions** (`/admin/rewards`), and verify the tamper-evident log in **Audit Logs** (`/admin/audit-logs`).

---

## 11. REST API Specification

### Authentication
- `POST /api/auth/register` - Create user account (donor, recipient, volunteer, admin)
- `POST /api/auth/login` - Authenticate user & receive JWT token
- `GET /api/auth/me` - Get current session profile *(Protected)*
- `POST /api/auth/logout` - Invalidate session

### Food Donor Government ID Verification
- Donor registration accepts a government ID type and a JPEG, PNG, or WebP document image (maximum 5 MB); full ID numbers are not collected. Donors should mask all but the last four Aadhaar digits before uploading.
- `POST /api/government-id/me` - Submit or resubmit a donor ID document *(Donor; multipart fields `governmentIdType` and `governmentIdDocument`)*
- `GET /api/admin/donor-verifications?status=Pending` - List donor verification submissions without document bytes *(Admin)*
- `GET /api/admin/donor-verifications/:id/document` - Retrieve an ID image through an authenticated, non-cacheable admin endpoint *(Admin only; never a public static URL)*
- `PUT /api/admin/donor-verifications/:id` - Approve or reject a submission; rejection requires a reason *(Admin)*
- Donors must have an `Approved` verification status before `POST /api/food`; admins retain their existing access.

### User Profiles
- `GET /api/users/profile` - Fetch profile details with role statistics *(Protected)*
- `PUT /api/users/profile` - Update profile, organization data, and preferences *(Protected)*

### Food Surplus Listings
- `GET /api/food` - Search & filter food listings with smart matching scores
- `GET /api/food/:id` - View single listing with privacy masking and breakdown
- `POST /api/food` - Create new surplus listing with safety acknowledgement *(Donor, Admin)*
- `PUT /api/food/:id` - Update existing listing *(Owner Donor, Admin)*
- `DELETE /api/food/:id` - Cancel listing and revoke pending requests *(Owner Donor, Admin)*

### Food Requests
- `GET /api/requests` - List user-relevant requests *(Protected)*
- `GET /api/requests/weekly-usage` - View this recipient's current India-time weekly usage and request history *(Recipient)*
- `GET /api/requests/:id` - View request details *(Protected)*
- `POST /api/requests` - Submit request for surplus portions *(Recipient, Admin)*
- `PUT /api/requests/:id/approve` - Approve request & create redistribution *(Donor, Admin)*
- `PUT /api/requests/:id/reject` - Decline request with reason *(Donor, Admin)*
- `PUT /api/requests/:id/cancel` - Cancel pending request *(Recipient, Admin)*

### Redistribution & Handover
- `GET /api/redistributions` - View scheduled/completed handovers *(Protected)*
- `GET /api/redistributions/:id` - View transaction details & verification code *(Protected)*
- `PUT /api/redistributions/:id/accept-task` - Claim delivery transport *(Volunteer, Admin)*
- `PUT /api/redistributions/:id/collect` - Confirm pickup/collection *(Recipient, Volunteer, Admin)*
- `PUT /api/redistributions/:id/complete` - Confirm handover & disburse reward points *(Donor, Admin)*

### Reward System
- `GET /api/rewards` - View current points, tier badges, and milestone progress *(Protected)*
- `GET /api/rewards/history` - Paginated reward audit history *(Protected)*

### Administration & Governance
- `GET /api/admin/dashboard` - 9 KPI summary metrics and Recharts visualizations *(Admin)*
- `GET /api/admin/weekly-requests` - View all recipient limits, current-week usage, reached limits, and request history *(Admin)*
- `PUT /api/admin/weekly-requests/:id/limit` - Set an individual recipient's weekly request limit (whole number, 0-1000) *(Admin)*
- `GET /api/admin/analytics` - Empirical database analytics & diversion indicator *(Admin)*
- `GET /api/admin/users` - Directory search and role/status filtering *(Admin)*
- `PUT /api/admin/users/:id/status` - Activate or suspend user account *(Admin)*
- `PUT /api/admin/users/:id/role` - Update user role privileges *(Admin)*
- `GET /api/admin/listings` - Platform-wide listings moderation *(Admin)*
- `PUT /api/admin/listings/:id/moderate` - Cancel inappropriate listing *(Admin)*
- `GET /api/admin/requests` - Pipeline tracking *(Admin)*
- `GET /api/admin/redistributions` - Handover transaction monitoring *(Admin)*
- `GET /api/admin/rewards` - View all point disbursements *(Admin)*
- `PUT /api/admin/rewards/:id/reverse` - Reverse reward transaction with audit log *(Admin)*
- `GET /api/admin/reward-rules` - View active reward rules *(Admin)*
- `POST /api/admin/reward-rules` - Create new reward rule *(Admin)*
- `PUT /api/admin/reward-rules/:id` - Edit rule points or toggle active state *(Admin)*
- `DELETE /api/admin/reward-rules/:id` - Delete custom rule *(Admin)*
- `GET /api/admin/audit-logs` - Inspect tamper-evident security audit logs *(Admin)*
- `GET /api/admin/settings` - Retrieve global settings & match weights *(Admin)*
- `PUT /api/admin/settings` - Update settings & match weights (validates 100% sum) *(Admin)*

### Notifications
- `GET /api/notifications` - Retrieve in-app alerts with unread counter *(Protected)*
- `PUT /api/notifications/:id/read` - Mark single notification as read *(Protected)*
- `PUT /api/notifications/read-all` - Mark all notifications as read *(Protected)*

---

## 12. Security & Compliance Highlights

1. **Authentication & Password Hygiene:** Passwords hashed with bcrypt using a salt work factor of 10. Passwords are set to `select: false` by default in Mongoose schemas.
2. **Access Control (RBAC):** Strict middleware enforcement (`protect` and `authorizeRoles`) ensuring endpoints can only be accessed by authorized user roles. Normal users are strictly prevented from reaching administrative endpoints.
3. **Data Privacy (PII Protection):** Public food discovery endpoints automatically obfuscate donor phone numbers, email addresses, and exact facility addresses until a formal food request is approved.
4. **Duplicate Protection:** Prevents duplicate pending requests for the same listing and utilizes unique partial indexes to guarantee that reward points cannot be granted twice for the same redistribution transaction.
5. **Rate Limiting:** Protects `/api/auth/login` and `/api/auth/register` against brute-force attacks.
6. **Auditability:** Every administrative modification (account suspension, role change, listing moderation, reward reversal, settings adjustment) generates a permanent `AdminLog` record capturing the admin ID, action, description, timestamp, and IP address.
7. **Private Donor ID Documents:** ID images are limited to JPEG, PNG, and WebP files up to 5 MB, checked against their image signatures, stored as non-public MongoDB data, excluded from normal user queries, and retrievable only by administrators. Donors see their verification status and rejection reason and can resubmit rejected documents.
8. **Weekly Recipient Request Limits:** Each recipient defaults to 3 requests per week; administrators can set individual limits. A MongoDB atomic counter enforces the limit under concurrent submissions. The usage week begins Monday at 00:00 in `Asia/Kolkata`, and rolls over automatically on the first request after that boundary. Only successfully created requests consume quota; rejected or cancelled requests remain counted for that week.

---

## 13. Future Enhancements

The architecture is prepared for the following planned extensions:
- **QR Code Handover Verification:** Mobile scanning of QR codes for physical touchless handovers.
- **AI-Based Demand & Surplus Prediction:** Machine learning models forecasting surplus quantity trends based on day-of-week and weather conditions.
- **Push & SMS Notifications:** Integration with Twilio/WebPush for offline recipient alerts.
- **Geographic Map View:** Optional integration with OpenStreetMap / Mapbox for interactive map pins.
