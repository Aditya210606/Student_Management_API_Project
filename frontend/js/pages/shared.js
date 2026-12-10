import { Api } from '../api.js';
import { Auth } from '../auth.js';
import { Toast, esc } from '../ui.js';

export function renderPasswordChangeCard() {
    return `
        <div class="card">
            <div class="card-header"><h3><i class="fas fa-key"></i> Change Own Password</h3></div>
            <div class="card-body">
                <form id="change-password-form" style="max-width:440px;">
                    <div class="field">
                        <label for="cp-current">Current Password</label>
                        <input type="password" id="cp-current" name="current_password" minlength="6" required />
                    </div>
                    <div class="field">
                        <label for="cp-new">New Password (min 8 chars)</label>
                        <input type="password" id="cp-new" name="new_password" minlength="8" required />
                    </div>
                    <div class="field">
                        <label for="cp-confirm">Confirm New Password</label>
                        <input type="password" id="cp-confirm" name="confirm_password" minlength="8" required />
                    </div>
                    <button type="submit" class="btn btn-primary" id="cp-submit-btn">
                        <i class="fas fa-shield-halved"></i> Update Password
                    </button>
                    <p class="muted" style="font-size:12px;margin-top:10px;">
                        Changing your password revokes all existing JWT tokens and signs you out.
                    </p>
                </form>
            </div>
        </div>
    `;
}

export function bindPasswordChangeForm(onPasswordChanged) {
    const form = document.getElementById('change-password-form');
    if (!form) return;
    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const current_password = document.getElementById('cp-current').value;
        const new_password = document.getElementById('cp-new').value;
        const confirm_password = document.getElementById('cp-confirm').value;

        if (new_password !== confirm_password) {
            Toast.error('New password and confirmation do not match');
            return;
        }
        const btn = document.getElementById('cp-submit-btn');
        btn.disabled = true;
        const res = await Api.post('/auth/change-password', { current_password, new_password });
        btn.disabled = false;
        if (res.ok) {
            Toast.success('Password updated. Please sign in with your new password.');
            onPasswordChanged();
        }
    });
}

export function renderThemePreferenceCard() {
    const current = document.documentElement.getAttribute('data-theme') || 'light';
    return `
        <div class="card">
            <div class="card-header"><h3><i class="fas fa-palette"></i> Appearance</h3></div>
            <div class="card-body">
                <p class="muted" style="margin-bottom:14px;">Switch between Light and Dark workspace themes.</p>
                <div style="display:flex;gap:10px;flex-wrap:wrap;">
                    <button type="button" class="btn ${current === 'light' ? 'btn-primary' : 'btn-secondary'}" data-set-theme="light">
                        <i class="fas fa-sun"></i> Light Mode
                    </button>
                    <button type="button" class="btn ${current === 'dark' ? 'btn-primary' : 'btn-secondary'}" data-set-theme="dark">
                        <i class="fas fa-moon"></i> Dark Mode
                    </button>
                </div>
            </div>
        </div>
    `;
}

export function bindThemePreferenceCard(applyThemeFn) {
    document.querySelectorAll('[data-set-theme]').forEach((btn) => {
        btn.addEventListener('click', () => {
            applyThemeFn(btn.dataset.setTheme);
            document.querySelectorAll('[data-set-theme]').forEach((b) => {
                b.className = `btn ${b.dataset.setTheme === btn.dataset.setTheme && b === btn ? 'btn-primary' : 'btn-secondary'}`;
            });
        });
    });
}

export function renderDetailPairs(pairs) {
    return `
        <div class="detail-grid">
            ${pairs.map(([k, v]) => `
                <div class="detail-item">
                    <label>${esc(k)}</label>
                    <div class="val">${v !== null && v !== undefined && v !== '' ? v : '—'}</div>
                </div>
            `).join('')}
        </div>
    `;
}

export function renderSessionBanner() {
    const u = Auth.getUser();
    const role = Auth.getRole();
    const id = Auth.getUserId();
    return `
        <div style="display:flex;align-items:center;gap:14px;margin-bottom:18px;">
            <div class="avatar avatar-lg">${esc((u?.first_name?.[0] || role?.[0] || 'U').toUpperCase())}</div>
            <div>
                <h2 style="font-size:18px;font-weight:700;">${esc(u?.first_name || '')} ${esc(u?.last_name || '')}</h2>
                <div class="muted" style="font-size:13px;">
                    <span class="mono">${esc(id)}</span> · ${esc(u?.email || '')} · <strong>${esc(u?.admin_role || role)}</strong>
                </div>
            </div>
        </div>
    `;
}
