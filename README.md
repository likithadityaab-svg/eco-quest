# EcoQuest – Learn Green. Act Green. Compete Green.

A full-stack environmental learning, gamified eco-challenge, and inter-school competition platform built with React, Vite, Tailwind CSS, Node.js, Express, and MySQL.

## Modules Implemented
1. **Interactive Environmental Learning:** Lessons by category & difficulty, progress tracking, timed quizzes, and interactive Eco Term Match puzzle.
2. **Real-World Eco Challenges:** Daily, weekly, and monthly tasks with photo evidence upload and teacher verification.
3. **Eco-Points & Rewards:** Automatic points on lesson/quiz completion and verified challenges, level-ups, streaks, badges, and reward redemption store.
4. **Inter-School & Inter-College Competitions:** Scheduled competitions with Individual, Eco Club, and Institution leaderboards.
5. **Environmental Impact Dashboard:** Recharts analytics for students, teachers, institution admins, and super admins.
6. **Teacher & Institution Management:** Manage students, teachers, challenges, submissions, clubs, competitions, rewards, and CSV reports.

## Setup & Run
1. **MySQL Database:**
   - Create database `ecoquest_db`
   - Run `backend/database/schema.sql`
   - Run `backend/database/seed.sql`
2. **Backend:**
   - Configure `backend/.env` (default `DB_USER=root`, `DB_PASSWORD=`, `DB_NAME=ecoquest_db`)
   - Run `cd backend && npm install && node server.js` (Port 5000)
3. **Frontend:**
   - Run `cd frontend && npm install && npx vite` (Port 5173)

## Demo Accounts (Password: `password123`)
- **Student:** `student@ecoquest.com`
- **Teacher:** `teacher@ecoquest.com`
- **Institution Admin:** `admin@ecoquest.com`
- **Super Admin:** `superadmin@ecoquest.com`
