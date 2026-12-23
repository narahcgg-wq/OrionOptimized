(() => {
  "use strict";
  const URL = "https://hbxlminrepyoulatkdyy.supabase.co";
  const KEY = "sb_publishable_DhRtkgIJkf_IFXF1UAtrgA_QvW_8MKn";
  const sdk = window.supabase;
  if (!sdk?.createClient) return;
  const client = sdk.createClient(URL, KEY, {
    auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true }
  });
  window.orionSupabase = client;

  const $ = (id) => document.getElementById(id);
  const trigger = $("account-trigger");
  const dropdown = $("account-dropdown");
  const overlay = $("auth-overlay");
  if (!trigger || !dropdown || !overlay) return;

  let mode = "signin";
  let pendingSignup = null;
  let otpField = null;
  const setStatus = (message, type = "") => {
    $("auth-status").textContent = message;
    $("auth-status").className = "auth-status" + (type ? " is-" + type : "");
  };
  const setMode = (next) => {
    mode = next;
    const signup = mode === "signup";
    const otpStep = mode === "signup-otp";
    const recovery = mode === "recovery";
    $("auth-title").innerHTML = signup || otpStep ? "JOIN THE<br><span>ORBIT.</span>" : recovery ? "RESET YOUR<br><span>PASSWORD.</span>" : "WELCOME<br><span>BACK.</span>";
    $("auth-intro").textContent = otpStep ? "Enter the 6-digit code sent to your email, then activate your password account." : signup ? "Verify your email with a one-time code, then create your permanent password." : recovery ? "Choose a new password for your Orion account." : "Sign in to your Orion account.";
    $("auth-name").hidden = !signup;
    $("auth-email").readOnly = otpStep;
    $("auth-password").hidden = otpStep;
    if (otpField) otpField.hidden = !otpStep;
    $("auth-name-label").hidden = !signup;
    $("auth-name").required = signup;
    $("auth-password").autocomplete = signup || recovery ? "new-password" : "current-password";
    // Existing accounts may have passwords shorter than the signup policy.
    // Enforce the 12-character minimum only when creating/changing a password.
    $("auth-password").minLength = signup || recovery ? 12 : 1;
    $("auth-submit").innerHTML = otpStep ? "Verify code & create account <span>↗</span>" : signup ? "Send verification code <span>↗</span>" : recovery ? "Update password <span>↗</span>" : "Sign in <span>↗</span>";
    $("auth-switch").hidden = recovery || otpStep;
    $("auth-switch").textContent = signup ? "Already have an account? Sign in" : "New to Orion? Create an account";
    $("auth-reset").hidden = signup || recovery;
    if ($("auth-google")) $("auth-google").hidden = recovery || otpStep;
    setStatus("");
  };
  otpField = document.createElement("input");
  otpField.id = "auth-otp"; otpField.type = "text"; otpField.inputMode = "numeric";
  otpField.autocomplete = "one-time-code"; otpField.maxLength = 6; otpField.pattern = "[0-9]{6}";
  otpField.placeholder = "6-digit email code"; otpField.setAttribute("aria-label", "Email verification code");
  otpField.hidden = true; otpField.required = true; otpField.className = $("auth-password").className;
  $("auth-password").insertAdjacentElement("afterend", otpField);
  const openAuth = (next = "signin") => {
    dropdown.hidden = true;
    trigger.setAttribute("aria-expanded", "false");
    setMode(next);
    overlay.hidden = false;
    document.body.style.overflow = "hidden";
    window.setTimeout(() => (next === "signup" ? $("auth-name") : $("auth-email")).focus(), 20);
  };
  const closeAuth = () => {
    overlay.hidden = true;
    document.body.style.overflow = "";
    $("auth-form").reset();
    pendingSignup = null;
    $("auth-email").readOnly = false;
    if (otpField) otpField.hidden = true;
    $("auth-password").hidden = false;
    setStatus("");
  };
  const renderUser = (session) => {
    const user = session?.user || null;
    const isAdmin = user?.app_metadata?.role === "admin";
    trigger.innerHTML = user
      ? (user.user_metadata?.display_name || user.email?.split("@")[0] || "Account") + ' <span aria-hidden="true">⌄</span>'
      : 'Account <span aria-hidden="true">⌄</span>';
    $("account-identity").textContent = user ? user.email : "Not signed in";
    $("account-signin").hidden = !!user;
    $("account-signup").hidden = !!user;
    $("account-signout").hidden = !user;
    if ($("account-feedback")) $("account-feedback").hidden = !user;
    $("account-admin").hidden = !isAdmin;
  };
  const ensureProfile = async (user) => {
    if (!user) return;
    const { error } = await client.from("profiles").upsert({
      id: user.id,
      display_name: String(user.user_metadata?.display_name || "").slice(0, 60) || null,
      updated_at: new Date().toISOString()
    }, { onConflict: "id" });
    if (error) console.warn("Orion profile sync failed:", error.message);
  };

  trigger.addEventListener("click", () => {
    const open = dropdown.hidden;
    dropdown.hidden = !open;
    trigger.setAttribute("aria-expanded", String(open));
  });
  document.addEventListener("click", (event) => {
    if (!dropdown.contains(event.target) && !trigger.contains(event.target)) {
      dropdown.hidden = true;
      trigger.setAttribute("aria-expanded", "false");
    }
  });
  $("account-signin").addEventListener("click", () => openAuth("signin"));
  $("account-signup").addEventListener("click", () => openAuth("signup"));
  if ($("account-feedback")) $("account-feedback").addEventListener("click", () => {
    dropdown.hidden = true;
    $("feedback-overlay").hidden = false;
    document.body.style.overflow = "hidden";
    $("feedback-subject").focus();
  });
  if ($("feedback-close")) $("feedback-close").addEventListener("click", () => {
    $("feedback-overlay").hidden = true;
    document.body.style.overflow = "";
    $("feedback-form").reset();
  });
  if ($("feedback-overlay")) $("feedback-overlay").addEventListener("click", (event) => {
    if (event.target === $("feedback-overlay")) $("feedback-close").click();
  });
  if ($("feedback-form")) $("feedback-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const { data: { user } } = await client.auth.getUser();
    if (!user) { $("feedback-status").textContent = "Sign in to send feedback."; return; }
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const submit = $("feedback-submit"); submit.disabled = true;
    $("feedback-status").textContent = "Sending…";
    const values = new FormData(form);
    const { error } = await client.from("feedback").insert({
      user_id: user.id,
      category: String(values.get("category")),
      subject: String(values.get("subject")).trim(),
      message: String(values.get("message")).trim()
    });
    submit.disabled = false;
    $("feedback-status").textContent = error ? "Couldn't send feedback. Please try again." : "Feedback sent. Thanks for helping improve Orion.";
    $("feedback-status").className = "auth-status " + (error ? "is-error" : "is-success");
    if (!error) window.setTimeout(() => $("feedback-close").click(), 1400);
  });
  $("account-signout").addEventListener("click", async () => {
    const { error } = await client.auth.signOut();
    if (error) console.error("Sign out failed:", error.message);
    dropdown.hidden = true;
  });
  $("auth-close").addEventListener("click", closeAuth);
  overlay.addEventListener("click", (event) => { if (event.target === overlay) closeAuth(); });
  document.addEventListener("keydown", (event) => { if (event.key === "Escape" && !overlay.hidden) closeAuth(); });
  $("auth-switch").addEventListener("click", () => setMode(mode === "signin" ? "signup" : "signin"));

  $("auth-reset").addEventListener("click", async () => {
    const email = $("auth-email").value.trim().toLowerCase();
    if (!email || !$("auth-email").checkValidity()) {
      setStatus("Enter your account email first.", "error");
      $("auth-email").focus();
      return;
    }
    const { error } = await client.auth.resetPasswordForEmail(email, {
      redirectTo: "https://narahcgg-wq.github.io/OrionOptimized/"
    });
    setStatus(error ? "Couldn't send a reset email. Check the address and try again." : "If an account exists for that email, a reset link is on its way.", error ? "error" : "success");
  });

  if ($("auth-google")) $("auth-google").addEventListener("click", async () => {
    const button = $("auth-google");
    button.disabled = true;
    setStatus("Connecting to Google…");
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: "https://narahcgg-wq.github.io/OrionOptimized/" }
    });
    if (error) {
      setStatus("Google sign-in isn't available yet. Please try email login.", "error");
      button.disabled = false;
    }
  });

  $("auth-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const email = $("auth-email").value.trim().toLowerCase();
    const password = $("auth-password").value;
    const otp = otpField ? otpField.value.trim() : "";
    const submit = $("auth-submit");
    if (!$("auth-email").checkValidity() || (mode !== "signup-otp" && !$("auth-password").checkValidity()) || (mode === "signup-otp" && !otpField.checkValidity())) {
      $("auth-form").reportValidity();
      return;
    }
    if ((mode === "signup" || mode === "recovery") && password.length < 12) {
      setStatus("Use a password with at least 12 characters.", "error");
      return;
    }
    submit.disabled = true;
    setStatus(mode === "signup" ? "Sending your verification code…" : mode === "signup-otp" ? "Verifying your code…" : "Signing you in…");
    try {
      if (mode === "recovery") {
        const { error } = await client.auth.updateUser({ password });
        if (error) throw error;
        setStatus("Password updated successfully.", "success");
        closeAuth();
      } else if (mode === "signup") {
        const displayName = $("auth-name").value.trim();
        if (!displayName) throw new Error("Enter a display name.");
        pendingSignup = { email, password, displayName };
        const { error } = await client.auth.signInWithOtp({
          email, options: { shouldCreateUser: true, data: { display_name: displayName } }
        });
        if (error) throw error;
        setMode("signup-otp");
        setStatus("Code sent. Check your inbox and enter the 6-digit code.", "success");
        otpField.focus();
      } else if (mode === "signup-otp") {
        if (!pendingSignup || pendingSignup.email !== email) throw new Error("Restart signup to request a fresh code.");
        const { data, error } = await client.auth.verifyOtp({ email, token: otp, type: "email" });
        if (error) throw error;
        const { data: updated, error: passwordError } = await client.auth.updateUser({
          password: pendingSignup.password, data: { display_name: pendingSignup.displayName }
        });
        if (passwordError) throw passwordError;
        const { data: sessionData } = await client.auth.getSession();
        renderUser(sessionData.session);
        await ensureProfile(updated.user || data.user);
        pendingSignup = null;
        closeAuth();
      } else {
        const { data, error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        renderUser(data.session);
        await ensureProfile(data.user);
        closeAuth();
      }
    } catch (error) {
      const message = error?.message || "";
      setStatus(/already registered|already exists/i.test(message)
        ? "An account already exists for this email. Sign in instead."
        : /invalid login credentials/i.test(message)
          ? "Email or password is incorrect."
          : message, "error");
    } finally {
      submit.disabled = false;
    }
  });

  client.auth.onAuthStateChange((event, session) => {
    renderUser(session);
    if (event === "PASSWORD_RECOVERY") openAuth("recovery");
  });
  client.auth.getSession().then(async ({ data, error }) => {
    if (error) console.warn("Orion session restore failed:", error.message);
    renderUser(data?.session || null);
    if (data?.session?.user) await ensureProfile(data.session.user);
  });
  setMode("signin");
})();