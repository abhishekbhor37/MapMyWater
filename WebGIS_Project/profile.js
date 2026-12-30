(() => {
"use strict";

const USERS_KEY = "mmw.profiles.v1";
const SESSION_KEY = "mmw.session.v1";

const style = document.createElement("style");
style.textContent = `
#mw-profile-modal {
  position: fixed;
  inset: 0;
  z-index: 5300;
  background: rgba(8, 22, 34, 0.48);
  backdrop-filter: blur(8px);
  -webkit-backdrop-filter: blur(8px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 16px;
  font-family: Manrope, system-ui, sans-serif;
  box-sizing: border-box;
}
#mw-profile-modal[hidden] { display: none !important; }
#mw-profile-modal .pf-card {
  width: min(470px, 100%);
  max-height: 92dvh;
  overflow: auto;
  background: var(--w-card, #ffffff);
  color: var(--w-fg, #123548);
  border: 1px solid var(--w-line, #d7e5eb);
  border-radius: 24px;
  padding: 22px;
  box-shadow: 0 24px 60px rgba(8, 22, 34, 0.28);
  box-sizing: border-box;
}
#mw-profile-modal .pf-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}
#mw-profile-modal h2 { margin: 0; font-size: 20px; letter-spacing: -.03em; }
#mw-profile-modal .pf-tabs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 6px;
  background: var(--w-in, #edf4f6);
  padding: 4px;
  border-radius: 14px;
  margin-bottom: 14px;
}
#mw-profile-modal .pf-tabs button {
  min-height: 38px;
  border: 0;
  border-radius: 11px;
  background: transparent;
  color: var(--w-dim, #506978);
  font: 700 13px Manrope, system-ui, sans-serif;
  cursor: pointer;
}
#mw-profile-modal .pf-tabs button[aria-pressed="true"] {
  background: var(--w-card, #fff);
  color: var(--w-fg, #123548);
  box-shadow: 0 2px 6px rgba(10,30,45,0.1);
}
#mw-profile-modal label {
  display: block;
  font-size: 12px;
  font-weight: 700;
  color: var(--w-dim, #506978);
  margin-bottom: 10px;
}
#mw-profile-modal input, #mw-profile-modal select {
  display: block;
  width: 100%;
  margin-top: 4px;
  min-height: 42px;
  padding: 8px 12px;
  border-radius: 12px;
  border: 1px solid var(--w-line, #cbd5e1);
  background: var(--w-in, #f8fafc);
  color: var(--w-fg, #123548);
  font: 600 14px Manrope, system-ui, sans-serif;
  box-sizing: border-box;
}
#mw-profile-modal .pf-btn {
  min-height: 42px;
  padding: 0 16px;
  border-radius: 12px;
  border: 1px solid var(--w-line, #cbd5e1);
  background: var(--w-in, #f1f5f9);
  color: var(--w-fg, #123548);
  font: 700 13px Manrope, system-ui, sans-serif;
  cursor: pointer;
}
#mw-profile-modal .pf-btn.primary {
  width: 100%;
  background: var(--w-primary, #103e4e);
  color: #ffffff;
  border-color: transparent;
}
#mw-profile-modal .pf-btn.danger {
  color: #b91c1c;
  border-color: #fecaca;
}
#mw-profile-modal .pf-msg {
  font-size: 12.5px;
  margin: 8px 0 0;
  min-height: 18px;
}
#mw-profile-modal .pf-avatar {
  width: 48px;
  height: 48px;
  border-radius: 50%;
  display: grid;
  place-items: center;
  background: linear-gradient(135deg, #075e62, #103e4e);
  color: #fff;
  font-weight: 800;
  font-size: 18px;
  flex-shrink: 0;
}
#mw-profile-modal .pf-saved-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 8px;
  padding: 9px 10px;
  border-radius: 12px;
  background: var(--w-in, #f1f5f9);
  margin-top: 6px;
  font-size: 12.5px;
}
#mw-profile-modal .pf-local-note {
  margin-top: 12px;
  padding: 9px 11px;
  border-radius: 10px;
  font-size: 11px;
  color: var(--w-dim, #506978);
  background: var(--w-in, #f1f5f9);
}
#mw-save-well-btn {
  margin-top: 6px;
}
`;
document.head.append(style);

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}
function writeJson(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
}

async function hashPassword(password, salt) {
  const data = new TextEncoder().encode(`${salt}:${password}`);
  if (window.crypto?.subtle) {
    const buf = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
  }
  // Fallback non-crypto checksum only if subtle crypto unavailable on insecure origin
  let h = 2166136261;
  for (const byte of data) { h ^= byte; h = Math.imul(h, 16777619); }
  return "fnv-" + (h >>> 0).toString(16);
}

function makeSalt() {
  const bytes = new Uint8Array(12);
  if (window.crypto?.getRandomValues) crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return [...bytes].map(b => b.toString(16).padStart(2, "0")).join("");
}

function getUsers() { return readJson(USERS_KEY, {}); }
function getSession() {
  const email = readJson(SESSION_KEY, null);
  if (!email) return null;
  return getUsers()[email] || null;
}
function initials(name) {
  return String(name || "U").trim().split(/\s+/).slice(0, 2).map(p => p[0]?.toUpperCase() || "").join("") || "U";
}

const dock = window.__mwEnsureDock ? window.__mwEnsureDock() : (() => {
  const d = document.createElement("div");
  d.id = "mw-quick-dock";
  document.body.append(d);
  return d;
})();

const btn = document.createElement("button");
btn.id = "mw-btn-profile";
btn.type = "button";
dock.append(btn);

function refreshButton() {
  const user = getSession();
  btn.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="8" r="4"/><path d="M4 20c1.5-4 5-6 8-6s6.5 2 8 6"/></svg><span>${user ? initials(user.name) + " · Profile" : "Sign in"}</span>`;
}
refreshButton();

const modal = document.createElement("div");
modal.id = "mw-profile-modal";
modal.setAttribute("role", "dialog");
modal.setAttribute("aria-modal", "true");
modal.setAttribute("aria-label", "User profile");
modal.hidden = true;
modal.innerHTML = `<div class="pf-card" id="pf-card"></div>`;
document.body.append(modal);

const card = modal.querySelector("#pf-card");
let currentStation = null;

function renderAuth(tab = "login", msg = "", isError = true) {
  card.innerHTML = `
    <div class="pf-head">
      <h2>${tab === "login" ? "Sign in to MapMyWater" : "Create Profile"}</h2>
      <button type="button" class="pf-btn" id="pf-close" aria-label="Close" style="min-height:36px;padding:0 12px">&times;</button>
    </div>
    <div class="pf-tabs">
      <button type="button" id="pf-tab-login" aria-pressed="${tab === "login"}">Sign in</button>
      <button type="button" id="pf-tab-reg" aria-pressed="${tab === "register"}">Register</button>
    </div>
    <form id="pf-form" novalidate>
      ${tab === "register" ? `
        <label>Full name<input type="text" id="pf-name" required placeholder="e.g. Aarav Patil"></label>
      ` : ""}
      <label>Email address<input type="email" id="pf-email" required placeholder="you@example.com"></label>
      <label>Password<input type="password" id="pf-pass" required minlength="6" placeholder="At least 6 characters"></label>
      ${tab === "register" ? `
        <label>Confirm password<input type="password" id="pf-pass2" required minlength="6" placeholder="Re-enter password"></label>
        <label>Role
          <select id="pf-role">
            <option>Citizen</option>
            <option>Farmer</option>
            <option>Researcher</option>
            <option>Water Engineer</option>
            <option>Planner / Govt Official</option>
          </select>
        </label>
        <label>Preferred State
          <select id="pf-state">
            <option value="Maharashtra" selected>Maharashtra</option>
            <option>Andhra Pradesh</option><option>Gujarat</option><option>Karnataka</option>
            <option>Kerala</option><option>Madhya Pradesh</option><option>Rajasthan</option>
            <option>Tamil Nadu</option><option>Telangana</option><option>Uttar Pradesh</option>
            <option>West Bengal</option><option>Goa</option><option>Delhi</option>
          </select>
        </label>
      ` : ""}
      <button type="submit" class="pf-btn primary">${tab === "login" ? "Sign in" : "Create local profile"}</button>
      <div class="pf-msg" id="pf-msg" style="color:${isError ? "#b91c1c" : "#0f766e"}"></div>
    </form>
    <div class="pf-local-note">
      Passwords are stored salted &amp; SHA-256 hashed in this browser only (localStorage). No personal data leaves your device. Connect Firebase Auth for cloud multi-device accounts.
    </div>
  `;
  card.querySelector("#pf-msg").textContent = msg;
  card.querySelector("#pf-close").onclick = () => { modal.hidden = true; };
  card.querySelector("#pf-tab-login").onclick = () => renderAuth("login");
  card.querySelector("#pf-tab-reg").onclick = () => renderAuth("register");

  card.querySelector("#pf-form").onsubmit = async e => {
    e.preventDefault();
    const email = card.querySelector("#pf-email").value.trim().toLowerCase();
    const pass = card.querySelector("#pf-pass").value;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return renderAuth(tab, "Enter a valid email address.");
    }
    if (pass.length < 6) {
      return renderAuth(tab, "Password must be at least 6 characters.");
    }
    const users = getUsers();
    if (tab === "register") {
      const name = card.querySelector("#pf-name").value.trim();
      const pass2 = card.querySelector("#pf-pass2").value;
      if (!name) return renderAuth(tab, "Please enter your full name.");
      if (pass !== pass2) return renderAuth(tab, "Passwords do not match.");
      if (users[email]) return renderAuth(tab, "An account with this email already exists.");
      const salt = makeSalt();
      const passwordHash = await hashPassword(pass, salt);
      users[email] = {
        name,
        email,
        salt,
        passwordHash,
        role: card.querySelector("#pf-role").value,
        state: card.querySelector("#pf-state").value,
        savedWells: [],
        createdAt: new Date().toISOString(),
      };
      writeJson(USERS_KEY, users);
      writeJson(SESSION_KEY, email);
      refreshButton();
      syncSaveWellButton();
      renderProfile();
    } else {
      const account = users[email];
      if (!account) return renderAuth(tab, "No local profile found for this email.");
      const hash = await hashPassword(pass, account.salt);
      if (hash !== account.passwordHash) return renderAuth(tab, "Incorrect password.");
      writeJson(SESSION_KEY, email);
      refreshButton();
      syncSaveWellButton();
      renderProfile();
    }
  };
}

function renderProfile() {
  const user = getSession();
  if (!user) return renderAuth("login");
  const saved = Array.isArray(user.savedWells) ? user.savedWells : [];

  card.innerHTML = `
    <div class="pf-head">
      <h2>My Profile</h2>
      <button type="button" class="pf-btn" id="pf-close" aria-label="Close" style="min-height:36px;padding:0 12px">&times;</button>
    </div>
    <div style="display:flex;align-items:center;gap:12px;margin-bottom:16px">
      <div class="pf-avatar">${initials(user.name)}</div>
      <div style="min-width:0">
        <strong style="display:block;font-size:17px" id="pf-user-name"></strong>
        <small style="display:block;color:var(--w-dim,#506978)" id="pf-user-meta"></small>
      </div>
    </div>
    <div style="margin-bottom:14px">
      <strong style="font-size:12px;text-transform:uppercase;letter-spacing:.1em;color:var(--w-dim,#506978)">Saved wells (${saved.length})</strong>
      <div id="pf-saved-list"></div>
    </div>
    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">
      <button type="button" class="pf-btn" id="pf-focus-state">Focus ${user.state}</button>
      <button type="button" class="pf-btn" id="pf-logout">Sign out</button>
      <button type="button" class="pf-btn danger" id="pf-delete">Delete profile</button>
    </div>
    <div class="pf-local-note">Stored locally in this browser · Signed in as ${user.email}</div>
  `;
  card.querySelector("#pf-user-name").textContent = user.name;
  card.querySelector("#pf-user-meta").textContent = `${user.role} · Preferred: ${user.state}`;

  const list = card.querySelector("#pf-saved-list");
  if (!saved.length) {
    const empty = document.createElement("div");
    empty.style.cssText = "font-size:12.5px;color:var(--w-dim,#506978);padding:10px 0";
    empty.textContent = "Click any well on the map and tap “Save well” to bookmark it here.";
    list.append(empty);
  } else {
    for (const w of saved) {
      const item = document.createElement("div");
      item.className = "pf-saved-item";
      const label = document.createElement("span");
      label.textContent = `${w.name} · ${w.district}, ${w.state}`;
      const actions = document.createElement("span");
      actions.style.cssText = "display:flex;gap:4px;flex-shrink:0";
      const go = document.createElement("button");
      go.type = "button";
      go.className = "pf-btn";
      go.style.cssText = "min-height:30px;padding:0 9px;font-size:11.5px";
      go.textContent = "Open";
      go.onclick = () => {
        const all = window.__mwGetStations?.() || [];
        const full = all.find(s => s.id === w.id) || w;
        modal.hidden = true;
        window.dispatchEvent(new CustomEvent("mw-focus", { detail: full }));
      };
      const rm = document.createElement("button");
      rm.type = "button";
      rm.className = "pf-btn";
      rm.style.cssText = "min-height:30px;padding:0 9px;font-size:11.5px";
      rm.textContent = "×";
      rm.setAttribute("aria-label", `Remove ${w.name}`);
      rm.onclick = () => {
        const users = getUsers();
        users[user.email].savedWells = (users[user.email].savedWells || []).filter(x => x.id !== w.id);
        writeJson(USERS_KEY, users);
        syncSaveWellButton();
        renderProfile();
      };
      actions.append(go, rm);
      item.append(label, actions);
      list.append(item);
    }
  }

  card.querySelector("#pf-close").onclick = () => { modal.hidden = true; };
  card.querySelector("#pf-focus-state").onclick = () => {
    const all = window.__mwGetStations?.() || [];
    const target = all.find(s => s.state === user.state);
    modal.hidden = true;
    if (target) window.dispatchEvent(new CustomEvent("mw-focus", { detail: target }));
  };
  card.querySelector("#pf-logout").onclick = () => {
    try { localStorage.removeItem(SESSION_KEY); } catch {}
    refreshButton();
    syncSaveWellButton();
    renderAuth("login", "Signed out.", false);
  };
  card.querySelector("#pf-delete").onclick = () => {
    const users = getUsers();
    delete users[user.email];
    writeJson(USERS_KEY, users);
    try { localStorage.removeItem(SESSION_KEY); } catch {}
    refreshButton();
    syncSaveWellButton();
    renderAuth("register", "Local profile deleted.", false);
  };
}

function syncSaveWellButton() {
  const detail = document.getElementById("mw-detail");
  if (!detail) return;
  let saveBtn = document.getElementById("mw-save-well-btn");
  if (!saveBtn) {
    saveBtn = document.createElement("button");
    saveBtn.id = "mw-save-well-btn";
    saveBtn.type = "button";
    saveBtn.className = "mw-btn";
    const copyBtn = document.getElementById("mw-copy");
    if (copyBtn) copyBtn.after(saveBtn);
    else detail.append(saveBtn);
  }
  const user = getSession();
  const saved = Boolean(user && currentStation && (user.savedWells || []).some(w => w.id === currentStation.id));
  saveBtn.textContent = saved ? "★ Saved" : "☆ Save well";
  saveBtn.onclick = () => {
    if (!currentStation) return;
    const u = getSession();
    if (!u) {
      modal.hidden = false;
      renderAuth("login", "Sign in or register to save wells to your profile.", false);
      return;
    }
    const users = getUsers();
    const list = users[u.email].savedWells || [];
    const idx = list.findIndex(w => w.id === currentStation.id);
    if (idx >= 0) list.splice(idx, 1);
    else list.unshift({
      id: currentStation.id,
      name: currentStation.name,
      district: currentStation.district,
      state: currentStation.state,
      latitude: currentStation.latitude,
      longitude: currentStation.longitude,
      latest: currentStation.latest,
    });
    users[u.email].savedWells = list;
    writeJson(USERS_KEY, users);
    syncSaveWellButton();
  };
}

window.addEventListener("mw-station-selected", e => {
  currentStation = e.detail;
  syncSaveWellButton();
});
window.addEventListener("mw-station", e => {
  currentStation = e.detail;
  syncSaveWellButton();
});

btn.onclick = () => {
  modal.hidden = false;
  if (getSession()) renderProfile();
  else renderAuth("login");
};
modal.onclick = e => { if (e.target === modal) modal.hidden = true; };
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !modal.hidden) modal.hidden = true;
});
syncSaveWellButton();
})();
