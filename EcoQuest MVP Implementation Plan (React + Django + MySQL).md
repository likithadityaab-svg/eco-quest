# EcoQuest: Gamified Environmental Education Platform

*MVP implementation plan for SIH 2025, PS SIH25009. Stack: React (web), Django REST (backend), MySQL (database).*

## 0. Instructions for every agent (read this first)

This project is built in modules, possibly by different agents in different sessions. To keep full context across sessions, follow these rules without exception.

1. **Create a progress folder at the repository root named `docs/progress/`.** It holds one Markdown file per module plus one master index file called `PROGRESS.md` in the same folder.
2. **Before starting any module, read `PROGRESS.md` and the progress files of every module it depends on.** Do not assume anything that is not written there.
3. **After finishing any meaningful chunk of work (not only at the end of a module), update that module’s progress file.** Name files in build order, for example `00-foundation.md`, `01-auth-roles.md`, `02-learning-content.md`, and so on.
4. **Each module progress file must contain these sections:**
   - **Status:** Not started, In progress, Blocked, or Done, with the date of the last update.
   - **What was built:** a plain-language summary of features that now work.
   - **Backend details:** apps, models and their fields, relationships, API endpoints (method, path, who can call it, inputs, outputs), and business rules enforced.
   - **Frontend details:** pages, routes, components, state handling, and which endpoints each page calls.
   - **Decisions and deviations:** every choice that differs from this plan, with the reason.
   - **Known issues and TODOs:** bugs, shortcuts, and unfinished items.
   - **How to verify:** manual test steps a reviewer can follow, and which automated tests exist.
   - **Handoff notes:** anything the next agent must know before touching this module.
5. **`PROGRESS.md` is the master index.** It lists every module with its status, a one-line summary, and a link to its file. It also keeps a short “current focus” note and a list of open cross-module questions.
6. **Never delete earlier progress entries.** Append new dated entries so history stays visible.
7. **If you change a data model or an API, update both the owning module’s file and the files of modules that consume it.**
8. **Do not build anything outside the MVP scope listed in section 1.** If you think something is missing, record it under “Known issues and TODOs” instead of building it.

## 1. Project overview and scope

**Goal:** a web platform where school and college students learn about environmental topics, test themselves with quizzes, complete real-world eco-challenges with photo proof, and earn points, levels, badges and leaderboard positions. Teachers verify the proof and monitor their classes.

**Core loop:** learn a lesson, take its quiz, complete a real-world challenge, get teacher approval, earn rewards, climb the leaderboard.

**In scope (MVP):**

1. Authentication and roles
2. Learning content
3. Quiz engine
4. Eco-challenges with photo proof
5. Points, levels, badges and streaks
6. Leaderboards
7. Teacher dashboard

A small Module 0 covers project setup that every other module depends on.

**Explicitly out of scope:** mini-games, impact (CO₂) tracker, separate admin panel beyond Django’s built-in admin, AI photo verification, multilingual interface, offline mode, carbon calculator, team competitions, native mobile apps.

## 2. Architecture and conventions

**Overall shape:** a React single-page app talks to a Django REST API over JSON. Django stores all data in MySQL. Uploaded proof photos are saved on the server’s file system (a media folder) and only their file paths are stored in MySQL, because storing image binaries inside MySQL hurts performance. Treat this as the one intentional deviation from “everything in MySQL”.

**Backend conventions**

- One Django project with several small Django apps, each owning one module: accounts, content, quizzes, challenges, rewards, and leaderboards. The teacher dashboard reuses these apps and adds a thin app for aggregated class views.
- Django REST Framework for the API, with token-based login using short-lived access tokens and refresh tokens (JWT).
- Every endpoint enforces permissions by role. Students can only see and change their own data. Teachers can only see students in their own classes. Admins can see everything.
- All list endpoints are paginated. All errors return a consistent JSON shape with a clear message.
- Time zone is set to India Standard Time, since streaks depend on calendar days.
- Content authoring (lessons, quizzes, badges, level thresholds) uses Django’s built-in admin site. No custom admin UI is built.
- Environment settings (database credentials, secret keys, allowed origins) live in environment variables, never in source control.

**Frontend conventions**

- React with a router for page navigation and a single state approach for the logged-in user and API data (for example React Query or Context; choose one and record it in the foundation progress file).
- One API client module handles base URL, attaching the token, refreshing it, and redirecting to login when a session expires.
- Pages are grouped by role: student pages, teacher pages. Route guards block access to pages of the wrong role.
- Mobile-friendly responsive layout, because many students will use phones. Use one UI library or one consistent CSS approach throughout.

