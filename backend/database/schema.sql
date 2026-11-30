-- ============================================================
-- EcoQuest Eco-Learning Platform — Database Schema
-- Generated: 2026-11-30
-- ============================================================

SET FOREIGN_KEY_CHECKS = 0;
SET SQL_MODE = 'STRICT_TRANS_TABLES,NO_ZERO_IN_DATE,NO_ZERO_DATE,ERROR_FOR_DIVISION_BY_ZERO,NO_ENGINE_SUBSTITUTION';

-- Drop tables in reverse dependency order
DROP TABLE IF EXISTS reward_events;
DROP TABLE IF EXISTS activity_days;
DROP TABLE IF EXISTS levels;
DROP TABLE IF EXISTS refresh_tokens;
DROP TABLE IF EXISTS activity_logs;
DROP TABLE IF EXISTS notifications;
DROP TABLE IF EXISTS club_members;
DROP TABLE IF EXISTS clubs;
DROP TABLE IF EXISTS competition_participants;
DROP TABLE IF EXISTS competitions;
DROP TABLE IF EXISTS reward_redemptions;
DROP TABLE IF EXISTS rewards;
DROP TABLE IF EXISTS user_badges;
DROP TABLE IF EXISTS badges;
DROP TABLE IF EXISTS challenge_submissions;
DROP TABLE IF EXISTS challenges;
DROP TABLE IF EXISTS quiz_attempts;
DROP TABLE IF EXISTS quiz_questions;
DROP TABLE IF EXISTS quizzes;
DROP TABLE IF EXISTS lesson_progress;
DROP TABLE IF EXISTS lessons;
DROP TABLE IF EXISTS users;
DROP TABLE IF EXISTS classes;
DROP TABLE IF EXISTS institutions;

SET FOREIGN_KEY_CHECKS = 1;

