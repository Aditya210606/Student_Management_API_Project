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
    fmtDate,
    formField,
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

function nextShortId(prefix, existingIds) {
    let maxNum = 0;
    for (const id of existingIds) {
        const m = String(id).match(/\d+$/);
        if (m) maxNum = Math.max(maxNum, Number(m[0]));
    }
    const maxDigits = 5 - prefix.length;
    const candidate = `${prefix}${String(maxNum + 1).padStart(maxDigits, '0')}`;
    if (candidate.length <= 5 && !existingIds.has(candidate)) {
        existingIds.add(candidate);
        return candidate;
    }
    // Compact fallback strictly <= 5 chars
    const rand = prefix + Math.random().toString(36).slice(2, 2 + maxDigits).toUpperCase();
    existingIds.add(rand);
    return rand;
}

function autoGrade(total) {
    if (total >= 90) return { grade: 'O', result: 'Pass' };
    if (total >= 80) return { grade: 'A+', result: 'Pass' };
    if (total >= 70) return { grade: 'A', result: 'Pass' };
    if (total >= 60) return { grade: 'B+', result: 'Pass' };
    if (total >= 50) return { grade: 'B', result: 'Pass' };
    if (total >= 40) return { grade: 'C', result: 'Pass' };
    return { grade: 'F', result: 'Fail' };
}

