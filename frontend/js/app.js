// ═══════════════════════════════════════════════════════════════════
// app.js — Main application controller
// Handles login flow, sidebar navigation, CRUD actions
// ═══════════════════════════════════════════════════════════════════

(function () {
    'use strict';

    let currentModule = null;

    // ─── Sidebar Navigation Config by Role ─────────────────────────
    const NAV_CONFIG = {
        admin: [
            { section: 'Overview' },
            { key: 'dashboard', label: 'Dashboard', icon: 'fa-tachometer-alt' },
            { section: 'Management' },
            { key: 'students',    label: 'Students',    icon: 'fa-user-graduate' },
            { key: 'teachers',    label: 'Teachers',    icon: 'fa-chalkboard-teacher' },
            { key: 'departments', label: 'Departments', icon: 'fa-building' },
            { key: 'subjects',    label: 'Subjects',    icon: 'fa-book' },
            { section: 'Academics' },
            { key: 'timetable',   label: 'Timetable',   icon: 'fa-calendar-alt' },
            { key: 'attendance',  label: 'Attendance',  icon: 'fa-clipboard-check' },
            { key: 'marks',       label: 'Marks',       icon: 'fa-star' },
            { key: 'fees',        label: 'Fees',        icon: 'fa-indian-rupee-sign' },
            { section: 'System' },
            { key: 'admins',      label: 'Admins',      icon: 'fa-shield-halved' },
        ],
        teacher: [
            { section: 'Overview' },
            { key: 'dashboard', label: 'Dashboard', icon: 'fa-tachometer-alt' },
            { section: 'Teaching' },
            { key: 'students',   label: 'Students',   icon: 'fa-user-graduate' },
            { key: 'subjects',   label: 'Subjects',   icon: 'fa-book' },
            { key: 'timetable',  label: 'Timetable',  icon: 'fa-calendar-alt' },
            { key: 'attendance', label: 'Attendance', icon: 'fa-clipboard-check' },
            { key: 'marks',      label: 'Marks',      icon: 'fa-star' },
        ],
        student: [
            { section: 'Overview' },
            { key: 'dashboard', label: 'Dashboard', icon: 'fa-tachometer-alt' },
            { section: 'Academics' },
            { key: 'subjects',  label: 'Subjects',  icon: 'fa-book' },
            { key: 'timetable', label: 'Timetable', icon: 'fa-calendar-alt' },
        ],
    };

    // ─── Build Sidebar ─────────────────────────────────────────────
    function buildSidebar(role) {
        const nav = document.getElementById('sidebar-nav');
        const items = NAV_CONFIG[role] || NAV_CONFIG.student;
        nav.innerHTML = items.map(item => {
            if (item.section) return `<div class="nav-section">${item.section}</div>`;
            return `<div class="nav-item" data-page="${item.key}">
                <i class="fas ${item.icon}"></i><span>${item.label}</span>
            </div>`;
        }).join('');

        // Click handlers
        nav.querySelectorAll('.nav-item').forEach(el => {
            el.addEventListener('click', () => navigateTo(el.dataset.page));
        });
    }

    // ─── Navigate ──────────────────────────────────────────────────
    window.navigateTo = function (page) {
        // Update sidebar active state
        document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
        const active = document.querySelector(`.nav-item[data-page="${page}"]`);
        if (active) active.classList.add('active');

        // Close sidebar on mobile
        document.getElementById('sidebar').classList.remove('open');

        if (page === 'dashboard') {
            renderDashboard();
        } else if (Modules[page]) {
            currentModule = page;
            renderModulePage(page);
        }
    };

    // ─── Render Dashboard by Role ──────────────────────────────────
    function renderDashboard() {
        const role = Auth.getRole();
        if (role === 'admin')   Dashboard.renderAdmin();
        else if (role === 'teacher') Dashboard.renderTeacher();
        else Dashboard.renderStudent();
    }

    // ─── Render Module Page (table view) ───────────────────────────
    async function renderModulePage(modKey) {
        const mod = Modules[modKey];
        const role = Auth.getRole();
        const page = document.getElementById('page-content');
        page.innerHTML = spinnerHtml();

        const data = await Api.get(mod.endpoint + '/');
        if (data === null) {
            page.innerHTML = emptyHtml('Could not load data. You may not have permission.');
            return;
        }

        const items = Array.isArray(data) ? data : (data?.data || []);

        const createBtn = mod.canCreate(role)
            ? `<button class="btn btn-sm btn-success" onclick="createRecord('${modKey}')"><i class="fas fa-plus"></i> Add ${mod.label.replace(/s$/, '')}</button>`
            : '';

        page.innerHTML = `
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas ${mod.icon}"></i> ${mod.label}</h3>
                    <div class="card-actions">
                        <input type="text" class="search-input" placeholder="Search ${mod.label}..." id="table-search" oninput="filterTable()">
                        ${createBtn}
                    </div>
                </div>
                <div class="table-wrapper">
                    <table class="data-table" id="data-table">
                        <thead><tr>${mod.columns.map(c => `<th>${c}</th>`).join('')}</tr></thead>
                        <tbody id="table-body">
                            ${items.length ? items.map(item => mod.renderRow(item, role)).join('') : `<tr><td colspan="${mod.columns.length}" style="text-align:center;color:#94a3b8;padding:32px">No records found</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }

    // ─── Client-side table filter ──────────────────────────────────
    window.filterTable = function () {
        const q = document.getElementById('table-search')?.value.toLowerCase() || '';
        document.querySelectorAll('#table-body tr').forEach(row => {
            row.style.display = row.textContent.toLowerCase().includes(q) ? '' : 'none';
        });
    };

    // ─── CRUD: Create ──────────────────────────────────────────────
    window.createRecord = function (modKey) {
        const mod = Modules[modKey];
        const formHtml = `<form id="crud-form">${mod.formFields({})}</form>`;
        const footer = `
            <button class="btn btn-outline" onclick="Modal.close()">Cancel</button>
            <button class="btn btn-success" onclick="submitCreate('${modKey}')"><i class="fas fa-save"></i> Save</button>
        `;
        Modal.open(`Add ${mod.label.replace(/s$/, '')}`, formHtml, footer);
    };

    window.submitCreate = async function (modKey) {
        const mod = Modules[modKey];
        const form = document.getElementById('crud-form');
        const data = collectForm(form);

        // Subjects endpoint expects a list
        const payload = mod.createAsList ? [data] : data;
        const result = await Api.post(mod.endpoint + '/create', payload);

        if (result) {
            Toast.success(`${mod.label.replace(/s$/, '')} created successfully!`);
            Modal.close();
            renderModulePage(modKey);
        }
    };

    // ─── CRUD: View ────────────────────────────────────────────────
    window.viewRecord = async function (modKey, id) {
        const mod = Modules[modKey];
        const item = await Api.get(`${mod.endpoint}/${id}`);
        if (!item) return;

        const rows = Object.entries(item)
            .filter(([k]) => !['created_at', 'updated_at', 'password_hash', 'password'].includes(k))
            .map(([k, v]) => `
                <div class="profile-field">
                    <label>${k.replace(/_/g, ' ').toUpperCase()}</label>
                    <div class="value">${v === null || v === undefined ? '—' : v}</div>
                </div>
            `).join('');

        Modal.open(`${mod.label.replace(/s$/, '')} Details`, `<div class="profile-grid">${rows}</div>`);
    };

    // ─── CRUD: Edit ────────────────────────────────────────────────
    window.editRecord = async function (modKey, id) {
        const mod = Modules[modKey];
        const item = await Api.get(`${mod.endpoint}/${id}`);
        if (!item) return;

        const formHtml = `<form id="crud-form">${mod.formFields(item)}</form>`;
        const footer = `
            <button class="btn btn-outline" onclick="Modal.close()">Cancel</button>
            <button class="btn btn-warning" onclick="submitEdit('${modKey}','${id}')"><i class="fas fa-save"></i> Update</button>
        `;
        Modal.open(`Edit ${mod.label.replace(/s$/, '')}`, formHtml, footer);
    };

    window.submitEdit = async function (modKey, id) {
        const mod = Modules[modKey];
        const form = document.getElementById('crud-form');
        const data = collectForm(form);

        const result = await Api.put(`${mod.endpoint}/${id}`, data);
        if (result) {
            Toast.success(`${mod.label.replace(/s$/, '')} updated successfully!`);
            Modal.close();
            renderModulePage(modKey);
        }
    };

    // ─── CRUD: Delete ──────────────────────────────────────────────
    window.deleteRecord = function (modKey, id) {
        const mod = Modules[modKey];
        const bodyHtml = `<p style="font-size:15px;">Are you sure you want to delete <strong>${id}</strong>?</p>
            <p style="color:var(--danger);font-size:13px;margin-top:8px;">This action cannot be undone.</p>`;
        const footer = `
            <button class="btn btn-outline" onclick="Modal.close()">Cancel</button>
            <button class="btn btn-danger" onclick="confirmDelete('${modKey}','${id}')"><i class="fas fa-trash"></i> Delete</button>
        `;
        Modal.open(`Delete ${mod.label.replace(/s$/, '')}`, bodyHtml, footer);
    };

    window.confirmDelete = async function (modKey, id) {
        const mod = Modules[modKey];
        const result = await Api.delete(`${mod.endpoint}/${id}`);
        if (result !== null) {
            Toast.success(`${mod.label.replace(/s$/, '')} deleted successfully!`);
            Modal.close();
            renderModulePage(modKey);
        }
    };

    // ─── LOGIN FLOW ────────────────────────────────────────────────
    let selectedTab = 'universal';

    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            selectedTab = btn.dataset.tab;
        });
    });

    document.getElementById('login-form').addEventListener('submit', async (e) => {
        e.preventDefault();
        const email = document.getElementById('login-email').value.trim();
        const password = document.getElementById('login-password').value;
        const errEl = document.getElementById('login-error');
        const btn = document.getElementById('login-btn');

        errEl.classList.add('hidden');
        btn.disabled = true;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Logging in...';

        const success = await Auth.login(email, password, selectedTab);

        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-sign-in-alt"></i> Login';

        if (success) {
            showApp();
        } else {
            errEl.textContent = 'Invalid email or password. Please try again.';
            errEl.classList.remove('hidden');
        }
    });

    // ─── SHOW APP ──────────────────────────────────────────────────
    function showApp() {
        const role = Auth.getRole();

        document.getElementById('login-page').classList.add('hidden');
        document.getElementById('app').classList.remove('hidden');

        // Set user info in topbar
        document.getElementById('user-name').textContent = Auth.getUserName();
        const badge = document.getElementById('user-role-badge');
        badge.textContent = role;
        badge.className = `role-badge ${role}`;

        buildSidebar(role);
        navigateTo('dashboard');
    }

    // ─── LOGOUT ────────────────────────────────────────────────────
    document.getElementById('logout-btn').addEventListener('click', () => {
        Auth.logout();
        Toast.info('Logged out successfully');
    });

    // ─── SIDEBAR TOGGLE (mobile) ───────────────────────────────────
    document.getElementById('sidebar-toggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });

    // ─── AUTO LOGIN ON LOAD ────────────────────────────────────────
    if (Auth.isLoggedIn()) {
        showApp();
    }

})();
