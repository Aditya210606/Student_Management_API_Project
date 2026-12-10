# CampusCore ERP — Frontend

Zero-build, modular ES6 Vanilla JavaScript SaaS frontend strictly isolated inside `frontend/` and integrated with the FastAPI PostgreSQL RBAC backend.

## Launch Instructions

1. **Start the FastAPI backend** (from project root `d:\Student_Management_API`):
   ```powershell
   .venv\Scripts\uvicorn.exe main:app --reload --host 127.0.0.1 --port 8000
   ```

2. **Serve the frontend** (from `d:\Student_Management_API\frontend`):
   ```powershell
   python -m http.server 5500
   ```
   *(Or open `frontend/index.html` using VS Code Live Server on port 5500.)*

3. Open **http://127.0.0.1:5500** in your browser.

## Architecture
- `index.html` — SPA shell (Login view + App shell + Modal/Confirm/Toast roots)
- `css/styles.css` — Light/Dark SaaS design system with responsive sidebar, tables, timetable grid, skeleton loaders, and reduced-motion support
- `js/config.js` — `API_BASE` and centralized role-based navigation config
- `js/api.js` — Fetch wrapper attaching `Authorization: Bearer` tokens and handling `401`/`403`/`422` errors
- `js/auth.js` — Login, backend `/me` role verification, and session cleanup
- `js/ui.js` — Reusable tables, forms, modals, confirmation dialogs, weekly timetable grid, and interactive SVG charts
- `js/router.js` — Hash SPA router (`#/admin/...`, `#/teacher/...`, `#/student/...`) with role guards
- `js/pages/admin.js`, `teacher.js`, `student.js`, `shared.js` — Role-specific dashboards, CRUD modules, and password management
