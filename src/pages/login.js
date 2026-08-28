/**
 * NUEMCS — Login Page
 */

import store from '../store.js';
import router from '../router.js';

export default {
  mount(container) {
    container.innerHTML = `
      <div class="login-page page-login">
        <div class="login-left">
          <div class="login-brand">
            <div class="login-logo-mark">
              <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
                <circle cx="16" cy="16" r="12" stroke="white" stroke-width="1.5" opacity="0.4"/>
                <circle cx="16" cy="16" r="7" stroke="white" stroke-width="1.5" opacity="0.6"/>
                <circle cx="16" cy="16" r="2.5" fill="white"/>
                <line x1="16" y1="4" x2="16" y2="1" stroke="white" stroke-width="1.5" stroke-linecap="round"/>
              </svg>
            </div>
            <div class="login-system-name">
              National Underwater Environmental<br/>Monitoring & Cleanup System
            </div>
            <div class="login-system-short">NUEMCS</div>
            <div class="login-tagline">
              Sonar-assisted decision support for efficient human-led underwater cleanup operations.
            </div>
            <div class="login-prototype-badge">
              <span style="width:6px;height:6px;border-radius:50%;background:#ECC94B;"></span>
              SIH 2026 Prototype
            </div>
          </div>
        </div>
        <div class="login-right">
          <h2 class="login-form-title">Operations Login</h2>
          <p class="login-form-subtitle">Sign in to access the operations dashboard</p>

          <div class="login-access-notice">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
              <line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>
            </svg>
            Authorized Personnel Only
          </div>

          <form id="login-form">
            <div class="form-group">
              <label class="form-label" for="login-email">Email / Username</label>
              <input class="form-input" type="text" id="login-email" placeholder="operator@nuemcs.gov.in" value="operator@nuemcs.gov.in" />
            </div>
            <div class="form-group">
              <label class="form-label" for="login-password">Password</label>
              <input class="form-input" type="password" id="login-password" placeholder="Enter password" value="demo2026" />
            </div>
            <div class="form-group" style="display:flex;align-items:center;justify-content:space-between;">
              <label class="form-checkbox">
                <input type="checkbox" checked /> Remember me
              </label>
              <a href="#" style="font-size:0.78rem;color:var(--gov-blue);">Forgot password?</a>
            </div>
            <button type="submit" class="btn btn-primary btn-lg w-full" style="margin-top:var(--sp-4);">
              Sign In
            </button>
          </form>

          <div class="login-footer">
            <p>NUEMCS v1.0 — SIH 2026 Demonstration Prototype</p>
            <p style="margin-top:4px;">This is not an official government system.</p>
          </div>
        </div>
      </div>
    `;

    document.getElementById('login-form').addEventListener('submit', (e) => {
      e.preventDefault();
      store.set('isAuthenticated', true);
      router.navigate('landing');
    });
  },

  unmount() {}
};
