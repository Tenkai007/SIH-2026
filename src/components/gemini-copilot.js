/**
 * NUEMCS — Gemini Tactical AI Copilot Modal
 * Floating real-time AI assistant for mission operators to query telemetry, risks, and plans
 */

import store from '../store.js';
import { queryMissionCopilot } from '../utils/gemini.js';

export function renderGeminiCopilot() {
  const existing = document.getElementById('gemini-copilot-root');
  if (existing) existing.remove();

  const container = document.createElement('div');
  container.id = 'gemini-copilot-root';
  container.style.cssText = `
    position: fixed;
    bottom: 60px;
    right: 16px;
    z-index: 9998;
    font-family: 'Inter', sans-serif;
  `;

  container.innerHTML = `
    <div id="gemini-copilot-card" style="
      display: none;
      width: 360px;
      height: 480px;
      background: var(--navy-900, #0B132B);
      color: #fff;
      border-radius: 12px;
      box-shadow: 0 16px 36px rgba(0,0,0,0.55);
      border: 1px solid rgba(49, 130, 206, 0.3);
      flex-direction: column;
      overflow: hidden;
    ">
      <!-- Header -->
      <div style="
        padding: 12px 16px;
        background: rgba(27, 42, 74, 0.95);
        border-bottom: 1px solid rgba(255,255,255,0.1);
        display: flex;
        justify-content: space-between;
        align-items: center;
      ">
        <div style="display: flex; align-items: center; gap: 8px;">
          <span style="font-size: 1.1rem;">✨</span>
          <div>
            <div style="font-size: 0.8rem; font-weight: 700; color: #63B3ED;">Gemini Mission Copilot</div>
            <div style="font-size: 0.62rem; color: #A0AEC0;">Tactical AI Decision Support</div>
          </div>
        </div>
        <button id="close-copilot-btn" style="background: none; border: none; color: #fff; cursor: pointer; font-size: 1rem;">✕</button>
      </div>

      <!-- Quick prompts -->
      <div style="
        padding: 8px 12px;
        background: rgba(0,0,0,0.2);
        display: flex;
        gap: 6px;
        overflow-x: auto;
        border-bottom: 1px solid rgba(255,255,255,0.05);
      ">
        <button class="copilot-chip" data-q="What is the most critical target remaining?" style="background: rgba(49,130,206,0.2); border: 1px solid rgba(49,130,206,0.4); color: #BEE3F8; border-radius: 12px; font-size: 0.62rem; padding: 4px 8px; cursor: pointer; white-space: nowrap;">Most critical target?</button>
        <button class="copilot-chip" data-q="Which dive team has capacity for deep targets?" style="background: rgba(49,130,206,0.2); border: 1px solid rgba(49,130,206,0.4); color: #BEE3F8; border-radius: 12px; font-size: 0.62rem; padding: 4px 8px; cursor: pointer; white-space: nowrap;">Team capacity?</button>
        <button class="copilot-chip" data-q="Summarize current clearance rate and risks" style="background: rgba(49,130,206,0.2); border: 1px solid rgba(49,130,206,0.4); color: #BEE3F8; border-radius: 12px; font-size: 0.62rem; padding: 4px 8px; cursor: pointer; white-space: nowrap;">Clearance summary</button>
      </div>

      <!-- Message History -->
      <div id="copilot-chat-history" style="
        flex: 1;
        padding: 12px;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 10px;
        font-size: 0.75rem;
      ">
        <div style="
          background: rgba(255,255,255,0.05);
          padding: 8px 12px;
          border-radius: 8px;
          border-left: 3px solid #3182CE;
          color: #E2E8F0;
          line-height: 1.4;
        ">
          Commander, I am online and synced with Mumbai Harbour Mission UWC-024 telemetry. How can I assist dive planning or risk analysis?
        </div>
      </div>

      <!-- Input Bar -->
      <div style="
        padding: 10px;
        background: rgba(27, 42, 74, 0.95);
        border-top: 1px solid rgba(255,255,255,0.1);
        display: flex;
        gap: 6px;
      ">
        <input id="copilot-input" type="text" placeholder="Ask Gemini about mission data..." style="
          flex: 1;
          background: rgba(0,0,0,0.3);
          border: 1px solid rgba(255,255,255,0.2);
          border-radius: 6px;
          color: #fff;
          padding: 6px 10px;
          font-size: 0.75rem;
          outline: none;
        " />
        <button id="copilot-send" style="
          background: #3182CE;
          color: #fff;
          border: none;
          border-radius: 6px;
          padding: 0 12px;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
        ">Send</button>
      </div>
    </div>

    <!-- Toggle Button -->
    <button id="toggle-copilot-btn" style="
      background: linear-gradient(135deg, #1B2A4A 0%, #2B6CB0 100%);
      color: #fff;
      border: 1px solid #63B3ED;
      padding: 8px 14px;
      border-radius: 20px;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
      display: flex;
      align-items: center;
      gap: 6px;
      box-shadow: 0 4px 14px rgba(0,0,0,0.35);
      margin-bottom: 6px;
      float: right;
    ">
      <span>✨</span> AI Copilot
    </button>
  `;

  document.body.appendChild(container);

  const card = document.getElementById('gemini-copilot-card');
  const toggleBtn = document.getElementById('toggle-copilot-btn');
  const closeBtn = document.getElementById('close-copilot-btn');
  const inputEl = document.getElementById('copilot-input');
  const sendBtn = document.getElementById('copilot-send');
  const chatHistory = document.getElementById('copilot-chat-history');

  toggleBtn.addEventListener('click', () => {
    const isHidden = card.style.display === 'none' || !card.style.display;
    card.style.display = isHidden ? 'flex' : 'none';
    if (isHidden) inputEl.focus();
  });

  closeBtn.addEventListener('click', () => {
    card.style.display = 'none';
  });

  async function handleSend(text) {
    const q = text || inputEl.value.trim();
    if (!q) return;

    inputEl.value = '';

    // Append user message
    const userMsg = document.createElement('div');
    userMsg.style.cssText = `
      align-self: flex-end;
      background: #2B6CB0;
      color: #fff;
      padding: 6px 10px;
      border-radius: 8px 8px 0 8px;
      max-width: 85%;
      line-height: 1.4;
    `;
    userMsg.textContent = q;
    chatHistory.appendChild(userMsg);

    // Append loading response
    const botMsg = document.createElement('div');
    botMsg.style.cssText = `
      align-self: flex-start;
      background: rgba(255,255,255,0.05);
      color: #E2E8F0;
      padding: 8px 10px;
      border-radius: 8px 8px 8px 0;
      border-left: 3px solid #3182CE;
      max-width: 90%;
      line-height: 1.4;
    `;
    botMsg.innerHTML = '<em>Thinking with Gemini 1.5...</em>';
    chatHistory.appendChild(botMsg);
    chatHistory.scrollTop = chatHistory.scrollHeight;

    // Collect live context
    const stats = store.getMissionStats();
    const mission = store.get('activeMission');
    const targets = store.get('targets') || [];
    const ghostNets = targets.filter(t => t.category.toLowerCase().includes('net') && !['VERIFIED_CLEAN','REJECTED'].includes(t.status)).length;

    const context = {
      missionId: mission?.missionId || 'UWC-024',
      missionName: mission?.name || 'Mumbai Harbour Survey',
      coverage: mission?.coverage || 91,
      totalTargets: stats.total,
      clearedTargets: stats.collected,
      remainingTargets: stats.remaining,
      ghostNetsCount: ghostNets
    };

    try {
      const response = await queryMissionCopilot(q, context);
      botMsg.innerHTML = response.replace(/\n/g, '<br/>').replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');
    } catch (err) {
      botMsg.innerHTML = `<span style="color:#FC8181;">Error communicating with Gemini: ${err.message}</span>`;
    } finally {
      chatHistory.scrollTop = chatHistory.scrollHeight;
    }
  }

  sendBtn.addEventListener('click', () => handleSend());
  inputEl.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') handleSend();
  });

  container.querySelectorAll('.copilot-chip').forEach(chip => {
    chip.addEventListener('click', () => handleSend(chip.dataset.q));
  });
}
