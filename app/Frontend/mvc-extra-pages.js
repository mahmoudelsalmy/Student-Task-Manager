(() => {
  "use strict";
  const root = document.querySelector("[data-page]");
  if (!root || !["calendar", "planner"].includes(root.dataset.page)) return;
  const page = root.dataset.page;
  const items = root.querySelector("[data-items]");
  const feedback = root.querySelector("[data-feedback]");
  const loginNote = root.querySelector("[data-login-note]");
  const token = () => sessionStorage.getItem("taskmate.accessToken");
  const esc = value => String(value ?? "").replace(/[&<>"']/g, c => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[c]);
  async function api(url, options = {}) {
    const accessToken = token();
    if (!accessToken) throw new Error("Sign in to access your " + page + ".");
    const response = await fetch(url, { ...options, headers: { "Content-Type":"application/json", Authorization:"Bearer "+accessToken, ...(options.headers || {}) } });
    if (response.status === 401) throw new Error("Your session has expired. Sign in again.");
    if (response.status === 204) return null;
    const body = response.headers.get("content-type")?.includes("json") ? await response.json() : null;
    if (!response.ok) throw new Error(body?.detail || body?.title || "Request failed.");
    return body;
  }
  const localDateTime = date => new Date(date).toLocaleString(undefined, { weekday:"short", month:"short", day:"numeric", hour:"numeric", minute:"2-digit" });
  if (page === "calendar") {
    async function load() {
      loginNote.hidden = Boolean(token());
      items.innerHTML = '<p class="mvc-muted">Loading calendar…</p>';
      try {
        const [taskResult, exams] = await Promise.all([api("/api/tasks?page=1&pageSize=100"), api("/api/exams")]);
        const events = [
          ...taskResult.items.filter(t => t.dueDate).map(t => ({ date: new Date(t.dueDate + "T12:00:00"), title:t.title, type:"Task", detail:t.status + " · " + t.priority })),
          ...exams.map(e => ({ date:new Date(e.scheduledAtUtc), title:e.title, type:"Exam", detail:e.durationMinutes + " minutes" + (e.location ? " · " + e.location : "") }))
        ].sort((a,b) => a.date-b.date);
        const now = new Date(); now.setHours(0,0,0,0);
        const upcoming = events.filter(e => e.date >= now);
        if (!upcoming.length) { items.innerHTML = '<p class="mvc-muted">No upcoming deadlines or exams. Your schedule is clear.</p>'; return; }
        items.innerHTML = upcoming.map(e => `<article class="mvc-item"><div><span class="mvc-event-type">${esc(e.type)}</span><h3>${esc(e.title)}</h3><p>${esc(localDateTime(e.date))} · ${esc(e.detail)}</p></div></article>`).join("");
      } catch (error) { items.innerHTML = '<p class="mvc-muted">' + esc(error.message) + '</p>'; loginNote.hidden = Boolean(token()); }
    }
    root.querySelector("[data-refresh]").addEventListener("click", load);
    load();
    return;
  }

  let courses = [], tasks = [];
  const form = root.querySelector("[data-create-form]");
  const courseSelect = form.elements.namedItem("courseId");
  const taskSelect = form.elements.namedItem("taskId");
  async function loadReferences() {
    const [courseData, taskData] = await Promise.all([api("/api/courses"), api("/api/tasks?page=1&pageSize=100")]);
    courses = courseData; tasks = taskData.items;
    courseSelect.replaceChildren(new Option("No course", ""), ...courses.map(c => new Option(c.name, c.id)));
    taskSelect.replaceChildren(new Option("No task", ""), ...tasks.map(t => new Option(t.title, t.id)));
  }
  async function load() {
    loginNote.hidden = Boolean(token());
    items.innerHTML = '<p class="mvc-muted">Loading study plan…</p>';
    try {
      const from = new Date(); from.setHours(0,0,0,0);
      const through = new Date(from); through.setDate(through.getDate()+7);
      const query = new URLSearchParams({ fromUtc:from.toISOString(), throughUtc:through.toISOString() });
      const blocks = await api("/api/study/plan?" + query.toString());
      if (!blocks.length) { items.innerHTML = '<p class="mvc-muted">No study blocks scheduled for the next 7 days.</p>'; return; }
      items.innerHTML = blocks.map(b => {
        const course = courses.find(c => c.id === b.courseId);
        const task = tasks.find(t => t.id === b.taskId);
        return `<article class="mvc-item"><div><h3>${esc(b.title)}</h3><p>${esc(localDateTime(b.startsAtUtc))} · ${b.durationMinutes} min${course ? " · "+esc(course.name) : ""}${task ? " · "+esc(task.title) : ""}</p></div>
          <button class="mvc-delete-button" type="button" data-delete="${esc(b.id)}">Delete</button></article>`;
      }).join("");
    } catch (error) { items.innerHTML = '<p class="mvc-muted">' + esc(error.message) + '</p>'; loginNote.hidden = Boolean(token()); }
  }
  form.addEventListener("submit", async event => {
    event.preventDefault(); feedback.textContent = "";
    const startsAt = new Date(form.elements.namedItem("startsAt").value);
    if (Number.isNaN(startsAt.getTime())) { feedback.textContent = "Choose a valid start date and time."; return; }
    const body = { title:form.elements.namedItem("title").value.trim(), startsAtUtc:startsAt.toISOString(),
      durationMinutes:Number(form.elements.namedItem("durationMinutes").value),
      courseId:courseSelect.value || null, taskId:taskSelect.value || null };
    try { await api("/api/study/plan", { method:"POST", body:JSON.stringify(body) }); form.reset(); feedback.textContent = "Study block saved."; await load(); }
    catch (error) { feedback.textContent = error.message; }
  });
  root.querySelector("[data-refresh]").addEventListener("click", load);
  items.addEventListener("click", async event => {
    const button = event.target.closest("[data-delete]");
    if (!button || !confirm("Delete this study block?")) return;
    try { await api("/api/study/plan/" + encodeURIComponent(button.dataset.delete), { method:"DELETE" }); await load(); }
    catch (error) { feedback.textContent = error.message; }
  });
  (async () => { try { loginNote.hidden = Boolean(token()); await loadReferences(); await load(); }
    catch (error) { items.innerHTML = '<p class="mvc-muted">' + esc(error.message) + '</p>'; loginNote.hidden = Boolean(token()); } })();
})();
