/* Call Center SaaS - login and dashboard script
 *
 * Login is sent to the Django backend at the relative URL "accounts/login/".
 * If that backend cannot be reached (for example in the static preview),
 * the screen says it is a frontend-only preview and does not sign anyone in.
 * No credentials are hard-coded anywhere in this file.
 */

const SESSION_KEY = 'callcenter_session';
const TENANTS_KEY = 'callcenter_tenants';
const LOGIN_URL = 'accounts/login/';

/* ---------- storage helpers ---------- */

function loadTenants() {
  try {
    return JSON.parse(localStorage.getItem(TENANTS_KEY)) || [];
  } catch (e) {
    return [];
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

/* ---------- login form (built once, never duplicated) ---------- */

function ensureLoginForm() {
  const form = document.getElementById('login-form');
  if (!form || form.dataset.ready === 'true') return;

  form.dataset.ready = 'true';
  form.innerHTML = `
    <h1 class="login-title">Welcome back</h1>
    <p class="login-subtitle">Sign in to your call center account</p>

    <div id="login-error" class="error hidden" role="alert"></div>

    <div class="field">
      <label for="username">Username</label>
      <input id="username" name="username" class="input" type="text"
             autocomplete="username" placeholder="Enter your username" required>
    </div>

    <div class="field">
      <label for="password">Password</label>
      <div class="input-group">
        <input id="password" name="password" class="input" type="password"
               autocomplete="current-password" placeholder="Enter your password" required>
        <button type="button" id="toggle-password" class="toggle-password"
                aria-label="Show password">Show</button>
      </div>
    </div>

    <button id="login-button" type="submit" class="btn btn-primary">Log in</button>

    <p class="notice" id="login-notice"></p>
  `;

  const toggle = document.getElementById('toggle-password');
  toggle.addEventListener('click', togglePasswordVisibility);
}

function togglePasswordVisibility() {
  const pwd = document.getElementById('password');
  const toggle = document.getElementById('toggle-password');
  const showing = pwd.type === 'text';
  pwd.type = showing ? 'password' : 'text';
  toggle.textContent = showing ? 'Show' : 'Hide';
  toggle.setAttribute('aria-label', showing ? 'Show password' : 'Hide password');
}

/* ---------- screen switching ---------- */

function showLogin() {
  document.getElementById('login-card').classList.remove('hidden');
  document.getElementById('dashboard').classList.add('hidden');
  const pwd = document.getElementById('password');
  if (pwd) pwd.value = '';
  setError('');
}

function showDashboard(user) {
  document.getElementById('login-card').classList.add('hidden');
  document.getElementById('dashboard').classList.remove('hidden');
  document.getElementById('who').textContent = user.username || user.name || '';
  render();
}

function setError(message) {
  const box = document.getElementById('login-error');
  if (!box) return;
  if (message) {
    box.textContent = message;
    box.classList.remove('hidden');
  } else {
    box.textContent = '';
    box.classList.add('hidden');
  }
}

function setNotice(message) {
  const note = document.getElementById('login-notice');
  if (note) note.textContent = message || '';
}

/* ---------- validation ---------- */

function validateLogin(username, password) {
  if (!username) return 'Please enter your username.';
  if (!password) return 'Please enter your password.';
  return '';
}

/* ---------- login (calls the Django backend) ---------- */

async function handleLogin(event) {
  event.preventDefault();

  const username = document.getElementById('username').value.trim();
  const password = document.getElementById('password').value;
  const button = document.getElementById('login-button');

  const problem = validateLogin(username, password);
  if (problem) {
    setError(problem);
    return;
  }

  setError('');
  setNotice('');
  button.disabled = true;
  button.textContent = 'Signing in...';

  try {
    const body = new URLSearchParams({ username, password });
    const response = await fetch(LOGIN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      credentials: 'same-origin',
    });

    if (response.ok && response.redirected !== undefined) {
      // Django redirects on success; a 200 with the login page means failure.
      const finalUrl = new URL(response.url, window.location.href);
      if (!finalUrl.pathname.includes('login')) {
        saveSession({ username });
        showDashboard({ username });
        return;
      }
      setError('Incorrect username or password.');
    } else if (response.status === 403 || response.status === 401) {
      setError('Incorrect username or password.');
    } else if (response.status === 429) {
      setError('Too many failed attempts. Please wait 15 minutes and try again.');
    } else {
      setError('Sign-in failed. Please try again.');
    }
  } catch (err) {
    // Backend not reachable: this is the static preview.
    setError('');
    setNotice('Frontend-only preview: the Django login server is not reachable, so sign-in is disabled here.');
  } finally {
    button.disabled = false;
    button.textContent = 'Log in';
  }
}

function handleLogout() {
  clearSession();
  showLogin();
}

/* ---------- dashboard ---------- */

function render() {
  const body = document.getElementById('tenant-rows');
  if (!body) return;

  let tenants = loadTenants();
  if (tenants.length === 0) {
    tenants = [
      { name: 'Demo Tenant A', active: true },
      { name: 'Demo Tenant B', active: false },
    ];
    saveTenants(tenants);
  }

  body.innerHTML = tenants.map(t => `
    <tr>
      <td>${escapeHtml(t.name)}</td>
      <td class="${t.active ? 'status-active' : 'status-blocked'}">
        ${t.active ? 'Active' : 'Blocked'}
      </td>
    </tr>
  `).join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text);
  return div.innerHTML;
}

/* ---------- init ---------- */

function init() {
  ensureLoginForm();

  const form = document.getElementById('login-form');
  form.addEventListener('submit', handleLogin);

  document.getElementById('logout').addEventListener('click', handleLogout);

  const session = loadSession();
  if (session && session.username) {
    showDashboard(session);
  } else {
    showLogin();
  }
}

document.addEventListener('DOMContentLoaded', init);