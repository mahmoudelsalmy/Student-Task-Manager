(() => {
  "use strict";

  const tokenKey = "taskmate.accessToken";
  const form = document.querySelector("[data-auth-form]");
  const logout = document.querySelector("[data-auth-logout]");
  const authLinks = document.querySelector("[data-auth-links]");
  const errorBox = document.querySelector("[data-auth-error]");
  const isAccountPage = /^\/account\/(login|register)\/?$/i.test(window.location.pathname);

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

  const requestedReturnUrl = () => {
    const value = new URLSearchParams(window.location.search).get("returnUrl");
    return localReturnUrl(value);
  };

  const loginUrlForCurrentPage = () => {
    const path = window.location.pathname + window.location.search + window.location.hash;
    return "/Account/Login?returnUrl=" + encodeURIComponent(localReturnUrl(path));
  };

  const showSignedInNavigation = signedIn => {
    if (authLinks) authLinks.hidden = signedIn;
    if (logout) logout.hidden = !signedIn;
  };

  const expireSession = () => {
    sessionStorage.removeItem(tokenKey);
    showSignedInNavigation(false);
    if (!isAccountPage) window.location.replace(loginUrlForCurrentPage());
  };

  // Keep all MVC screens consistent when any API call discovers an expired JWT.
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input, init) => {
    const response = await nativeFetch(input, init);
    const requestUrl = typeof input === "string" ? input : input?.url || "";
    const isAuthSubmission = /\/api\/auth\/(login|register)(?:\?|$)/i.test(requestUrl);
    if (response.status === 401 && requestUrl.includes("/api/") && !isAuthSubmission && token()) {
      expireSession();
    }
    return response;
  };

  if (form) {
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (!form.reportValidity()) return;
      const mode = form.dataset.authForm;
      const values = new FormData(form);
      const body = {
        email: String(values.get("email") || "").trim(),
        password: String(values.get("password") || "")
      };
      if (mode === "register") body.name = String(values.get("name") || "").trim();

      const button = form.querySelector('button[type="submit"]');
      const originalText = button.textContent;
      button.disabled = true;
      button.textContent = mode === "register" ? "Creating your account…" : "Signing in…";
      setError("");
      try {
        const response = await nativeFetch("/api/auth/" + mode, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        const payload = response.status === 204 ? null : await response.json();
        if (!response.ok) {
          let message = payload?.detail || payload?.title || "Something went wrong. Please try again.";
          if (payload?.errors) {
            message = Object.entries(payload.errors).flatMap(([field, messages]) =>
              messages.map(item => {
                if (/required/i.test(item)) return field + " is required.";
                if (field.toLowerCase() === "password" && /minimum length of 12/i.test(item)) return "Password must be at least 12 characters.";
                return item;
              })
            ).join(" ");
          }
          throw new Error(message);
        }
        if (!payload?.accessToken) throw new Error("The server did not return an access token.");
        sessionStorage.setItem(tokenKey, payload.accessToken);
        window.location.assign(requestedReturnUrl());
      } catch (error) {
        setError(error.message || "Unable to reach TaskMate. Please try again.");
      } finally {
        button.disabled = false;
        button.textContent = originalText;
      }
    });
  }

  if (logout) {
    logout.addEventListener("click", () => {
      sessionStorage.removeItem(tokenKey);
      window.location.assign("/Account/Login");
    });
  }

  const accessToken = token();
  showSignedInNavigation(Boolean(accessToken));

  if (document.body.dataset.requiresAuth === "true") {
    if (!accessToken) {
      window.location.replace(loginUrlForCurrentPage());
      return;
    }

    nativeFetch("/api/auth/me", {
      headers: { Authorization: "Bearer " + accessToken }
    }).then(response => {
      if (!response.ok) expireSession();
    }).catch(() => {
      // A temporary network failure should not erase a valid local session.
    });
  }
})();
