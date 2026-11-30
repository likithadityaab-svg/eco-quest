"""
EcoQuest Full-Stack Build Workflow
Phase 1: DB + Backend + Frontend built in parallel
Phase 2: Integration files
Phase 3: QA verification and fixes
"""

BASE = r"C:\Users\ganes\.gemini\antigravity\scratch\ecoquest"

# ─────────── PHASE 1: parallel build of DB, backend, frontend ───────────
phase("Phase 1: DB Schema + Backend + Frontend (parallel)")

db_agent = agent(
    prompt=f"""You are a MySQL database expert building the EcoQuest eco-learning platform.

Create TWO files with COMPLETE SQL content:

FILE 1: {BASE}\\backend\\database\\schema.sql
Create all these tables (with FK constraints and indexes):
- institutions (id, name, type ENUM('school','college'), city, state, country, logo_url, created_at)
- users (id, institution_id FK, name, email, password_hash, role ENUM('student','teacher','institution_admin','super_admin'), grade_class, points_total INT DEFAULT 0, level INT DEFAULT 1, streak_days INT DEFAULT 0, last_active, avatar_url, is_active BOOL DEFAULT 1, created_at)
- lessons (id, title, description, category VARCHAR(100), difficulty ENUM('beginner','intermediate','advanced'), content_json TEXT, duration_minutes, points_reward INT DEFAULT 10, thumbnail_url, order_index, is_published BOOL DEFAULT 1, created_at)
- lesson_progress (id, user_id FK, lesson_id FK, status ENUM('not_started','in_progress','completed'), score INT DEFAULT 0, completed_at, UNIQUE KEY uq_user_lesson(user_id,lesson_id))
- quizzes (id, lesson_id FK, title, time_limit_minutes INT DEFAULT 10, pass_score INT DEFAULT 60, points_reward INT DEFAULT 20)
- quiz_questions (id, quiz_id FK, question_text TEXT, options_json TEXT, correct_option TINYINT, explanation TEXT, order_index INT)
- quiz_attempts (id, user_id FK, quiz_id FK, answers_json TEXT, score INT, passed BOOL, completed_at)
- challenges (id, created_by FK users, institution_id FK, title, description TEXT, category, difficulty ENUM('easy','medium','hard'), type ENUM('daily','weekly','monthly'), points_reward INT DEFAULT 50, start_date DATE, end_date DATE, requires_photo BOOL DEFAULT 1, is_active BOOL DEFAULT 1, created_at)
- challenge_submissions (id, user_id FK, challenge_id FK, description TEXT, photo_url, status ENUM('pending','approved','rejected') DEFAULT 'pending', reviewed_by FK users NULL, review_note TEXT, submitted_at, reviewed_at NULL, points_awarded INT DEFAULT 0)
- badges (id, name, description, icon_url, criteria_type ENUM('points','lessons','challenges','streak'), criteria_value INT, points_bonus INT DEFAULT 0)
- user_badges (id, user_id FK, badge_id FK, earned_at, UNIQUE KEY uq_user_badge(user_id,badge_id))
- rewards (id, institution_id FK NULL, name, description, points_cost INT, quantity_available INT DEFAULT -1, category, is_active BOOL DEFAULT 1, created_at)
- reward_redemptions (id, user_id FK, reward_id FK, points_spent INT, status ENUM('pending','approved','rejected') DEFAULT 'pending', redeemed_at)
- competitions (id, institution_id FK NULL, name, description TEXT, type ENUM('individual','team','club','inter_institution'), start_date DATE, end_date DATE, status ENUM('upcoming','active','completed') DEFAULT 'upcoming', created_by FK users, created_at)
- competition_participants (id, competition_id FK, user_id FK, team_name VARCHAR(100) NULL, points_earned INT DEFAULT 0, rank INT NULL)
- clubs (id, institution_id FK, name, description TEXT, created_by FK users, created_at)
- club_members (id, club_id FK, user_id FK, role ENUM('leader','member') DEFAULT 'member', joined_at)
- notifications (id, user_id FK, title, message TEXT, type VARCHAR(50), is_read BOOL DEFAULT 0, created_at)
- activity_logs (id, user_id FK, action_type, points_earned INT DEFAULT 0, description TEXT, created_at)

FILE 2: {BASE}\\backend\\database\\seed.sql
Insert realistic sample data:
- 3 institutions: 'Green Valley School' (school, Chennai), 'Eco Warriors College' (college, Bangalore), 'Nature First School' (school, Mumbai)
- 20 users across all roles and institutions. Use this password hash for all: $2b$10$rOzJqYjCxBwpOHmg5.1TXuKXMpZ5y9f7qVxE3LKRjt1kZ2.mXwH1.
  Include: superadmin@ecoquest.com (super_admin), admin@ecoquest.com (institution_admin, inst 1), teacher@ecoquest.com (teacher, inst 1), student@ecoquest.com (student, inst 1, points_total=450, level=3, streak_days=7), plus 16 more students/teachers
- 10 lessons: Climate Change Basics (beginner), Biodiversity & Ecosystems (intermediate), Waste Management (beginner), Water Conservation (intermediate), Renewable Energy (advanced), Carbon Footprint (beginner), Deforestation Impact (intermediate), Ocean Pollution (beginner), Sustainable Agriculture (advanced), Air Quality & Health (intermediate)
- 5 quizzes (one per first 5 lessons) each with 5 questions
- 15 challenges (5 daily, 5 weekly, 5 monthly) across categories
- 30 challenge submissions with mix of pending/approved/rejected statuses
- 10 badges: 'First Step', 'Quiz Master', 'Eco Warrior', 'Green Streak 7', 'Green Streak 30', 'Challenge Champion', 'Lesson Hero', 'Point Collector', 'Community Leader', 'Planet Protector'
- 5 rewards: 'Eco Water Bottle' (500pts), 'Tree Sapling Kit' (300pts), 'Green Backpack' (800pts), 'Solar Charger' (1200pts), 'Eco Club T-Shirt' (400pts)
- 3 competitions
- 3 clubs
- 20 activity_logs entries
- 10 notifications per main test user

Write ONLY valid SQL. Use INSERT IGNORE for safety.
Call finish with {{"status": "done", "tables": 19, "files": ["schema.sql", "seed.sql"]}}
""",
    schema={"type": "object", "properties": {"status": {"type": "string"}, "tables": {"type": "number"}, "files": {"type": "array", "items": {"type": "string"}}}, "required": ["status"]},
    role="DB Schema Builder",
    workspace="inherit",
)