**Repository layout (conceptual):** a `backend` folder, a `frontend` folder, a `docs` folder containing `progress` and this plan, and a root README with setup steps.

## 3. Roles

| Role | What they can do |
| --- | --- |
| Student | Read lessons, take quizzes, join challenges, upload proof, see own points, badges, streak, and leaderboards |
| Teacher | Everything a student can view, plus create challenges for their classes, review proof, and see class progress |
| Admin | Uses Django admin to manage schools, classes, lessons, quizzes, badges, levels, and user accounts |

## 4. Combined data model (overview)

Each module’s section gives the details. This overview shows how pieces connect.

- **School** has many **Classes**. A **Class** has one teacher (or several) and many students.
- **User** belongs to one school, and a student belongs to one class. User has a role.
- **Lesson** belongs to a topic and has several content sections. **Quiz** belongs to one lesson and has many **Questions**, each with several **Options**. **QuizAttempt** records one student’s try, including answers.
- **Challenge** is created by a teacher for one or more classes. **Submission** links one student to one challenge with a proof photo and a review status.
- **PointsTransaction** is a ledger row recording every point awarded, with its reason and source. **Level** defines point thresholds. **Badge** defines an award rule, and **UserBadge** records who earned what and when. **ActivityDay** records which days a student was active, used for streaks.
- Leaderboards are computed from the points ledger and are not stored as separate tables in the MVP.

## 5. Modules

### Module 0: Foundation and project setup

**Purpose:** create a working skeleton so every later module can plug in without rework.

**Backend work**

- Create the Django project, connect it to a MySQL database, and confirm migrations run cleanly.
- Create the empty apps listed in section 2 and register them.
- Configure the REST framework, token authentication, cross-origin access for the React dev server, media file handling for uploads, and the India time zone.
- Set up a health-check endpoint that confirms the API and database are reachable.
- Prepare a “seed data” mechanism (a repeatable command) that will later fill demo data: one school, a few classes, a teacher, about twenty students, lessons, quizzes, challenges, and a week of activity.

**Frontend work**

- Create the React app, routing, layout shell (header, navigation, footer), the API client module, and an empty page per planned route.
- Set up a theme with an environmental look (greens, friendly typography) and reusable components such as buttons, cards, progress bars, and toast messages.

**Rules and decisions to record**

- The chosen state management approach, UI library, folder structure, and naming conventions.
- How to run the project locally from a clean machine in under ten minutes.

**Acceptance criteria**

- A new developer can follow the README, start both servers, and see the React app call the health-check endpoint successfully.
- `docs/progress/` exists with `PROGRESS.md` and `00-foundation.md` filled in.

### Module 1: Authentication and roles

**Purpose:** let users register or be created, log in securely, and see only what their role allows. All other modules depend on this one.

**Backend work**

- **Models:** School, Class, and a custom User model extended with role (student, teacher, admin), school, class (for students), display name, and avatar choice (a simple preset, not an upload).
- **Registration:** students register with name, email or username, password, school, and class. To prevent random sign-ups from claiming a school, the class has a join code issued by the teacher; a student must enter it to register. Teachers are created or approved by an admin through Django admin.
- **Login and session:** login returns an access token and refresh token. Provide endpoints to refresh a token, log out, fetch “my profile”, and update limited profile fields.
- **Permissions:** build reusable permission checks for “is student”, “is teacher”, “is admin”, and “teacher of this class”. All later modules use these.
- **Validation:** password strength rules, unique email, and clear error messages.

**Frontend work**

- Pages: login, student registration (with join code), and a basic profile page.
- A route guard that redirects unauthenticated users to login and sends each role to its own home page after login (student home or teacher dashboard).
- Automatic token refresh and a friendly “session expired” flow.

**Rules and edge cases**

- A student can belong to only one class at a time. Changing classes is an admin action.
- A deactivated user cannot log in.
- Never expose another user’s email or personal data in any public listing; leaderboards show display names only.

**Acceptance criteria**

- A student can register with a valid join code, log in, see their profile, and log out.
- A teacher cannot be self-registered. A student cannot open teacher pages by typing the address.
- Permission checks are covered by automated tests for each role.

### Module 2: Learning content

**Purpose:** deliver short, engaging lessons on the four core topics: pollution, climate change, waste management, and global warming.

**Backend work**

