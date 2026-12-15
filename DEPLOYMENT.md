# ExpenseTracker — Production Deployment Guide (Railway + Vercel)

## Architecture Summary

- **Database:** Railway MySQL 8+ (migrated from local `expense_tracker_db` backup)
- **Backend:** Railway Spring Boot 3.4 / Java 17 (`backend/Dockerfile` + `backend/railway.toml`, profile `prod`)
- **Frontend:** Vercel React + Vite (`frontend/vercel.json`)

---

## Step 1: Provision Railway MySQL & Import Local Backup (Requires Railway Credentials)

1. In Railway Dashboard, create a project and add a **MySQL** database service.
2. Copy the **Public Proxy** host, port, database name, user, and password from Railway MySQL → **Connect**.
3. Run the non-destructive migration script from `D:\projects\ExpenseTracker`:
   ```powershell
   .\db-migration\import-to-railway.ps1
   ```
4. Confirm all 17 tables (`users=24`, `flyway_schema_history=5`, etc.) and `0` orphan FK rows.

---

## Step 2: Deploy Spring Boot Backend on Railway

1. Create a new Railway service connected to this repository with **Root Directory** set to `backend` (so `backend/Dockerfile` and `backend/railway.toml` are detected automatically).
2. *(Optional for profile photo persistence)* Attach a **Railway Volume** mounted at `/data/uploads`.
3. Add these environment variables in Railway Backend → **Variables**:
   - `SPRING_PROFILES_ACTIVE=prod`
   - `PORT=8080`
   - `DB_HOST=${{MySQL.MYSQLHOST}}`
   - `DB_PORT=${{MySQL.MYSQLPORT}}`
   - `DB_NAME=${{MySQL.MYSQLDATABASE}}`
   - `DB_USERNAME=${{MySQL.MYSQLUSER}}`
   - `DB_PASSWORD=${{MySQL.MYSQLPASSWORD}}`
   - `JWT_SECRET=<cryptographically-random-64+-char-secret>`
   - `CORS_ALLOWED_ORIGINS=https://your-vercel-domain.vercel.app`
   - `PROFILE_UPLOAD_DIR=/data/uploads/profile-photos`
4. Deploy and verify `GET https://<your-railway-domain>.up.railway.app/api/health` returns `"status":"UP"` with `MySQL` and Flyway `currentVersion: "5"`.

---

## Step 3: Deploy React Frontend on Vercel

1. Import the repository in Vercel with **Root Directory** set to `frontend`.
   - Build Command: `npm run build`
   - Output Directory: `dist`
2. Set Vercel Environment Variable (`Production` & `Preview`):
   - `VITE_API_BASE_URL=https://<your-railway-domain>.up.railway.app/api`
3. Deploy and copy your live `https://...vercel.app` URL into Railway Backend's `CORS_ALLOWED_ORIGINS` variable (redeploy backend if changed).
4. Verify registration, login, dashboard, CRUD modules, and SPA route refreshes.
