(() => {
  "use strict";
  const tokenKey = "taskmate.accessToken";
  const form = document.querySelector("[data-auth-form]");
  const logout = document.querySelector("[data-auth-logout]");
  const authLinks = document.querySelector("[data-auth-links]");
  const errorBox = document.querySelector("[data-auth-error]");

  const setError = message => {
    if (!errorBox) return;
    errorBox.textContent = message || "";
    errorBox.hidden = !message;
  };

  const formatError = payload => {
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
        const response = await fetch("/api/auth/" + mode, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        const payload = response.status === 204 ? null : await response.json();
        if (!response.ok) throw new Error(formatError(payload));
        if (!payload?.accessToken) throw new Error("The server did not return an access token.");
        sessionStorage.setItem(tokenKey, payload.accessToken);
        window.location.assign("/");
      } catch (error) {
        setError(error.message || "Unable to reach TaskMate. Please try again.");
      } finally {
        button.disabled = false;
        button.textContent = originalText;
      }
    });
  }

  if (authLinks || logout) {
    const token = sessionStorage.getItem(tokenKey);
    if (authLinks) authLinks.hidden = Boolean(token);
    if (logout) logout.hidden = !token;
  }

  logout?.addEventListener("click", () => {
    sessionStorage.removeItem(tokenKey);
    window.location.assign("/Account/Login");
  });
})();
