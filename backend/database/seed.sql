-- ============================================================
-- EcoQuest Seed Data
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Institutions
INSERT IGNORE INTO institutions (id, name, type, city, state, country) VALUES
(1, 'Green Valley School', 'school', 'Chennai', 'Tamil Nadu', 'India'),
(2, 'Eco Warriors College', 'college', 'Bengaluru', 'Karnataka', 'India'),
(3, 'Nature First Academy', 'school', 'Mumbai', 'Maharashtra', 'India');

-- 2. Classes (teacher-issued join codes)
INSERT IGNORE INTO classes (id, institution_id, teacher_id, name, join_code) VALUES
(1, 1, 3, 'Grade 9-A', 'ECO9A1'),
(2, 1, 3, 'Grade 9-B', 'ECO9B2'),
(3, 1, 3, 'Grade 10-A', 'ECO10A'),
(4, 2, 9, 'B.Sc Env', 'ECOBSC');

-- 2b. Users (password for all demo accounts: password123)
-- Hash generated for 'password123' with bcryptjs (10 rounds)
INSERT IGNORE INTO users (id, institution_id, class_id, name, email, password_hash, role, grade_class, points_total, level, streak_days, longest_streak, is_active) VALUES
(1, NULL, NULL, 'Dr. Meera Nair', 'superadmin@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'super_admin', NULL, 0, 1, 0, 0, 1),
(2, 1, NULL, 'Rajesh Kumar', 'admin@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'institution_admin', NULL, 120, 1, 3, 3, 1),
(3, 1, 1, 'Priya Sharma', 'teacher@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'teacher', 'Grade 9-A', 240, 2, 5, 5, 1),
(4, 1, 1, 'Aarav Patel', 'student@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student', 'Grade 9-A', 480, 3, 7, 7, 1),
(5, 1, 1, 'Diya Krishnan', 'diya@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student', 'Grade 9-A', 620, 4, 12, 12, 1),
(6, 1, 2, 'Rohan Verma', 'rohan@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student', 'Grade 9-B', 350, 2, 4, 4, 1),
(7, 1, 3, 'Ananya Iyer', 'ananya@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student', 'Grade 10-A', 540, 3, 9, 9, 1),
(8, 2, NULL, 'Vikram Singh', 'vikram@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'institution_admin', NULL, 100, 1, 2, 2, 1),
(9, 2, 4, 'Sneha Reddy', 'sneha@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'teacher', 'B.Sc Env', 310, 2, 6, 6, 1),
(10, 2, 4, 'Karthik Rao', 'karthik@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student', 'B.Sc Year 2', 710, 4, 14, 14, 1),
(11, 2, 4, 'Neha Gupta', 'neha@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student', 'B.Sc Year 1', 410, 3, 5, 5, 1),
(12, 3, NULL, 'Arjun Mehta', 'arjun@ecoquest.com', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'student', 'Grade 8-A', 390, 2, 6, 6, 1);

-- 3. Lessons
INSERT IGNORE INTO lessons (id, title, description, category, difficulty, content_json, duration_minutes, points_reward, order_index, is_published) VALUES
(1, 'Climate Change Basics', 'Understand greenhouse gases, global warming, and how everyday choices affect Earth''s climate.', 'Climate Change', 'beginner', '{"sections":[{"heading":"What is Climate Change?","body":"Climate change refers to long-term shifts in temperatures and weather patterns. Since the 1800s, human activities have been the main driver of climate change, primarily due to burning fossil fuels like coal, oil, and gas."},{"heading":"The Greenhouse Effect","body":"Greenhouse gases like CO2 and methane trap heat in the atmosphere. While a natural greenhouse effect keeps Earth habitable, excess emissions amplify warming and disrupt ecosystems."},{"heading":"How Students Can Help","body":"Conserving electricity, choosing public transit or cycling, reducing meat consumption, and planting trees all measurably lower your carbon footprint."}]}', 15, 25, 1, 1),
(2, 'Biodiversity & Ecosystems', 'Explore why diverse ecosystems matter and how habitat conservation protects endangered species.', 'Biodiversity', 'intermediate', '{"sections":[{"heading":"Why Biodiversity Matters","body":"Biodiversity is the variety of all living things on Earth. Healthy ecosystems provide clean air, fresh water, pollination for crops, and resilience against natural disasters."},{"heading":"Threats to Wildlife","body":"Deforestation, pollution, invasive species, and climate change are accelerating species loss at unprecedented rates."},{"heading":"Local Conservation Actions","body":"Creating native pollinator gardens, avoiding single-use plastics, and supporting local wildlife corridors help protect biodiversity."}]}', 20, 35, 2, 1),
(3, 'Zero-Waste & Recycling', 'Master the 5 Rs of waste management: Refuse, Reduce, Reuse, Repurpose, and Recycle.', 'Waste Management', 'beginner', '{"sections":[{"heading":"Beyond Just Recycling","body":"Recycling is important, but reducing and reusing come first! Less than 10% of plastic ever produced has been recycled."},{"heading":"Composting Organic Waste","body":"Food scraps and yard waste make up over 30% of household trash. Composting turns them into nutrient-rich soil while preventing methane emissions in landfills."}]}', 12, 20, 3, 1),
(4, 'Water Conservation Mastery', 'Learn practical strategies to save freshwater at school, college, and home.', 'Water Conservation', 'intermediate', '{"sections":[{"heading":"The Freshwater Crisis","body":"Only 2.5% of Earth''s water is fresh, and less than 1% is easily accessible. Conserving water protects rivers, aquifers, and communities."},{"heading":"Rainwater Harvesting","body":"Capturing roof rainwater for gardening and flushing can cut municipal water usage by up to 40% in schools and campuses."}]}', 18, 30, 4, 1),
(5, 'Renewable Energy Future', 'Dive into solar, wind, hydro, and geothermal energy systems powering a clean grid.', 'Renewable Energy', 'advanced', '{"sections":[{"heading":"Solar & Wind Power","body":"Solar photovoltaics and wind turbines now generate the cheapest electricity in history in most regions."},{"heading":"Energy Storage & Smart Grids","body":"Battery storage and demand-response grids balance renewable generation when the sun isn''t shining or wind isn''t blowing."}]}', 25, 45, 5, 1),
(6, 'Measuring Your Carbon Footprint', 'Calculate and reduce emissions from transport, food, and digital habits.', 'Climate Change', 'beginner', '{"sections":[{"heading":"What is a Carbon Footprint?","body":"Your carbon footprint is the total greenhouse gas emissions caused directly and indirectly by your daily activities, measured in CO2 equivalent."}]}', 15, 25, 6, 1),
(7, 'Ocean Plastic & Marine Life', 'Discover how microplastics enter food webs and how coastal cleanups make a difference.', 'Waste Management', 'beginner', '{"sections":[{"heading":"The Plastic Tide","body":"Over 8 million tons of plastic enter our oceans every year, harming sea turtles, seabirds, and marine mammals."}]}', 15, 25, 7, 1),
(8, 'Sustainable Urban Gardening', 'Grow herbs and vegetables in small campus spaces using organic methods.', 'Biodiversity', 'intermediate', '{"sections":[{"heading":"Urban Food Systems","body":"Growing food locally cuts transport emissions and reconnects students with seasonal nutrition."}]}', 20, 30, 8, 1);

-- 4. Lesson Progress for demo student
INSERT IGNORE INTO lesson_progress (user_id, lesson_id, status, score, completed_at) VALUES
(4, 1, 'completed', 100, DATE_SUB(NOW(), INTERVAL 5 DAY)),
(4, 3, 'completed', 80, DATE_SUB(NOW(), INTERVAL 3 DAY)),
(4, 2, 'in_progress', 0, NULL);

-- 5. Quizzes & Questions
INSERT IGNORE INTO quizzes (id, lesson_id, title, time_limit_minutes, pass_score, points_reward) VALUES
(1, 1, 'Climate Change Basics Quiz', 10, 60, 30),
(2, 2, 'Biodiversity & Ecosystems Quiz', 10, 60, 35),
(3, 3, 'Zero-Waste & Recycling Quiz', 10, 60, 25);

INSERT IGNORE INTO quiz_questions (id, quiz_id, question_text, options_json, correct_option, explanation, order_index) VALUES
(1, 1, 'Which gas is the primary driver of human-caused global warming?', '["Oxygen","Carbon Dioxide (CO2)","Nitrogen","Argon"]', 1, 'CO2 released from burning fossil fuels accounts for the majority of anthropogenic warming.', 1),
(2, 1, 'Which of these activities has the lowest carbon footprint for a 3 km commute?', '["Driving alone in a petrol car","Cycling or walking","Taking a diesel taxi","Riding a motorbike"]', 1, 'Cycling and walking produce zero tailpipe emissions.', 2),
(3, 1, 'What does the greenhouse effect naturally do for Earth?', '["Freezes the oceans","Keeps Earth warm enough to support life","Blocks all sunlight","Destroys the ozone layer"]', 1, 'Without the natural greenhouse effect, Earth''s average temperature would be around -18°C.', 3),
(4, 2, 'What percentage of household waste is typically organic food and yard waste?', '["About 5%","Over 30%","Exactly 90%","0%"]', 1, 'Organic waste makes up roughly 30-40% of municipal waste and is ideal for composting.', 1),
(5, 2, 'Why are native plants preferred in school pollinator gardens?', '["They need more chemical fertilizer","They are adapted to local climate and support native bees","They never need sunlight","They grow only indoors"]', 1, 'Native plants co-evolved with local pollinators and require less water.', 2),
(6, 3, 'Which comes FIRST in the waste hierarchy?', '["Recycle","Reduce","Incinerate","Landfill"]', 1, 'Reducing consumption prevents waste from being created in the first place.', 1),
(7, 3, 'What gas do food scraps produce when buried in an anaerobic landfill?', '["Methane","Helium","Ozone","Neon"]', 0, 'Decomposing organic matter without oxygen releases methane, a potent greenhouse gas.', 2);

-- 6. Challenges
INSERT IGNORE INTO challenges (id, created_by, institution_id, title, description, category, difficulty, type, points_reward, start_date, end_date, requires_photo, is_active) VALUES
(1, 3, 1, 'Plastic-Free Lunch Day', 'Bring a zero-plastic, reusable lunchbox and water bottle to school today and upload a photo.', 'Waste Management', 'easy', 'daily', 40, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 1, 1),
(2, 3, 1, 'Cycle or Walk to Campus', 'Commute to school or college by bicycle, walking, or public transport instead of a private car.', 'Climate Change', 'easy', 'daily', 35, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 7 DAY), 1, 1),
(3, 3, 1, 'Plant a Native Sapling', 'Plant a native tree or shrub in your yard, campus, or community park and water it.', 'Biodiversity', 'medium', 'weekly', 100, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 1, 1),
(4, 3, 1, 'Home Energy Audit', 'Check and switch off phantom power loads (standby TVs, chargers) for a full week.', 'Renewable Energy', 'medium', 'weekly', 80, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 1, 1),
(5, 3, 1, 'Campus Clean-Up Drive', 'Organize or join a 1-hour litter collection and segregation drive with classmates.', 'Waste Management', 'hard', 'monthly', 200, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 30 DAY), 1, 1),
(6, 3, 1, 'Rainwater Bucket Setup', 'Collect rainwater using a clean container and use it to water plants.', 'Water Conservation', 'medium', 'weekly', 90, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 1, 1);

-- 7. Challenge Submissions
INSERT IGNORE INTO challenge_submissions (id, user_id, challenge_id, description, photo_url, status, reviewed_by, review_note, submitted_at, reviewed_at, points_awarded) VALUES
(1, 4, 1, 'Brought my stainless steel tiffin box and copper water bottle!', NULL, 'approved', 3, 'Great job Aarav! Keep it up!', DATE_SUB(NOW(), INTERVAL 3 DAY), DATE_SUB(NOW(), INTERVAL 2 DAY), 40),
(2, 4, 3, 'Planted a neem sapling near the school garden.', NULL, 'pending', NULL, NULL, DATE_SUB(NOW(), INTERVAL 1 DAY), NULL, 0),
(3, 5, 1, 'Zero-plastic lunch with cloth napkin.', NULL, 'approved', 3, 'Awesome!', DATE_SUB(NOW(), INTERVAL 2 DAY), DATE_SUB(NOW(), INTERVAL 1 DAY), 40),
(4, 6, 2, 'Rode my bicycle 4 km to school today.', NULL, 'pending', NULL, NULL, NOW(), NULL, 0);

-- 8. Badges
INSERT IGNORE INTO badges (id, name, description, criteria_type, criteria_value, points_bonus) VALUES
(1, 'First Step', 'Earn your first 50 Eco-Points', 'points', 50, 10),
(2, 'Eco Scholar', 'Complete 2 environmental lessons', 'lessons', 2, 25),
(3, 'Action Hero', 'Get your first real-world challenge approved', 'challenges', 1, 30),
(4, 'Green Streak 7', 'Maintain a 7-day learning & action streak', 'streak', 7, 50),
(5, 'Planet Champion', 'Reach 500 Eco-Points', 'points', 500, 75),
(6, 'Master Educator', 'Complete 5 environmental lessons', 'lessons', 5, 60);

INSERT IGNORE INTO user_badges (user_id, badge_id) VALUES
(4, 1), (4, 2), (4, 3), (4, 4),
(5, 1), (5, 2), (5, 5);

-- 9. Rewards
INSERT IGNORE INTO rewards (id, institution_id, name, description, points_cost, quantity_available, category, is_active) VALUES
(1, NULL, 'Bamboo Eco Water Bottle', 'Insulated stainless steel & bamboo cap reusable bottle.', 300, 25, 'Lifestyle', 1),
(2, NULL, 'Tree Sapling & Pot Kit', 'Grow your own native Tulsi or Neem plant at home.', 150, 50, 'Gardening', 1),
(3, NULL, 'EcoQuest Organic Tote Bag', '100% organic cotton canvas tote with EcoQuest emblem.', 200, 40, 'Merchandise', 1),
(4, NULL, 'Solar Desk Lamp', 'Rechargeable solar-powered LED study lamp.', 600, 15, 'Tech', 1),
(5, NULL, 'Green Certificate of Excellence', 'Signed digital & printed certificate from your institution.', 100, 200, 'Recognition', 1);

-- 10. Competitions
INSERT IGNORE INTO competitions (id, institution_id, name, description, type, start_date, end_date, status, created_by) VALUES
(1, NULL, 'Inter-School Green Olympiad 2026', 'Compete across schools & colleges to earn the most verified eco-points this month!', 'inter_institution', DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 25 DAY), 'active', 2),
(2, 1, 'Green Valley House Cup', 'Individual student challenge sprint for Term 2.', 'individual', CURDATE(), DATE_ADD(CURDATE(), INTERVAL 14 DAY), 'active', 3),
(3, NULL, 'Zero-Waste Campus Challenge', 'Team competition for reducing campus plastic waste.', 'team', DATE_ADD(CURDATE(), INTERVAL 5 DAY), DATE_ADD(CURDATE(), INTERVAL 35 DAY), 'upcoming', 2),
(4, 1, 'Eco Club Tree-Planting Marathon', 'Inter-club competition to plant and document native saplings.', 'club', DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 18 DAY), 'active', 3),
(5, NULL, 'Earth Week Quiz Championship', 'National eco-literacy quiz sprint across all partner schools.', 'inter_institution', DATE_SUB(CURDATE(), INTERVAL 30 DAY), DATE_SUB(CURDATE(), INTERVAL 10 DAY), 'completed', 1);

INSERT IGNORE INTO competition_participants (competition_id, user_id, team_name, points_earned, `rank`) VALUES
(1, 10, 'Solar Titans', 710, 1),
(1, 5, 'Eco Sparks', 620, 2),
(1, 7, 'Green Ninjas', 540, 3),
(1, 4, 'Green Ninjas', 480, 4),
(1, 11, 'Solar Titans', 410, 5),
(1, 12, 'Nature Scouts', 390, 6),
(1, 6, 'Eco Sparks', 350, 7),
(2, 5, NULL, 620, 1),
(2, 7, NULL, 540, 2),
(2, 4, NULL, 480, 3),
(2, 6, NULL, 350, 4),
(4, 5, 'Green Valley Eco Club', 240, 1),
(4, 4, 'Green Valley Eco Club', 190, 2),
(4, 7, 'Zero Waste Warriors', 175, 3),
(4, 6, 'Green Valley Eco Club', 130, 4),
(5, 10, 'Eco Warriors College', 680, 1),
(5, 5, 'Green Valley School', 590, 2),
(5, 7, 'Green Valley School', 510, 3),
(5, 4, 'Green Valley School', 440, 4),
(5, 12, 'Nature First Academy', 370, 5);

-- 11. Clubs
INSERT IGNORE INTO clubs (id, institution_id, name, description, created_by) VALUES
(1, 1, 'Green Valley Eco Club', 'Student-led campus sustainability & tree planting club.', 3),
(2, 1, 'Zero Waste Warriors', 'Focused on campus composting and plastic reduction.', 3),
(3, 2, 'Solar & Clean Tech Society', 'College club exploring renewable energy projects.', 9);

INSERT IGNORE INTO club_members (club_id, user_id, role) VALUES
(1, 4, 'leader'), (1, 5, 'member'), (1, 6, 'member'), (2, 7, 'leader'), (3, 10, 'leader');

-- 12. Activity Logs (populated across last 30 days for week/month/all-time leaderboards & charts)
INSERT IGNORE INTO activity_logs (user_id, action_type, points_earned, description, created_at) VALUES
(4, 'lesson_complete', 25, 'Completed Climate Change Basics', DATE_SUB(NOW(), INTERVAL 6 DAY)),
(4, 'quiz_pass', 30, 'Passed Climate Change Quiz (100%)', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(4, 'challenge_complete', 40, 'Approved: Plastic-Free Lunch Day', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(4, 'lesson_complete', 20, 'Completed Zero-Waste & Recycling', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(4, 'badge_bonus', 50, 'Earned Green Streak 7 Badge', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(4, 'quiz_pass', 25, 'Passed Zero-Waste Quiz (80%)', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(5, 'challenge_complete', 40, 'Approved: Plastic-Free Lunch Day', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(5, 'lesson_complete', 35, 'Completed Biodiversity & Ecosystems', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(5, 'quiz_pass', 35, 'Passed Biodiversity Quiz (100%)', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(5, 'challenge_complete', 100, 'Approved: Plant a Native Sapling', DATE_SUB(NOW(), INTERVAL 12 DAY)),
(6, 'lesson_complete', 25, 'Completed Climate Change Basics', DATE_SUB(NOW(), INTERVAL 5 DAY)),
(6, 'quiz_pass', 20, 'Passed Climate Change Quiz (67%)', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(7, 'lesson_complete', 30, 'Completed Water Conservation Mastery', DATE_SUB(NOW(), INTERVAL 6 DAY)),
(7, 'challenge_complete', 90, 'Approved: Rainwater Bucket Setup', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(7, 'quiz_pass', 35, 'Passed Biodiversity Quiz (90%)', DATE_SUB(NOW(), INTERVAL 15 DAY)),
(10, 'lesson_complete', 45, 'Completed Renewable Energy Future', DATE_SUB(NOW(), INTERVAL 1 DAY)),
(10, 'challenge_complete', 200, 'Approved: Campus Clean-Up Drive', DATE_SUB(NOW(), INTERVAL 4 DAY)),
(10, 'quiz_pass', 35, 'Passed Biodiversity Quiz (100%)', DATE_SUB(NOW(), INTERVAL 10 DAY)),
(11, 'lesson_complete', 25, 'Completed Ocean Plastic & Marine Life', DATE_SUB(NOW(), INTERVAL 3 DAY)),
(11, 'challenge_complete', 35, 'Approved: Cycle or Walk to Campus', DATE_SUB(NOW(), INTERVAL 8 DAY)),
(12, 'lesson_complete', 25, 'Completed Measuring Your Carbon Footprint', DATE_SUB(NOW(), INTERVAL 2 DAY)),
(12, 'challenge_complete', 80, 'Approved: Home Energy Audit', DATE_SUB(NOW(), INTERVAL 11 DAY));

-- 12b. Activity Days (for streak tracking)
INSERT IGNORE INTO activity_days (user_id, activity_date) VALUES
(4, DATE_SUB(CURDATE(), INTERVAL 6 DAY)),
(4, DATE_SUB(CURDATE(), INTERVAL 5 DAY)),
(4, DATE_SUB(CURDATE(), INTERVAL 4 DAY)),
(4, DATE_SUB(CURDATE(), INTERVAL 3 DAY)),
(4, DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
(4, DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(4, CURDATE()),
(5, DATE_SUB(CURDATE(), INTERVAL 2 DAY)),
(5, DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(5, CURDATE()),
(10, DATE_SUB(CURDATE(), INTERVAL 1 DAY)),
(10, CURDATE());

-- 13. Notifications
INSERT IGNORE INTO notifications (user_id, title, message, type, is_read) VALUES
(4, 'Challenge Approved! 🌿', 'Your Plastic-Free Lunch Day submission was approved (+40 pts).', 'challenge', 0),
(4, '7-Day Streak! 🔥', 'You maintained a 7-day eco-streak and earned 50 bonus points!', 'badge', 0),
(4, 'New Competition Active', 'Inter-School Green Olympiad 2026 is now live. Join now!', 'competition', 1),
(3, 'Pending Review', 'Aarav Patel submitted "Plant a Native Sapling" for verification.', 'submission', 0),
(3, 'Pending Review', 'Rohan Verma submitted "Cycle or Walk to Campus" for verification.', 'submission', 0);

-- 14. Levels
INSERT IGNORE INTO levels (id, name, min_points, level_order) VALUES
(1, 'Seedling', 0, 1),
(2, 'Sapling', 200, 2),
(3, 'Young Tree', 450, 3),
(4, 'Mighty Tree', 750, 4),
(5, 'Forest Guardian', 1200, 5);

-- 15. Extra MVP Badges
INSERT IGNORE INTO badges (id, name, description, criteria_type, criteria_value, points_bonus) VALUES
(7, 'First Sprout', 'Complete your very first environmental lesson', 'first_lesson', 1, 15),
(8, 'Quiz Whiz', 'Pass 2 environmental quizzes', 'quizzes_passed', 2, 30),
(9, 'Perfectionist', 'Score 100% on any quiz', 'perfect_quiz', 1, 40);

SET FOREIGN_KEY_CHECKS = 1;
