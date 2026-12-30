(() => {
"use strict";

const style = document.createElement("style");
style.textContent = `
#mw-ai-panel {
  position: fixed;
  z-index: 5150;
  right: 20px;
  bottom: 78px;
  width: min(400px, calc(100vw - 24px));
  height: min(560px, calc(100dvh - 110px));
  display: flex;
  flex-direction: column;
  border-radius: 24px;
  background: var(--w-card, rgba(255,255,255,0.96));
  color: var(--w-fg, #123548);
  border: 1px solid var(--w-line, rgba(16,42,67,0.14));
  box-shadow: 0 22px 60px rgba(8,22,34,0.26);
  backdrop-filter: var(--w-blur, blur(22px));
  -webkit-backdrop-filter: var(--w-blur, blur(22px));
  font-family: Manrope, system-ui, sans-serif;
  overflow: hidden;
  box-sizing: border-box;
}
#mw-ai-panel[hidden] { display: none !important; }
#mw-ai-panel .ai-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 10px;
  padding: 13px 16px;
  border-bottom: 1px solid var(--w-line, #e2e8f0);
}
#mw-ai-panel .ai-title {
  display: flex;
  align-items: center;
  gap: 9px;
}
#mw-ai-panel .ai-badge {
  width: 34px;
  height: 34px;
  border-radius: 12px;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #075e62, #0284c7);
  color: #fff;
  flex-shrink: 0;
}
#mw-ai-panel .ai-head strong { display: block; font-size: 14.5px; letter-spacing: -.02em; }
#mw-ai-panel .ai-head small { display: block; font-size: 10.5px; color: var(--w-dim, #506978); }
#mw-ai-panel .ai-close {
  border: 1px solid var(--w-line, #cbd5e1);
  background: var(--w-in, #f1f5f9);
  color: var(--w-fg, #123548);
  width: 32px;
  height: 32px;
  border-radius: 50%;
  font-size: 18px;
  cursor: pointer;
}
#mw-ai-msgs {
  flex: 1;
  overflow-y: auto;
  padding: 14px;
  display: flex;
  flex-direction: column;
  gap: 10px;
  overscroll-behavior: contain;
}
.ai-msg {
  max-width: 90%;
  padding: 10px 13px;
  border-radius: 16px;
  font-size: 12.8px;
  line-height: 1.5;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.ai-msg.bot {
  align-self: flex-start;
  background: var(--w-in, #eef4f6);
  color: var(--w-fg, #123548);
  border-bottom-left-radius: 5px;
}
.ai-msg.user {
  align-self: flex-end;
  background: var(--w-primary, #103e4e);
  color: #ffffff;
  border-bottom-right-radius: 5px;
}
.ai-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}
.ai-actions button {
  min-height: 28px;
  padding: 0 10px;
  border-radius: 9px;
  border: 1px solid var(--w-line, #cbd5e1);
  background: var(--w-card, #ffffff);
  color: var(--w-ac, #075e62);
  font: 700 11px Manrope, system-ui, sans-serif;
  cursor: pointer;
}
#mw-ai-chips {
  display: flex;
  gap: 6px;
  padding: 0 12px 9px;
  overflow-x: auto;
  scrollbar-width: none;
}
#mw-ai-chips::-webkit-scrollbar { display: none; }
#mw-ai-chips button {
  flex: none;
  min-height: 30px;
  padding: 0 11px;
  border-radius: 99px;
  border: 1px solid var(--w-line, #cbd5e1);
  background: var(--w-in, #f1f5f9);
  color: var(--w-fg, #123548);
  font: 600 11px Manrope, system-ui, sans-serif;
  cursor: pointer;
  white-space: nowrap;
}
#mw-ai-form {
  display: flex;
  gap: 7px;
  padding: 10px 12px calc(10px + env(safe-area-inset-bottom, 0px));
  border-top: 1px solid var(--w-line, #e2e8f0);
}
#mw-ai-input {
  flex: 1;
  min-width: 0;
  min-height: 40px;
  padding: 0 13px;
  border-radius: 14px;
  border: 1px solid var(--w-line, #cbd5e1);
  background: var(--w-in, #f8fafc);
  color: var(--w-fg, #123548);
  font: 500 13px Manrope, system-ui, sans-serif;
  outline: none;
}
#mw-ai-input:focus { border-color: var(--w-ac, #075e62); }
#mw-ai-send {
  min-width: 44px;
  min-height: 40px;
  padding: 0 14px;
  border-radius: 14px;
  border: 0;
  background: var(--w-primary, #103e4e);
  color: #fff;
  font: 700 12.5px Manrope, system-ui, sans-serif;
  cursor: pointer;
}
#mw-ask-well-btn { margin-top: 6px; }
@media (max-width: 820px) {
  #mw-ai-panel {
    inset: auto 0 0 0;
    width: 100%;
    height: 82dvh;
    border-radius: 24px 24px 0 0;
    right: 0;
    bottom: 0;
  }
}
`;
document.head.append(style);

const dock = window.__mwEnsureDock ? window.__mwEnsureDock() : (() => {
  const d = document.createElement("div");
  d.id = "mw-quick-dock";
  document.body.append(d);
  return d;
})();

const btn = document.createElement("button");
btn.id = "mw-btn-ai";
btn.type = "button";
btn.setAttribute("aria-pressed", "false");
btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/><path d="M19 15l.9 2.1L22 18l-2.1.9L19 21l-.9-2.1L16 18l2.1-.9z"/></svg><span>AI Bot</span>`;
const profileBtn = document.getElementById("mw-btn-profile");
if (profileBtn) dock.insertBefore(btn, profileBtn);
else dock.append(btn);

const panel = document.createElement("section");
panel.id = "mw-ai-panel";
panel.setAttribute("role", "dialog");
panel.setAttribute("aria-label", "MapMyWater AI Bot");
panel.hidden = true;
panel.innerHTML = `
  <div class="ai-head">
    <div class="ai-title">
      <div class="ai-badge" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3l1.8 4.6L18.5 9l-4.7 1.4L12 15l-1.8-4.6L5.5 9l4.7-1.4z"/></svg>
      </div>
      <div>
        <strong>AquaBot · AI Assistant</strong>
        <small id="ai-subtitle">Grounded in live CGWB telemetry</small>
      </div>
    </div>
    <button type="button" class="ai-close" id="ai-close" aria-label="Close AI Bot">&times;</button>
  </div>
  <div id="mw-ai-msgs" role="log" aria-live="polite"></div>
  <div id="mw-ai-chips" aria-label="Quick questions"></div>
  <form id="mw-ai-form">
    <input id="mw-ai-input" type="text" placeholder="Ask about a well, state, drought, or GEC-2015…" autocomplete="off" aria-label="Ask AquaBot">
    <button id="mw-ai-send" type="submit">Ask</button>
  </form>
`;
document.body.append(panel);

const msgs = panel.querySelector("#mw-ai-msgs");
const chipsEl = panel.querySelector("#mw-ai-chips");
const input = panel.querySelector("#mw-ai-input");
const fmt = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" });

let stations = [];
let importedAt = null;
let selectedStation = null;

const QUICK_PROMPTS = [
  "Maharashtra drought status",
  "Top 5 deepest wells",
  "Data freshness",
  "Flagged outliers",
  "Compare Maharashtra & Tamil Nadu",
  "Explain GEC-2015",
];

function median(arr) {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return (s[(s.length - 1) >> 1] + s[s.length >> 1]) / 2;
}
function isOutlier(s) {
  return s.quality === "outlier_extreme" || Math.abs(s.latest?.levelMeters ?? 0) > 200;
}
function ageHours(s) {
  return (Date.now() - Date.parse(s.latest?.observedAt)) / 3600000;
}
function freshnessLabel(s) {
  const h = ageHours(s);
  return !Number.isFinite(h) || h < 0 ? "Unknown" : h <= 12 ? "Recent" : h <= 48 ? "Delayed" : "Stale";
}
function stressLabel(p10, p20) {
  return p20 >= 40 || p10 >= 75 ? "Severe" : p20 >= 20 || p10 >= 50 ? "High" : p10 >= 25 ? "Moderate" : "Low";
}
function norm(str) {
  return String(str || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

function summarizeGroup(list, label) {
  const clean = list.filter(s => !isOutlier(s));
  const flagged = list.length - clean.length;
  const levels = clean.map(s => s.latest.levelMeters);
  const med = median(levels);
  const p10 = clean.length ? (clean.filter(s => Math.abs(s.latest.levelMeters) >= 10).length * 100) / clean.length : 0;
  const p20 = clean.length ? (clean.filter(s => Math.abs(s.latest.levelMeters) >= 20).length * 100) / clean.length : 0;
  const recent = list.filter(s => freshnessLabel(s) === "Recent").length;
  const delayed = list.filter(s => freshnessLabel(s) === "Delayed").length;
  const stale = list.filter(s => freshnessLabel(s) === "Stale").length;
  const deepest = clean.length ? clean.reduce((a, b) => Math.abs(b.latest.levelMeters) > Math.abs(a.latest.levelMeters) ? b : a) : list[0];
  const band = stressLabel(p10, p20);
  const lines = [
    `${label} — ${list.length.toLocaleString("en-IN")} CGWB wells`,
    `• Median level: ${med !== null ? med.toFixed(2) + " m" : "—"} (raw signed NWDP values)`,
    `• Depth ≥10 m: ${p10.toFixed(1)}% · Depth ≥20 m: ${p20.toFixed(1)}% → ${band} depth stress`,
    `• Freshness: ${recent} recent · ${delayed} delayed · ${stale} stale`,
  ];
  if (deepest) lines.push(`• Deepest (non-outlier): ${deepest.name} (${deepest.district}) at ${deepest.latest.levelMeters} m`);
  if (flagged) lines.push(`• Note: ${flagged} extreme outlier${flagged === 1 ? "" : "s"} (>200 m) excluded from median.`);
  return { text: lines.join("\n"), deepest, band, med, p10, p20 };
}

function addMsg(role, text, actions = []) {
  const div = document.createElement("div");
  div.className = `ai-msg ${role}`;
  div.textContent = text;
  if (actions.length) {
    const bar = document.createElement("div");
    bar.className = "ai-actions";
    for (const a of actions) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = a.label;
      b.onclick = a.onClick;
      bar.append(b);
    }
    div.append(bar);
  }
  msgs.append(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function stationReply(s, prefix = "") {
  const h = Math.max(0, Math.floor(ageHours(s)));
  const flag = isOutlier(s);
  const distList = stations.filter(x => x.state === s.state && x.district === s.district && !isOutlier(x));
  const distMed = median(distList.map(x => x.latest.levelMeters));
  const lines = [
    `${prefix}${s.name} (${s.district}, ${s.state})`,
    `• Reported level: ${s.latest.levelMeters} m${flag ? " ⚠️ Flagged extreme outlier (>200 m)" : ""}`,
    `• Observed: ${fmt.format(new Date(s.latest.observedAt))} IST (${freshnessLabel(s)}, ${h} h old)`,
    `• Agency: ${s.agency || "CGWB"}${s.rlMsl != null ? ` · RL (MSL): ${s.rlMsl} m` : ""}${s.block ? ` · Block: ${s.block}` : ""}`,
  ];
  if (distMed !== null && !flag) {
    const diff = s.latest.levelMeters - distMed;
    lines.push(`• vs ${s.district} median (${distMed.toFixed(2)} m): ${diff >= 0 ? "+" : ""}${diff.toFixed(2)} m (${diff < -0.5 ? "deeper than district median" : diff > 0.5 ? "shallower than district median" : "near district median"})`);
  }
  if (flag) {
    lines.push("• Data caution: Verify sensor calibration before using this value in engineering reports.");
  }
  return {
    text: lines.join("\n"),
    actions: [
      { label: "Open on Map", onClick: () => { panel.hidden = true; btn.setAttribute("aria-pressed", "false"); window.dispatchEvent(new CustomEvent("mw-focus", { detail: s })); } },
      { label: "3D Depth", onClick: () => { panel.hidden = true; btn.setAttribute("aria-pressed", "false"); window.__mwSet3D?.(true); window.dispatchEvent(new CustomEvent("mw-focus", { detail: s })); } },
    ],
  };
}

function answerLocally(rawQ) {
  const q = norm(rawQ);
  if (!stations.length) {
    return { text: "Station data is still loading. Please try again in a moment." };
  }

  // 1. Selected-well contextual questions
  if (selectedStation && /\b(this well|selected|explain this|current well|compare this)\b/.test(q)) {
    return stationReply(selectedStation, "Currently selected well:\n");
  }

  // 2. Compare two states
  const states = [...new Set(stations.map(s => s.state))];
  const matchedStates = states.filter(st => {
    const n = norm(st);
    return n.length >= 3 && (q.includes(n) || (n === "tamil nadu" && /\btn\b/.test(q)) || (n === "maharashtra" && /\bmh\b/.test(q)));
  });
  if (matchedStates.length >= 2 && /\b(compare|vs|versus|between)\b/.test(q)) {
    const a = summarizeGroup(stations.filter(s => s.state === matchedStates[0]), matchedStates[0]);
    const b = summarizeGroup(stations.filter(s => s.state === matchedStates[1]), matchedStates[1]);
    return {
      text: `${matchedStates[0]} vs ${matchedStates[1]}\n\n${a.text}\n\n${b.text}`,
      actions: [{ label: "Open Drought Monitor", onClick: () => { panel.hidden = true; document.getElementById("mw-btn-drought")?.click(); } }],
    };
  }

  // 3. Exact or strong station name match
  if (!/\b(drought|deepest|shallowest|outlier|freshness|stale|gec|compare|how many|missing)\b/.test(q)) {
    const exact = stations.find(s => norm(s.name) === q);
    if (exact) return stationReply(exact);
    const hit = stations.find(s => {
      const n = norm(s.name);
      return n.length >= 5 && q.includes(n);
    });
    if (hit) return stationReply(hit);
  }

  // 4. Drought / Maharashtra district ranking
  if (/\b(drought|marathwada|scarcity|tanker|stress)\b/.test(q)) {
    const targetState = matchedStates[0] || "Maharashtra";
    const list = stations.filter(s => s.state === targetState && !isOutlier(s));
    const sum = summarizeGroup(stations.filter(s => s.state === targetState), `${targetState} Drought Screening`);
    const byDist = new Map();
    for (const s of list) {
      if (!byDist.has(s.district)) byDist.set(s.district, []);
      byDist.get(s.district).push(s.latest.levelMeters);
    }
    const top = [...byDist.entries()]
      .map(([d, vals]) => ({ d, n: vals.length, m: median(vals) }))
      .sort((a, b) => a.m - b.m)
      .slice(0, 5);
    const rankLines = top.map((r, i) => `${i + 1}. ${r.d}: ${r.m.toFixed(2)} m (${r.n} wells)`).join("\n");
    return {
      text: `${sum.text}\n\nDeepest districts (by median):\n${rankLines}\n\nNote: This is DWLR depth screening, not an official IMD/state drought declaration.`,
      actions: [
        { label: "Open Drought Monitor", onClick: () => { panel.hidden = true; document.getElementById("mw-btn-drought")?.click(); } },
        { label: "View 3D Depth", onClick: () => { panel.hidden = true; window.__mwSet3D?.(true); } },
      ],
    };
  }

  // 5. Deepest / Shallowest wells
  if (/\b(deepest|lowest|worst|shallowest|highest)\b/.test(q)) {
    const wantShallow = /\b(shallowest|highest)\b/.test(q);
    const scope = matchedStates[0] ? stations.filter(s => s.state === matchedStates[0]) : stations;
    const clean = scope.filter(s => !isOutlier(s));
    const sorted = [...clean].sort((a, b) => wantShallow
      ? b.latest.levelMeters - a.latest.levelMeters
      : a.latest.levelMeters - b.latest.levelMeters);
    const top = sorted.slice(0, 5);
    const label = `${wantShallow ? "Shallowest" : "Deepest"} 5 wells${matchedStates[0] ? ` in ${matchedStates[0]}` : " in India"} (outliers >200 m excluded):`;
    const body = top.map((s, i) => `${i + 1}. ${s.name} (${s.district}, ${s.state}): ${s.latest.levelMeters} m`).join("\n");
    return {
      text: `${label}\n${body}`,
      actions: top[0] ? [
        { label: `Open ${top[0].name}`, onClick: () => { panel.hidden = true; window.dispatchEvent(new CustomEvent("mw-focus", { detail: top[0] })); } },
      ] : [],
    };
  }

  // 6. Outliers / anomalies
  if (/\b(outlier|anomal|flagged|error|sensor|200|949|923)\b/.test(q)) {
    const flagged = stations.filter(isOutlier);
    if (!flagged.length) return { text: "No extreme outliers (>200 m) are currently flagged in the active snapshot." };
    const lines = flagged.slice(0, 8).map(s => `• ${s.name} (${s.district}, ${s.state}): ${s.latest.levelMeters} m`);
    return {
      text: `Found ${flagged.length} flagged extreme reading${flagged.length === 1 ? "" : "s"} (|level| > 200 m):\n${lines.join("\n")}\n\nRaw NWDP values are preserved transparently and excluded from drought medians pending field sensor verification.`,
      actions: [{ label: `Inspect ${flagged[0].name}`, onClick: () => { panel.hidden = true; window.dispatchEvent(new CustomEvent("mw-focus", { detail: flagged[0] })); } }],
    };
  }

  // 7. Freshness / Coverage / Missing states
  if (/\b(fresh|stale|delayed|recent|updated|coverage|missing|bihar|assam|nagaland|how many|count|total|source)\b/.test(q)) {
    const recent = stations.filter(s => freshnessLabel(s) === "Recent").length;
    const delayed = stations.filter(s => freshnessLabel(s) === "Delayed").length;
    const stale = stations.filter(s => freshnessLabel(s) === "Stale").length;
    const stateCount = new Set(stations.map(s => s.state)).size;
    const distCount = new Set(stations.map(s => `${s.state}|${s.district}`)).size;
    return {
      text:
        `Live Network Coverage (${stations.length.toLocaleString("en-IN")} CGWB wells)\n` +
        `• Geography: ${stateCount} states/UTs · ${distCount} districts\n` +
        `• Freshness: ${recent} recent (≤12 h) · ${delayed} delayed (12–48 h) · ${stale} stale (>48 h)\n` +
        `• Missing/empty upstream: Bihar, Assam, and Nagaland had no recent 6-hourly rows in the last refresh window; block field is mostly absent upstream.\n` +
        `• Source: NWDP (nwdp.nwic.gov.in) · Updated ${importedAt ? fmt.format(new Date(importedAt)) + " IST" : "from snapshot"}`,
    };
  }

  // 8. GEC-2015 / DSS / methodology / negative values / 3D
  if (/\b(gec|dss|stage|critical|safe|over explo|negative|sign|mbgl|bgl|3d|methodology|formula)\b/.test(q)) {
    if (/\b(negative|sign|mbgl|bgl)\b/.test(q)) {
      return {
        text: "Sign convention: MapMyWater preserves exact signed readings from CGWB/NWDP (most are negative, e.g. −7.485 m). Do not assume elevation vs. depth below ground level (m bgl) without station-level RL/reference verification.",
      };
    }
    if (/\b3d\b/.test(q)) {
      return {
        text: "3D Depth mode renders extruded hexagonal columns at each well's coordinates. Column height is proportional to |reported level| (capped at 100 m for visual clarity). Click any pillar or use Focus Maharashtra to inspect regional depth patterns.",
        actions: [{ label: "Turn on 3D Depth", onClick: () => { panel.hidden = true; window.__mwSet3D?.(true); } }],
      };
    }
    return {
      text:
        "CGWB GEC-2015 Stage of Extraction categories (used in Decision Support System):\n" +
        "• Safe: ≤ 70%\n" +
        "• Semi-critical: > 70% to 90%\n" +
        "• Critical: > 90% to 100%\n" +
        "• Over-exploited: > 100%\n" +
        "Note: A falling water-level trend alone does not classify an assessment unit as Critical or Over-exploited — extraction vs. extractable recharge is required.",
    };
  }

  // 9. District match
  const matchedDist = stations.find(s => norm(s.district).length >= 4 && q.includes(norm(s.district)));
  if (matchedDist) {
    const list = stations.filter(s => s.state === matchedDist.state && s.district === matchedDist.district);
    const res = summarizeGroup(list, `${matchedDist.district}, ${matchedDist.state}`);
    return {
      text: res.text,
      actions: res.deepest ? [{ label: "Open on Map", onClick: () => { panel.hidden = true; window.dispatchEvent(new CustomEvent("mw-focus", { detail: res.deepest })); } }] : [],
    };
  }

  // 10. Single state match
  if (matchedStates.length === 1) {
    const st = matchedStates[0];
    const res = summarizeGroup(stations.filter(s => s.state === st), st);
    return {
      text: res.text,
      actions: [
        res.deepest ? { label: "Zoom to deepest", onClick: () => { panel.hidden = true; window.dispatchEvent(new CustomEvent("mw-focus", { detail: res.deepest })); } } : null,
        { label: "Drought Monitor", onClick: () => { panel.hidden = true; document.getElementById("mw-btn-drought")?.click(); } },
      ].filter(Boolean),
    };
  }

  // 11. Partial station name search fallback
  const tokens = q.split(" ").filter(t => t.length >= 4 && !["what", "when", "where", "show", "tell", "about", "well", "wells", "level", "status", "give", "india"].includes(t));
  if (tokens.length) {
    const matches = stations.filter(s => tokens.some(t => norm(s.name).includes(t))).slice(0, 5);
    if (matches.length === 1) return stationReply(matches[0]);
    if (matches.length > 1) {
      return {
        text: `Matching stations:\n` + matches.map(s => `• ${s.name} (${s.district}, ${s.state}): ${s.latest.levelMeters} m`).join("\n"),
        actions: matches.slice(0, 3).map(s => ({ label: s.name, onClick: () => { panel.hidden = true; window.dispatchEvent(new CustomEvent("mw-focus", { detail: s })); } })),
      };
    }
  }

  return {
    text:
      "I can answer instant questions using live MapMyWater CGWB data:\n" +
      "• Any well name (e.g. \"Yedda_2\" or \"Gopalpura_1\")\n" +
      "• Any state or district (e.g. \"Maharashtra drought status\", \"Latur\")\n" +
      "• Rankings (\"Top 5 deepest wells\", \"Shallowest wells in Gujarat\")\n" +
      "• Comparisons (\"Compare Maharashtra & Tamil Nadu\")\n" +
      "• Coverage, outliers, 3D mode, or GEC-2015 methodology.",
  };
}

async function ask(question) {
  const q = question.trim();
  if (!q) return;
  addMsg("user", q);
  input.value = "";

  // Ensure data is loaded
  if (!stations.length && window.__mwGetData) {
    const d = await window.__mwGetData();
    stations = d?.stations || [];
    importedAt = d?.importedAt || null;
  }

  // Optional serverless Gemini upgrade (silently falls back to instant local engine if no key configured)
  try {
    const res = await fetch("/api/v1/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: q, selectedId: selectedStation?.id || null }),
    });
    if (res.ok) {
      const data = await res.json();
      if (data?.mode === "llm" && data.answer) {
        addMsg("bot", data.answer);
        return;
      }
    }
  } catch {
    // Offline/static fallback cleanly uses local grounded engine
  }

  const reply = answerLocally(q);
  addMsg("bot", reply.text, reply.actions || []);
}

for (const prompt of QUICK_PROMPTS) {
  const c = document.createElement("button");
  c.type = "button";
  c.textContent = prompt;
  c.onclick = () => ask(prompt);
  chipsEl.append(c);
}

async function openPanel(prefill = null) {
  panel.hidden = false;
  btn.setAttribute("aria-pressed", "true");
  if (!stations.length && window.__mwGetData) {
    const d = await window.__mwGetData();
    stations = d?.stations || [];
    importedAt = d?.importedAt || null;
    if (stations.length) {
      panel.querySelector("#ai-subtitle").textContent =
        `Grounded in ${stations.length.toLocaleString("en-IN")} live CGWB wells`;
    }
  }
  if (!msgs.children.length) {
    addMsg(
      "bot",
      "Hi! I'm AquaBot. Ask me about any well, state, district, drought screening, flagged outliers, or GEC-2015 methodology — every answer comes directly from MapMyWater's real CGWB data."
    );
  }
  if (prefill) ask(prefill);
  else input.focus({ preventScroll: true });
}

btn.onclick = () => {
  if (panel.hidden) openPanel();
  else { panel.hidden = true; btn.setAttribute("aria-pressed", "false"); }
};
panel.querySelector("#ai-close").onclick = () => {
  panel.hidden = true;
  btn.setAttribute("aria-pressed", "false");
};
panel.querySelector("#mw-ai-form").onsubmit = e => {
  e.preventDefault();
  ask(input.value);
};
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !panel.hidden) {
    panel.hidden = true;
    btn.setAttribute("aria-pressed", "false");
  }
});

// Add one-tap "Ask AI" button inside the well detail card
function syncAskWellButton() {
  const detail = document.getElementById("mw-detail");
  if (!detail) return;
  let askBtn = document.getElementById("mw-ask-well-btn");
  if (!askBtn) {
    askBtn = document.createElement("button");
    askBtn.id = "mw-ask-well-btn";
    askBtn.type = "button";
    askBtn.className = "mw-btn";
    askBtn.textContent = "✦ Ask AI";
    const saveBtn = document.getElementById("mw-save-well-btn") || document.getElementById("mw-copy");
    if (saveBtn) saveBtn.after(askBtn);
    else detail.append(askBtn);
    askBtn.onclick = () => {
      if (selectedStation) openPanel(`Explain this well`);
    };
  }
}

window.addEventListener("mw-station-selected", e => {
  selectedStation = e.detail;
  syncAskWellButton();
});
window.addEventListener("mw-station", e => {
  selectedStation = e.detail;
  syncAskWellButton();
});
syncAskWellButton();
})();
