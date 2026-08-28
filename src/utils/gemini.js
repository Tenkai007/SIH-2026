/**
 * NUEMCS — Gemini AI Intelligence Service
 * Direct integration with Google Gemini 1.5 Flash for live target assessments,
 * mission debriefs, and conversational mission intelligence.
 */

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`;

/**
 * Low-level text generation via Gemini REST API
 */
export async function generateWithGemini(prompt, systemInstruction = '') {
  try {
    const payload = {
      contents: [
        {
          role: 'user',
          parts: [{ text: prompt }]
        }
      ],
      generationConfig: {
        temperature: 0.4,
        maxOutputTokens: 1000
      }
    };

    if (systemInstruction) {
      payload.systemInstruction = {
        parts: [{ text: systemInstruction }]
      };
    }

    const response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });

    if (!response.ok) {
      const errText = await response.text();
      console.error('Gemini API Error:', errText);
      throw new Error(`Gemini API Error: ${response.status}`);
    }

    const data = await response.json();
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    return generatedText || 'No response generated.';
  } catch (error) {
    console.error('Failed to call Gemini AI:', error);
    throw error;
  }
}

/**
 * Deep-dive analysis on a specific sonar detected target
 */
export async function analyzeTargetWithGemini(target) {
  const prompt = `
Analyze this underwater sonar target detected in the Mumbai Harbour Survey (Mission UWC-024):
- Target ID: ${target.targetId}
- Classification: ${target.category} (Confidence: ${target.confidence}%)
- Coordinates: Lat ${target.location.lat.toFixed(5)}, Lng ${target.location.lng.toFixed(5)}
- Depth: ${target.depth} meters
- Dimensions: ${target.estimatedSize.length}m length × ${target.estimatedSize.width}m width (${target.shape})
- Current Status: ${target.status}
- Near Sensitive Marine Zone: ${target.nearSensitiveArea ? 'YES (High Ecological Vulnerability)' : 'No'}
- Environmental Risk: ${target.environmentalRisk}
- Priority Score: ${target.priorityScore} / 100 (${target.priority})

Provide a concise, professional, military/marine operational assessment for the Human Dive Team containing:
1. **Ecological Impact Assessment**: Immediate marine hazard and microplastic/entanglement danger.
2. **Diver Safety & Extraction Protocol**: Recommended tools, depth safety guidelines, and recovery risk rating.
3. **Operational Recommendation**: Recommended priority adjustment or specialized equipment (e.g. lift bags, shears).
`;

  const system = 'You are the Senior Marine Intelligence Officer for NUEMCS (National Underwater Environmental Monitoring & Cleanup System). Keep formatting clean, authoritative, structured with markdown bullet points, and strictly operationally relevant.';
  return await generateWithGemini(prompt, system);
}

/**
 * Generate an executive AI mission summary
 */
export async function generateMissionReportAI(missionSummary) {
  const prompt = `
Generate an Official Mission Operational Debrief for NUEMCS:
- Mission ID: ${missionSummary.missionId} (${missionSummary.name})
- Location: ${missionSummary.location}
- Total Detections: ${missionSummary.totalDetections}
- Cleared / Verified: ${missionSummary.collected} (${missionSummary.clearancePercentage.toFixed(1)}% clearance)
- Remaining Targets: ${missionSummary.remaining}
- Top Categories: ${JSON.stringify(missionSummary.categories)}
- Active Dive Teams: Alpha, Bravo, Charlie

Provide:
1. Executive Summary & Cleanup Efficacy
2. Key Environmental Risk Factors Identified
3. Tactical Recommendations for Follow-up Rescan & Post-Mission Verification
`;

  const system = 'You are the Chief Mission Director for Indian Marine Environmental Operations. Format as an institutional debrief using concise markdown.';
  return await generateWithGemini(prompt, system);
}

/**
 * Conversational Marine Mission Copilot
 */
export async function queryMissionCopilot(userQuestion, contextState) {
  const prompt = `
Context Data:
- Active Mission: ${contextState.missionId} (${contextState.missionName})
- Survey Coverage: ${contextState.coverage}%
- Total Targets: ${contextState.totalTargets} (Cleared: ${contextState.clearedTargets}, Remaining: ${contextState.remainingTargets})
- High Priority Ghost Nets: ${contextState.ghostNetsCount}
- Active Dive Teams: Alpha (Working on D-032), Bravo (Available), Charlie (Assigned D-031)

User Question:
"${userQuestion}"

Answer directly, accurately, and authoritatively as an underwater operations tactical assistant. Keep response under 120 words.
`;

  const system = 'You are NUEMCS Tactical AI Copilot, supporting human mission commanders during underwater cleanup operations.';
  return await generateWithGemini(prompt, system);
}