- **Models:** Topic (name, description, icon), Lesson (topic, title, short summary, estimated reading time, difficulty level such as school or college, published flag, order), LessonSection (lesson, heading, body text, optional image, order), and LessonProgress (student, lesson, completed flag, completed date).
- **Authoring:** admins create lessons through Django admin, with sections editable inline within a lesson.
- **Endpoints:** list topics; list lessons filtered by topic and difficulty with the student’s completion status; get one lesson with all sections; mark a lesson as completed.
- **Rules:** only published lessons are visible. Completing a lesson is allowed once per student per lesson. Completion triggers a small points award through the rewards module (see Module 5). Until Module 5 exists, record the event and leave a clearly marked hook.

**Frontend work**

- A learning home page showing topics as cards with a progress indicator per topic.
- A lesson list page per topic with filters for difficulty and a “not started / completed” marker.
- A lesson reading page with sections laid out for easy reading on phones, a progress bar as the student scrolls, and a “Mark as completed” button at the end that then points the student to the lesson’s quiz.

**Content guidance**

- Seed at least six lessons (about two per topic across two difficulty levels), each with three to five short sections, written in plain language with local Indian examples where possible.
- Keep each lesson readable in five minutes or less.

**Acceptance criteria**

- A student can browse topics, open a lesson, mark it complete, and see their topic progress update.
- Unpublished lessons never appear in the API.

### Module 3: Quiz engine

**Purpose:** test understanding with instant feedback and feed the reward system.

**Backend work**

- **Models:** Quiz (linked to one lesson, title, pass mark percentage, optional time limit), Question (quiz, text, optional explanation, order, points weight), Option (question, text, correct flag), QuizAttempt (student, quiz, score, percentage, passed flag, started and finished times), and AttemptAnswer (attempt, question, chosen option, correct flag).
- **Daily quiz:** a flag on a quiz marks it as eligible for “daily quiz”. A simple rule picks one eligible quiz per day (for example rotating by date), so every student sees the same daily quiz.
- **Endpoints:** list quizzes (with the student’s best score and attempt count); start an attempt (returns questions and options **without** revealing which option is correct); submit answers (the server grades, stores the attempt, and returns per-question correctness and explanations); view past attempts; get today’s daily quiz.
- **Grading rules:** grading happens only on the server. Questions and options are shuffled per attempt. A student can retake a quiz, but reward points are given only for the first pass and for a later improvement of the best score (the exact formula is defined in Module 5 and must be recorded there). Unfinished attempts expire after the time limit or one day.
- **Integrity:** the “correct” flag must never appear in any response before submission. Submitting twice for the same attempt is rejected.

**Frontend work**

- A quiz landing page showing the lesson link, pass mark, best score, and a “Start” button.
- A quiz-taking page with one question at a time, a progress indicator, an optional countdown timer, and the ability to move back and forth before submitting.
- A results page showing score, pass or fail, each question with the correct answer and explanation, and buttons for “Retry”, “Back to lesson”, and “Next challenge”. Show earned points and any new badge or level-up popup (wired in Module 5).
- A “Daily quiz” card on the student home page.

**Acceptance criteria**

- Inspecting network responses before submission shows no correct-answer information.
- Retaking a quiz does not allow farming unlimited points.
- Results display correctly on a phone-sized screen.

### Module 4: Eco-challenges with photo proof

**Purpose:** turn learning into real-world action. This is the heart of the project and what separates it from a plain quiz app.

**Backend work**

- **Models:** Challenge (title, description, category such as waste, water, energy, or planting, points, how often it can be repeated (once, daily, weekly), start and end dates, proof instructions, created by which teacher, status), ChallengeAudience (which classes can see it, or all classes in the teacher’s school), and Submission (student, challenge, proof photo path, optional short note, status pending/approved/rejected, reviewer, review comment, submitted and reviewed times).
- **Student endpoints:** list available challenges (only those targeted at the student’s class and currently active, with a flag showing whether the student already submitted); get challenge details; submit proof (photo upload plus optional note); list my submissions with their statuses.
- **Teacher endpoints:** create, edit, and close challenges; list submissions for their classes filtered by status; approve or reject a submission with an optional comment. The reviewing screens are built in Module 7 but the endpoints belong here.
- **Upload rules:** accept only common image types, limit file size (for example 5 MB), rename files to unique names, store them in a folder separated by challenge, and serve them only to the owner student and the relevant teachers and admins (not as public links).
- **Anti-cheating basics:** one submission per student per challenge per repeat period; reject exact duplicate image files already submitted by the same or another student for the same challenge (a simple file fingerprint is enough); teachers can see when a submission was made.
- **Approval effects:** approving a submission awards the challenge’s points through Module 5 exactly once. Rejecting allows resubmission only if the challenge is still open and the repeat rule allows it. A decision cannot be changed once final unless an admin intervenes.

