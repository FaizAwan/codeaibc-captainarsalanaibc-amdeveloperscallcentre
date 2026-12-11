/*
 * CodeAIBC login demo (static preview, no server).
 * Builds the username/password form inside #login-card if it is missing,
 * validates input, stores the session in localStorage, and shows the dashboard.
 * Demo login: admin / admin123
 */

const DEMO_USER = { username: 'admin', password: 'admin123', name: 'Administrator' };
const TENANTS_KEY = 'callcentre_tenants';
const SESSION_KEY = 'callcentre_session';

const DEFAULT_TENANTS = [
  { id: 1, name: 'AM Developers', plan: 'Pro', status: 'active' },
  { id: 2, name: 'North Support', plan: 'Basic', status: 'active' },
  { id: 3, name: 'Metro Calls', plan: 'Pro', status: 'blocked' }
];

function loadTenants() {
  try {
    const raw = localStorage.getItem(TENANTS_KEY);
    return raw ? JSON.parse(raw) : DEFAULT_TENANTS.slice();
  } catch (e) {
    return DEFAULT_TENANTS.slice();
  }
}

function saveTenants(list) {
  localStorage.setItem(TENANTS_KEY, JSON.stringify(list));
}

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY));
  } catch (e) {
    return null;
  }
}

function saveSession(user) {
  localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem(SESSION_KEY);
}

/* Create the login form inside #login-card if it is not already there. */
function ensureLoginForm() {
  const card = document.getElementById('login-card');
  if (!card) return;
  if (document.getElementById('login-form')) return;

  card.innerHTML =
    '<h1>Sign in</h1>' +
    '<form id="login-form" novalidate>' +
      '<label for="username">Username</label>' +
      '<input id="username" name="username" type="text" autocomplete="username" placeholder="Enter username" required>' +
      '<label for="password">Password</label>' +
      '<input id="password" name="password" type="password" autocomplete="current-password" placeholder="Enter password" required>' +
      '<button type="submit" id="login-btn">Log in</button>' +
      '<p id="login-error" class="error" role="alert"></p>' +
    '</form>' +
    '<p class="hint">Demo: admin / admin123</p>';
}

function showLogin() {
  const card = document.getElementById('login-card');
  const dash = document.getElementById('dashboard');
  if (card) card.classList.remove('hidden');
  if (dash) dash.classList.add('hidden');

  const user = document.getElementById('username');
  const pass = document.getElementById('password');
  const err = document.getElementById('login-error');
  if (user) user.value = '';
  if (pass) pass.value = '';
  if (err) err.textContent = '';
}

function showDashboard(user) {
  const card = document.getElementById('login-card');
  const dash = document.getElementById('dashboard');
  if (card) card.classList.add('hidden');
  if (dash) dash.classList.remove('hidden');

  const who = document.getElementById('who');
  if (who) who.textContent = 'Signed in as ' + (user.name || user.username);

  render();
}

function render() {
  const body = document.getElementById('tenant-rows');
  if (!body) return;
  const tenants = loadTenants();
  body.innerHTML = tenants.map(function (t) {
    return '<tr><td>' + t.name + '</td><td>' + t.plan + '</td><td>' + t.status + '</td></tr>';
  }).join('');
  saveTenants(tenants);
}

/* Returns an error message, or an empty string when the input is valid. */
function validateLogin(username, password) {
  if (!username.trim() || !password) {
    return 'Enter both username and password.';
  }
  if (username.trim() !== DEMO_USER.username || password !== DEMO_USER.password) {
    return 'Wrong username or password.';
  }
  return '';
}

function handleLogin(event) {
  event.preventDefault();
  const userEl = document.getElementById('username');
  const passEl = document.getElementById('password');
  const errEl = document.getElementById('login-error');

  const username = userEl ? userEl.value : '';
  const password = passEl ? passEl.value : '';
  const message = validateLogin(username, password);

  if (message) {
    if (errEl) errEl.textContent = message;
    if (passEl) passEl.value = '';
    return;
  }

  const user = { username: DEMO_USER.username, name: DEMO_USER.name };
  saveSession(user);
  showDashboard(user);
}

function handleLogout() {
  clearSession();
  showLogin();
}

function init() {
  ensureLoginForm();

  const form = document.getElementById('login-form');
  if (form) form.addEventListener('submit', handleLogin);

  const logout = document.getElementById('logout');
  if (logout) logout.addEventListener('click', handleLogout);

  const session = loadSession();
  if (session && session.username) {
    showDashboard(session);
  } else {
    showLogin();
  }
}

document.addEventListener('DOMContentLoaded', init);