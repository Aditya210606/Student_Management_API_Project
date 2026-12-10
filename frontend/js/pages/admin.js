import { Api } from '../api.js';
import { Auth } from '../auth.js';
import {
    Modal,
    Toast,
    animateCounters,
    bindChartTooltips,
    collectFormData,
    confirmDialog,
    dashboardSkeleton,
    emptyState,
    esc,
    fmtCurrency,
    fmtDate,
    formField,
    renderBarChart,
    renderDonutChart,
    renderWeeklyTimetableGrid,
    statusBadge,
    tableSkeleton,
} from '../ui.js';
import {
    bindPasswordChangeForm,
    bindThemePreferenceCard,
    renderDetailPairs,
    renderPasswordChangeCard,
    renderSessionBanner,
    renderThemePreferenceCard,
} from './shared.js';

const COLOR_PALETTE = ['#4f46e5', '#2563eb', '#059669', '#d97706', '#0284c7', '#7c3aed'];

function autoGrade(total) {
    if (total >= 90) return { grade: 'O', result: 'Pass' };
    if (total >= 80) return { grade: 'A+', result: 'Pass' };
    if (total >= 70) return { grade: 'A', result: 'Pass' };
    if (total >= 60) return { grade: 'B+', result: 'Pass' };
    if (total >= 50) return { grade: 'B', result: 'Pass' };
    if (total >= 40) return { grade: 'C', result: 'Pass' };
    return { grade: 'F', result: 'Fail' };
}

