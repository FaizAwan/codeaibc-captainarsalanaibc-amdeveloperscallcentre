// CodeAIBC demo login: static front end with localStorage.
// Demo account: admin / admin123

const STORAGE_TENANTS = "callcentre.tenants";
const STORAGE_SESSION = "callcentre.session";
const DEMO_USER = { username: "admin", password: "admin123", name: "Administrator" };

function loadTenants() {
  try {
    const raw = localStorage.getItem(STORAGE_TENANTS);
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    return [];
  }
}

function saveTenants(tenants) {
  localStorage.setItem(STORAGE_TENANTS, JSON.stringify(tenants));
}

function loadSession() {
  try {
    const raw = localStorage.getItem(STORAGE_SESSION);
    return raw ? JSON.parse(raw) : null;
  } catch (err) {
    return null;
  }
}

function saveSession(user) {
  localStorage.setItem(STORAGE_SESSION, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(STORAGE_SESSION);
}

function showLogin() {
  const card = document.getElementById("login-card");
  const dashboard = document.getElementById("dashboard");
  const username = document.getElementById("username");
  const password = document.getElementById("password");
  const error = document.getElementById("login-error");

  if (card) card.classList.remove("hidden");
  if (dashboard) dashboard.classList.add("hidden");
  if (username) username.value = "";
  if (password) password.value = "";
  if (error) error.textContent = "";
}

function showDashboard(user) {
  const card = document.getElementById("login-card");
  const dashboard = document.getElementById("dashboard");
  const who = document.getElementById("who");

  if (card) card.classList.add("hidden");
  if (dashboard) dashboard.classList.remove("hidden");
  if (who) who.textContent = user.name;
  render();
}

function render() {
  const body = document.getElementById("tenant-rows");
  if (!body) return;
  const tenants = loadTenants();
  body.innerHTML = "";
  tenants.forEach((t) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${t.name}</td><td>${t.status}</td>`;
    body.appendChild(tr);
  });
  saveTenants(tenants);
}

function validateLogin(username, password) {
  if (!username.trim()) return "Please enter your username.";
  if (!password) return "Please enter your password.";
  return "";
}

function handleLogin(event) {
  event.preventDefault();
  const usernameInput = document.getElementById("username");
  const passwordInput = document.getElementById("password");
  const error = document.getElementById("login-error");

  const username = usernameInput ? usernameInput.value : "";
  const password = passwordInput ? passwordInput.value : "";

  const problem = validateLogin(username, password);
  if (problem) {
    if (error) error.textContent = problem;
    return;
  }

  if (username === DEMO_USER.username && password === DEMO_USER.password) {
    if (error) error.textContent = "";
    const user = { username: DEMO_USER.username, name: DEMO_USER.name };
    saveSession(user);
    showDashboard(user);
  } else {
    if (error) error.textContent = "Wrong username or password.";
  }
}

function handleLogout() {
  clearSession();
  showLogin();
}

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