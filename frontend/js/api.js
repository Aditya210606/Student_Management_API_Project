import { API_BASE } from './config.js';
import { Toast } from './ui.js';

let _onUnauthorized = null;

export function registerUnauthorizedHandler(fn) {
    _onUnauthorized = fn;
}

export function extractErrorMessage(data, statusCode) {
    if (!data) return `Request failed (${statusCode})`;
    if (Array.isArray(data.error) && data.error.length) {
        return data.error
            .map((e) => {
                const field = Array.isArray(e.loc) ? e.loc[e.loc.length - 1] : '';
                return field && field !== 'body' ? `${field}: ${e.msg}` : e.msg;
            })
            .join(' | ');
    }
    if (typeof data.message === 'string' && data.message) return data.message;
    if (typeof data.detail === 'string' && data.detail) return data.detail;
    return `Request failed (${statusCode})`;
}

export const Api = {
    async request(endpoint, options = {}) {
        const token = localStorage.getItem('erp_token');
        const headers = { ...(options.headers || {}) };

        if (token && !options.skipAuth) {
            headers['Authorization'] = `Bearer ${token}`;
        }
        if (!(options.body instanceof URLSearchParams) && !(options.body instanceof FormData) && options.body) {
            headers['Content-Type'] = 'application/json';
        }

        try {
            const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
            const data = await res.json().catch(() => null);

            if (res.status === 401) {
                const msg = extractErrorMessage(data, 401);
                if (!options.suppressAuthRedirect && _onUnauthorized) {
                    _onUnauthorized(msg);
                }
                return { ok: false, status: 401, error: msg, data: null };
            }

            if (res.status === 403) {
                const msg = extractErrorMessage(data, 403);
                if (!options.silent) Toast.error(msg);
                return { ok: false, status: 403, error: msg, data: null };
            }

            if (!res.ok) {
                const msg = extractErrorMessage(data, res.status);
                if (!options.silent) Toast.error(msg);
                return { ok: false, status: res.status, error: msg, data };
            }

            return { ok: true, status: res.status, data };
        } catch {
            const msg = 'Unable to reach backend server on ' + API_BASE;
            if (!options.silent) Toast.error(msg);
            return { ok: false, status: 0, error: msg, data: null };
        }
    },

    get(endpoint, opts = {}) {
        return this.request(endpoint, { method: 'GET', ...opts });
    },
    post(endpoint, body, opts = {}) {
        return this.request(endpoint, { method: 'POST', body: JSON.stringify(body), ...opts });
    },
    put(endpoint, body, opts = {}) {
        return this.request(endpoint, { method: 'PUT', body: JSON.stringify(body), ...opts });
    },
    delete(endpoint, opts = {}) {
        return this.request(endpoint, { method: 'DELETE', ...opts });
    },
    postForm(endpoint, params, opts = {}) {
        return this.request(endpoint, {
            method: 'POST',
            body: new URLSearchParams(params),
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            skipAuth: true,
            suppressAuthRedirect: true,
            ...opts,
        });
    },
};
