/**
 * NUEMCS — Landing Page
 */

import router from '../router.js';

export default {
  mount(container) {
    container.innerHTML = `
      <div class="landing-page page-landing">
        <nav class="landing-nav">
          <div class="landing-nav-brand">
            <div class="sidebar-logo" style="width:28px;height:28px;">
              <svg viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg" style="width:16px;height:16px;">
                <circle cx="10" cy="10" r="7" stroke="white" stroke-width="1.2" opacity="0.5"/>
                <circle cx="10" cy="10" r="4" stroke="white" stroke-width="1.2" opacity="0.7"/>
                <circle cx="10" cy="10" r="1.5" fill="white"/>
              </svg>
            </div>
            <span class="landing-nav-brand-text">NUEMCS</span>
          </div>
          <div style="display:flex;gap:var(--sp-3);align-items:center;">
            <button class="btn btn-secondary btn-sm" id="landing-login-btn">← Back to Login</button>
          </div>
        </nav>

        <section class="landing-hero">
          <div class="landing-hero-label">
            <span style="width:6px;height:6px;border-radius:50%;background:var(--status-green);display:inline-block;"></span>
            SIH 2026 Prototype
          </div>
          <h1 class="landing-hero-title">Underwater Environmental<br/>Monitoring & Cleanup Management</h1>
          <p class="landing-hero-subtitle">
            Sonar-assisted decision support for efficient human-led underwater cleanup operations.
            Detect, coordinate, verify, and learn from every cleanup mission.
          </p>
          <div class="landing-hero-actions">
            <button class="btn btn-primary" id="landing-enter-btn">Enter Operations Dashboard</button>
            <button class="btn btn-secondary" id="landing-overview-btn">System Overview ↓</button>
          </div>
        </section>

        <section class="landing-workflow" id="system-overview">
          <h2 class="landing-section-title">Operational Workflow</h2>
          <p class="landing-section-subtitle">End-to-end mission lifecycle — from sonar detection to verified cleanup</p>

          <div class="workflow-steps">
            <div class="workflow-step">
              <div class="workflow-step-number">1</div>
              <div class="workflow-step-label">Scan</div>
            </div>
            <div class="workflow-arrow">→</div>
            <div class="workflow-step">
              <div class="workflow-step-number">2</div>
              <div class="workflow-step-label">Detect</div>
            </div>
            <div class="workflow-arrow">→</div>
            <div class="workflow-step">
              <div class="workflow-step-number">3</div>
              <div class="workflow-step-label">Verify</div>
            </div>
            <div class="workflow-arrow">→</div>
            <div class="workflow-step">
              <div class="workflow-step-number">4</div>
              <div class="workflow-step-label">Clean</div>
            </div>
            <div class="workflow-arrow">→</div>
            <div class="workflow-step">
              <div class="workflow-step-number">5</div>
              <div class="workflow-step-label">Rescan</div>
            </div>
            <div class="workflow-arrow">→</div>
            <div class="workflow-step">
              <div class="workflow-step-number">6</div>
              <div class="workflow-step-label">Report</div>
            </div>
          </div>
        </section>

        <section class="landing-features">
          <h2 class="landing-section-title">Platform Capabilities</h2>
          <p class="landing-section-subtitle">An integrated intelligence layer for human underwater cleanup operations</p>

          <div class="features-grid">
            <div class="feature-card">
              <div class="feature-icon blue">📡</div>
              <h3 class="feature-title">Sonar-Assisted Detection</h3>
              <p class="feature-desc">Hardware-agnostic sonar ingestion with standardized target data normalization. Supports multiple sensor types and simulated feeds.</p>
            </div>
            <div class="feature-card">
              <div class="feature-icon navy">🎯</div>
              <h3 class="feature-title">Target Intelligence</h3>
              <p class="feature-desc">AI-assisted classification with confidence scoring, environmental risk assessment, and transparent priority recommendations — all requiring human verification.</p>
            </div>
            <div class="feature-card">
              <div class="feature-icon green">👷</div>
              <h3 class="feature-title">Human Mission Coordination</h3>
              <p class="feature-desc">Track vessels, dive teams, and assignments. Synchronize mission state across surface and underwater assets through adaptive mesh networking.</p>
            </div>
            <div class="feature-card">
              <div class="feature-icon amber">✅</div>
              <h3 class="feature-title">Closed-Loop Verification</h3>
              <p class="feature-desc">Detect → Clean → Prove. Before/after sonar comparison ensures cleanup accountability with verifiable evidence of removal.</p>
            </div>
            <div class="feature-card">
              <div class="feature-icon teal">🗺️</div>
              <h3 class="feature-title">Persistent Digital Twin</h3>
              <p class="feature-desc">Continuously evolving underwater map that persists across missions. Historical timeline tracks every detection, cleanup, and verification event.</p>
            </div>
            <div class="feature-card">
              <div class="feature-icon purple">📊</div>
              <h3 class="feature-title">Pollution Intelligence</h3>
              <p class="feature-desc">Long-term analytics identifying recurring hotspots, seasonal patterns, category trends, and cleanup effectiveness across multiple missions.</p>
            </div>
          </div>
        </section>

        <section class="landing-workflow" style="background:var(--white);">
          <h2 class="landing-section-title">Core Differentiation</h2>
          <p class="landing-section-subtitle">Five integrated capability layers</p>

          <div style="display:grid;grid-template-columns:repeat(5,1fr);gap:var(--sp-4);max-width:900px;margin:0 auto;">
            <div style="text-align:center;padding:var(--sp-4);background:var(--status-blue-bg);border-radius:var(--radius-lg);border:1px solid var(--status-blue-border);">
              <div style="font-size:0.65rem;font-weight:700;color:var(--status-blue);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:var(--sp-1);">Layer 1</div>
              <div style="font-size:0.82rem;font-weight:700;color:var(--grey-800);">Sensing</div>
              <div style="font-size:0.68rem;color:var(--grey-500);margin-top:var(--sp-1);">Sonar & Sensor Ingestion</div>
            </div>
            <div style="text-align:center;padding:var(--sp-4);background:var(--status-blue-bg);border-radius:var(--radius-lg);border:1px solid var(--status-blue-border);">
              <div style="font-size:0.65rem;font-weight:700;color:var(--status-blue);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:var(--sp-1);">Layer 2</div>
              <div style="font-size:0.82rem;font-weight:700;color:var(--grey-800);">Intelligence</div>
              <div style="font-size:0.68rem;color:var(--grey-500);margin-top:var(--sp-1);">Target Intel + Risk + Priority</div>
            </div>
            <div style="text-align:center;padding:var(--sp-4);background:var(--status-blue-bg);border-radius:var(--radius-lg);border:1px solid var(--status-blue-border);">
              <div style="font-size:0.65rem;font-weight:700;color:var(--status-blue);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:var(--sp-1);">Layer 3</div>
              <div style="font-size:0.82rem;font-weight:700;color:var(--grey-800);">Coordination</div>
              <div style="font-size:0.68rem;color:var(--grey-500);margin-top:var(--sp-1);">Mesh + Shared State</div>
            </div>
            <div style="text-align:center;padding:var(--sp-4);background:var(--status-blue-bg);border-radius:var(--radius-lg);border:1px solid var(--status-blue-border);">
              <div style="font-size:0.65rem;font-weight:700;color:var(--status-blue);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:var(--sp-1);">Layer 4</div>
              <div style="font-size:0.82rem;font-weight:700;color:var(--grey-800);">Verification</div>
              <div style="font-size:0.68rem;color:var(--grey-500);margin-top:var(--sp-1);">Before/After Proof</div>
            </div>
            <div style="text-align:center;padding:var(--sp-4);background:var(--status-blue-bg);border-radius:var(--radius-lg);border:1px solid var(--status-blue-border);">
              <div style="font-size:0.65rem;font-weight:700;color:var(--status-blue);text-transform:uppercase;letter-spacing:0.08em;margin-bottom:var(--sp-1);">Layer 5</div>
              <div style="font-size:0.82rem;font-weight:700;color:var(--grey-800);">Intelligence</div>
              <div style="font-size:0.68rem;color:var(--grey-500);margin-top:var(--sp-1);">Digital Twin + Analytics</div>
            </div>
          </div>
        </section>

        <section class="landing-workflow">
          <div style="max-width:700px;margin:0 auto;text-align:center;">
            <h2 class="landing-section-title" style="font-size:1.1rem;">Technology does not replace the human cleanup team.</h2>
            <p class="landing-section-subtitle" style="max-width:600px;">
              It gives humans the intelligence, coordination, historical context and verification they need to perform underwater cleanup more effectively and accountably.
            </p>
            <button class="btn btn-primary btn-lg" id="landing-enter-btn-2" style="margin-top:var(--sp-6);">
              Enter Operations Dashboard →
            </button>
          </div>
        </section>

        <footer class="landing-footer">
          <div class="landing-footer-brand">NUEMCS — National Underwater Environmental Monitoring & Cleanup System</div>
          <p>SIH 2026 Demonstration Prototype — Not an official government system</p>
        </footer>
      </div>
    `;

    // Event handlers
    document.getElementById('landing-enter-btn')?.addEventListener('click', () => router.navigate('dashboard'));
    document.getElementById('landing-enter-btn-2')?.addEventListener('click', () => router.navigate('dashboard'));
    document.getElementById('landing-login-btn')?.addEventListener('click', () => router.navigate('login'));
    document.getElementById('landing-overview-btn')?.addEventListener('click', () => {
      document.getElementById('system-overview')?.scrollIntoView({ behavior: 'smooth' });
    });
  },

  unmount() {}
};
