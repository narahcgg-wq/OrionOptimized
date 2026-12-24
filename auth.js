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
    otpWrap.hidden = !otpStep;
    if (otpStep) { $("otp-email").textContent = maskEmail($("auth-email").value); resetOtpBoxes(); startOtpCooldown(30); }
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
  let otpInputs = [];
  let otpTimer = null;
  let otpSeconds = 0;
  let otpSubmitting = false;
  otpField = document.createElement("input");
  otpField.id = "auth-otp"; otpField.type = "text"; otpField.inputMode = "numeric";
  otpField.autocomplete = "one-time-code"; otpField.maxLength = 6; otpField.pattern = "[0-9]{6}";
  otpField.setAttribute("aria-label", "Six-digit email verification code");
  otpField.hidden = true; otpField.required = true; otpField.className = "otp-hidden-field";
  const otpWrap = document.createElement("div");
  otpWrap.className = "otp-entry"; otpWrap.hidden = true;
  const destination = document.createElement("div");
  destination.className = "otp-destination";
  destination.innerHTML = '<span>CODE SENT TO <strong id="otp-email"></strong></span><button type="button" id="otp-edit">Change</button>';
  const boxes = document.createElement("div");
  boxes.className = "otp-inputs"; boxes.setAttribute("role", "group"); boxes.setAttribute("aria-label", "Six-digit verification code");
  const recovery = document.createElement("div");
  recovery.className = "otp-recovery";
  recovery.innerHTML = '<span>Check your inbox and spam folder.</span><span class="otp-resend"><span id="otp-countdown">Resend in 0:30</span><button type="button" id="otp-resend" disabled>Resend code</button></span>';
  for (let i = 0; i < 6; i++) {
    const box = document.createElement("input");
    box.type = "text"; box.inputMode = "numeric"; box.pattern = "[0-9]*"; box.maxLength = i === 0 ? 6 : 1;
    box.autocomplete = i === 0 ? "one-time-code" : "off";
    box.className = "otp-digit"; box.setAttribute("aria-label", "Digit " + (i + 1) + " of 6");
    box.setAttribute("enterkeyhint", "done");
    boxes.append(box); otpInputs.push(box);
  }
  otpWrap.append(destination, boxes, recovery);
  $("auth-password").insertAdjacentElement("afterend", otpField);
  otpField.insertAdjacentElement("afterend", otpWrap);
  const focusOtp = () => otpInputs[0]?.focus();
  const maskEmail = (email) => {
    const parts = String(email || "").split("@");
    if (parts.length !== 2) return email || "";
    const name = parts[0];
    return (name.length < 3 ? name[0] + "••" : name.slice(0, 2) + "•••") + "@" + parts[1];
  };
  const updateOtpValue = () => { otpField.value = otpInputs.map(input => input.value).join(""); };
  const fillOtp = (value, autoSubmit = true) => {
    const digits = String(value || "").replace(/\\D/g, "").slice(0, 6);
    otpInputs.forEach((input, index) => { input.value = digits[index] || ""; input.classList.remove("is-invalid"); });
    updateOtpValue();
    const next = otpInputs.find(input => !input.value);
    if (next) next.focus();
    else if (autoSubmit && !otpSubmitting) $("auth-form").requestSubmit();
  };
  const startOtpCooldown = (seconds = 30) => {
    window.clearInterval(otpTimer);
    otpSeconds = seconds;
    const label = $("otp-countdown"), resend = $("otp-resend");
    const tick = () => {
      resend.disabled = otpSeconds > 0;
      label.textContent = otpSeconds > 0 ? "Resend in 0:" + String(otpSeconds).padStart(2, "0") : "Didn't get it?";
      otpSeconds = Math.max(0, otpSeconds - 1);
      if (otpSeconds === 0) window.clearInterval(otpTimer);
    };
    tick(); otpTimer = window.setInterval(tick, 1000);
  };
  const resetOtpBoxes = () => {
    otpInputs.forEach(input => { input.value = ""; input.classList.remove("is-invalid", "is-success"); });
    updateOtpValue(); otpSubmitting = false;
  };
  otpInputs.forEach((input, index) => {
    input.addEventListener("input", () => {
      const raw = input.value;
      if (raw.length > 1) return fillOtp(raw);
      input.value = raw.replace(/\\D/g, "").slice(-1);
      input.classList.remove("is-invalid");
      updateOtpValue();
      if (input.value && index < 5) otpInputs[index + 1].focus();
      if (otpField.value.length === 6 && !otpSubmitting) $("auth-form").requestSubmit();
    });
    input.addEventListener("keydown", (event) => {
      if (event.key === "Backspace" && !input.value && index > 0) {
        otpInputs[index - 1].value = ""; updateOtpValue(); otpInputs[index - 1].focus(); event.preventDefault();
      } else if (event.key === "ArrowLeft" && index > 0) { otpInputs[index - 1].focus(); event.preventDefault(); }
      else if (event.key === "ArrowRight" && index < 5) { otpInputs[index + 1].focus(); event.preventDefault(); }
    });
    input.addEventListener("paste", (event) => {
      const pasted = event.clipboardData?.getData("text") || "";
      if (pasted) { event.preventDefault(); fillOtp(pasted); }
    });
  });
  $("otp-edit").addEventListener("click", () => {
    window.clearInterval(otpTimer);
    $("auth-email").readOnly = false;
    setMode("signup");
    $("auth-email").focus();
  });
  $("otp-resend").addEventListener("click", async () => {
    if (otpSeconds > 0 || !pendingSignup) return;
    const button = $("otp-resend"); button.disabled = true; button.textContent = "Sending…";
    try {
      const { error } = await client.auth.signInWithOtp({
        email: pendingSignup.email,
        options: { shouldCreateUser: true, data: { display_name: pendingSignup.displayName } }
      });
      if (error) throw error;
      resetOtpBoxes(); startOtpCooldown(30); sayOtp("A fresh code is on its way.");
    } catch (error) {
      button.disabled = false; button.textContent = "Resend code";
      sayOtp(error.message || "Couldn't resend the code. Try again.");
    }
  });
  const sayOtp = (message) => setStatus(message, "");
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
    otpWrap.hidden = true; window.clearInterval(otpTimer); resetOtpBoxes();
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
    if (mode === "signup-otp") otpSubmitting = true;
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
        focusOtp();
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
        otpInputs.forEach(input => input.classList.add("is-success"));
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
      otpSubmitting = false;
      if (mode === "signup-otp") {
        otpInputs.forEach(input => input.classList.add("is-invalid"));
        if (/expired|otp.*expired|token.*expired/i.test(message)) setStatus("That code has expired. Request a fresh code to continue.", "error");
        else if (/too many|rate limit|attempts|over_request_rate_limit/i.test(message)) setStatus("Too many attempts or requests. Wait a little before trying again.", "error");
        else if (/invalid|token|otp/i.test(message)) setStatus("That code doesn't match. Check it and try again.", "error");
        else setStatus(message || "Verification failed. Please try again.", "error");
        focusOtp();
      } else {
        setStatus(/already registered|already exists/i.test(message)
          ? "An account already exists for this email. Sign in instead."
          : /invalid login credentials/i.test(message)
            ? "Email or password is incorrect."
            : message, "error");
      }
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