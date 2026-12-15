-- Read-only verification script for ExpenseTracker Railway MySQL migration.
-- Replace {{TARGET_SCHEMA}} with your target schema name (e.g., railway) if running manually.

-- 1. Confirm Flyway migration history matches V1..V5
SELECT installed_rank, version, description, script, checksum, success
FROM flyway_schema_history
ORDER BY installed_rank;

-- 2. Confirm exact record counts for all 17 tables
SELECT 'app_metadata' AS table_name, COUNT(*) AS row_count FROM app_metadata
UNION ALL SELECT 'users', COUNT(*) FROM users
UNION ALL SELECT 'user_profiles', COUNT(*) FROM user_profiles
UNION ALL SELECT 'user_settings', COUNT(*) FROM user_settings
UNION ALL SELECT 'expenses', COUNT(*) FROM expenses
UNION ALL SELECT 'incomes', COUNT(*) FROM incomes
UNION ALL SELECT 'budgets', COUNT(*) FROM budgets
UNION ALL SELECT 'savings_goals', COUNT(*) FROM savings_goals
UNION ALL SELECT 'savings_transactions', COUNT(*) FROM savings_transactions
UNION ALL SELECT 'loans', COUNT(*) FROM loans
UNION ALL SELECT 'emi_payments', COUNT(*) FROM emi_payments
UNION ALL SELECT 'families', COUNT(*) FROM families
UNION ALL SELECT 'family_members', COUNT(*) FROM family_members
UNION ALL SELECT 'family_invitations', COUNT(*) FROM family_invitations
UNION ALL SELECT 'planned_transactions', COUNT(*) FROM planned_transactions
UNION ALL SELECT 'notifications', COUNT(*) FROM notifications
UNION ALL SELECT 'flyway_schema_history', COUNT(*) FROM flyway_schema_history;

-- 3. Confirm AUTO_INCREMENT values and table inventory
SELECT table_name, table_rows AS approx_rows, auto_increment
FROM information_schema.tables
WHERE table_schema = DATABASE()
ORDER BY table_name;

-- 4. Relational integrity orphan checks (all counts MUST equal 0)
SELECT 'expenses_orphan_user' AS check_name, COUNT(*) AS orphan_count
FROM expenses e LEFT JOIN users u ON e.user_id = u.id WHERE u.id IS NULL
UNION ALL
SELECT 'incomes_orphan_user', COUNT(*)
FROM incomes i LEFT JOIN users u ON i.user_id = u.id WHERE u.id IS NULL
UNION ALL
SELECT 'budgets_orphan_user', COUNT(*)
FROM budgets b LEFT JOIN users u ON b.user_id = u.id WHERE u.id IS NULL
UNION ALL
SELECT 'savings_goals_orphan_user', COUNT(*)
FROM savings_goals g LEFT JOIN users u ON g.user_id = u.id WHERE u.id IS NULL
UNION ALL
SELECT 'savings_tx_orphan_goal', COUNT(*)
FROM savings_transactions st LEFT JOIN savings_goals g ON st.goal_id = g.id WHERE g.id IS NULL
UNION ALL
SELECT 'family_members_orphan_family', COUNT(*)
FROM family_members fm LEFT JOIN families f ON fm.family_id = f.id WHERE f.id IS NULL
UNION ALL
SELECT 'family_members_orphan_user', COUNT(*)
FROM family_members fm LEFT JOIN users u ON fm.user_id = u.id WHERE u.id IS NULL
UNION ALL
SELECT 'user_settings_orphan_user', COUNT(*)
FROM user_settings s LEFT JOIN users u ON s.user_id = u.id WHERE u.id IS NULL;

-- 5. Confirm zero unexpected discrepancies in triggers, routines, or events
SELECT
    (SELECT COUNT(*) FROM information_schema.triggers WHERE trigger_schema = DATABASE()) AS trigger_count,
    (SELECT COUNT(*) FROM information_schema.routines WHERE routine_schema = DATABASE()) AS routine_count,
    (SELECT COUNT(*) FROM information_schema.events WHERE event_schema = DATABASE()) AS event_count;
