/**
 * NUEMCS — Main Application Entry
 */

import './styles/index.css';
import './styles/layout.css';
import './styles/components.css';
import './styles/pages.css';
import './styles/map.css';
import './styles/responsive.css';

import store from './store.js';
import router from './router.js';
import { seedData } from './data/seed-data.js';
import { renderSidebar } from './components/sidebar.js';
import { renderHeader } from './components/header.js';
import { renderDemoController } from './components/demo-controller.js';
import { renderGeminiCopilot } from './components/gemini-copilot.js';
import { renderOperatingDesk } from './components/operating-desk.js';

// Expose store globally for helper utilities
window._nuemcsStore = store;

// Pages
import loginPage from './pages/login.js';
import landingPage from './pages/landing.js';
import dashboardPage from './pages/dashboard.js';
import missionsPage from './pages/missions.js';
import sonarSurveyPage from './pages/sonar-survey.js';
import underwaterMapPage from './pages/underwater-map.js';
import detectedObjectsPage from './pages/detected-objects.js';
import targetIntelPage from './pages/target-intel.js';
import cleanupOpsPage from './pages/cleanup-ops.js';
import networkMeshPage from './pages/network-mesh.js';
import verificationPage from './pages/verification.js';
import digitalTwinPage from './pages/digital-twin.js';
import pollutionIntelPage from './pages/pollution-intel.js';
import reportsPage from './pages/reports.js';
import alertsPage from './pages/alerts-page.js';
import teamsPage from './pages/teams.js';
import settingsPage from './pages/settings.js';

// ── Initialize Store ─────────────────────────────────────────
store.init(seedData);

// ── App Shell ────────────────────────────────────────────────
const app = document.getElementById('app');

// Full-screen pages (no sidebar/header)
const FULL_PAGES = ['login', 'landing'];

// Register routes
router.register('login', loginPage);
router.register('landing', landingPage);
router.register('dashboard', dashboardPage);
router.register('missions', missionsPage);
router.register('sonar-survey', sonarSurveyPage);
router.register('underwater-map', underwaterMapPage);
router.register('detected-objects', detectedObjectsPage);
router.register('target-intel', targetIntelPage);
router.register('cleanup-ops', cleanupOpsPage);
router.register('network-mesh', networkMeshPage);
router.register('verification', verificationPage);
router.register('digital-twin', digitalTwinPage);
router.register('pollution-intel', pollutionIntelPage);
router.register('reports', reportsPage);
router.register('alerts', alertsPage);
router.register('teams', teamsPage);
router.register('settings', settingsPage);

// Shell elements
let sidebar = null;
let header = null;
let mainContent = null;
let shellBuilt = false;

function buildShell() {
  if (shellBuilt) return;
  app.innerHTML = '';
  sidebar = renderSidebar();
  app.appendChild(sidebar);

  const wrapper = document.createElement('div');
  wrapper.className = 'main-wrapper';

  header = renderHeader();
  wrapper.appendChild(header);

  mainContent = document.createElement('main');
  mainContent.className = 'main-content';
  mainContent.id = 'main-content';
  wrapper.appendChild(mainContent);

  app.appendChild(wrapper);
  shellBuilt = true;
}

function teardownShell() {
  shellBuilt = false;
  sidebar = null;
  header = null;
  mainContent = null;
}

// Listen for navigation to switch between full-screen and shell modes
router.onNavigate((route) => {
  if (FULL_PAGES.includes(route)) {
    teardownShell();
    app.innerHTML = '';
    const container = document.createElement('div');
    container.id = 'main-content';
    app.appendChild(container);
    router.setContainer(container);
  } else {
    if (!shellBuilt) {
      buildShell();
    }
    router.setContainer(mainContent);
  }
});

// ── Start Router ─────────────────────────────────────────────
// Default container for initial load
const initialContainer = document.createElement('div');
initialContainer.id = 'main-content';
app.appendChild(initialContainer);
router.setContainer(initialContainer);
router.start();

// Render floating demo scenario controller & operational widgets
renderDemoController();
renderGeminiCopilot();
renderOperatingDesk();

// ── Toast Container ──────────────────────────────────────────
const toastRoot = document.getElementById('toast-root');
if (toastRoot) {
  toastRoot.className = 'toast-container';
}

// Global toast function
window._nuemcsToast = function(title, message, severity = 'INFO') {
  const toastContainer = document.getElementById('toast-root');
  if (!toastContainer) return;

  const severityClass = {
    'INFO': 'toast-info',
    'SUCCESS': 'toast-success',
    'WARNING': 'toast-warning',
    'CRITICAL': 'toast-critical'
  }[severity] || 'toast-info';

  const iconSvg = {
    'INFO': '<circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>',
    'SUCCESS': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/>',
    'WARNING': '<path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/>',
    'CRITICAL': '<polygon points="7.86 2 16.14 2 22 7.86 22 16.14 16.14 22 7.86 22 2 16.14 2 7.86 7.86 2"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>'
  }[severity] || '';

  const toast = document.createElement('div');
  toast.className = `toast ${severityClass}`;
  toast.innerHTML = `
    <svg class="toast-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconSvg}</svg>
    <div class="toast-content">
      <div class="toast-title">${title}</div>
      <div class="toast-message">${message}</div>
    </div>
    <button class="toast-close" onclick="this.parentElement.classList.add('toast-exit');setTimeout(()=>this.parentElement.remove(),300)">✕</button>
  `;
  toastContainer.appendChild(toast);
  setTimeout(() => {
    toast.classList.add('toast-exit');
    setTimeout(() => toast.remove(), 300);
  }, 5000);
};

// Subscribe to alerts for toasts
store.on('alerts', (alerts) => {
  if (!alerts || alerts.length === 0) return;
  const latest = alerts[0];
  if (latest && !latest._toasted && Date.now() - latest.timestamp < 2000) {
    latest._toasted = true;
    window._nuemcsToast(latest.type.replace(/_/g, ' '), latest.message, latest.severity);
  }
});

// Remove Vite boilerplate
const oldStyle = document.querySelector('link[href="/src/style.css"]');
if (oldStyle) oldStyle.remove();

console.log('%c NUEMCS %c Underwater Environmental Monitoring & Cleanup System ', 
  'background:#1B2A4A;color:#fff;padding:4px 8px;border-radius:4px 0 0 4px;font-weight:700;',
  'background:#2C5282;color:#fff;padding:4px 8px;border-radius:0 4px 4px 0;');
