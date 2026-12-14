(() => {
  "use strict";

  const page = document.querySelector('[data-page="notifications"]');
  if (!page) return;

  const preferenceForm = page.querySelector("[data-notification-preferences]");
  const preferenceFeedback = page.querySelector("[data-preferences-feedback]");
  const notificationItems = page.querySelector("[data-notification-items]");
  const unreadCount = page.querySelector("[data-unread-count]");
  const markAllButton = page.querySelector("[data-mark-all-read]");
  const tokenKey = "taskmate.accessToken";

  const api = async (path, options = {}) => {
    const token = sessionStorage.getItem(tokenKey);
    if (!token) throw new Error("Your session is being restored. Refresh this page if it does not load.");
    const response = await fetch(path, {
      ...options,
      headers: {
        Accept: "application/json",
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        Authorization: "Bearer " + token,
        ...options.headers
      }
    });
    if (!response.ok) {
      const problem = await response.json().catch(() => null);
      throw new Error(problem?.detail || problem?.title || "The request could not be completed.");
    }
    return response.status === 204 ? null : response.json();
  };

  const setFeedback = (element, message, isError = false) => {
    element.textContent = message;
    element.classList.toggle("is-error", isError);
  };

  const element = (tag, className, text) => {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const renderInbox = inbox => {
    notificationItems.replaceChildren();
    unreadCount.textContent = inbox.unreadCount + (inbox.unreadCount === 1 ? " unread notification" : " unread notifications");
    markAllButton.disabled = inbox.unreadCount === 0;

    if (!inbox.items.length) {
      notificationItems.append(element("p", "mvc-muted", "You're all caught up. New task and exam reminders will appear here."));
      return;
    }

    for (const item of inbox.items) {
      const card = element("article", "mvc-record" + (item.readAtUtc ? "" : " is-unread"));
      const content = element("div", "mvc-record-content");
      content.append(element("h3", "mvc-record-title", item.title));
      content.append(element("p", "mvc-record-description", item.message));

      const date = element("time", "mvc-muted");
      date.dateTime = item.createdAtUtc;
      date.textContent = new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short"
      }).format(new Date(item.createdAtUtc));
      content.append(date);

      const actions = element("div", "mvc-record-actions");
      if (typeof item.linkUrl === "string" && item.linkUrl.startsWith("/") && !item.linkUrl.startsWith("//")) {
        const link = element("a", "mvc-text-link", "Open");
        link.href = item.linkUrl;
        actions.append(link);
      }
      if (!item.readAtUtc) {
        const read = element("button", "mvc-secondary-button", "Mark read");
        read.type = "button";
        read.addEventListener("click", async () => {
          read.disabled = true;
          try {
            await api("/api/notifications/" + encodeURIComponent(item.id) + "/read", { method: "POST" });
            await loadInbox();
          } catch (error) {
            read.disabled = false;
            setFeedback(unreadCount, error.message, true);
          }
        });
        actions.append(read);
      }

      card.append(content, actions);
      notificationItems.append(card);
    }
  };

  const loadInbox = async () => {
    const inbox = await api("/api/notifications?limit=50");
    renderInbox(inbox);
  };

  const loadPreferences = async () => {
    const preferences = await api("/api/notifications/preferences");
    preferenceForm.elements.taskRemindersEnabled.checked = preferences.taskRemindersEnabled;
    preferenceForm.elements.examRemindersEnabled.checked = preferences.examRemindersEnabled;
  };

  preferenceForm.addEventListener("submit", async event => {
    event.preventDefault();
    const button = preferenceForm.querySelector('button[type="submit"]');
    button.disabled = true;
    try {
      const preferences = {
        taskRemindersEnabled: preferenceForm.elements.taskRemindersEnabled.checked,
        examRemindersEnabled: preferenceForm.elements.examRemindersEnabled.checked
      };
      await api("/api/notifications/preferences", {
        method: "PUT",
        body: JSON.stringify(preferences)
      });
      setFeedback(preferenceFeedback, "Reminder preferences saved.");
    } catch (error) {
      setFeedback(preferenceFeedback, error.message, true);
    } finally {
      button.disabled = false;
    }
  });

  markAllButton.addEventListener("click", async () => {
    markAllButton.disabled = true;
    try {
      await api("/api/notifications/read-all", { method: "POST" });
      await loadInbox();
    } catch (error) {
      markAllButton.disabled = false;
      setFeedback(unreadCount, error.message, true);
    }
  });

  Promise.all([loadPreferences(), loadInbox()]).catch(error => {
    notificationItems.replaceChildren(element("p", "mvc-muted", error.message));
  });
})();
