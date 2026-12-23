(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const demoViews = {
    overview: {
      kicker: "YOUR SYSTEM", title: "Overview", description: "Your PC, at a glance.",
      content: '<div class="stat-row"><div class="stat"><small>DEVICE</small><strong>Windows PC</strong><span>Illustrative preview</span></div><div class="stat"><small>STATUS</small><strong class="red">Concept</strong><span>Not connected to a PC</span></div></div><div class="demo-panel"><div class="panel-head"><span>QUICK ACCESS</span><span>ORION / 01</span></div><div class="quick-row"><span>System management</span><b>PLANNED</b></div><div class="quick-row"><span>Storage cleanup</span><b>PLANNED</b></div><div class="quick-row"><span>Performance controls</span><b>PLANNED</b></div></div>'
    },
    cleanup: {
      kicker: "SYSTEM CLEANUP", title: "Cleanup", description: "A cleaner way to manage system clutter.",
      content: '<div class="demo-panel"><div class="panel-head"><span>CLEANUP TOOLS</span><span>02 / CLEAN</span></div><div class="quick-row"><span>Temporary files</span><b>PLANNED</b></div><div class="quick-row"><span>Cache management</span><b>PLANNED</b></div><div class="quick-row"><span>Storage overview</span><b>PLANNED</b></div></div><div class="stat-row extra-stat"><div class="stat"><small>SCAN STATUS</small><strong class="red">Preview only</strong><span>No actual scan performed</span></div><div class="stat"><small>TOOLS</small><strong>In development</strong><span>Not yet functional</span></div></div>'
    },
    settings: {
      kicker: "CONFIGURATION", title: "Settings", description: "Your experience, your preferences.",
      content: '<div class="demo-panel"><div class="panel-head"><span>APPLICATION SETTINGS</span><span>03 / CONFIG</span></div><div class="quick-row"><span>Appearance</span><b>PLANNED</b></div><div class="quick-row"><span>Startup preferences</span><b>PLANNED</b></div><div class="quick-row"><span>About Orion</span><b>PLANNED</b></div></div><div class="stat extra-stat"><small>APPLICATION VERSION</small><strong class="red">Not released</strong><span>Version details will be announced later.</span></div>'
    }
  };

  function skeletonMarkup() {
    return '<div class="skeleton-wrap" role="status" aria-label="Loading preview"><div class="skeleton-row"><div class="skeleton-block"><div class="skeleton-line"></div><div class="skeleton-line long"></div></div><div class="skeleton-block"><div class="skeleton-line"></div><div class="skeleton-line long"></div></div></div><div class="skeleton-block wide"><div class="skeleton-line"></div><div class="skeleton-line long"></div><div class="skeleton-line long"></div><div class="skeleton-line"></div></div></div>';
  }

  let viewTimer;
  function setDemoView(viewName) {
    const view = demoViews[viewName];
    const kicker = byId("demo-kicker");
    const title = byId("demo-title");
    const description = byId("demo-description");
    const content = byId("demo-content");
    if (!view || !kicker || !title || !description || !content) return;

    document.querySelectorAll("[data-view]").forEach((button) => {
      const active = button.dataset.view === viewName;
      button.classList.toggle("active", active);
      button.setAttribute("aria-pressed", String(active));
    });

    window.clearTimeout(viewTimer);
    content.classList.add("is-loading");
    content.innerHTML = skeletonMarkup();
    viewTimer = window.setTimeout(() => {
      kicker.textContent = view.kicker;
      title.replaceChildren(document.createTextNode(view.title));
      const dot = document.createElement("span");
      dot.textContent = ".";
      title.append(dot);
      description.textContent = view.description;
      content.innerHTML = view.content;
      content.classList.remove("is-loading");
    }, reducedMotion ? 0 : 420);
  }

  function initializeNavigation() {
    const toggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".nav");
    const links = document.querySelectorAll(".nav-link");
    if (!toggle || !nav) return;

    const closeMenu = () => {
      nav.classList.remove("open");
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-label", "Open navigation");
    };
    toggle.addEventListener("click", () => {
      const open = toggle.getAttribute("aria-expanded") !== "true";
      nav.classList.toggle("open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
    });
    links.forEach((link) => link.addEventListener("click", closeMenu));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });
    document.addEventListener("click", (event) => {
      if (!nav.contains(event.target) && !toggle.contains(event.target)) closeMenu();
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 720) closeMenu();
    }, { passive: true });
  }

  function initializeObservers() {
    document.documentElement.classList.add("js");
    const revealItems = document.querySelectorAll(".reveal");
    const navLinks = Array.from(document.querySelectorAll(".nav-link"));
    const linkedIds = new Set(navLinks.map((link) => link.getAttribute("href")).filter((href) => href && href.startsWith("#")).map((href) => href.slice(1)));
    const sections = Array.from(document.querySelectorAll("main section[id]")).filter((section) => linkedIds.has(section.id));

    if (reducedMotion || !("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("visible"));
    } else {
      const revealObserver = new IntersectionObserver((entries, observer) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.add("visible");
          observer.unobserve(entry.target);
        });
      }, { threshold: 0.12, rootMargin: "0px 0px -35px 0px" });
      revealItems.forEach((item) => revealObserver.observe(item));
    }

    if (sections.length && "IntersectionObserver" in window) {
      const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          navLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === "#" + entry.target.id);
          });
        });
      }, { rootMargin: "-35% 0px -55% 0px" });
      sections.forEach((section) => sectionObserver.observe(section));
    }
  }

  function initializeSpotlightsAndTilt() {
    if (reducedMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    document.querySelectorAll(".feature").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        const x = event.clientX - rect.left;
        const y = event.clientY - rect.top;
        card.style.setProperty("--spot-x", x + "px");
        card.style.setProperty("--spot-y", y + "px");
        const rx = ((y / rect.height) - .5) * -5;
        const ry = ((x / rect.width) - .5) * 5;
        card.style.transform = "perspective(900px) rotateX(" + rx + "deg) rotateY(" + ry + "deg) translateY(-3px)";
      });
      card.addEventListener("pointerleave", () => {
        card.style.transform = "";
        card.style.setProperty("--spot-x", "50%");
        card.style.setProperty("--spot-y", "50%");
      });
    });
  }

  function initializeLiquidGlassNav() {
    // The navigation is intentionally static: no sliding lens, underline tracker,
    // or pointer-following highlight. Active state is handled by section observation.
  }

  function initializeSupabaseIntegration() {
    const form = byId("launch-waitlist");
    const status = byId("launch-status");
    const submit = byId("launch-submit");
    const emailInput = byId("launch-email");
    if (!form || !status || !submit || !emailInput) return;

    const setStatus = (message, kind = "") => {
      status.textContent = message;
      status.classList.toggle("is-success", kind === "success");
      status.classList.toggle("is-error", kind === "error");
    };

    const sdk = window.supabase;
    if (!sdk || typeof sdk.createClient !== "function") {
      setStatus("Launch notifications are temporarily unavailable. Please try again later.", "error");
      return;
    }

    const client = sdk.createClient(
      "https://zszsaleqfpfrzyxngebs.supabase.co",
      "sb_publishable_M7Os52Oi8PVdwgv4Z6222Q_DegBkbUt"
    );

    form.addEventListener("submit", async (event) => {
      event.preventDefault();
      const trap = form.querySelector('input[name="website"]');
      if (trap && trap.value.trim()) return;

      const email = emailInput.value.trim().toLowerCase();
      if (!emailInput.checkValidity() || !email) {
        emailInput.reportValidity();
        return;
      }

      submit.disabled = true;
      submit.textContent = "Joining...";
      setStatus("Adding you to the launch list…");

      try {
        const { error } = await client
          .from("waitlist_subscribers")
          .insert({ email, source: "website" });

        if (error && error.code === "23505") {
          setStatus("You're already on the launch list. We'll be in touch.", "success");
          form.reset();
          return;
        }
        if (error) throw error;

        form.reset();
        setStatus("You're on the list. We'll email you when Orion is ready.", "success");
      } catch (_error) {
        setStatus("Couldn't save that just now. Please try again in a moment.", "error");
      } finally {
        submit.disabled = false;
        submit.innerHTML = 'Notify me <span>↗</span>';
      }
    });

    const loadLatestRelease = async () => {
      try {
        const { data, error } = await client
          .from("app_releases")
          .select("version,title,release_notes,download_url,published_at")
          .eq("is_published", true)
          .order("published_at", { ascending: false, nullsFirst: false })
          .limit(1)
          .maybeSingle();

        if (error || !data) return;

        const version = byId("release-version");
        const description = byId("release-description");
        const download = byId("release-download");
        const releaseState = byId("release-state");
        if (releaseState) releaseState.innerHTML = "<i></i> RELEASE AVAILABLE";
        if (version) version.textContent = "LATEST VERSION — " + data.version;
        if (description) {
          description.textContent = data.title || "The latest Orion release is ready.";
          if (data.release_notes) description.textContent += " " + data.release_notes;
        }
        if (download && typeof data.download_url === "string") {
          try {
            const url = new URL(data.download_url);
            if (url.protocol === "https:") {
              download.href = url.href;
              download.hidden = false;
            }
          } catch (_error) {
            // Ignore invalid release links; never render an untrusted URL.
          }
        }
      } catch (_error) {
        // Keep the development fallback copy visible if the release lookup fails.
      }
    };

    loadLatestRelease();
  }

  function initializeFaq() {
    const items = document.querySelectorAll(".faq details");
    items.forEach((item) => {
      item.addEventListener("toggle", () => {
        if (!item.open) return;
        items.forEach((other) => { if (other !== item) other.open = false; });
      });
    });
  }

  function initializeLoader() {
    const loader = document.querySelector(".page-loader");
    if (!loader) return;
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      window.setTimeout(() => loader.classList.add("is-done"), reducedMotion ? 0 : 520);
    };
    if (document.readyState === "complete") finish();
    else window.addEventListener("load", finish, { once: true });
    window.setTimeout(finish, 1600);
  }

  function initialize() {
    const year = byId("year");
    if (year) year.textContent = String(new Date().getFullYear());
    initializeLoader();
    initializeNavigation();
    initializeLiquidGlassNav();
    initializeObservers();
    initializeSpotlightsAndTilt();
    initializeFaq();
    initializeSupabaseIntegration();
    document.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => setDemoView(button.dataset.view));
    });
    setDemoView("overview");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else initialize();
})();