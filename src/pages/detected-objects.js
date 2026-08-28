/**
 * NUEMCS — Detected Objects Page
 */
import store from '../store.js';
import { TARGET_STATUS, TARGET_STATUS_LABELS } from '../utils/constants.js';
import { formatDepth, formatDistance, formatSize, formatTime, timeAgo } from '../utils/helpers.js';

let _unsubscribes = [];
let _filters = { status: '', priority: '', category: '', search: '' };
let _sortCol = 'targetId';
let _sortAsc = true;
let _page = 0;
const PAGE_SIZE = 15;

function getStatusBadgeClass(status) {
  const m = { DETECTED:'badge-detected',PENDING_REVIEW:'badge-pending',VERIFIED:'badge-verified',ASSIGNED:'badge-assigned',IN_PROGRESS:'badge-in-progress',COLLECTED:'badge-collected',RESCAN_REQUIRED:'badge-rescan',VERIFIED_CLEAN:'badge-clean',REQUIRES_FURTHER_ACTION:'badge-action-required',REJECTED:'badge-rejected' };
  return m[status] || '';
}

export default {
  mount(container) {
    container.className = 'main-content';
    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left">
          <h1 class="page-title">Detected Objects</h1>
          <p class="page-subtitle">All sonar-detected targets with filtering, sorting, and detail access</p>
        </div>
      </div>
      <div class="card">
        <div class="card-header" style="flex-wrap:wrap;gap:var(--sp-2);">
          <div class="form-search" style="width:240px;">
            <svg class="search-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input class="form-input form-input-sm" id="obj-search" placeholder="Search ID, type..." style="padding-left:var(--sp-8);" />
          </div>
          <select class="form-select form-input-sm" id="obj-filter-status" style="width:160px;">
            <option value="">All Status</option>
            ${Object.entries(TARGET_STATUS_LABELS).map(([k,v]) => `<option value="${k}">${v}</option>`).join('')}
          </select>
          <select class="form-select form-input-sm" id="obj-filter-priority" style="width:130px;">
            <option value="">All Priority</option>
            <option value="CRITICAL">Critical</option><option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option>
          </select>
          <span style="margin-left:auto;font-size:0.72rem;color:var(--grey-400);" id="obj-count"></span>
        </div>
        <div class="data-table-wrapper" style="max-height:calc(100vh - 280px);overflow-y:auto;">
          <table class="data-table" id="obj-table">
            <thead><tr>
              <th data-col="targetId" class="sorted">ID ▲</th>
              <th data-col="category">Type</th>
              <th data-col="depth">Depth</th>
              <th data-col="estimatedSize">Size</th>
              <th data-col="environmentalRisk">Risk</th>
              <th data-col="priority">Priority</th>
              <th data-col="confidence">Conf.</th>
              <th data-col="assignedTeam">Team</th>
              <th data-col="status">Status</th>
              <th>Action</th>
            </tr></thead>
            <tbody id="obj-tbody"></tbody>
          </table>
        </div>
        <div class="table-pagination" id="obj-pagination"></div>
      </div>
      <div id="obj-detail-panel" class="split-panel" style="display:none;position:fixed;top:0;right:0;bottom:0;z-index:300;box-shadow:var(--shadow-xl);"></div>
    `;

    renderTable();

    // Filters
    container.querySelector('#obj-search').addEventListener('input', e => { _filters.search = e.target.value.toLowerCase(); _page = 0; renderTable(); });
    container.querySelector('#obj-filter-status').addEventListener('change', e => { _filters.status = e.target.value; _page = 0; renderTable(); });
    container.querySelector('#obj-filter-priority').addEventListener('change', e => { _filters.priority = e.target.value; _page = 0; renderTable(); });

    // Sort
    container.querySelectorAll('.data-table thead th[data-col]').forEach(th => {
      th.addEventListener('click', () => {
        const col = th.dataset.col;
        if (_sortCol === col) _sortAsc = !_sortAsc;
        else { _sortCol = col; _sortAsc = true; }
        renderTable();
      });
    });

    const u1 = store.on('targets', () => renderTable());
    _unsubscribes.push(u1);
  },
  unmount() { _unsubscribes.forEach(u => u()); _unsubscribes = []; }
};

function getFiltered() {
  let targets = store.get('targets') || [];
  if (_filters.status) targets = targets.filter(t => t.status === _filters.status);
  if (_filters.priority) targets = targets.filter(t => t.priority === _filters.priority);
  if (_filters.search) targets = targets.filter(t =>
    t.targetId.toLowerCase().includes(_filters.search) ||
    t.category.toLowerCase().includes(_filters.search) ||
    (t.assignedTeam || '').toLowerCase().includes(_filters.search)
  );
  // Sort
  targets.sort((a, b) => {
    let va = a[_sortCol], vb = b[_sortCol];
    if (typeof va === 'object' && va?.length) va = va.length;
    if (typeof vb === 'object' && vb?.length) vb = vb.length;
    if (va == null) va = '';
    if (vb == null) vb = '';
    if (typeof va === 'number' && typeof vb === 'number') return _sortAsc ? va - vb : vb - va;
    return _sortAsc ? String(va).localeCompare(String(vb)) : String(vb).localeCompare(String(va));
  });
  return targets;
}

function renderTable() {
  const filtered = getFiltered();
  const total = filtered.length;
  const start = _page * PAGE_SIZE;
  const page = filtered.slice(start, start + PAGE_SIZE);

  const countEl = document.getElementById('obj-count');
  if (countEl) countEl.textContent = `${total} objects`;

  const tbody = document.getElementById('obj-tbody');
  if (!tbody) return;

  tbody.innerHTML = page.map(t => `
    <tr onclick="window.location.hash='#/target-intel?id=${t.targetId}'" style="cursor:pointer;">
      <td class="td-id">${t.targetId}</td>
      <td>${t.category}</td>
      <td>${formatDepth(t.depth)}</td>
      <td>${formatSize(t.estimatedSize)}</td>
      <td><span class="status-badge badge-risk-${t.environmentalRisk?.toLowerCase()}">${t.environmentalRisk}</span></td>
      <td><span class="status-badge badge-priority-${t.priority?.toLowerCase()}">${t.priority}</span></td>
      <td>${t.confidence}%</td>
      <td>${t.assignedTeam || '—'}</td>
      <td><span class="status-badge ${getStatusBadgeClass(t.status)}"><span class="status-dot"></span>${TARGET_STATUS_LABELS[t.status] || t.status}</span></td>
      <td class="td-actions">
        <button class="btn btn-ghost btn-sm" onclick="event.stopPropagation();window.location.hash='#/target-intel?id=${t.targetId}'">View</button>
      </td>
    </tr>
  `).join('') || `<tr><td colspan="10"><div class="table-empty"><div class="table-empty-icon">📋</div>No objects match the current filters.</div></td></tr>`;

  // Pagination
  const pagEl = document.getElementById('obj-pagination');
  if (pagEl) {
    const totalPages = Math.ceil(total / PAGE_SIZE);
    pagEl.innerHTML = `
      <span>Showing ${start + 1}–${Math.min(start + PAGE_SIZE, total)} of ${total}</span>
      <div class="table-pagination-btns">
        <button class="btn btn-ghost btn-sm" ${_page === 0 ? 'disabled' : ''} onclick="document.getElementById('obj-prev').click()" id="obj-prev">← Prev</button>
        <button class="btn btn-ghost btn-sm" ${_page >= totalPages - 1 ? 'disabled' : ''} onclick="document.getElementById('obj-next').click()" id="obj-next">Next →</button>
      </div>
    `;
    pagEl.querySelector('#obj-prev')?.addEventListener('click', () => { if (_page > 0) { _page--; renderTable(); } });
    pagEl.querySelector('#obj-next')?.addEventListener('click', () => { if (_page < totalPages - 1) { _page++; renderTable(); } });
  }
}
