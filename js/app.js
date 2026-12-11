// Static preview logic. Uses localStorage so it works without a server.
(function () {
  "use strict";

  const DEMO_USER = { username: "admin", password: "admin123", role: "tenant_admin" };
  const STORAGE_KEY = "callcentre_demo_tenants";

  const seedTenants = [
    { id: 1, name: "Acme Support", plan: "Pro", status: "active" },
    { id: 2, name: "Northwind Sales", plan: "Basic", status: "blocked" },
    { id: 3, name: "Globex Helpdesk", plan: "Enterprise", status: "active" }
  ];

  function loadTenants() {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) return JSON.parse(saved);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seedTenants));
    return seedTenants.slice();
  }

  function saveTenants(tenants) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tenants));
  }

  function render(tenants) {
    const rows = document.getElementById("tenant-rows");
    rows.innerHTML = "";
    tenants.forEach(function (t) {
      const tr = document.createElement("tr");
      const action = t.status === "active" ? "Block" : "Unblock";
      tr.innerHTML =
        "<td>" + t.name + "</td>" +
        "<td>" + t.plan + "</td>" +
        "<td>" + t.status + "</td>" +
        '<td><button type="button" data-id="' + t.id + '">' + action + "</button></td>";
      rows.appendChild(tr);
    });
  }

  function showDashboard(username) {
    document.getElementById("login-card").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");
    document.getElementById("who").textContent = username;
    render(loadTenants());
  }

  function showLogin() {
    document.getElementById("dashboard").classList.add("hidden");
    document.getElementById("login-card").classList.remove("hidden");
  }

  document.getElementById("login-form").addEventListener("submit", function (e) {
    e.preventDefault();
    const u = document.getElementById("username").value.trim();
    const p = document.getElementById("password").value;
    const err = document.getElementById("login-error");
    if (u === DEMO_USER.username && p === DEMO_USER.password) {
      err.hidden = true;
      sessionStorage.setItem("callcentre_user", u);
      showDashboard(u);
    } else {
      err.textContent = "Invalid username or password.";
      err.hidden = false;
    }
  });

  document.getElementById("tenant-rows").addEventListener("click", function (e) {
    const btn = e.target.closest("button[data-id]");
    if (!btn) return;
    const id = Number(btn.getAttribute("data-id"));
    const tenants = loadTenants().map(function (t) {
      if (t.id !== id) return t;
      return Object.assign({}, t, { status: t.status === "active" ? "blocked" : "active" });
    });
    saveTenants(tenants);
    render(tenants);
  });

  document.getElementById("logout").addEventListener("click", function () {
    sessionStorage.removeItem("callcentre_user");
    showLogin();
  });

  const existing = sessionStorage.getItem("callcentre_user");
  if (existing) showDashboard(existing);
})();