(() => {
  "use strict";
  const $ = (id) => document.getElementById(id);
  const gate = $("admin-gate");
  const loginForm = $("admin-login-form");
  const loginMessage = $("admin-login-message");
  const loginButton = $("admin-login-submit");
  const signoutButton = $("admin-signout");
  const app = $("admin-app");
  const sdk = window.supabase;
  const supabaseClient = sdk?.createClient("https://hbxlminrepyoulatkdyy.supabase.co", "sb_publishable_DhRtkgIJkf_IFXF1UAtrgA_QvW_8MKn", { auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: true } });
  const client = () => supabaseClient;
  const escapeText = (value) => String(value ?? "");
  const dateText = (value) => value ? new Date(value).toLocaleString() : "—";
  let waitlistCache = [];

  function message(id, text, type = "") {
    const el = $(id);
    if (!el) return;
    el.textContent = text;
    el.className = "admin-message" + (type ? " " + type : "");
  }
  function showPanel(name) {
    document.querySelectorAll(".admin-tab").forEach((tab) => tab.classList.toggle("active", tab.dataset.tab === name));
    document.querySelectorAll(".admin-panel").forEach((panel) => {
      const active = panel.id === "panel-" + name;
      panel.hidden = !active;
      panel.classList.toggle("active", active);
    });
  }
  document.querySelectorAll(".admin-tab").forEach((tab) => tab.addEventListener("click", () => showPanel(tab.dataset.tab)));
  document.querySelectorAll("[data-jump]").forEach((button) => button.addEventListener("click", () => showPanel(button.dataset.jump)));

  function setLoginMessage(text, type = "") {
    loginMessage.textContent = text;
    loginMessage.className = "admin-message" + (type ? " " + type : "");
  }
  async function verifyAdmin() {
    const supabase = client();
    if (!supabase) {
      gate.hidden = false;
      setLoginMessage("Authentication service unavailable. Refresh and try again.", "error");
      return;
    }
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      gate.hidden = false;
      app.hidden = true;
      signoutButton.hidden = true;
      return;
    }
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user || user.app_metadata?.role !== "admin") {
      gate.hidden = false;
      app.hidden = true;
      signoutButton.hidden = true;
      await supabase.auth.signOut();
      setLoginMessage("Access denied. This account is not an administrator.", "error");
      return;
    }
    gate.hidden = true;
    app.hidden = false;
    signoutButton.hidden = false;
    await refreshAll();
  }

  loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!loginForm.reportValidity()) return;
    loginButton.disabled = true;
    setLoginMessage("Signing in…");
    try {
      const email = $("admin-email").value.trim().toLowerCase();
      const password = $("admin-password").value;
      const { data, error } = await client().auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.user?.app_metadata?.role !== "admin") {
        await client().auth.signOut();
        throw new Error("This account does not have administrator access.");
      }
      setLoginMessage("Access granted.", "success");
      await verifyAdmin();
    } catch (error) {
      setLoginMessage(error.message || "Login failed. Check your credentials.", "error");
    } finally {
      loginButton.disabled = false;
    }
  });
  signoutButton.addEventListener("click", async () => {
    await client().auth.signOut();
    app.hidden = true;
    gate.hidden = false;
    signoutButton.hidden = true;
    loginForm.reset();
    setLoginMessage("Signed out.");
  });

  async function count(table) {
    const { count: total, error } = await client().from(table).select("*", { count: "exact", head: true });
    if (error) throw error;
    return total ?? 0;
  }
  async function refreshAll() {
    try {
      const [waitlistCount, feedbackCount, releaseCount] = await Promise.all([
        count("waitlist_subscribers"), count("feedback"), count("app_releases")
      ]);
      $("stat-waitlist").textContent = waitlistCount.toLocaleString();
      $("stat-feedback").textContent = feedbackCount.toLocaleString();
      $("stat-releases").textContent = releaseCount.toLocaleString();
      await Promise.all([loadWaitlist(), loadFeedback(), loadReleases()]);
      $("admin-last-updated").textContent = "Last updated " + new Date().toLocaleString();
    } catch (error) {
      gate.hidden = false;
      setLoginMessage("Dashboard data could not be loaded: " + (error.message || "Unknown error"), "error");
      app.hidden = true;
    }
  }
  function empty(container, text) { container.replaceChildren(Object.assign(document.createElement("p"), { className: "admin-note", textContent: text })); }
  function makeRow(title, meta, detail) {
    const row = document.createElement("article"); row.className = "admin-row";
    const main = document.createElement("div"); main.className = "admin-row-main";
    const strong = document.createElement("strong"); strong.textContent = title;
    const small = document.createElement("small"); small.textContent = meta;
    main.append(strong, small);
    if (detail) { const p = document.createElement("p"); p.textContent = detail; main.append(p); }
    row.append(main);
    return { row, main };
  }
  async function loadWaitlist() {
    const box = $("waitlist-list");
    const { data, error } = await client().from("waitlist_subscribers").select("id,email,source,created_at").order("created_at", { ascending: false }).limit(1000);
    if (error) throw error;
    waitlistCache = data || [];
    box.replaceChildren();
    if (!waitlistCache.length) return empty(box, "No launch registrations yet.");
    waitlistCache.forEach((item) => {
      const { row } = makeRow(item.email, "Joined " + dateText(item.created_at), "Source: " + item.source);
      box.append(row);
    });
  }
  async function loadFeedback() {
    const box = $("feedback-list");
    const { data, error } = await client().from("feedback").select("id,user_id,category,subject,message,status,created_at").order("created_at", { ascending: false }).limit(500);
    if (error) throw error;
    box.replaceChildren();
    if (!data?.length) return empty(box, "No feedback has been submitted yet.");
    data.forEach((item) => {
      const { row } = makeRow(item.subject, item.category.replace("_", " ") + " · " + dateText(item.created_at), item.message + "\nUser: " + item.user_id);
      const actions = document.createElement("div"); actions.className = "admin-row-actions";
      const badge = document.createElement("span"); badge.className = "admin-badge " + item.status; badge.textContent = item.status;
      const select = document.createElement("select");
      ["new", "reviewing", "resolved", "closed"].forEach((status) => {
        const option = document.createElement("option"); option.value = status; option.textContent = status; option.selected = status === item.status; select.append(option);
      });
      select.addEventListener("change", async () => {
        select.disabled = true;
        const { error: updateError } = await client().from("feedback").update({ status: select.value }).eq("id", item.id);
        select.disabled = false;
        if (updateError) { select.value = item.status; alert("Couldn't update feedback status: " + updateError.message); }
        else { item.status = select.value; badge.textContent = item.status; badge.className = "admin-badge " + item.status; }
      });
      actions.append(badge, select); row.append(actions); box.append(row);
    });
  }
  async function loadReleases() {
    const box = $("release-list");
    const { data, error } = await client().from("app_releases").select("id,version,title,release_notes,download_url,is_published,published_at,created_at").order("created_at", { ascending: false });
    if (error) throw error;
    box.replaceChildren();
    if (!data?.length) return empty(box, "No releases created yet.");
    data.forEach((item) => {
      const { row } = makeRow(item.title + " · " + item.version, (item.is_published ? "Published " + dateText(item.published_at) : "Draft") + " · Windows", item.release_notes);
      const actions = document.createElement("div"); actions.className = "admin-row-actions";
      const badge = document.createElement("span"); badge.className = "admin-badge " + (item.is_published ? "published" : "draft"); badge.textContent = item.is_published ? "Published" : "Draft";
      const toggle = document.createElement("button"); toggle.className = "admin-secondary"; toggle.textContent = item.is_published ? "Unpublish" : "Publish";
      toggle.addEventListener("click", async () => {
        if (!item.is_published && !isHttps(item.download_url)) { alert("Add a valid HTTPS installer URL before publishing."); return; }
        toggle.disabled = true;
        const next = !item.is_published;
        const { error: updateError } = await client().from("app_releases").update({ is_published: next, published_at: next ? new Date().toISOString() : null }).eq("id", item.id);
        toggle.disabled = false;
        if (updateError) { alert("Couldn't change release status: " + updateError.message); return; }
        await loadReleases();
      });
      const remove = document.createElement("button"); remove.className = "admin-secondary"; remove.textContent = "Delete";
      remove.addEventListener("click", async () => {
        if (!confirm("Permanently delete release " + item.version + "?")) return;
        remove.disabled = true;
        const { error: deleteError } = await client().from("app_releases").delete().eq("id", item.id);
        if (deleteError) { remove.disabled = false; alert("Couldn't delete release: " + deleteError.message); return; }
        await refreshAll();
      });
      actions.append(badge, toggle, remove); row.append(actions); box.append(row);
    });
  }
  function isHttps(value) {
    try { return new URL(value).protocol === "https:"; } catch (_) { return false; }
  }
  $("release-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = event.currentTarget;
    const values = new FormData(form);
    const version = String(values.get("version") || "").trim();
    const title = String(values.get("title") || "").trim();
    const notes = String(values.get("release_notes") || "").trim();
    const downloadUrl = String(values.get("download_url") || "").trim();
    const publish = values.get("publish") === "on";
    if (!version || !title || notes.length < 3) { message("release-message", "Version, title and release notes are required.", "error"); return; }
    if (downloadUrl && !isHttps(downloadUrl)) { message("release-message", "Installer URL must use HTTPS.", "error"); return; }
    if (publish && !downloadUrl) { message("release-message", "A published release needs an HTTPS installer URL.", "error"); return; }
    const button = $("release-submit"); button.disabled = true;
    message("release-message", "Saving release…");
    try {
      const { error } = await client().from("app_releases").insert({
        version, title, release_notes: notes, platform: "windows",
        download_url: downloadUrl || null, is_published: publish,
        published_at: publish ? new Date().toISOString() : null
      });
      if (error) throw error;
      form.reset();
      message("release-message", "Release saved successfully.", "success");
      await refreshAll();
    } catch (error) {
      message("release-message", error.message || "Couldn't save the release.", "error");
    } finally { button.disabled = false; }
  });
  $("refresh-dashboard").addEventListener("click", refreshAll);
  $("export-waitlist").addEventListener("click", () => {
    if (!waitlistCache.length) { alert("There are no waitlist entries to export."); return; }
    const csvCell = (value) => '"' + String(value ?? "").replace(/"/g, '""') + '"';
    const csv = ["email,source,created_at", ...waitlistCache.map((item) => [item.email, item.source, item.created_at].map(csvCell).join(","))].join("\r\n");
    const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a"); link.href = url; link.download = "orion-waitlist.csv"; link.click();
    URL.revokeObjectURL(url);
  });

  const authReady = () => {
    if (supabaseClient) verifyAdmin();
    else window.setTimeout(authReady, 50);
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", authReady, { once: true });
  else authReady();
  supabaseClient?.auth.onAuthStateChange((_event, session) => {
    if (!session) {
      app.hidden = true;
      gate.hidden = false;
      signoutButton.hidden = true;
    } else window.setTimeout(verifyAdmin, 0);
  });
})();