backend_agent = agent(
    prompt=f"""You are a Node.js/Express expert. Build the COMPLETE EcoQuest backend.

Root: {BASE}\\backend

Create these files with FULL working code (no stubs, no TODOs):

=== {BASE}\\backend\\package.json ===
{{
  "name": "ecoquest-backend",
  "version": "1.0.0",
  "main": "server.js",
  "scripts": {{ "start": "node server.js", "dev": "node server.js" }},
  "dependencies": {{
    "express": "^4.18.2",
    "mysql2": "^3.6.0",
    "jsonwebtoken": "^9.0.2",
    "bcryptjs": "^2.4.3",
    "cors": "^2.8.5",
    "dotenv": "^16.3.1",
    "multer": "^1.4.5-lts.1",
    "helmet": "^7.0.0",
    "morgan": "^1.10.0",
    "uuid": "^9.0.0",
    "express-validator": "^7.0.1"
  }}
}}

=== {BASE}\\backend\\server.js ===
Complete Express app:
- require dotenv, express, cors, helmet, morgan
- cors origin from FRONTEND_URL env
- helmet() for security headers
- morgan('dev') for logging
- express.json(), express.urlencoded
- serve /uploads as static
- mount routes at /api: /api/auth, /api/users, /api/lessons, /api/quizzes, /api/challenges, /api/points, /api/competitions, /api/dashboard, /api/admin, /api/notifications
- global error handler returning {{ success: false, message: err.message }}
- listen on PORT (default 5000)

=== {BASE}\\backend\\src\\config\\db.js ===
mysql2 createPool with env vars, export pool, test connection on startup

=== {BASE}\\backend\\src\\middleware\\auth.js ===
verifyToken: extract Bearer token, jwt.verify, attach req.user = {{ id, email, role, institution_id }}
Export: verifyToken

=== {BASE}\\backend\\src\\middleware\\roles.js ===
requireRole(...roles): middleware that checks req.user.role is in roles array, else 403
Export: requireRole

=== {BASE}\\backend\\src\\middleware\\upload.js ===
multer diskStorage to uploads/ dir, filter images only, 5MB limit
Export: upload (single('photo'))

=== {BASE}\\backend\\src\\routes\\auth.js ===
POST /register: validate email+password, hash pw, insert user, return JWT token + user
POST /login: find user by email, compare pw, return JWT token + user data
GET /me: verifyToken, return current user from DB
All return {{ success: true, data: ... }}

=== {BASE}\\backend\\src\\routes\\users.js ===
GET / (admin only): list users with pagination, filter by role/institution
GET /:id: get user profile with badges and stats
PUT /:id: update user profile (name, avatar, grade_class)
DELETE /:id: soft delete (set is_active=0), admin only

=== {BASE}\\backend\\src\\routes\\lessons.js ===
GET /: list lessons with optional category/difficulty filter, include user progress
GET /:id: single lesson with full content_json
POST /:id/start: create/update lesson_progress to in_progress
POST /:id/complete: set completed, award points, update activity_log
GET /categories: distinct category list

=== {BASE}\\backend\\src\\routes\\quizzes.js ===
GET /lesson/:lessonId: get quiz with questions for a lesson
POST /:id/attempt: submit answers, calculate score, award points if passed, save attempt
GET /:id/my-attempts: get user's attempts for a quiz

=== {BASE}\\backend\\src\\routes\\challenges.js ===
GET /: list challenges (filter by type, status, institution), include submission status for student
GET /:id: single challenge
POST /: create challenge (teacher/admin only)
PUT /:id: update challenge
DELETE /:id: deactivate challenge
POST /:id/submit: upload photo + description, create pending submission
GET /submissions/pending: teacher/admin view of pending submissions
GET /submissions/all: all submissions with filters
PUT /submissions/:id/review: approve/reject, if approved award points via helper

=== {BASE}\\backend\\src\\routes\\points.js ===
GET /leaderboard: returns top users sorted by points_total (filter: institution, class)
GET /my-stats: user's points, level, streak, badges, rank
GET /badges: all badges, mark which user has earned
GET /rewards: list active rewards with whether user can afford
POST /rewards/:id/redeem: deduct points, create redemption record

=== {BASE}\\backend\\src\\routes\\competitions.js ===
GET /: list competitions (filter by status, type)
GET /:id: competition details with participant count
POST /: create competition (admin only)
PUT /:id: update competition
POST /:id/join: add current user as participant
GET /:id/leaderboard: participants sorted by points_earned

=== {BASE}\\backend\\src\\routes\\dashboard.js ===
GET /student: points, level, streak, completed lessons count, pending challenges, recent activity, upcoming competitions
GET /teacher: pending submissions count, total students, challenges created, submission stats this week
GET /institution: total students, total points earned, top performers (top 5), challenge completion rate, lessons completion stats, competition count
GET /super-admin: total institutions, total users, total points issued, platform-wide activity counts

=== {BASE}\\backend\\src\\routes\\notifications.js ===
GET /: user's notifications (paginated, unread first)
PUT /:id/read: mark one as read
PUT /read-all: mark all as read for user

=== {BASE}\\backend\\src\\routes\\admin.js ===
GET /users: all users in institution (admin) or platform (super_admin)
POST /users: create user (teacher or student)
PUT /users/:id/role: change role
GET /clubs: list clubs in institution
POST /clubs: create club
POST /clubs/:id/members: add member to club
GET /reports/summary: aggregate stats for institution
GET /institutions: all institutions (super_admin only)
POST /institutions: create institution (super_admin only)

=== {BASE}\\backend\\src\\helpers\\points.js ===
async function awardPoints(pool, userId, amount, description, actionType):
  - UPDATE users SET points_total = points_total + amount WHERE id = userId
  - INSERT into activity_logs
  - Check level up (every 500 points = 1 level)
  - Check and award badges automatically
  - Return updated user points

Write EVERY file completely. Use async/await throughout.
Return {{ "status": "done", "files_created": 18 }}
""",
    schema={"type": "object", "properties": {"status": {"type": "string"}, "files_created": {"type": "number"}}, "required": ["status"]},
    role="Backend API Builder",
    workspace="inherit",
)

