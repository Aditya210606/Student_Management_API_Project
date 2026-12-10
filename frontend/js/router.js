import { Auth } from './auth.js';
import { defaultRouteForRole } from './config.js';
import { Toast, esc } from './ui.js';
import { AdminPages } from './pages/admin.js';
import { TeacherPages } from './pages/teacher.js';
import { StudentPages } from './pages/student.js';

const ROUTE_TABLE = [
    // Admin
    { pattern: /^\/admin\/dashboard$/, role: 'admin', crumbs: ['Admin', 'Dashboard'], run: (el, ctx) => AdminPages.dashboard(el, ctx) },
    { pattern: /^\/admin\/students$/, role: 'admin', crumbs: ['Admin', 'Students'], run: (el, ctx) => AdminPages.students(el, ctx) },
    { pattern: /^\/admin\/students\/create$/, role: 'admin', crumbs: ['Admin', 'Students', 'Create'], run: (el, ctx) => AdminPages.studentForm(el, ctx, null) },
    { pattern: /^\/admin\/students\/([^/]+)\/edit$/, role: 'admin', crumbs: ['Admin', 'Students', 'Edit'], run: (el, ctx, m) => AdminPages.studentForm(el, ctx, decodeURIComponent(m[1])) },
    { pattern: /^\/admin\/students\/([^/]+)$/, role: 'admin', crumbs: ['Admin', 'Students', 'Profile'], run: (el, ctx, m) => AdminPages.studentDetail(el, ctx, decodeURIComponent(m[1])) },
    { pattern: /^\/admin\/teachers$/, role: 'admin', crumbs: ['Admin', 'Teachers'], run: (el, ctx) => AdminPages.teachers(el, ctx) },
    { pattern: /^\/admin\/teachers\/create$/, role: 'admin', crumbs: ['Admin', 'Teachers', 'Create'], run: (el, ctx) => AdminPages.teacherForm(el, ctx, null) },
    { pattern: /^\/admin\/teachers\/([^/]+)\/edit$/, role: 'admin', crumbs: ['Admin', 'Teachers', 'Edit'], run: (el, ctx, m) => AdminPages.teacherForm(el, ctx, decodeURIComponent(m[1])) },
    { pattern: /^\/admin\/teachers\/([^/]+)$/, role: 'admin', crumbs: ['Admin', 'Teachers', 'Profile'], run: (el, ctx, m) => AdminPages.teacherDetail(el, ctx, decodeURIComponent(m[1])) },
    { pattern: /^\/admin\/departments$/, role: 'admin', crumbs: ['Admin', 'Departments'], run: (el) => AdminPages.departments(el) },
    { pattern: /^\/admin\/subjects$/, role: 'admin', crumbs: ['Admin', 'Subjects'], run: (el) => AdminPages.subjects(el) },
    { pattern: /^\/admin\/marks$/, role: 'admin', crumbs: ['Admin', 'Marks'], run: (el) => AdminPages.marks(el) },
    { pattern: /^\/admin\/attendance$/, role: 'admin', crumbs: ['Admin', 'Attendance'], run: (el) => AdminPages.attendance(el) },
    { pattern: /^\/admin\/fees$/, role: 'admin', crumbs: ['Admin', 'Fees Ledger'], run: (el) => AdminPages.fees(el) },
    { pattern: /^\/admin\/timetable$/, role: 'admin', crumbs: ['Admin', 'Timetable'], run: (el) => AdminPages.timetable(el) },
    { pattern: /^\/admin\/profile$/, role: 'admin', crumbs: ['Admin', 'Profile'], run: (el) => AdminPages.profile(el) },
    { pattern: /^\/admin\/settings$/, role: 'admin', crumbs: ['Admin', 'Security & Settings'], run: (el, ctx) => AdminPages.settings(el, ctx) },

    // Teacher
    { pattern: /^\/teacher\/dashboard$/, role: 'teacher', crumbs: ['Teacher', 'Dashboard'], run: (el, ctx) => TeacherPages.dashboard(el, ctx) },
    { pattern: /^\/teacher\/students$/, role: 'teacher', crumbs: ['Teacher', 'Assigned Students'], run: (el, ctx) => TeacherPages.students(el, ctx) },
    { pattern: /^\/teacher\/students\/([^/]+)$/, role: 'teacher', crumbs: ['Teacher', 'Students', 'Detail'], run: (el, ctx, m) => TeacherPages.studentDetail(el, ctx, decodeURIComponent(m[1])) },
    { pattern: /^\/teacher\/department$/, role: 'teacher', crumbs: ['Teacher', 'Department'], run: (el) => TeacherPages.department(el) },
    { pattern: /^\/teacher\/subjects$/, role: 'teacher', crumbs: ['Teacher', 'Subjects'], run: (el) => TeacherPages.subjects(el) },
    { pattern: /^\/teacher\/attendance$/, role: 'teacher', crumbs: ['Teacher', 'Attendance'], run: (el) => TeacherPages.attendance(el) },
    { pattern: /^\/teacher\/marks$/, role: 'teacher', crumbs: ['Teacher', 'Marks'], run: (el) => TeacherPages.marks(el) },
    { pattern: /^\/teacher\/timetable$/, role: 'teacher', crumbs: ['Teacher', 'Timetable'], run: (el) => TeacherPages.timetable(el) },
    { pattern: /^\/teacher\/profile$/, role: 'teacher', crumbs: ['Teacher', 'Profile'], run: (el) => TeacherPages.profile(el) },
    { pattern: /^\/teacher\/settings$/, role: 'teacher', crumbs: ['Teacher', 'Settings'], run: (el, ctx) => TeacherPages.settings(el, ctx) },

    // Student
    { pattern: /^\/student\/dashboard$/, role: 'student', crumbs: ['Student', 'Dashboard'], run: (el, ctx) => StudentPages.dashboard(el, ctx) },
    { pattern: /^\/student\/profile$/, role: 'student', crumbs: ['Student', 'Profile'], run: (el) => StudentPages.profile(el) },
    { pattern: /^\/student\/department$/, role: 'student', crumbs: ['Student', 'Department'], run: (el) => StudentPages.department(el) },
    { pattern: /^\/student\/subjects$/, role: 'student', crumbs: ['Student', 'Subjects'], run: (el) => StudentPages.subjects(el) },
    { pattern: /^\/student\/teachers$/, role: 'student', crumbs: ['Student', 'Faculty'], run: (el) => StudentPages.teachers(el) },
    { pattern: /^\/student\/marks$/, role: 'student', crumbs: ['Student', 'Marks'], run: (el) => StudentPages.marks(el) },
    { pattern: /^\/student\/attendance$/, role: 'student', crumbs: ['Student', 'Attendance'], run: (el) => StudentPages.attendance(el) },
    { pattern: /^\/student\/fees$/, role: 'student', crumbs: ['Student', 'Fee Status'], run: (el) => StudentPages.fees(el) },
    { pattern: /^\/student\/timetable$/, role: 'student', crumbs: ['Student', 'Timetable'], run: (el) => StudentPages.timetable(el) },
    { pattern: /^\/student\/settings$/, role: 'student', crumbs: ['Student', 'Settings'], run: (el, ctx) => StudentPages.settings(el, ctx) },
];