export const AdminPages = {
    // ─── DASHBOARD ──────────────────────────────────────────────────────────────
    async dashboard(el, ctx) {
        el.innerHTML = dashboardSkeleton();
        const [stRes, trRes, dpRes, sbRes, feRes, atRes, mkRes] = await Promise.all([
            Api.get('/students/'),
            Api.get('/teachers/'),
            Api.get('/departments/'),
            Api.get('/subjects/'),
            Api.get('/fees/'),
            Api.get('/attendance/'),
            Api.get('/marks/'),
        ]);

        const students = Array.isArray(stRes.data) ? stRes.data : [];
        const teachers = Array.isArray(trRes.data) ? trRes.data : [];
        const depts = Array.isArray(dpRes.data) ? dpRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const fees = Array.isArray(feRes.data) ? feRes.data : [];
        const attendance = Array.isArray(atRes.data) ? atRes.data : [];
        const marks = Array.isArray(mkRes.data) ? mkRes.data : [];

        const activeStudents = students.filter((s) => s.is_active !== false).length;
        const activeTeachers = teachers.filter((t) => t.is_active !== false).length;
        const presentAtt = attendance.filter((a) => a.status === 'Present').length;
        const avgAtt = attendance.length ? Number(((presentAtt / attendance.length) * 100).toFixed(1)) : 0;
        const totalDemand = fees.reduce((s, f) => s + Number(f.total_fee || 0), 0);
        const collectedFees = fees.reduce((s, f) => s + Number(f.paid_amount || 0), 0);
        const pendingFees = fees.reduce((s, f) => s + Number(f.pending_amount || 0), 0);

        const deptBars = depts.map((d, idx) => ({
            label: d.department_code || d.department_id,
            fullLabel: d.department_name,
            value: students.filter((s) => s.department_id === d.department_id).length,
            color: COLOR_PALETTE[idx % COLOR_PALETTE.length],
        }));

        const feeSegments = [
            { label: 'Paid', value: fees.filter((f) => f.payment_status === 'Paid').length, color: '#059669' },
            { label: 'Partial', value: fees.filter((f) => f.payment_status === 'Partial').length, color: '#d97706' },
            { label: 'Pending', value: fees.filter((f) => f.payment_status === 'Pending').length, color: '#dc2626' },
        ];

        const gradeOrder = ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'];
        const gradeBars = gradeOrder.map((g, idx) => ({
            label: g,
            fullLabel: `Grade ${g}`,
            value: marks.filter((m) => m.grade === g).length,
            color: g === 'F' ? '#dc2626' : COLOR_PALETTE[idx % COLOR_PALETTE.length],
        }));

        const accountSegments = [
            { label: 'Active', value: activeStudents + activeTeachers, color: '#4f46e5' },
            { label: 'Inactive', value: (students.length - activeStudents) + (teachers.length - activeTeachers), color: '#94a3b8' },
        ];

        el.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Administrative Overview</h1>
                    <p>Live institutional metrics synchronized from PostgreSQL</p>
                </div>
                <div class="page-actions">
                    <button type="button" class="btn btn-secondary" id="admin-refresh-btn"><i class="fas fa-rotate"></i> Refresh</button>
                    <button type="button" class="btn btn-primary" data-go="/admin/students/create"><i class="fas fa-user-plus"></i> Add Student</button>
                    <button type="button" class="btn btn-secondary" data-go="/admin/teachers/create"><i class="fas fa-plus"></i> Add Teacher</button>
                </div>
            </div>

            <div class="kpi-grid stagger-grid">
                <div class="kpi-card clickable" data-go="/admin/students">
                    <div>
                        <div class="kpi-label">Total Students</div>
                        <div class="kpi-value" data-count="${students.length}">0</div>
                        <div class="kpi-sub">${activeStudents} active · ${students.length - activeStudents} inactive</div>
                    </div>
                    <div class="kpi-icon tone-indigo"><i class="fas fa-user-graduate"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/admin/teachers">
                    <div>
                        <div class="kpi-label">Faculty Members</div>
                        <div class="kpi-value" data-count="${teachers.length}">0</div>
                        <div class="kpi-sub">${activeTeachers} active · ${depts.length} departments</div>
                    </div>
                    <div class="kpi-icon tone-blue"><i class="fas fa-chalkboard-teacher"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/admin/attendance">
                    <div>
                        <div class="kpi-label">Avg Attendance</div>
                        <div class="kpi-value" data-count="${avgAtt}" data-suffix="%">0%</div>
                        <div class="kpi-sub">${presentAtt} present of ${attendance.length} logs</div>
                    </div>
                    <div class="kpi-icon tone-green"><i class="fas fa-calendar-check"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/admin/fees">
                    <div>
                        <div class="kpi-label">Fees Collected</div>
                        <div class="kpi-value" data-count="${collectedFees}" data-prefix="₹">₹0</div>
                        <div class="kpi-sub">${fmtCurrency(pendingFees)} pending of ${fmtCurrency(totalDemand)}</div>
                    </div>
                    <div class="kpi-icon tone-amber"><i class="fas fa-indian-rupee-sign"></i></div>
                </div>
            </div>

            <div class="grid-2">
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-building"></i> Department Student Distribution</h3>
                        <button class="btn btn-xs btn-ghost" data-go="/admin/departments">Manage <i class="fas fa-arrow-right"></i></button>
                    </div>
                    <div class="card-body chart-wrap">${renderBarChart(deptBars)}</div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-indian-rupee-sign"></i> Fee Collection Status</h3>
                        <button class="btn btn-xs btn-ghost" data-go="/admin/fees">Fees Ledger <i class="fas fa-arrow-right"></i></button>
                    </div>
                    <div class="card-body chart-wrap">${renderDonutChart(feeSegments, String(fees.length), 'Fee Demands')}</div>
                </div>
            </div>

            <div class="grid-2">
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-award"></i> Grade Distribution</h3>
                        <button class="btn btn-xs btn-ghost" data-go="/admin/marks">All Marks <i class="fas fa-arrow-right"></i></button>
                    </div>
                    <div class="card-body chart-wrap">${renderBarChart(gradeBars, { color: '#059669' })}</div>
                </div>
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-users"></i> Account Activation Status</h3>
                        <span class="badge badge-indigo">${subjects.length} Subjects</span>
                    </div>
                    <div class="card-body chart-wrap">${renderDonutChart(accountSegments, String(students.length + teachers.length), 'Total Users')}</div>
                </div>
            </div>

            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-user-graduate"></i> Student Directory Snapshot</h3>
                    <button class="btn btn-sm btn-secondary" data-go="/admin/students">View All Students</button>
                </div>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Name</th><th>Dept</th><th>Sem</th><th>CGPA</th><th>Status</th><th></th></tr></thead>
                        <tbody>
                            ${students.length ? students.slice(0, 6).map((s) => `
                                <tr>
                                    <td class="mono">${esc(s.student_id)}</td>
                                    <td><strong>${esc(s.first_name)} ${esc(s.last_name)}</strong><div class="muted" style="font-size:12px;">${esc(s.email)}</div></td>
                                    <td>${esc(s.department_id)}</td>
                                    <td>Sem ${s.semester}</td>
                                    <td><strong>${s.cgpa}</strong></td>
                                    <td>${statusBadge(s.is_active !== false ? 'Active' : 'Inactive')}</td>
                                    <td><button class="btn btn-xs btn-secondary" data-go="/admin/students/${esc(s.student_id)}">Inspect</button></td>
                                </tr>
                            `).join('') : `<tr><td colspan="7">${emptyState('No students yet', 'Add your first student to populate the ERP.', 'fa-user-graduate')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        animateCounters(el);
        bindChartTooltips(el);
        el.querySelectorAll('[data-go]').forEach((n) => n.addEventListener('click', () => ctx.navigate(n.dataset.go)));
        document.getElementById('admin-refresh-btn')?.addEventListener('click', () => AdminPages.dashboard(el, ctx));
    },

    // ─── STUDENTS LIST, CREATE, DETAIL, EDIT ────────────────────────────────────
    async students(el, ctx) {
        el.innerHTML = tableSkeleton();
        const deptRes = await Api.get('/departments/', { silent: true });
        const depts = Array.isArray(deptRes.data) ? deptRes.data : [];

        const state = { page: 1, limit: 10, first_name: '', department_id: '', semester: '' };

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Students</h1><p>Manage student enrollment, profiles, and account status</p></div>
                <div class="page-actions">
                    <button class="btn btn-primary" data-go="/admin/students/create"><i class="fas fa-plus"></i> Add Student</button>
                </div>
            </div>
            <div class="card">
                <div class="toolbar">
                    <div class="toolbar-filters">
                        <input type="text" id="st-search-name" placeholder="Filter by first name…" />
                        <select id="st-filter-dept">
                            <option value="">All Departments</option>
                            ${depts.map((d) => `<option value="${esc(d.department_id)}">${esc(d.department_code)} — ${esc(d.department_name)}</option>`).join('')}
                        </select>
                        <select id="st-filter-sem">
                            <option value="">All Semesters</option>
                            ${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}">Semester ${n}</option>`).join('')}
                        </select>
                        <button type="button" class="btn btn-secondary btn-sm" id="st-apply-btn"><i class="fas fa-magnifying-glass"></i> Search</button>
                    </div>
                </div>
                <div id="st-table-host"></div>
            </div>
        `;
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));

        async function load() {
            const host = document.getElementById('st-table-host');
            host.innerHTML = '<div style="padding:20px;">' + Array(4).fill('<div class="skeleton skel-row"></div>').join('') + '</div>';
            const qs = new URLSearchParams({ page: state.page, limit: state.limit });
            if (state.first_name) qs.set('first_name', state.first_name);
            if (state.department_id) qs.set('department_id', state.department_id);
            if (state.semester) qs.set('semester', state.semester);

            const res = await Api.get(`/students/search?${qs.toString()}`);
            if (!res.ok) {
                host.innerHTML = emptyState('Failed to load students', res.error || '', 'fa-triangle-exclamation');
                return;
            }
            const rows = res.data.students || [];
            const total = res.data.filtered_students ?? rows.length;
            const totalPages = Math.max(1, Math.ceil(total / state.limit));

            host.innerHTML = `
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Student</th><th>Dept</th><th>Year / Sem</th><th>CGPA</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>
                            ${rows.length ? rows.map((s) => `
                                <tr>
                                    <td class="mono">${esc(s.student_id)}</td>
                                    <td><strong>${esc(s.first_name)} ${esc(s.last_name)}</strong><div class="muted" style="font-size:12px;">${esc(s.email)}</div></td>
                                    <td>${esc(s.department_id)}</td>
                                    <td>Y${s.year} · Sem ${s.semester}</td>
                                    <td><strong>${s.cgpa}</strong></td>
                                    <td>${statusBadge(s.is_active !== false ? 'Active' : 'Inactive')}</td>
                                    <td>
                                        <div class="row-actions">
                                            <button class="btn btn-xs btn-secondary" data-view="${esc(s.student_id)}" title="Profile"><i class="fas fa-eye"></i></button>
                                            <button class="btn btn-xs btn-secondary" data-edit="${esc(s.student_id)}" title="Edit"><i class="fas fa-pen"></i></button>
                                            ${s.is_active !== false
                                                ? `<button class="btn btn-xs btn-danger-soft" data-deact="${esc(s.student_id)}" title="Deactivate"><i class="fas fa-user-slash"></i></button>`
                                                : `<button class="btn btn-xs btn-success" data-react="${esc(s.student_id)}" title="Reactivate"><i class="fas fa-user-check"></i></button>`
                                            }
                                        </div>
                                    </td>
                                </tr>
                            `).join('') : `<tr><td colspan="7">${emptyState('No matching students', 'Try clearing or adjusting your filters.', 'fa-user-graduate')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
                <div class="pagination-bar">
                    <span>Showing ${rows.length} of ${total} matching records (Page ${state.page} of ${totalPages})</span>
                    <div class="row-actions">
                        <button class="btn btn-xs btn-secondary" id="st-prev" ${state.page <= 1 ? 'disabled' : ''}>Prev</button>
                        <button class="btn btn-xs btn-secondary" id="st-next" ${state.page >= totalPages ? 'disabled' : ''}>Next</button>
                    </div>
                </div>
            `;

            host.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => ctx.navigate(`/admin/students/${b.dataset.view}`)));
            host.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => ctx.navigate(`/admin/students/${b.dataset.edit}/edit`)));
            host.querySelectorAll('[data-deact]').forEach((b) => b.addEventListener('click', async () => {
                const ok = await confirmDialog({
                    title: `Deactivate student ${b.dataset.deact}?`,
                    message: 'Academic, marks, attendance, and fee records will be preserved. The account will no longer be able to sign in.',
                    confirmText: 'Deactivate Account',
                });
                if (!ok) return;
                const r = await Api.delete(`/students/${encodeURIComponent(b.dataset.deact)}`);
                if (r.ok) { Toast.success('Student deactivated'); load(); }
            }));
            host.querySelectorAll('[data-react]').forEach((b) => b.addEventListener('click', async () => {
                const r = await Api.put(`/students/${encodeURIComponent(b.dataset.react)}`, { is_active: true });
                if (r.ok) { Toast.success('Student reactivated'); load(); }
            }));
            document.getElementById('st-prev')?.addEventListener('click', () => { state.page--; load(); });
            document.getElementById('st-next')?.addEventListener('click', () => { state.page++; load(); });
        }

        document.getElementById('st-apply-btn').addEventListener('click', () => {
            state.first_name = document.getElementById('st-search-name').value.trim();
            state.department_id = document.getElementById('st-filter-dept').value;
            state.semester = document.getElementById('st-filter-sem').value;
            state.page = 1;
            load();
        });
        await load();
    },

    async studentForm(el, ctx, studentId = null) {
        const isEdit = Boolean(studentId);
        el.innerHTML = tableSkeleton(4);
        const [deptRes, stRes] = await Promise.all([
            Api.get('/departments/', { silent: true }),
            isEdit ? Api.get(`/students/${encodeURIComponent(studentId)}`) : Promise.resolve({ ok: true, data: {} }),
        ]);
        if (isEdit && !stRes.ok) {
            el.innerHTML = emptyState('Student not found', stRes.error || '', 'fa-user-slash');
            return;
        }
        const depts = Array.isArray(deptRes.data) ? deptRes.data : [];
        const s = stRes.data || {};
        const deptChoices = depts.map((d) => ({ value: d.department_id, label: `${d.department_code} (${d.department_id})` }));

        el.innerHTML = `
            <div class="page-header">
                <div><h1>${isEdit ? `Edit Student ${esc(studentId)}` : 'Create Student'}</h1><p>${isEdit ? 'Update student profile & academic standing' : 'Enroll a new student account'}</p></div>
                <button class="btn btn-secondary" data-go="/admin/students"><i class="fas fa-arrow-left"></i> Back</button>
            </div>
            <div class="card">
                <div class="card-body">
                    <form id="student-entity-form">
                        <div class="form-grid-3">
                            ${isEdit ? formField('student_id_ro', 'Student ID', 'text', s.student_id, { disabled: true }) : formField('student_id', 'Student ID (starts with S)', 'text', '', { required: true, maxlength: 5, placeholder: 'S020' })}
                            ${formField('first_name', 'First Name', 'text', s.first_name, { required: true })}
                            ${formField('last_name', 'Last Name', 'text', s.last_name, { required: true })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('email', 'Email', 'email', s.email, { required: true })}
                            ${formField('phone_number', 'Phone (10 digits)', 'text', s.phone_number, { required: true, maxlength: 10 })}
                            ${formField('password', isEdit ? 'New Password (optional)' : 'Initial Password', 'password', '', { required: !isEdit })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('age', 'Age (17–30)', 'number', s.age, { required: true, min: 17, max: 30 })}
                            ${formField('gender', 'Gender', 'select', s.gender, { required: true, choices: ['Male', 'Female', 'other'] })}
                            ${formField('date_of_birth', 'Date of Birth', 'date', s.date_of_birth, { required: true })}
                        </div>
                        <div class="form-grid-2">
                            ${formField('city', 'City', 'text', s.city, { required: true })}
                            ${formField('address', 'Address', 'text', s.address, { required: true })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('department_id', 'Department', 'select', s.department_id, { required: true, choices: deptChoices })}
                            ${formField('year', 'Year', 'select', s.year, { required: true, choices: [1, 2, 3, 4] })}
                            ${formField('semester', 'Semester', 'number', s.semester, { required: true, min: 1, max: 8 })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('admission_year', 'Admission Year', 'number', s.admission_year || 2026, { required: true })}
                            ${formField('cgpa', 'CGPA (0–10)', 'number', s.cgpa ?? 0, { required: true, min: 0, max: 10, step: '0.01' })}
                            ${isEdit ? formField('is_active', 'Account Status', 'select', String(s.is_active !== false), { choices: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }], blank: false }) : '<div></div>'}
                        </div>
                        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:8px;">
                            <button type="button" class="btn btn-secondary" data-go="/admin/students">Cancel</button>
                            <button type="submit" class="btn btn-primary" id="st-save-btn"><i class="fas fa-check"></i> ${isEdit ? 'Save Changes' : 'Create Student'}</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));
        document.getElementById('student-entity-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('st-save-btn');
            btn.disabled = true;
            const payload = collectFormData(e.target, ['age', 'year', 'semester', 'admission_year', 'cgpa'], ['is_active']);
            const res = isEdit
                ? await Api.put(`/students/${encodeURIComponent(studentId)}`, payload)
                : await Api.post('/students/create', payload);
            btn.disabled = false;
            if (res.ok) {
                Toast.success(isEdit ? 'Student updated' : 'Student created');
                ctx.navigate('/admin/students');
            }
        });
    },

    async studentDetail(el, ctx, studentId) {
        el.innerHTML = dashboardSkeleton();
        const [stRes, mkRes, atRes, feRes] = await Promise.all([
            Api.get(`/students/${encodeURIComponent(studentId)}`),
            Api.get(`/marks/search?student_id=${encodeURIComponent(studentId)}&limit=100`, { silent: true }),
            Api.get(`/attendance/search?student_id=${encodeURIComponent(studentId)}&limit=100`, { silent: true }),
            Api.get(`/fees/search?student_id=${encodeURIComponent(studentId)}&limit=100`, { silent: true }),
        ]);
        if (!stRes.ok) {
            el.innerHTML = emptyState('Student not accessible', stRes.error || '', 'fa-user-slash');
            return;
        }
        const s = stRes.data;
        const marks = mkRes.data?.marks || [];
        const att = atRes.data?.attendance || [];
        const fees = feRes.data?.fees || [];
        const present = att.filter((a) => a.status === 'Present').length;
        const attPct = att.length ? ((present / att.length) * 100).toFixed(1) : '—';

        el.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>${esc(s.first_name)} ${esc(s.last_name)} <span class="mono muted" style="font-size:15px;">(${esc(s.student_id)})</span></h1>
                    <p>${esc(s.email)} · Dept ${esc(s.department_id)} · Year ${s.year} / Sem ${s.semester}</p>
                </div>
                <div class="page-actions">
                    <button class="btn btn-secondary" data-go="/admin/students"><i class="fas fa-arrow-left"></i> Back</button>
                    <button class="btn btn-primary" data-go="/admin/students/${esc(s.student_id)}/edit"><i class="fas fa-pen"></i> Edit</button>
                </div>
            </div>
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-id-card"></i> Student Profile</h3>${statusBadge(s.is_active ? 'Active' : 'Inactive')}</div>
                <div class="card-body">
                    ${renderDetailPairs([
                        ['Student ID', `<span class="mono">${esc(s.student_id)}</span>`],
                        ['Full Name', esc(s.full_name || `${s.first_name} ${s.last_name}`)],
                        ['Email', esc(s.email)],
                        ['Phone', esc(s.phone_number)],
                        ['Department', esc(s.department_id)],
                        ['Year / Semester', `Year ${s.year} / Sem ${s.semester}`],
                        ['CGPA', `<strong>${s.cgpa}</strong>`],
                        ['Attendance Rate', `${attPct}% (${present}/${att.length})`],
                        ['Date of Birth', fmtDate(s.date_of_birth)],
                        ['Admission Year', s.admission_year],
                        ['City', esc(s.city)],
                        ['Address', esc(s.address)],
                    ])}
                </div>
            </div>
            <div class="grid-2">
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-award"></i> Marks (${marks.length})</h3></div>
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Subject</th><th>Total</th><th>Grade</th><th>Result</th></tr></thead>
                            <tbody>${marks.length ? marks.map((m) => `<tr><td class="mono">${esc(m.subject_id)}</td><td>${m.total_marks}</td><td><strong>${esc(m.grade)}</strong></td><td>${statusBadge(m.result)}</td></tr>`).join('') : '<tr><td colspan="4" class="muted" style="text-align:center;">No marks recorded</td></tr>'}</tbody>
                        </table>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-indian-rupee-sign"></i> Fee Records (${fees.length})</h3></div>
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Fee ID</th><th>Sem</th><th>Total</th><th>Pending</th><th>Status</th></tr></thead>
                            <tbody>${fees.length ? fees.map((f) => `<tr><td class="mono">${esc(f.fee_id)}</td><td>Sem ${f.semester}</td><td>${fmtCurrency(f.total_fee)}</td><td>${fmtCurrency(f.pending_amount)}</td><td>${statusBadge(f.payment_status)}</td></tr>`).join('') : '<tr><td colspan="5" class="muted" style="text-align:center;">No fee records</td></tr>'}</tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));
    },

    // ─── TEACHERS LIST, CREATE, DETAIL, EDIT ────────────────────────────────────
    async teachers(el, ctx) {
        el.innerHTML = tableSkeleton();
        const deptRes = await Api.get('/departments/', { silent: true });
        const depts = Array.isArray(deptRes.data) ? deptRes.data : [];
        const state = { page: 1, limit: 10, first_name: '', department_id: '' };

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Teachers</h1><p>Manage faculty profiles, assignments, and activation status</p></div>
                <button class="btn btn-primary" data-go="/admin/teachers/create"><i class="fas fa-plus"></i> Add Teacher</button>
            </div>
            <div class="card">
                <div class="toolbar">
                    <div class="toolbar-filters">
                        <input type="text" id="tr-search-name" placeholder="Filter by first name…" />
                        <select id="tr-filter-dept">
                            <option value="">All Departments</option>
                            ${depts.map((d) => `<option value="${esc(d.department_id)}">${esc(d.department_code)}</option>`).join('')}
                        </select>
                        <button type="button" class="btn btn-secondary btn-sm" id="tr-apply-btn"><i class="fas fa-magnifying-glass"></i> Search</button>
                    </div>
                </div>
                <div id="tr-table-host"></div>
            </div>
        `;
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));

        async function load() {
            const host = document.getElementById('tr-table-host');
            const qs = new URLSearchParams({ page: state.page, limit: state.limit });
            if (state.first_name) qs.set('first_name', state.first_name);
            if (state.department_id) qs.set('department_id', state.department_id);
            const res = await Api.get(`/teachers/search?${qs.toString()}`);
            if (!res.ok) { host.innerHTML = emptyState('Failed to load teachers', res.error || '', 'fa-triangle-exclamation'); return; }

            const rows = res.data.teachers || [];
            const total = res.data.filtered_teacher ?? rows.length;
            const totalPages = Math.max(1, Math.ceil(total / state.limit));

            host.innerHTML = `
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Faculty</th><th>Dept</th><th>Designation</th><th>Salary</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>
                            ${rows.length ? rows.map((t) => `
                                <tr>
                                    <td class="mono">${esc(t.teacher_id)}</td>
                                    <td><strong>${esc(t.full_name || `${t.first_name} ${t.last_name}`)}</strong><div class="muted" style="font-size:12px;">${esc(t.email)}</div></td>
                                    <td>${esc(t.department_id)}</td>
                                    <td>${esc(t.designation)} <span class="muted">(${esc(t.qualification)})</span></td>
                                    <td>${fmtCurrency(t.salary)}</td>
                                    <td>${statusBadge(t.is_active !== false ? 'Active' : 'Inactive')}</td>
                                    <td>
                                        <div class="row-actions">
                                            <button class="btn btn-xs btn-secondary" data-view="${esc(t.teacher_id)}"><i class="fas fa-eye"></i></button>
                                            <button class="btn btn-xs btn-secondary" data-edit="${esc(t.teacher_id)}"><i class="fas fa-pen"></i></button>
                                            ${t.is_active !== false
                                                ? `<button class="btn btn-xs btn-danger-soft" data-deact="${esc(t.teacher_id)}"><i class="fas fa-user-slash"></i></button>`
                                                : `<button class="btn btn-xs btn-success" data-react="${esc(t.teacher_id)}"><i class="fas fa-user-check"></i></button>`
                                            }
                                        </div>
                                    </td>
                                </tr>
                            `).join('') : `<tr><td colspan="7">${emptyState('No teachers found', 'Adjust filters or add a faculty member.', 'fa-chalkboard-teacher')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
                <div class="pagination-bar">
                    <span>Showing ${rows.length} of ${total} faculty (Page ${state.page} of ${totalPages})</span>
                    <div class="row-actions">
                        <button class="btn btn-xs btn-secondary" id="tr-prev" ${state.page <= 1 ? 'disabled' : ''}>Prev</button>
                        <button class="btn btn-xs btn-secondary" id="tr-next" ${state.page >= totalPages ? 'disabled' : ''}>Next</button>
                    </div>
                </div>
            `;
            host.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => ctx.navigate(`/admin/teachers/${b.dataset.view}`)));
            host.querySelectorAll('[data-edit]').forEach((b) => b.addEventListener('click', () => ctx.navigate(`/admin/teachers/${b.dataset.edit}/edit`)));
            host.querySelectorAll('[data-deact]').forEach((b) => b.addEventListener('click', async () => {
                const ok = await confirmDialog({ title: `Deactivate teacher ${b.dataset.deact}?`, message: 'Assigned subjects and historical marks/attendance records remain intact.', confirmText: 'Deactivate' });
                if (!ok) return;
                const r = await Api.delete(`/teachers/${encodeURIComponent(b.dataset.deact)}`);
                if (r.ok) { Toast.success('Teacher deactivated'); load(); }
            }));
            host.querySelectorAll('[data-react]').forEach((b) => b.addEventListener('click', async () => {
                const r = await Api.put(`/teachers/${encodeURIComponent(b.dataset.react)}`, { is_active: true });
                if (r.ok) { Toast.success('Teacher reactivated'); load(); }
            }));
            document.getElementById('tr-prev')?.addEventListener('click', () => { state.page--; load(); });
            document.getElementById('tr-next')?.addEventListener('click', () => { state.page++; load(); });
        }

        document.getElementById('tr-apply-btn').addEventListener('click', () => {
            state.first_name = document.getElementById('tr-search-name').value.trim();
            state.department_id = document.getElementById('tr-filter-dept').value;
            state.page = 1;
            load();
        });
        await load();
    },

    async teacherForm(el, ctx, teacherId = null) {
        const isEdit = Boolean(teacherId);
        el.innerHTML = tableSkeleton(4);
        const [deptRes, trRes] = await Promise.all([
            Api.get('/departments/', { silent: true }),
            isEdit ? Api.get(`/teachers/${encodeURIComponent(teacherId)}`) : Promise.resolve({ ok: true, data: {} }),
        ]);
        if (isEdit && !trRes.ok) { el.innerHTML = emptyState('Teacher not found', trRes.error || '', 'fa-user-slash'); return; }
        const depts = Array.isArray(deptRes.data) ? deptRes.data : [];
        const t = trRes.data || {};
        const deptChoices = depts.map((d) => ({ value: d.department_id, label: `${d.department_code} (${d.department_id})` }));

        el.innerHTML = `
            <div class="page-header">
                <div><h1>${isEdit ? `Edit Teacher ${esc(teacherId)}` : 'Create Teacher'}</h1><p>Faculty profile &amp; employment record</p></div>
                <button class="btn btn-secondary" data-go="/admin/teachers"><i class="fas fa-arrow-left"></i> Back</button>
            </div>
            <div class="card">
                <div class="card-body">
                    <form id="teacher-entity-form">
                        <div class="form-grid-3">
                            ${isEdit ? formField('teacher_id_ro', 'Teacher ID', 'text', t.teacher_id, { disabled: true }) : formField('teacher_id', 'Teacher ID', 'text', '', { required: true, maxlength: 5, placeholder: 'T010' })}
                            ${formField('first_name', 'First Name', 'text', t.first_name, { required: true })}
                            ${formField('last_name', 'Last Name', 'text', t.last_name, { required: true })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('email', 'Email', 'email', t.email, { required: true })}
                            ${formField('phone_number', 'Phone (10 digits)', 'text', t.phone_number, { required: true, maxlength: 10 })}
                            ${formField('password_hash', isEdit ? 'New Password (optional)' : 'Initial Password', 'password', '', { required: !isEdit })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('age', 'Age (22–70)', 'number', t.age, { required: true, min: 22, max: 70 })}
                            ${formField('gender', 'Gender', 'select', t.gender, { required: true, choices: ['Male', 'Female', 'Other'] })}
                            ${formField('date_of_birth', 'Date of Birth', 'date', t.date_of_birth, { required: true })}
                        </div>
                        <div class="form-grid-2">
                            ${formField('city', 'City', 'text', t.city, { required: true })}
                            ${formField('address', 'Address (min 10 chars)', 'text', t.address, { required: true })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('department_id', 'Department', 'select', t.department_id, { required: true, choices: deptChoices })}
                            ${formField('designation', 'Designation', 'select', t.designation, { required: true, choices: ['Assistant Professor', 'Associate Professor', 'Professor', 'Head of Department', 'Dean', 'Principal'] })}
                            ${formField('qualification', 'Qualification', 'select', t.qualification, { required: true, choices: ['B.E', 'B.Tech', 'M.E', 'M.Tech', 'M.Sc', 'PhD'] })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('experience', 'Experience (yrs)', 'number', t.experience ?? 1, { required: true, min: 0, max: 50 })}
                            ${formField('salary', 'Monthly Salary (₹)', 'number', t.salary ?? 50000, { required: true, min: 10000, max: 1000000 })}
                            ${formField('date_of_joining', 'Date of Joining', 'date', t.date_of_joining, { required: true })}
                        </div>
                        ${isEdit ? `<div class="form-grid-2">${formField('is_active', 'Account Status', 'select', String(t.is_active !== false), { choices: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }], blank: false })}</div>` : ''}
                        <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:8px;">
                            <button type="button" class="btn btn-secondary" data-go="/admin/teachers">Cancel</button>
                            <button type="submit" class="btn btn-primary" id="tr-save-btn"><i class="fas fa-check"></i> ${isEdit ? 'Save Changes' : 'Create Teacher'}</button>
                        </div>
                    </form>
                </div>
            </div>
        `;
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));
        document.getElementById('teacher-entity-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('tr-save-btn');
            btn.disabled = true;
            const payload = collectFormData(e.target, ['age', 'experience', 'salary'], ['is_active']);
            const res = isEdit
                ? await Api.put(`/teachers/${encodeURIComponent(teacherId)}`, payload)
                : await Api.post('/teachers/create', payload);
            btn.disabled = false;
            if (res.ok) { Toast.success(isEdit ? 'Teacher updated' : 'Teacher created'); ctx.navigate('/admin/teachers'); }
        });
    },

    async teacherDetail(el, ctx, teacherId) {
        el.innerHTML = dashboardSkeleton();
        const [trRes, subRes, ttRes] = await Promise.all([
            Api.get(`/teachers/${encodeURIComponent(teacherId)}`),
            Api.get(`/subjects/search?teacher_id=${encodeURIComponent(teacherId)}&limit=100`, { silent: true }),
            Api.get(`/timetable/search?teacher_id=${encodeURIComponent(teacherId)}&limit=100`, { silent: true }),
        ]);
        if (!trRes.ok) { el.innerHTML = emptyState('Teacher not found', trRes.error || '', 'fa-user-slash'); return; }
        const t = trRes.data;
        const subjects = subRes.data?.subjects || [];
        const tt = ttRes.data?.timetable || [];

        el.innerHTML = `
            <div class="page-header">
                <div><h1>${esc(t.full_name || `${t.first_name} ${t.last_name}`)}</h1><p>${esc(t.designation)} · Dept ${esc(t.department_id)}</p></div>
                <div class="page-actions">
                    <button class="btn btn-secondary" data-go="/admin/teachers"><i class="fas fa-arrow-left"></i> Back</button>
                    <button class="btn btn-primary" data-go="/admin/teachers/${esc(t.teacher_id)}/edit"><i class="fas fa-pen"></i> Edit</button>
                </div>
            </div>
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-id-card"></i> Faculty Details</h3>${statusBadge(t.is_active ? 'Active' : 'Inactive')}</div>
                <div class="card-body">
                    ${renderDetailPairs([
                        ['Teacher ID', `<span class="mono">${esc(t.teacher_id)}</span>`],
                        ['Email', esc(t.email)],
                        ['Phone', esc(t.phone_number)],
                        ['Department', esc(t.department_id)],
                        ['Designation', esc(t.designation)],
                        ['Qualification', esc(t.qualification)],
                        ['Experience', `${t.experience} years`],
                        ['Monthly Salary', fmtCurrency(t.salary)],
                        ['Joined', fmtDate(t.date_of_joining)],
                        ['City', esc(t.city)],
                    ])}
                </div>
            </div>
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-book-open"></i> Assigned Subjects (${subjects.length}) · Timetable Slots (${tt.length})</h3></div>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Subject ID</th><th>Name</th><th>Code</th><th>Dept</th><th>Sem</th><th>Type</th></tr></thead>
                        <tbody>${subjects.length ? subjects.map((s) => `<tr><td class="mono">${esc(s.subject_id)}</td><td>${esc(s.subject_name)}</td><td>${esc(s.subject_code)}</td><td>${esc(s.department_id)}</td><td>Sem ${s.semester}</td><td>${statusBadge(s.subject_type)}</td></tr>`).join('') : '<tr><td colspan="6" class="muted" style="text-align:center;">No subjects assigned</td></tr>'}</tbody>
                    </table>
                </div>
            </div>
        `;
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));
    },

    // ─── DEPARTMENTS ────────────────────────────────────────────────────────────
    async departments(el) {
        el.innerHTML = tableSkeleton();
        const [dpRes, trRes, stRes] = await Promise.all([
            Api.get('/departments/'),
            Api.get('/teachers/', { silent: true }),
            Api.get('/students/', { silent: true }),
        ]);
        const depts = Array.isArray(dpRes.data) ? dpRes.data : [];
        const teachers = Array.isArray(trRes.data) ? trRes.data : [];
        const students = Array.isArray(stRes.data) ? stRes.data : [];

        const openModal = (d = null) => {
            const isEdit = Boolean(d);
            Modal.open(
                isEdit ? `Edit Department ${d.department_id}` : 'Add Department',
                `<form id="dept-modal-form">
                    <div class="form-grid-2">
                        ${isEdit ? formField('did_ro', 'Department ID', 'text', d.department_id, { disabled: true }) : formField('department_id', 'Department ID', 'text', '', { required: true, maxlength: 5, placeholder: 'D005' })}
                        ${formField('department_code', 'Code', 'text', d?.department_code, { required: true, maxlength: 10 })}
                    </div>
                    ${formField('department_name', 'Department Name', 'text', d?.department_name, { required: true })}
                    <div class="form-grid-2">
                        ${formField('hod_id', 'HOD ID', 'text', d?.hod_id, { required: true })}
                        ${formField('hod_name', 'HOD Name', 'text', d?.hod_name, { required: true })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('building', 'Building', 'text', d?.building, { required: true })}
                        ${formField('floor', 'Floor', 'number', d?.floor ?? 0, { required: true, min: 0, max: 20 })}
                        ${formField('office_room', 'Office Room', 'text', d?.office_room, { required: true })}
                    </div>
                    <div class="form-grid-2">
                        ${formField('office_email', 'Office Email', 'email', d?.office_email, { required: true })}
                        ${formField('office_phone', 'Office Phone', 'text', d?.office_phone, { required: true, maxlength: 10 })}
                    </div>
                    <div class="form-grid-2">
                        ${formField('established_year', 'Established Year', 'number', d?.established_year ?? 2000, { required: true, min: 1950, max: 2100 })}
                        ${formField('is_active', 'Status', 'select', String(d ? d.is_active : true), { choices: [{ value: 'true', label: 'Active' }, { value: 'false', label: 'Inactive' }], blank: false })}
                    </div>
                    ${formField('description', 'Description', 'text', d?.description, { required: true })}
                </form>`,
                `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                 <button class="btn btn-primary" id="dept-modal-save">Save</button>`
            );
            document.getElementById('dept-modal-save').onclick = async () => {
                const form = document.getElementById('dept-modal-form');
                if (!form.reportValidity()) return;
                const payload = collectFormData(form, ['floor', 'established_year'], ['is_active']);
                const r = isEdit
                    ? await Api.put(`/departments/${encodeURIComponent(d.department_id)}`, payload)
                    : await Api.post('/departments/create', payload);
                if (r.ok) { Modal.close(); Toast.success(isEdit ? 'Department updated' : 'Department created'); AdminPages.departments(el); }
            };
        };

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Departments</h1><p>Academic departments, HODs, and campus offices</p></div>
                <button class="btn btn-primary" id="add-dept-btn"><i class="fas fa-plus"></i> Add Department</button>
            </div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Code &amp; Name</th><th>HOD</th><th>Location</th><th>Students / Faculty</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>
                            ${depts.length ? depts.map((d) => {
                                const sc = students.filter((s) => s.department_id === d.department_id).length;
                                const tc = teachers.filter((t) => t.department_id === d.department_id).length;
                                return `<tr>
                                    <td class="mono">${esc(d.department_id)}</td>
                                    <td><strong>${esc(d.department_code)}</strong> — ${esc(d.department_name)}<div class="muted" style="font-size:12px;">${esc(d.office_email)}</div></td>
                                    <td>${esc(d.hod_name)} <span class="mono muted">(${esc(d.hod_id)})</span></td>
                                    <td>${esc(d.building)}, Fl ${d.floor}, Rm ${esc(d.office_room)}</td>
                                    <td>${sc} students · ${tc} faculty</td>
                                    <td>${statusBadge(d.is_active ? 'Active' : 'Inactive')}</td>
                                    <td><div class="row-actions">
                                        <button class="btn btn-xs btn-secondary" data-edit="${esc(d.department_id)}"><i class="fas fa-pen"></i></button>
                                        <button class="btn btn-xs btn-danger-soft" data-del="${esc(d.department_id)}"><i class="fas fa-ban"></i></button>
                                    </div></td>
                                </tr>`;
                            }).join('') : `<tr><td colspan="7">${emptyState('No departments', 'Create a department to get started.', 'fa-building')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        document.getElementById('add-dept-btn').onclick = () => openModal(null);
        el.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openModal(depts.find((x) => x.department_id === b.dataset.edit)));
        el.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
            const ok = await confirmDialog({ title: `Deactivate/Delete ${b.dataset.del}?`, message: 'Departments with linked records will be safely deactivated instead of deleted.', confirmText: 'Proceed' });
            if (!ok) return;
            const r = await Api.delete(`/departments/${encodeURIComponent(b.dataset.del)}`);
            if (r.ok) { Toast.success(r.data?.message || 'Department updated'); AdminPages.departments(el); }
        });
    },

    // ─── SUBJECTS ───────────────────────────────────────────────────────────────
    async subjects(el) {
        el.innerHTML = tableSkeleton();
        const [sbRes, dpRes, trRes] = await Promise.all([
            Api.get('/subjects/'),
            Api.get('/departments/', { silent: true }),
            Api.get('/teachers/', { silent: true }),
        ]);
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const depts = Array.isArray(dpRes.data) ? dpRes.data : [];
        const teachers = Array.isArray(trRes.data) ? trRes.data : [];

        const openModal = (s = null) => {
            const isEdit = Boolean(s);
            Modal.open(
                isEdit ? `Edit Subject ${s.subject_id}` : 'Add Subject',
                `<form id="sub-modal-form">
                    <div class="form-grid-2">
                        ${isEdit ? formField('sid_ro', 'Subject ID', 'text', s.subject_id, { disabled: true }) : formField('subject_id', 'Subject ID', 'text', '', { required: true, maxlength: 5, placeholder: 'SUB10' })}
                        ${formField('subject_code', 'Subject Code', 'text', s?.subject_code, { required: true })}
                    </div>
                    ${formField('subject_name', 'Subject Name', 'text', s?.subject_name, { required: true })}
                    <div class="form-grid-2">
                        ${formField('department_id', 'Department', 'select', s?.department_id, { required: true, choices: depts.map((d) => ({ value: d.department_id, label: d.department_code })) })}
                        ${formField('teacher_id', 'Assigned Teacher', 'select', s?.teacher_id, { required: true, choices: teachers.map((t) => ({ value: t.teacher_id, label: `${t.teacher_id} — ${t.first_name} ${t.last_name}` })) })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('semester', 'Semester', 'number', s?.semester ?? 1, { required: true, min: 1, max: 8 })}
                        ${formField('credits', 'Credits', 'number', s?.credits ?? 4, { required: true, min: 1, max: 10 })}
                        ${formField('subject_type', 'Type', 'select', s?.subject_type, { required: true, choices: ['Theory', 'Practical', 'Theory + Practical'] })}
                    </div>
                    ${formField('description', 'Description', 'text', s?.description, { required: true })}
                </form>`,
                `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                 <button class="btn btn-primary" id="sub-modal-save">Save</button>`
            );
            document.getElementById('sub-modal-save').onclick = async () => {
                const form = document.getElementById('sub-modal-form');
                if (!form.reportValidity()) return;
                const payload = collectFormData(form, ['semester', 'credits']);
                const r = isEdit
                    ? await Api.put(`/subjects/${encodeURIComponent(s.subject_id)}`, payload)
                    : await Api.post('/subjects/create', [payload]);
                if (r.ok) { Modal.close(); Toast.success(isEdit ? 'Subject updated' : 'Subject created'); AdminPages.subjects(el); }
            };
        };

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Subjects</h1><p>Curriculum subjects mapped to departments, semesters, and faculty</p></div>
                <button class="btn btn-primary" id="add-sub-btn"><i class="fas fa-plus"></i> Add Subject</button>
            </div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Code &amp; Subject</th><th>Dept</th><th>Sem</th><th>Credits</th><th>Type</th><th>Teacher</th><th>Actions</th></tr></thead>
                        <tbody>
                            ${subjects.length ? subjects.map((s) => `
                                <tr>
                                    <td class="mono">${esc(s.subject_id)}</td>
                                    <td><strong>${esc(s.subject_code)}</strong> — ${esc(s.subject_name)}</td>
                                    <td>${esc(s.department_id)}</td>
                                    <td>Sem ${s.semester}</td>
                                    <td>${s.credits}</td>
                                    <td>${statusBadge(s.subject_type)}</td>
                                    <td class="mono">${esc(s.teacher_id)}</td>
                                    <td><div class="row-actions">
                                        <button class="btn btn-xs btn-secondary" data-edit="${esc(s.subject_id)}"><i class="fas fa-pen"></i></button>
                                        <button class="btn btn-xs btn-danger-soft" data-del="${esc(s.subject_id)}"><i class="fas fa-trash"></i></button>
                                    </div></td>
                                </tr>
                            `).join('') : `<tr><td colspan="8">${emptyState('No subjects found', 'Add subjects to assign teachers and schedules.', 'fa-book-open')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        document.getElementById('add-sub-btn').onclick = () => openModal(null);
        el.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openModal(subjects.find((x) => x.subject_id === b.dataset.edit)));
        el.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
            const ok = await confirmDialog({ title: `Remove/Deactivate ${b.dataset.del}?`, message: 'Subjects linked to marks or timetable will be deactivated.', confirmText: 'Proceed' });
            if (!ok) return;
            const r = await Api.delete(`/subjects/${encodeURIComponent(b.dataset.del)}`);
            if (r.ok) { Toast.success(r.data?.message || 'Subject updated'); AdminPages.subjects(el); }
        });
    },

    // ─── MARKS ──────────────────────────────────────────────────────────────────
    async marks(el) {
        el.innerHTML = tableSkeleton();
        const [mkRes, stRes, sbRes, trRes] = await Promise.all([
            Api.get('/marks/'),
            Api.get('/students/', { silent: true }),
            Api.get('/subjects/', { silent: true }),
            Api.get('/teachers/', { silent: true }),
        ]);
        const marks = Array.isArray(mkRes.data) ? mkRes.data : [];
        const students = Array.isArray(stRes.data) ? stRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const teachers = Array.isArray(trRes.data) ? trRes.data : [];

        const openModal = (m = null) => {
            const isEdit = Boolean(m);
            Modal.open(
                isEdit ? `Edit Marks ${m.mark_id}` : 'Record Marks',
                `<form id="marks-modal-form">
                    ${!isEdit ? `
                        <div class="form-grid-2">
                            ${formField('mark_id', 'Mark ID', 'text', '', { required: true, maxlength: 5, placeholder: 'M020' })}
                            ${formField('student_id', 'Student', 'select', '', { required: true, choices: students.map((s) => ({ value: s.student_id, label: `${s.student_id} — ${s.first_name} ${s.last_name}` })) })}
                        </div>
                        <div class="form-grid-2">
                            ${formField('subject_id', 'Subject', 'select', '', { required: true, choices: subjects.map((s) => ({ value: s.subject_id, label: `${s.subject_id} — ${s.subject_name}` })) })}
                            ${formField('teacher_id', 'Teacher', 'select', '', { required: true, choices: teachers.map((t) => ({ value: t.teacher_id, label: `${t.teacher_id} — ${t.first_name} ${t.last_name}` })) })}
                        </div>
                    ` : `<p class="muted" style="margin-bottom:12px;">Student <strong class="mono">${esc(m.student_id)}</strong> · Subject <strong class="mono">${esc(m.subject_id)}</strong></p>`}
                    <div class="form-grid-3">
                        ${formField('internal_marks', 'Internal (0–30)', 'number', m?.internal_marks ?? 0, { required: true, min: 0, max: 30, step: '0.5' })}
                        ${formField('external_marks', 'External (0–70)', 'number', m?.external_marks ?? 0, { required: true, min: 0, max: 70, step: '0.5' })}
                        ${formField('practical_marks', 'Practical (0–50)', 'number', m?.practical_marks ?? 0, { required: true, min: 0, max: 50, step: '0.5' })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('total_marks', 'Total (Auto)', 'number', m?.total_marks ?? 0, { required: true, min: 0, max: 150, step: '0.5' })}
                        ${formField('grade', 'Grade', 'select', m?.grade ?? 'O', { required: true, choices: ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'], blank: false })}
                        ${formField('result', 'Result', 'select', m?.result ?? 'Pass', { required: true, choices: ['Pass', 'Fail'], blank: false })}
                    </div>
                    ${formField('remarks', 'Remarks', 'text', m?.remarks)}
                </form>`,
                `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                 <button class="btn btn-primary" id="marks-modal-save">Save Marks</button>`
            );
            const syncMath = () => {
                const tot = Number(document.getElementById('f_internal_marks').value || 0)
                    + Number(document.getElementById('f_external_marks').value || 0)
                    + Number(document.getElementById('f_practical_marks').value || 0);
                document.getElementById('f_total_marks').value = tot;
                const g = autoGrade(tot);
                document.getElementById('f_grade').value = g.grade;
                document.getElementById('f_result').value = g.result;
            };
            ['f_internal_marks', 'f_external_marks', 'f_practical_marks'].forEach((id) => {
                document.getElementById(id)?.addEventListener('input', syncMath);
            });
            document.getElementById('marks-modal-save').onclick = async () => {
                const form = document.getElementById('marks-modal-form');
                if (!form.reportValidity()) return;
                const payload = collectFormData(form, ['internal_marks', 'external_marks', 'practical_marks', 'total_marks']);
                const r = isEdit
                    ? await Api.put(`/marks/${encodeURIComponent(m.mark_id)}`, payload)
                    : await Api.post('/marks/create', payload);
                if (r.ok) { Modal.close(); Toast.success(isEdit ? 'Marks updated' : 'Marks created'); AdminPages.marks(el); }
            };
        };

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Marks Management</h1><p>View, record, and correct student examination marks</p></div>
                <button class="btn btn-primary" id="add-marks-btn"><i class="fas fa-plus"></i> Add Marks</button>
            </div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Student</th><th>Subject</th><th>Internal</th><th>External</th><th>Practical</th><th>Total</th><th>Grade</th><th>Result</th><th>Actions</th></tr></thead>
                        <tbody>
                            ${marks.length ? marks.map((m) => `
                                <tr>
                                    <td class="mono">${esc(m.mark_id)}</td>
                                    <td class="mono">${esc(m.student_id)}</td>
                                    <td class="mono">${esc(m.subject_id)}</td>
                                    <td>${m.internal_marks}</td>
                                    <td>${m.external_marks}</td>
                                    <td>${m.practical_marks || 0}</td>
                                    <td><strong>${m.total_marks}</strong></td>
                                    <td><strong>${esc(m.grade)}</strong></td>
                                    <td>${statusBadge(m.result)}</td>
                                    <td><div class="row-actions">
                                        <button class="btn btn-xs btn-secondary" data-edit="${esc(m.mark_id)}"><i class="fas fa-pen"></i></button>
                                        <button class="btn btn-xs btn-danger-soft" data-del="${esc(m.mark_id)}"><i class="fas fa-trash"></i></button>
                                    </div></td>
                                </tr>
                            `).join('') : `<tr><td colspan="10">${emptyState('No marks recorded', 'Record marks for students.', 'fa-award')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        document.getElementById('add-marks-btn').onclick = () => openModal(null);
        el.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openModal(marks.find((x) => x.mark_id === b.dataset.edit)));
        el.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
            const ok = await confirmDialog({ title: `Delete marks ${b.dataset.del}?`, message: 'This removes the mark entry permanently.', confirmText: 'Delete' });
            if (!ok) return;
            const r = await Api.delete(`/marks/${encodeURIComponent(b.dataset.del)}`);
            if (r.ok) { Toast.success('Marks deleted'); AdminPages.marks(el); }
        });
    },

    // ─── ATTENDANCE ─────────────────────────────────────────────────────────────
    async attendance(el) {
        el.innerHTML = tableSkeleton();
        const [atRes, stRes, sbRes, trRes] = await Promise.all([
            Api.get('/attendance/'),
            Api.get('/students/', { silent: true }),
            Api.get('/subjects/', { silent: true }),
            Api.get('/teachers/', { silent: true }),
        ]);
        const list = Array.isArray(atRes.data) ? atRes.data : [];
        const students = Array.isArray(stRes.data) ? stRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const teachers = Array.isArray(trRes.data) ? trRes.data : [];

        const openModal = (a = null) => {
            const isEdit = Boolean(a);
            Modal.open(
                isEdit ? `Edit Attendance ${a.attendance_id}` : 'Record Attendance',
                `<form id="att-modal-form">
                    ${!isEdit ? `
                        <div class="form-grid-2">
                            ${formField('attendance_id', 'Attendance ID', 'text', '', { required: true, maxlength: 5, placeholder: 'AT030' })}
                            ${formField('student_id', 'Student', 'select', '', { required: true, choices: students.map((s) => ({ value: s.student_id, label: `${s.student_id} — ${s.first_name} ${s.last_name}` })) })}
                        </div>
                        <div class="form-grid-2">
                            ${formField('subject_id', 'Subject', 'select', '', { required: true, choices: subjects.map((s) => ({ value: s.subject_id, label: `${s.subject_id} — ${s.subject_name}` })) })}
                            ${formField('teacher_id', 'Teacher', 'select', '', { required: true, choices: teachers.map((t) => ({ value: t.teacher_id, label: `${t.teacher_id} — ${t.first_name} ${t.last_name}` })) })}
                        </div>
                    ` : ''}
                    <div class="form-grid-3">
                        ${formField('attendance_date', 'Date', 'date', a?.attendance_date || new Date().toISOString().slice(0, 10), { required: true })}
                        ${formField('lecture_number', 'Lecture (1–8)', 'number', a?.lecture_number ?? 1, { required: true, min: 1, max: 8 })}
                        ${formField('status', 'Status', 'select', a?.status || 'Present', { required: true, choices: ['Present', 'Absent', 'Late', 'Leave'], blank: false })}
                    </div>
                    ${formField('remarks', 'Remarks', 'text', a?.remarks)}
                </form>`,
                `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                 <button class="btn btn-primary" id="att-modal-save">Save</button>`
            );
            document.getElementById('att-modal-save').onclick = async () => {
                const form = document.getElementById('att-modal-form');
                if (!form.reportValidity()) return;
                const payload = collectFormData(form, ['lecture_number']);
                const r = isEdit
                    ? await Api.put(`/attendance/${encodeURIComponent(a.attendance_id)}`, payload)
                    : await Api.post('/attendance/create', payload);
                if (r.ok) { Modal.close(); Toast.success(isEdit ? 'Attendance updated' : 'Attendance recorded'); AdminPages.attendance(el); }
            };
        };

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Attendance Management</h1><p>Audit and update session attendance logs</p></div>
                <button class="btn btn-primary" id="add-att-btn"><i class="fas fa-plus"></i> Add Attendance</button>
            </div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Date</th><th>Student</th><th>Subject</th><th>Teacher</th><th>Lec</th><th>Status</th><th>Actions</th></tr></thead>
                        <tbody>
                            ${list.length ? list.map((a) => `
                                <tr>
                                    <td class="mono">${esc(a.attendance_id)}</td>
                                    <td>${fmtDate(a.attendance_date)}</td>
                                    <td class="mono">${esc(a.student_id)}</td>
                                    <td class="mono">${esc(a.subject_id)}</td>
                                    <td class="mono">${esc(a.teacher_id)}</td>
                                    <td>Lec ${a.lecture_number}</td>
                                    <td>${statusBadge(a.status)}</td>
                                    <td><div class="row-actions">
                                        <button class="btn btn-xs btn-secondary" data-edit="${esc(a.attendance_id)}"><i class="fas fa-pen"></i></button>
                                        <button class="btn btn-xs btn-danger-soft" data-del="${esc(a.attendance_id)}"><i class="fas fa-trash"></i></button>
                                    </div></td>
                                </tr>
                            `).join('') : `<tr><td colspan="8">${emptyState('No attendance logs', 'Record class attendance.', 'fa-calendar-check')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        document.getElementById('add-att-btn').onclick = () => openModal(null);
        el.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openModal(list.find((x) => x.attendance_id === b.dataset.edit)));
        el.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
            const ok = await confirmDialog({ title: `Delete attendance ${b.dataset.del}?`, message: 'This permanently deletes the attendance record.', confirmText: 'Delete' });
            if (!ok) return;
            const r = await Api.delete(`/attendance/${encodeURIComponent(b.dataset.del)}`);
            if (r.ok) { Toast.success('Attendance deleted'); AdminPages.attendance(el); }
        });
    },

    // ─── FEES LEDGER ────────────────────────────────────────────────────────────
    async fees(el) {
        el.innerHTML = tableSkeleton();
        const [feRes, stRes] = await Promise.all([Api.get('/fees/'), Api.get('/students/', { silent: true })]);
        const fees = Array.isArray(feRes.data) ? feRes.data : [];
        const students = Array.isArray(stRes.data) ? stRes.data : [];

        const openModal = (f = null) => {
            const isEdit = Boolean(f);
            const isCompleted = isEdit && (f.payment_status === 'Paid' || (f.transaction_id && f.paid_amount > 0));
            Modal.open(
                isEdit ? `Edit Fee ${f.fee_id}` : 'Create Fee Demand',
                `<form id="fee-modal-form">
                    ${isCompleted ? `<div class="inline-alert" style="background:var(--warning-soft);color:var(--warning);border-color:rgba(217,119,6,0.3);">Completed payment records are locked by RBAC financial integrity rules; only remarks/year/semester can be updated.</div>` : ''}
                    <div class="form-grid-3">
                        ${isEdit ? formField('fid_ro', 'Fee ID', 'text', f.fee_id, { disabled: true }) : formField('fee_id', 'Fee ID', 'text', '', { required: true, maxlength: 5, placeholder: 'F020' })}
                        ${isEdit ? formField('sid_ro', 'Student ID', 'text', f.student_id, { disabled: true }) : formField('student_id', 'Student', 'select', '', { required: true, choices: students.map((s) => ({ value: s.student_id, label: `${s.student_id} — ${s.first_name} ${s.last_name}` })) })}
                        ${formField('academic_year', 'Academic Year', 'text', f?.academic_year || '2026-2027', { required: true })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('semester', 'Semester', 'number', f?.semester ?? 1, { required: true, min: 1, max: 8 })}
                        ${formField('tuition_fee', 'Tuition (₹)', 'number', f?.tuition_fee ?? 50000, { required: true, min: 0, disabled: isCompleted })}
                        ${formField('library_fee', 'Library (₹)', 'number', f?.library_fee ?? 2000, { min: 0, disabled: isCompleted })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('exam_fee', 'Exam (₹)', 'number', f?.exam_fee ?? 3000, { min: 0, disabled: isCompleted })}
                        ${formField('hostel_fee', 'Hostel (₹)', 'number', f?.hostel_fee ?? 0, { min: 0, disabled: isCompleted })}
                        ${formField('transport_fee', 'Transport (₹)', 'number', f?.transport_fee ?? 0, { min: 0, disabled: isCompleted })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('other_fee', 'Other (₹)', 'number', f?.other_fee ?? 0, { min: 0, disabled: isCompleted })}
                        ${formField('total_fee', 'Total Fee (Auto)', 'number', f?.total_fee ?? 55000, { required: true, min: 0, disabled: isCompleted })}
                        ${formField('paid_amount', 'Paid Amount (₹)', 'number', f?.paid_amount ?? 0, { required: true, min: 0, disabled: isCompleted })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('pending_amount', 'Pending (Auto)', 'number', f?.pending_amount ?? 55000, { required: true, min: 0, disabled: isCompleted })}
                        ${formField('payment_status', 'Status', 'select', f?.payment_status || 'Pending', { required: true, choices: ['Paid', 'Partial', 'Pending'], blank: false, disabled: isCompleted })}
                        ${formField('payment_method', 'Method', 'select', f?.payment_method || 'UPI', { required: true, choices: ['Cash', 'UPI', 'Card', 'Net Banking'], blank: false, disabled: isCompleted })}
                    </div>
                    <div class="form-grid-2">
                        ${formField('transaction_id', 'Transaction ID', 'text', f?.transaction_id, { disabled: isCompleted })}
                        ${formField('remarks', 'Remarks', 'text', f?.remarks)}
                    </div>
                </form>`,
                `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                 <button class="btn btn-primary" id="fee-modal-save">Save</button>`
            );

            const feeInputs = ['f_tuition_fee', 'f_library_fee', 'f_exam_fee', 'f_hostel_fee', 'f_transport_fee', 'f_other_fee', 'f_paid_amount'];
            const syncFee = () => {
                if (isCompleted) return;
                const total = ['f_tuition_fee', 'f_library_fee', 'f_exam_fee', 'f_hostel_fee', 'f_transport_fee', 'f_other_fee']
                    .reduce((s, id) => s + Number(document.getElementById(id)?.value || 0), 0);
                const paid = Number(document.getElementById('f_paid_amount')?.value || 0);
                const pending = Math.max(0, total - paid);
                document.getElementById('f_total_fee').value = total;
                document.getElementById('f_pending_amount').value = pending;
                document.getElementById('f_payment_status').value = pending === 0 ? 'Paid' : (paid === 0 ? 'Pending' : 'Partial');
            };
            feeInputs.forEach((id) => document.getElementById(id)?.addEventListener('input', syncFee));

            document.getElementById('fee-modal-save').onclick = async () => {
                const form = document.getElementById('fee-modal-form');
                if (!form.reportValidity()) return;
                const payload = collectFormData(form, ['semester', 'tuition_fee', 'library_fee', 'exam_fee', 'hostel_fee', 'transport_fee', 'other_fee', 'total_fee', 'paid_amount', 'pending_amount']);
                const r = isEdit
                    ? await Api.put(`/fees/${encodeURIComponent(f.fee_id)}`, payload)
                    : await Api.post('/fees/create', payload);
                if (r.ok) { Modal.close(); Toast.success(isEdit ? 'Fee record updated' : 'Fee demand created'); AdminPages.fees(el); }
            };
        };

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Fees Ledger</h1><p>Manage fee demands; completed transactions are protected from tampering</p></div>
                <button class="btn btn-primary" id="add-fee-btn"><i class="fas fa-plus"></i> Create Fee Demand</button>
            </div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Fee ID</th><th>Student</th><th>Year / Sem</th><th>Total</th><th>Paid</th><th>Pending</th><th>Status</th><th>Method</th><th>Actions</th></tr></thead>
                        <tbody>
                            ${fees.length ? fees.map((f) => `
                                <tr>
                                    <td class="mono">${esc(f.fee_id)}</td>
                                    <td class="mono">${esc(f.student_id)}</td>
                                    <td>${esc(f.academic_year)} · S${f.semester}</td>
                                    <td>${fmtCurrency(f.total_fee)}</td>
                                    <td>${fmtCurrency(f.paid_amount)}</td>
                                    <td><strong>${fmtCurrency(f.pending_amount)}</strong></td>
                                    <td>${statusBadge(f.payment_status)}</td>
                                    <td>${esc(f.payment_method)}</td>
                                    <td><div class="row-actions">
                                        <button class="btn btn-xs btn-secondary" data-edit="${esc(f.fee_id)}"><i class="fas fa-pen"></i></button>
                                        ${f.paid_amount === 0 && f.payment_status === 'Pending' && !f.transaction_id
                                            ? `<button class="btn btn-xs btn-danger-soft" data-del="${esc(f.fee_id)}"><i class="fas fa-trash"></i></button>`
                                            : `<span class="badge badge-neutral" title="Completed/partial payment protected"><i class="fas fa-lock"></i></span>`
                                        }
                                    </div></td>
                                </tr>
                            `).join('') : `<tr><td colspan="9">${emptyState('No fee records', 'Create a semester fee demand.', 'fa-indian-rupee-sign')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        document.getElementById('add-fee-btn').onclick = () => openModal(null);
        el.querySelectorAll('[data-edit]').forEach((b) => b.onclick = () => openModal(fees.find((x) => x.fee_id === b.dataset.edit)));
        el.querySelectorAll('[data-del]').forEach((b) => b.onclick = async () => {
            const ok = await confirmDialog({ title: `Delete unpaid fee ${b.dataset.del}?`, message: 'This removes the pending fee demand.', confirmText: 'Delete' });
            if (!ok) return;
            const r = await Api.delete(`/fees/${encodeURIComponent(b.dataset.del)}`);
            if (r.ok) { Toast.success('Fee deleted'); AdminPages.fees(el); }
        });
    },

    // ─── TIMETABLE WEEKLY GRID ──────────────────────────────────────────────────
    async timetable(el) {
        el.innerHTML = tableSkeleton();
        const [ttRes, dpRes, sbRes, trRes] = await Promise.all([
            Api.get('/timetable/'),
            Api.get('/departments/', { silent: true }),
            Api.get('/subjects/', { silent: true }),
            Api.get('/teachers/', { silent: true }),
        ]);
        const entries = Array.isArray(ttRes.data) ? ttRes.data : [];
        const depts = Array.isArray(dpRes.data) ? dpRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const teachers = Array.isArray(trRes.data) ? trRes.data : [];
        const subjectMap = Object.fromEntries(subjects.map((s) => [s.subject_id, s]));
        const teacherMap = Object.fromEntries(teachers.map((t) => [t.teacher_id, t]));

        const openModal = (t = null) => {
            const isEdit = Boolean(t);
            Modal.open(
                isEdit ? `Edit Slot ${t.timetable_id}` : 'Schedule Lecture',
                `<form id="tt-modal-form">
                    <div class="form-grid-3">
                        ${isEdit ? formField('ttid_ro', 'Timetable ID', 'text', t.timetable_id, { disabled: true }) : formField('timetable_id', 'Timetable ID', 'text', '', { required: true, maxlength: 5, placeholder: 'TT020' })}
                        ${formField('department_id', 'Department', 'select', t?.department_id, { required: true, choices: depts.map((d) => ({ value: d.department_id, label: d.department_code })) })}
                        ${formField('semester', 'Semester', 'number', t?.semester ?? 1, { required: true, min: 1, max: 8 })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('section', 'Section', 'select', t?.section || 'A', { required: true, choices: ['A', 'B', 'C'], blank: false })}
                        ${formField('subject_id', 'Subject', 'select', t?.subject_id, { required: true, choices: subjects.map((s) => ({ value: s.subject_id, label: `${s.subject_id} — ${s.subject_name}` })) })}
                        ${formField('teacher_id', 'Teacher', 'select', t?.teacher_id, { required: true, choices: teachers.map((x) => ({ value: x.teacher_id, label: `${x.teacher_id} — ${x.first_name} ${x.last_name}` })) })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('day', 'Day', 'select', t?.day || 'Monday', { required: true, choices: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], blank: false })}
                        ${formField('lecture_number', 'Lecture (1–8)', 'number', t?.lecture_number ?? 1, { required: true, min: 1, max: 8 })}
                        ${formField('classroom', 'Classroom', 'text', t?.classroom, { required: true, placeholder: 'CR301' })}
                    </div>
                    <div class="form-grid-3">
                        ${formField('start_time', 'Start Time', 'time', t?.start_time ? String(t.start_time).slice(0, 5) : '09:00', { required: true })}
                        ${formField('end_time', 'End Time', 'time', t?.end_time ? String(t.end_time).slice(0, 5) : '10:00', { required: true })}
                        ${formField('academic_year', 'Academic Year', 'text', t?.academic_year || '2026-2027', { required: true })}
                    </div>
                </form>`,
                `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                 <button class="btn btn-primary" id="tt-modal-save">Save Slot</button>`
            );
            document.getElementById('tt-modal-save').onclick = async () => {
                const form = document.getElementById('tt-modal-form');
                if (!form.reportValidity()) return;
                const payload = collectFormData(form, ['semester', 'lecture_number']);
                if (payload.start_time && payload.start_time.length === 5) payload.start_time += ':00';
                if (payload.end_time && payload.end_time.length === 5) payload.end_time += ':00';
                const r = isEdit
                    ? await Api.put(`/timetable/${encodeURIComponent(t.timetable_id)}`, payload)
                    : await Api.post('/timetable/create', payload);
                if (r.ok) { Modal.close(); Toast.success(isEdit ? 'Timetable updated' : 'Slot created'); AdminPages.timetable(el); }
            };
        };

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Weekly Timetable</h1><p>Interactive weekly lecture schedule across departments</p></div>
                <button class="btn btn-primary" id="add-tt-btn"><i class="fas fa-plus"></i> Schedule Lecture</button>
            </div>
            <div class="card">
                <div class="toolbar">
                    <div class="toolbar-filters">
                        <select id="tt-dept-filter">
                            <option value="">All Departments</option>
                            ${depts.map((d) => `<option value="${esc(d.department_id)}">${esc(d.department_code)}</option>`).join('')}
                        </select>
                        <select id="tt-sem-filter">
                            <option value="">All Semesters</option>
                            ${[1, 2, 3, 4, 5, 6, 7, 8].map((n) => `<option value="${n}">Semester ${n}</option>`).join('')}
                        </select>
                    </div>
                </div>
                <div class="card-body" id="tt-grid-host"></div>
            </div>
        `;

        const renderGrid = () => {
            const dept = document.getElementById('tt-dept-filter').value;
            const sem = document.getElementById('tt-sem-filter').value;
            const filtered = entries.filter((e) => (!dept || e.department_id === dept) && (!sem || String(e.semester) === sem));
            const host = document.getElementById('tt-grid-host');
            host.innerHTML = renderWeeklyTimetableGrid(filtered, { subjectMap, teacherMap, showActions: true });
            host.querySelectorAll('[data-tt-edit]').forEach((b) => b.onclick = () => openModal(entries.find((x) => x.timetable_id === b.dataset.ttEdit)));
            host.querySelectorAll('[data-tt-del]').forEach((b) => b.onclick = async () => {
                const ok = await confirmDialog({ title: `Delete timetable slot ${b.dataset.ttDel}?`, message: 'Remove this scheduled lecture?', confirmText: 'Delete' });
                if (!ok) return;
                const r = await Api.delete(`/timetable/${encodeURIComponent(b.dataset.ttDel)}`);
                if (r.ok) { Toast.success('Slot deleted'); AdminPages.timetable(el); }
            });
        };

        document.getElementById('add-tt-btn').onclick = () => openModal(null);
        document.getElementById('tt-dept-filter').onchange = renderGrid;
        document.getElementById('tt-sem-filter').onchange = renderGrid;
        renderGrid();
    },

    // ─── PROFILE & SECURITY SETTINGS ────────────────────────────────────────────
    async profile(el) {
        el.innerHTML = tableSkeleton(3);
        const ownId = Auth.getUserId();
        const [meRes, adminsRes] = await Promise.all([
            Api.get(`/admin/${encodeURIComponent(ownId)}`),
            Auth.isSuperAdmin() ? Api.get('/admin/', { silent: true }) : Promise.resolve({ ok: false }),
        ]);
        const me = meRes.data || Auth.getUser() || {};
        const admins = Array.isArray(adminsRes.data) ? adminsRes.data : [];

        el.innerHTML = `
            <div class="page-header"><div><h1>Admin Profile</h1><p>Your administrative identity and RBAC privileges</p></div></div>
            <div class="card">
                <div class="card-body">
                    ${renderSessionBanner()}
                    ${renderDetailPairs([
                        ['Admin ID', `<span class="mono">${esc(me.admin_id || ownId)}</span>`],
                        ['Email', esc(me.email)],
                        ['Phone', esc(me.phone_number)],
                        ['Admin Role', `<strong>${esc(me.role)}</strong>`],
                        ['Joined', fmtDate(me.date_of_joining)],
                        ['Status', statusBadge(me.is_active !== false ? 'Active' : 'Inactive')],
                    ])}
                </div>
            </div>
            ${Auth.isSuperAdmin() ? `
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-user-shield"></i> Admin Accounts (Super Admin View)</h3>
                        <button class="btn btn-sm btn-primary" id="add-admin-btn"><i class="fas fa-plus"></i> Create Admin</button>
                    </div>
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Status</th><th>Action</th></tr></thead>
                            <tbody>
                                ${admins.map((a) => `
                                    <tr>
                                        <td class="mono">${esc(a.admin_id)}</td>
                                        <td><strong>${esc(a.first_name)} ${esc(a.last_name)}</strong></td>
                                        <td>${esc(a.email)}</td>
                                        <td><span class="badge badge-indigo">${esc(a.role)}</span></td>
                                        <td>${statusBadge(a.is_active ? 'Active' : 'Inactive')}</td>
                                        <td>${a.admin_id !== ownId && a.is_active ? `<button class="btn btn-xs btn-danger-soft" data-deact-admin="${esc(a.admin_id)}">Deactivate</button>` : '<span class="muted">—</span>'}</td>
                                    </tr>
                                `).join('')}
                            </tbody>
                        </table>
                    </div>
                </div>
            ` : ''}
        `;

        if (Auth.isSuperAdmin()) {
            document.getElementById('add-admin-btn')?.addEventListener('click', () => {
                Modal.open(
                    'Create Admin Account',
                    `<form id="create-admin-form">
                        <div class="form-grid-2">
                            ${formField('admin_id', 'Admin ID', 'text', '', { required: true, maxlength: 5, placeholder: 'A005' })}
                            ${formField('role', 'Admin Role', 'select', 'Admin', { required: true, choices: ['Super Admin', 'Admin', 'Academic Admin', 'Accounts Admin'], blank: false })}
                        </div>
                        <div class="form-grid-2">
                            ${formField('first_name', 'First Name', 'text', '', { required: true })}
                            ${formField('last_name', 'Last Name', 'text', '', { required: true })}
                        </div>
                        <div class="form-grid-2">
                            ${formField('email', 'Email', 'email', '', { required: true })}
                            ${formField('phone_number', 'Phone (10 digits)', 'text', '', { required: true, maxlength: 10 })}
                        </div>
                        <div class="form-grid-2">
                            ${formField('password', 'Password (min 8 chars)', 'password', '', { required: true })}
                            ${formField('date_of_joining', 'Date of Joining', 'date', new Date().toISOString().slice(0, 10), { required: true })}
                        </div>
                    </form>`,
                    `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                     <button class="btn btn-primary" id="save-admin-btn">Create Admin</button>`
                );
                document.getElementById('save-admin-btn').onclick = async () => {
                    const form = document.getElementById('create-admin-form');
                    if (!form.reportValidity()) return;
                    const r = await Api.post('/admin/create', collectFormData(form));
                    if (r.ok) { Modal.close(); Toast.success('Admin created'); AdminPages.profile(el); }
                };
            });
            el.querySelectorAll('[data-deact-admin]').forEach((b) => b.onclick = async () => {
                const ok = await confirmDialog({ title: `Deactivate admin ${b.dataset.deactAdmin}?`, message: 'This revokes their tokens immediately.', confirmText: 'Deactivate' });
                if (!ok) return;
                const r = await Api.delete(`/admin/${encodeURIComponent(b.dataset.deactAdmin)}`);
                if (r.ok) { Toast.success('Admin deactivated'); AdminPages.profile(el); }
            });
        }
    },

    async settings(el, ctx) {
        el.innerHTML = `
            <div class="page-header"><div><h1>Security &amp; Account Settings</h1><p>Manage your password, reset user accounts, and set theme preferences</p></div></div>
            <div class="grid-2">
                ${renderPasswordChangeCard()}
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-user-lock"></i> Initiate Account Password Reset</h3></div>
                    <div class="card-body">
                        <form id="admin-reset-form">
                            ${formField('target_role', 'Target Role', 'select', 'student', { required: true, choices: Auth.isSuperAdmin() ? ['student', 'teacher', 'admin'] : ['student', 'teacher'], blank: false })}
                            ${formField('target_id', 'Target User ID', 'text', '', { required: true, placeholder: 'S001 or T001' })}
                            ${formField('new_password', 'New Temporary Password (min 8 chars)', 'password', '', { required: true })}
                            <button type="submit" class="btn btn-warning" id="reset-pw-btn"><i class="fas fa-rotate"></i> Reset Password &amp; Revoke Tokens</button>
                        </form>
                    </div>
                </div>
            </div>
            ${renderThemePreferenceCard()}
        `;
        bindPasswordChangeForm(ctx.onLogout);
        bindThemePreferenceCard(ctx.applyTheme);
        document.getElementById('admin-reset-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const payload = collectFormData(e.target);
            const ok = await confirmDialog({
                title: `Reset password for ${payload.target_role} ${payload.target_id}?`,
                message: 'All existing JWT sessions for that account will be invalidated immediately.',
                confirmText: 'Reset Password',
                tone: 'primary',
            });
            if (!ok) return;
            const r = await Api.post('/auth/admin/reset-password', payload);
            if (r.ok) { Toast.success(r.data?.message || 'Password reset successfully'); e.target.reset(); }
        });
    },
};
