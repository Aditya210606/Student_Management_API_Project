// ═══════════════════════════════════════════════════════════════════
// modules.js — CRUD module renderers for each entity
// Each module: { renderTable(data), renderForm(item), fields }
// ═══════════════════════════════════════════════════════════════════

const Modules = {

    // ─────────────────── STUDENTS ───────────────────
    students: {
        label: 'Students',
        icon: 'fa-user-graduate',
        endpoint: '/students',
        idField: 'student_id',
        searchEndpoint: '/students/search',
        canCreate: (role) => true,
        canEdit: (role) => role === 'admin',
        canDelete: (role) => role === 'admin',

        columns: ['ID', 'Name', 'Email', 'Dept', 'Year', 'Sem', 'CGPA', 'Status', 'Actions'],

        renderRow(s, role) {
            return `<tr>
                <td>${s.student_id}</td>
                <td><strong>${s.first_name} ${s.last_name}</strong></td>
                <td>${s.email}</td>
                <td>${s.department_id}</td>
                <td>${s.year}</td>
                <td>${s.semester}</td>
                <td><strong>${s.cgpa}</strong></td>
                <td>${statusBadge(s.is_active !== false ? 'Active' : 'Inactive')}</td>
                <td>${this.actionBtns(s.student_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            let html = `<button class="btn btn-xs btn-info" onclick="viewRecord('students','${id}')"><i class="fas fa-eye"></i></button> `;
            if (role === 'admin') {
                html += `<button class="btn btn-xs btn-warning" onclick="editRecord('students','${id}')"><i class="fas fa-edit"></i></button> `;
                html += `<button class="btn btn-xs btn-danger" onclick="deleteRecord('students','${id}')"><i class="fas fa-trash"></i></button>`;
            }
            return html;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('student_id', 'Student ID', 'text', item.student_id, { required: true, maxlength: 5 })}
                    ${formField('email', 'Email', 'email', item.email, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('first_name', 'First Name', 'text', item.first_name, { required: true })}
                    ${formField('last_name', 'Last Name', 'text', item.last_name, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('phone_number', 'Phone', 'text', item.phone_number, { required: true, maxlength: 10 })}
                    ${formField('password', 'Password', 'password', '', { required: !item.student_id })}
                </div>
                <div class="form-row">
                    ${formField('age', 'Age', 'number', item.age, { required: true, min: 17, max: 30 })}
                    ${formField('gender', 'Gender', 'select', item.gender, { required: true, choices: ['Male', 'Female', 'other'] })}
                </div>
                <div class="form-row">
                    ${formField('date_of_birth', 'Date of Birth', 'date', item.date_of_birth, { required: true })}
                    ${formField('city', 'City', 'text', item.city, { required: true })}
                </div>
                ${formField('address', 'Address', 'text', item.address, { required: true })}
                <div class="form-row">
                    ${formField('department_id', 'Department ID', 'text', item.department_id, { required: true })}
                    ${formField('year', 'Year', 'select', item.year?.toString(), { required: true, choices: ['1','2','3','4'] })}
                </div>
                <div class="form-row">
                    ${formField('semester', 'Semester', 'number', item.semester, { required: true, min: 1, max: 8 })}
                    ${formField('admission_year', 'Admission Year', 'number', item.admission_year, { required: true })}
                </div>
                ${formField('cgpa', 'CGPA', 'number', item.cgpa, { required: true, min: 0, max: 10, step: '0.1' })}
            `;
        }
    },

    // ─────────────────── TEACHERS ───────────────────
    teachers: {
        label: 'Teachers',
        icon: 'fa-chalkboard-teacher',
        endpoint: '/teachers',
        idField: 'teacher_id',
        searchEndpoint: '/teachers/search',
        canCreate: (role) => role === 'admin',
        canEdit: (role) => role === 'admin',
        canDelete: (role) => role === 'admin',

        columns: ['ID', 'Name', 'Email', 'Dept', 'Designation', 'Exp', 'Salary', 'Actions'],

        renderRow(t, role) {
            return `<tr>
                <td>${t.teacher_id}</td>
                <td><strong>${t.first_name} ${t.last_name}</strong></td>
                <td>${t.email}</td>
                <td>${t.department_id}</td>
                <td>${t.designation}</td>
                <td>${t.experience} yrs</td>
                <td>₹${Number(t.salary).toLocaleString('en-IN')}</td>
                <td>${this.actionBtns(t.teacher_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            let html = `<button class="btn btn-xs btn-info" onclick="viewRecord('teachers','${id}')"><i class="fas fa-eye"></i></button> `;
            if (role === 'admin') {
                html += `<button class="btn btn-xs btn-warning" onclick="editRecord('teachers','${id}')"><i class="fas fa-edit"></i></button> `;
                html += `<button class="btn btn-xs btn-danger" onclick="deleteRecord('teachers','${id}')"><i class="fas fa-trash"></i></button>`;
            }
            return html;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('teacher_id', 'Teacher ID', 'text', item.teacher_id, { required: true, maxlength: 5 })}
                    ${formField('email', 'Email', 'email', item.email, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('first_name', 'First Name', 'text', item.first_name, { required: true })}
                    ${formField('last_name', 'Last Name', 'text', item.last_name, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('phone_number', 'Phone', 'text', item.phone_number, { required: true, maxlength: 10 })}
                    ${formField('password_hash', 'Password', 'password', '', { required: !item.teacher_id })}
                </div>
                <div class="form-row">
                    ${formField('age', 'Age', 'number', item.age, { required: true, min: 22, max: 70 })}
                    ${formField('gender', 'Gender', 'select', item.gender, { required: true, choices: ['Male', 'Female', 'Other'] })}
                </div>
                <div class="form-row">
                    ${formField('date_of_birth', 'Date of Birth', 'date', item.date_of_birth, { required: true })}
                    ${formField('city', 'City', 'text', item.city, { required: true })}
                </div>
                ${formField('address', 'Address', 'text', item.address, { required: true })}
                <div class="form-row">
                    ${formField('department_id', 'Department ID', 'text', item.department_id, { required: true })}
                    ${formField('designation', 'Designation', 'select', item.designation, { required: true, choices: ['Assistant Professor', 'Associate Professor', 'Professor', 'Head of Department', 'Dean', 'Principal'] })}
                </div>
                <div class="form-row">
                    ${formField('qualification', 'Qualification', 'select', item.qualification, { required: true, choices: ['B.E', 'B.Tech', 'M.E', 'M.Tech', 'M.Sc', 'PhD'] })}
                    ${formField('experience', 'Experience (yrs)', 'number', item.experience, { required: true, min: 0, max: 50 })}
                </div>
                <div class="form-row">
                    ${formField('salary', 'Salary', 'number', item.salary, { required: true, min: 10000, max: 1000000 })}
                    ${formField('date_of_joining', 'Date of Joining', 'date', item.date_of_joining, { required: true })}
                </div>
            `;
        }
    },

    // ─────────────────── DEPARTMENTS ───────────────────
    departments: {
        label: 'Departments',
        icon: 'fa-building',
        endpoint: '/departments',
        idField: 'department_id',
        searchEndpoint: '/departments/search',
        canCreate: (role) => role === 'admin',
        canEdit: (role) => role === 'admin',
        canDelete: (role) => role === 'admin',

        columns: ['ID', 'Name', 'Code', 'HOD', 'Building', 'Floor', 'Est.', 'Status', 'Actions'],

        renderRow(d, role) {
            return `<tr>
                <td>${d.department_id}</td>
                <td><strong>${d.department_name}</strong></td>
                <td>${d.department_code}</td>
                <td>${d.hod_name}</td>
                <td>${d.building}</td>
                <td>${d.floor}</td>
                <td>${d.established_year}</td>
                <td>${statusBadge(d.is_active ? 'Active' : 'Inactive')}</td>
                <td>${this.actionBtns(d.department_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            let html = `<button class="btn btn-xs btn-info" onclick="viewRecord('departments','${id}')"><i class="fas fa-eye"></i></button> `;
            if (role === 'admin') {
                html += `<button class="btn btn-xs btn-warning" onclick="editRecord('departments','${id}')"><i class="fas fa-edit"></i></button> `;
                html += `<button class="btn btn-xs btn-danger" onclick="deleteRecord('departments','${id}')"><i class="fas fa-trash"></i></button>`;
            }
            return html;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('department_id', 'Department ID', 'text', item.department_id, { required: true, maxlength: 5 })}
                    ${formField('department_code', 'Code', 'text', item.department_code, { required: true })}
                </div>
                ${formField('department_name', 'Department Name', 'text', item.department_name, { required: true })}
                <div class="form-row">
                    ${formField('hod_id', 'HOD ID', 'text', item.hod_id, { required: true })}
                    ${formField('hod_name', 'HOD Name', 'text', item.hod_name, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('building', 'Building', 'text', item.building, { required: true })}
                    ${formField('floor', 'Floor', 'number', item.floor, { required: true, min: 0, max: 20 })}
                </div>
                <div class="form-row">
                    ${formField('office_room', 'Office Room', 'text', item.office_room, { required: true })}
                    ${formField('office_email', 'Office Email', 'email', item.office_email, { required: true })}
                </div>
                ${formField('office_phone', 'Office Phone', 'text', item.office_phone, { required: true, maxlength: 10 })}
                ${formField('description', 'Description', 'textarea', item.description, { required: true })}
                ${formField('established_year', 'Established Year', 'number', item.established_year, { required: true, min: 1950, max: 2100 })}
            `;
        }
    },

    // ─────────────────── SUBJECTS ───────────────────
    subjects: {
        label: 'Subjects',
        icon: 'fa-book',
        endpoint: '/subjects',
        idField: 'subject_id',
        searchEndpoint: '/subjects/search',
        canCreate: (role) => role === 'admin',
        canEdit: (role) => role === 'admin',
        canDelete: (role) => role === 'admin',
        createAsList: true,

        columns: ['ID', 'Name', 'Code', 'Dept', 'Sem', 'Credits', 'Type', 'Teacher', 'Actions'],

        renderRow(s, role) {
            return `<tr>
                <td>${s.subject_id}</td>
                <td><strong>${s.subject_name}</strong></td>
                <td>${s.subject_code}</td>
                <td>${s.department_id}</td>
                <td>${s.semester}</td>
                <td>${s.credits}</td>
                <td>${s.subject_type}</td>
                <td>${s.teacher_id}</td>
                <td>${this.actionBtns(s.subject_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            let html = `<button class="btn btn-xs btn-info" onclick="viewRecord('subjects','${id}')"><i class="fas fa-eye"></i></button> `;
            if (role === 'admin') {
                html += `<button class="btn btn-xs btn-warning" onclick="editRecord('subjects','${id}')"><i class="fas fa-edit"></i></button> `;
                html += `<button class="btn btn-xs btn-danger" onclick="deleteRecord('subjects','${id}')"><i class="fas fa-trash"></i></button>`;
            }
            return html;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('subject_id', 'Subject ID', 'text', item.subject_id, { required: true, maxlength: 5 })}
                    ${formField('subject_code', 'Subject Code', 'text', item.subject_code, { required: true })}
                </div>
                ${formField('subject_name', 'Subject Name', 'text', item.subject_name, { required: true })}
                <div class="form-row">
                    ${formField('department_id', 'Department ID', 'text', item.department_id, { required: true })}
                    ${formField('teacher_id', 'Teacher ID', 'text', item.teacher_id, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('semester', 'Semester', 'number', item.semester, { required: true, min: 1, max: 8 })}
                    ${formField('credits', 'Credits', 'number', item.credits, { required: true, min: 1, max: 10 })}
                </div>
                ${formField('subject_type', 'Type', 'select', item.subject_type, { required: true, choices: ['Theory', 'Practical', 'Theory + Practical'] })}
                ${formField('description', 'Description', 'textarea', item.description, { required: true })}
            `;
        }
    },

    // ─────────────────── ATTENDANCE ───────────────────
    attendance: {
        label: 'Attendance',
        icon: 'fa-clipboard-check',
        endpoint: '/attendance',
        idField: 'attendance_id',
        searchEndpoint: '/attendance/search',
        canCreate: (role) => role === 'teacher' || role === 'admin',
        canEdit: (role) => role === 'teacher' || role === 'admin',
        canDelete: (role) => role === 'admin',

        columns: ['ID', 'Student', 'Subject', 'Teacher', 'Date', 'Lec', 'Status', 'Actions'],

        renderRow(a, role) {
            return `<tr>
                <td>${a.attendance_id}</td>
                <td>${a.student_id}</td>
                <td>${a.subject_id}</td>
                <td>${a.teacher_id}</td>
                <td>${fmtDate(a.attendance_date)}</td>
                <td>${a.lecture_number}</td>
                <td>${statusBadge(a.status)}</td>
                <td>${this.actionBtns(a.attendance_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            let html = `<button class="btn btn-xs btn-info" onclick="viewRecord('attendance','${id}')"><i class="fas fa-eye"></i></button> `;
            if (role === 'teacher' || role === 'admin') {
                html += `<button class="btn btn-xs btn-warning" onclick="editRecord('attendance','${id}')"><i class="fas fa-edit"></i></button> `;
            }
            if (role === 'admin') {
                html += `<button class="btn btn-xs btn-danger" onclick="deleteRecord('attendance','${id}')"><i class="fas fa-trash"></i></button>`;
            }
            return html;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('attendance_id', 'Attendance ID', 'text', item.attendance_id, { required: true })}
                    ${formField('student_id', 'Student ID', 'text', item.student_id, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('subject_id', 'Subject ID', 'text', item.subject_id, { required: true })}
                    ${formField('teacher_id', 'Teacher ID', 'text', item.teacher_id, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('attendance_date', 'Date', 'date', item.attendance_date, { required: true })}
                    ${formField('lecture_number', 'Lecture #', 'number', item.lecture_number, { required: true, min: 1, max: 8 })}
                </div>
                ${formField('status', 'Status', 'select', item.status, { required: true, choices: ['Present', 'Absent', 'Late', 'Leave'] })}
                ${formField('remarks', 'Remarks', 'text', item.remarks)}
            `;
        }
    },

    // ─────────────────── MARKS ───────────────────
    marks: {
        label: 'Marks',
        icon: 'fa-star',
        endpoint: '/marks',
        idField: 'mark_id',
        searchEndpoint: '/marks/search',
        canCreate: (role) => role === 'teacher' || role === 'admin',
        canEdit: (role) => role === 'teacher' || role === 'admin',
        canDelete: (role) => role === 'admin',

        columns: ['ID', 'Student', 'Subject', 'Internal', 'External', 'Practical', 'Total', 'Grade', 'Result', 'Actions'],

        renderRow(m, role) {
            return `<tr>
                <td>${m.mark_id}</td>
                <td>${m.student_id}</td>
                <td>${m.subject_id}</td>
                <td>${m.internal_marks}</td>
                <td>${m.external_marks}</td>
                <td>${m.practical_marks || 0}</td>
                <td><strong>${m.total_marks}</strong></td>
                <td><strong>${m.grade}</strong></td>
                <td>${statusBadge(m.result)}</td>
                <td>${this.actionBtns(m.mark_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            let html = `<button class="btn btn-xs btn-info" onclick="viewRecord('marks','${id}')"><i class="fas fa-eye"></i></button> `;
            if (role === 'teacher' || role === 'admin') {
                html += `<button class="btn btn-xs btn-warning" onclick="editRecord('marks','${id}')"><i class="fas fa-edit"></i></button> `;
            }
            if (role === 'admin') {
                html += `<button class="btn btn-xs btn-danger" onclick="deleteRecord('marks','${id}')"><i class="fas fa-trash"></i></button>`;
            }
            return html;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('mark_id', 'Mark ID', 'text', item.mark_id, { required: true })}
                    ${formField('student_id', 'Student ID', 'text', item.student_id, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('subject_id', 'Subject ID', 'text', item.subject_id, { required: true })}
                    ${formField('teacher_id', 'Teacher ID', 'text', item.teacher_id, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('internal_marks', 'Internal (0-30)', 'number', item.internal_marks, { required: true, min: 0, max: 30 })}
                    ${formField('external_marks', 'External (0-70)', 'number', item.external_marks, { required: true, min: 0, max: 70 })}
                </div>
                <div class="form-row">
                    ${formField('practical_marks', 'Practical (0-50)', 'number', item.practical_marks || 0, { min: 0, max: 50 })}
                    ${formField('total_marks', 'Total (0-150)', 'number', item.total_marks, { required: true, min: 0, max: 150 })}
                </div>
                <div class="form-row">
                    ${formField('grade', 'Grade', 'select', item.grade, { required: true, choices: ['O', 'A+', 'A', 'B+', 'B', 'C', 'F'] })}
                    ${formField('result', 'Result', 'select', item.result, { required: true, choices: ['Pass', 'Fail'] })}
                </div>
                ${formField('remarks', 'Remarks', 'text', item.remarks)}
            `;
        }
    },

    // ─────────────────── FEES ───────────────────
    fees: {
        label: 'Fees',
        icon: 'fa-indian-rupee-sign',
        endpoint: '/fees',
        idField: 'fee_id',
        searchEndpoint: '/fees/search',
        canCreate: (role) => role === 'admin',
        canEdit: (role) => role === 'admin',
        canDelete: (role) => role === 'admin',

        columns: ['ID', 'Student', 'Year', 'Sem', 'Total', 'Paid', 'Pending', 'Status', 'Method', 'Actions'],

        renderRow(f, role) {
            return `<tr>
                <td>${f.fee_id}</td>
                <td>${f.student_id}</td>
                <td>${f.academic_year}</td>
                <td>${f.semester}</td>
                <td>₹${Number(f.total_fee).toLocaleString('en-IN')}</td>
                <td>₹${Number(f.paid_amount).toLocaleString('en-IN')}</td>
                <td>₹${Number(f.pending_amount).toLocaleString('en-IN')}</td>
                <td>${statusBadge(f.payment_status)}</td>
                <td>${f.payment_method}</td>
                <td>${this.actionBtns(f.fee_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            let html = `<button class="btn btn-xs btn-info" onclick="viewRecord('fees','${id}')"><i class="fas fa-eye"></i></button> `;
            if (role === 'admin') {
                html += `<button class="btn btn-xs btn-warning" onclick="editRecord('fees','${id}')"><i class="fas fa-edit"></i></button> `;
                html += `<button class="btn btn-xs btn-danger" onclick="deleteRecord('fees','${id}')"><i class="fas fa-trash"></i></button>`;
            }
            return html;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('fee_id', 'Fee ID', 'text', item.fee_id, { required: true })}
                    ${formField('student_id', 'Student ID', 'text', item.student_id, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('academic_year', 'Academic Year', 'text', item.academic_year, { required: true })}
                    ${formField('semester', 'Semester', 'number', item.semester, { required: true, min: 1, max: 8 })}
                </div>
                <div class="form-row">
                    ${formField('tuition_fee', 'Tuition Fee', 'number', item.tuition_fee, { required: true, min: 0 })}
                    ${formField('library_fee', 'Library Fee', 'number', item.library_fee || 0, { min: 0 })}
                </div>
                <div class="form-row">
                    ${formField('exam_fee', 'Exam Fee', 'number', item.exam_fee || 0, { min: 0 })}
                    ${formField('hostel_fee', 'Hostel Fee', 'number', item.hostel_fee || 0, { min: 0 })}
                </div>
                <div class="form-row">
                    ${formField('transport_fee', 'Transport Fee', 'number', item.transport_fee || 0, { min: 0 })}
                    ${formField('other_fee', 'Other Fee', 'number', item.other_fee || 0, { min: 0 })}
                </div>
                <div class="form-row">
                    ${formField('total_fee', 'Total Fee', 'number', item.total_fee, { required: true, min: 0 })}
                    ${formField('paid_amount', 'Paid Amount', 'number', item.paid_amount, { required: true, min: 0 })}
                </div>
                <div class="form-row">
                    ${formField('pending_amount', 'Pending Amount', 'number', item.pending_amount, { required: true, min: 0 })}
                    ${formField('payment_status', 'Status', 'select', item.payment_status, { required: true, choices: ['Paid', 'Partial', 'Pending'] })}
                </div>
                <div class="form-row">
                    ${formField('payment_method', 'Method', 'select', item.payment_method, { required: true, choices: ['Cash', 'UPI', 'Card', 'Net Banking'] })}
                    ${formField('payment_date', 'Payment Date', 'date', item.payment_date)}
                </div>
                ${formField('transaction_id', 'Transaction ID', 'text', item.transaction_id)}
                ${formField('remarks', 'Remarks', 'text', item.remarks)}
            `;
        }
    },

    // ─────────────────── TIMETABLE ───────────────────
    timetable: {
        label: 'Timetable',
        icon: 'fa-calendar-alt',
        endpoint: '/timetable',
        idField: 'timetable_id',
        searchEndpoint: '/timetable/search',
        canCreate: (role) => role === 'admin',
        canEdit: (role) => role === 'admin',
        canDelete: (role) => role === 'admin',

        columns: ['ID', 'Dept', 'Sem', 'Sec', 'Subject', 'Teacher', 'Day', 'Lec', 'Time', 'Room', 'Actions'],

        renderRow(t, role) {
            return `<tr>
                <td>${t.timetable_id}</td>
                <td>${t.department_id}</td>
                <td>${t.semester}</td>
                <td>${t.section}</td>
                <td>${t.subject_id}</td>
                <td>${t.teacher_id}</td>
                <td>${t.day}</td>
                <td>${t.lecture_number}</td>
                <td>${t.start_time}–${t.end_time}</td>
                <td>${t.classroom}</td>
                <td>${this.actionBtns(t.timetable_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            let html = `<button class="btn btn-xs btn-info" onclick="viewRecord('timetable','${id}')"><i class="fas fa-eye"></i></button> `;
            if (role === 'admin') {
                html += `<button class="btn btn-xs btn-warning" onclick="editRecord('timetable','${id}')"><i class="fas fa-edit"></i></button> `;
                html += `<button class="btn btn-xs btn-danger" onclick="deleteRecord('timetable','${id}')"><i class="fas fa-trash"></i></button>`;
            }
            return html;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('timetable_id', 'Timetable ID', 'text', item.timetable_id, { required: true })}
                    ${formField('department_id', 'Department ID', 'text', item.department_id, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('semester', 'Semester', 'number', item.semester, { required: true, min: 1, max: 8 })}
                    ${formField('section', 'Section', 'select', item.section, { required: true, choices: ['A', 'B', 'C'] })}
                </div>
                <div class="form-row">
                    ${formField('subject_id', 'Subject ID', 'text', item.subject_id, { required: true })}
                    ${formField('teacher_id', 'Teacher ID', 'text', item.teacher_id, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('day', 'Day', 'select', item.day, { required: true, choices: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] })}
                    ${formField('lecture_number', 'Lecture #', 'number', item.lecture_number, { required: true, min: 1, max: 8 })}
                </div>
                <div class="form-row">
                    ${formField('start_time', 'Start Time', 'time', item.start_time, { required: true })}
                    ${formField('end_time', 'End Time', 'time', item.end_time, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('classroom', 'Classroom', 'text', item.classroom, { required: true })}
                    ${formField('academic_year', 'Academic Year', 'text', item.academic_year, { required: true })}
                </div>
            `;
        }
    },

    // ─────────────────── ADMINS ───────────────────
    admins: {
        label: 'Admins',
        icon: 'fa-shield-halved',
        endpoint: '/admin',
        idField: 'admin_id',
        searchEndpoint: '/admin/search',
        canCreate: (role) => role === 'admin',
        canEdit: (role) => role === 'admin',
        canDelete: (role) => role === 'admin',

        columns: ['ID', 'Name', 'Email', 'Phone', 'Role', 'Joined', 'Status', 'Actions'],

        renderRow(a, role) {
            return `<tr>
                <td>${a.admin_id}</td>
                <td><strong>${a.first_name} ${a.last_name}</strong></td>
                <td>${a.email}</td>
                <td>${a.phone_number}</td>
                <td>${a.role}</td>
                <td>${fmtDate(a.date_of_joining)}</td>
                <td>${statusBadge(a.is_active ? 'Active' : 'Inactive')}</td>
                <td>${this.actionBtns(a.admin_id, role)}</td>
            </tr>`;
        },

        actionBtns(id, role) {
            return `
                <button class="btn btn-xs btn-info" onclick="viewRecord('admins','${id}')"><i class="fas fa-eye"></i></button>
                <button class="btn btn-xs btn-warning" onclick="editRecord('admins','${id}')"><i class="fas fa-edit"></i></button>
                <button class="btn btn-xs btn-danger" onclick="deleteRecord('admins','${id}')"><i class="fas fa-trash"></i></button>
            `;
        },

        formFields(item = {}) {
            return `
                <div class="form-row">
                    ${formField('admin_id', 'Admin ID', 'text', item.admin_id, { required: true, maxlength: 5 })}
                    ${formField('email', 'Email', 'email', item.email, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('first_name', 'First Name', 'text', item.first_name, { required: true })}
                    ${formField('last_name', 'Last Name', 'text', item.last_name, { required: true })}
                </div>
                <div class="form-row">
                    ${formField('phone_number', 'Phone', 'text', item.phone_number, { required: true, maxlength: 10 })}
                    ${formField('password', 'Password', 'password', '', { required: !item.admin_id })}
                </div>
                <div class="form-row">
                    ${formField('role', 'Role', 'select', item.role, { required: true, choices: ['Super Admin', 'Admin', 'Academic Admin', 'Accounts Admin'] })}
                    ${formField('date_of_joining', 'Date of Joining', 'date', item.date_of_joining, { required: true })}
                </div>
            `;
        }
    },
};
