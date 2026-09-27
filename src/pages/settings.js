/**
 * NUEMCS — Settings Page
 */
import store from '../store.js';

export default {
  mount(container) {
    container.className = 'main-content';
    const user = store.get('currentUser') || {};

    container.innerHTML = `
      <div class="page-header">
        <div class="page-header-left"><h1 class="page-title">Settings</h1><p class="page-subtitle">User preferences and account settings</p></div>
      </div>

      <div style="max-width:600px;">
        <div class="card" style="margin-bottom:var(--sp-4);">
          <div class="card-header"><h4>User Profile</h4></div>
          <div class="card-body">
            <div class="info-row">
              <span class="info-label">Name</span>
              <span class="info-value">${user.name || 'Cdr. R. Sharma'}</span>
            </div>
            <div class="info-row">
              <span class="info-label">Role</span>
              <span class="info-value">${user.role || 'Mission Operator'}</span>
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom:var(--sp-4);">
          <div class="card-header"><h4>Language</h4></div>
          <div class="card-body">
            <div class="form-group" style="margin-bottom:0;">
              <label class="form-label">Display Language</label>
              <select class="form-select" id="settings-language">
                <option value="en" selected>English</option>
                <option value="hi">हिन्दी (Hindi)</option>
                <option value="ta">தமிழ் (Tamil)</option>
                <option value="te">తెలుగు (Telugu)</option>
                <option value="bn">বাংলা (Bengali)</option>
                <option value="mr">मराठी (Marathi)</option>
              </select>
            </div>
          </div>
        </div>

        <div class="card" style="margin-bottom:var(--sp-4);">
          <div class="card-header"><h4>Account</h4></div>
          <div class="card-body">
            <button class="btn btn-danger" id="settings-logout-btn" style="width:100%;">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/>
              </svg>
              Logout
            </button>
          </div>
        </div>
      </div>
    `;

    // Logout handler
    container.querySelector('#settings-logout-btn')?.addEventListener('click', () => {
      window.location.hash = '#/login';
    });
  },
  unmount() {}
};
