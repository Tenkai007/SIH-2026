/**
 * NUEMCS — Hash Router
 * Simple SPA router using hash-based navigation
 */

class Router {
  constructor() {
    this._routes = {};
    this._currentPage = null;
    this._currentRoute = null;
    this._onNavigateCallbacks = [];
    this._container = null;
  }

  setContainer(el) {
    this._container = el;
  }

  register(route, pageModule) {
    this._routes[route] = pageModule;
  }

  onNavigate(cb) {
    this._onNavigateCallbacks.push(cb);
    return () => {
      const idx = this._onNavigateCallbacks.indexOf(cb);
      if (idx > -1) this._onNavigateCallbacks.splice(idx, 1);
    };
  }

  start() {
    window.addEventListener('hashchange', () => this._handleRoute());
    this._handleRoute();
  }

  navigate(route) {
    window.location.hash = `#/${route}`;
  }

  getCurrentRoute() {
    return this._currentRoute;
  }

  _handleRoute() {
    const hash = window.location.hash.slice(2) || 'login';
    const route = hash.split('?')[0];

    if (route === this._currentRoute) return;

    // Unmount current page
    if (this._currentPage && typeof this._currentPage.unmount === 'function') {
      this._currentPage.unmount();
    }

    this._currentRoute = route;

    // Find matching route
    const pageModule = this._routes[route];
    if (!pageModule) {
      // 404 fallback
      if (this._container) {
        this._container.innerHTML = `
          <div class="empty-state">
            <div class="empty-state-icon">🔍</div>
            <div class="empty-state-title">Page Not Found</div>
            <div class="empty-state-desc">The requested page does not exist.</div>
          </div>
        `;
      }
      return;
    }

    // Notify navigation callbacks (for sidebar active state, etc.)
    this._onNavigateCallbacks.forEach(cb => cb(route));

    // Mount new page
    this._currentPage = pageModule;
    if (typeof pageModule.mount === 'function') {
      pageModule.mount(this._container);
    }
  }
}

const router = new Router();
export default router;
