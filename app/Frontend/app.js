(() => {
  "use strict";

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const state = {
    token: sessionStorage.getItem("taskmate.accessToken"),
    user: null,
    authMode: "login",
    view: "all",
    page: 1,
    pageSize: 20,
    totalPages: 0,
    totalCount: 0, courses: [], searchTimer: null,
    planningDate: new Date(),
    loadId: 0,
    toastTimer: null,
    notifications: [],
    unreadNotifications: 0,
    notificationPollTimer: null,
    pomodoro: null,
    pomodoroTick: null,
  };

  const labels = {
    status: { ToDo: "To do", InProgress: "In progress", Completed: "Done" },
    category: { Assignment: "Assignment", Exam: "Exam", Project: "Project", Personal: "Personal" },
    priority: { High: "High", Medium: "Medium", Low: "Low" },
  };

  function localDateString(date = new Date()) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }

  function displayDate(dateString, options = { month: "short", day: "numeric" }) {
    if (!dateString) return "No due date";
    const [year, month, day] = dateString.split("-").map(Number);
    return new Intl.DateTimeFormat(undefined, options).format(new Date(year, month - 1, day));
  }

  function setMessage(element, message = "") {
    element.textContent = message;
    element.hidden = !message;
  }

  function formatValidationErrors(errors) {
    const fieldLabels = { name: "Name", email: "Email address", password: "Password" };
    return Object.entries(errors).flatMap(([field, fieldErrors]) => {
      const label = fieldLabels[field.toLowerCase()] || field;
      return fieldErrors.map(message => {
        if (field.toLowerCase() === "email" && /not a valid e-mail address/i.test(message)) {
          return "Please enter a valid email address.";
        }
        if (field.toLowerCase() === "password" && /minimum length of 12/i.test(message)) {
          return "Password must be at least 12 characters.";
        }
        if (/required/i.test(message)) return `${label} is required.`;
        return `${label}: ${message}`;
      });
    }).join(" ");
  }

  function showToast(message, isError = false) {
    const toast = $("#toast");
    toast.textContent = message;
    toast.classList.toggle("error", isError);
    toast.classList.add("show");
    clearTimeout(state.toastTimer);
    state.toastTimer = setTimeout(() => toast.classList.remove("show"), 3200);
  }


  function renderNotifications() {
    const count = $("#notification-count");
    const list = $("#notification-list");
    if (!count || !list) return;

    count.textContent = state.unreadNotifications > 99 ? "99+" : String(state.unreadNotifications);
    count.hidden = state.unreadNotifications === 0;
    $("#notification-bell")?.setAttribute("aria-label",
      state.unreadNotifications ? `Notifications, ${state.unreadNotifications} unread` : "Notifications");

    list.replaceChildren();
    if (!state.notifications.length) {
      const empty = document.createElement("p");
      empty.className = "notification-empty";
      empty.textContent = "You’re all caught up. New reminders will appear here.";
      list.append(empty);
      $("#notifications-read-all").disabled = true;
      return;
    }

    $("#notifications-read-all").disabled = state.unreadNotifications === 0;
    for (const item of state.notifications) {
      const button = document.createElement("button");
      button.type = "button";
      button.className = `notification-item${item.readAtUtc ? "" : " unread"}`;
      const heading = document.createElement("span");
      heading.className = "notification-item-title";
      heading.textContent = item.title;
      const message = document.createElement("span");
      message.className = "notification-item-message";
      message.textContent = item.message;
      const time = document.createElement("span");
      time.className = "notification-item-time";
      const created = new Date(item.createdAtUtc);
      time.textContent = Number.isNaN(created.getTime()) ? "" : created.toLocaleString();
      button.append(heading, message, time);
      button.addEventListener("click", () => openNotification(item));
      list.append(button);
    }
  }

  async function loadNotifications() {
    const result = await api("/api/notifications?limit=30");
    state.notifications = result.items || [];
    state.unreadNotifications = result.unreadCount || 0;
    renderNotifications();
  }

  async function markNotificationRead(id) {
    try {
      await api(`/api/notifications/${encodeURIComponent(id)}/read`, { method: "POST" });
      await loadNotifications();
    } catch (error) {
      showToast(error.message, true);
    }
  }

  async function openNotification(item) {
    try {
      await api(`/api/notifications/${encodeURIComponent(item.id)}/read`, { method: "POST" });
      await loadNotifications();

      const target = new URL(item.linkUrl || "/", window.location.origin);
      const taskId = target.searchParams.get("edit");
      if (target.pathname.toLowerCase() === "/tasks" && taskId) {
        $("#notification-panel").hidden = true;
        $("#notification-bell").setAttribute("aria-expanded", "false");
        $("#status-filter").value = "";
        $("#category-filter").value = "";
        $("#priority-filter").value = "";
        $("#task-search").value = "";
        state.page = 1;
        activateView("all");
        $("#tasks-heading").firstChild.textContent = "My tasks ";
        const task = await api(`/api/tasks/${encodeURIComponent(taskId)}`);
        openTaskDialog(task);
        return;
      }

      if (target.pathname.toLowerCase() === "/exams" && taskId) {
        $("#notification-panel").hidden = true;
        $("#notification-bell").setAttribute("aria-expanded", "false");
        setView("exams");
        showToast("Exam reminder opened. Select the exam from the Exams list.");
        return;
      }

      showToast("This notification has no supported destination yet.");
    } catch (error) {
      showToast(error.message, true);
    }
  }

  async function markAllNotificationsRead() {
    try {
      await api("/api/notifications/read-all", { method: "POST" });
      await loadNotifications();
    } catch (error) {
      showToast(error.message, true);
    }
  }

  function startNotificationPolling() {
    clearInterval(state.notificationPollTimer);
    state.notificationPollTimer = setInterval(() => {
      loadNotifications().catch(error => console.warn("Could not refresh notifications.", error));
    }, 60000);
  }

  async function api(path, options = {}) {
    const headers = new Headers(options.headers || {});
    if (options.body !== undefined) headers.set("Content-Type", "application/json");
    if (state.token) headers.set("Authorization", `Bearer ${state.token}`);

    let response;
    try {
      response = await fetch(path, { ...options, headers });
    } catch {
      throw new Error("Can’t reach TaskMate right now. Check your connection and try again.");
    }

    if (response.status === 401 && state.token) {
      signOut(false);
      throw new Error("Your session has ended. Please sign in again.");
    }
    if (response.status === 204) return null;

    const contentType = response.headers.get("content-type") || "";
    // ASP.NET ProblemDetails responses use application/problem+json.
    const payload = contentType.includes("json") ? await response.json() : null;
    if (!response.ok) {
      const validation = payload?.errors && formatValidationErrors(payload.errors);
      throw new Error(validation || payload?.detail || payload?.title || "Something went wrong. Please try again.");
    }
    return payload;
  }

  function showAuth() {
    $("#auth-view").classList.remove("hidden");
    $("#app-view").classList.add("hidden");
    $("#auth-email").value = "";
    $("#auth-password").value = "";
    $("#auth-name").value = "";
    setMessage($("#auth-message"));
    setAuthMode("login");
  }

  function signOut(showNotice = true) {
    if (state.pomodoro) saveTimer();
    clearInterval(state.pomodoroTick);
    state.pomodoroTick = null;
    state.pomodoro = null;
    state.token = null;
    state.user = null;
    clearInterval(state.notificationPollTimer);
    state.notificationPollTimer = null;
    state.notifications = [];
    state.unreadNotifications = 0;
    renderNotifications();
    sessionStorage.removeItem("taskmate.accessToken");
    showAuth();
    if (showNotice) showToast("You’re signed out. See you soon.");
  }

  function setAuthMode(mode) {
    state.authMode = mode;
    const registering = mode === "register";
    $("#login-tab").classList.toggle("active", !registering);
    $("#register-tab").classList.toggle("active", registering);
    $("#login-tab").setAttribute("aria-selected", String(!registering));
    $("#register-tab").setAttribute("aria-selected", String(registering));
    $("#name-field").classList.toggle("hidden", !registering);
    $("#auth-name").required = registering;
    $("#auth-password").setAttribute("autocomplete", registering ? "new-password" : "current-password");
    $("#auth-eyebrow").textContent = registering ? "A FRESH START" : "WELCOME BACK";
    $("#auth-title").textContent = registering ? "Let’s get you organized." : "Good to see you.";
    $("#auth-subtitle").textContent = registering
      ? "Create your free account and make space for what matters."
      : "Sign in and pick up right where you left off.";
    $("#password-hint").classList.toggle("hidden", !registering);
    $("#auth-submit").querySelector("span:first-child").textContent = registering ? "Create my account" : "Sign in";
    setMessage($("#auth-message"));
  }

  async function completeSignIn(payload) {
    state.token = payload.accessToken;
    state.user = payload.user;
    initializeTimer();
    sessionStorage.setItem("taskmate.accessToken", payload.accessToken);
    $("#auth-view").classList.add("hidden");
    $("#app-view").classList.remove("hidden");
    $("#profile-name").textContent = payload.user.name;
    $("#profile-email").textContent = payload.user.email;
    $("#avatar").textContent = [...payload.user.name.trim()][0]?.toUpperCase() || "S";
    setWelcome();
    activateView("all");
    $("#tasks-heading").firstChild.textContent = "My tasks ";
    await refreshDashboard();
    await Promise.all([loadTasks(), loadCourses()]);
    await loadNotifications().catch(error => console.warn("Could not load notifications.", error));
    startNotificationPolling();
  }

  function setWelcome() {
    const now = new Date();
    const hour = now.getHours();
    const greeting = hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
    const firstName = state.user?.name?.trim().split(/\s+/)[0] || "there";
    $("#welcome-date").textContent = new Intl.DateTimeFormat(undefined, { weekday: "long", month: "long", day: "numeric" }).format(now).toUpperCase();
    $("#today-label").textContent = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric" }).format(now);
    $("#welcome-title").textContent = `${greeting}, ${firstName}.`;
    $("#welcome-copy").textContent = hour < 11 ? "Let’s make today feel a little more manageable." : "Here’s what’s on your plate. You’ve got this.";
  }

  async function refreshDashboard() {
    const stats = await api(`/api/dashboard?today=${encodeURIComponent(localDateString())}`);
    $("#stat-total").textContent = stats.totalTasks;
    $("#stat-completed").textContent = stats.completedTasks;
    $("#stat-upcoming").textContent = stats.upcomingDeadlines;
    $("#stat-overdue").textContent = stats.overdueTasks;
    $("#completion-percent").textContent = `${stats.completionPercent}%`;
    $("#nav-total").textContent = stats.totalTasks;
    $("#nav-upcoming").textContent = stats.upcomingDeadlines;
  }

  function createSvg(pathMarkup, viewBox = "0 0 24 24") {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", viewBox);
    svg.setAttribute("aria-hidden", "true");
    svg.innerHTML = pathMarkup;
    return svg;
  }

  function createTaskRow(task) {
    const row = document.createElement("article");
    row.className = `task-row${task.status === "Completed" ? " is-complete" : ""}`;
    row.dataset.id = task.id;

    const check = document.createElement("button");
    check.className = `task-check${task.status === "Completed" ? " checked" : ""}`;
    check.type = "button";
    check.setAttribute("aria-label", task.status === "Completed" ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`);
    check.setAttribute("aria-pressed", String(task.status === "Completed"));
    check.addEventListener("click", () => updateTask(task, { status: task.status === "Completed" ? "ToDo" : "Completed" }));

    const main = document.createElement("div");
    main.className = "task-main";
    const title = document.createElement("p");
    title.className = "task-title";
    title.textContent = task.title;
    const description = document.createElement("p");
    description.className = "task-description";
    description.textContent = task.description || task.category;
    main.append(title, description);

    const category = document.createElement("div");
    category.className = "category-cell";
    const dot = document.createElement("span");
    dot.className = `category-dot ${task.category.toLowerCase()}`;
    const categoryLabel = document.createElement("span");
    categoryLabel.textContent = labels.category[task.category] || task.category;
    category.append(dot, categoryLabel);

    const due = document.createElement("div");
    const isOverdue = task.dueDate && task.dueDate < localDateString() && task.status !== "Completed";
    due.className = `due-cell${isOverdue ? " overdue" : ""}${task.dueDate ? "" : " no-date"}`;
    due.append(createSvg("<rect x=\"3.5\" y=\"5.5\" width=\"17\" height=\"15\" rx=\"2.5\"/><path d=\"M7.5 3.5v4M16.5 3.5v4M3.5 10h17\"/>"));
    const dueLabel = document.createElement("span");
    dueLabel.textContent = task.dueDate ? (isOverdue ? `Overdue · ${displayDate(task.dueDate)}` : displayDate(task.dueDate)) : "No date";
    due.append(dueLabel);

    const priority = document.createElement("span");
    priority.className = `priority-pill priority-${task.priority.toLowerCase()}`;
    priority.textContent = labels.priority[task.priority] || task.priority;

    const statusCell = document.createElement("div");
    statusCell.className = "status-cell";
    const status = document.createElement("button");
    status.type = "button";
    status.className = `status-pill status-${task.status.toLowerCase()}`;
    status.textContent = labels.status[task.status] || task.status;
    status.setAttribute("aria-label", `Change status for ${task.title}. Current status: ${labels.status[task.status]}`);
    status.title = "Click to change status";
    status.addEventListener("click", () => {
      const next = { ToDo: "InProgress", InProgress: "Completed", Completed: "ToDo" }[task.status] || "ToDo";
      updateTask(task, { status: next });
    });
    statusCell.append(status);

    const actions = document.createElement("div");
    actions.className = "task-actions";
    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "task-action";
    edit.setAttribute("aria-label", `Edit ${task.title}`);
    edit.title = "Edit task";
    edit.append(createSvg("<path d=\"m14 5 5 5M4 20l4.2-.9L19.3 8a2.1 2.1 0 0 0-3-3L5.2 16.1 4 20Z\"/>"));
    edit.addEventListener("click", () => openTaskDialog(task));
    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "task-action delete";
    remove.setAttribute("aria-label", `Delete ${task.title}`);
    remove.title = "Delete task";
    remove.append(createSvg("<path d=\"M4 7h16M10 11v6m4-6v6M6 7l1 13h10l1-13M9 7V4h6v3\"/>"));
    remove.addEventListener("click", () => deleteTask(task));
    actions.append(edit, remove);

    row.append(check, main, category, due, priority, statusCell, actions);
    return row;
  }

  function makeTaskQuery() {
    const params = new URLSearchParams();
    const chosenStatus = $("#status-filter").value || (state.view === "completed" ? "Completed" : "");
    if (chosenStatus) params.set("status", chosenStatus);
    if ($("#category-filter").value) params.set("category", $("#category-filter").value);
    if ($("#priority-filter").value) params.set("priority", $("#priority-filter").value);
    if ($("#task-search").value.trim()) params.set("search", $("#task-search").value.trim());
    if (state.view === "upcoming") {
      const today = localDateString();
      const week = new Date();
      week.setDate(week.getDate() + 7);
      params.set("dueFrom", today);
      params.set("dueThrough", localDateString(week));
      params.set("excludeCompleted", "true");
    }
    params.set("page", String(state.page));
    params.set("pageSize", String(state.pageSize));
    return params;
  }

  async function loadTasks() {
    const loadId = ++state.loadId;
    const list = $("#task-list");
    list.setAttribute("aria-busy", "true");
    list.innerHTML = "<div class=\"loading-state\">Gathering your tasks…</div>";
    $("#task-empty").classList.add("hidden");
    $("#pagination").classList.add("hidden");
    try {
      const params = makeTaskQuery();
      const result = await api(`/api/tasks?${params.toString()}`);
      if (loadId !== state.loadId) return;
      state.totalPages = result.totalPages;
      state.totalCount = result.totalCount;
      if (state.totalPages > 0 && state.page > state.totalPages) {
        state.page = state.totalPages;
        await loadTasks();
        return;
      }
      $("#task-count").textContent = result.totalCount;
      list.replaceChildren(...result.items.map(createTaskRow));
      setEmptyState(result.totalCount === 0);
      setPagination(result);
    } catch (error) {
      if (loadId !== state.loadId) return;
      list.replaceChildren();
      setEmptyState(true, "We couldn’t load your tasks.", error.message);
      showToast(error.message, true);
    } finally {
      if (loadId === state.loadId) list.setAttribute("aria-busy", "false");
    }
  }

  function setEmptyState(isEmpty, title, copy) {
    $("#task-empty").classList.toggle("hidden", !isEmpty);
    if (!isEmpty) return;
    const hasFilters = Boolean($("#task-search").value || $("#status-filter").value || $("#category-filter").value || $("#priority-filter").value || state.view !== "all");
    $("#empty-title").textContent = title || (hasFilters ? "No tasks match those filters." : "Your list is clear.");
    $("#empty-copy").textContent = copy || (hasFilters ? "Try changing your search or clearing a filter." : "Add your first task and give your week a little shape.");
    $("#empty-add").classList.toggle("hidden", hasFilters || Boolean(title));
  }

  function setPagination(result) {
    const pagination = $("#pagination");
    const show = result.totalCount > 0;
    pagination.classList.toggle("hidden", !show);
    const first = result.totalCount ? (result.page - 1) * result.pageSize + 1 : 0;
    const last = Math.min(result.page * result.pageSize, result.totalCount);
    $("#page-summary").textContent = `Showing ${first}–${last} of ${result.totalCount}`;
    $("#page-prev").disabled = result.page <= 1;
    $("#page-next").disabled = result.page >= result.totalPages;
  }

  async function saveTask(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const id = $("#task-id").value;
    const payload = {
      title: $("#task-title").value.trim(),
      description: $("#task-description").value.trim() || null,
      dueDate: $("#task-due").value || null,
      priority: $("#task-priority").value,
      status: $("#task-status").value,
      category: $("#task-category").value,
      courseId: $("#task-course").value || null,
    };
    const saveButton = $("#task-save");
    saveButton.disabled = true;
    saveButton.textContent = id ? "Saving…" : "Creating…";
    setMessage($("#task-form-message"));
    try {
      await api(id ? `/api/tasks/${id}` : "/api/tasks", {
        method: id ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      $("#task-dialog").close();
      state.page = 1;
      await Promise.all([refreshCurrentView(), refreshDashboard()]);
      showToast(id ? "Your task is updated." : "Your task is on the list.");
    } catch (error) {
      setMessage($("#task-form-message"), error.message);
    } finally {
      saveButton.disabled = false;
      saveButton.innerHTML = "Save task <span aria-hidden=\"true\">→</span>";
    }
  }

  function openTaskDialog(task = null) {
    $("#task-form").reset();
    $("#task-id").value = task?.id || "";
    $("#dialog-title").textContent = task ? "Edit task" : "Add a task";
    $("#task-title").value = task?.title || "";
    $("#task-description").value = task?.description || "";
    $("#task-due").value = task?.dueDate || "";
    $("#task-category").value = task?.category || "Assignment";
    $("#task-course").value = task?.courseId || "";
    $("#task-priority").value = task?.priority || "Medium";
    $("#task-status").value = task?.status || "ToDo";
    setMessage($("#task-form-message"));
    $("#task-dialog").showModal();
    requestAnimationFrame(() => $("#task-title").focus());
  }

  async function updateTask(task, changes) {
    const payload = {
      title: task.title,
      description: task.description,
      dueDate: task.dueDate,
      priority: task.priority,
      status: changes.status || task.status,
      category: task.category,
      courseId: task.courseId || null,
    };
    try {
      await api(`/api/tasks/${task.id}`, { method: "PUT", body: JSON.stringify(payload) });
      await Promise.all([refreshCurrentView(), refreshDashboard()]);
      showToast(changes.status === "Completed" ? "One less thing on your mind. Nice work." : "Task status updated.");
    } catch (error) {
      showToast(error.message, true);
    }
  }

  async function deleteTask(task) {
    if (!await confirmAction({ title: "Delete task?", message: `“${task.title}” will be permanently deleted.` })) return;
    try {
      await api(`/api/tasks/${task.id}`, { method: "DELETE" });
      await Promise.all([refreshCurrentView(), refreshDashboard()]);
      showToast("Task deleted.");
    } catch (error) {
      showToast(error.message, true);
    }
  }


function courseCard(c){const el=document.createElement("article");el.className="course-card";el.style.setProperty("--course-color",c.color||"#64748b");const name=document.createElement("h3");name.textContent=c.name;const meta=document.createElement("p");meta.textContent=[c.code,c.instructor,c.semester].filter(Boolean).join(" · ");const edit=document.createElement("button");edit.type="button";edit.className="button button-outline button-small";edit.textContent="Edit";edit.addEventListener("click",()=>courseDialog(c));const del=document.createElement("button");del.type="button";del.className="button button-quiet button-small";del.textContent="Delete";del.addEventListener("click",()=>deleteCourse(c));const actions=document.createElement("div");actions.className="course-actions";actions.append(edit,del);el.append(name,meta,actions);return el;}
function updateCourseOptions(){const select=$("#task-course");const selected=select.value;select.replaceChildren(new Option("No course", ""),...state.courses.map(c=>new Option(c.code?`${c.name} (${c.code})`:c.name,c.id)));select.value=state.courses.some(c=>c.id===selected)?selected:"";}
async function loadCourses(){try{state.courses=await api("/api/courses");updateCourseOptions();$("#course-count").textContent=state.courses.length;$("#nav-courses").textContent=state.courses.length;$("#course-list").replaceChildren(...state.courses.map(courseCard));$("#course-empty").classList.toggle("hidden",state.courses.length>0);}catch(e){showToast(e.message,true);}}
function courseDialog(c=null){$("#course-form").reset();$("#course-id").value=c?.id||"";$("#course-dialog-title").textContent=c?"Edit course":"Add a course";$("#course-name").value=c?.name||"";$("#course-code").value=c?.code||"";$("#course-instructor").value=c?.instructor||"";$("#course-semester").value=c?.semester||"";$("#course-color").value=c?.color||"#64748b";setMessage($("#course-form-message"));$("#course-dialog").showModal();}
async function saveCourse(e){e.preventDefault();const id=$("#course-id").value;const body={name:$("#course-name").value.trim(),code:$("#course-code").value.trim()||null,instructor:$("#course-instructor").value.trim()||null,semester:$("#course-semester").value.trim()||null,color:$("#course-color").value};try{await api(id?`/api/courses/${id}`:"/api/courses",{method:id?"PUT":"POST",body:JSON.stringify(body)});$("#course-dialog").close();await loadCourses();showToast("Course saved.");}catch(err){setMessage($("#course-form-message"),err.message);}}
async function deleteCourse(c){if(!await confirmAction({title:"Delete course?",message:`“${c.name}” will be deleted. Its tasks and exams stay, but lose their course link.`}))return;try{await api(`/api/courses/${c.id}`,{method:"DELETE"});await Promise.all([loadCourses(),refreshCurrentView()]);showToast("Course deleted. Linked tasks are now uncategorized.");}catch(e){showToast(e.message,true);}}
function showCourses(){activateView("courses");loadCourses();}
async function getAllTasks(extra={}){const all=[];let page=1,totalPages=1;do{const params=new URLSearchParams({page:String(page),pageSize:"100",...extra});const result=await api(`/api/tasks?${params}`);all.push(...result.items);totalPages=result.totalPages;page++;}while(page<=totalPages&&page<=20);return all;}
function taskCourseName(task){const course=state.courses.find(item=>item.id===task.courseId);return course?(course.code?`${course.name} · ${course.code}`:course.name):"No course";}
function makePlanningTask(task,extraClass=""){const card=document.createElement("article");card.className=`planning-task ${extraClass}`.trim();const open=document.createElement("button");open.type="button";open.className="planning-task-title";open.textContent=task.title;open.addEventListener("click",()=>openTaskDialog(task));const detail=document.createElement("p");detail.textContent=`${taskCourseName(task)} · ${labels.category[task.category]||task.category}${task.dueDate?` · Due ${displayDate(task.dueDate)}`:""}`;card.append(open,detail);return card;}

function planBlockCard(block,tasks=[]){const card=document.createElement("article");card.className="planning-task planned-block";const title=document.createElement("button"),detail=document.createElement("p"),actions=document.createElement("div"),edit=document.createElement("button"),remove=document.createElement("button");title.type="button";title.className="planning-task-title";title.textContent=block.title;title.addEventListener("click",()=>openPlanBlockDialog(block));const course=state.courses.find(c=>c.id===block.courseId),task=tasks.find(t=>t.id===block.taskId);detail.textContent=[new Intl.DateTimeFormat(undefined,{hour:"numeric",minute:"2-digit"}).format(new Date(block.startsAtUtc)),block.durationMinutes+" min",course?.name,task?.title].filter(Boolean).join(" · ");actions.className="course-actions";edit.type="button";edit.className="button button-outline button-small";edit.textContent="Edit";edit.addEventListener("click",()=>openPlanBlockDialog(block));remove.type="button";remove.className="button button-quiet button-small";remove.textContent="Delete";remove.setAttribute("aria-label","Delete "+block.title);remove.addEventListener("click",()=>deletePlanBlock(block));actions.append(edit,remove);card.append(title,detail,actions);return card;}
async function openPlanBlockDialog(block=null,date=null){const tasks=await getAllTasks({excludeCompleted:"true"});$("#plan-block-form").reset();$("#plan-block-id").value=block?.id||"";$("#plan-block-title").textContent=block?"Edit study block":"Plan a study block";$("#plan-block-name").value=block?.title||"";$("#plan-block-duration").value=block?.durationMinutes||60;const course=$("#plan-block-course");course.replaceChildren(new Option("No course",""),...state.courses.map(c=>new Option(c.code?c.name+" ("+c.code+")":c.name,c.id)));course.value=block?.courseId||"";const task=$("#plan-block-task");task.replaceChildren(new Option("No task",""),...tasks.map(t=>new Option(t.title,t.id)));task.value=block?.taskId||"";let start=block?new Date(block.startsAtUtc):new Date(date||state.planningDate);if(!block)start.setHours(9,0,0,0);$("#plan-block-date").value=localDateTimeValue(start);setMessage($("#plan-block-message"));$("#plan-block-dialog").showModal();}
async function savePlanBlock(event){event.preventDefault();const id=$("#plan-block-id").value,time=$("#plan-block-date").value;try{const body={title:$("#plan-block-name").value.trim(),startsAtUtc:new Date(time).toISOString(),durationMinutes:Number($("#plan-block-duration").value),courseId:$("#plan-block-course").value||null,taskId:$("#plan-block-task").value||null};await api(id?"/api/study/plan/"+id:"/api/study/plan",{method:id?"PUT":"POST",body:JSON.stringify(body)});$("#plan-block-dialog").close();await renderPlanningView();showToast("Study block saved.");}catch(error){setMessage($("#plan-block-message"),error.message);}}
async function deletePlanBlock(block){if(!await confirmAction({title:"Delete study block?",message:"This planned session will be removed from your week."}))return;try{await api("/api/study/plan/"+block.id,{method:"DELETE"});await renderPlanningView();showToast("Study block deleted.");}catch(error){showToast(error.message,true);}}

async function renderPlanningView(){const panel=$("#planning-content");panel.setAttribute("aria-busy","true");panel.textContent="Loading your plan…";const date=new Date(state.planningDate);const isCalendar=state.view==="calendar",isPlanner=state.view==="planner";let from,to;
if(isCalendar){date.setDate(1);from=new Date(date.getFullYear(),date.getMonth(),1);to=new Date(date.getFullYear(),date.getMonth()+1,0);$("#planning-heading").textContent="Calendar";$("#planning-description").textContent="Your exams, assignments, and deadlines by day.";$("#planning-kicker").textContent="DEADLINES AT A GLANCE";$("#planning-period").textContent=new Intl.DateTimeFormat(undefined,{month:"long",year:"numeric"}).format(date);}
else if(isPlanner){from=new Date(state.planningDate);from.setHours(0,0,0,0);from.setDate(from.getDate()-((from.getDay()+6)%7));to=new Date(from);to.setDate(to.getDate()+6);$("#planning-heading").textContent="Study planner";$("#planning-description").textContent="A focused week, paced around your upcoming work.";$("#planning-kicker").textContent="MAKE SPACE TO STUDY";$("#planning-period").textContent=`${displayDate(localDateString(from))} – ${displayDate(localDateString(to))}`;}
else{$("#planning-heading").textContent="Kanban board";$("#planning-description").textContent="Move work forward by changing its status.";$("#planning-kicker").textContent="YOUR WORK IN PROGRESS";$("#planning-period").textContent="";}
try{const tasks=isCalendar?await getAllTasks({dueFrom:localDateString(from),dueThrough:localDateString(to)}):isPlanner?await getAllTasks({dueFrom:localDateString(from),dueThrough:localDateString(to),excludeCompleted:"true"}):await getAllTasks();const exams=isCalendar?await api("/api/exams"):[];const planBlocks=isPlanner?await api("/api/study/plan?"+new URLSearchParams({fromUtc:from.toISOString(),throughUtc:new Date(to.getFullYear(),to.getMonth(),to.getDate()+1).toISOString()})):[];panel.replaceChildren();
if(isCalendar){const grid=document.createElement("div");grid.className="calendar-grid";["Mon","Tue","Wed","Thu","Fri","Sat","Sun"].forEach(name=>{const label=document.createElement("div");label.className="calendar-weekday";label.textContent=name;grid.append(label);});const offset=(from.getDay()+6)%7;for(let i=0;i<offset;i++){const blank=document.createElement("div");blank.className="calendar-day outside-month";blank.setAttribute("aria-hidden","true");grid.append(blank);}for(let day=1;day<=to.getDate();day++){const cell=document.createElement("div"),stamp=localDateString(new Date(from.getFullYear(),from.getMonth(),day));cell.className="calendar-day";if(stamp===localDateString())cell.classList.add("today");const number=document.createElement("span");number.className="calendar-date";number.textContent=day;cell.append(number);tasks.filter(task=>task.dueDate===stamp).forEach(task=>{const item=document.createElement("button");item.type="button";item.className=`calendar-event event-${task.category.toLowerCase()}`;item.textContent=task.title;item.title=`${task.title} · ${taskCourseName(task)}`;item.addEventListener("click",()=>openTaskDialog(task));cell.append(item);});exams.filter(exam=>localDateString(new Date(exam.scheduledAtUtc))===stamp).forEach(exam=>{const item=document.createElement("button"),course=state.courses.find(c=>c.id===exam.courseId);item.type="button";item.className="calendar-event event-exam";item.textContent=exam.title;item.title=exam.title+" · "+new Intl.DateTimeFormat(undefined,{hour:"numeric",minute:"2-digit"}).format(new Date(exam.scheduledAtUtc))+" · "+(course?.name||exam.location||"Exam");item.addEventListener("click",()=>{openExams().then(()=>examDialog(exam));});cell.append(item);});grid.append(cell);}panel.append(grid);if(!tasks.length&&!exams.length){const note=document.createElement("p");note.className="planning-note";note.textContent="No deadlines this month. Add an exam or assignment to start filling your calendar.";panel.append(note);}}
else if(isPlanner){const days=document.createElement("div");days.className="planner-days";for(let i=0;i<7;i++){const current=new Date(from);current.setDate(from.getDate()+i);const stamp=localDateString(current),group=document.createElement("section");group.className="planner-day";const dayTasks=tasks.filter(task=>task.dueDate===stamp),dayBlocks=planBlocks.filter(item=>localDateString(new Date(item.startsAtUtc))===stamp);const totalMinutes=dayTasks.reduce((sum,task)=>sum+(task.category==="Exam"?60:task.category==="Assignment"?45:30),0);const heading=document.createElement("h3");heading.textContent=new Intl.DateTimeFormat(undefined,{weekday:"long",month:"short",day:"numeric"}).format(current);const summary=document.createElement("span");summary.textContent=(dayTasks.length?dayTasks.length+" deadline"+(dayTasks.length===1?"":"s")+" · "+totalMinutes+" min suggested":"Open time")+(dayBlocks.length?" · "+dayBlocks.length+" planned":"");const add=document.createElement("button"),title=document.createElement("div");add.type="button";add.className="button button-outline button-small planner-add";add.textContent="Plan block";add.setAttribute("aria-label","Plan study block for "+heading.textContent);add.addEventListener("click",()=>openPlanBlockDialog(null,current));title.className="planner-day-heading";title.append(heading,summary,add);group.append(title);dayTasks.forEach(task=>group.append(makePlanningTask(task)));dayBlocks.forEach(item=>group.append(planBlockCard(item,tasks)));if(!dayTasks.length&&!dayBlocks.length){const free=document.createElement("p");free.className="planning-note";free.textContent="No deadlines scheduled. Use this time for review or a break.";group.append(free);}days.append(group);}panel.append(days);if(!tasks.length&&!planBlocks.length){const note=document.createElement("p");note.className="planning-note";note.textContent="Your week is clear. Add a deadline or plan a focused study block.";panel.prepend(note);}}
else{const board=document.createElement("div");board.className="kanban-board";for(const [status,title] of [["ToDo","To do"],["InProgress","In progress"],["Completed","Completed"]]){const column=document.createElement("section");column.className="kanban-column";const header=document.createElement("div"),h=document.createElement("h3"),count=document.createElement("span");header.className="kanban-column-heading";h.textContent=title;count.textContent=tasks.filter(task=>task.status===status).length;header.append(h,count);column.append(header);tasks.filter(task=>task.status===status).forEach(task=>{const card=makePlanningTask(task,`priority-${task.priority.toLowerCase()}`),select=document.createElement("select");select.setAttribute("aria-label",`Move ${task.title}`);[["ToDo","To do"],["InProgress","In progress"],["Completed","Completed"]].forEach(([value,label])=>select.add(new Option(label,value)));select.value=task.status;select.addEventListener("change",()=>updateTask(task,{status:select.value}));card.append(select);column.append(card);});board.append(column);}panel.append(board);if(!tasks.length)panel.textContent="Nothing here yet. Add a task and it will appear on your board.";}
}catch(error){panel.textContent=`We couldn’t load this view. ${error.message}`;showToast(error.message,true);}finally{panel.setAttribute("aria-busy","false");}}
function refreshCurrentView(){return ["calendar","kanban","planner"].includes(state.view)?renderPlanningView():loadTasks();}
function timerStorageKey(){return "taskmate.pomodoro."+(state.user?.id||"user");}
function timerDuration(mode){return (mode==="focus"?Number($("#focus-minutes").value):mode==="shortBreak"?Number($("#short-break-minutes").value):Number($("#long-break-minutes").value))*60;}
function saveTimer(){if(state.pomodoro)sessionStorage.setItem(timerStorageKey(),JSON.stringify(state.pomodoro));}
function readTimer(){try{return JSON.parse(sessionStorage.getItem(timerStorageKey())||"null");}catch{return null;}}
function timerRemaining(){const t=state.pomodoro;return !t?0:Math.max(0,t.running?t.endsAtMs-Date.now():t.remainingMs);}
function paintTimer(){const t=state.pomodoro;if(!t)return;const s=Math.ceil(timerRemaining()/1000);$("#focus-clock").textContent=String(Math.floor(s/60)).padStart(2,"0")+":"+String(s%60).padStart(2,"0");$("#focus-mode").value=t.mode;$("#focus-start").textContent=t.running?"Running…":"Start / Resume";$("#focus-start").disabled=t.running;$("#focus-pause").disabled=!t.running;$("#focus-status").textContent=t.running?"You’re in a focus interval. Keep going.":t.mode==="focus"?"Ready when you are.":"Take a breath. Your next interval is ready when you are.";}
function freshTimer(mode){mode=mode||"focus";return {mode:mode,running:false,remainingMs:timerDuration(mode)*1000,endsAtMs:null,runStartedAtMs:null,startedAtMs:null,activeSeconds:0,courseId:"",taskId:"",notes:"",completedFocuses:0};}
function initializeTimer(){const saved=readTimer();state.pomodoro=saved&&["focus","shortBreak","longBreak"].includes(saved.mode)&&Number.isFinite(saved.remainingMs)?saved:freshTimer("focus");if(state.pomodoro.running&&(!Number.isFinite(state.pomodoro.endsAtMs)||!Number.isFinite(state.pomodoro.runStartedAtMs))){state.pomodoro.running=false;state.pomodoro.endsAtMs=null;state.pomodoro.remainingMs=Math.max(0,Number(state.pomodoro.remainingMs)||0);}paintTimer();clearInterval(state.pomodoroTick);state.pomodoroTick=setInterval(tickTimer,500);if(state.pomodoro.running&&timerRemaining()<=0)tickTimer();}
function saveTimerPreferences(){if(!state.pomodoro||state.pomodoro.running)return;state.pomodoro.remainingMs=timerDuration(state.pomodoro.mode)*1000;saveTimer();paintTimer();}
async function loadStudyView(){try{const result=await Promise.all([api("/api/study/summary"),api("/api/study/sessions?limit=30"),getAllTasks()]),summary=result[0],sessions=result[1],tasks=result[2];$("#study-week").textContent=summary.minutesThisWeek+" min";$("#study-month").textContent=summary.minutesThisMonth+" min";$("#study-total").textContent=summary.totalMinutes+" min";const cs=$("#focus-course"),ts=$("#focus-task");cs.replaceChildren(new Option("No course",""),...state.courses.map(c=>new Option(c.code?c.name+" ("+c.code+")":c.name,c.id)));ts.replaceChildren(new Option("No task",""),...tasks.map(t=>new Option(t.title,t.id)));cs.value=state.pomodoro?.courseId||"";ts.value=state.pomodoro?.taskId||"";const list=$("#study-history-list");list.replaceChildren();if(!sessions.length){const empty=document.createElement("p");empty.className="planning-note";empty.textContent="Your completed focus sessions will appear here.";list.append(empty);}else sessions.forEach(s=>{const row=document.createElement("article"),title=document.createElement("strong"),detail=document.createElement("span"),task=tasks.find(t=>t.id===s.taskId),course=state.courses.find(c=>c.id===s.courseId);row.className="study-history-row";title.textContent=s.durationMinutes+" min focus";detail.textContent=[new Intl.DateTimeFormat(undefined,{dateStyle:"medium",timeStyle:"short"}).format(new Date(s.startedAtUtc)),task?.title,course?.name,s.notes].filter(Boolean).join(" · ");row.append(title,detail);list.append(row);});}catch(e){showToast(e.message,true);}}
async function finishFocus(){const t=state.pomodoro;if(!t||t.mode!=="focus"||!t.running)return;t.running=false;t.remainingMs=0;t.activeSeconds+=Math.max(0,Math.floor((Date.now()-t.runStartedAtMs)/1000));t.endsAtMs=null;saveTimer();paintTimer();const ended=new Date(),seconds=Math.max(60,Math.min(14400,t.activeSeconds));try{await api("/api/study/sessions",{method:"POST",body:JSON.stringify({startedAtUtc:new Date(t.startedAtMs).toISOString(),endedAtUtc:ended.toISOString(),actualFocusSeconds:seconds,courseId:t.courseId||null,taskId:t.taskId||null,notes:t.notes.trim()||null})});const count=t.completedFocuses+1,next=count%4===0?"longBreak":"shortBreak";state.pomodoro=freshTimer(next);state.pomodoro.completedFocuses=count;saveTimer();paintTimer();showToast("Focus session saved. Take a well-earned break.");await Promise.all([loadStudyView(),loadStudyGoals()]);}catch(e){saveTimer();showToast("Session could not be saved: "+e.message,true);}}
function tickTimer(){const t=state.pomodoro;if(!t?.running)return;paintTimer();if(timerRemaining()<=0){if(t.mode==="focus")void finishFocus();else{const count=t.completedFocuses;state.pomodoro=freshTimer("focus");state.pomodoro.completedFocuses=count;saveTimer();paintTimer();showToast("Break complete. Ready for another focus session?");}}}
function openStudyView(){activateView("study");loadStudyView();loadStudyGoals();}
function editStudyGoal(goal){$("#goal-id").value=goal?.id||"";$("#goal-title").value=goal?.title||"";$("#goal-target").value=goal?.targetMinutesPerWeek||300;$("#goal-course").value=goal?.courseId||"";$("#goal-title").focus();}
async function loadStudyGoals(){try{const goals=await api("/api/study/goals"),courseSelect=$("#goal-course"),selected=courseSelect.value;courseSelect.replaceChildren(new Option("All courses",""),...state.courses.map(c=>new Option(c.code?c.name+" ("+c.code+")":c.name,c.id)));courseSelect.value=selected;const list=$("#study-goal-list");list.replaceChildren();if(!goals.length){const note=document.createElement("p");note.className="planning-note";note.textContent="Create a weekly goal to track your progress.";list.append(note);}goals.forEach(goal=>{const card=document.createElement("article"),top=document.createElement("div"),title=document.createElement("strong"),count=document.createElement("span"),bar=document.createElement("div"),fill=document.createElement("div"),actions=document.createElement("div"),edit=document.createElement("button"),remove=document.createElement("button"),percent=Math.min(100,Math.round(goal.minutesThisWeek/goal.targetMinutesPerWeek*100));card.className="study-goal-card";top.className="study-goal-top";title.textContent=goal.title;count.textContent=goal.minutesThisWeek+" / "+goal.targetMinutesPerWeek+" min";top.append(title,count);bar.className="goal-progress";bar.setAttribute("role","progressbar");bar.setAttribute("aria-valuemin","0");bar.setAttribute("aria-valuemax",String(goal.targetMinutesPerWeek));bar.setAttribute("aria-valuenow",String(goal.minutesThisWeek));fill.style.width=percent+"%";bar.append(fill);actions.className="course-actions";edit.type="button";edit.className="button button-outline button-small";edit.textContent="Edit";edit.addEventListener("click",()=>editStudyGoal(goal));remove.type="button";remove.className="button button-quiet button-small";remove.textContent="Delete";remove.addEventListener("click",()=>deleteStudyGoal(goal));actions.append(edit,remove);card.append(top,bar,actions);list.append(card);});}catch(e){showToast(e.message,true);}}
async function saveStudyGoal(event){event.preventDefault();const id=$("#goal-id").value,body={title:$("#goal-title").value.trim(),targetMinutesPerWeek:Number($("#goal-target").value),courseId:$("#goal-course").value||null};try{await api(id?"/api/study/goals/"+id:"/api/study/goals",{method:id?"PUT":"POST",body:JSON.stringify(body)});editStudyGoal(null);await loadStudyGoals();showToast("Study goal saved.");}catch(e){showToast(e.message,true);}}
async function deleteStudyGoal(goal){if(!await confirmAction({title:"Delete study goal?",message:"“"+goal.title+"” will be permanently deleted."}))return;try{await api("/api/study/goals/"+goal.id,{method:"DELETE"});await loadStudyGoals();showToast("Study goal deleted.");}catch(e){showToast(e.message,true);}}
function localDateTimeValue(utc){const date=new Date(utc);return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);}
async function openExams(){activateView("exams");await loadExamList();}
async function loadExamList(){try{const exams=await api("/api/exams");$("#exam-list").replaceChildren(...exams.map(renderExam));$("#exam-empty").classList.toggle("hidden",exams.length>0);}catch(e){showToast(e.message,true);}}
function renderExam(exam){const card=document.createElement("article");card.className="exam-card";const heading=document.createElement("div"),title=document.createElement("h3"),date=document.createElement("strong"),details=document.createElement("p"),actions=document.createElement("div"),edit=document.createElement("button"),remove=document.createElement("button");heading.className="exam-card-heading";title.textContent=exam.title;date.textContent=new Intl.DateTimeFormat(undefined,{weekday:"short",month:"short",day:"numeric",hour:"numeric",minute:"2-digit"}).format(new Date(exam.scheduledAtUtc));heading.append(title,date);const course=state.courses.find(c=>c.id===exam.courseId);const until=new Date(exam.scheduledAtUtc)-Date.now();const countdown=until<0?"Past exam":until<86400000?"Today":Math.ceil(until/86400000)+" days away";details.textContent=[course?.name,exam.location,exam.durationMinutes+" min",countdown,exam.description].filter(Boolean).join(" · ");actions.className="course-actions";edit.type="button";edit.className="button button-outline button-small";edit.textContent="Edit";edit.addEventListener("click",()=>examDialog(exam));remove.type="button";remove.className="button button-quiet button-small";remove.textContent="Delete";remove.addEventListener("click",()=>deleteExam(exam));actions.append(edit,remove);card.append(heading,details,actions);return card;}
function examDialog(exam){$("#exam-form").reset();$("#exam-id").value=exam?.id||"";$("#exam-dialog-title").textContent=exam?"Edit exam":"Add an exam";$("#exam-title").value=exam?.title||"";$("#exam-description").value=exam?.description||"";$("#exam-date").value=exam?localDateTimeValue(exam.scheduledAtUtc):"";$("#exam-duration").value=exam?.durationMinutes||120;$("#exam-location").value=exam?.location||"";$("#exam-course").replaceChildren(new Option("No course",""),...state.courses.map(c=>new Option(c.code?c.name+" ("+c.code+")":c.name,c.id)));$("#exam-course").value=exam?.courseId||"";setMessage($("#exam-form-message"));$("#exam-dialog").showModal();}
async function saveExam(event){event.preventDefault();const id=$("#exam-id").value;const time=$("#exam-date").value;const body={title:$("#exam-title").value.trim(),description:$("#exam-description").value.trim()||null,scheduledAtUtc:new Date(time).toISOString(),durationMinutes:Number($("#exam-duration").value),courseId:$("#exam-course").value||null,location:$("#exam-location").value.trim()||null};try{await api(id?"/api/exams/"+id:"/api/exams",{method:id?"PUT":"POST",body:JSON.stringify(body)});$("#exam-dialog").close();await loadExamList();showToast("Exam saved.");}catch(e){setMessage($("#exam-form-message"),e.message);}}
async function deleteExam(exam){if(!await confirmAction({title:"Delete exam?",message:"“"+exam.title+"” will be permanently deleted."}))return;try{await api("/api/exams/"+exam.id,{method:"DELETE"});await loadExamList();showToast("Exam deleted.");}catch(e){showToast(e.message,true);}}
  // One registry describes which panels each view shows. Previously every view
  // opener hid/showed the panels by hand, and a missed line left stale panels visible.
  const PANELS = {
    welcome: ".welcome-row", stats: ".stats-grid", tasks: ".tasks-panel", courses: "#courses-panel",
    planning: "#planning-panel", exams: "#exams-panel", study: "#study-panel",
  };
  const VIEWS = {
    all: { title: "My tasks", show: ["welcome", "stats", "tasks"] },
    upcoming: { title: "Upcoming", show: ["welcome", "stats", "tasks"] },
    completed: { title: "Completed", show: ["welcome", "stats", "tasks"] },
    calendar: { title: "Calendar", show: ["planning"] },
    kanban: { title: "Kanban board", show: ["planning"] },
    planner: { title: "Study planner", show: ["planning"] },
    courses: { title: "Courses", show: ["courses"] },
    exams: { title: "Exams", show: ["exams"] },
    study: { title: "Focus timer", show: ["study"] },
  };

  function activateView(view) {
    const config = VIEWS[view];
    state.view = view;
    $$(".nav-link").forEach(button => {
      const active = button.dataset.view === view;
      button.classList.toggle("active", active);
      if (active) button.setAttribute("aria-current", "page"); else button.removeAttribute("aria-current");
    });
    Object.entries(PANELS).forEach(([key, selector]) => $(selector).classList.toggle("hidden", !config.show.includes(key)));
    $("#breadcrumb-current").textContent = config.title;
    document.title = `${config.title} · TaskMate`;
    closeSidebar();
  }

  function setView(view) {
    state.page = 1;
    // Navigation views own the status filter; do not let a previous manual
    // filter (for example InProgress) override the Completed view.
    $("#status-filter").value = "";
    activateView(view);
    if (["calendar", "kanban", "planner"].includes(view)) {
      $("#planning-prev").classList.toggle("hidden", view !== "calendar");
      $("#planning-next").classList.toggle("hidden", view !== "calendar");
      renderPlanningView();
      return;
    }
    $("#tasks-heading").firstChild.textContent = `${VIEWS[view].title} `;
    loadTasks();
  }

  function openSidebar() {
    $("#sidebar").classList.add("open");
    $("#sidebar-scrim").hidden = false;
    $("#mobile-menu").setAttribute("aria-label", "Close navigation");
    $("#mobile-menu").setAttribute("aria-expanded", "true");
  }

  function closeSidebar() {
    $("#sidebar").classList.remove("open");
    $("#sidebar-scrim").hidden = true;
    $("#mobile-menu").setAttribute("aria-label", "Open navigation");
    $("#mobile-menu").setAttribute("aria-expanded", "false");
  }

  // ----- Theme -----
  const THEME_KEY = "taskmate.theme";
  function currentTheme() { return document.documentElement.dataset.theme === "dark" ? "dark" : "light"; }
  function applyTheme(theme, persist = false) {
    document.documentElement.dataset.theme = theme;
    if (persist) { try { localStorage.setItem(THEME_KEY, theme); } catch { /* storage unavailable */ } }
    const dark = theme === "dark";
    $("meta[name='theme-color']").setAttribute("content", dark ? "#0e1218" : "#f6f7f9");
    const toggle = $("#theme-toggle");
    toggle.setAttribute("aria-pressed", String(dark));
    toggle.setAttribute("aria-label", dark ? "Switch to light theme" : "Switch to dark theme");
    $("#theme-toggle-icon").setAttribute("href", dark ? "#i-sun" : "#i-moon");
    $("#auth-theme-toggle").textContent = dark ? "Switch to light theme" : "Switch to dark theme";
  }

  // ----- Confirmation dialog (replaces window.confirm for destructive actions) -----
  function confirmAction({ title, message, confirmLabel = "Delete" }) {
    return new Promise(resolve => {
      const dialog = $("#confirm-dialog");
      $("#confirm-title").textContent = title;
      $("#confirm-message").textContent = message;
      $("#confirm-ok").textContent = confirmLabel;
      const finish = result => {
        dialog.removeEventListener("close", onClose);
        $("#confirm-cancel").removeEventListener("click", onCancel);
        resolve(result);
      };
      const onClose = () => finish(dialog.returnValue === "ok");
      const onCancel = () => { dialog.returnValue = "cancel"; dialog.close(); };
      dialog.returnValue = "cancel";
      dialog.addEventListener("close", onClose);
      $("#confirm-cancel")?.addEventListener("click", onCancel);
      dialog.showModal();
      $("#confirm-cancel").focus();
    });
  }

  function bindEvents() {
    $("#login-tab")?.addEventListener("click", () => setAuthMode("login"));
    $("#register-tab")?.addEventListener("click", () => setAuthMode("register"));
    $("#auth-form")?.addEventListener("submit", async event => {
      event.preventDefault();
      const registering = state.authMode === "register";
      const button = $("#auth-submit");
      const original = registering ? "Create my account" : "Sign in";
      button.disabled = true;
      button.querySelector("span:first-child").textContent = registering ? "Creating your account…" : "Signing in…";
      setMessage($("#auth-message"));
      const body = {
        email: $("#auth-email").value.trim(),
        password: $("#auth-password").value,
      };
      if (registering) body.name = $("#auth-name").value.trim();
      try {
        const payload = await api(`/api/auth/${registering ? "register" : "login"}`, {
          method: "POST",
          body: JSON.stringify(body),
        });
        await completeSignIn(payload);
      } catch (error) {
        setMessage($("#auth-message"), error.message);
      } finally {
        button.disabled = false;
        button.querySelector("span:first-child").textContent = original;
      }
    });

    $("#logout-button")?.addEventListener("click", () => signOut());
    $("#add-task-top")?.addEventListener("click", () => openTaskDialog());
    $("#notification-bell")?.addEventListener("click", async () => {
      const panel = $("#notification-panel");
      const willOpen = panel.hidden;
      panel.hidden = !willOpen;
      $("#notification-bell").setAttribute("aria-expanded", String(willOpen));
      if (willOpen) {
        try { await loadNotifications(); }
        catch (error) { showToast(error.message, true); }
      }
    });
    $("#notifications-read-all")?.addEventListener("click", markAllNotificationsRead);
    document.addEventListener("click", event => {
      const wrap = $("#notification-wrap");
      if (wrap && !wrap.contains(event.target)) {
        $("#notification-panel").hidden = true;
        $("#notification-bell")?.setAttribute("aria-expanded", "false");
      }
    });
    $("#add-task-panel")?.addEventListener("click", () => openTaskDialog());
    $("#empty-add")?.addEventListener("click", () => openTaskDialog());
    $("#dialog-close")?.addEventListener("click", () => $("#task-dialog").close());
    $("#dialog-cancel")?.addEventListener("click", () => $("#task-dialog").close());
    $("#task-form")?.addEventListener("submit", saveTask);
    $("#task-dialog")?.addEventListener("click", event => {
      if (event.target === $("#task-dialog")) $("#task-dialog").close();
    });

    $$(".nav-link").forEach(button => button.addEventListener("click", () => {
      const view = button.dataset.view;
      if (view === "courses") showCourses();
      else if (view === "study") openStudyView();
      else if (view === "exams") openExams();
      else setView(view);
      $("#main-content").focus({ preventScroll: true });
    }));
    $$("[data-theme-toggle]").forEach(button => button.addEventListener("click", () => applyTheme(currentTheme() === "dark" ? "light" : "dark", true)));
    $("#password-toggle")?.addEventListener("click", () => {
      const input = $("#auth-password");
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      $("#password-toggle").setAttribute("aria-pressed", String(show));
      $("#password-toggle").setAttribute("aria-label", show ? "Hide password" : "Show password");
      $("#password-toggle-icon").setAttribute("href", show ? "#i-eye-off" : "#i-eye");
    });
    $("#sidebar-scrim")?.addEventListener("click", closeSidebar);
    $("#exam-add")?.addEventListener("click",()=>examDialog());$("#exam-form")?.addEventListener("submit",saveExam);$("#exam-cancel")?.addEventListener("click",()=>$("#exam-dialog").close());$("#exam-close")?.addEventListener("click",()=>$("#exam-dialog").close());
    $("#focus-start")?.addEventListener("click",()=>{const t=state.pomodoro;if(!t)return;if(!t.running){const now=Date.now();if(t.mode==="focus"&&!t.startedAtMs){t.startedAtMs=now;t.courseId=$("#focus-course").value;t.taskId=$("#focus-task").value;t.notes=$("#focus-notes").value;}t.runStartedAtMs=now;t.endsAtMs=now+t.remainingMs;t.running=true;saveTimer();paintTimer();}});
    $("#focus-pause")?.addEventListener("click",()=>{const t=state.pomodoro;if(t?.running){const elapsed=Math.max(0,Math.floor((Date.now()-t.runStartedAtMs)/1000));t.activeSeconds+=t.mode==="focus"?elapsed:0;t.remainingMs=Math.max(0,t.endsAtMs-Date.now());t.running=false;t.endsAtMs=null;saveTimer();paintTimer();}});
    $("#focus-reset")?.addEventListener("click",()=>{const count=state.pomodoro?.completedFocuses||0;state.pomodoro=freshTimer($("#focus-mode").value);state.pomodoro.completedFocuses=count;saveTimer();paintTimer();});
    $("#focus-mode")?.addEventListener("change",()=>{if(state.pomodoro?.running){showToast("Pause the timer before changing session type.",true);$("#focus-mode").value=state.pomodoro.mode;return;}const count=state.pomodoro?.completedFocuses||0;state.pomodoro=freshTimer($("#focus-mode").value);state.pomodoro.completedFocuses=count;saveTimer();paintTimer();});
    ["#focus-minutes","#short-break-minutes","#long-break-minutes"].forEach(sel=>$(sel)?.addEventListener("change",saveTimerPreferences));
    $("#focus-course")?.addEventListener("change",()=>{if(state.pomodoro){state.pomodoro.courseId=$("#focus-course").value;saveTimer();}});
    $("#focus-task")?.addEventListener("change",()=>{if(state.pomodoro){state.pomodoro.taskId=$("#focus-task").value;saveTimer();}});
    $("#focus-notes")?.addEventListener("input",()=>{if(state.pomodoro){state.pomodoro.notes=$("#focus-notes").value;saveTimer();}});
    $("#goal-form")?.addEventListener("submit",saveStudyGoal);
$("#add-course")?.addEventListener("click",()=>courseDialog());$("#course-empty-add")?.addEventListener("click",()=>courseDialog());$("#course-form")?.addEventListener("submit",saveCourse);$("#course-cancel")?.addEventListener("click",()=>$("#course-dialog").close());
    $("#planning-prev")?.addEventListener("click", () => { state.planningDate = state.view==="planner" ? new Date(state.planningDate.getFullYear(),state.planningDate.getMonth(),state.planningDate.getDate()-7) : new Date(state.planningDate.getFullYear(),state.planningDate.getMonth()-1,1); renderPlanningView(); });
    $("#planning-next")?.addEventListener("click", () => { state.planningDate = state.view==="planner" ? new Date(state.planningDate.getFullYear(),state.planningDate.getMonth(),state.planningDate.getDate()+7) : new Date(state.planningDate.getFullYear(),state.planningDate.getMonth()+1,1); renderPlanningView(); });
    $("#plan-block-add")?.addEventListener("click",()=>openPlanBlockDialog());$("#plan-block-form")?.addEventListener("submit",savePlanBlock);$("#plan-block-close")?.addEventListener("click",()=>$("#plan-block-dialog").close());$("#plan-block-cancel")?.addEventListener("click",()=>$("#plan-block-dialog").close());
    ["#status-filter", "#category-filter", "#priority-filter"].forEach(selector => {
      $(selector)?.addEventListener("change", () => {
        state.view = "all";
        state.page = 1;
        activateView("all");
        $("#tasks-heading").firstChild.textContent = "My tasks ";
        loadTasks();
      });
    });
    $("#task-search")?.addEventListener("input", () => {
      state.page = 1;
      clearTimeout(state.searchTimer);
      state.searchTimer = setTimeout(loadTasks, 220);
    });
    $("#clear-filters")?.addEventListener("click", () => {
      $("#status-filter").value = "";
      $("#category-filter").value = "";
      $("#priority-filter").value = "";
      $("#task-search").value = "";
      setView("all");
    });
    $("#page-prev")?.addEventListener("click", () => { if (state.page > 1) { state.page -= 1; loadTasks(); } });
    $("#page-next")?.addEventListener("click", () => { if (state.page < state.totalPages) { state.page += 1; loadTasks(); } });
    $("#mobile-menu")?.addEventListener("click", () => ($("#sidebar").classList.contains("open") ? closeSidebar() : openSidebar()));
    document.addEventListener("keydown", event => {
      if (event.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement?.tagName) && !$("#task-dialog").open) {
        event.preventDefault();
        $("#task-search").focus();
      }
      if (event.key === "Escape") closeSidebar();
    });
  }

  async function initialize() {
    const year = String(new Date().getFullYear());
    $("#year").textContent = year;
    $("#footer-year").textContent = year;
    bindEvents();
    applyTheme(currentTheme());
    if (!state.token) {
      showAuth();
      return;
    }
    try {
      state.user = await api("/api/auth/me");
      initializeTimer();
      $("#auth-view").classList.add("hidden");
      $("#app-view").classList.remove("hidden");
      $("#profile-name").textContent = state.user.name;
      $("#profile-email").textContent = state.user.email;
      $("#avatar").textContent = [...state.user.name.trim()][0]?.toUpperCase() || "S";
      setWelcome();
      await Promise.all([refreshDashboard(), loadTasks(), loadCourses()]);
      await loadNotifications().catch(error => console.warn("Could not load notifications.", error));
      startNotificationPolling();
    } catch (error) {
      if (state.token) {
        signOut(false);
        setMessage($("#auth-message"), error.message);
      }
    }
  }

  initialize();
})();

