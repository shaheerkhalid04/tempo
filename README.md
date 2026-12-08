# Tempo

Plan. Focus. Breathe. A deadline planner for students that also keeps an eye on how the workload feels.

Tempo is a planning and self-reflection tool. It does not give medical or mental health advice.

Live site: https://tempo-eight-ashy.vercel.app

## Group members

* Shaheer Khalid
* Rameen Zafar

## Screenshots

All screenshots use the demo data from `npm run seed`.

### Login and signup

![Login page](docs/screenshots/01-login.png)

![Signup page](docs/screenshots/02-signup.png)

### Dashboard

![Dashboard with Today's Top 3, calendar, study streak and upcoming deadlines](docs/screenshots/03-dashboard.png)

### Study planner

![Planner with type tabs, task list and Pomodoro timer](docs/screenshots/04-planner.png)

### Stress check-in

![Daily stress check-in and the last 30 days](docs/screenshots/05-stress-checkin.png)

### Analytics

![Progress totals, stress trend, subject progress and weekly workload](docs/screenshots/06-analytics.png)

### Settings

![Courses, profile and password settings](docs/screenshots/07-settings.png)

### On a phone

<img src="docs/screenshots/08-mobile-dashboard.png" alt="Dashboard on a phone screen" width="300">

## Features

* Accounts with signup, login and logout
* Courses and tasks (assignment, quiz, project) with priority, due date and estimated hours
* Dashboard with Today's Top 3, calendar with deadline markers, upcoming deadlines and study streak
* Planner with type tabs, week and month filters, search, days left and a Pomodoro timer
* Daily stress check-in (1 to 5 plus a note), one per day and editable
* Analytics: tasks completed, study hours, average stress, stress trend, subject progress and a 7 day workload chart

## Tech stack

React (Vite), Bootstrap 5, react-router, Recharts, date-fns, Express, SQLite through `@libsql/client` (Turso in production), bcryptjs and JWT.

## Run locally

You need Node.js 20.19 or newer.

```powershell
npm install
```

```powershell
npm run seed
```

```powershell
npm run dev
```

Open http://localhost:5173. The API runs on port 3001. The database is the file `local.db`, and tables are created automatically.

The seed creates a demo account, `demo@tempo.test`. Its password is in `db/seed.js`. Seeding again resets only that account.

A `.env` file is optional locally. To use one, copy `.env.example` to `.env`.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Starts the API and the React dev server together |
| `npm run build` | Builds the frontend into `client/dist` |
| `npm run seed` | Creates the demo user and sample data |
| `bash scripts/test-api.sh` | Tests every endpoint with curl (use Git Bash on Windows, with `npm run dev` running) |

## Project layout

```
api/index.js            Express app, exported as the Vercel function
api/_lib/db.js          Database connection, creates tables
api/_lib/auth.js        JWT cookie and protected route middleware
api/_lib/validation.js  Server side input checks
api/_lib/routes/        One file per resource
client/                 React app
db/schema.sql           Tables and indexes
db/seed.js              Demo data
scripts/                Local dev server and API tests
vercel.json             Deployment settings
```

## API

All routes except health, signup, login and logout need the login cookie. Errors look like `{ "error": "message" }`.

| Method and path | Purpose |
| --- | --- |
| `GET /api/health` | Server check |
| `POST /api/auth/signup`, `login`, `logout` | Account access |
| `GET /api/auth/me`, `PUT /api/auth/me` | Read or rename the current user |
| `PUT /api/auth/password` | Change password |
| `GET, POST /api/courses`, `PUT, DELETE /api/courses/:id` | Courses |
| `GET, POST /api/tasks`, `GET, PUT, DELETE /api/tasks/:id` | Tasks. List filters: `type`, `status`, `from`, `to`, `q` |
| `PATCH /api/tasks/:id/status` | Mark done or pending |
| `GET /api/dashboard?today=` | Home screen data |
| `GET /api/checkins`, `GET, PUT, DELETE /api/checkins/:date` | Stress check-ins |
| `GET /api/analytics?today=&days=` | Progress statistics (7, 30 or 90 days) |

## How it works (viva notes)

* **Login:** the password is hashed with bcrypt. After login the server signs a JWT and stores it in an httpOnly cookie, so page scripts cannot read it. No sessions are kept in server memory, which suits serverless.
* **User scoping:** every query includes `user_id = ?` with the id taken from the verified token, never from the request body.
* **SQL safety:** values are always passed as parameters.
* **Today's Top 3:** pending tasks ordered by due date, then priority (high, medium, low). Overdue tasks come first.
* **Study streak:** consecutive days with at least one completed task. It stays alive until the end of today.
* **Study hours:** the sum of estimated hours of completed tasks.
* **Dates:** stored as `YYYY-MM-DD`. The browser sends its local date because the server runs in UTC.

## Deploy with Turso and Vercel

### 1. Create the database (Turso, free)

The Turso CLI runs on macOS, Linux and WSL. On Windows, either open a WSL terminal or use the web dashboard at https://turso.tech (create a database named `tempo`, copy its URL and create a token).

```bash
curl -sSfL https://get.tur.so/install.sh | bash
```

Open a new terminal, then run these one at a time:

```bash
turso auth signup
turso db create tempo
turso db show tempo --url
turso db tokens create tempo
```

Keep the URL (`libsql://...`) and the token private. You do not need to load the schema: the app creates the tables on its first request.

### 2. Make a login secret

```powershell
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

### 3. Push to GitHub

Create an empty repository on GitHub first. Run these inside the project folder (the one containing `package.json`):

```powershell
git init -b main
```

```powershell
git add .
```

```powershell
git status
```

Check that `.env`, `local.db` and `node_modules` are not listed.

```powershell
git commit -m "Tempo web app"
```

```powershell
git remote add origin https://github.com/YOUR-USERNAME/tempo.git
```

```powershell
git push -u origin main
```

### 4. Import into Vercel

1. On https://vercel.com choose **Add New, Project** and import the repository.
2. Leave the root directory as the repository root. Build settings come from `vercel.json`.
3. Under **Environment Variables** add:

| Name | Value |
| --- | --- |
| `TURSO_DATABASE_URL` | the `libsql://...` URL |
| `TURSO_AUTH_TOKEN` | the Turso token |
| `JWT_SECRET` | the long random string from step 2 |

4. Click **Deploy**. If you add or change a variable later, redeploy.

### 5. Check the live site

1. Open `https://YOUR-APP.vercel.app/api/health` and expect `{"ok":true}`.
2. Sign up, add a course in Settings, add a task, and confirm it appears in Today's Top 3.
3. Do a stress check-in and confirm it shows on the dashboard.

### Optional: demo data in Turso

The demo password is visible in the source code, so only do this if you want a public demo account. In PowerShell, from the project folder:

```powershell
$env:TURSO_DATABASE_URL = "libsql://YOUR-DATABASE-URL"
```

```powershell
$env:TURSO_AUTH_TOKEN = "YOUR-TOKEN"
```

```powershell
npm run seed -- --remote
```

```powershell
Remove-Item Env:TURSO_DATABASE_URL, Env:TURSO_AUTH_TOKEN
```

## Known limits

* No limit on repeated login attempts.
* Changing the password does not sign out other devices. Their login expires after 7 days.
* No password reset by email.