frontend_agent = agent(
    prompt=f"""You are a React/Vite/Tailwind expert. Build the COMPLETE EcoQuest frontend.

Root: {BASE}\\frontend

Create these files with COMPLETE working React code:

=== package.json ===
{{
  "name": "ecoquest-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {{ "dev": "vite", "build": "vite build", "preview": "vite preview" }},
  "dependencies": {{
    "react": "^18.2.0",
    "react-dom": "^18.2.0",
    "react-router-dom": "^6.20.0",
    "axios": "^1.6.0",
    "recharts": "^2.9.0",
    "lucide-react": "^0.294.0",
    "react-hot-toast": "^2.4.1",
    "date-fns": "^2.30.0",
    "clsx": "^2.0.0"
  }},
  "devDependencies": {{
    "@vitejs/plugin-react": "^4.2.0",
    "vite": "^5.0.0",
    "tailwindcss": "^3.3.6",
    "autoprefixer": "^10.4.16",
    "postcss": "^8.4.31",
    "@tailwindcss/forms": "^0.5.7"
  }}
}}

=== vite.config.js ===
import {{ defineConfig }} from 'vite'; import react from '@vitejs/plugin-react';
export default defineConfig({{ plugins: [react()], server: {{ proxy: {{ '/api': {{ target: 'http://localhost:5000', changeOrigin: true }} }} }} }});

=== tailwind.config.js ===
module.exports = {{ content: ['./index.html','./src/**/*.{{js,jsx}}'], theme: {{ extend: {{ colors: {{ primary: {{ 50:'#f0fdf4',100:'#dcfce7',200:'#bbf7d0',300:'#86efac',400:'#4ade80',500:'#22c55e',600:'#16a34a',700:'#15803d',800:'#166534',900:'#14532d' }}, eco: {{ light:'#ecfdf5', mid:'#10b981', dark:'#064e3b' }} }} }} }}, plugins: [require('@tailwindcss/forms')] }};

=== postcss.config.js ===
module.exports = {{ plugins: {{ tailwindcss: {{}}, autoprefixer: {{}} }} }};

=== index.html ===
Standard Vite HTML with <div id="root">, title "EcoQuest – Learn Green. Act Green. Compete Green."

=== src/main.jsx ===
ReactDOM.createRoot + BrowserRouter + App + Toaster from react-hot-toast

=== src/index.css ===
@tailwind base/components/utilities + custom :root eco colors + scrollbar styling

=== src/api/axios.js ===
axios.create baseURL='/api', interceptors: add Authorization Bearer from localStorage, on 401 clear token and redirect to /login

=== src/contexts/AuthContext.jsx ===
Context with: user, token, login(email,pw), register(data), logout, isAuthenticated, loading
useEffect to load user on mount from /api/auth/me

=== src/App.jsx ===
React Router v6 with:
- Public routes: /login, /register
- Protected routes by role:
  - /student/* → StudentLayout
  - /teacher/* → TeacherLayout  
  - /admin/* → AdminLayout
  - /superadmin/* → SuperAdminLayout
- Default redirect based on role after login

=== src/components/layout/Layout.jsx ===
Full layout: Sidebar (left, collapsible on mobile) + top Navbar + main content area

=== src/components/layout/Sidebar.jsx ===
Role-aware sidebar with lucide icons. 
Student links: Dashboard, Lessons, Challenges, Leaderboard, Rewards, Profile
Teacher links: Dashboard, Submissions, Challenges, Students
Admin links: Dashboard, Users, Competitions, Clubs, Rewards, Reports
SuperAdmin links: Dashboard, Institutions, Users
Eco-green gradient background, active link highlight

=== src/components/layout/Navbar.jsx ===
Top bar: EcoQuest logo (leaf icon), search input, notifications bell (badge count), user avatar dropdown (profile, logout)

=== src/components/ui/Button.jsx, Card.jsx, Badge.jsx, Modal.jsx, Input.jsx, Select.jsx, Spinner.jsx, Avatar.jsx, ProgressBar.jsx, StatCard.jsx, EmptyState.jsx ===
Create all these as named exports. Green-themed. Tailwind classes.

=== src/pages/auth/Login.jsx ===
Full login form: email/password inputs, submit to /api/auth/login, redirect by role, eco-themed split layout with green gradient panel + form panel, show EcoQuest logo and tagline

=== src/pages/auth/Register.jsx ===
Registration form: name, email, password, role select (student/teacher), institution select (fetched from API), grade_class (if student)

=== src/pages/student/Dashboard.jsx ===
Eco-themed dashboard:
- Welcome banner with user name, level badge, streak fire icon
- 4 stat cards: Total Points, Lessons Completed, Challenges Done, Current Streak
- Two Recharts charts: LineChart (points over last 7 days from activity_logs), BarChart (lessons by category)
- Recent Activity feed (last 5 activity_logs)
- Upcoming Challenges cards (next 3 active challenges)
- Quick action buttons: Start a Lesson, View Challenges, Check Leaderboard

=== src/pages/student/Lessons.jsx ===
Grid of lesson cards with:
- Thumbnail (colored gradient by category)
- Category badge, difficulty badge (color-coded)
- Title, description snippet, duration
- Progress bar (not started / in progress / completed)
- Points reward chip
- Filter bar: search, category dropdown, difficulty dropdown
- Click → LessonDetail page

=== src/pages/student/LessonDetail.jsx ===
- Lesson header with title, category, difficulty, points
- Content rendered from content_json (sections with headings and paragraphs)
- Progress tracker
- "Start Lesson" / "Mark Complete" button
- Link to quiz if available
- Back button

=== src/pages/student/Quiz.jsx ===
- Countdown timer
- One question at a time with 4 options
- Next/Submit buttons
- Results screen: score, pass/fail, points earned, explanations

=== src/pages/student/Challenges.jsx ===
- Tabs: Daily / Weekly / Monthly
- Challenge cards: title, points, deadline, category icon, difficulty badge
- Status badge (not submitted / pending / approved / rejected)
- "Submit" button opens ChallengeSubmit modal

=== src/pages/student/ChallengeSubmit.jsx ===
Modal/page with:
- Challenge details summary
- Textarea for description
- File upload area (drag-drop box) for photo
- Submit button

=== src/pages/student/Leaderboard.jsx ===
- Tabs: Individual / Team / Club / Institution
- Podium display for top 3 (gold/silver/bronze)
- Table for ranks 4+
- Filter by institution, class

=== src/pages/student/Rewards.jsx ===
- Points balance header card
- Reward cards grid: name, description, points cost, quantity left
- "Redeem" button (disabled if insufficient points)
- Redemption history tab

=== src/pages/student/Profile.jsx ===
- Avatar + edit form (name, grade_class)
- Level progress bar
- Badges collection (earned badges highlighted, locked ones greyed)
- Stats: total points, lessons, challenges, streak

=== src/pages/teacher/Dashboard.jsx ===
- Stat cards: Pending Reviews, Students, Challenges Created, Approved This Week
- PieChart (submissions by status)
- Recent submissions list with quick approve/reject actions

=== src/pages/teacher/Submissions.jsx ===
- Table: student name, challenge, submitted date, photo preview, description, status
- Filter by status (pending/approved/rejected), challenge
- Review modal: photo fullsize, approve/reject buttons, note textarea

=== src/pages/teacher/Challenges.jsx ===
- List of challenges created by teacher
- Create challenge form/modal: title, description, category, difficulty, type (daily/weekly/monthly), points, dates, requires_photo toggle
- Edit/deactivate actions

=== src/pages/teacher/Students.jsx ===
- Student progress table: name, class, points, lessons completed, challenges approved, last active
- Filter by class/grade
- Click to see student detail modal

=== src/pages/admin/Dashboard.jsx ===
- 6 stat cards (total students, teachers, points, lessons completed, challenges approved, active competitions)
- BarChart: top 10 students by points
- LineChart: daily activity over 30 days
- PieChart: lesson completion by category

=== src/pages/admin/Users.jsx ===
- Table with search, role filter, status filter
- Add user modal, edit user, deactivate toggle
- Bulk actions

=== src/pages/admin/Competitions.jsx ===
- List competitions with status badges
- Create competition modal
- View leaderboard modal

=== src/pages/admin/Clubs.jsx ===
- Club cards with member count, leader name
- Create club, add members

=== src/pages/admin/Reports.jsx ===
- Summary stats cards
- Participation rate chart
- Export button (triggers CSV download of stats JSON)

=== src/pages/admin/Rewards.jsx ===
- Manage reward catalog: add, edit, deactivate rewards
- Redemption requests table with approve/reject

=== src/pages/superadmin/Dashboard.jsx ===
- Platform-wide stats: institutions, users, points, challenges
- BarChart: users per institution
- LineChart: platform activity over time

=== src/pages/superadmin/Institutions.jsx ===
- Table of all institutions with stats
- Add institution modal

=== src/pages/NotFound.jsx ===
404 page with leaf animation and home button

Write ALL files completely. Use Tailwind throughout with green eco theme. 
Use lucide-react icons in every page.
Return {{ "status": "done", "files_created": 55 }}
""",
    schema={"type": "object", "properties": {"status": {"type": "string"}, "files_created": {"type": "number"}}, "required": ["status"]},
    role="Frontend UI Builder",
    workspace="inherit",
)

