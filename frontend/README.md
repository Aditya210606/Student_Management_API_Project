# College ERP — Frontend

A clean, responsive, single-page web frontend for the **College ERP / Student Management API** built with **Vanilla HTML5, CSS3, and ES6 JavaScript** — zero build steps, zero npm dependencies.

## Quick Start

### 1. Start the Backend (FastAPI + PostgreSQL)

```bash
cd d:\Student_Management_API
.venv\Scripts\uvicorn.exe main:app --reload --host 127.0.0.1 --port 8000
```

The API runs at **http://127.0.0.1:8000** — Swagger docs at `/docs`.

### 2. Serve the Frontend

**Option A — VS Code Live Server (recommended):**
1. Open the `frontend/` folder in VS Code
2. Right-click `index.html` → **Open with Live Server**
3. It opens at `http://127.0.0.1:5500` automatically

**Option B — Python built-in server:**
```bash
cd d:\Student_Management_API\frontend
python -m http.server 5500
```
Then open **http://127.0.0.1:5500** in your browser.

### 3. Login

Use any seeded account — all passwords are `Aditya@9028`:

| Role    | Email                   |
|---------|-------------------------|
| Admin   | admin@college.com       |
| Teacher | rajesh.d@college.com    |
| Student | aditya.p@college.com    |

## Features

- **Role-based login** — Universal / Student / Teacher / Admin login tabs
- **Admin dashboard** — Full CRUD for all 9 modules (Students, Teachers, Departments, Subjects, Timetable, Attendance, Marks, Fees, Admins) with search, create/edit modals, and delete confirmations
- **Teacher dashboard** — View students, subjects, timetable; mark/update attendance and marks
- **Student dashboard** — Read-only personal portal with profile, marks, attendance, fees, and timetable
- **KPI summary cards** — At-a-glance stats at the top of each dashboard
- **Toast notifications** — Success/error/warning messages
- **Responsive** — Works on desktop, tablet, and mobile
- **JWT auth** — Token stored in localStorage, auto-attached to API requests

## File Structure

```
frontend/
├── index.html          # Single-page app shell
├── README.md           # This file
├── css/
│   └── styles.css      # All styles
└── js/
    ├── config.js       # API_BASE URL
    ├── api.js          # Fetch wrapper with JWT
    ├── auth.js         # Login/logout/token management
    ├── ui.js           # Toast, Modal, form helpers
    ├── modules.js      # CRUD config for each entity
    ├── dashboard.js    # Role-based dashboard views
    └── app.js          # Main controller & routing
```

## CORS

The backend (`main.py`) already includes:
```python
app.add_middleware(CORSMiddleware, allow_origins=["*"], ...)
```
No backend changes needed.
