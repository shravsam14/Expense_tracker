# ExpenseTracker

A full-stack personal and family financial management application built from scratch with **React + Vite + Tailwind CSS** (Sage & Ivory dark-first identity), **Java 17 + Spring Boot + Spring Security (JWT & BCrypt)**, and **MySQL 8.0+ (Flyway)**.

## Implemented Modules

- **Authentication & Security:** JWT stateless auth, BCrypt password hashing, registration, login (`Remember Me`), protected routes, role-based family permissions.
- **Dashboard (`/`):** Application-calculated balance (Income − Expenses − Reserved Savings − Confirmed EMIs), month-over-month income vs. expense tension, 7-day spending velocity chart, category breakdown, recent activity, budget/savings/loan snapshot, upcoming EMI & planner reminders, and quick actions.
- **Expenses (`/expenses`):** Full CRUD, search, category/payment/date-range filters, sorting, day-grouped stream, optional family sharing toggle.
- **Income (`/income`):** Full CRUD, monthly & overall summaries, category distribution, search/date filters.
- **Analytics (`/analytics`):** Recharts visualizations across Daily, Weekly, Monthly, Yearly, and Custom Date Ranges (`Income vs Expenses`, `6-Month Trends`, `Category Distribution`, `Budget Performance`, `Savings Trajectory`, `Family Shared Comparison`).
- **Budgets (`/budgets`):** Weekly/monthly overall and category-wise limits, live actual spend from expenses, deduplicated summary across overlapping budgets, `On Track` / `Approaching` / `Exceeded` states.
- **Savings (`/savings`):** Goal tracking, contributions & balance-guarded withdrawals, transaction history, auto-completion when targets are reached.
- **Loans / EMI (`/loans`):** Principal/outstanding/interest/duration/EMI tracking, explicit two-step confirmation before recording any EMI payment, payment history, automatic loan closure when paid off.
- **Family (`/family`):** Family groups, `OWNER`/`ADMIN`/`MEMBER` roles, SHA-256 hashed expiring email invitations, personal private view vs. explicitly shared family view.
- **Planner (`/planner`):** Weekly & monthly financial calendar for planned expenses, bills, EMIs, income, and savings without auto-creating ledger entries.
- **Notifications (`/notifications`):** Persisted, deduplicated alerts for budget warnings/breaches, upcoming EMIs, planned bills, and savings milestones.
- **Settings (`/settings`):** Profile management, BCrypt password change, persisted Dark/Light Sage & Ivory theme, preferred currency (default `INR`), and notification preferences.

## Prerequisites

- **Java JDK 17+**
- **Apache Maven 3.9+**
- **Node.js 20+ & npm**
- **MySQL Server 8.0+**

## Database Setup (MySQL 8.0+)

Ensure MySQL is running. Flyway (`V1` through `V5`) automatically creates all tables on backend startup, and the JDBC URL includes `createDatabaseIfNotExist=true`. You may also create the schema explicitly:

```sql
CREATE DATABASE IF NOT EXISTS expense_tracker_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
```

## Running the Backend

1. Navigate to `backend/`:
   ```bash
   cd backend
   ```
2. Create `backend/.env` from `.env.example` (or export OS environment variables):
   ```properties
   DB_HOST=localhost
   DB_PORT=3306
   DB_NAME=expense_tracker_db
   DB_USERNAME=root
   DB_PASSWORD=your_mysql_password
   CORS_ALLOWED_ORIGINS=http://localhost:5173
   JWT_SECRET=replace-with-a-strong-64-char-random-secret-for-production
   ```
3. Build and start Spring Boot:
   ```bash
   mvn clean package
   mvn spring-boot:run
   ```
   Backend runs at `http://localhost:8080`. Health check: `GET http://localhost:8080/api/health`.

## Running the Frontend

1. Navigate to `frontend/`:
   ```bash
   cd frontend
   ```
2. Install dependencies and start the Vite dev server:
   ```bash
   npm install
   npm run dev
   ```
   Frontend runs at `http://localhost:5173` (with `/api` proxied to `http://localhost:8080`).
3. Production build:
   ```bash
   npm run build
   ```

## Deployment

- **Backend & MySQL:** Deployed on Railway (see [DEPLOYMENT.md](./DEPLOYMENT.md)).
- **Web Frontend:** Deployed on Vercel with GitHub continuous deployment configured on `main`.
