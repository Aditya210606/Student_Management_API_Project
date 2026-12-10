// Centralized frontend configuration & RBAC navigation registry

export const API_BASE = 'http://127.0.0.1:8000';

export const NAV_BY_ROLE = {
    admin: [
        { section: 'Overview' },
        { path: '/admin/dashboard', label: 'Dashboard', icon: 'fa-chart-pie' },
        { section: 'Directory' },
        { path: '/admin/students', label: 'Students', icon: 'fa-user-graduate' },
        { path: '/admin/teachers', label: 'Teachers', icon: 'fa-chalkboard-teacher' },
        { path: '/admin/departments', label: 'Departments', icon: 'fa-building' },
        { path: '/admin/subjects', label: 'Subjects', icon: 'fa-book-open' },
        { section: 'Academics & Finance' },
        { path: '/admin/marks', label: 'Marks', icon: 'fa-award' },
        { path: '/admin/attendance', label: 'Attendance', icon: 'fa-calendar-check' },
        { path: '/admin/fees', label: 'Fees Ledger', icon: 'fa-indian-rupee-sign' },
        { path: '/admin/timetable', label: 'Timetable', icon: 'fa-calendar-days' },
        { section: 'Account' },
        { path: '/admin/profile', label: 'Admin Profile', icon: 'fa-user-shield' },
        { path: '/admin/settings', label: 'Security & Resets', icon: 'fa-key' },
    ],
    teacher: [
        { section: 'Overview' },
        { path: '/teacher/dashboard', label: 'Dashboard', icon: 'fa-chart-pie' },
        { section: 'Teaching' },
        { path: '/teacher/students', label: 'Assigned Students', icon: 'fa-user-graduate' },
        { path: '/teacher/subjects', label: 'Assigned Subjects', icon: 'fa-book-open' },
        { path: '/teacher/department', label: 'Department', icon: 'fa-building' },
        { section: 'Class Operations' },
        { path: '/teacher/attendance', label: 'Mark Attendance', icon: 'fa-calendar-check' },
        { path: '/teacher/marks', label: 'Manage Marks', icon: 'fa-award' },
        { path: '/teacher/timetable', label: 'My Timetable', icon: 'fa-calendar-days' },
        { section: 'Account' },
        { path: '/teacher/profile', label: 'My Profile', icon: 'fa-id-card' },
        { path: '/teacher/settings', label: 'Password & Theme', icon: 'fa-key' },
    ],
    student: [
        { section: 'Overview' },
        { path: '/student/dashboard', label: 'Dashboard', icon: 'fa-chart-pie' },
        { section: 'Academics' },
        { path: '/student/marks', label: 'My Marks', icon: 'fa-award' },
        { path: '/student/attendance', label: 'My Attendance', icon: 'fa-calendar-check' },
        { path: '/student/subjects', label: 'Enrolled Subjects', icon: 'fa-book-open' },
        { path: '/student/teachers', label: 'Faculty', icon: 'fa-chalkboard-teacher' },
        { path: '/student/timetable', label: 'Timetable', icon: 'fa-calendar-days' },
        { section: 'Campus & Finance' },
        { path: '/student/department', label: 'Department', icon: 'fa-building' },
        { path: '/student/fees', label: 'Fee Status', icon: 'fa-indian-rupee-sign' },
        { section: 'Account' },
        { path: '/student/profile', label: 'My Profile', icon: 'fa-id-card' },
        { path: '/student/settings', label: 'Password & Theme', icon: 'fa-key' },
    ],
};

export function defaultRouteForRole(role) {
    if (role === 'admin') return '/admin/dashboard';
    if (role === 'teacher') return '/teacher/dashboard';
    return '/student/dashboard';
}