export const TeacherPages = {
    async dashboard(el, ctx) {
        el.innerHTML = dashboardSkeleton();
        const [stRes, sbRes, atRes, mkRes, ttRes] = await Promise.all([
            Api.get('/students/'),
            Api.get('/subjects/'),
            Api.get('/attendance/'),
            Api.get('/marks/'),
            Api.get('/timetable/'),
        ]);

        const students = Array.isArray(stRes.data) ? stRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const attendance = Array.isArray(atRes.data) ? atRes.data : [];
        const marks = Array.isArray(mkRes.data) ? mkRes.data : [];
        const timetable = Array.isArray(ttRes.data) ? ttRes.data : [];

        const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][new Date().getDay()];
        const todaySlots = timetable.filter((t) => t.day === todayName).sort((a, b) => a.lecture_number - b.lecture_number);
        const subjectMap = Object.fromEntries(subjects.map((s) => [s.subject_id, s]));

        const subjectBars = subjects.map((s) => ({
            label: s.subject_code,
            fullLabel: s.subject_name,
            value: marks.filter((m) => m.subject_id === s.subject_id).length,
            color: '#4f46e5',
        }));

        el.innerHTML = `
            <div class="page-header">
                <div><h1>Faculty Dashboard</h1><p>Assigned courses, students, and daily lecture operations</p></div>
                <div class="page-actions">
                    <button class="btn btn-primary" data-go="/teacher/attendance"><i class="fas fa-calendar-check"></i> Mark Attendance</button>
                    <button class="btn btn-secondary" data-go="/teacher/marks"><i class="fas fa-award"></i> Enter Marks</button>
                </div>
            </div>

            <div class="kpi-grid stagger-grid">
                <div class="kpi-card clickable" data-go="/teacher/students">
                    <div><div class="kpi-label">Assigned Students</div><div class="kpi-value" data-count="${students.length}">0</div><div class="kpi-sub">Across your assigned classes</div></div>
                    <div class="kpi-icon tone-indigo"><i class="fas fa-user-graduate"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/teacher/subjects">
                    <div><div class="kpi-label">Assigned Subjects</div><div class="kpi-value" data-count="${subjects.length}">0</div><div class="kpi-sub">Active teaching load</div></div>
                    <div class="kpi-icon tone-blue"><i class="fas fa-book-open"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/teacher/attendance">
                    <div><div class="kpi-label">Attendance Logs</div><div class="kpi-value" data-count="${attendance.length}">0</div><div class="kpi-sub">For your assigned subjects</div></div>
                    <div class="kpi-icon tone-green"><i class="fas fa-calendar-check"></i></div>
                </div>
                <div class="kpi-card clickable" data-go="/teacher/timetable">
                    <div><div class="kpi-label">Today's Lectures</div><div class="kpi-value" data-count="${todaySlots.length}">0</div><div class="kpi-sub">${todayName}</div></div>
                    <div class="kpi-icon tone-amber"><i class="fas fa-clock"></i></div>
                </div>
            </div>

            <div class="grid-2">
                <div class="card">
                    <div class="card-header">
                        <h3><i class="fas fa-calendar-day"></i> Today's Timetable (${todayName})</h3>
                        <button class="btn btn-xs btn-ghost" data-go="/teacher/timetable">Full Week <i class="fas fa-arrow-right"></i></button>
                    </div>
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Lec</th><th>Subject</th><th>Dept / Sem</th><th>Room</th><th>Time</th></tr></thead>
                            <tbody>
                                ${todaySlots.length ? todaySlots.map((t) => `
                                    <tr>
                                        <td>Lec ${t.lecture_number}</td>
                                        <td><strong>${esc(subjectMap[t.subject_id]?.subject_name || t.subject_id)}</strong></td>
                                        <td>${esc(t.department_id)} · Sem ${t.semester} (${esc(t.section)})</td>
                                        <td class="mono">${esc(t.classroom)}</td>
                                        <td class="mono">${esc(String(t.start_time).slice(0, 5))}–${esc(String(t.end_time).slice(0, 5))}</td>
                                    </tr>
                                `).join('') : '<tr><td colspan="5" class="muted" style="text-align:center;">No lectures scheduled for today</td></tr>'}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-chart-column"></i> Marks Entered Per Assigned Subject</h3></div>
                    <div class="card-body chart-wrap">${renderBarChart(subjectBars)}</div>
                </div>
            </div>
        `;
        animateCounters(el);
        bindChartTooltips(el);
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));
    },

    async students(el, ctx) {
        el.innerHTML = tableSkeleton();
        const res = await Api.get('/students/');
        const rows = Array.isArray(res.data) ? res.data : [];

        el.innerHTML = `
            <div class="page-header"><div><h1>Assigned Students</h1><p>Students enrolled in your assigned departments and semesters</p></div></div>
            <div class="card">
                <div class="toolbar">
                    <div class="toolbar-filters">
                        <input type="text" id="t-st-filter" placeholder="Search name, ID, email…" />
                    </div>
                </div>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Student</th><th>Dept</th><th>Year / Sem</th><th>CGPA</th><th>Status</th><th></th></tr></thead>
                        <tbody id="t-st-tbody">
                            ${rows.length ? rows.map((s) => `
                                <tr>
                                    <td class="mono">${esc(s.student_id)}</td>
                                    <td><strong>${esc(s.first_name)} ${esc(s.last_name)}</strong><div class="muted" style="font-size:12px;">${esc(s.email)}</div></td>
                                    <td>${esc(s.department_id)}</td>
                                    <td>Y${s.year} · Sem ${s.semester}</td>
                                    <td><strong>${s.cgpa}</strong></td>
                                    <td>${statusBadge(s.is_active !== false ? 'Active' : 'Inactive')}</td>
                                    <td><button class="btn btn-xs btn-secondary" data-view="${esc(s.student_id)}">View</button></td>
                                </tr>
                            `).join('') : `<tr><td colspan="7">${emptyState('No assigned students', 'No students are enrolled in your assigned subjects yet.', 'fa-user-graduate')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
        document.getElementById('t-st-filter')?.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase();
            document.querySelectorAll('#t-st-tbody tr').forEach((tr) => {
                tr.style.display = tr.textContent.toLowerCase().includes(q) ? '' : 'none';
            });
        });
        el.querySelectorAll('[data-view]').forEach((b) => b.addEventListener('click', () => ctx.navigate(`/teacher/students/${b.dataset.view}`)));
    },

    async studentDetail(el, ctx, studentId) {
        el.innerHTML = dashboardSkeleton();
        const [stRes, mkRes, atRes] = await Promise.all([
            Api.get(`/students/${encodeURIComponent(studentId)}`),
            Api.get(`/marks/search?student_id=${encodeURIComponent(studentId)}&limit=100`, { silent: true }),
            Api.get(`/attendance/search?student_id=${encodeURIComponent(studentId)}&limit=100`, { silent: true }),
        ]);
        if (!stRes.ok) { el.innerHTML = emptyState('Access Denied or Not Found', stRes.error || '', 'fa-shield-halved'); return; }
        const s = stRes.data;
        const marks = mkRes.data?.marks || [];
        const att = atRes.data?.attendance || [];

        el.innerHTML = `
            <div class="page-header">
                <div><h1>${esc(s.first_name)} ${esc(s.last_name)}</h1><p class="mono">${esc(s.student_id)} · ${esc(s.department_id)} · Sem ${s.semester}</p></div>
                <button class="btn btn-secondary" data-go="/teacher/students"><i class="fas fa-arrow-left"></i> Back</button>
            </div>
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-id-card"></i> Student Profile</h3>${statusBadge(s.is_active ? 'Active' : 'Inactive')}</div>
                <div class="card-body">
                    ${renderDetailPairs([
                        ['Student ID', `<span class="mono">${esc(s.student_id)}</span>`],
                        ['Email', esc(s.email)],
                        ['Department', esc(s.department_id)],
                        ['Year / Semester', `Year ${s.year} / Sem ${s.semester}`],
                        ['CGPA', s.cgpa],
                        ['City', esc(s.city)],
                    ])}
                </div>
            </div>
            <div class="grid-2">
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-award"></i> Marks (Your Subjects)</h3></div>
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Subject</th><th>Total</th><th>Grade</th><th>Result</th></tr></thead>
                            <tbody>${marks.length ? marks.map((m) => `<tr><td class="mono">${esc(m.subject_id)}</td><td>${m.total_marks}</td><td><strong>${esc(m.grade)}</strong></td><td>${statusBadge(m.result)}</td></tr>`).join('') : '<tr><td colspan="4" class="muted" style="text-align:center;">No marks in your subjects</td></tr>'}</tbody>
                        </table>
                    </div>
                </div>
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-calendar-check"></i> Attendance (Your Subjects)</h3></div>
                    <div class="table-scroll">
                        <table class="data-table">
                            <thead><tr><th>Date</th><th>Subject</th><th>Lec</th><th>Status</th></tr></thead>
                            <tbody>${att.length ? att.map((a) => `<tr><td>${fmtDate(a.attendance_date)}</td><td class="mono">${esc(a.subject_id)}</td><td>Lec ${a.lecture_number}</td><td>${statusBadge(a.status)}</td></tr>`).join('') : '<tr><td colspan="4" class="muted" style="text-align:center;">No attendance records</td></tr>'}</tbody>
                        </table>
                    </div>
                </div>
            </div>
        `;
        el.querySelectorAll('[data-go]').forEach((b) => b.addEventListener('click', () => ctx.navigate(b.dataset.go)));
    },

    async department(el) {
        el.innerHTML = tableSkeleton();
        const res = await Api.get('/departments/');
        const depts = Array.isArray(res.data) ? res.data : [];
        el.innerHTML = `
            <div class="page-header"><div><h1>Assigned Department</h1><p>Department information for your teaching assignments</p></div></div>
            ${depts.length ? depts.map((d) => `
                <div class="card">
                    <div class="card-header"><h3><i class="fas fa-building"></i> ${esc(d.department_name)} (${esc(d.department_code)})</h3>${statusBadge(d.is_active ? 'Active' : 'Inactive')}</div>
                    <div class="card-body">
                        ${renderDetailPairs([
                            ['Department ID', `<span class="mono">${esc(d.department_id)}</span>`],
                            ['HOD', `${esc(d.hod_name)} (${esc(d.hod_id)})`],
                            ['Building & Office', `${esc(d.building)}, Floor ${d.floor}, Room ${esc(d.office_room)}`],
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
            <div class="page-header"><div><h1>Assigned Subjects</h1><p>Subjects assigned to you across departments</p></div></div>
            <div class="card">
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Code</th><th>Subject Name</th><th>Dept</th><th>Sem</th><th>Credits</th><th>Type</th></tr></thead>
                        <tbody>
                            ${rows.length ? rows.map((s) => `
                                <tr>
                                    <td class="mono">${esc(s.subject_id)}</td>
                                    <td class="mono"><strong>${esc(s.subject_code)}</strong></td>
                                    <td>${esc(s.subject_name)}<div class="muted" style="font-size:12px;">${esc(s.description)}</div></td>
                                    <td>${esc(s.department_id)}</td>
                                    <td>Sem ${s.semester}</td>
                                    <td>${s.credits}</td>
                                    <td>${statusBadge(s.subject_type)}</td>
                                </tr>
                            `).join('') : `<tr><td colspan="7">${emptyState('No subjects assigned', 'No subjects are currently assigned to you.', 'fa-book-open')}</td></tr>`}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    async attendance(el) {
        el.innerHTML = tableSkeleton();
        const teacherId = Auth.getUserId();
        const [sbRes, stRes, atRes] = await Promise.all([
            Api.get('/subjects/'),
            Api.get('/students/'),
            Api.get('/attendance/'),
        ]);
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const students = Array.isArray(stRes.data) ? stRes.data : [];
        const records = Array.isArray(atRes.data) ? atRes.data : [];
        const usedIds = new Set(records.map((r) => r.attendance_id));

        el.innerHTML = `
            <div class="page-header"><div><h1>Class Attendance</h1><p>Mark session attendance for enrolled students in your assigned subjects</p></div></div>

            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-calendar-plus"></i> Mark Session Attendance</h3>
                    <button type="button" class="btn btn-sm btn-secondary" id="mark-all-present-btn"><i class="fas fa-check-double"></i> Mark All Present</button>
                </div>
                <div class="card-body">
                    ${subjects.length ? `
                        <div class="form-grid-3" style="margin-bottom:14px;">
                            ${formField('att_sub', 'Assigned Subject', 'select', subjects[0]?.subject_id, { required: true, blank: false, choices: subjects.map((s) => ({ value: s.subject_id, label: `${s.subject_code} — ${s.subject_name} (${s.department_id} S${s.semester})` })) })}
                            ${formField('att_date', 'Session Date', 'date', new Date().toISOString().slice(0, 10), { required: true })}
                            ${formField('att_lec', 'Lecture Number (1–8)', 'number', 1, { required: true, min: 1, max: 8 })}
                        </div>
                        <div id="att-roster-host"></div>
                    ` : emptyState('No assigned subjects', 'You need at least one assigned subject to mark attendance.', 'fa-book-open')}
                </div>
            </div>

            <div class="card">
                <div class="card-header"><h3><i class="fas fa-clock-rotate-left"></i> Recent Attendance Logs (${records.length})</h3></div>
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Date</th><th>Student</th><th>Subject</th><th>Lec</th><th>Status</th><th>Remarks</th><th>Edit</th></tr></thead>
                        <tbody>
                            ${records.length ? records.map((a) => `
                                <tr>
                                    <td class="mono">${esc(a.attendance_id)}</td>
                                    <td>${fmtDate(a.attendance_date)}</td>
                                    <td class="mono">${esc(a.student_id)}</td>
                                    <td class="mono">${esc(a.subject_id)}</td>
                                    <td>Lec ${a.lecture_number}</td>
                                    <td>${statusBadge(a.status)}</td>
                                    <td>${esc(a.remarks || '—')}</td>
                                    <td>${a.teacher_id === teacherId ? `<button class="btn btn-xs btn-secondary" data-edit-att="${esc(a.attendance_id)}"><i class="fas fa-pen"></i></button>` : '<span class="muted">—</span>'}</td>
                                </tr>
                            `).join('') : '<tr><td colspan="8" class="muted" style="text-align:center;">No attendance records yet</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;

        const renderRoster = () => {
            const subId = document.getElementById('f_att_sub')?.value;
            const sub = subjects.find((s) => s.subject_id === subId);
            const rosterHost = document.getElementById('att-roster-host');
            if (!sub || !rosterHost) return;

            const classStudents = students.filter(
                (st) => st.department_id === sub.department_id && st.semester === sub.semester && st.is_active !== false
            );
            if (!classStudents.length) {
                rosterHost.innerHTML = emptyState('No active enrolled students', `No active students found in ${sub.department_id} Semester ${sub.semester}.`, 'fa-users');
                return;
            }

            rosterHost.innerHTML = `
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Student ID</th><th>Name</th><th>Status</th><th>Remarks</th></tr></thead>
                        <tbody>
                            ${classStudents.map((st) => `
                                <tr data-att-row="${esc(st.student_id)}">
                                    <td class="mono">${esc(st.student_id)}</td>
                                    <td><strong>${esc(st.first_name)} ${esc(st.last_name)}</strong></td>
                                    <td style="width:160px;">
                                        <select class="att-status-sel">
                                            <option value="Present" selected>Present</option>
                                            <option value="Absent">Absent</option>
                                            <option value="Late">Late</option>
                                            <option value="Leave">Leave</option>
                                        </select>
                                    </td>
                                    <td><input type="text" class="att-rem-inp" placeholder="Optional remarks" maxlength="255" /></td>
                                </tr>
                            `).join('')}
                        </tbody>
                    </table>
                </div>
                <div style="display:flex;justify-content:space-between;align-items:center;margin-top:14px;flex-wrap:wrap;gap:10px;">
                    <span class="muted" id="att-summary-text">${classStudents.length} Present · 0 Absent</span>
                    <button type="button" class="btn btn-primary" id="submit-att-btn"><i class="fas fa-paper-plane"></i> Submit Attendance (${classStudents.length} requests)</button>
                </div>
            `;

            const updateSummary = () => {
                const vals = [...rosterHost.querySelectorAll('.att-status-sel')].map((s) => s.value);
                const p = vals.filter((v) => v === 'Present').length;
                const ab = vals.filter((v) => v === 'Absent').length;
                const ot = vals.length - p - ab;
                document.getElementById('att-summary-text').textContent = `${p} Present · ${ab} Absent${ot ? ` · ${ot} Late/Leave` : ''}`;
            };
            rosterHost.querySelectorAll('.att-status-sel').forEach((sel) => sel.addEventListener('change', updateSummary));

            document.getElementById('submit-att-btn').onclick = async () => {
                const attendance_date = document.getElementById('f_att_date').value;
                const lecture_number = Number(document.getElementById('f_att_lec').value);
                const rows = [...rosterHost.querySelectorAll('[data-att-row]')];
                const ok = await confirmDialog({
                    title: 'Submit Session Attendance?',
                    message: `Submit ${rows.length} attendance records for ${sub.subject_code} on ${attendance_date} (Lecture ${lecture_number})?`,
                    confirmText: 'Submit',
                    tone: 'primary',
                });
                if (!ok) return;

                let succeeded = 0;
                const failures = [];
                for (const row of rows) {
                    const student_id = row.dataset.attRow;
                    const status = row.querySelector('.att-status-sel').value;
                    const remarks = row.querySelector('.att-rem-inp').value.trim() || null;
                    const attendance_id = nextShortId('AT', usedIds);
                    const res = await Api.post('/attendance/create', {
                        attendance_id,
                        student_id,
                        subject_id: sub.subject_id,
                        teacher_id: teacherId,
                        attendance_date,
                        lecture_number,
                        status,
                        remarks,
                    }, { silent: true });
                    if (res.ok) succeeded++;
                    else failures.push(`${student_id}: ${res.error}`);
                }

                if (succeeded) Toast.success(`Recorded ${succeeded} attendance entries`);
                if (failures.length) Toast.warning(`${failures.length} failed (${failures[0]})`);
                TeacherPages.attendance(el);
            };
        };

        document.getElementById('f_att_sub')?.addEventListener('change', renderRoster);
        document.getElementById('mark-all-present-btn')?.addEventListener('click', () => {
            el.querySelectorAll('.att-status-sel').forEach((s) => { s.value = 'Present'; s.dispatchEvent(new Event('change')); });
        });
        renderRoster();

        el.querySelectorAll('[data-edit-att]').forEach((b) => b.onclick = () => {
            const a = records.find((x) => x.attendance_id === b.dataset.editAtt);
            Modal.open(
                `Update Attendance ${a.attendance_id}`,
                `<form id="t-att-edit">
                    ${formField('status', 'Status', 'select', a.status, { required: true, choices: ['Present', 'Absent', 'Late', 'Leave'], blank: false })}
                    ${formField('remarks', 'Remarks', 'text', a.remarks)}
                </form>`,
                `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                 <button class="btn btn-primary" id="t-att-save">Update</button>`
            );
            document.getElementById('t-att-save').onclick = async () => {
                const payload = collectFormData(document.getElementById('t-att-edit'));
                const r = await Api.put(`/attendance/${encodeURIComponent(a.attendance_id)}`, payload);
                if (r.ok) { Modal.close(); Toast.success('Attendance updated'); TeacherPages.attendance(el); }
            };
        });
    },

    async marks(el) {
        el.innerHTML = tableSkeleton();
        const teacherId = Auth.getUserId();
        const [sbRes, stRes, mkRes] = await Promise.all([
            Api.get('/subjects/'),
            Api.get('/students/'),
            Api.get('/marks/'),
        ]);
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const students = Array.isArray(stRes.data) ? stRes.data : [];
        const marks = Array.isArray(mkRes.data) ? mkRes.data : [];
        const usedIds = new Set(marks.map((m) => m.mark_id));

        el.innerHTML = `
            <div class="page-header"><div><h1>Marks Management</h1><p>Enter and update marks for your assigned subjects &amp; enrolled students</p></div></div>
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-award"></i> Subject Marks Sheet</h3></div>
                <div class="card-body">
                    ${subjects.length ? `
                        <div style="max-width:420px;margin-bottom:16px;">
                            ${formField('mk_sub', 'Select Assigned Subject', 'select', subjects[0]?.subject_id, { blank: false, choices: subjects.map((s) => ({ value: s.subject_id, label: `${s.subject_code} — ${s.subject_name} (${s.department_id} S${s.semester})` })) })}
                        </div>
                        <div id="mk-sheet-host"></div>
                    ` : emptyState('No assigned subjects', 'You have no assigned subjects.', 'fa-book-open')}
                </div>
            </div>
        `;

        const renderSheet = () => {
            const subId = document.getElementById('f_mk_sub')?.value;
            const sub = subjects.find((s) => s.subject_id === subId);
            const host = document.getElementById('mk-sheet-host');
            if (!sub || !host) return;

            const enrolled = students.filter((st) => st.department_id === sub.department_id && st.semester === sub.semester);
            if (!enrolled.length) {
                host.innerHTML = emptyState('No enrolled students', `No students found in ${sub.department_id} Semester ${sub.semester}.`, 'fa-users');
                return;
            }

            host.innerHTML = `
                <div class="table-scroll">
                    <table class="data-table">
                        <thead><tr><th>Student</th><th>Internal (/30)</th><th>External (/70)</th><th>Practical (/50)</th><th>Total</th><th>Grade</th><th>Action</th></tr></thead>
                        <tbody>
                            ${enrolled.map((st) => {
                                const existing = marks.find((m) => m.student_id === st.student_id && m.subject_id === sub.subject_id);
                                return `<tr>
                                    <td><strong class="mono">${esc(st.student_id)}</strong> — ${esc(st.first_name)} ${esc(st.last_name)}</td>
                                    <td>${existing ? existing.internal_marks : '—'}</td>
                                    <td>${existing ? existing.external_marks : '—'}</td>
                                    <td>${existing ? (existing.practical_marks || 0) : '—'}</td>
                                    <td><strong>${existing ? existing.total_marks : '—'}</strong></td>
                                    <td>${existing ? `<strong>${esc(existing.grade)}</strong> ${statusBadge(existing.result)}` : '<span class="badge badge-neutral">Not entered</span>'}</td>
                                    <td>
                                        ${existing
                                            ? (existing.teacher_id === teacherId
                                                ? `<button class="btn btn-xs btn-secondary" data-mk-edit="${esc(existing.mark_id)}"><i class="fas fa-pen"></i> Edit</button>`
                                                : '<span class="muted">Read-only</span>')
                                            : `<button class="btn btn-xs btn-primary" data-mk-add="${esc(st.student_id)}"><i class="fas fa-plus"></i> Enter</button>`
                                        }
                                    </td>
                                </tr>`;
                            }).join('')}
                        </tbody>
                    </table>
                </div>
            `;

            const openEntryModal = (studentId, existing = null) => {
                const isEdit = Boolean(existing);
                Modal.open(
                    isEdit ? `Edit Marks (${existing.mark_id})` : `Enter Marks for ${studentId}`,
                    `<form id="t-mk-form">
                        <div class="form-grid-3">
                            ${formField('internal_marks', 'Internal (0–30)', 'number', existing?.internal_marks ?? 0, { required: true, min: 0, max: 30, step: '0.5' })}
                            ${formField('external_marks', 'External (0–70)', 'number', existing?.external_marks ?? 0, { required: true, min: 0, max: 70, step: '0.5' })}
                            ${formField('practical_marks', 'Practical (0–50)', 'number', existing?.practical_marks ?? 0, { required: true, min: 0, max: 50, step: '0.5' })}
                        </div>
                        <div class="form-grid-3">
                            ${formField('total_marks', 'Total (Auto)', 'number', existing?.total_marks ?? 0, { required: true, min: 0, max: 150, step: '0.5' })}
                            ${formField('grade', 'Grade', 'select', existing?.grade ?? 'O', { required: true, choices: ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'], blank: false })}
                            ${formField('result', 'Result', 'select', existing?.result ?? 'Pass', { required: true, choices: ['Pass', 'Fail'], blank: false })}
                        </div>
                        ${formField('remarks', 'Remarks', 'text', existing?.remarks)}
                    </form>`,
                    `<button class="btn btn-secondary" onclick="document.getElementById('modal-close-btn').click()">Cancel</button>
                     <button class="btn btn-primary" id="t-mk-save">Save</button>`
                );
                const sync = () => {
                    const tot = Number(document.getElementById('f_internal_marks').value || 0)
                        + Number(document.getElementById('f_external_marks').value || 0)
                        + Number(document.getElementById('f_practical_marks').value || 0);
                    document.getElementById('f_total_marks').value = tot;
                    const g = autoGrade(tot);
                    document.getElementById('f_grade').value = g.grade;
                    document.getElementById('f_result').value = g.result;
                };
                ['f_internal_marks', 'f_external_marks', 'f_practical_marks'].forEach((id) => document.getElementById(id)?.addEventListener('input', sync));

                document.getElementById('t-mk-save').onclick = async () => {
                    const form = document.getElementById('t-mk-form');
                    if (!form.reportValidity()) return;
                    const payload = collectFormData(form, ['internal_marks', 'external_marks', 'practical_marks', 'total_marks']);
                    const res = isEdit
                        ? await Api.put(`/marks/${encodeURIComponent(existing.mark_id)}`, payload)
                        : await Api.post('/marks/create', {
                            mark_id: nextShortId('M', usedIds),
                            student_id: studentId,
                            subject_id: sub.subject_id,
                            teacher_id: teacherId,
                            ...payload,
                        });
                    if (res.ok) { Modal.close(); Toast.success('Marks saved'); TeacherPages.marks(el); }
                };
            };

            host.querySelectorAll('[data-mk-add]').forEach((b) => b.onclick = () => openEntryModal(b.dataset.mkAdd, null));
            host.querySelectorAll('[data-mk-edit]').forEach((b) => b.onclick = () => {
                const ex = marks.find((m) => m.mark_id === b.dataset.mkEdit);
                openEntryModal(ex.student_id, ex);
            });
        };

        document.getElementById('f_mk_sub')?.addEventListener('change', renderSheet);
        renderSheet();
    },

    async timetable(el) {
        el.innerHTML = tableSkeleton();
        const [ttRes, sbRes] = await Promise.all([Api.get('/timetable/'), Api.get('/subjects/', { silent: true })]);
        const entries = Array.isArray(ttRes.data) ? ttRes.data : [];
        const subjects = Array.isArray(sbRes.data) ? sbRes.data : [];
        const subjectMap = Object.fromEntries(subjects.map((s) => [s.subject_id, s]));
        const u = Auth.getUser();
        const teacherMap = u ? { [u.teacher_id]: u } : {};

        el.innerHTML = `
            <div class="page-header"><div><h1>My Teaching Timetable</h1><p>Your weekly scheduled lectures</p></div></div>
            <div class="card"><div class="card-body">${renderWeeklyTimetableGrid(entries, { subjectMap, teacherMap })}</div></div>
        `;
    },

    async profile(el) {
        el.innerHTML = tableSkeleton(3);
        const ownId = Auth.getUserId();
        const res = await Api.get(`/teachers/${encodeURIComponent(ownId)}`);
        const t = res.data || Auth.getUser() || {};

        el.innerHTML = `
            <div class="page-header"><div><h1>My Faculty Profile</h1><p>Verified profile details</p></div></div>
            <div class="card">
                <div class="card-body">
                    ${renderSessionBanner()}
                    ${renderDetailPairs([
                        ['Teacher ID', `<span class="mono">${esc(t.teacher_id || ownId)}</span>`],
                        ['Email', esc(t.email)],
                        ['Phone', esc(t.phone_number)],
                        ['Department', esc(t.department_id)],
                        ['Designation', esc(t.designation)],
                        ['Qualification', esc(t.qualification)],
                        ['Experience', t.experience !== undefined ? `${t.experience} years` : '—'],
                        ['Joined', fmtDate(t.date_of_joining)],
                        ['City', esc(t.city)],
                        ['Status', statusBadge(t.is_active !== false ? 'Active' : 'Inactive')],
                    ])}
                </div>
            </div>
        `;
    },

    async settings(el, ctx) {
        el.innerHTML = `
            <div class="page-header"><div><h1>Password &amp; Preferences</h1><p>Manage your credentials and appearance</p></div></div>
            <div class="grid-2">
                ${renderPasswordChangeCard()}
                ${renderThemePreferenceCard()}
            </div>
        `;
        bindPasswordChangeForm(ctx.onLogout);
        bindThemePreferenceCard(ctx.applyTheme);
    },
};