**Frontend work**

- Student challenges page with cards (category icon, points, deadline, status chip such as Open, Pending review, Approved, Rejected).
- Challenge detail page with instructions and an upload form that shows a preview of the chosen photo, a note field, and clear upload progress and error messages.
- “My submissions” history page showing review status and teacher comments.

**Acceptance criteria**

- A student can submit proof, see it pending, and later see it approved with points added.
- A student cannot submit a second time when the repeat rule forbids it, and cannot see challenges meant for other classes.
- Uploaded photos are not accessible to unrelated users.

### Module 5: Points, levels, badges and streaks

**Purpose:** the reward engine that gives every action meaning. Other modules never change points directly; they call this module’s single “award” capability.

**Backend work**

- **Points ledger:** every award or deduction is a row in PointsTransaction (student, amount, reason type such as lesson completed, quiz passed, quiz improved, challenge approved, streak bonus, or badge bonus, a reference to the source record, and date). A student’s total is the sum of their ledger. For speed, also keep a cached total on the user and keep it in sync inside the same database transaction.
- **Idempotency:** each award carries a unique source reference so the same event can never be rewarded twice, even if an endpoint is called repeatedly.
- **Point values (starting defaults, configurable):** lesson completed: small; quiz passed first time: medium, scaled by percentage; quiz best-score improvement: only the difference; challenge approved: the challenge’s own points; daily streak bonuses at fixed milestones such as 3, 7, and 30 days.
- **Levels:** a Level table (name, minimum points, order) editable in Django admin. Suggested ladder: Seedling, Sapling, Young Tree, Mighty Tree, Forest Guardian. After each award, check if the student crossed a threshold and record a level-up event so the frontend can celebrate.
- **Badges:** a Badge table (name, description, icon, rule type, rule value). Supported rule types for MVP: first lesson completed, lessons completed count, quizzes passed count, perfect quiz score, challenges approved count, challenges in a category count, and streak length. After each award or relevant event, evaluate the badge rules and create UserBadge rows for newly earned ones, with a bonus point option.
- **Streaks:** an ActivityDay record is created the first time in a calendar day (India time) that a student completes a lesson, quiz, or gets a challenge approved. Current streak is the number of consecutive days ending today or yesterday; also track the longest streak. A missed day resets the current streak.
- **Endpoints:** my summary (total points, level, progress to next level, current and longest streak); my points history; my badges (earned and locked, with progress where possible); recent unseen rewards (level-ups and new badges) that the frontend marks as seen.

**Frontend work**

- A rewards header or profile card showing points, level name, progress bar to the next level, and streak flame.
- A badges page with earned badges in color and locked ones greyed with a hint on how to earn them.
- A celebration popup that appears after actions that earn a badge or level-up, using the “unseen rewards” endpoint.
- A points history list so students understand where points came from.

**Acceptance criteria**

- Repeating the same action never double-awards points.
- Crossing a level threshold or earning a badge produces exactly one celebration.
- Streak behaves correctly across midnight, a missed day, and multiple actions in one day (cover with automated tests).

### Module 6: Leaderboards

**Purpose:** add healthy competition at class level and school level.

**Backend work**

- **Views offered:** class leaderboard (students in the same class), school leaderboard (students across the school), and inter-school leaderboard (schools ranked by the average points per active student, which is fairer than totals for large schools).
- **Time filters:** all-time, this month, and this week, computed from the points ledger by date.
- **Endpoints:** one endpoint per view, each returning ranked rows with display name, avatar, level, and points, plus the requesting student’s own rank even if outside the top list. Paginate or limit to the top fifty.
- **Privacy and fairness:** show display names only. Ties share a rank and are ordered by who reached the score first. Students who opted out of public display (a profile setting) appear as “Anonymous Learner” to others but still see their own rank.
- **Performance:** queries aggregate the ledger with indexes on student and date. If the data grows, add short-lived caching (for example one minute); record the decision in the progress file.

**Frontend work**

- A leaderboard page with tabs for Class, School, and Schools, and a switch for Week, Month, and All-time.
- Highlight the signed-in student’s row, show medals for the top three, and show “your rank” pinned at the bottom if they are outside the visible list.
- Empty states for classes with no activity yet.

**Acceptance criteria**

- Rankings update after a student earns points.
- Students never see data from other schools except the inter-school ranking.
- Opt-out students are hidden from others.

### Module 7: Teacher dashboard

**Purpose:** give teachers one place to run challenges, verify proof, and see how their classes are doing.

**Backend work**

