# ExpenseTracker — Railway MySQL Migration Guide

## Safety Guarantees

- **Local DB preserved:** Importing into Railway reads only from the timestamped dump in `../db-backups/` and never alters local `expense_tracker_db`.
- **Empty-target guard:** `import-to-railway.ps1` verifies the target Railway schema has `0` tables before executing any SQL, preventing accidental overwrites or duplicate rows.
- **No `CREATE DATABASE` lock-in:** The Stage 2 dump excludes hardcoded database creation statements so it imports cleanly into Railway's default `railway` database (or any schema name).
- **Flyway history preserved:** `flyway_schema_history` (V1–V5) is included in the dump so Spring Boot `prod` validates checksums cleanly on startup without re-running migrations.
- **GTID & privilege safe:** Exported with `--set-gtid-purged=OFF`, `--single-transaction`, `--routines`, `--triggers`, `--events`, `--hex-blob`, and `utf8mb4`.

## Required Railway MySQL Credentials (From Railway Dashboard)

From your **Railway MySQL service -> Connect / Variables** tab (use the **Public TCP Proxy** URL/host/port when importing from your local PC):

- `RAILWAY_DB_HOST` (e.g., `<public-proxy>.proxy.rlwy.net`)
- `RAILWAY_DB_PORT` (e.g., `<proxy-port>`)
- `RAILWAY_DB_NAME` (typically `railway`)
- `RAILWAY_DB_USERNAME` (typically `root`)
- `RAILWAY_DB_PASSWORD`

*(Inside Railway's private network, the Spring Boot service can instead reference `${{MySQL.MYSQLHOST}}` and `${{MySQL.MYSQLPORT}}` directly.)*

## How to Run (When Approved)

1. Set the target variables only in your temporary PowerShell session (or let the script prompt securely):

```powershell
$env:RAILWAY_DB_HOST = "<proxy-host>"
$env:RAILWAY_DB_PORT = "<proxy-port>"
$env:RAILWAY_DB_NAME = "railway"
$env:RAILWAY_DB_USERNAME = "root"
```

2. Run the import script (password will be prompted securely via `SecureString` and cleared from memory after completion):

```powershell
cd D:\projects\ExpenseTracker
.\db-migration\import-to-railway.ps1
```

3. Compare the output table counts with the local baseline (`users=24`, `user_settings=17`, `notifications=7`, `expenses=5`, `flyway_schema_history=5`, `incomes=3`, `budgets=3`, `family_members=3`, `savings_goals=2`, `savings_transactions=2`, `family_invitations=2`, `planned_transactions=2`, `app_metadata=1`, `families=1`, `user_profiles=1`, `loans=0`, `emi_payments=0`) and verify every orphan check equals `0`.
