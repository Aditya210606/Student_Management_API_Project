// ═══════════════════════════════════════════════════════════════════
// api.js — Centralized Fetch Wrapper with JWT
// ═══════════════════════════════════════════════════════════════════

const Api = {

    /**
     * Core fetch wrapper — attaches Bearer token, handles 401/403.
     */
    async request(endpoint, options = {}) {
        const url = `${API_BASE}${endpoint}`;
        const token = Auth.getToken();

        const headers = options.headers || {};
        if (token) headers['Authorization'] = `Bearer ${token}`;
        if (!(options.body instanceof URLSearchParams) && !(options.body instanceof FormData)) {
            headers['Content-Type'] = 'application/json';
        }

        try {
            const res = await fetch(url, { ...options, headers });

            if (res.status === 401) {
                Auth.logout();
                Toast.error('Session expired. Please login again.');
                return null;
            }
            if (res.status === 403) {
                const data = await res.json().catch(() => ({}));
                Toast.error(data.detail || 'Access denied');
                return null;
            }
            if (!res.ok) {
                const data = await res.json().catch(() => ({}));
                const msg = data.detail || `Error ${res.status}`;
                Toast.error(typeof msg === 'string' ? msg : JSON.stringify(msg));
                return null;
            }

            return await res.json();
        } catch (err) {
            Toast.error('Network error — is the backend running?');
            console.error(err);
            return null;
        }
    },

    get(endpoint)              { return this.request(endpoint); },
    post(endpoint, body)       { return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) }); },
    put(endpoint, body)        { return this.request(endpoint, { method: 'PUT',  body: JSON.stringify(body) }); },
    delete(endpoint)           { return this.request(endpoint, { method: 'DELETE' }); },

    /** POST form-urlencoded (login) */
    postForm(endpoint, params) {
        return this.request(endpoint, {
            method: 'POST',
            body: new URLSearchParams(params),
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' }
        });
    }
};