db_result, backend_result, frontend_result = await parallel(
    [db_agent, backend_agent, frontend_agent],
    lambda a: a,
)

log(f"Phase 1 done — DB: {db_result['status']} | Backend: {backend_result['status']} | Frontend: {frontend_result['status']}")

# ─────────── PHASE 2: Integration files ───────────
phase("Phase 2: Integration – .env, startup scripts, README")

integration_result = await agent(
    prompt=f"""You are a DevOps engineer. Create these integration files for EcoQuest.

ROOT = {BASE}

1. Create {BASE}\\backend\\.env :
DB_HOST=localhost
DB_PORT=3306
DB_NAME=ecoquest_db
DB_USER=root
DB_PASS=
JWT_SECRET=ecoquest_super_secret_jwt_key_2026_xK9mP2nQ
PORT=5000
FRONTEND_URL=http://localhost:5173
UPLOAD_DIR=uploads

2. Create folder {BASE}\\backend\\uploads (write a placeholder file {BASE}\\backend\\uploads\\README.txt with text "Photo uploads stored here")

3. Create {BASE}\\start-backend.bat :
@echo off
echo Starting EcoQuest Backend...
cd /d {BASE}\\backend
call npm install
node server.js

4. Create {BASE}\\start-frontend.bat :
@echo off
echo Starting EcoQuest Frontend...
cd /d {BASE}\\frontend
call npm install
call npx vite

5. Create {BASE}\\README.md with full setup guide:
## EcoQuest Setup Guide
### Prerequisites: Node.js v16+, MySQL 8.0+
### Database Setup:
1. Open MySQL and run: CREATE DATABASE ecoquest_db;
2. Run: USE ecoquest_db; SOURCE backend/database/schema.sql;
3. Run: SOURCE backend/database/seed.sql;
### Backend: cd backend && npm install && node server.js (runs on :5000)
### Frontend: cd frontend && npm install && npx vite (runs on :5173)
### Demo credentials: student@ecoquest.com / teacher@ecoquest.com / admin@ecoquest.com / superadmin@ecoquest.com — all password: password123

6. Check if {BASE}\\frontend\\src\\api\\axios.js exists, if not create it:
import axios from 'axios';
const api = axios.create({{ baseURL: '/api' }});
api.interceptors.request.use(config => {{
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${{token}}`;
  return config;
}});
api.interceptors.response.use(r => r, err => {{
  if (err.response?.status === 401) {{ localStorage.removeItem('token'); window.location.href = '/login'; }}
  return Promise.reject(err);
}});
export default api;

7. Check if {BASE}\\frontend\\src\\contexts\\AuthContext.jsx exists and has useContext export. If not, create it with login/logout/register/user state.

Call finish with {{"status": "done", "files": ["backend/.env", "start-backend.bat", "start-frontend.bat", "README.md"]}}
""",
    schema={"type": "object", "properties": {"status": {"type": "string"}, "files": {"type": "array", "items": {"type": "string"}}}, "required": ["status"]},
    role="Integration Engineer",
    workspace="inherit",
)

