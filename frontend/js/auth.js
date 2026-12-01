// ═══════════════════════════════════════════════════════════════════
// auth.js — JWT token & session management
// ═══════════════════════════════════════════════════════════════════

const Auth = {

    LOGIN_ENDPOINTS: {
        universal: '/auth/login',
        student:   '/auth/student/login',
        teacher:   '/auth/teacher/login',
        admin:     '/auth/admin/login',
    },

    ME_ENDPOINTS: {
        student: '/auth/student/me',
        teacher: '/auth/teacher/me',
        admin:   '/auth/admin/me',
    },

    async login(email, password, tab) {
        const endpoint = this.LOGIN_ENDPOINTS[tab] || this.LOGIN_ENDPOINTS.universal;
        const data = await Api.postForm(endpoint, { username: email, password });
        if (!data) return false;

        localStorage.setItem('token', data.access_token);

        // If the universal endpoint returned the role, use it to call the right /me
        let role = data.role || null;
        if (role) {
            const profile = await Api.get(this.ME_ENDPOINTS[role]);
            if (profile) {
                this._saveProfile(profile, role);
                return true;
            }
        }

        // Fallback: try each /me endpoint to discover role
        const profile = await this.fetchProfile();
        if (!profile) { this.logout(); return false; }

        return true;
    },

    _saveProfile(data, role) {
        localStorage.setItem('role', role);
        localStorage.setItem('userName', `${data.first_name} ${data.last_name}`);
        localStorage.setItem('userId', data.student_id || data.teacher_id || data.admin_id);
        localStorage.setItem('userEmail', data.email);
    },

    async fetchProfile() {
        // Try each /me endpoint to discover role
        for (const role of ['student', 'teacher', 'admin']) {
            const data = await Api.get(this.ME_ENDPOINTS[role]);
            if (data && data.role) {
                this._saveProfile(data, data.role);
                return data;
            }
        }
        return null;
    },

    getToken()  { return localStorage.getItem('token'); },
    getRole()   { return localStorage.getItem('role'); },
    getUserName(){ return localStorage.getItem('userName') || 'User'; },
    getUserId() { return localStorage.getItem('userId'); },
    isLoggedIn(){ return !!this.getToken(); },

    logout() {
        localStorage.removeItem('token');
        localStorage.removeItem('role');
        localStorage.removeItem('userName');
        localStorage.removeItem('userId');
        localStorage.removeItem('userEmail');
        document.getElementById('login-page').classList.remove('hidden');
        document.getElementById('app').classList.add('hidden');
    }
};
