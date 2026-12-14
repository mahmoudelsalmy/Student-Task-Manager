(() => {
  "use strict";

  const tokenKey = "taskmate.accessToken";
  const form = document.querySelector("[data-auth-form]");
  const logoutForm = document.querySelector("form[data-auth-logout]");
  const authLinks = document.querySelector("[data-auth-links]");
  const errorBox = document.querySelector("[data-auth-error]");
  const isAccountPage = /^\/account\/(login|register)\/?$/i.test(window.location.pathname);
  const nativeFetch = window.fetch.bind(window);

  const token = () => sessionStorage.getItem(tokenKey);
  const setError = message => {
    if (!errorBox) return;
    errorBox.textContent = message || "";
    errorBox.hidden = !message;
  };

  const localReturnUrl = value => {
    if (!value || !value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return "/";
    try {
      const target = new URL(value, window.location.origin);
      return target.origin === window.location.origin ? target.pathname + target.search + target.hash : "/";
    } catch {
      return "/";
    }
  };

  const loginUrlForCurrentPage = () => {
    const path = window.location.pathname + window.location.search + window.location.hash;
    return "/Account/Login?returnUrl=" + encodeURIComponent(localReturnUrl(path));
  };

  const showSignedInNavigation = signedIn => {
    if (authLinks) authLinks.hidden = signedIn;
    if (logoutForm) logoutForm.hidden = !signedIn;
  };

  const expireSession = () => {
    sessionStorage.removeItem(tokenKey);
    showSignedInNavigation(false);
    if (!isAccountPage) window.location.replace(loginUrlForCurrentPage());
  };

  // Keep all MVC screens consistent when any API call discovers an expired JWT.
  window.fetch = async (input, init) => {
    const response = await nativeFetch(input, init);
    const requestUrl = typeof input === "string" ? input : input?.url || "";
    const isAuthSubmission = /\/api\/auth\/(login|register)(?:\?|$)/i.test(requestUrl);
    if (response.status === 401 && requestUrl.includes("/api/") && !isAuthSubmission && token()) {
      expireSession();
    }
    return response;
  };

  const parseProblem = async response => {
    const payload = await response.json().catch(() => null);
    if (payload?.errors) {
      return Object.entries(payload.errors).flatMap(([field, messages]) =>
        messages.map(message => {
          if (/required/i.test(message)) return field + " is required.";
          if (field.toLowerCase() === "password" && /minimum length of 12/i.test(message)) return "Password must be at least 12 characters.";
          return message;
        })
      ).join(" ");
    }
    return payload?.detail || payload?.title || "Something went wrong. Please try again.";
  };

  if (form) {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;

      const mode = form.dataset.authForm;
      const formData = new FormData(form);
      const body = new URLSearchParams();
      for (const [key, value] of formData.entries()) body.set(key, String(value));
      body.set("email", String(formData.get("email") || "").trim());
      body.set("password", String(formData.get("password") || ""));
      if (mode === "register") body.set("name", String(formData.get("name") || "").trim());

      const button = form.querySelector('button[type="submit"]');
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = mode === "register" ? "Creating your account…" : "Signing in…";
      setError("");

      try {
        const response = await nativeFetch("/Account/" + (mode === "register" ? "Register" : "Login"), {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
          body: body.toString()
        });
        if (!response.ok) throw new Error(await parseProblem(response));
        const payload = await response.json();
        if (!payload?.accessToken) throw new Error("The server did not return an access token.");

        sessionStorage.setItem(tokenKey, payload.accessToken);
        window.location.assign(localReturnUrl(payload.returnUrl));
      } catch (error) {
        setError(error.message || "Unable to reach TaskMate. Please try again.");
      } finally {
        button.disabled = false;
        button.textContent = originalText;
      }
    });
  }

  if (logoutForm) {
    logoutForm.addEventListener("submit", async event => {
      event.preventDefault();
      const button = logoutForm.querySelector('button[type="submit"]');
      button.disabled = true;
      try {
        const formData = new FormData(logoutForm);
        const body = new URLSearchParams();
        for (const [key, value] of formData.entries()) body.set(key, String(value));
        const response = await nativeFetch(logoutForm.action, {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
          body: body.toString()
        });
        if (!response.ok) throw new Error("Sign out failed. Please try again.");
        sessionStorage.removeItem(tokenKey);
        window.location.assign("/Account/Login");
      } catch (error) {
        window.alert(error.message || "Unable to sign out. Please try again.");
        button.disabled = false;
      }
    });
  }

  const bootstrapAndValidateSession = async () => {
    let accessToken = token();

    // A new tab may have the secure auth cookie but an empty tab-scoped storage.
    if (!accessToken && document.body.dataset.serverAuthenticated === "true") {
      try {
        const response = await nativeFetch("/Account/AccessToken", { credentials: "same-origin" });
        if (response.ok && (response.headers.get("content-type") || "").includes("json")) {
          const payload = await response.json();
          accessToken = payload?.accessToken || null;
          if (accessToken) sessionStorage.setItem(tokenKey, accessToken);
        }
      } catch {
        // Keep the server-authenticated page rendered during temporary network issues.
      }
    }

    showSignedInNavigation(Boolean(accessToken));

    if (document.body.dataset.requiresAuth !== "true") return;
    if (!accessToken) {
      if (document.body.dataset.serverAuthenticated !== "true") {
        window.location.replace(loginUrlForCurrentPage());
      }
      return;
    }

    try {
      const response = await nativeFetch("/api/auth/me", {
        headers: { Authorization: "Bearer " + accessToken }
      });
      if (!response.ok) expireSession();
    } catch {
      // A temporary network failure should not erase a potentially valid session.
    }
  };

  window.taskMateAuthReady = bootstrapAndValidateSession();
})();