-- ============================================================
-- TABLE 1: institutions
-- ============================================================
CREATE TABLE institutions (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name            VARCHAR(255) NOT NULL,
    type            ENUM('school','college') NOT NULL,
    city            VARCHAR(100) NOT NULL,
    state           VARCHAR(100) NOT NULL,
    country         VARCHAR(100) NOT NULL DEFAULT 'India',
    logo_url        VARCHAR(500) NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_institutions_type  (type),
    INDEX idx_institutions_city  (city),
    INDEX idx_institutions_state (state)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 2: users
-- ============================================================
CREATE TABLE users (
    id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    institution_id      INT UNSIGNED NULL,
    class_id            INT UNSIGNED NULL,
    name                VARCHAR(255) NOT NULL,
    email               VARCHAR(255) NOT NULL,
    password_hash       VARCHAR(255) NOT NULL,
    role                ENUM('student','teacher','institution_admin','super_admin') NOT NULL DEFAULT 'student',
    grade_class         VARCHAR(50) NULL,
    points_total        INT NOT NULL DEFAULT 0,
    level               INT NOT NULL DEFAULT 1,
    streak_days         INT NOT NULL DEFAULT 0,
    longest_streak      INT NOT NULL DEFAULT 0,
    leaderboard_opt_out TINYINT(1) NOT NULL DEFAULT 0,
    last_active         DATETIME NULL,
    avatar_url          VARCHAR(500) NULL,
    is_active           TINYINT(1) NOT NULL DEFAULT 1,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_users_email          (email),
    INDEX idx_users_institution_id     (institution_id),
    INDEX idx_users_class_id           (class_id),
    INDEX idx_users_role               (role),
    INDEX idx_users_points_total       (points_total),
    INDEX idx_users_level              (level),
    INDEX idx_users_is_active          (is_active),
    CONSTRAINT fk_users_institution FOREIGN KEY (institution_id)
        REFERENCES institutions (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 2b: classes
-- ============================================================
CREATE TABLE classes (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    institution_id  INT UNSIGNED NOT NULL,
    teacher_id      INT UNSIGNED NULL,
    name            VARCHAR(100) NOT NULL,
    join_code       VARCHAR(20) NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_classes_join_code   (join_code),
    INDEX idx_classes_institution     (institution_id),
    INDEX idx_classes_teacher         (teacher_id),
    CONSTRAINT fk_classes_institution FOREIGN KEY (institution_id)
        REFERENCES institutions (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_classes_teacher FOREIGN KEY (teacher_id)
        REFERENCES users (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 2c: refresh_tokens
-- ============================================================
CREATE TABLE refresh_tokens (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id     INT UNSIGNED NOT NULL,
    token_hash  VARCHAR(64) NOT NULL,
    expires_at  DATETIME NOT NULL,
    revoked     TINYINT(1) NOT NULL DEFAULT 0,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_rt_token_hash (token_hash),
    INDEX idx_rt_user (user_id),
    CONSTRAINT fk_rt_user FOREIGN KEY (user_id)
        REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 3: lessons
-- ============================================================
CREATE TABLE lessons (
    id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
    title             VARCHAR(255) NOT NULL,
    description       TEXT NOT NULL,
    category          VARCHAR(100) NOT NULL,
    difficulty        ENUM('beginner','intermediate','advanced') NOT NULL DEFAULT 'beginner',
    content_json      TEXT NULL,
    duration_minutes  INT NOT NULL DEFAULT 15,
    points_reward     INT NOT NULL DEFAULT 10,
    thumbnail_url     VARCHAR(500) NULL,
    order_index       INT NOT NULL DEFAULT 0,
    is_published      TINYINT(1) NOT NULL DEFAULT 1,
    created_at        DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_lessons_category    (category),
    INDEX idx_lessons_difficulty  (difficulty),
    INDEX idx_lessons_order_index (order_index),
    INDEX idx_lessons_is_published(is_published)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 4: lesson_progress
-- ============================================================
CREATE TABLE lesson_progress (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id       INT UNSIGNED NOT NULL,
    lesson_id     INT UNSIGNED NOT NULL,
    status        ENUM('not_started','in_progress','completed') NOT NULL DEFAULT 'not_started',
    score         INT NOT NULL DEFAULT 0,
    completed_at  DATETIME NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_user_lesson        (user_id, lesson_id),
    INDEX idx_lesson_progress_user   (user_id),
    INDEX idx_lesson_progress_lesson (lesson_id),
    INDEX idx_lesson_progress_status (status),
    CONSTRAINT fk_lp_user   FOREIGN KEY (user_id)   REFERENCES users   (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_lp_lesson FOREIGN KEY (lesson_id) REFERENCES lessons (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 5: quizzes
-- ============================================================
CREATE TABLE quizzes (
    id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    lesson_id           INT UNSIGNED NOT NULL,
    title               VARCHAR(255) NOT NULL,
    time_limit_minutes  INT NOT NULL DEFAULT 10,
    pass_score          INT NOT NULL DEFAULT 60,
    points_reward       INT NOT NULL DEFAULT 20,
    is_daily_eligible   TINYINT(1) NOT NULL DEFAULT 1,
    PRIMARY KEY (id),
    INDEX idx_quizzes_lesson (lesson_id),
    CONSTRAINT fk_quizzes_lesson FOREIGN KEY (lesson_id)
        REFERENCES lessons (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 6: quiz_questions
-- ============================================================
CREATE TABLE quiz_questions (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    quiz_id         INT UNSIGNED NOT NULL,
    question_text   TEXT NOT NULL,
    options_json    TEXT NOT NULL,
    correct_option  TINYINT NOT NULL COMMENT '0-based index of correct option',
    explanation     TEXT NULL,
    order_index     INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    INDEX idx_qquestions_quiz        (quiz_id),
    INDEX idx_qquestions_order_index (order_index),
    CONSTRAINT fk_quiz_questions_quiz FOREIGN KEY (quiz_id)
        REFERENCES quizzes (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 7: quiz_attempts
-- ============================================================
CREATE TABLE quiz_attempts (
    id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id             INT UNSIGNED NOT NULL,
    quiz_id             INT UNSIGNED NOT NULL,
    answers_json        TEXT NULL,
    shuffled_order_json TEXT NULL,
    score               INT NOT NULL DEFAULT 0,
    passed              TINYINT(1) NOT NULL DEFAULT 0,
    status              ENUM('in_progress','completed','expired') NOT NULL DEFAULT 'completed',
    started_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at          DATETIME NULL,
    completed_at        DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_quiz_attempts_user   (user_id),
    INDEX idx_quiz_attempts_quiz   (quiz_id),
    INDEX idx_quiz_attempts_passed (passed),
    INDEX idx_quiz_attempts_status (status),
    CONSTRAINT fk_qa_user FOREIGN KEY (user_id) REFERENCES users   (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_qa_quiz FOREIGN KEY (quiz_id) REFERENCES quizzes (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 8: challenges
-- ============================================================
CREATE TABLE challenges (
    id                 INT UNSIGNED NOT NULL AUTO_INCREMENT,
    created_by         INT UNSIGNED NOT NULL,
    institution_id     INT UNSIGNED NULL,
    class_id           INT UNSIGNED NULL,
    title              VARCHAR(255) NOT NULL,
    description        TEXT NOT NULL,
    proof_instructions TEXT NULL,
    category           VARCHAR(100) NOT NULL,
    difficulty         ENUM('easy','medium','hard') NOT NULL DEFAULT 'easy',
    type               ENUM('daily','weekly','monthly') NOT NULL DEFAULT 'daily',
    repeat_rule        ENUM('once','daily','weekly','monthly') NOT NULL DEFAULT 'once',
    points_reward      INT NOT NULL DEFAULT 50,
    start_date         DATE NOT NULL,
    end_date           DATE NOT NULL,
    requires_photo     TINYINT(1) NOT NULL DEFAULT 1,
    is_active          TINYINT(1) NOT NULL DEFAULT 1,
    created_at         DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_challenges_created_by     (created_by),
    INDEX idx_challenges_institution_id (institution_id),
    INDEX idx_challenges_class_id       (class_id),
    INDEX idx_challenges_type           (type),
    INDEX idx_challenges_difficulty     (difficulty),
    INDEX idx_challenges_category       (category),
    INDEX idx_challenges_is_active      (is_active),
    INDEX idx_challenges_dates          (start_date, end_date),
    CONSTRAINT fk_challenges_created_by    FOREIGN KEY (created_by)     REFERENCES users         (id) ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT fk_challenges_institution   FOREIGN KEY (institution_id) REFERENCES institutions  (id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_challenges_class         FOREIGN KEY (class_id)       REFERENCES classes       (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 9: challenge_submissions
-- ============================================================
CREATE TABLE challenge_submissions (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id         INT UNSIGNED NOT NULL,
    challenge_id    INT UNSIGNED NOT NULL,
    description     TEXT NULL,
    photo_url       VARCHAR(500) NULL,
    photo_hash      VARCHAR(64) NULL,
    status          ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    reviewed_by     INT UNSIGNED NULL,
    review_note     TEXT NULL,
    submitted_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    reviewed_at     DATETIME NULL,
    points_awarded  INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    INDEX idx_cs_user        (user_id),
    INDEX idx_cs_challenge   (challenge_id),
    INDEX idx_cs_status      (status),
    INDEX idx_cs_reviewed_by (reviewed_by),
    INDEX idx_cs_photo_hash  (challenge_id, photo_hash),
    CONSTRAINT fk_cs_user        FOREIGN KEY (user_id)      REFERENCES users      (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_cs_challenge   FOREIGN KEY (challenge_id) REFERENCES challenges (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_cs_reviewed_by FOREIGN KEY (reviewed_by)  REFERENCES users      (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 10: badges
-- ============================================================
CREATE TABLE badges (
    id                INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name              VARCHAR(100) NOT NULL,
    description       TEXT NOT NULL,
    icon_url          VARCHAR(500) NULL,
    criteria_type     ENUM('points','lessons','challenges','streak','first_lesson','quizzes_passed','perfect_quiz','category_challenges') NOT NULL,
    criteria_value    INT NOT NULL,
    criteria_category VARCHAR(100) NULL,
    points_bonus      INT NOT NULL DEFAULT 0,
    PRIMARY KEY (id),
    INDEX idx_badges_criteria_type (criteria_type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 11: user_badges
-- ============================================================
CREATE TABLE user_badges (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id    INT UNSIGNED NOT NULL,
    badge_id   INT UNSIGNED NOT NULL,
    earned_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_user_badge       (user_id, badge_id),
    INDEX idx_user_badges_user     (user_id),
    INDEX idx_user_badges_badge    (badge_id),
    CONSTRAINT fk_ub_user  FOREIGN KEY (user_id)  REFERENCES users  (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_ub_badge FOREIGN KEY (badge_id) REFERENCES badges (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 12: rewards
-- ============================================================
CREATE TABLE rewards (
    id                  INT UNSIGNED NOT NULL AUTO_INCREMENT,
    institution_id      INT UNSIGNED NULL,
    name                VARCHAR(255) NOT NULL,
    description         TEXT NOT NULL,
    points_cost         INT NOT NULL,
    quantity_available  INT NOT NULL DEFAULT -1 COMMENT '-1 means unlimited',
    category            VARCHAR(100) NOT NULL,
    is_active           TINYINT(1) NOT NULL DEFAULT 1,
    created_at          DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_rewards_institution (institution_id),
    INDEX idx_rewards_category    (category),
    INDEX idx_rewards_is_active   (is_active),
    INDEX idx_rewards_points_cost (points_cost),
    CONSTRAINT fk_rewards_institution FOREIGN KEY (institution_id)
        REFERENCES institutions (id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 13: reward_redemptions
-- ============================================================
CREATE TABLE reward_redemptions (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id       INT UNSIGNED NOT NULL,
    reward_id     INT UNSIGNED NOT NULL,
    points_spent  INT NOT NULL,
    status        ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
    redeemed_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_rr_user      (user_id),
    INDEX idx_rr_reward    (reward_id),
    INDEX idx_rr_status    (status),
    CONSTRAINT fk_rr_user   FOREIGN KEY (user_id)   REFERENCES users    (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_rr_reward FOREIGN KEY (reward_id) REFERENCES rewards  (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 14: competitions
-- ============================================================
CREATE TABLE competitions (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    institution_id  INT UNSIGNED NULL,
    name            VARCHAR(255) NOT NULL,
    description     TEXT NULL,
    type            ENUM('individual','team','club','inter_institution') NOT NULL DEFAULT 'individual',
    start_date      DATE NOT NULL,
    end_date        DATE NOT NULL,
    status          ENUM('upcoming','active','completed') NOT NULL DEFAULT 'upcoming',
    created_by      INT UNSIGNED NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_competitions_institution (institution_id),
    INDEX idx_competitions_created_by  (created_by),
    INDEX idx_competitions_status      (status),
    INDEX idx_competitions_type        (type),
    INDEX idx_competitions_dates       (start_date, end_date),
    CONSTRAINT fk_comp_institution FOREIGN KEY (institution_id) REFERENCES institutions (id) ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT fk_comp_created_by  FOREIGN KEY (created_by)     REFERENCES users        (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 15: competition_participants
-- ============================================================
CREATE TABLE competition_participants (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    competition_id   INT UNSIGNED NOT NULL,
    user_id          INT UNSIGNED NOT NULL,
    team_name        VARCHAR(100) NULL,
    points_earned    INT NOT NULL DEFAULT 0,
    `rank`           INT NULL,
    PRIMARY KEY (id),
    INDEX idx_cp_competition (competition_id),
    INDEX idx_cp_user        (user_id),
    INDEX idx_cp_rank        (`rank`),
    CONSTRAINT fk_cp_competition FOREIGN KEY (competition_id) REFERENCES competitions (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_cp_user        FOREIGN KEY (user_id)        REFERENCES users        (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 16: clubs
-- ============================================================
CREATE TABLE clubs (
    id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
    institution_id  INT UNSIGNED NOT NULL,
    name            VARCHAR(255) NOT NULL,
    description     TEXT NULL,
    created_by      INT UNSIGNED NOT NULL,
    created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_clubs_institution (institution_id),
    INDEX idx_clubs_created_by  (created_by),
    CONSTRAINT fk_clubs_institution FOREIGN KEY (institution_id) REFERENCES institutions (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_clubs_created_by  FOREIGN KEY (created_by)     REFERENCES users        (id) ON DELETE RESTRICT ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 17: club_members
-- ============================================================
CREATE TABLE club_members (
    id         INT UNSIGNED NOT NULL AUTO_INCREMENT,
    club_id    INT UNSIGNED NOT NULL,
    user_id    INT UNSIGNED NOT NULL,
    role       ENUM('leader','member') NOT NULL DEFAULT 'member',
    joined_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_club_member    (club_id, user_id),
    INDEX idx_cm_club  (club_id),
    INDEX idx_cm_user  (user_id),
    CONSTRAINT fk_cm_club FOREIGN KEY (club_id) REFERENCES clubs (id) ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT fk_cm_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 18: notifications
-- ============================================================
CREATE TABLE notifications (
    id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id     INT UNSIGNED NOT NULL,
    title       VARCHAR(255) NOT NULL,
    message     TEXT NOT NULL,
    type        VARCHAR(50) NOT NULL,
    is_read     TINYINT(1) NOT NULL DEFAULT 0,
    created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_notifications_user    (user_id),
    INDEX idx_notifications_type    (type),
    INDEX idx_notifications_is_read (is_read),
    INDEX idx_notifications_created (created_at),
    CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 19: activity_logs
-- ============================================================
CREATE TABLE activity_logs (
    id               INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id          INT UNSIGNED NOT NULL,
    action_type      VARCHAR(100) NOT NULL,
    points_earned    INT NOT NULL DEFAULT 0,
    description      TEXT NULL,
    idempotency_key  VARCHAR(128) NULL,
    created_at       DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    UNIQUE KEY uq_al_idempotency (idempotency_key),
    INDEX idx_al_user            (user_id),
    INDEX idx_al_action_type     (action_type),
    INDEX idx_al_created_at      (created_at),
    CONSTRAINT fk_al_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 20: levels
-- ============================================================
CREATE TABLE levels (
    id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
    name         VARCHAR(100) NOT NULL,
    min_points   INT NOT NULL,
    level_order  INT NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_levels_order (level_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 21: activity_days (IST calendar dates for streaks)
-- ============================================================
CREATE TABLE activity_days (
    id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id        INT UNSIGNED NOT NULL,
    activity_date  DATE NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uq_ad_user_date (user_id, activity_date),
    INDEX idx_ad_user (user_id),
    CONSTRAINT fk_ad_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- TABLE 22: reward_events (unseen level-up / badge celebrations)
-- ============================================================
CREATE TABLE reward_events (
    id            INT UNSIGNED NOT NULL AUTO_INCREMENT,
    user_id       INT UNSIGNED NOT NULL,
    event_type    ENUM('level_up','badge') NOT NULL,
    reference_id  INT UNSIGNED NULL,
    title         VARCHAR(255) NOT NULL,
    description   TEXT NULL,
    is_seen       TINYINT(1) NOT NULL DEFAULT 0,
    created_at    DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (id),
    INDEX idx_re_user_seen (user_id, is_seen),
    CONSTRAINT fk_re_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ============================================================
-- End of schema.sql — 24 tables created
-- ============================================================