export const Router = {
    ctx: null,

    init(ctx) {
        this.ctx = ctx;
        window.addEventListener('hashchange', () => this.resolve());
    },

    navigate(path) {
        const clean = path.startsWith('/') ? path : `/${path}`;
        if (window.location.hash === `#${clean}`) {
            this.resolve();
        } else {
            window.location.hash = `#${clean}`;
        }
    },

    currentPath() {
        const h = window.location.hash.replace(/^#/, '');
        return h.startsWith('/') ? h : '/';
    },

    resolve() {
        if (!Auth.isAuthenticated()) return;
        const role = Auth.getRole();
        const path = this.currentPath();

        for (const r of ROUTE_TABLE) {
            const match = path.match(r.pattern);
            if (!match) continue;

            if (r.role !== role) {
                Toast.error('Access denied: route belongs to another role');
                this.navigate(defaultRouteForRole(role));
                return;
            }

            this.updateShellChrome(path, r.crumbs, role);
            const main = document.getElementById('main-content');
            main.classList.remove('page-enter');
            void main.offsetWidth;
            main.classList.add('page-enter');
            r.run(main, this.ctx, match);
            return;
        }

        // Fallback to role dashboard
        this.navigate(defaultRouteForRole(role));
    },

    updateShellChrome(path, crumbs, role) {
        // Highlight matching sidebar link (prefix match for nested :id/edit)
        document.querySelectorAll('#sidebar-nav .nav-item').forEach((btn) => {
            const target = btn.dataset.path;
            const active = path === target || (path.startsWith(target + '/') && target !== `/${role}/dashboard`);
            btn.classList.toggle('active', active);
        });

        const bc = document.getElementById('breadcrumbs');
        if (bc) {
            bc.innerHTML = crumbs.map((label, idx) => {
                if (idx === 0) return `<button type="button" id="bc-home">${esc(label)}</button>`;
                const sep = '<i class="fas fa-chevron-right" style="font-size:10px;opacity:0.5;"></i>';
                if (idx === crumbs.length - 1) return `${sep}<span class="crumb-current">${esc(label)}</span>`;
                return `${sep}<span>${esc(label)}</span>`;
            }).join('');
            document.getElementById('bc-home')?.addEventListener('click', () => this.navigate(defaultRouteForRole(role)));
        }

        // Close mobile drawer on route change
        document.getElementById('app-shell').classList.remove('sidebar-open');
        document.getElementById('sidebar-backdrop').classList.add('hidden');
    },
};
