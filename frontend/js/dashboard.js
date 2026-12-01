// ═══════════════════════════════════════════════════════════════════
// dashboard.js — Role-based dashboard views with KPI cards
// ═══════════════════════════════════════════════════════════════════

const Dashboard = {

    // ─── Admin Dashboard ───────────────────────────────────────────
    async renderAdmin() {
        const page = document.getElementById('page-content');
        page.innerHTML = spinnerHtml();

        // Fetch counts in parallel
        const [students, teachers, departments, subjects, fees, attendance] = await Promise.all([
            Api.get('/students/'),
            Api.get('/teachers/'),
            Api.get('/departments/'),
            Api.get('/subjects/'),
            Api.get('/fees/'),
            Api.get('/attendance/'),
        ]);

        const totalStudents = Array.isArray(students) ? students.length : 0;
        const totalTeachers = Array.isArray(teachers) ? teachers.length : 0;
        const totalDepts    = Array.isArray(departments) ? departments.length : 0;
        const totalSubjects = Array.isArray(subjects) ? subjects.length : 0;
        const pendingFees   = Array.isArray(fees) ? fees.filter(f => f.payment_status !== 'Paid').length : 0;
        const totalFeeAmt   = Array.isArray(fees) ? fees.reduce((s, f) => s + (f.pending_amount || 0), 0) : 0;
        const totalAttendance = Array.isArray(attendance) ? attendance.length : 0;

        page.innerHTML = `
            <h2 style="margin-bottom: 20px;">Admin Dashboard</h2>
            <div class="kpi-grid">
                <div class="kpi-card" onclick="navigateTo('students')" style="cursor:pointer">
                    <div class="kpi-icon blue"><i class="fas fa-user-graduate"></i></div>
                    <div class="kpi-info"><h4>${totalStudents}</h4><p>Total Students</p></div>
                </div>
                <div class="kpi-card" onclick="navigateTo('teachers')" style="cursor:pointer">
                    <div class="kpi-icon green"><i class="fas fa-chalkboard-teacher"></i></div>
                    <div class="kpi-info"><h4>${totalTeachers}</h4><p>Total Teachers</p></div>
                </div>
                <div class="kpi-card" onclick="navigateTo('departments')" style="cursor:pointer">
                    <div class="kpi-icon purple"><i class="fas fa-building"></i></div>
                    <div class="kpi-info"><h4>${totalDepts}</h4><p>Departments</p></div>
                </div>
                <div class="kpi-card" onclick="navigateTo('subjects')" style="cursor:pointer">
                    <div class="kpi-icon teal"><i class="fas fa-book"></i></div>
                    <div class="kpi-info"><h4>${totalSubjects}</h4><p>Subjects</p></div>
                </div>
                <div class="kpi-card" onclick="navigateTo('fees')" style="cursor:pointer">
                    <div class="kpi-icon orange"><i class="fas fa-indian-rupee-sign"></i></div>
                    <div class="kpi-info"><h4>${pendingFees}</h4><p>Pending Fee Records</p></div>
                </div>
                <div class="kpi-card" onclick="navigateTo('attendance')" style="cursor:pointer">
                    <div class="kpi-icon red"><i class="fas fa-clipboard-check"></i></div>
                    <div class="kpi-info"><h4>${totalAttendance}</h4><p>Attendance Records</p></div>
                </div>
            </div>

            <!-- Recent Students Table -->
            <div class="card">
                <div class="card-header">
                    <h3><i class="fas fa-user-graduate"></i> Recent Students</h3>
                    <button class="btn btn-sm btn-primary" onclick="navigateTo('students')">View All</button>
                </div>
                <div class="table-wrapper">
                    <table class="data-table">
                        <thead><tr>
                            <th>ID</th><th>Name</th><th>Email</th><th>Dept</th><th>Year</th><th>CGPA</th>
                        </tr></thead>
                        <tbody>
                            ${Array.isArray(students) ? students.slice(0, 5).map(s => `<tr>
                                <td>${s.student_id}</td>
                                <td>${s.first_name} ${s.last_name}</td>
                                <td>${s.email}</td>
                                <td>${s.department_id}</td>
                                <td>${s.year}</td>
                                <td>${s.cgpa}</td>
                            </tr>`).join('') : '<tr><td colspan="6">No data</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    // ─── Teacher Dashboard ─────────────────────────────────────────
    async renderTeacher() {
        const page = document.getElementById('page-content');
        page.innerHTML = spinnerHtml();

        const teacherId = Auth.getUserId();
        const [students, subjects, attendance, marks, timetable] = await Promise.all([
            Api.get('/students/'),
            Api.get('/subjects/'),
            Api.get('/attendance/search?teacher_id=' + teacherId),
            Api.get('/marks/search?teacher_id=' + teacherId),
            Api.get('/timetable/search?teacher_id=' + teacherId),
        ]);

        const totalStudents = Array.isArray(students) ? students.length : 0;
        const mySubjects = Array.isArray(subjects) ? subjects.filter(s => s.teacher_id === teacherId) : [];
        const myAttendance = Array.isArray(attendance) ? (attendance.data || attendance) : [];
        const myMarks = Array.isArray(marks) ? (marks.data || marks) : [];
        const myTimetable = Array.isArray(timetable) ? (timetable.data || timetable) : [];

        const attArr = Array.isArray(myAttendance) ? myAttendance : [];
        const marksArr = Array.isArray(myMarks) ? myMarks : [];
        const ttArr = Array.isArray(myTimetable) ? myTimetable : [];

        page.innerHTML = `
            <h2 style="margin-bottom: 20px;">Teacher Dashboard</h2>
            <div class="kpi-grid">
                <div class="kpi-card">
                    <div class="kpi-icon blue"><i class="fas fa-user-graduate"></i></div>
                    <div class="kpi-info"><h4>${totalStudents}</h4><p>Total Students</p></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon teal"><i class="fas fa-book"></i></div>
                    <div class="kpi-info"><h4>${mySubjects.length}</h4><p>My Subjects</p></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon green"><i class="fas fa-clipboard-check"></i></div>
                    <div class="kpi-info"><h4>${attArr.length}</h4><p>Attendance Records</p></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon orange"><i class="fas fa-star"></i></div>
                    <div class="kpi-info"><h4>${marksArr.length}</h4><p>Marks Entered</p></div>
                </div>
            </div>

            <!-- My Timetable -->
            <div class="card" style="margin-bottom: 20px;">
                <div class="card-header"><h3><i class="fas fa-calendar-alt"></i> My Timetable</h3></div>
                <div class="table-wrapper">
                    <table class="data-table">
                        <thead><tr><th>Day</th><th>Lec</th><th>Subject</th><th>Room</th><th>Time</th></tr></thead>
                        <tbody>
                            ${ttArr.length ? ttArr.map(t => `<tr>
                                <td>${t.day}</td><td>${t.lecture_number}</td><td>${t.subject_id}</td>
                                <td>${t.classroom}</td><td>${t.start_time}–${t.end_time}</td>
                            </tr>`).join('') : '<tr><td colspan="5" style="text-align:center;color:#94a3b8">No timetable entries</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- My Subjects -->
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-book"></i> My Subjects</h3></div>
                <div class="table-wrapper">
                    <table class="data-table">
                        <thead><tr><th>ID</th><th>Name</th><th>Code</th><th>Dept</th><th>Sem</th><th>Type</th></tr></thead>
                        <tbody>
                            ${mySubjects.length ? mySubjects.map(s => `<tr>
                                <td>${s.subject_id}</td><td>${s.subject_name}</td><td>${s.subject_code}</td>
                                <td>${s.department_id}</td><td>${s.semester}</td><td>${s.subject_type}</td>
                            </tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:#94a3b8">No subjects assigned</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    },

    // ─── Student Dashboard ─────────────────────────────────────────
    async renderStudent() {
        const page = document.getElementById('page-content');
        page.innerHTML = spinnerHtml();

        const studentId = Auth.getUserId();
        const [profile, attendance, marks, fees, timetable] = await Promise.all([
            Api.get('/students/' + studentId),
            Api.get('/attendance/search?student_id=' + studentId),
            Api.get('/marks/search?student_id=' + studentId),
            Api.get('/fees/search?student_id=' + studentId),
            Api.get('/timetable/'),
        ]);

        const attArr = Array.isArray(attendance) ? attendance : (attendance?.data || []);
        const marksArr = Array.isArray(marks) ? marks : (marks?.data || []);
        const feesArr = Array.isArray(fees) ? fees : (fees?.data || []);
        const ttArr = Array.isArray(timetable) ? timetable : [];

        // Filter timetable by department
        const myTT = profile ? ttArr.filter(t => t.department_id === profile.department_id && t.semester === profile.semester) : [];

        const presentCount = attArr.filter(a => a.status === 'Present').length;
        const attPercentage = attArr.length ? ((presentCount / attArr.length) * 100).toFixed(1) : '—';
        const pendingFeeAmt = feesArr.reduce((s, f) => s + (f.pending_amount || 0), 0);

        page.innerHTML = `
            <h2 style="margin-bottom: 20px;">Student Dashboard</h2>
            <div class="kpi-grid">
                <div class="kpi-card">
                    <div class="kpi-icon blue"><i class="fas fa-id-badge"></i></div>
                    <div class="kpi-info"><h4>${profile?.student_id || '—'}</h4><p>${profile ? profile.first_name + ' ' + profile.last_name : 'Student'}</p></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon green"><i class="fas fa-chart-line"></i></div>
                    <div class="kpi-info"><h4>${profile?.cgpa ?? '—'}</h4><p>CGPA</p></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon purple"><i class="fas fa-clipboard-check"></i></div>
                    <div class="kpi-info"><h4>${attPercentage}%</h4><p>Attendance</p></div>
                </div>
                <div class="kpi-card">
                    <div class="kpi-icon orange"><i class="fas fa-indian-rupee-sign"></i></div>
                    <div class="kpi-info"><h4>₹${pendingFeeAmt.toLocaleString('en-IN')}</h4><p>Pending Fees</p></div>
                </div>
            </div>

            <!-- Profile -->
            ${profile ? `
            <div class="card" style="margin-bottom: 20px;">
                <div class="card-header"><h3><i class="fas fa-user"></i> My Profile</h3></div>
                <div style="padding: 20px;">
                    <div class="profile-grid">
                        <div class="profile-field"><label>Student ID</label><div class="value">${profile.student_id}</div></div>
                        <div class="profile-field"><label>Name</label><div class="value">${profile.first_name} ${profile.last_name}</div></div>
                        <div class="profile-field"><label>Email</label><div class="value">${profile.email}</div></div>
                        <div class="profile-field"><label>Phone</label><div class="value">${profile.phone_number}</div></div>
                        <div class="profile-field"><label>Department</label><div class="value">${profile.department_id}</div></div>
                        <div class="profile-field"><label>Year / Semester</label><div class="value">Year ${profile.year} / Sem ${profile.semester}</div></div>
                        <div class="profile-field"><label>City</label><div class="value">${profile.city}</div></div>
                        <div class="profile-field"><label>Admission Year</label><div class="value">${profile.admission_year}</div></div>
                    </div>
                </div>
            </div>` : ''}

            <!-- Marks -->
            <div class="card" style="margin-bottom: 20px;">
                <div class="card-header"><h3><i class="fas fa-star"></i> My Marks</h3></div>
                <div class="table-wrapper">
                    <table class="data-table">
                        <thead><tr><th>Subject</th><th>Internal</th><th>External</th><th>Practical</th><th>Total</th><th>Grade</th><th>Result</th></tr></thead>
                        <tbody>
                            ${marksArr.length ? marksArr.map(m => `<tr>
                                <td>${m.subject_id}</td><td>${m.internal_marks}</td><td>${m.external_marks}</td>
                                <td>${m.practical_marks || 0}</td><td><strong>${m.total_marks}</strong></td>
                                <td><strong>${m.grade}</strong></td><td>${statusBadge(m.result)}</td>
                            </tr>`).join('') : '<tr><td colspan="7" style="text-align:center;color:#94a3b8">No marks available</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Attendance -->
            <div class="card" style="margin-bottom: 20px;">
                <div class="card-header"><h3><i class="fas fa-clipboard-check"></i> My Attendance</h3></div>
                <div class="table-wrapper">
                    <table class="data-table">
                        <thead><tr><th>Date</th><th>Subject</th><th>Lecture</th><th>Status</th></tr></thead>
                        <tbody>
                            ${attArr.length ? attArr.map(a => `<tr>
                                <td>${fmtDate(a.attendance_date)}</td><td>${a.subject_id}</td>
                                <td>${a.lecture_number}</td><td>${statusBadge(a.status)}</td>
                            </tr>`).join('') : '<tr><td colspan="4" style="text-align:center;color:#94a3b8">No attendance records</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Fees -->
            <div class="card" style="margin-bottom: 20px;">
                <div class="card-header"><h3><i class="fas fa-indian-rupee-sign"></i> My Fees</h3></div>
                <div class="table-wrapper">
                    <table class="data-table">
                        <thead><tr><th>Year</th><th>Sem</th><th>Total</th><th>Paid</th><th>Pending</th><th>Status</th></tr></thead>
                        <tbody>
                            ${feesArr.length ? feesArr.map(f => `<tr>
                                <td>${f.academic_year}</td><td>${f.semester}</td>
                                <td>₹${Number(f.total_fee).toLocaleString('en-IN')}</td>
                                <td>₹${Number(f.paid_amount).toLocaleString('en-IN')}</td>
                                <td>₹${Number(f.pending_amount).toLocaleString('en-IN')}</td>
                                <td>${statusBadge(f.payment_status)}</td>
                            </tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:#94a3b8">No fee records</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>

            <!-- Timetable -->
            <div class="card">
                <div class="card-header"><h3><i class="fas fa-calendar-alt"></i> My Timetable</h3></div>
                <div class="table-wrapper">
                    <table class="data-table">
                        <thead><tr><th>Day</th><th>Lec</th><th>Subject</th><th>Teacher</th><th>Room</th><th>Time</th></tr></thead>
                        <tbody>
                            ${myTT.length ? myTT.map(t => `<tr>
                                <td>${t.day}</td><td>${t.lecture_number}</td><td>${t.subject_id}</td>
                                <td>${t.teacher_id}</td><td>${t.classroom}</td><td>${t.start_time}–${t.end_time}</td>
                            </tr>`).join('') : '<tr><td colspan="6" style="text-align:center;color:#94a3b8">No timetable entries</td></tr>'}
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }
};
