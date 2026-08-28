/**
 * NUEMCS — Network / Mesh Page
 */
import store from '../store.js';
import { NODE_STATUS } from '../utils/constants.js';
import { timeAgo } from '../utils/helpers.js';

let _unsubscribes = [];

export default {
  mount(container) {
    container.className = 'main-content';
    render(container);
    const u1 = store.on('networkNodes', () => render(container));
    _unsubscribes.push(u1);
  },
  unmount() { _unsubscribes.forEach(u => u()); _unsubscribes = []; }
};

function render(container) {
  const nodes = store.get('networkNodes') || [];
  const connected = nodes.filter(n => n.status === NODE_STATUS.CONNECTED).length;

  container.innerHTML = `
    <div class="page-header">
      <div class="page-header-left"><h1 class="page-title">Network / Mesh</h1><p class="page-subtitle">Adaptive marine mesh network — mission state synchronization</p></div>
      <div class="page-header-actions">
        <span class="status-badge ${connected === nodes.length ? 'badge-connected' : 'badge-delayed'}"><span class="status-dot"></span>${connected}/${nodes.length} Connected</span>
      </div>
    </div>

    <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--sp-4);margin-bottom:var(--sp-4);">
      <div class="card">
        <div class="card-header"><h4>Network Topology</h4></div>
        <div class="card-body" style="min-height:300px;">
          <div style="display:flex;flex-direction:column;align-items:center;gap:var(--sp-6);">
            ${renderTopologyNode(nodes.find(n => n.type === 'COMMAND_STATION'))}
            <div style="display:flex;align-items:center;gap:var(--sp-2);color:var(--grey-300);">↕ ↕</div>
            <div style="display:flex;gap:var(--sp-6);justify-content:center;">
              ${nodes.filter(n => n.type === 'BOAT').map(n => renderTopologyNode(n)).join('')}
            </div>
            <div style="display:flex;align-items:center;gap:var(--sp-2);color:var(--grey-300);">↕ ↕ ↕</div>
            <div style="display:flex;gap:var(--sp-4);justify-content:center;flex-wrap:wrap;">
              ${nodes.filter(n => n.type === 'HUMAN_TEAM').map(n => renderTopologyNode(n)).join('')}
            </div>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="card-header"><h4>Shared Mission State</h4></div>
        <div class="card-body">
          <div style="font-size:0.72rem;color:var(--grey-500);margin-bottom:var(--sp-4);">Demonstrates target synchronization across all connected nodes</div>
          <div class="section-box">
            <div class="section-box-title">Sync Example</div>
            <div class="timeline" style="font-size:0.72rem;">
              <div class="timeline-item info"><div class="timeline-dot"></div><div class="timeline-title">Boat A detects target</div><div class="timeline-desc">Target created in local state</div></div>
              <div class="timeline-item info"><div class="timeline-dot"></div><div class="timeline-title">Target synchronized</div><div class="timeline-desc">Propagated to all connected nodes</div></div>
              <div class="timeline-item info"><div class="timeline-dot"></div><div class="timeline-title">Team B receives target</div><div class="timeline-desc">Assignment and priority visible</div></div>
              <div class="timeline-item success"><div class="timeline-dot"></div><div class="timeline-title">Collection confirmed</div><div class="timeline-desc">Update propagated back to all nodes</div></div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="card">
      <div class="card-header"><h4>Node Status</h4></div>
      <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:var(--sp-3);padding:var(--sp-4);">
        ${nodes.map(n => `
          <div class="node-card">
            <div class="node-icon" style="background:${n.status === NODE_STATUS.CONNECTED ? 'var(--status-green-bg)' : n.status === NODE_STATUS.DELAYED ? 'var(--status-amber-bg)' : 'var(--status-red-bg)'};color:${n.status === NODE_STATUS.CONNECTED ? 'var(--status-green)' : n.status === NODE_STATUS.DELAYED ? 'var(--status-amber)' : 'var(--status-red)'};">${n.type === 'COMMAND_STATION' ? '🏢' : n.type === 'BOAT' ? '🚢' : '👷'}</div>
            <div class="node-info">
              <div class="node-name">${n.name}</div>
              <div class="node-meta">${n.nodeId} · Last sync: ${timeAgo(n.lastSync)}</div>
              ${n.pendingUpdates > 0 ? `<div style="font-size:0.65rem;color:var(--status-amber);font-weight:600;margin-top:2px;">${n.pendingUpdates} pending updates</div>` : ''}
            </div>
            <span class="status-badge ${n.status === NODE_STATUS.CONNECTED ? 'badge-connected' : n.status === NODE_STATUS.DELAYED ? 'badge-delayed' : 'badge-disconnected'}"><span class="status-dot"></span>${n.status}</span>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

function renderTopologyNode(node) {
  if (!node) return '';
  const color = node.status === NODE_STATUS.CONNECTED ? 'var(--status-green)' : node.status === NODE_STATUS.DELAYED ? 'var(--status-amber)' : 'var(--status-red)';
  const bg = node.status === NODE_STATUS.CONNECTED ? 'var(--status-green-bg)' : node.status === NODE_STATUS.DELAYED ? 'var(--status-amber-bg)' : 'var(--status-red-bg)';
  return `
    <div style="text-align:center;padding:var(--sp-3) var(--sp-4);border:2px solid ${color};border-radius:var(--radius-lg);background:${bg};min-width:120px;">
      <div style="font-size:1.2rem;">${node.type === 'COMMAND_STATION' ? '🏢' : node.type === 'BOAT' ? '🚢' : '👷'}</div>
      <div style="font-size:0.72rem;font-weight:700;color:var(--grey-800);margin-top:4px;">${node.name}</div>
      <div style="font-size:0.6rem;color:${color};font-weight:600;">● ${node.status}</div>
    </div>
  `;
}
