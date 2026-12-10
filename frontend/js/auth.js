import { Api } from './api.js';

const LOGIN_ENDPOINTS = {
    universal: '/auth/login',
    student: '/auth/student/login',
    teacher: '/auth/teacher/login',
    admin: '/auth/admin/login',
};

const ME_ENDPOINTS = {
    student: '/auth/student/me',
    teacher: '/auth/teacher/me',
    admin: '/auth/admin/me',
};

const STORAGE_KEYS = ['erp_token', 'erp_role', 'erp_user'];

export const Auth = {
    _memoryCache: new Map(),

    getToken() {
        return localStorage.getItem('erp_token');
    },
    getRole() {
        return localStorage.getItem('erp_role');
    },
    getUser() {
        try {
            return JSON.parse(localStorage.getItem('erp_user') || 'null');
        } catch {
            return null;
        }
    },
    getUserId() {
        const u = this.getUser();
        return u ? (u.student_id || u.teacher_id || u.admin_id || '') : '';
    },
    isSuperAdmin() {
        const u = this.getUser();
        return this.getRole() === 'admin' && u?.admin_role === 'Super Admin';
    },
    isAuthenticated() {
        return Boolean(this.getToken() && this.getRole() && this.getUser());
    },

    clearSession() {
        STORAGE_KEYS.forEach((k) => localStorage.removeItem(k));
        this._memoryCache.clear();
    },

    async login(email, password, tab = 'universal') {
        this.clearSession();
        const endpoint = LOGIN_ENDPOINTS[tab] || LOGIN_ENDPOINTS.universal;
        const res = await Api.postForm(endpoint, { username: email, password }, { silent: true });
        if (!res.ok || !res.data?.access_token) {
            return { ok: false, error: res.error || 'Invalid credentials' };
        }

        localStorage.setItem('erp_token', res.data.access_token);

        // Role-specific endpoints don't return role field; verify via backend /me
        const candidateRoles = res.data.role
            ? [res.data.role]
            : (tab !== 'universal' ? [tab] : ['student', 'teacher', 'admin']);

        for (const role of candidateRoles) {
            const me = await Api.get(ME_ENDPOINTS[role], { silent: true, suppressAuthRedirect: true });
            if (me.ok && me.data?.role) {
                localStorage.setItem('erp_role', me.data.role);
                localStorage.setItem('erp_user', JSON.stringify(me.data));
                return { ok: true, role: me.data.role, user: me.data };
            }
        }

        this.clearSession();
        return { ok: false, error: 'Unable to verify account profile with backend' };
    },

    async verifySession() {
        const token = this.getToken();
        const role = this.getRole();
        if (!token || !role || !ME_ENDPOINTS[role]) {
            this.clearSession();
            return false;
        }
        const me = await Api.get(ME_ENDPOINTS[role], { silent: true, suppressAuthRedirect: true });
        if (!me.ok || !me.data?.role) {
            this.clearSession();
            return false;
        }
        localStorage.setItem('erp_role', me.data.role);
        localStorage.setItem('erp_user', JSON.stringify(me.data));
        return true;
    },
};
