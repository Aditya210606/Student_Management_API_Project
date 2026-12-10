// Reusable UI primitives, SVG charts, skeleton loaders, modal, confirm, and toasts

export function esc(val) {
    if (val === null || val === undefined) return '';
    return String(val)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

export function fmtCurrency(val) {
    return '₹' + Number(val || 0).toLocaleString('en-IN');
}

export function fmtDate(d) {
    if (!d) return '—';
    try {
        return new Date(d).toLocaleDateString('en-IN', { year: 'numeric', month: 'short', day: 'numeric' });
    } catch {
        return esc(d);
    }
}

export function statusBadge(status) {
    const s = String(status || '').toLowerCase();
    let cls = 'badge-neutral';
    if (['active', 'paid', 'present', 'pass', 'true', 'verified'].includes(s)) cls = 'badge-success';
    else if (['partial', 'late', 'leave', 'pending'].includes(s)) cls = 'badge-warning';
    else if (['inactive', 'absent', 'fail', 'false', 'overdue'].includes(s)) cls = 'badge-danger';
    else if (['theory', 'practical', 'theory + practical'].includes(s)) cls = 'badge-indigo';
    return `<span class="badge ${cls}">${esc(status)}</span>`;
}

export const Toast = {
    show(message, type = 'info', duration = 3800) {
        const root = document.getElementById('toast-root');
        if (!root) return;
        const icons = {
            success: 'fa-circle-check',
            error: 'fa-circle-exclamation',
            warning: 'fa-triangle-exclamation',
            info: 'fa-circle-info',
        };
        const el = document.createElement('div');
        el.className = `toast ${type}`;
        el.innerHTML = `<i class="fas ${icons[type] || icons.info}"></i><div class="toast-msg">${esc(message)}</div>`;
        root.appendChild(el);
        setTimeout(() => {
            el.style.opacity = '0';
            el.style.transform = 'translateX(12px)';
            el.style.transition = 'opacity 0.2s, transform 0.2s';
            setTimeout(() => el.remove(), 220);
        }, duration);
    },
    success(msg) { this.show(msg, 'success'); },
    error(msg) { this.show(msg, 'error', 4800); },
    warning(msg) { this.show(msg, 'warning', 4200); },
    info(msg) { this.show(msg, 'info'); },
};

export const Modal = {
    open(title, bodyHtml, footerHtml = '') {
        document.getElementById('modal-title').textContent = title;
        document.getElementById('modal-body').innerHTML = bodyHtml;
        document.getElementById('modal-footer').innerHTML = footerHtml;
        document.getElementById('modal-root').classList.remove('hidden');
    },
    close() {
        document.getElementById('modal-root').classList.add('hidden');
        document.getElementById('modal-body').innerHTML = '';
        document.getElementById('modal-footer').innerHTML = '';
    },
};

export function confirmDialog({ title, message, confirmText = 'Confirm', tone = 'danger' }) {
    return new Promise((resolve) => {
        const root = document.getElementById('confirm-root');
        const okBtn = document.getElementById('confirm-ok-btn');
        const cancelBtn = document.getElementById('confirm-cancel-btn');
        const iconBox = document.getElementById('confirm-icon');

        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-message').textContent = message;
        okBtn.textContent = confirmText;
        okBtn.className = `btn btn-${tone}`;
        iconBox.style.background = tone === 'primary' ? 'var(--primary-soft)' : 'var(--danger-soft)';
        iconBox.style.color = tone === 'primary' ? 'var(--primary-text)' : 'var(--danger)';

        root.classList.remove('hidden');
        const cleanup = (val) => {
            root.classList.add('hidden');
            okBtn.onclick = null;
            cancelBtn.onclick = null;
            resolve(val);
        };
        okBtn.onclick = () => cleanup(true);
        cancelBtn.onclick = () => cleanup(false);
    });
}

export function dashboardSkeleton() {
    return `
        <div class="kpi-grid">
            ${Array(4).fill('<div class="skeleton skel-card"></div>').join('')}
        </div>
        <div class="grid-2">
            <div class="card card-body"><div class="skeleton" style="height:220px;"></div></div>
            <div class="card card-body"><div class="skeleton" style="height:220px;"></div></div>
        </div>
    `;
}

export function tableSkeleton(rows = 5) {
    return `<div class="card card-body">${Array(rows).fill('<div class="skeleton skel-row"></div>').join('')}</div>`;
}

export function emptyState(title, desc, icon = 'fa-inbox', actionHtml = '') {
    return `
        <div class="empty-state">
            <div class="empty-icon"><i class="fas ${icon}"></i></div>
            <h4>${esc(title)}</h4>
            <p>${esc(desc)}</p>
            ${actionHtml}
        </div>
    `;
}

export function animateCounters(container) {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    container.querySelectorAll('[data-count]').forEach((el) => {
        const target = Number(el.dataset.count);
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        if (Number.isNaN(target) || reduced) {
            el.textContent = `${prefix}${target.toLocaleString('en-IN')}${suffix}`;
            return;
        }
        const duration = 450;
        const start = performance.now();
        const isFloat = !Number.isInteger(target);
        function step(now) {
            const p = Math.min((now - start) / duration, 1);
            const eased = 1 - Math.pow(1 - p, 3);
            const cur = target * eased;
            el.textContent = isFloat
                ? `${prefix}${cur.toFixed(1)}${suffix}`
                : `${prefix}${Math.round(cur).toLocaleString('en-IN')}${suffix}`;
            if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
    });
}

export function bindChartTooltips(container) {
    const tip = document.getElementById('chart-tooltip');
    if (!tip) return;
    container.querySelectorAll('[data-tip]').forEach((node) => {
        node.addEventListener('mouseenter', () => {
            tip.textContent = node.dataset.tip;
            tip.classList.remove('hidden');
        });
        node.addEventListener('mousemove', (e) => {
            tip.style.left = `${e.clientX + 12}px`;
            tip.style.top = `${e.clientY - 28}px`;
        });
        node.addEventListener('mouseleave', () => tip.classList.add('hidden'));
    });
}

export function renderBarChart(items, { maxVal = null, color = '#4f46e5', unit = '' } = {}) {
    if (!items.length) return emptyState('No chart data', 'No records available yet to plot.', 'fa-chart-bar');
    const max = maxVal || Math.max(...items.map((i) => i.value), 1);
    const w = 440;
    const h = 210;
    const padL = 34;
    const padB = 34;
    const plotH = h - padB - 18;
    const slotW = (w - padL - 12) / items.length;
    const barW = Math.min(38, Math.max(14, slotW * 0.58));

    const bars = items.map((item, idx) => {
        const barH = Math.max(3, (item.value / max) * plotH);
        const x = padL + idx * slotW + (slotW - barW) / 2;
        const y = 18 + plotH - barH;
        const fill = item.color || color;
        const label = item.label.length > 9 ? item.label.slice(0, 8) + '…' : item.label;
        return `
            <g>
                <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${barW.toFixed(1)}" height="${barH.toFixed(1)}"
                    rx="5" fill="${fill}" opacity="0.92" style="cursor:pointer"
                    data-tip="${esc(item.fullLabel || item.label)}: ${esc(item.value)}${esc(unit)}" />
                <text x="${(x + barW / 2).toFixed(1)}" y="${(y - 5).toFixed(1)}" text-anchor="middle"
                    font-size="10.5" font-weight="600" fill="currentColor">${esc(item.value)}${esc(unit)}</text>
                <text x="${(x + barW / 2).toFixed(1)}" y="${h - 12}" text-anchor="middle"
                    font-size="10.5" fill="#64748b">${esc(label)}</text>
            </g>
        `;
    }).join('');

    return `
        <svg viewBox="0 0 ${w} ${h}" style="width:100%;max-height:225px;color:var(--text-primary)">
            <line x1="${padL}" y1="${18 + plotH}" x2="${w - 8}" y2="${18 + plotH}" stroke="var(--border)" />
            ${bars}
        </svg>
    `;
}

export function renderDonutChart(segments, centerLabel = '', centerSub = '') {
    const total = segments.reduce((s, x) => s + x.value, 0);
    if (!total) return emptyState('No distribution data', 'No records available to visualize.', 'fa-chart-pie');
    const r = 64;
    const cx = 86;
    const cy = 86;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    const arcs = segments.map((seg) => {
        const frac = seg.value / total;
        const len = frac * circ;
        const dash = `${len.toFixed(2)} ${(circ - len).toFixed(2)}`;
        const circle = `
            <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${seg.color}" stroke-width="18"
                stroke-dasharray="${dash}" stroke-dashoffset="${(-offset).toFixed(2)}"
                transform="rotate(-90 ${cx} ${cy})" style="cursor:pointer"
                data-tip="${esc(seg.label)}: ${seg.value} (${Math.round(frac * 100)}%)" />
        `;
        offset += len;
        return circle;
    }).join('');

    const legend = segments.map((seg) => `
        <span class="legend-item">
            <span class="legend-dot" style="background:${seg.color}"></span>
            <span>${esc(seg.label)}: <strong>${seg.value}</strong></span>
        </span>
    `).join('');

    return `
        <div style="display:flex;flex-direction:column;align-items:center;width:100%">
            <svg viewBox="0 0 172 172" style="width:168px;height:168px;">
                <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--bg-subtle)" stroke-width="18" />
                ${arcs}
                <text x="${cx}" y="${cy - 2}" text-anchor="middle" font-size="18" font-weight="700" fill="var(--text-primary)">${esc(centerLabel)}</text>
                <text x="${cx}" y="${cy + 15}" text-anchor="middle" font-size="10.5" fill="var(--text-muted)">${esc(centerSub)}</text>
            </svg>
            <div class="chart-legend">${legend}</div>
        </div>
    `;
}

export function renderWeeklyTimetableGrid(entries, { subjectMap = {}, teacherMap = {}, showActions = false } = {}) {
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const now = new Date();
    const todayName = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][now.getDay()];
    const curHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

    return `
        <div class="timetable-grid">
            ${days.map((day) => {
                const slots = entries
                    .filter((e) => e.day === day)
                    .sort((a, b) => a.lecture_number - b.lecture_number);
                const isToday = day === todayName;
                return `
                    <div class="tt-day-col ${isToday ? 'today' : ''}">
                        <div class="tt-day-header">
                            <span>${day}</span>
                            ${isToday ? '<span class="badge badge-indigo">Today</span>' : `<span class="muted">${slots.length}</span>`}
                        </div>
                        <div class="tt-slots">
                            ${slots.length ? slots.map((s) => {
                                const st = String(s.start_time || '').slice(0, 5);
                                const et = String(s.end_time || '').slice(0, 5);
                                const isLive = isToday && st && et && curHHMM >= st && curHHMM <= et;
                                const subName = subjectMap[s.subject_id]?.subject_name || s.subject_id;
                                const tInfo = teacherMap[s.teacher_id];
                                const tName = tInfo ? `${tInfo.first_name} ${tInfo.last_name}` : s.teacher_id;
                                return `
                                    <div class="tt-slot ${isLive ? 'live-now' : ''}">
                                        <div class="tt-slot-top">
                                            <span class="mono">Lec ${s.lecture_number} · ${esc(st)}–${esc(et)}</span>
                                            ${isLive ? '<span class="badge badge-success">Live</span>' : `<span class="badge badge-neutral">Sec ${esc(s.section)}</span>`}
                                        </div>
                                        <div class="tt-slot-subject">${esc(subName)}</div>
                                        <div class="tt-slot-meta">
                                            <span><i class="fas fa-user"></i> ${esc(tName)}</span>
                                            <span><i class="fas fa-door-open"></i> ${esc(s.classroom)}</span>
                                        </div>
                                        ${showActions ? `
                                            <div class="row-actions" style="margin-top:8px;">
                                                <button type="button" class="btn btn-xs btn-secondary" data-tt-edit="${esc(s.timetable_id)}"><i class="fas fa-pen"></i></button>
                                                <button type="button" class="btn btn-xs btn-danger-soft" data-tt-del="${esc(s.timetable_id)}"><i class="fas fa-trash"></i></button>
                                            </div>
                                        ` : ''}
                                    </div>
                                `;
                            }).join('') : '<div class="muted" style="font-size:12.5px;padding:12px 4px;text-align:center;">No lectures scheduled</div>'}
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

export function formField(name, label, type = 'text', value = '', opts = {}) {
    const id = `f_${name}`;
    const req = opts.required ? 'required' : '';
    const dis = opts.disabled ? 'disabled' : '';
    const min = opts.min !== undefined ? `min="${opts.min}"` : '';
    const max = opts.max !== undefined ? `max="${opts.max}"` : '';
    const step = opts.step !== undefined ? `step="${opts.step}"` : '';
    const maxLen = opts.maxlength !== undefined ? `maxlength="${opts.maxlength}"` : '';
    const placeholder = opts.placeholder ? `placeholder="${esc(opts.placeholder)}"` : '';
    const val = value !== null && value !== undefined ? value : '';

    if (type === 'select') {
        const options = (opts.choices || []).map((c) => {
            const cVal = typeof c === 'object' ? c.value : c;
            const cLbl = typeof c === 'object' ? c.label : c;
            const sel = String(val) === String(cVal) ? 'selected' : '';
            return `<option value="${esc(cVal)}" ${sel}>${esc(cLbl)}</option>`;
        }).join('');
        return `
            <div class="field">
                <label for="${id}">${esc(label)}${opts.required ? ' *' : ''}</label>
                <select id="${id}" name="${esc(name)}" ${req} ${dis}>
                    ${opts.blank !== false ? '<option value="">Select…</option>' : ''}
                    ${options}
                </select>
            </div>
        `;
    }
    return `
        <div class="field">
            <label for="${id}">${esc(label)}${opts.required ? ' *' : ''}</label>
            <input id="${id}" name="${esc(name)}" type="${esc(type)}" value="${esc(val)}" ${req} ${dis} ${min} ${max} ${step} ${maxLen} ${placeholder} />
        </div>
    `;
}

export function collectFormData(formEl, numericFields = [], boolFields = []) {
    const fd = new FormData(formEl);
    const out = {};
    for (const [k, raw] of fd.entries()) {
        if (raw === '') continue;
        if (numericFields.includes(k)) out[k] = Number(raw);
        else if (boolFields.includes(k)) out[k] = raw === 'true';
        else out[k] = raw;
    }
    return out;
}
