(() => {
  "use strict";
  const root = document.querySelector("[data-page]");
  if (!root) return;
  const page = root.dataset.page;
  const configs = {
    tasks: { endpoint: "/api/tasks", singular: "task" },
    courses: { endpoint: "/api/courses", singular: "course" },
    exams: { endpoint: "/api/exams", singular: "exam" }
  };
  const config = configs[page];
  if (!config) return;

  const form = root.querySelector("[data-create-form]");
  const items = root.querySelector("[data-items]");
  const feedback = root.querySelector("[data-feedback]");
  const token = () => sessionStorage.getItem("taskmate.accessToken");
  const field = name => form.elements.namedItem(name);
  const state = { page: 1, pageSize: 20, totalPages: 1, courses: [], items: [], searchTimer: 0 };

  const esc = value => String(value ?? "").replace(/[&<>"']/g, char =>
    ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" })[char]);
  const dateText = value => value ? new Intl.DateTimeFormat(undefined, {
    year:"numeric", month:"short", day:"numeric"
  }).format(new Date(value + (String(value).length === 10 ? "T12:00:00" : ""))) : "No due date";
  const dateTimeText = value => value ? new Intl.DateTimeFormat(undefined, {
    weekday:"short", year:"numeric", month:"short", day:"numeric", hour:"numeric", minute:"2-digit"
  }).format(new Date(value)) : "";

  async function request(url, options = {}) {
    const accessToken = token();
    if (!accessToken) throw new Error("Your sign-in session is missing. Please sign in again.");
    const headers = { Authorization:"Bearer " + accessToken, ...(options.headers || {}) };
    if (options.body !== undefined) headers["Content-Type"] = "application/json";
    const response = await fetch(url, { ...options, headers });
    if (response.status === 401) throw new Error("Your session has expired. Sign in again.");
    if (response.status === 204) return null;
    const body = response.headers.get("content-type")?.includes("json") ? await response.json() : null;
    if (!response.ok) {
      const validation = body?.errors
        ? Object.entries(body.errors).flatMap(([key, values]) => values.map(value => key + ": " + value)).join(" ")
        : "";
      throw new Error(validation || body?.detail || body?.title || "Request failed. Please try again.");
    }
    return body;
  }

  function setFeedback(message, isError = false) {
    feedback.textContent = message || "";
    feedback.classList.toggle("is-error", Boolean(isError));
  }

  function formPayload() {
    if (page === "tasks") {
      return {
        title: field("title").value.trim(),
        description: field("description").value.trim() || null,
        dueDate: field("dueDate").value || null,
        priority: field("priority").value,
        status: field("status").value,
        category: field("category").value,
        courseId: field("courseId").value || null
      };
    }
    if (page === "courses") {
      return {
        name:field("name").value.trim(), code:field("code").value.trim() || null,
        instructor:field("instructor").value.trim() || null,
        semester:field("semester").value.trim() || null, color:field("color").value
      };
    }
    const localTime = field("scheduledAtUtc").value;
    const scheduled = new Date(localTime);
    if (!localTime || Number.isNaN(scheduled.getTime())) throw new Error("Choose a valid exam date and time.");
    return {
      title:field("title").value.trim(), description:field("description").value.trim() || null,
      scheduledAtUtc:scheduled.toISOString(), durationMinutes:Number(field("durationMinutes").value),
      courseId:field("courseId").value || null, location:field("location").value.trim() || null
    };
  }

  function beginEdit(item) {
    field("id").value = item.id;
    if (page === "tasks") {
      for (const key of ["title","description","dueDate","priority","status","category","courseId"]) {
        field(key).value = item[key] ?? "";
      }
    } else if (page === "courses") {
      for (const key of ["name","code","instructor","semester","color"]) field(key).value = item[key] ?? "";
    } else {
      field("title").value = item.title;
      field("description").value = item.description ?? "";
      field("scheduledAtUtc").value = (() => {
        const date = new Date(item.scheduledAtUtc);
        return new Date(date.getTime() - date.getTimezoneOffset() * 60000).toISOString().slice(0,16);
      })();
      field("durationMinutes").value = item.durationMinutes;
      field("courseId").value = item.courseId ?? "";
      field("location").value = item.location ?? "";
    }
    root.querySelector("[data-form-title]").textContent = "Edit " + config.singular;
    root.querySelector("[data-submit-label]").textContent = "Save changes";
    root.querySelector("[data-cancel-edit]").hidden = false;
    form.scrollIntoView({ behavior:"smooth", block:"start" });
    field(page === "courses" ? "name" : "title").focus({ preventScroll:true });
  }

  function clearEdit() {
    form.reset();
    field("id").value = "";
    root.querySelector("[data-form-title]").textContent =
      page === "tasks" ? "Add a task" : page === "courses" ? "Add a course" : "Schedule an exam";
    root.querySelector("[data-submit-label]").textContent =
      page === "tasks" ? "Add task" : page === "courses" ? "Add course" : "Schedule exam";
    root.querySelector("[data-cancel-edit]").hidden = true;
    setFeedback("");
  }

  async function loadCourses() {
    if (!["tasks","exams"].includes(page)) return;
    state.courses = await request("/api/courses");
    const select = field("courseId");
    const selected = select.value;
    select.replaceChildren(new Option("No course", ""), ...state.courses.map(course =>
      new Option(course.code ? course.name + " (" + course.code + ")" : course.name, course.id)));
    select.value = selected;
  }

  function taskQuery() {
    const params = new URLSearchParams({
      page:String(state.page), pageSize:String(state.pageSize)
    });
    for (const [name,param] of [["status","status"],["category","category"],["priority","priority"],
      ["dueFrom","dueFrom"],["dueThrough","dueThrough"]]) {
      const value = root.querySelector('[data-task-filter][name="' + name + '"]')?.value;
      if (value) params.set(param, value);
    }
    const search = root.querySelector('[name="search"]')?.value.trim();
    if (search) params.set("search", search);
    if (root.querySelector('[name="excludeCompleted"]')?.checked) params.set("excludeCompleted","true");
    return params;
  }

  function renderTask(item) {
    const course = state.courses.find(value => value.id === item.courseId);
    const card = document.createElement("article");
    card.className = "mvc-item mvc-record";
    const status = document.createElement("select");
    status.dataset.status = item.id;
    status.setAttribute("aria-label", "Status for " + item.title);
    for (const [value,label] of [["ToDo","To do"],["InProgress","In progress"],["Completed","Completed"]]) {
      status.add(new Option(label,value));
    }
    status.value = item.status;
    const details = [dateText(item.dueDate), item.priority, item.category, course?.name].filter(Boolean).join(" · ");
    card.innerHTML = '<div class="mvc-record-main"><h3>' + esc(item.title) + '</h3><p>' +
      esc(item.description || details) + '</p><small>' + esc(details) + '</small></div>';
    const actions = document.createElement("div");
    actions.className = "mvc-record-actions";
    const edit = document.createElement("button");
    edit.type = "button"; edit.className = "mvc-secondary-button"; edit.dataset.edit = item.id; edit.textContent = "Edit";
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "mvc-delete-button"; remove.dataset.delete = item.id; remove.textContent = "Delete";
    actions.append(status, edit, remove);
    card.append(actions);
    return card;
  }

  function renderCourse(item) {
    const card = document.createElement("article");
    card.className = "mvc-item mvc-record";
    card.innerHTML = '<div class="mvc-record-main"><h3><span class="mvc-course-swatch" style="background:' +
      esc(item.color) + '"></span>' + esc(item.name) + '</h3><p>' +
      esc([item.code,item.instructor,item.semester].filter(Boolean).join(" · ") || "Course") + '</p></div>';
    card.append(actionButtons(item.id));
    return card;
  }

  function renderExam(item) {
    const card = document.createElement("article");
    card.className = "mvc-item mvc-record";
    const course = state.courses.find(value => value.id === item.courseId);
    const until = new Date(item.scheduledAtUtc).getTime() - Date.now();
    const countdown = until < 0 ? "Past exam" : until < 86400000 ? "Today" : Math.ceil(until/86400000) + " days away";
    card.innerHTML = '<div class="mvc-record-main"><h3>' + esc(item.title) + '</h3><p>' +
      esc(dateTimeText(item.scheduledAtUtc) + " · " + item.durationMinutes + " minutes") +
      '</p><small>' + esc([course?.name,item.location,countdown,item.description].filter(Boolean).join(" · ")) +
      '</small></div>';
    card.append(actionButtons(item.id));
    return card;
  }

  function actionButtons(id) {
    const actions = document.createElement("div");
    actions.className = "mvc-record-actions";
    const edit = document.createElement("button");
    edit.type = "button"; edit.className = "mvc-secondary-button"; edit.dataset.edit = id; edit.textContent = "Edit";
    const remove = document.createElement("button");
    remove.type = "button"; remove.className = "mvc-delete-button"; remove.dataset.delete = id; remove.textContent = "Delete";
    actions.append(edit,remove);
    return actions;
  }

  function renderPagination(result) {
    const panel = root.querySelector("[data-pagination]");
    if (!panel) return;
    panel.hidden = page !== "tasks" || result.totalCount === 0;
    if (panel.hidden) return;
    panel.querySelector("[data-page-summary]").textContent =
      "Showing " + ((result.page - 1) * result.pageSize + 1) + "–" +
      Math.min(result.page * result.pageSize, result.totalCount) + " of " + result.totalCount;
    panel.querySelector("[data-page-prev]").disabled = result.page <= 1;
    panel.querySelector("[data-page-next]").disabled = result.page >= result.totalPages;
  }

  async function load() {
    items.setAttribute("aria-busy","true");
    items.innerHTML = '<p class="mvc-muted">Loading…</p>';
    setFeedback("");
    try {
      const result = page === "tasks"
        ? await request(config.endpoint + "?" + taskQuery())
        : await request(config.endpoint);
      state.items = page === "tasks" ? result.items : result;
      state.totalPages = page === "tasks" ? result.totalPages : 1;
      if (page === "tasks" && result.totalPages > 0 && state.page > result.totalPages) {
        state.page = result.totalPages;
        await load();
        return;
      }
      const renderer = page === "tasks" ? renderTask : page === "courses" ? renderCourse : renderExam;
      items.replaceChildren(...state.items.map(renderer));
      if (!state.items.length) {
        const empty = document.createElement("p");
        empty.className = "mvc-muted";
        empty.textContent = page === "tasks" ? "No tasks match these filters." :
          page === "courses" ? "No courses yet. Add your first course above." :
          "No exams scheduled yet. Add your first exam above.";
        items.append(empty);
      }
      if (page === "tasks") renderPagination(result);
      const editId = new URLSearchParams(location.search).get("edit");
      if (editId && !form.dataset.openedFromQuery) {
        let item = state.items.find(value => value.id.toLowerCase() === editId.toLowerCase());
        if (!item) {
          try { item = await request(config.endpoint + "/" + encodeURIComponent(editId)); }
          catch { /* The linked record may have been deleted. */ }
        }
        if (item) { form.dataset.openedFromQuery = "true"; beginEdit(item); }
      }
    } catch (error) {
      items.innerHTML = '<p class="mvc-muted">' + esc(error.message) + '</p>';
      setFeedback(error.message,true);
    } finally {
      items.setAttribute("aria-busy","false");
    }
  }

  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const id = field("id").value;
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const body = formPayload();
      await request(id ? config.endpoint + "/" + encodeURIComponent(id) : config.endpoint, {
        method:id ? "PUT" : "POST", body:JSON.stringify(body)
      });
      clearEdit();
      if (page === "tasks") state.page = 1;
      await Promise.all([load(), page === "tasks" ? Promise.resolve() : loadCourses()]);
      setFeedback(id ? "Changes saved." : config.singular[0].toUpperCase() + config.singular.slice(1) + " created.");
    } catch (error) {
      setFeedback(error.message,true);
    } finally {
      button.disabled = false;
    }
  });

  root.querySelector("[data-cancel-edit]")?.addEventListener("click", clearEdit);
  root.querySelector("[data-refresh]")?.addEventListener("click", load);

  items.addEventListener("click", async event => {
    const edit = event.target.closest("[data-edit]");
    const remove = event.target.closest("[data-delete]");
    if (edit) {
      const item = state.items.find(value => value.id === edit.dataset.edit);
      if (item) beginEdit(item);
      return;
    }
    if (!remove) return;
    const item = state.items.find(value => value.id === remove.dataset.delete);
    const label = page === "tasks" ? item?.title : page === "courses" ? item?.name : item?.title;
    if (!window.confirm('Delete "' + (label || config.singular) + '"?')) return;
    try {
      await request(config.endpoint + "/" + encodeURIComponent(remove.dataset.delete), { method:"DELETE" });
      await load();
      setFeedback(config.singular[0].toUpperCase() + config.singular.slice(1) + " deleted.");
    } catch (error) { setFeedback(error.message,true); }
  });

  items.addEventListener("change", async event => {
    const select = event.target.closest("[data-status]");
    if (!select || page !== "tasks") return;
    const item = state.items.find(value => value.id === select.dataset.status);
    if (!item) return;
    const previous = item.status;
    select.disabled = true;
    try {
      await request(config.endpoint + "/" + encodeURIComponent(item.id), {
        method:"PUT",
        body:JSON.stringify({
          title:item.title, description:item.description, dueDate:item.dueDate,
          priority:item.priority, status:select.value, category:item.category, courseId:item.courseId
        })
      });
      await load();
      setFeedback("Task status updated.");
    } catch (error) {
      select.value = previous;
      setFeedback(error.message,true);
    } finally { select.disabled = false; }
  });

  if (page === "tasks") {
    root.querySelectorAll("[data-task-filter]").forEach(control => control.addEventListener("change", () => {
      state.page = 1; void load();
    }));
    const search = root.querySelector('[name="search"]');
    search?.addEventListener("input", () => {
      window.clearTimeout(state.searchTimer);
      state.searchTimer = window.setTimeout(() => { state.page = 1; void load(); }, 220);
    });
    root.querySelector("[data-clear-filters]")?.addEventListener("click", () => {
      root.querySelectorAll("[data-task-filter]").forEach(control => {
        if (control.type === "checkbox") control.checked = false;
        else control.value = "";
      });
      if (search) search.value = "";
      state.page = 1; void load();
    });
    root.querySelector("[data-page-prev]")?.addEventListener("click", () => {
      if (state.page > 1) { state.page--; void load(); }
    });
    root.querySelector("[data-page-next]")?.addEventListener("click", () => {
      if (state.page < state.totalPages) { state.page++; void load(); }
    });
  }

  (async () => {
    try {
      await (window.taskMateAuthReady || Promise.resolve());
      await loadCourses();
      await load();
    } catch (error) {
      items.innerHTML = '<p class="mvc-muted">' + esc(error.message) + '</p>';
      setFeedback(error.message,true);
    }
  })();
})();