- **Overview endpoint:** for the teacher’s classes, return counts of students, active students this week, pending submissions, approved this week, average points, and the top three students.
- **Class progress endpoint:** a table-ready list of each student in a class with lessons completed, quizzes passed, average quiz score, challenges approved, points, level, streak, and last active date. Support sorting and a search by name.
- **Submission review endpoints:** reuse Module 4 endpoints to list pending submissions with the proof photo, the student name, the challenge, the submission time, and the note, and to approve or reject with a comment. Support reviewing several submissions in sequence without leaving the page.
- **Challenge management endpoints:** reuse Module 4 endpoints for create, edit, and close, adding a list of the teacher’s own challenges with counts of submitted, approved, and pending.
- **Join code management:** show and regenerate each class’s join code (regenerating invalidates the old one).
- **Permissions:** a teacher sees only classes assigned to them. Admins can see everything through Django admin.

**Frontend work**

- A dashboard home with summary cards (students, pending reviews, weekly activity) and a small chart of weekly approvals.
- A review queue page showing one submission at a time with a large photo, challenge instructions, quick Approve and Reject buttons, and a required comment on rejection.
- A challenge management page with a create and edit form (title, description, category, points, repeat rule, dates, target classes, proof instructions) and a list of existing challenges.
- A class progress page with a sortable table and a student detail drawer showing recent activity.
- A class settings area showing the join code with a copy button and a regenerate action.

**Acceptance criteria**

- A teacher can create a challenge, see a student’s submission arrive, approve it, and watch the student’s points and leaderboard position update.
- A teacher cannot view or act on another teacher’s class.
- The review queue works smoothly with at least fifty pending items.

## 6. Recommended build order

| Step | Module | Why this order |
| --- | --- | --- |
| 1 | Module 0: Foundation | Everything depends on it |
| 2 | Module 1: Auth and roles | Every other module needs users and permissions |
| 3 | Module 5, ledger and award capability only | Build the “award points” capability early so Modules 2, 3 and 4 can call it instead of using placeholders |
| 4 | Module 2: Learning content | Simple, gives content to quiz |
| 5 | Module 3: Quiz engine | Depends on lessons; first real use of rewards |
| 6 | Module 4: Eco-challenges | Depends on auth, teachers, and rewards |
| 7 | Module 5, remaining parts | Levels, badges, streaks, and celebration popups, now that real events exist |
| 8 | Module 6: Leaderboards | Needs real points data |
| 9 | Module 7: Teacher dashboard | Brings together data from every other module |
| 10 | Polish, seed data, demo | Final pass |

When Module 5 is built in two parts, record both parts in its single progress file with separate dated entries.

## 7. Cross-cutting requirements

**Security**

- Hash passwords with Django’s standard mechanism, enforce HTTPS in deployment, and restrict allowed origins.
- Validate all inputs on the server. Never trust the client for grading, point values, or role.
- Protect uploaded files and prevent execution of anything uploaded.
- Rate-limit login, registration, and upload endpoints.

**Testing**

- Backend: automated tests for permissions, grading, point idempotency, streak logic, badge rules, leaderboard ordering, and upload validation.
- Frontend: basic tests for route guards and for key forms; manual walkthrough scripts recorded in each progress file.
- Before declaring a module Done, run the whole backend test suite and confirm nothing else broke.

**Seed and demo data**

- A repeatable command creates one demo school, three classes, two teachers, twenty students with varied progress, at least six lessons with quizzes, ten challenges (some approved, some pending), and a week of points history, so leaderboards and dashboards look alive on demo day.
- Provide known demo logins for one student, one teacher, and one admin, and document them in the root README.

**Quality bar**

- Every page has loading, empty, and error states.
- Every form shows clear validation messages.
- The interface works on a small phone screen and a desktop browser.

**Deployment (basic)**

- Backend and MySQL on one server or a managed host, React built into static files served separately, media folder on persistent storage, and environment variables configured per environment. Record the exact steps in the root README and in the foundation progress file.

## 8. Definition of done for the MVP

The MVP is complete when the following live walkthrough works without manual database edits:

1. A teacher logs in, shows the class join code, and creates an eco-challenge for the class.
2. A student registers with the join code, reads a lesson, completes it, and takes its quiz.
3. The student sees points, a level, and a first badge, and the streak starts.
4. The student submits photo proof for the challenge.
5. The teacher opens the review queue and approves it.
6. The student sees extra points, possibly a new badge or level-up, and moves up the class and school leaderboards.
7. The teacher’s dashboard reflects the new activity.

All seven module progress files and `PROGRESS.md` must show status Done, with verification steps recorded.
