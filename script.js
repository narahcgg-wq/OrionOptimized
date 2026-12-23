(() => {
  "use strict";

  const byId = (id) => document.getElementById(id);

  const demoViews = {
    overview: {
      kicker: "YOUR SYSTEM",
      title: "Overview",
      description: "Your PC, at a glance.",
      content: `
        <div class="stat-row">
          <div class="stat"><small>DEVICE</small><strong>Windows PC</strong><span>Illustrative preview</span></div>
          <div class="stat"><small>STATUS</small><strong class="red">Concept</strong><span>Not connected to a PC</span></div>
        </div>
        <div class="demo-panel">
          <div class="panel-head"><span>QUICK ACCESS</span><span>ORION / 01</span></div>
          <div class="quick-row"><span>System management</span><b>PLANNED</b></div>
          <div class="quick-row"><span>Storage cleanup</span><b>PLANNED</b></div>
          <div class="quick-row"><span>Performance controls</span><b>PLANNED</b></div>
        </div>`
    },
    cleanup: {
      kicker: "SYSTEM CLEANUP",
      title: "Cleanup",
      description: "A cleaner way to manage system clutter.",
      content: `
        <div class="demo-panel">
          <div class="panel-head"><span>CLEANUP TOOLS</span><span>02 / CLEAN</span></div>
          <div class="quick-row"><span>Temporary files</span><b>PLANNED</b></div>
          <div class="quick-row"><span>Cache management</span><b>PLANNED</b></div>
          <div class="quick-row"><span>Storage overview</span><b>PLANNED</b></div>
        </div>
        <div class="stat-row extra-stat">
          <div class="stat"><small>SCAN STATUS</small><strong class="red">Preview only</strong><span>No actual scan performed</span></div>
          <div class="stat"><small>TOOLS</small><strong>In development</strong><span>Not yet functional</span></div>
        </div>`
    },
    settings: {
      kicker: "CONFIGURATION",
      title: "Settings",
      description: "Your experience, your preferences.",
      content: `
        <div class="demo-panel">
          <div class="panel-head"><span>APPLICATION SETTINGS</span><span>03 / CONFIG</span></div>
          <div class="quick-row"><span>Appearance</span><b>PLANNED</b></div>
          <div class="quick-row"><span>Startup preferences</span><b>PLANNED</b></div>
          <div class="quick-row"><span>About Orion</span><b>PLANNED</b></div>
        </div>
        <div class="stat extra-stat"><small>APPLICATION VERSION</small><strong class="red">Not released</strong><span>Version details will be announced later.</span></div>`
    }
  };

  function setDemoView(viewName) {
    const view = demoViews[viewName];
    const kicker = byId("demo-kicker");
    const title = byId("demo-title");
    const description = byId("demo-description");
    const content = byId("demo-content");

    if (!view || !kicker || !title || !description || !content) return;

    kicker.textContent = view.kicker;
    title.replaceChildren(document.createTextNode(view.title));
    const dot = document.createElement("span");
    dot.textContent = ".";
    title.append(dot);
    description.textContent = view.description;
    content.innerHTML = view.content;

    document.querySelectorAll("[data-view]").forEach((button) => {
      const active = button.dataset.view === viewName;
      button.classList.toggle("active", active);
      if (button.tagName === "BUTTON") {
        button.setAttribute("aria-pressed", String(active));
      }
    });
  }

  function initializeNavigation() {
    const toggle = document.querySelector(".menu-toggle");
    const nav = document.querySelector(".nav");
    const links = document.querySelectorAll(".nav-link");

    if (toggle && nav) {
      toggle.addEventListener("click", () => {
        const open = nav.classList.toggle("open");
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
      });

      links.forEach((link) => {
        link.addEventListener("click", () => {
          nav.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Open navigation");
        });
      });

      document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
          nav.classList.remove("open");
          toggle.setAttribute("aria-expanded", "false");
          toggle.setAttribute("aria-label", "Open navigation");
        }
      });
    }
  }

  function initializeObservers() {
    const revealItems = document.querySelectorAll(".reveal");
    const navLinks = document.querySelectorAll(".nav-link");
    const sections = document.querySelectorAll("main section[id]");

    if (!("IntersectionObserver" in window)) {
      revealItems.forEach((item) => item.classList.add("visible"));
      return;
    }

    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("visible");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12 });

    revealItems.forEach((item) => revealObserver.observe(item));

    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === `#${entry.target.id}`;
          link.classList.toggle("active", active);
        });
      });
    }, { rootMargin: "-35% 0px -55% 0px" });

    sections.forEach((section) => sectionObserver.observe(section));
  }

  function initializeFaq() {
    const items = document.querySelectorAll(".faq details");
    items.forEach((item) => {
      item.addEventListener("toggle", () => {
        if (!item.open) return;
        items.forEach((other) => {
          if (other !== item) other.open = false;
        });
      });
    });
  }

  function initialize() {
    const year = byId("year");
    if (year) year.textContent = String(new Date().getFullYear());

    initializeNavigation();
    initializeObservers();
    initializeFaq();

    document.querySelectorAll("[data-view]").forEach((button) => {
      button.addEventListener("click", () => setDemoView(button.dataset.view));
    });

    setDemoView("overview");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initialize, { once: true });
  } else {
    initialize();
  }
})();
