(() => {
  "use strict";
  const root = document.querySelector("[data-page]");
  if (!root) return;
  const page = root.dataset.page;
  const config = {
    tasks: { endpoint: "/api/tasks?page=1&pageSize=100", create: "/api/tasks", title: x => x.title,
      subtitle: x => [x.dueDate ? "Due " + x.dueDate : "No due date", x.priority, x.status, x.category].join(" · "),
      payload: f => ({ title: f.elements.namedItem("title").value.trim(), description: f.elements.namedItem("description").value.trim() || null,
        dueDate: f.elements.namedItem("dueDate").value || null, priority: f.elements.namedItem("priority").value,
        status: f.elements.namedItem("status").value, category: f.elements.namedItem("category").value }) },
    courses: { endpoint: "/api/courses", create: "/api/courses", title: x => x.name,
      subtitle: x => [x.code, x.instructor, x.semester].filter(Boolean).join(" · ") || "Course",
      payload: f => ({ name: f.elements.namedItem("name").value.trim(), code: f.elements.namedItem("code").value.trim() || null,
        instructor: f.elements.namedItem("instructor").value.trim() || null, semester: f.elements.namedItem("semester").value.trim() || null,
        color: f.elements.namedItem("color").value }) },
    exams: { endpoint: "/api/exams", create: "/api/exams", title: x => x.title,
      subtitle: x => [new Date(x.scheduledAtUtc).toLocaleString(), x.durationMinutes + " minutes", x.location].filter(Boolean).join(" · "),
      payload: f => ({ title: f.elements.namedItem("title").value.trim(), description: f.elements.namedItem("description").value.trim() || null,
        scheduledAtUtc: new Date(f.elements.namedItem("scheduledAtUtc").value).toISOString(),
        durationMinutes: Number(f.elements.namedItem("durationMinutes").value), location: f.elements.namedItem("location").value.trim() || null }) }
  }[page];
  const items = root.querySelector("[data-items]");
  const feedback = root.querySelector("[data-feedback]");
  const loginNote = root.querySelector("[data-login-note]");
  const token = () => sessionStorage.getItem("taskmate.accessToken");
  async function request(url, options = {}) {
    const accessToken = token();
    if (!accessToken) throw new Error("Sign in to view and manage your " + page + ".");
    const response = await fetch(url, { ...options, headers: {
      "Content-Type": "application/json", Authorization: "Bearer " + accessToken, ...(options.headers || {})
    }});
    if (response.status === 401) throw new Error("Your session has expired. Sign in again.");
    if (response.status === 204) return null;
    const body = response.headers.get("content-type")?.includes("json") ? await response.json() : null;
    if (!response.ok) throw new Error(body?.detail || body?.title || "Request failed. Please try again.");
    return body;
  }
  const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, c =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  async function load() {
    loginNote.hidden = Boolean(token());
    items.innerHTML = '<p class="mvc-muted">Loading…</p>';
    try {
      const result = await request(config.endpoint);
      const list = page === "tasks" ? result.items : result;
      if (!list.length) { items.innerHTML = '<p class="mvc-muted">Nothing here yet. Use the form above to add your first item.</p>'; return; }
      items.innerHTML = list.map(item => `<article class="mvc-item"><div><h3>${escapeHtml(config.title(item))}</h3><p>${escapeHtml(config.subtitle(item))}</p></div>
        <button class="mvc-delete-button" type="button" data-delete="${escapeHtml(item.id)}" aria-label="Delete ${escapeHtml(config.title(item))}">Delete</button></article>`).join("");
    } catch (error) {
      items.innerHTML = '<p class="mvc-muted">' + escapeHtml(error.message) + '</p>';
      loginNote.hidden = Boolean(token());
    }
  }
  root.querySelector("[data-create-form]").addEventListener("submit", async event => {
    event.preventDefault(); feedback.textContent = "";
    const form = event.currentTarget;
    try { await request(config.create, { method: "POST", body: JSON.stringify(config.payload(form)) });
      form.reset(); feedback.textContent = "Saved successfully."; await load();
    } catch (error) { feedback.textContent = error.message; }
  });
  root.querySelector("[data-refresh]").addEventListener("click", load);
  items.addEventListener("click", async event => {
    const button = event.target.closest("[data-delete]");
    if (!button || !window.confirm("Delete this item?")) return;
    try { await request("/api/" + page + "/" + encodeURIComponent(button.dataset.delete), { method: "DELETE" }); await load(); }
    catch (error) { feedback.textContent = error.message; }
  });
  load();
})();
