import { Api } from '../api.js';
import { Auth } from '../auth.js';
import {
    animateCounters,
    bindChartTooltips,
    dashboardSkeleton,
    emptyState,
    esc,
    fmtCurrency,
    fmtDate,
    renderBarChart,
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

export const StudentPages = {
    async dashboard(el, ctx) {
        el.innerHTML = dashboardSkeleton();
        const ownId = Auth.getUserId();
        const [stRes, mkRes, atRes, feRes, ttRes, sbRes, trRes] = await Promise.all([
            Api.get(`/students/${encodeURIComponent(ownId)}`),
            Api.get('/marks/', { silent: true }),
            Api.get('/attendance/', { silent: true }),
            Api.get('/fees/', { silent: true }),
            Api.get('/timetable/', { silent: true }),
            Api.get('/subjects/', { silent: true }),
            Api.get('/teachers/', { silent: true }),
        ]);

        const profile = stRes.data || {};
        const marks = Array.isArray(mkRes.data) ? mkRes.data : [];
        const attendance = Array.isArray(atRes.data) ? atRes.data : [];
        const fees = Array.isArray(feRes.data) ? feRes.data : [];
        const timetable = Array.isArray(ttRes.data) ? ttRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const teachers = Array.isArray(trRes.data) ? trRes.data : [];

        const subjectMap = Object.fromEntries(subjects.map((s) => [s.subject_id, s]));
        const teacherMap = Object.fromEntries(teachers.map((t) => [t.teacher_id, t]));

        const presentCount = attendance.filter((a) => a.status === 'Present').length;
        const attPct = attendance.length ? Number(((presentCount / attendance.length) * 100).toFixed(1)) : 0;
        const pendingFee = fees.reduce((s, f) => s + Number(f.pending_amount || 0), 0);
        const totalFee = fees.reduce((s, f) => s + Number(f.total_fee || 0), 0);
        const paidFee = fees.reduce((s, f) => s + Number(f.paid_amount || 0), 0);
        const feePct = totalFee ? Math.round((paidFee / totalFee) * 100) : 100;

        const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];
        const todaySlots = timetable.filter((t) => t.day === todayName).sort((a, b) => a.lecture_number - b.lecture_number);

        const attBySubject = subjects.map((s) => {
            const logs = attendance.filter((a) => a.subject_id === s.subject_id);
            const pres = logs.filter((a) => a.status === 'Present').length;
            return {
                label: s.subject_code,
                fullLabel: s.subject_name,
                value: logs.length ? Math.round((pres / logs.length) * 100) : 0,
                color: logs.length && (pres / logs.length) * 100 < 75 ? '#dc2626' : '#059669',
            };
        });

        const marksBars = marks.map((m) => ({
            label: subjectMap[m.subject_id]?.subject_code || m.subject_id,
            fullLabel: subjectMap[m.subject_id]?.subject_name || m.subject_id,
            value: m.total_marks,
            color: m.result === 'Fail' ? '#dc2626' : '#4f46e5',
        }));

        el.innerHTML = `
            <div class="page-header">
                <div>
                    <h1>Welcome back, ${esc(profile.first_name || 'Student')}</h1>
                    <p><span class="mono">${esc(profile.student_id || ownId)}</span> · Dept ${esc(profile.department_id)} · Semester ${profile.semester || ''}</p>
                </div>
                <div class="page-actions">
                    <button class="btn btn-secondary" data-go="/student/timetable"><i class="fas fa-calendar-days"></i> Weekly Schedule</button>
                    <button class="btn btn-primary" data-go="/student/marks"><i class="fas fa-award"></i> My Marks</button>
                </div>
            </div>

            ${attendance.length && attPct < 75 ? `
                <div class="inline-alert" style="background:var(--warning-soft);color:var(--warning);border-color:rgba(217,119,6,0.3);margin-bottom:18px;">
                    <i class="fas fa-triangle-exclamation"></i> Your overall attendance (${attPct}%) is below the 75% threshold.
                </div>
            ` : ''}

            <div class="kpi-grid stagger-grid">
                <div class="kpi-card clickable" data-go="/student/profile">
                    <div><div class="kpi-label">Current CGPA</div><div class="kpi-value" data-count="${profile.cgpa ?? 0}">0</div><div class="kpi-sub">Year ${profile.year || '—'} · Sem ${profile.semester || '—'}</div></div>
                    <div class="kpi-icon tone-indigo"><i class="fas fa-graduation-cap"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/student/attendance">
                    <div><div class="kpi-label">Attendance Rate</div><div class="kpi-value" data-count="${attPct}" data-suffix="%">0%</div><div class="kpi-sub">${presentCount} present of ${attendance.length} sessions</div></div>
                    <div class="kpi-icon ${attPct < 75 && attendance.length ? 'tone-red' : 'tone-green'}"><i class="fas fa-calendar-check"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/student/marks">
                    <div><div class="kpi-label">Subjects Graded</div><div class="kpi-value" data-count="${marks.length}">0</div><div class="kpi-sub">${subjects.length} enrolled subjects</div></div>
                    <div class="kpi-icon tone-blue"><i class="fas fa-award"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/student/fees">
                    <div><div class="kpi-label">Pending Fees</div><div class="kpi-value" data-count="${pendingFee}" data-prefix="₹">₹0</div>
                        <div class="progress-track" style="margin-top:8px;"><div class="progress-fill" style="width:${feePct}%;background:${pendingFee === 0 ? 'var(--success)' : 'var(--warning)'}"></div></div>
                    </div>
                    <div class="kpi-icon tone-amber"><i class="fas fa-indian-rupee-sign"></i></div>
                </div>
            </div>

            <div class="grid-2">
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-chart-bar"></i> Subject-Wise Attendance (%)</h3></div>
                    <div class="card-body chart-wrap">${renderBarChart(attBySubject, { maxVal: 100, unit: '%' })}</div>
                </div>
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-award"></i> Marks Across Enrolled Subjects</h3></div>
                    <div class="card-body chart-wrap">${renderBarChart(marksBars)}</div>
                </div>
            </div>

            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-calendar-day"></i> Today's Lectures (${todayName})</h3>
                    <button class="btn btn-xs btn-ghost" data-go="/student/timetable">Full Week <i class="fas fa-arrow-right"></i></button>
                </div>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Lec</th><th>Subject</th><th>Faculty</th><th>Room</th><th>Time</th></tr></thead>
                        <tbody>
                            ${todaySlots.length ? todaySlots.map((t) => {
                                const tr = teacherMap[t.teacher_id];
                                return `<tr>
                                    <td>Lec ${t.lecture_number}</td>
                                    <td><strong>${esc(subjectMap[t.subject_id]?.subject_name || t.subject_id)}</strong></td>
                                    <td>${tr ? esc(`${tr.first_name} ${tr.last_name}`) : esc(t.teacher_id)}</td>
                                    <td class="mono">${esc(t.classroom)}</td>
                                    <td class="mono">${esc(String(t.start_time).slice(0, 5))}–${esc(String(t.end_time).slice(0, 5))}</td>
                                </tr>`;
                            }).join('') : '<tr><td colspan="5" class="muted" style="text-align:center;">No lectures scheduled today</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        animateCounters(el);
        bindChartTooltips(el);
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));
    },

    async profile(el) {
        el.innerHTML = tableSkeleton(3);
        const res = await Api.get(`/students/${encodeURIComponent(Auth.getUserId())}`);
        if (!res.ok) { el.innerHTML = emptyState('Unable to load profile', res.error || '', 'fa-user-slash'); return; }
        const s = res.data;
        el.innerHTML = `
            <div class="page-header"><div><h1>My Student Profile</h1><p>Read-only academic &amp; personal record</p></div></div>
            <div class="card">
                <div class="card-body">
                    ${renderSessionBanner()}
                    ${renderDetailPairs([
                        ['Student ID', `<span class="mono">${esc(s.student_id)}</span>`],
                        ['Full Name', esc(s.full_name || `${s.first_name} ${s.last_name}`)],
                        ['Email', esc(s.email)],
                        ['Phone', esc(s.phone_number)],
                        ['Department', esc(s.department_id)],
                        ['Year / Semester', `Year ${s.year} · Semester ${s.semester}`],
                        ['CGPA', `<strong>${s.cgpa}</strong>`],
                        ['Admission Year', s.admission_year],
                        ['Date of Birth', fmtDate(s.date_of_birth)],
                        ['Gender', esc(s.gender)],
                        ['City', esc(s.city)],
                        ['Address', esc(s.address)],
                    ])}
                </div>
            </div>
        `;
    },

    async department(el) {
        el.innerHTML = tableSkeleton();
        const res = await Api.get('/departments/');
        const depts = Array.isArray(res.data) ? res.data : [];
        el.innerHTML = `
            <div class="page-header"><div><h1>My Department</h1><p>Department office &amp; head of department</p></div></div>
            ${depts.length ? depts.map((d) => `
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-building"></i> ${esc(d.department_name)} (${esc(d.department_code)})</h3>${statusBadge(d.is_active ? 'Active' : 'Inactive')}</div>
                    <div class="card-body">
                        ${renderDetailPairs([
                            ['Department ID', `<span class="mono">${esc(d.department_id)}</span>`],
                            ['HOD', `${esc(d.hod_name)} (${esc(d.hod_id)})`],
                            ['Location', `${esc(d.building)}, Floor ${d.floor}, Room ${esc(d.office_room)}`],
                            ['Office Email', esc(d.office_email)],
                            ['Office Phone', esc(d.office_phone)],
                            ['Established', d.established_year],
                        ])}
                        <p class="muted" style="margin-top:14px;">${esc(d.description)}</p>
                    </div>
                </div>
            `).join('') : `<div class="card">${emptyState('No department found', '', 'fa-building')}</div>`}
        `;
    },

    async subjects(el) {
        el.innerHTML = tableSkeleton();
        const res = await Api.get('/subjects/');
        const rows = Array.isArray(res.data) ? res.data : [];
        el.innerHTML = `
            <div class="page-header"><div><h1>Enrolled Subjects</h1><p>Subjects for your current department and semester</p></div></div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Code</th><th>Subject Name</th><th>Credits</th><th>Type</th><th>Faculty ID</th></tr></thead>
                        <tbody>
                            ${rows.length ? rows.map((s) => `
                                <tr>
                                    <td class="mono"><strong>${esc(s.subject_code)}</strong></td>
                                    <td>${esc(s.subject_name)}<div class="muted" style="font-size:12px;">${esc(s.description)}</div></td>
                                    <td>${s.credits}</td>
                                    <td>${statusBadge(s.subject_type)}</td>
                                    <td class="mono">${esc(s.teacher_id)}</td>
                                </tr>
                            `).join('') : `<tr><td colspan="5">${emptyState('No subjects enrolled', '', 'fa-book-open')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    async teachers(el) {
        el.innerHTML = tableSkeleton();
        const res = await Api.get('/teachers/');
        const rows = Array.isArray(res.data) ? res.data : [];
        el.innerHTML = `
            <div class="page-header"><div><h1>Assigned Faculty</h1><p>Teachers instructing your enrolled semester subjects</p></div></div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Faculty Name</th><th>Email</th><th>Designation</th><th>Qualification</th><th>Department</th></tr></thead>
                        <tbody>
                            ${rows.length ? rows.map((t) => `
                                <tr>
                                    <td class="mono">${esc(t.teacher_id)}</td>
                                    <td><strong>${esc(t.full_name || `${t.first_name} ${t.last_name}`)}</strong></td>
                                    <td>${esc(t.email)}</td>
                                    <td>${esc(t.designation)}</td>
                                    <td>${esc(t.qualification)}</td>
                                    <td>${esc(t.department_id)}</td>
                                </tr>
                            `).join('') : `<tr><td colspan="6">${emptyState('No assigned faculty found', '', 'fa-chalkboard-teacher')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    async marks(el) {
        el.innerHTML = tableSkeleton();
        const [mkRes, sbRes] = await Promise.all([Api.get('/marks/'), Api.get('/subjects/', { silent: true })]);
        const marks = Array.isArray(mkRes.data) ? mkRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const subjectMap = Object.fromEntries(subjects.map((s) => [s.subject_id, s]));

        const chartItems = marks.map((m) => ({
            label: subjectMap[m.subject_id]?.subject_code || m.subject_id,
            fullLabel: subjectMap[m.subject_id]?.subject_name || m.subject_id,
            value: m.total_marks,
            color: m.result === 'Fail' ? '#dc2626' : '#4f46e5',
        }));

        el.innerHTML = `
            <div class="page-header"><div><h1>My Marks</h1><p>Subject-wise examination performance</p></div></div>
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-chart-column"></i> Subject Marks Comparison</h3></div>
                <div class="card-body chart-wrap">${renderBarChart(chartItems)}</div>
            </div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Subject</th><th>Internal</th><th>External</th><th>Practical</th><th>Total</th><th>Grade</th><th>Result</th><th>Remarks</th></tr></thead>
                        <tbody>
                            ${marks.length ? marks.map((m) => `
                                <tr>
                                    <td><strong>${esc(subjectMap[m.subject_id]?.subject_name || m.subject_id)}</strong><div class="mono muted" style="font-size:11.5px;">${esc(m.subject_id)}</div></td>
                                    <td>${m.internal_marks}</td>
                                    <td>${m.external_marks}</td>
                                    <td>${m.practical_marks || 0}</td>
                                    <td><strong>${m.total_marks}</strong></td>
                                    <td><strong>${esc(m.grade)}</strong></td>
                                    <td>${statusBadge(m.result)}</td>
                                    <td>${esc(m.remarks || '—')}</td>
                                </tr>
                            `).join('') : `<tr><td colspan="8">${emptyState('No marks recorded yet', '', 'fa-award')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        bindChartTooltips(el);
    },

    async attendance(el) {
        el.innerHTML = tableSkeleton();
        const [atRes, sbRes] = await Promise.all([Api.get('/attendance/'), Api.get('/subjects/', { silent: true })]);
        const list = Array.isArray(atRes.data) ? atRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const subjectMap = Object.fromEntries(subjects.map((s) => [s.subject_id, s]));

        const present = list.filter((a) => a.status === 'Present').length;
        const pct = list.length ? Number(((present / list.length) * 100).toFixed(1)) : 0;

        const bySubject = subjects.map((s) => {
            const logs = list.filter((a) => a.subject_id === s.subject_id);
            const pres = logs.filter((a) => a.status === 'Present').length;
            return {
                label: s.subject_code,
                fullLabel: s.subject_name,
                value: logs.length ? Math.round((pres / logs.length) * 100) : 0,
                color: logs.length && (pres / logs.length) * 100 < 75 ? '#dc2626' : '#059669',
            };
        });

        el.innerHTML = `
            <div class="page-header"><div><h1>My Attendance</h1><p>Overall: <strong>${pct}%</strong> (${present}/${list.length} lectures present)</p></div></div>
            ${list.length && pct < 75 ? `<div class="inline-alert" style="background:var(--warning-soft);color:var(--warning);border-color:rgba(217,119,6,0.3);margin-bottom:18px;"><i class="fas fa-triangle-exclamation"></i> Attendance warning: your attendance (${pct}%) is below 75%.</div>` : ''}
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-chart-bar"></i> Subject-Wise Attendance (%)</h3></div>
                <div class="card-body chart-wrap">${renderBarChart(bySubject, { maxVal: 100, unit: '%' })}</div>
            </div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Date</th><th>Subject</th><th>Lecture</th><th>Status</th><th>Remarks</th></tr></thead>
                        <tbody>
                            ${list.length ? list.map((a) => `
                                <tr>
                                    <td>${fmtDate(a.attendance_date)}</td>
                                    <td><strong>${esc(subjectMap[a.subject_id]?.subject_name || a.subject_id)}</strong></td>
                                    <td>Lec ${a.lecture_number}</td>
                                    <td>${statusBadge(a.status)}</td>
                                    <td>${esc(a.remarks || '—')}</td>
                                </tr>
                            `).join('') : `<tr><td colspan="5">${emptyState('No attendance history', '', 'fa-calendar-check')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        bindChartTooltips(el);
    },

    async fees(el) {
        el.innerHTML = tableSkeleton();
        const res = await Api.get('/fees/');
        const fees = Array.isArray(res.data) ? res.data : [];
        const total = fees.reduce((s, f) => s + Number(f.total_fee || 0), 0);
        const paid = fees.reduce((s, f) => s + Number(f.paid_amount || 0), 0);
        const pending = fees.reduce((s, f) => s + Number(f.pending_amount || 0), 0);
        const pct = total ? Math.round((paid / total) * 100) : 100;

        el.innerHTML = `
            <div class="page-header"><div><h1>My Fee Status</h1><p>Fee demands, itemized breakdown, and payment records</p></div></div>
            <div class="kpi-grid">
                <div class="kpi-card"><div><div class="kpi-label">Total Demand</div><div class="kpi-value">${fmtCurrency(total)}</div></div><div class="kpi-icon tone-indigo"><i class="fas fa-file-invoice-dollar"></i></div></div>
                <div class="kpi-card"><div><div class="kpi-label">Total Paid</div><div class="kpi-value">${fmtCurrency(paid)}</div></div><div class="kpi-icon tone-green"><i class="fas fa-circle-check"></i></div></div>
                <div class="kpi-card"><div><div class="kpi-label">Outstanding Balance</div><div class="kpi-value">${fmtCurrency(pending)}</div><div class="progress-track" style="margin-top:8px;"><div class="progress-fill" style="width:${pct}%"></div></div></div><div class="kpi-icon tone-amber"><i class="fas fa-hourglass-half"></i></div></div>
            </div>
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-indian-rupee-sign"></i> Fee Records</h3><span class="badge badge-neutral">Online gateway pending backend integration</span></div>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Fee ID</th><th>Year / Sem</th><th>Tuition</th><th>Lib / Exam</th><th>Hostel / Trans / Other</th><th>Total</th><th>Paid</th><th>Pending</th><th>Status</th><th>Txn</th></tr></thead>
                        <tbody>
                            ${fees.length ? fees.map((f) => `
                                <tr>
                                    <td class="mono">${esc(f.fee_id)}</td>
                                    <td>${esc(f.academic_year)} · S${f.semester}</td>
                                    <td>${fmtCurrency(f.tuition_fee)}</td>
                                    <td>${fmtCurrency(f.library_fee + f.exam_fee)}</td>
                                    <td>${fmtCurrency(f.hostel_fee + f.transport_fee + f.other_fee)}</td>
                                    <td><strong>${fmtCurrency(f.total_fee)}</strong></td>
                                    <td>${fmtCurrency(f.paid_amount)}</td>
                                    <td><strong>${fmtCurrency(f.pending_amount)}</strong></td>
                                    <td>${statusBadge(f.payment_status)}</td>
                                    <td class="mono">${esc(f.transaction_id || '—')}</td>
                                </tr>
                            `).join('') : `<tr><td colspan="10">${emptyState('No fee records', '', 'fa-indian-rupee-sign')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    async timetable(el) {
        el.innerHTML = tableSkeleton();
        const [ttRes, sbRes, trRes] = await Promise.all([
            Api.get('/timetable/'),
            Api.get('/subjects/', { silent: true }),
            Api.get('/teachers/', { silent: true }),
        ]);
        const entries = Array.isArray(ttRes.data) ? ttRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const teachers = Array.isArray(trRes.data) ? trRes.data : [];
        const subjectMap = Object.fromEntries(subjects.map((s) => [s.subject_id, s]));
        const teacherMap = Object.fromEntries(teachers.map((t) => [t.teacher_id, t]));

        el.innerHTML = `
            <div class="page-header"><div><h1>My Weekly Timetable</h1><p>Current day and live lecture slot are highlighted automatically</p></div></div>
            <div class="card"><div class="card-body">${renderWeeklyTimetableGrid(entries, { subjectMap, teacherMap })}</div></div>
        `;
    },

    async settings(el, ctx) {
        el.innerHTML = `
            <div class="page-header"><div><h1>Password &amp; Preferences</h1><p>Change your password or switch workspace theme</p></div></div>
            <div class="grid-2">
                ${renderPasswordChangeCard()}
                ${renderThemePreferenceCard()}
            </div>
        `;
        bindPasswordChangeForm(ctx.onLogout);
        bindThemePreferenceCard(ctx.applyTheme);
    },
};
