// ═══════════════════════════════════════════════════════════════════
// ui.js — Toast notifications, modal helpers, rendering utilities
// ═══════════════════════════════════════════════════════════════════

const Toast = {
    show(message, type = 'info') {
        const container = document.getElementById('toast-container');
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        const icons = { success: 'check-circle', error: 'exclamation-circle', warning: 'exclamation-triangle', info: 'info-circle' };
        el.innerHTML = `<i class="fas fa-${icons[type] || 'info-circle'}"></i> ${message}`;
        container.appendChild(el);
        setTimeout(() => { el.style.opacity = '0'; setTimeout(() => el.remove(), 300); }, 3500);
    },
    success(m) { this.show(m, 'success'); },
    error(m)   { this.show(m, 'error'); },
    warning(m) { this.show(m, 'warning'); },
    info(m)    { this.show(m, 'info'); },
};

const Modal = {
    open(title, bodyHtml, footerHtml = '') {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = bodyHtml;
        document.getElementById('modal-footer').innerHTML = footerHtml;
        document.getElementById('modal-overlay').classList.remove('hidden');
    },
    close() {
        document.getElementById('modal-overlay').classList.remove('hidden');
        document.getElementById('modal-overlay').classList.add('hidden');
    }
};

// Close modal events
document.getElementById('modal-close').addEventListener('click', Modal.close);
document.getElementById('modal-overlay').addEventListener('click', e => {
    if (e.target === e.currentTarget) Modal.close();
});

/** Build an HTML form field */
function formField(name, label, type = 'text', value = '', options = {}) {
    const id = `field-${name}`;
    let input;

    if (type === 'select' && options.choices) {
        const opts = options.choices.map(c =>
            `<option value="${c}" ${c === value ? 'selected' : ''}>${c}</option>`
        ).join('');
        input = `<select id="${id}" name="${name}" ${options.required ? 'required' : ''}><option value="">-- Select --</option>${opts}</select>`;
    } else if (type === 'textarea') {
        input = `<textarea id="${id}" name="${name}" rows="3" ${options.required ? 'required' : ''}>${value}</textarea>`;
    } else {
        const step = type === 'number' && options.step ? `step="${options.step}"` : '';
        input = `<input type="${type}" id="${id}" name="${name}" value="${value || ''}" ${options.required ? 'required' : ''} ${options.min !== undefined ? `min="${options.min}"` : ''} ${options.max !== undefined ? `max="${options.max}"` : ''} ${step} ${options.maxlength ? `maxlength="${options.maxlength}"` : ''}>`;
    }

    return `<div class="form-group"><label for="${id}">${label}</label>${input}</div>`;
}

/** Collect all form fields from the modal into an object */
function collectForm(formEl) {
    const data = {};
    formEl.querySelectorAll('input, select, textarea').forEach(el => {
        if (!el.name) return;
        let val = el.value.trim();
        if (el.type === 'number' && val !== '') val = Number(val);
        if (val !== '' && val !== undefined) data[el.name] = val;
    });
    return data;
}

/** Status badge helper */
function statusBadge(val) {
    if (!val) return '';
    const cls = val.toLowerCase().replace(/\s/g, '-');
    return `<span class="status-badge status-${cls}">${val}</span>`;
}

/** Format date */
function fmtDate(d) { return d ? new Date(d).toLocaleDateString('en-IN') : '—'; }

/** Render loading spinner */
function spinnerHtml() { return '<div class="spinner"></div>'; }

/** Render empty state */
function emptyHtml(msg = 'No records found') {
    return `<div class="empty-state"><i class="fas fa-inbox"></i><p>${msg}</p></div>`;
}
