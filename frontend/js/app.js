import { registerUnauthorizedHandler } from './api.js';
import { Auth } from './auth.js';
import { NAV_BY_ROLE, defaultRouteForRole } from './config.js';
import { Router } from './router.js';
import { Modal, Toast, esc } from './ui.js';

let selectedLoginTab = 'universal';

function applyTheme(theme) {
    const t = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', t);
    localStorage.setItem('erp_theme', t);
    const icon = t === 'dark' ? 'fa-sun' : 'fa-moon';
    document.querySelectorAll('#theme-toggle-btn i, #login-theme-btn i').forEach((el) => {
        el.className = `fas ${icon}`;
    });
}

function showLoginView(message = '') {
    document.getElementById('app-shell').classList.add('hidden');
    document.getElementById('login-view').classList.remove('hidden');
    document.getElementById('main-content').innerHTML = '';
    const errBox = document.getElementById('login-error');
    if (message) {
        errBox.textContent = message;
        errBox.classList.remove('hidden');
    } else {
        errBox.classList.add('hidden');
    }
}

function buildSidebar(role) {
    const nav = document.getElementById('sidebar-nav');
    const items = NAV_BY_ROLE[role] || NAV_BY_ROLE.student;
    nav.innerHTML = items.map((item) => {
        if (item.section) return `<div class="nav-section">${esc(item.section)}</div>`;
        return `<button type="button" class="nav-item" data-path="${esc(item.path)}"><i class="fas ${esc(item.icon)}"></i><span>${esc(item.label)}</span></button>`;
    }).join('');
    nav.querySelectorAll('.nav-item').forEach((btn) => {
        btn.addEventListener('click', () => Router.navigate(btn.dataset.path));
    });
}

function enterAppShell() {
    const role = Auth.getRole();
    const user = Auth.getUser() || {};
    const fullName = `${user.first_name || ''} ${user.last_name || ''}`.trim() || role;
    const initials = `${user.first_name?.[0] || ''}${user.last_name?.[0] || ''}`.toUpperCase() || role[0].toUpperCase();

    document.getElementById('login-view').classList.add('hidden');
    document.getElementById('app-shell').classList.remove('hidden');

    document.getElementById('sidebar-avatar').textContent = initials;
    document.getElementById('topbar-avatar').textContent = initials;
    document.getElementById('sidebar-username').textContent = fullName;
    document.getElementById('topbar-username').textContent = fullName;
    document.getElementById('menu-fullname').textContent = fullName;
    document.getElementById('menu-email').textContent = user.email || '';
    document.getElementById('sidebar-role-label').textContent = user.admin_role || role;
    document.getElementById('role-pill').textContent = user.admin_role || role;

    buildSidebar(role);

    const path = Router.currentPath();
    if (!path || path === '/' || !path.startsWith(`/${role}/`)) {
        Router.navigate(defaultRouteForRole(role));
    } else {
        Router.resolve();
    }
}

function logout(reason = '') {
    Modal.close();
    Auth.clearSession();
    window.location.hash = '';
    showLoginView(reason);
}

function bindEvents() {
    registerUnauthorizedHandler((msg) => {
        Toast.error(msg || 'Session expired. Please sign in again.');
        logout(msg || 'Your session expired. Please sign in again.');
    });

    // Theme toggles
    const toggleTheme = () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
    document.getElementById('theme-toggle-btn').addEventListener('click', toggleTheme);
    document.getElementById('login-theme-btn').addEventListener('click', toggleTheme);

    // Login role tabs
    document.querySelectorAll('.role-tab').forEach((tab) => {
        tab.addEventListener('click', () => {
            selectedLoginTab = tab.dataset.tab;
            document.querySelectorAll('.role-tab').forEach((t) => {
                t.classList.toggle('active', t === tab);
                t.setAttribute('aria-selected', t === tab ? 'true' : 'false');
            });
        });
    });

    // Password visibility toggle
    document.getElementById('toggle-pw-btn').addEventListener('click', () => {
        const inp = document.getElementById('login-password');
        const isPw = inp.type === 'password';
        inp.type = isPw ? 'text' : 'password';
        document.querySelector('#toggle-pw-btn i').className = `fas ${isPw ? 'fa-eye-slash' : 'fa-eye'}`;
    });

    // Login submission
    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const errBox = document.getElementById('login-error');
        errBox.classList.add('hidden');

        if (!email || !password) {
            errBox.textContent = 'Please enter both email and password.';
            errBox.classList.remove('hidden');
            return;
        }

        const btn = document.getElementById('login-submit-btn');
        btn.disabled = true;
        btn.querySelector('.btn-label').textContent = 'Signing in…';
        btn.querySelector('.btn-spinner').classList.remove('hidden');

        const res = await Auth.login(email, password, selectedLoginTab);
        btn.disabled = false;
        btn.querySelector('.btn-label').textContent = 'Sign In';
        btn.querySelector('.btn-spinner').classList.add('hidden');

        if (!res.ok) {
            errBox.textContent = res.error || 'Authentication failed';
            errBox.classList.remove('hidden');
            return;
        }

        document.getElementById('login-password').value = '';
        Toast.success(`Signed in as ${res.user.first_name} (${res.role})`);
        enterAppShell();
    });

    // Sidebar collapse & mobile drawer
    document.getElementById('collapse-sidebar-btn').addEventListener('click', () => {
        document.getElementById('app-shell').classList.toggle('sidebar-collapsed');
    });
    document.getElementById('mobile-menu-btn').addEventListener('click', () => {
        document.getElementById('app-shell').classList.add('sidebar-open');
        document.getElementById('sidebar-backdrop').classList.remove('hidden');
    });
    document.getElementById('sidebar-backdrop').addEventListener('click', () => {
        document.getElementById('app-shell').classList.remove('sidebar-open');
        document.getElementById('sidebar-backdrop').classList.add('hidden');
    });

    // Profile dropdown
    const dd = document.getElementById('profile-dropdown');
    document.getElementById('profile-trigger-btn').addEventListener('click', (e) => {
        e.stopPropagation();
        dd.classList.toggle('open');
    });
    document.addEventListener('click', () => dd.classList.remove('open'));
    dd.querySelectorAll('[data-nav]').forEach((b) => {
        b.addEventListener('click', () => Router.navigate(`/${Auth.getRole()}/${b.dataset.nav}`));
    });
    document.getElementById('logout-btn').addEventListener('click', () => {
        Toast.info('Signed out');
        logout();
    });

    // Modal close on X or backdrop
    document.getElementById('modal-close-btn').addEventListener('click', () => Modal.close());
    document.getElementById('modal-root').addEventListener('click', (e) => {
        if (e.target.id === 'modal-root') Modal.close();
    });
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') Modal.close();
    });
}

async function bootstrap() {
    applyTheme(localStorage.getItem('erp_theme') || 'light');
    Router.init({
        navigate: (p) => Router.navigate(p),
        onLogout: () => logout('Please sign in with your new password.'),
        applyTheme,
    });
    bindEvents();

    if (Auth.getToken()) {
        const valid = await Auth.verifySession();
        if (valid) {
            enterAppShell();
            return;
        }
    }
    showLoginView();
}

bootstrap();
