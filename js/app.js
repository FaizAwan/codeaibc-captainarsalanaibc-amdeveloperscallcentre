/* CodeAIBC Call Centre demo - front-end login and tenant list.
   Works fully in the browser (no server). Demo login: admin / admin123 */

const DEMO_USER = { username: "admin", password: "admin123", name: "Administrator" };
const SESSION_KEY = "cc_session";
const TENANTS_KEY = "cc_tenants";

/* ---------- storage helpers ---------- */

function loadTenants() {
  try {
    const raw = localStorage.getItem(TENANTS_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) {
    console.warn("Could not read saved tenants, using defaults.", e);
  }
  return [
    { id: 1, name: "Acme Support", status: "active" },
    { id: 2, name: "Globex Helpdesk", status: "active" },
    { id: 3, name: "Initech Sales", status: "blocked" }
  ];
}

function saveTenants(tenants) {
  try {
    localStorage.setItem(TENANTS_KEY, JSON.stringify(tenants));
  } catch (e) {
    console.warn("Could not save tenants.", e);
  }
}

function loadSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch (e) {
    return null;
  }
}

function saveSession(session) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

/* ---------- view helpers ---------- */

function showLogin() {
  document.getElementById("dashboard").classList.add("hidden");
  document.getElementById("login-card").classList.remove("hidden");
  document.getElementById("login-error").textContent = "";
  document.getElementById("password").value = "";
}

function showDashboard(session) {
  document.getElementById("login-card").classList.add("hidden");
  document.getElementById("dashboard").classList.remove("hidden");
  document.getElementById("who").textContent = "Signed in as " + session.name;
  render();
}

function render() {
  const tbody = document.getElementById("tenant-rows");
  if (!tbody) return;
  const tenants = loadTenants();
  tbody.innerHTML = "";
  tenants.forEach(function (t) {
    const tr = document.createElement("tr");
    const nameTd = document.createElement("td");
    nameTd.textContent = t.name;
    const statusTd = document.createElement("td");
    statusTd.textContent = t.status === "active" ? "Active" : "Blocked";
    const actionTd = document.createElement("td");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "btn-small";
    btn.textContent = t.status === "active" ? "Block" : "Unblock";
    btn.addEventListener("click", function () {
      t.status = t.status === "active" ? "blocked" : "active";
      saveTenants(tenants);
      render();
    });
    actionTd.appendChild(btn);
    tr.appendChild(nameTd);
    tr.appendChild(statusTd);
    tr.appendChild(actionTd);
    tbody.appendChild(tr);
  });
}

/* ---------- login ---------- */

function validateLogin(username, password) {
  if (!username || !password) {
    return "Please enter both username and password.";
  }
  if (username !== DEMO_USER.username || password !== DEMO_USER.password) {
    return "Invalid username or password.";
  }
  return "";
}

function handleLogin(event) {
  event.preventDefault();
  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value;
  const errorBox = document.getElementById("login-error");

  const problem = validateLogin(username, password);
  if (problem) {
    errorBox.textContent = problem;
    return;
  }

  errorBox.textContent = "";
  saveSession({ username: DEMO_USER.username, name: DEMO_USER.name, at: Date.now() });
  showDashboard(loadSession());
}

function handleLogout() {
  clearSession();
  showLogin();
}

/* ---------- start-up ---------- */

function init() {
  const form = document.getElementById("login-form");
  const logout = document.getElementById("logout");
  if (form) form.addEventListener("submit", handleLogin);
  if (logout) logout.addEventListener("click", handleLogout);

  const session = loadSession();
  if (session) {
    showDashboard(session);
  } else {
    showLogin();
  }
}

document.addEventListener("DOMContentLoaded", init);