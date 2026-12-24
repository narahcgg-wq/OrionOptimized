(() => {
  "use strict";
  const cfg = window.ORION_ADMIN_CONFIG || {};
  const $ = (id) => document.getElementById(id);
  const api = "https://api.github.com";
  const repoPath = () => "/repos/" + encodeURIComponent(cfg.owner) + "/" + encodeURIComponent(cfg.repo);
  let token = sessionStorage.getItem("orion_admin_token") || "";
  let user = null;

  function say(id, text, kind = "") {
    const el = $(id); if (!el) return;
    el.textContent = text; el.className = "admin-message" + (kind ? " " + kind : "");
  }
  function headers(extra = {}) {
    return { Accept: "application/vnd.github+json", Authorization: "Bearer " + token, "X-GitHub-Api-Version": "2022-11-28", ...extra };
  }
  async function request(path, options = {}) {
    const response = await fetch(api + path, { ...options, headers: headers(options.headers || {}) });
    const body = response.status === 204 ? null : await response.json().catch(() => null);
    if (!response.ok) throw new Error(body?.message || "GitHub request failed (" + response.status + ")");
    return body;
  }
  function setSignedIn(value) {
    $("login-card").hidden = value;
    $("admin-app").hidden = !value;
    $("logout").hidden = !value;
  }
  async function verifySession() {
    if (!token) return setSignedIn(false);
    try {
      user = await request("/user");
      if (String(user.login).toLowerCase() !== String(cfg.allowedUser).toLowerCase()) throw new Error("This GitHub account is not authorized for Orion administration.");
      $("github-user").textContent = (user.name || user.login).toUpperCase() + ".";
      setSignedIn(true);
      await loadReleases();
    } catch (error) {
      token = ""; sessionStorage.removeItem("orion_admin_token"); setSignedIn(false);
      say("login-message", error.message + ". Authorize access again.", "error");
    }
  }
  async function githubDeviceLogin() {
    const button = $("github-login");
    if (!cfg.clientId || cfg.clientId.startsWith("REPLACE_")) {
      say("login-message", "GitHub OAuth Client ID is not configured in admin/config.js yet.", "error"); return;
    }
    button.disabled = true; say("login-message", "Requesting a secure GitHub device code…");
    try {
      const response = await fetch("https://github.com/login/device/code", {
        method: "POST",
        headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: cfg.clientId, scope: "public_repo" })
      });
      const data = await response.json();
      if (!response.ok || !data.device_code) throw new Error(data.error_description || data.error || "Could not start GitHub authorization.");
      const code = String(data.user_code || "").toUpperCase();
      const codeBox = $("device-code");
      codeBox.replaceChildren();
      for (const character of code) {
        const part = document.createElement("span");
        part.className = character === "-" ? "device-code-separator" : "device-code-character";
        part.textContent = character;
        codeBox.append(part);
      }
      $("copy-device-code").onclick = async () => {
        try {
          await navigator.clipboard.writeText(code);
          $("copy-device-code").textContent = "Copied";
          window.setTimeout(() => { $("copy-device-code").textContent = "Copy code"; }, 1600);
        } catch {
          say("login-message", "Clipboard access was blocked. Select the code and copy it manually.", "error");
        }
      };
      $("device-box").hidden = false;
      window.open(data.verification_uri || "https://github.com/login/device", "_blank", "noopener");
      say("device-status", "Waiting for approval on GitHub…");
      let delay = Math.max(5, Number(data.interval) || 5) * 1000;
      const expiresAt = Date.now() + (Number(data.expires_in) || 900) * 1000;
      while (Date.now() < expiresAt) {
        await new Promise(resolve => setTimeout(resolve, delay));
        const poll = await fetch("https://github.com/login/oauth/access_token", {
          method: "POST",
          headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({ client_id: cfg.clientId, device_code: data.device_code, grant_type: "urn:ietf:params:oauth:grant-type:device_code" })
        });
        const result = await poll.json();
        if (result.access_token) {
          token = result.access_token;
          sessionStorage.setItem("orion_admin_token", token);
          say("device-status", "Repository access authorized.", "success");
          await verifySession(); return;
        }
        if (result.error === "authorization_pending") continue;
        if (result.error === "slow_down") { delay += 5000; continue; }
        throw new Error(result.error_description || result.error || "GitHub authorization failed.");
      }
      throw new Error("Device code expired. Start sign-in again.");
    } catch (error) {
      say("login-message", error.message, "error");
      $("device-box").hidden = true;
    } finally { button.disabled = false; }
  }
  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[char]));
  }
  function dateText(value) { return value ? new Date(value).toLocaleString() : "—"; }
  async function loadReleases() {
    const box = $("release-list"); box.replaceChildren();
    const releases = await request(repoPath() + "/releases?per_page=100");
    $("release-count").textContent = String(releases.length);
    const latest = releases.find(release => !release.draft && !release.prerelease);
    $("latest-version").textContent = latest ? String(latest.tag_name).slice(0, 16) : "NONE";
    if (!releases.length) {
      box.innerHTML = '<p class="admin-note">No releases yet. Publish your first EXE above.</p>'; return;
    }
    releases.forEach(release => {
      const row = document.createElement("article"); row.className = "admin-row";
      const info = document.createElement("div");
      const title = document.createElement("strong"); title.textContent = release.name || release.tag_name;
      const meta = document.createElement("small"); meta.textContent = release.tag_name + " · " + (release.draft ? "DRAFT" : "PUBLISHED") + " · " + dateText(release.published_at || release.created_at);
      const note = document.createElement("p"); note.textContent = (release.body || "No release notes.").slice(0, 500);
      info.append(title, meta, note);
      const actions = document.createElement("div"); actions.className = "admin-row-actions";
      const badge = document.createElement("span"); badge.className = "admin-badge"; badge.textContent = release.assets?.some(asset => asset.name.toLowerCase().endsWith(".exe")) ? "EXE ATTACHED" : "NO EXE";
      const link = document.createElement("a"); link.className = "admin-secondary"; link.href = release.html_url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = "Open ↗";
      actions.append(badge, link); row.append(info, actions); box.append(row);
    });
  }
  async function publishRelease(event) {
    event.preventDefault();
    const form = event.currentTarget;
    if (!form.reportValidity()) return;
    const file = form.elements.installer.files[0];
    if (!file || !file.name.toLowerCase().endsWith(".exe")) return say("upload-message", "Choose a Windows .exe installer.", "error");
    const tag = form.elements.tag.value.trim();
    const title = form.elements.title.value.trim();
    const body = form.elements.body.value.trim();
    const button = $("publish-release");
    button.disabled = true; $("upload-track").hidden = false; $("upload-progress").style.width = "4%";
    say("upload-message", "Creating GitHub release…");
    try {
      const release = await request(repoPath() + "/releases", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ tag_name: tag, name: title, body, draft: true, prerelease: false, target_commitish: "main" })
      });
      say("upload-message", "Uploading " + file.name + "…");
      $("upload-progress").style.width = "12%";
      const uploadUrl = release.upload_url.replace(/{?name,label}$/, "") + "?name=" + encodeURIComponent(file.name);
      const uploadResponse = await fetch(uploadUrl, {
        method: "POST",
        headers: headers({ "Content-Type": "application/octet-stream" }),
        body: file
      });
      const asset = await uploadResponse.json().catch(() => null);
      if (!uploadResponse.ok) throw new Error(asset?.message || "Installer upload failed.");
      $("upload-progress").style.width = "92%";
      await request(repoPath() + "/releases/" + release.id, {
        method: "PATCH", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ draft: false, prerelease: false })
      });
      $("upload-progress").style.width = "100%";
      say("upload-message", "Release published. The public website will show the new installer automatically.", "success");
      form.reset(); await loadReleases();
    } catch (error) {
      say("upload-message", error.message + " If a draft was created, check GitHub Releases before retrying.", "error");
    } finally {
      button.disabled = false;
      window.setTimeout(() => { $("upload-track").hidden = true; $("upload-progress").style.width = "0"; }, 1800);
    }
  }
  $("github-login").addEventListener("click", githubDeviceLogin);
  $("logout").addEventListener("click", () => {
    token = ""; user = null; sessionStorage.removeItem("orion_admin_token"); setSignedIn(false);
    $("device-box").hidden = true; say("login-message", "GitHub access disconnected.");
  });
  $("release-form").addEventListener("submit", publishRelease);
  $("refresh-releases").addEventListener("click", () => loadReleases().catch(error => say("upload-message", error.message, "error")));
  if (location.protocol !== "https:" && location.hostname !== "localhost") say("login-message", "Admin sign-in requires HTTPS.");
  else verifySession();
})();