log(f"Phase 2 done: {integration_result}")

# ─────────── PHASE 3: QA check and fix ───────────
phase("Phase 3: Verification and Fixes")

verify_result = await agent(
    prompt=f"""You are a senior QA engineer reviewing the EcoQuest full-stack build.

ROOT = {BASE}

Do these checks and fixes:

STEP 1: List all files in {BASE}\\backend (recursive).
STEP 2: List all files in {BASE}\\frontend\\src (recursive).

STEP 3: Read and verify these critical backend files, fix if incomplete:
- {BASE}\\backend\\server.js  (must mount /api/auth, /api/lessons, /api/challenges, /api/points, /api/competitions, /api/dashboard, /api/notifications, /api/admin, /api/users routes)
- {BASE}\\backend\\src\\config\\db.js (must use mysql2 createPool)
- {BASE}\\backend\\src\\middleware\\auth.js (must export verifyToken)
- {BASE}\\backend\\src\\routes\\auth.js (must handle POST /login, POST /register)
- {BASE}\\backend\\database\\schema.sql (must have CREATE TABLE users)

STEP 4: Read and verify these critical frontend files, fix if incomplete:
- {BASE}\\frontend\\package.json (must have react, react-router-dom, axios, recharts, lucide-react, tailwindcss)
- {BASE}\\frontend\\vite.config.js (must proxy /api)
- {BASE}\\frontend\\tailwind.config.js
- {BASE}\\frontend\\src\\main.jsx
- {BASE}\\frontend\\src\\App.jsx (must have routes for /login, /student, /teacher, /admin)
- {BASE}\\frontend\\src\\pages\\auth\\Login.jsx

STEP 5: If {BASE}\\frontend\\src\\App.jsx is missing or incomplete, create it completely:
Full React Router v6 App with:
- AuthProvider wrapping everything
- Routes: /login → Login, /register → Register
- Protected /student/* routes: Dashboard, Lessons, Challenges, Leaderboard, Rewards, Profile
- Protected /teacher/* routes: Dashboard, Submissions, Challenges, Students  
- Protected /admin/* routes: Dashboard, Users, Competitions, Clubs, Reports, Rewards
- Protected /superadmin/* routes: Dashboard, Institutions
- Default redirect / → based on user role

STEP 6: If {BASE}\\frontend\\src\\pages\\auth\\Login.jsx is incomplete, rewrite completely:
Eco-themed login page with:
- Left panel: green gradient with EcoQuest branding, leaf icons, tagline
- Right panel: login form (email, password, submit)
- Link to register
- Error display
- On success: redirect based on role

STEP 7: Create any missing pages with at least a functional skeleton:
Check for student/Dashboard.jsx, teacher/Dashboard.jsx, admin/Dashboard.jsx, superadmin/Dashboard.jsx
If any are missing or empty, create a full working version.

STEP 8: Verify {BASE}\\frontend\\index.html exists. If not create it.
STEP 9: Verify {BASE}\\frontend\\postcss.config.js exists. If not create it.

Report all fixes made.
Call finish with {{"status": "done", "issues_found": <n>, "issues_fixed": <n>, "ready_to_run": true}}
""",
    schema={"type": "object", "properties": {"status": {"type": "string"}, "issues_found": {"type": "number"}, "issues_fixed": {"type": "number"}, "ready_to_run": {"type": "boolean"}}, "required": ["status"]},
    role="QA and Fix Engineer",
    workspace="inherit",
)

log(f"Phase 3 done: {verify_result}")
print(f"""
=== EcoQuest Build Complete ===
DB:          {db_result}
Backend:     {backend_result}
Frontend:    {frontend_result}
Integration: {integration_result}
QA/Fix:      {verify_result}
===============================
""")
